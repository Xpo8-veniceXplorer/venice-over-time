// The people aboard a boat under way and their oars (src/boat-crew.js), at rest and at the end of the stroke.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { createBuilder, rgb } from '../src/boat-mesh.js'
import { boatGeometry, boatTriangles, hullFrame } from '../src/boat-forms.js'
import { crewTriangles } from '../src/boat-crew.js'

const folder = new URL('../research/data/boats/', import.meta.url)
const recordTypes = readdirSync(folder).filter(name => name.endsWith('.json'))
  .flatMap(name => Object.entries(JSON.parse(readFileSync(new URL(name, folder), 'utf8')).types)
    .map(([id, type]) => ({ id: name + ' ' + id, form: type.form })))
const find = (/** @type {string} */ id) => {
  const form = recordTypes.find(type => type.id === id)?.form
  assert.ok(form, id)
  return form
}
const gondola = find('1846.json gondola')
/** @type {('oar' | 'oar-seated' | 'stand' | 'sit' | 'helm')[]} */
const poses = ['oar', 'oar-seated', 'stand', 'sit', 'helm']
// A test crew for any hull: a rower aft, a seated pair amidships, a passenger, a sailor and a helmsman.
const testCrew = [
  { at: 0.12, side: 0.3, pose: 'oar' }, { at: 0.5, side: 0, pose: 'oar-seated' }, { at: 0.42, side: 0.2, pose: 'sit' },
  { at: 0.62, side: -0.3, pose: 'stand' }, { at: 0.05, side: 0, pose: 'helm' },
]

/** The crew's triangles alone, drawn near. @param {any} form @param {any[]} crew */
function crewOf(form, crew) {
  const builder = createBuilder()
  crewTriangles(builder, { ...form, crew }, hullFrame(form), { detail: 'high' })
  return builder
}
/** Each triangle's corners at rest and at the end of the stroke. @param {ReturnType<typeof createBuilder>} built */
function triangles(built) {
  return built.finishes.map((_, i) => ({
    rest: [0, 1, 2].map(k => built.positions.slice(i * 9 + k * 3, i * 9 + k * 3 + 3)),
    stroke: [0, 1, 2].map(k => built.stroke.slice(i * 9 + k * 3, i * 9 + k * 3 + 3)),
  }))
}
const moves = (/** @type {{rest: number[][], stroke: number[][]}} */ { rest, stroke }) =>
  rest.some((corner, k) => corner.some((value, axis) => Math.abs(value - stroke[k][axis]) > 1e-9))
/** The lowest corner. @param {number[][]} corners */
const lowest = corners => corners.reduce((low, corner) => corner[2] < low[2] ? corner : low)
/**
 * The corners of the triangles painted a colour, at rest or at the end of the stroke.
 * @param {ReturnType<typeof createBuilder>} built @param {string} hex @param {'rest' | 'stroke'} [pose]
 */
const painted = (built, hex, pose = 'rest') => triangles(built).filter((_, i) =>
  rgb(hex).every((value, k) => Math.abs(built.colours[i * 9 + k] - value) < 1e-6)).flatMap(item => item[pose])
// The oar's and the forcola's colours.
const [oarColour, postColour] = ['#a3825a', '#5a3c27']

// Every standing rower of the 1846 boats rowed the Venetian way, with the oar and forcola drawn for each alone.
const venetian = ['gondola', 'gondola-felze', 'sandolo', 'topo', 'peata'].flatMap(id => {
  const form = find('1846.json ' + id)
  const frame = hullFrame(form)
  const station = (/** @type {number} */ x) => Math.min(1, Math.max(0, x / frame.length + 0.5))
  return form.crew.filter((/** @type {{pose: string}} */ person) => person.pose === 'oar').map((/** @type {any} */ person) => {
    const built = crewOf(form, [person])
    const post = painted(built, postColour)
    const forcola = post.reduce((sum, corner) => sum + corner[0], 0) / post.length
    return {
      where: id + ' at ' + person.at, frame, station, side: person.oarSide ?? -1, forcola,
      rest: painted(built, oarColour, 'rest'), stroke: painted(built, oarColour, 'stroke'),
    }
  })
})

