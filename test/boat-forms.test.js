import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { Color } from 'three'
import { boatGeometry, boatTriangles, gunwaleHeight, hullFrame } from '../src/boat-forms.js'

const folder = new URL('../research/data/boats/', import.meta.url)
const recordTypes = readdirSync(folder).filter(name => name.endsWith('.json'))
  .flatMap(name => Object.entries(JSON.parse(readFileSync(new URL(name, folder), 'utf8')).types)
    .map(([id, type]) => ({ id: name + ' ' + id, form: type.form })))
const gondola = recordTypes.find(({ id }) => id === '1846.json gondola')?.form
const sandolo = recordTypes.find(({ id }) => id === '1846.json sandolo')?.form
// Hull and fittings only: the masts, sails, crew and oars are drawn and budgeted with the rigs and crew.
const bare = (/** @type {any} */ form) => ({ ...form, masts: [] })

/** @param {ArrayLike<number>} positions */
function bounds(positions) {
  const low = [Infinity, Infinity, Infinity]
  const high = [-Infinity, -Infinity, -Infinity]
  for (let i = 0; i < positions.length; i += 3) {
    for (let axis = 0; axis < 3; axis++) {
      low[axis] = Math.min(low[axis], positions[i + axis])
      high[axis] = Math.max(high[axis], positions[i + axis])
    }
  }
  return { low, high }
}

const galley = {
  hull: 'galley', lengthM: 40, beamM: 5, freeboardM: 1.5, sternRiseM: 1,
  deckhouses: [{ from: 0.05, to: 0.15, widthShare: 0.8, heightM: 2, colour: '#806040' }],
  masts: [{ at: 0.6, heightM: 20, rig: 'lateen', yardM: 30 }],
  colours: { hull: '#102030', rig: '#302010' },
}

test('a boat spans its length and beam and stands from the water to its masthead', () => {
  const { positions } = boatTriangles(galley)
  const { low, high } = bounds(positions)
  assert.ok(Math.abs(low[0] + 20) < 1e-9 && Math.abs(high[0] - 20) < 1e-9)
  assert.ok(high[1] <= 2.5 + 1e-9 && low[1] >= -2.5 - 1e-9)
  assert.equal(low[2], 0)
  // The lateen yard, slung near the masthead, rises above it aft.
  assert.ok(high[2] > 20)
  assert.ok(gunwaleHeight(galley, 0) > gunwaleHeight(galley, 0.5))
})

test('the hull’s sides face outward', () => {
  for (const { id, form } of [{ id: 'galley', form: { ...galley, masts: [], deckhouses: [] } }, ...recordTypes]) {
    const { positions, normals, colours } = boatTriangles(bare(form))
    const hull = new Color(form.colours.hull).toArray()
    let sides = 0
    for (let i = 0; i < positions.length; i += 9) {
      const centreY = (positions[i + 1] + positions[i + 4] + positions[i + 7]) / 3
      const normalY = (normals[i + 1] + normals[i + 4] + normals[i + 7]) / 3
      const hullColour = [0, 1, 2].every(axis => Math.abs(colours[i + axis] - hull[axis]) < 1e-6)
      if (!hullColour || Math.abs(centreY) < 0.05 * form.beamM || Math.abs(normalY) < 0.1) continue
      assert.equal(Math.sign(normalY), Math.sign(centreY), id + ': a side faces inward')
      sides++
    }
    assert.ok(sides > 20, id + ': sides')
  }
})

test('every recorded vessel type builds a finite boat of its recorded size, above the water', () => {
  for (const { id, form } of recordTypes) {
    const { positions } = boatTriangles(form)
    assert.ok(positions.length && positions.every(Number.isFinite), id + ': finite triangles')
    // The hull alone spans the recorded length and beam; yards may overhang it, and paddle boxes stand outboard.
    const { low, high } = bounds(boatTriangles({ ...bare(form), paddleBoxes: undefined }).positions)
    assert.ok(Math.abs(high[0] - low[0] - form.lengthM) < 0.01 * form.lengthM + 0.3, id + ': length')
    assert.ok(high[1] - low[1] <= form.beamM + 1e-6, id + ': beam')
    assert.ok(low[2] >= 0, id + ': nothing below the waterline')
  }
})

test('every recorded vessel type builds finite geometry with unit normals at each detail', () => {
  for (const { id, form } of recordTypes) {
    for (const detail of /** @type {const} */ (['high', 'low'])) {
      const geometry = boatGeometry(form, { detail })
      const positions = geometry.getAttribute('position').array
      const normals = geometry.getAttribute('normal').array
      assert.ok(positions.length && positions.every(Number.isFinite), id + ' ' + detail + ': positions')
      for (let i = 0; i < normals.length; i += 3) {
        assert.ok(Math.abs(Math.hypot(normals[i], normals[i + 1], normals[i + 2]) - 1) < 1e-3, id + ' ' + detail + ': normal')
      }
    }
  }
})

test('every recorded vessel type keeps its hull and fittings within the triangle budget for each detail', () => {
  for (const { id, form } of recordTypes) {
    const small = form.lengthM < 16
    const high = boatTriangles(bare(form), { detail: 'high' }).finishes.length
    const low = boatTriangles(bare(form), { detail: 'low' }).finishes.length
    assert.ok(high <= (small ? 700 : 3000), id + ': ' + high + ' triangles at high detail')
    assert.ok(low <= (small ? 200 : 600), id + ': ' + low + ' triangles at low detail')
    assert.ok(low < high, id + ': the low detail is lighter')
  }
})

