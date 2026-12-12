// The masts, yards and sails of every recorded rig (src/boat-rigs.js): set or furled, near or far.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { boatGeometry, boatTriangles, hullFrame } from '../src/boat-forms.js'

const folder = new URL('../research/data/boats/', import.meta.url)
const recordTypes = readdirSync(folder).filter(name => name.endsWith('.json'))
  .flatMap(name => Object.entries(JSON.parse(readFileSync(new URL(name, folder), 'utf8')).types)
    .map(([id, type]) => ({ id: name + ' ' + id, form: type.form })))
const rigged = recordTypes.filter(({ form }) => (form.masts ?? []).some(mast => mast.rig !== 'pole'))
const find = (/** @type {string} */ id) => recordTypes.find(type => type.id === id)?.form
/** @type {('set' | 'furled')[]} */
const sailings = ['set', 'furled']

/** The triangles drawn in a finish, each as its three corners. @param {ReturnType<typeof boatTriangles>} built @param {string} finish */
function trianglesIn(built, finish) {
  return built.finishes.flatMap((name, i) => name === finish
    ? [[0, 1, 2].map(k => built.positions.slice(i * 9 + k * 3, i * 9 + k * 3 + 3))] : [])
}
const key = (/** @type {number[][]} */ corners) => corners.map(corner => corner.map(value => value.toFixed(5)).join(',')).join(';')
/** How many triangles have a twin with the same corners in reverse order, seen from the other side. @param {number[][][]} triangles */
function twinned(triangles) {
  const keys = new Set(triangles.map(key))
  return triangles.filter(corners => keys.has(key(corners.toReversed()))).length
}

test('set sails are drawn from both sides, and furled sails only as bundles', () => {
  assert.ok(rigged.length > 15)
  for (const { id, form } of rigged) {
    for (const detail of /** @type {const} */ (['high', 'low'])) {
      const set = trianglesIn(boatTriangles(form, { sails: 'set', detail }), 'sail')
      assert.ok(set.length, id + ' ' + detail + ': set sails')
      assert.equal(twinned(set), set.length, id + ' ' + detail + ': every set sail is two-sided')
      const furled = trianglesIn(boatTriangles(form, { sails: 'furled', detail }), 'sail')
      assert.ok(furled.length, id + ' ' + detail + ': furled bundles')
      assert.equal(twinned(furled), 0, id + ' ' + detail + ': no sail is spread when furled')
      // A set sail hangs down from its yard; a furled one stays up along it.
      const height = (/** @type {number[][][]} */ triangles) => triangles.flat().reduce((sum, corner) => sum + corner[2], 0) / (3 * triangles.length)
      assert.ok(height(set) < height(furled) - 0.5, id + ' ' + detail + ': set sails hang from the yards')
    }
  }
})

test('pole masts stand bare, set or furled', () => {
  const poles = recordTypes.filter(({ form }) => form.masts?.length && form.masts.every(mast => mast.rig === 'pole'))
  assert.ok(poles.length >= 5)
  for (const { id, form } of poles) {
    for (const sails of sailings) {
      const built = boatTriangles(form, { sails })
      assert.equal(trianglesIn(built, 'sail').length, 0, id + ' ' + sails)
      const heights = built.positions.filter((_, i) => i % 3 === 2)
      assert.ok(Math.max(...heights) >= Math.max(...form.masts.map(mast => mast.heightM)) - 1e-6, id + ': the masthead')
    }
  }
})

test('every recorded rig keeps within its triangle budget at each detail', () => {
  for (const { id, form } of recordTypes.filter(({ form }) => form.masts?.length)) {
    for (const detail of /** @type {const} */ (['high', 'low'])) {
      const hull = boatTriangles({ ...form, masts: [] }, { detail }).finishes.length
      for (const sails of sailings) {
        const rig = boatTriangles(form, { sails, detail }).finishes.length - hull
        const small = form.lengthM < 16
        const budget = detail === 'high' ? (small ? 300 : 1500) : (small ? 60 : 300)
        assert.ok(rig > 0 && rig <= budget, `${id} ${sails} ${detail}: ${rig} triangles of rig`)
      }
    }
  }
})

