// The crews of the early boats under way, c. 700 to c. 1160 (research/data/early-boat-crews.json, src/early-boat-crews.js).
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import maplibregl from 'maplibre-gl'
import { createBuilder, rgb } from '../src/boat-mesh.js'
import { crewTriangles } from '../src/boat-crew.js'
import { hullFrame } from '../src/boat-forms.js'
import { prepareEarlyBlocks } from '../src/early-block-groups.js'
import { earlyBlockRoofGroup } from '../src/early-block-roofs.js'
import { earlyCrew, earlyCrewBatch, earlyCrewGrade, earlyCrewTriangles, outlineFrame } from '../src/early-boat-crews.js'
import { hullOutline } from '../src/early-settlement-water.js'

const read = (/** @type {string} */ path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const record = JSON.parse(read('research/data/early-boat-crews.json'))
const settlementEditions = ['c700', 'c840', 'c1000', 'c1050', 'c1100', 'c1120', 'c1160']
const settlement = Object.fromEntries(settlementEditions.map(edition =>
  [edition, JSON.parse(read(`research/data/early-settlement-${edition}.geojson`))]))
const underWay = (/** @type {string} */ edition) => settlement[edition].features.filter(({ properties }) => properties.item === 'boat-under-way')
const [oarColour, postColour] = ['#a3825a', '#5a3c27']

test('each early boat type under way carries the crew its evidence gives, in each edition', () => {
  const expected = {
    logboat: { c700: 'paddle', c840: 'paddle', c1000: 'paddle', c1050: 'paddle', c1100: 'paddle', c1120: 'paddle', c1160: 'paddle' },
    'plank-boat': { c700: 'oar-seated', c840: 'oar-seated', c1000: 'oar', c1050: 'oar', c1100: 'oar', c1120: 'oar', c1160: 'oar' },
  }
  for (const [type, editions] of Object.entries(expected)) {
    for (const [edition, pose] of Object.entries(editions)) {
      const crew = earlyCrew(edition, 'boat-under-way', type)
      assert.ok(crew, `${type} in ${edition}`)
      assert.deepEqual(crew.crew.map((/** @type {{pose: string}} */ person) => person.pose), [pose], `${type} in ${edition}`)
      // One person, the oar or paddle to starboard.
      assert.equal(crew.crew[0].oarSide, -1)
    }
  }
})

test('no crew where the evidence gives none: moored and drawn-up boats, the moored ships, and the editions without boats', () => {
  for (const edition of settlementEditions) {
    for (const type of ['logboat', 'plank-boat', 'coaster', 'merchant-ship']) {
      assert.equal(earlyCrew(edition, 'boat', type), undefined, `${type} moored in ${edition}`)
      assert.equal(earlyCrew(edition, 'ship', type), undefined, `${type} ship in ${edition}`)
    }
    for (const type of ['coaster', 'merchant-ship']) assert.equal(earlyCrew(edition, 'boat-under-way', type), undefined, `${type} in ${edition}`)
  }
  for (const edition of ['421', 'c540', 'c1200', 'c1346', '1500']) {
    for (const type of ['logboat', 'plank-boat']) assert.equal(earlyCrew(edition, 'boat-under-way', type), undefined, `${type} in ${edition}`)
  }
  // Each case is recorded with its reason in both languages.
  assert.deepEqual(record.none.map((/** @type {{id: string}} */ { id }) => id).sort(), ['moored-and-drawn-up', 'no-boats', 'ships'])
  for (const { reason } of record.none) assert.ok(reason.en && reason.it)
})

test('every crew attribute is graded, with its reasoning in both languages and sources the record lists', () => {
  const attributes = ['propulsion', 'count', 'stance', 'oars', 'position', 'appearance', 'date']
  const grades = {
    'logboat-paddler': { propulsion: 'C', count: 'D', stance: 'D', oars: 'D', position: 'D', appearance: 'D', date: 'C' },
    'plank-boat-seated-rower': { propulsion: 'C', count: 'D', stance: 'D', oars: 'D', position: 'D', appearance: 'D', date: 'C' },
    'plank-boat-standing-rower': { propulsion: 'C', count: 'D', stance: 'D', oars: 'D', position: 'D', appearance: 'D', date: 'C' },
  }
  assert.deepEqual(record.crews.map((/** @type {{id: string}} */ { id }) => id).sort(), Object.keys(grades).sort())
  for (const crew of record.crews) {
    assert.deepEqual(Object.keys(crew.grades).sort(), [...attributes].sort(), crew.id)
    for (const attribute of attributes) {
      const { grade, reason, sourceIds } = crew.grades[attribute]
      assert.equal(grade, grades[crew.id][attribute], `${crew.id} ${attribute}`)
      assert.ok(reason.en.length > 40 && reason.it.length > 40, `${crew.id} ${attribute}`)
      for (const id of sourceIds) assert.ok(record.sources[id]?.url, `${crew.id} ${attribute}: ${id}`)
    }
    // No dated picture survives from before 900, so nothing of c. 700 or c. 840 is depicted (B).
    if (crew.editions.some((/** @type {string} */ edition) => ['c700', 'c840'].includes(edition))) {
      assert.ok(Object.values(crew.grades).every(({ grade }) => grade !== 'B'), crew.id)
    }
  }
  // An inspection colours a crew by the grade of the attribute it shows, and a person has no roof.
  const paddler = earlyCrew('c840', 'boat-under-way', 'logboat')
  assert.equal(earlyCrewGrade(paddler, 'roof'), 'N')
  assert.equal(earlyCrewGrade(paddler, 'date'), 'C')
  assert.equal(earlyCrewGrade(paddler, 'position'), 'D')
  assert.equal(earlyCrewGrade(paddler, 'colour'), 'D')
})

test('each crew is tied to a boat type the edition draws under way, never to a boat’s id or place, and every boat under way has one', () => {
  const text = read('research/data/early-boat-crews.json')
  assert.doesNotMatch(text, /-(?:boat|under-way|ship)-\d{3}/, 'no boat id')
  assert.doesNotMatch(text, /"(?:coordinates|coordinate|lng|lat)"/, 'no place')
  for (const crew of record.crews) {
    for (const edition of crew.editions) {
      assert.ok(underWay(edition).some(({ properties }) => properties.boat === crew.type), `${crew.id}: ${edition} draws no ${crew.type} under way`)
    }
  }
  for (const edition of settlementEditions) {
    for (const { properties } of underWay(edition)) assert.ok(earlyCrew(edition, properties.item, properties.boat), properties.id)
  }
})

/** The crew of one boat's outline: its triangles' corners, and whether each is part of an oar, a paddle or a fitting. */
function crewCorners(/** @type {any} */ crew, /** @type {number[][]} */ outline, /** @type {number} */ freeboard) {
  const { positions, colours } = earlyCrewTriangles(crew, outline, freeboard)
  const corners = []
  for (let i = 0; i < positions.length; i += 3) {
    const colour = colours.slice(i, i + 3)
    const is = (/** @type {string} */ hex) => rgb(hex).every((value, k) => Math.abs(colour[k] - value) < 1e-6)
    corners.push({ point: positions.slice(i, i + 3), oar: is(oarColour), post: is(postColour) })
  }
  return corners
}
const inside = (/** @type {number[]} */ [x, y], /** @type {number[][]} */ ring) => {
  let result = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [x1, y1] = ring[i], [x2, y2] = ring[j]
    if (y1 > y !== y2 > y && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1) result = !result
  }
  return result
}