test('a standing rower’s blade lies in the water ahead of the forcola, and the push sweeps it aft', () => {
  assert.equal(venetian.length, 8)
  for (const { where, forcola, rest, stroke } of venetian) {
    const [tip, swept] = [lowest(rest), lowest(stroke)]
    const halfway = lowest(rest.map((corner, k) => corner.map((value, axis) => (value + stroke[k][axis]) / 2)))
    assert.ok(Math.abs(tip[2]) < 0.03 && Math.abs(halfway[2]) < 0.03, where + ': the blade’s tip at the water, and halfway through the push')
    assert.ok(tip[0] > forcola + 1 && swept[0] > forcola + 1, where + ': the blade ahead of the forcola')
    assert.ok(swept[0] < tip[0] - 0.2, where + ': swept aft ' + (tip[0] - swept[0]).toFixed(2) + ' m by the push')
  }
})

test('a standing rower’s oar reaches at most 1.5 m beyond the gunwale below 2 m, and never into the hull', () => {
  for (const { where, frame, station, side, forcola, rest, stroke } of venetian) {
    for (const [x, y, z] of [...rest, ...stroke]) {
      const t = station(x)
      // Beyond the gunwale it lies beside or, ahead of a narrowing bow, the one it crosses at the forcola.
      const gunwale = Math.max(frame.half(t, side), frame.half(station(forcola), side))
      if (z < 2) assert.ok(side * y - gunwale <= 1.5, where + ': ' + (side * y - gunwale).toFixed(2) + ' m beyond the gunwale')
      if (t > 0 && t < 1 && z < frame.gunwale(t)) assert.ok(side * y >= frame.half(t, side), where + ': inside the hull')
    }
  }
})

test('the forcola stands on the gunwale at the oar’s side, beside the rower, and does not move', () => {
  const frame = hullFrame(gondola)
  for (const [at, side, oarSide] of [[0.12, 0.35, -1], [0.8, -0.3, 1]]) {
    const all = triangles(crewOf(gondola, [{ at, side, pose: 'oar', oarSide }]))
    const post = all.filter(item => !moves(item) && item.rest.every(([x, y]) =>
      Math.sign(y) === oarSide && Math.abs(y) > frame.half(x / frame.length + 0.5, oarSide) - 0.08))
    assert.ok(post.length >= 10, 'the forcola')
    const corners = post.flatMap(({ rest }) => rest)
    const foot = lowest(corners)
    const t = foot[0] / frame.length + 0.5
    assert.ok(Math.abs(foot[2] - frame.gunwale(t)) < 0.05, 'standing on the gunwale')
    assert.ok(Math.abs(foot[0] - frame.x(at)) < 1, 'beside the rower')
    assert.ok(Math.max(...corners.map(corner => corner[2])) > frame.gunwale(t) + 0.25, 'standing up from it')
  }
})