test('every recorded rig builds finite geometry with unit normals, set and furled, near and far', () => {
  for (const { id, form } of rigged) {
    for (const sails of sailings) {
      for (const detail of /** @type {const} */ (['high', 'low'])) {
        const geometry = boatGeometry(form, { sails, detail })
        const positions = geometry.getAttribute('position').array
        const normals = geometry.getAttribute('normal').array
        assert.ok(positions.every(Number.isFinite), `${id} ${sails} ${detail}: positions`)
        for (let i = 0; i < normals.length; i += 3) {
          assert.ok(Math.abs(Math.hypot(normals[i], normals[i + 1], normals[i + 2]) - 1) < 1e-3, `${id} ${sails} ${detail}: normal`)
        }
        assert.ok(Math.min(...positions.filter((_, i) => i % 3 === 2)) >= 0, `${id} ${sails} ${detail}: above the water`)
        assert.equal(geometry.morphAttributes.position, undefined, `${id}: a rig does not swing`)
      }
    }
  }
})

test('each mast rises from the deck to its recorded height', () => {
  for (const { id, form } of rigged) {
    const frame = hullFrame(form)
    const { positions } = boatTriangles(form)
    for (const mast of form.masts) {
      const [x, deck] = [frame.x(mast.at), frame.deck(mast.at)]
      let [foot, head] = [Infinity, -Infinity]
      for (let i = 0; i < positions.length; i += 3) {
        if (Math.abs(positions[i] - x) > 0.02 * mast.heightM || Math.abs(positions[i + 1]) > 0.02 * mast.heightM) continue
        foot = Math.min(foot, positions[i + 2])
        head = Math.max(head, positions[i + 2])
      }
      assert.ok(Math.abs(foot - deck) < 0.05, id + ': mast foot on the deck')
      assert.ok(head >= mast.heightM - 1e-6, id + ': masthead')
    }
  }
})

test('set sails belly out to one side, and square sails forward', () => {
  const bragozzo = find('1846.json bragozzo')
  const ship = find('1846.json square-rigger')
  assert.ok(bragozzo && ship)
  const centre = (/** @type {number[][][]} */ triangles, /** @type {number} */ axis) =>
    triangles.flat().reduce((sum, corner) => sum + corner[axis], 0) / (3 * triangles.length)
  const lug = trianglesIn(boatTriangles(bragozzo, { sails: 'set' }), 'sail')
  assert.ok(centre(lug, 1) < -0.2, 'the lug sails stand out to leeward')
  // The square sails lie ahead of their masts.
  const frame = hullFrame(ship)
  const square = trianglesIn(boatTriangles({ ...ship, masts: [ship.masts[1]] }, { sails: 'set' }), 'sail')
  assert.ok(centre(square, 0) > frame.x(ship.masts[1].at) + 0.3)
})

test('ships and large coasters carry a bowsprit; small luggers and lateen rigs none', () => {
  const beyondBow = (/** @type {any} */ form) => {
    const { positions } = boatTriangles(form)
    return Math.max(...positions.filter((_, i) => i % 3 === 0)) - form.lengthM / 2
  }
  for (const id of ['1846.json square-rigger', '1846.json trabaccolo', 'c1346.json cocca', 'c1729.json nave']) {
    assert.ok(beyondBow(find(id)) > 3, id)
  }
  // (An early lateen ship's foremost yard may reach beyond the stem, so none of those is listed here.)
  for (const id of ['1846.json bragozzo', 'c1729.json tartana', '1500.json light-galley']) {
    assert.ok(beyondBow(find(id)) < 0.5, id)
  }
})

test('only a square-rigged ship carries a jib on its bowsprit, set or stowed; the lug-rigged coasters none', () => {
  const forward = (/** @type {any} */ form, /** @type {'set' | 'furled'} */ sails) =>
    trianglesIn(boatTriangles(form, { sails }), 'sail').flat().filter(corner => corner[0] > hullFrame(form).x(1) + 0.5).length
  for (const id of ['1846.json square-rigger', 'c1729.json nave', 'c1729.json fregata-grossa']) {
    for (const sails of sailings) assert.ok(forward(find(id), sails) > 0, id + ' ' + sails)
  }
  const coasters = recordTypes.filter(({ id }) => id.endsWith(' trabaccolo'))
  assert.ok(coasters.length >= 4)
  for (const { id, form } of coasters) {
    for (const sails of sailings) assert.equal(forward(form, sails), 0, id + ' ' + sails)
  }
})