test('the rowers sit or stand inside the hull and their oars and paddles reach the water outside it', () => {
  for (const edition of settlementEditions) {
    for (const type of ['logboat', 'plank-boat']) {
      const feature = underWay(edition).find(({ properties }) => properties.boat === type)
      const { length, beam, height } = feature.properties
      // The boat's outline, turned to a heading of its own, in local metres.
      const outline = hullOutline({ centre: [40, -25], u: [Math.cos(0.7), Math.sin(0.7)], halfLength: length / 2, halfWidth: beam / 2 })
      const corners = crewCorners(earlyCrew(edition, 'boat-under-way', type), outline, height)
      const where = `${type} in ${edition}`
      const body = corners.filter(corner => !corner.oar && !corner.post)
      assert.ok(body.length > 300, where + ': a figure')
      // The figure stands on the floor, inside the gunwale; only the hands on the oar or paddle, above it, reach over the
      // side, and by no more than 0.1 m.
      const floor = 0.35 * height
      const { frame } = outlineFrame(outline, height)
      const station = (/** @type {number[]} */ [x, y]) => ((x - 40) * Math.cos(0.7) + (y + 25) * Math.sin(0.7)) / frame.length + 0.5
      const out = (/** @type {number[]} */ point) => {
        const across = -(point[0] - 40) * Math.sin(0.7) + (point[1] + 25) * Math.cos(0.7)
        return Math.abs(across) - frame.half(station(point), Math.sign(across) || 1)
      }
      assert.ok(body.every(({ point }) => point[2] > height + 0.15 || inside(point, outline)), where + ': the figure inside the hull')
      assert.ok(body.every(({ point }) => out(point) < 0.1), where + ': ' + Math.max(...body.map(({ point }) => out(point))).toFixed(3) + ' m over the side')
      assert.ok(Math.abs(Math.min(...body.map(({ point }) => point[2])) - floor) < 0.06, where + ': on the floor')
      const oar = corners.filter(corner => corner.oar).map(({ point }) => point)
      assert.ok(oar.length, where + ': an oar or paddle')
      const tip = oar.reduce((low, point) => point[2] < low[2] ? point : low)
      assert.ok(Math.abs(tip[2]) < 0.06, where + ': the blade at the water, ' + tip[2].toFixed(3))
      assert.ok(!inside(tip, outline), where + ': the blade outside the hull')
      // Below the gunwale no part of the oar or paddle lies inside the hull.
      assert.ok(oar.every(point => point[2] > height - 0.02 || !inside(point, outline)), where + ': the oar clear of the hull')
    }
  }
})