test('only rowers and their oars move between rest and the end of the stroke, and no face turns over', () => {
  const still = crewOf(gondola, [{ at: 0.44, side: 0, pose: 'sit' }, { at: 0.6, side: 0.2, pose: 'stand' }, { at: 0.1, side: 0, pose: 'helm' }])
  assert.equal(still.animated, false)
  assert.equal(boatGeometry({ ...gondola, crew: [{ at: 0.44, side: 0, pose: 'sit' }] }, { underWay: true }).morphAttributes.position, undefined)

  for (const pose of /** @type {const} */ (['oar', 'oar-seated'])) {
    const form = { ...find('1846.json sandolo'), crew: [{ at: 0.3, side: 0, pose }] }
    const boat = boatTriangles(form, { underWay: true })
    const hull = boatTriangles(form).finishes.length
    const all = triangles(boat)
    assert.ok(all.slice(0, hull).every(item => !moves(item)), pose + ': the hull and fittings are still')
    assert.ok(all.slice(hull).filter(moves).length > 100, pose + ': the rower and the oar move')
    for (const { rest, stroke } of all.slice(hull)) {
      const normal = (/** @type {number[][]} */ [a, b, c]) => {
        const [u, v] = [b.map((value, i) => value - a[i]), c.map((value, i) => value - a[i])]
        return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
      }
      const [n, m] = [normal(rest), normal(stroke)]
      const size = Math.hypot(...n) * Math.hypot(...m)
      if (size > 1e-10) assert.ok((n[0] * m[0] + n[1] * m[1] + n[2] * m[2]) / size > 0, pose + ': a face turns over')
    }
    assert.ok(boatGeometry(form, { underWay: true }).morphAttributes.position?.length === 1, pose + ': a morph target')
  }
})

test('a standing figure stands on the deck where its record places it, about 1.72 m tall', () => {
  for (const id of ['1846.json gondola', '1846.json sandolo', '1846.json bragozzo', '1846.json square-rigger', '1846.json paddle-steamer', '1500.json light-galley']) {
    const form = find(id)
    const frame = hullFrame(form)
    for (const [at, side] of [[0.45, 0], [0.6, 0.5], [0.3, -0.4]]) {
      const corners = triangles(crewOf(form, [{ at, side, pose: 'stand' }])).flatMap(({ rest }) => rest)
      const heights = corners.map(corner => corner[2])
      const [floor, top] = [Math.min(...heights), Math.max(...heights)]
      assert.ok(Math.abs(floor - frame.deck(at)) < 0.02, id + ': on the deck at ' + at)
      assert.ok(top - floor > 1.7 && top - floor < 1.85, id + ': height ' + (top - floor))
      const centre = [0, 1].map(axis => corners.reduce((sum, corner) => sum + corner[axis], 0) / corners.length)
      assert.ok(Math.abs(centre[0] - frame.x(at)) < 0.2 && Math.abs(centre[1] - side * frame.half(at, Math.sign(side) || 1)) < 0.2, id + ': in place')
    }
  }
})

test('a figure wears a cap and a sash only where its record gives their colours, and no hat', () => {
  const frame = hullFrame(gondola)
  const [cap, sash, hair] = ['#a3332b', '#2f5d8a', '#2a221c']
  const [at, side] = [0.45, 0.2]
  const [y, feet] = [side * frame.half(at, 1), frame.deck(at)]
  const highest = (/** @type {number[][]} */ corners) => Math.max(...corners.map(corner => corner[2]))
  // Nothing round the head reaches out to the sides like a brim.
  const close = (/** @type {number[][]} */ corners) =>
    corners.filter(corner => corner[2] > feet + 1.55).every(corner => Math.abs(corner[1] - y) < 0.1)
  const colours = { hull: gondola.colours.hull, crew: '#d8cfbc' }

  const bare = crewOf({ ...gondola, colours }, [{ at, side, pose: 'stand' }])
  const all = triangles(bare).flatMap(({ rest }) => rest)
  assert.equal(highest(painted(bare, hair)), highest(all), 'bareheaded, the crown is hair')
  assert.ok(close(all), 'no brim')

  const dressed = crewOf({ ...gondola, colours: { ...colours, cap, sash } }, [{ at, side, pose: 'stand' }])
  const [capped, sashed] = [painted(dressed, cap), painted(dressed, sash)]
  assert.equal(highest(capped), highest(triangles(dressed).flatMap(({ rest }) => rest)), 'the cap is on top')
  const height = highest(capped) - Math.min(...capped.map(corner => corner[2]))
  assert.ok(height > 0.1 && height < 0.15, 'a cap about 0.12 m tall: ' + height)
  assert.ok(close(capped), 'close round the head')
  assert.ok(sashed.length && sashed.every(corner => corner[2] > feet + 0.75 && corner[2] < feet + 1.1), 'the sash at the waist')
  assert.ok(sashed.some(corner => corner[1] > y + 0.15) && sashed.some(corner => corner[1] < y - 0.15), 'wound round it')

  const oarsmen = find('1846.json gondola-felze').crew
  const pair = crewOf({ ...gondola, colours: { ...colours, cap } }, oarsmen)
  assert.equal(painted(pair, cap).length, oarsmen.length * capped.length, 'every oarsman wears one')
})