test('the hull frame keeps its contract for every recorded vessel type', () => {
  for (const { id, form } of recordTypes) {
    const frame = hullFrame(form)
    assert.equal(frame.length, form.lengthM)
    assert.equal(frame.beam, form.beamM)
    assert.equal(frame.open, ['flat', 'gondola'].includes(form.hull), id + ': open')
    for (let i = 0; i <= 50; i++) {
      const t = i / 50
      assert.ok(Math.abs(frame.x(t) - (t - 0.5) * form.lengthM) < 1e-9, id + ': x')
      // The floor or deck lies within the hull's height, and a gondola's port half is never the narrower.
      assert.ok(frame.deck(t) >= 0 && frame.deck(t) <= frame.gunwale(t), id + ': deck at ' + t)
      assert.ok(frame.half(t, -1) <= frame.half(t, 1) + 1e-9, id + ': port half at ' + t)
      // An asymmetric gondola's port half is wider by half its asymmetry, its starboard half narrower by as much.
      const port = form.beamM / 2 + (form.asymmetryM ?? 0) / 2
      assert.ok(frame.half(t) >= 0 && frame.half(t) <= port + 1e-9, id + ': half-beam at ' + t)
    }
  }
})

test('an open hull’s sides flare out from the waterline to the gunwale', () => {
  for (const { id, form } of recordTypes.filter(({ form }) => ['flat', 'gondola'].includes(form.hull))) {
    const { positions } = boatTriangles(bare(form))
    let waterline = 0
    for (let i = 0; i < positions.length; i += 3) {
      if (positions[i + 2] < 1e-9 && Math.abs(positions[i]) < 0.03 * form.lengthM) waterline = Math.max(waterline, Math.abs(positions[i + 1]))
    }
    assert.ok(waterline > 0 && waterline < 0.95 * hullFrame(form).half(0.5), id + ': flare')
  }
})

test('a gondola is wider to port than to starboard only when its record says so', () => {
  assert.ok(gondola && !gondola.asymmetryM)
  const even = hullFrame(gondola)
  for (const t of [0.1, 0.3, 0.5, 0.8]) assert.equal(even.half(t, 1), even.half(t, -1))
  const evenBounds = bounds(boatTriangles(bare(gondola)).positions)
  assert.ok(Math.abs(evenBounds.high[1] + evenBounds.low[1]) < 1e-6)

  const asymmetric = { ...gondola, asymmetryM: 0.24 }
  const frame = hullFrame(asymmetric)
  assert.ok(Math.abs(frame.half(0.5, 1) - frame.half(0.5, -1) - 0.24) < 1e-9)
  assert.ok(Math.abs(frame.half(0.5, 1) + frame.half(0.5, -1) - gondola.beamM) < 1e-9)
  const { low, high } = bounds(boatTriangles(bare(asymmetric)).positions)
  assert.ok(Math.abs(high[1] + low[1] - 0.24) < 0.02, 'the port side stands further out')
  assert.ok(high[1] - low[1] <= gondola.beamM + 1e-6)
})

test('the ferro is drawn in metal only from a recorded bow iron', () => {
  assert.ok(gondola?.bowIron, 'the 1846 gondola records its ferro')
  const metal = (/** @type {any} */ form) => boatTriangles(form).finishes.filter(finish => finish === 'metal').length
  assert.ok(metal(gondola) > 0)
  assert.equal(metal({ ...gondola, bowIron: undefined }), 0)
  const ironed = { ...gondola, bowIron: { heightM: 0.8 } }
  assert.ok(metal(ironed) > 0)
  // It rises from the stem head at the bow, its foot set into the stem below the head.
  const { positions } = boatTriangles(ironed)
  const bow = []
  for (let i = 0; i < positions.length; i += 3) if (positions[i] > gondola.lengthM / 2 - 0.5) bow.push(positions[i], positions[i + 1], positions[i + 2])
  const { high } = bounds(bow)
  const above = high[2] - gunwaleHeight(gondola, 1)
  assert.ok(above > 0.5 * 0.8 && above <= 0.8 + 1e-6, 'the ferro’s top stands up to its height above the stem head')
  assert.ok(high[0] > gondola.lengthM / 2 && high[0] < gondola.lengthM / 2 + 0.3)
})

test('a lacquered gondola draws a glossy group; a matte sandolo one group', () => {
  assert.ok(gondola && sandolo)
  const glossy = boatGeometry(gondola)
  assert.equal(glossy.groups.length, 2)
  assert.equal(glossy.groups[1].materialIndex, 1)
  assert.ok(glossy.groups[1].count > glossy.groups[0].count, 'the hull is lacquered, its lining matte')
  assert.equal(boatGeometry(sandolo).groups.length, 1)
})

test('a paddle steamer’s wheel boxes stand outboard of its hull, one each side', () => {
  const steamer = recordTypes.find(({ id }) => id === '1846.json paddle-steamer')?.form
  assert.ok(steamer)
  const boxed = { ...bare(steamer), paddleBoxes: { at: 0.5, radiusM: 3, widthM: 2.5 } }
  const { low, high } = bounds(boatTriangles(boxed).positions)
  const half = hullFrame(boxed).half(0.5)
  assert.ok(Math.abs(high[1] - (half * 0.98 + 2.5)) < 0.05 && Math.abs(low[1] + half * 0.98 + 2.5) < 0.05)
})