test('a hull frame read from an early outline matches the hull drawn from it', () => {
  const outline = hullOutline({ centre: [0, 0], u: [0, 1], halfLength: 3.5, halfWidth: 0.7 })
  const { frame, toLocal } = outlineFrame(outline, 0.4)
  assert.equal(frame.length, 7)
  assert.equal(frame.open, true)
  // Widest from half the way to the stern to 0.4 of the way to the bow, pointed at both ends.
  assert.ok(Math.abs(frame.half(0.5) - 0.7) < 1e-9 && Math.abs(frame.half(0.5, -1) - 0.7) < 1e-9)
  assert.ok(frame.half(0) < 1e-9 && frame.half(1) < 1e-9)
  assert.ok(Math.abs(frame.half(0.125) - 0.35) < 1e-9)
  assert.equal(frame.gunwale(0.5), 0.4)
  assert.ok(Math.abs(frame.deck(0.5) - 0.14) < 1e-9)
  // The bow lies forward, port to the left of it.
  assert.deepEqual(toLocal([3.5, 0, 0]).map(value => Math.round(value * 1e6) / 1e6), [0, 3.5, 0])
  assert.deepEqual(toLocal([0, 0.7, 0.4]).map(value => Math.round(value * 1e6) / 1e6), [-0.7, 0, 0.4])
})

test('a paddler draws the paddle from the catch ahead of the hips back past them, beside the hull', () => {
  const form = { hull: 'flat', lengthM: 6.4, beamM: 0.7, freeboardM: 0.3, colours: { hull: '#6b5843' } }
  const frame = hullFrame(/** @type {any} */ (form))
  const builder = createBuilder()
  crewTriangles(builder, /** @type {any} */ ({ ...form, crew: [{ at: 0.45, side: 0, pose: 'paddle', oarSide: -1 }] }), frame, { detail: 'high' })
  assert.equal(builder.animated, true)
  const paddle = (/** @type {'positions' | 'stroke'} */ pose) => builder.finishes.flatMap((_, i) => [0, 1, 2].map(k => i * 9 + k * 3))
    .filter(at => rgb(oarColour).every((value, k) => Math.abs(builder.colours[at + k] - value) < 1e-6))
    .map(at => builder[pose].slice(at, at + 3))
  const lowest = (/** @type {number[][]} */ points) => points.reduce((low, point) => point[2] < low[2] ? point : low)
  const [rest, stroke] = [lowest(paddle('positions')), lowest(paddle('stroke'))]
  assert.ok(Math.abs(rest[2]) < 0.06 && Math.abs(stroke[2]) < 0.06, 'the blade at the water')
  assert.ok(rest[0] > frame.x(0.45) + 0.3, 'the catch ahead of the hips')
  assert.ok(stroke[0] < rest[0] - 0.5, 'drawn aft by the pull')
  assert.ok(rest[1] < -frame.half(0.5, -1) && stroke[1] < -frame.half(0.5, -1), 'to starboard, outside the hull')
})