test('a seated passenger sits with the feet on the floor', () => {
  const frame = hullFrame(gondola)
  const heights = triangles(crewOf(gondola, [{ at: 0.44, side: 0, pose: 'sit' }])).flatMap(({ rest }) => rest).map(corner => corner[2])
  assert.ok(Math.abs(Math.min(...heights) - frame.deck(0.44)) < 0.03)
  assert.ok(Math.max(...heights) - frame.deck(0.44) < 1.45)
})

test('a motor boat is steered from a wheel before the helmsman, a sailing boat by a tiller from the stern', () => {
  const launch = find('1997.json motor-launch')
  const frame = hullFrame(launch)
  const wheel = triangles(crewOf(launch, [{ at: 0.3, side: 0.3, pose: 'helm' }])).flatMap(({ rest }) => rest)
  assert.ok(Math.max(...wheel.map(corner => corner[0])) > frame.x(0.3) + 0.45)
  const bragozzo = find('1846.json bragozzo')
  const tiller = triangles(crewOf(bragozzo, [{ at: 0.1, side: 0.2, pose: 'helm' }])).flatMap(({ rest }) => rest)
  assert.ok(Math.min(...tiller.map(corner => corner[0])) < hullFrame(bragozzo).x(0) + 0.3)
})

test('the crew is drawn only near and only under way', () => {
  for (const { id, form } of recordTypes) {
    const crewed = { ...form, crew: testCrew }
    for (const detail of /** @type {const} */ (['high', 'low'])) {
      assert.equal(boatTriangles(crewed, { detail }).finishes.length, boatTriangles(form, { detail }).finishes.length, id + ' moored')
    }
    assert.equal(boatTriangles(crewed, { underWay: true, detail: 'low' }).finishes.length,
      boatTriangles(form, { underWay: true, detail: 'low' }).finishes.length, id + ' far')
  }
})

test('each person, with an oar and its forcola or tholepins, keeps within 250 triangles on every recorded hull', () => {
  for (const { id, form } of recordTypes) {
    for (const pose of poses) {
      const count = crewOf(form, [{ ...testCrew.find(person => person.pose === pose), pose }]).finishes.length
      assert.ok(count > 80 && count <= 250, `${id} ${pose}: ${count} triangles`)
    }
  }
})

test('every recorded vessel type with a test crew builds finite geometry with unit normals and a finite stroke', () => {
  for (const { id, form } of recordTypes) {
    const geometry = boatGeometry({ ...form, crew: testCrew }, { underWay: true })
    const positions = geometry.getAttribute('position').array
    const normals = geometry.getAttribute('normal').array
    const stroke = geometry.morphAttributes.position?.[0]?.array
    assert.ok(positions.every(Number.isFinite), id + ': positions')
    assert.ok(stroke && stroke.length === positions.length && stroke.every(Number.isFinite), id + ': stroke')
    for (let i = 0; i < normals.length; i += 3) {
      assert.ok(Math.abs(Math.hypot(normals[i], normals[i + 1], normals[i + 2]) - 1) < 1e-3, id + ': normal')
    }
    assert.ok(Math.min(...positions.filter((_, i) => i % 3 === 2)) > -0.02, id + ': nothing under the water')
  }
})