test('the 3D scene draws a crew on each boat under way, each triangle naming its boat, and colours it by its grade in an inspection', () => {
  for (const edition of ['c840', 'c1100']) {
    const blocks = prepareEarlyBlocks(settlement[edition])
    const origin = maplibregl.MercatorCoordinate.fromLngLat([12.335, 45.435])
    const scale = origin.meterInMercatorCoordinateUnits()
    const crewed = (/** @type {import('three').Group} */ group) => {
      const mesh = /** @type {any} */ (group.getObjectByName('early-boat-crews'))
      if (!mesh) return { mesh, ids: new Set() }
      const { ids, faces } = mesh.geometry.userData.faceRecords
      return { mesh, ids: new Set([...faces].map(face => ids[face])) }
    }
    const { mesh: plain, ids } = crewed(earlyBlockRoofGroup(blocks, origin, scale))
    assert.deepEqual([...ids].sort(), underWay(edition).map(({ properties }) => properties.id).sort(), edition)
    // Each face lies within a few metres of the boat it names: the crew and its oars stay on and beside their own hull.
    const { ids: names, faces } = plain.geometry.userData.faceRecords
    const position = plain.geometry.getAttribute('position')
    const local = (/** @type {number[]} */ [lng, lat]) => {
      const point = maplibregl.MercatorCoordinate.fromLngLat([lng, lat])
      return [(point.x - origin.x) / scale, (origin.y - point.y) / scale]
    }
    const centres = new Map(underWay(edition).map(({ properties, geometry }) => {
      const ring = geometry.coordinates[0].slice(0, -1).map(local)
      return [properties.id, [0, 1].map(axis => ring.reduce((sum, point) => sum + point[axis], 0) / ring.length)]
    }))
    let furthest = 0
    for (let face = 0; face < Math.min(faces.length, position.count / 3); face++) {
      const centre = centres.get(names[faces[face]])
      assert.ok(centre, edition + ': face ' + face + ' names a boat under way')
      for (let k = 0; k < 3; k++) {
        furthest = Math.max(furthest, Math.hypot(position.getX(3 * face + k) - centre[0], position.getY(3 * face + k) - centre[1]))
      }
    }
    assert.ok(furthest < 5, edition + ': a crew face ' + furthest.toFixed(2) + ' m from its own boat')
    assert.equal(faces.length, position.count / 3, edition + ': one record for each face')
    const { mesh } = crewed(earlyBlockRoofGroup(blocks, origin, scale, 'roof'))
    const colours = mesh.geometry.getAttribute('color').array
    const neutral = earlyBlockRoofGroup(blocks, origin, scale, 'roof').children
      .find((/** @type {any} */ child) => child.material?.name === 'early-block-craft-grade-N').material.color.toArray()
    for (let i = 0; i < colours.length; i += 3) assert.deepEqual([...colours.slice(i, i + 3)].map(value => Math.round(value * 1e4)), neutral.map(value => Math.round(value * 1e4)))
  }
})

test('an inspection shows the crew attribute that answers each of the map’s attributes', () => {
  const attributes = ['propulsion', 'count', 'stance', 'oars', 'position', 'appearance', 'date']
  // Each grade names its attribute, so the test tells every mapping apart.
  const crew = /** @type {any} */ ({ grades: Object.fromEntries(attributes.map(attribute => [attribute, { grade: attribute }])) })
  const shown = Object.fromEntries(['position', 'footprint', 'height', 'roof', 'appearance', 'material', 'colour', 'date']
    .map(attribute => [attribute, earlyCrewGrade(crew, attribute)]))
  assert.deepEqual(shown, {
    position: 'position', footprint: 'oars', height: 'stance', roof: 'N', appearance: 'appearance', material: 'appearance',
    colour: 'appearance', date: 'date',
  })
})

test('a crew is lifted with the water or ground under its boat', () => {
  const outline = hullOutline({ centre: [12, 30], u: [0.6, 0.8], halfLength: 3.5, halfWidth: 0.7 })
  const properties = { item: 'boat-under-way', boat: 'plank-boat', height: 0.4 }
  const [level, raised] = [0, 1.25].map(base => {
    const batch = earlyCrewBatch('c1100')
    batch.add(properties, outline, 0, base)
    return batch.positions
  })
  assert.ok(level.length > 0 && level.length === raised.length)
  for (let i = 0; i < level.length; i++) assert.ok(Math.abs(raised[i] - level[i] - (i % 3 === 2 ? 1.25 : 0)) < 1e-9, 'corner value ' + i)
})
