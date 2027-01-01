import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import maplibregl from 'maplibre-gl'
import { editions, outputPath } from '../scripts/early-settlement.mjs'
import { prepareEarlyBlocks } from '../src/early-block-groups.js'
import { earlyBlockRoofGroup } from '../src/early-block-roofs.js'
import { centroid, hullTriangles } from '../src/early-boats.js'
import { bankSlope, reliefHeight } from '../src/early-relief.js'
import { hullOutline } from '../src/early-settlement-water.js'

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const outputs = Object.fromEntries(editions.map(edition => [edition, JSON.parse(read(outputPath(edition)))]))
const origin = maplibregl.MercatorCoordinate.fromLngLat([12.335, 45.435])
const scale = origin.meterInMercatorCoordinateUnits()
const local = ([lng, lat]) => {
  const point = maplibregl.MercatorCoordinate.fromLngLat([lng, lat])
  return [(point.x - origin.x) / scale, (origin.y - point.y) / scale]
}
const lngLat = (x, y) => new maplibregl.MercatorCoordinate(origin.x + x * scale, origin.y - y * scale, 0).toLngLat().toArray()
/** Points every quarter metre along a line in local metres. */
const along = line => line.slice(1).flatMap((b, i) => {
  const a = line[i]
  const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 4)
  return Array.from({ length: steps + 1 }, (_, k) => [a[0] + (b[0] - a[0]) * k / steps, a[1] + (b[1] - a[1]) * k / steps])
})
/** An upright triangle as `lowestOver` reads it: the line it stands on, between its two corners farthest apart in plan,
 * and each corner's height and place along that line. */
function standing(t) {
  const corners = [0, 1, 2].map(k => [t[k * 3], t[k * 3 + 1], t[k * 3 + 2]])
  const pairs = [[0, 1], [1, 2], [0, 2]].map(([i, j]) => [i, j, Math.hypot(corners[j][0] - corners[i][0], corners[j][1] - corners[i][1])])
  const [i, j, length] = pairs.reduce((best, pair) => pair[2] > best[2] ? pair : best)
  if (!(length > 0)) return undefined
  const [dx, dy] = [(corners[j][0] - corners[i][0]) / length, (corners[j][1] - corners[i][1]) / length]
  return { dx, dy, across: corners[i][0] * dy - corners[i][1] * dx, along: corners.map(([x, y]) => x * dx + y * dy), heights: corners.map(c => c[2]) }
}

/** The lowest height over a point of the upright triangles standing on a line through it, or Infinity where none does. */
function lowestOver(triangles, [px, py]) {
  let lowest = Infinity
  for (const line of triangles) {
    if (!line) continue
    const { dx, dy, across, along, heights } = line
    if (Math.abs(across - (px * dy - py * dx)) > 0.01) continue
    const here = px * dx + py * dy
    const u = along.map(value => value - here)
    for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) {
      if (Math.min(u[a], u[b]) > 0.005 || Math.max(u[a], u[b]) < -0.005) continue
      const share = Math.abs(u[b] - u[a]) < 1e-6 ? 0 : Math.min(1, Math.max(0, -u[a] / (u[b] - u[a])))
      lowest = Math.min(lowest, heights[a] + (heights[b] - heights[a]) * share,
        ...(Math.abs(u[a] - u[b]) < 1e-6 ? [heights[a], heights[b]] : []))
    }
  }
  return lowest
}

/** The steepest a moored hull may heel, as its rise per metre of beam. A boat on open water, and a ship at every level,
 * floats: its gunwales stand within 5 cm of level, the contact tolerance used throughout this file. A boat drawn up on the
 * marsh, or aground at low water, may lean with its bed, but by less than half a bank's slope, so none lies on a bank's side. */
const heelLimit = ({ kind, drawn_up: drawnUp, beam }, water) =>
  kind === 'ship' || (!drawnUp && water !== 'low') ? 0.05 / beam : bankSlope / 2
const degreesOf = slope => Math.atan(slope) * 180 / Math.PI

// One test for each edition, so `--test-name-pattern` can run them apart.
for (const edition of editions) {
  test(`c. ${edition.slice(1)}: on the relief at every water level, no ground rises through a conjectural house, landing, boat or fence, none floats, and no moored hull heels on a bank`, t => {
    const blocks = prepareEarlyBlocks(outputs[edition])
    // Read from the output itself, so a mooring lost on the way to the mesh is missed. Boats under way are not moored.
    const moored = outputs[edition].features.map(({ properties }) => properties).filter(({ item }) => item === 'boat' || item === 'ship')
    const counted = outputs[edition].features.filter(({ properties }) => properties.kind === 'block-group')
      .reduce((sum, { properties: { boats, ships } }) => sum + boats + ships, 0)
    assert.ok(moored.length > 0 && moored.length === counted, `${edition}: ${moored.length} moorings, ${counted} counted by nucleus`)
    const heeled = []
    for (const water of /** @type {const} */ (['low', 'working', 'high'])) {
      // The relief under a point, read once for each millimetre.
      const heights = new Map()
      const ground = (x, y) => {
        const key = Math.round(x * 1000) * 2 ** 26 + Math.round(y * 1000)
        if (!heights.has(key)) heights.set(key, reliefHeight(edition, water, lngLat(x, y)))
        return heights.get(key)
      }
      const group = earlyBlockRoofGroup(blocks, origin, scale, '', { water, ground: point => reliefHeight(edition, water, point) })
      /** @type {Map<string, ReturnType<typeof standing>[]>} */
      const upright = new Map()
      const drawn = new Set()
      /** @type {Map<string, Float32Array>} The hull of each boat and ship, the first 72 points of its mesh. */
      const hullOf = new Map()
      for (const mesh of group.children) {
        const records = mesh.geometry.userData.faceRecords
        const positions = mesh.geometry.getAttribute('position').array
        if (mesh.name === 'early-block-shadow') continue
        if (mesh.material.name === 'early-block-roof-conjectural-timber') {
          assert.equal(mesh.geometry.getAttribute('color').count, positions.length / 3, edition + ' landing joint shading')
        }
        // The walls of the houses and the sides of the landings reach under the ground; every other point stands on or above it.
        const wall = mesh.material.name.startsWith('early-block-wall-')
        const fence = mesh.material.name.startsWith('early-block-fence-')
        const craft = mesh.material.name.startsWith('early-block-craft-')
        for (let i = 0; i < positions.length; i += 9) {
          const id = records?.ids[records.faces[i / 9]]
          if (id) drawn.add(id)
          if (craft && !hullOf.has(id)) hullOf.set(id, positions.subarray(i, i + 216))
          if (wall || fence) {
            if (!upright.has(id)) upright.set(id, [])
            upright.get(id).push(standing([...positions.subarray(i, i + 9)]))
          }
          if (wall) continue
          for (let k = i; k < i + 9 && k < positions.length; k += 3) {
            const below = ground(positions[k], positions[k + 1]) - positions[k + 2]
            assert.ok(below <= 0.05, `${edition} ${water} ${id ?? mesh.name}: ground ${below.toFixed(2)} m above a point`)
          }
          if (craft) {
            // Nor does the ground rise through a hull between its points: at the middle of each triangle and of each side.
            const point = weights => [0, 1, 2].map(axis => weights.reduce((sum, w, k) => sum + w * positions[i + k * 3 + axis], 0))
            for (const weights of [[1 / 3, 1 / 3, 1 / 3], [0.5, 0.5, 0], [0, 0.5, 0.5], [0.5, 0, 0.5]]) {
              const [x, y, z] = point(weights)
              const below = ground(x, y) - z
              assert.ok(below <= 0.05, `${edition} ${water} ${id}: ground ${below.toFixed(2)} m through the hull`)
            }
          }
        }
      }
      for (const { geometry, properties } of blocks.parts) {
        const { id, kind, item } = properties
        if (!drawn.has(id)) {
          // Only the houses on marsh at high water, with their landings, boats and plots, are left out.
          assert.ok(water === 'high' && properties.marsh_at_high, `${edition} ${water} ${id} is drawn`)
          continue
        }
        if (kind === 'roof-unit' || kind === 'landing') {
          // Along each wall the wall reaches down to the ground: no sky shows under it.
          for (const point of along(geometry.coordinates[0].map(local))) {
            const gap = lowestOver(upright.get(id) ?? [], point) - ground(...point)
            assert.ok(gap <= 0.05, `${edition} ${water} ${id}: a gap of ${gap.toFixed(2)} m under the wall`)
          }
        }
        if (kind === 'fence' || kind === 'open-plot') {
          // The fence stands on the ground or the bed along its whole run, sunk no deeper than the drawn ground bends between samples.
          const line = kind === 'fence' ? geometry.coordinates : geometry.coordinates[0]
          for (const point of along(line.map(local))) {
            const sunk = ground(...point) - lowestOver(upright.get(id) ?? [], point)
            assert.ok(sunk <= 0.2, `${edition} ${water} ${id}: the ground ${sunk.toFixed(2)} m over the fence's foot`)
          }
        }
        if (item === 'boat-under-way') {
          const centre = geometry.coordinates[0].slice(0, -1).map(local).reduce(([x, y], [px, py], _, { length }) => [x + px / length, y + py / length], [0, 0])
          assert.equal(ground(...centre), 0, `${edition} ${water} ${id} under way on dry ground`)
        }
      }
      const states = new Map()
      for (const mooring of moored) {
        const { id, kind, drawn_up: drawnUp, marsh_at_high: marshAtHigh } = mooring
        if (water === 'high' && marshAtHigh) continue
        const hull = hullOf.get(id)
        assert.ok(hull, `${edition} ${water} ${id}: no hull to measure`)
        // The shoulders, corners 1 and 5 of the outline, face each other across the keel; corner i is point 12i + 5 of the hull.
        const [port, starboard] = [1, 5].map(corner => [...hull.subarray((corner * 12 + 5) * 3, (corner * 12 + 6) * 3)])
        const heel = Math.abs(port[2] - starboard[2]) / Math.hypot(port[0] - starboard[0], port[1] - starboard[1])
        assert.ok(Number.isFinite(heel), `${edition} ${water} ${id}: its heel cannot be measured`)
        const state = kind === 'ship' ? 'ships' : drawnUp ? 'drawn up' : 'on water'
        if (!states.has(state)) states.set(state, [])
        states.get(state).push({ id, heel })
        if (heel > heelLimit(mooring, water)) heeled.push({ name: `${water} ${id} (${state})`, heel })
      }
      for (const [state, hulls] of states) {
        const worst = hulls.reduce((most, hull) => hull.heel > most.heel ? hull : most)
        t.diagnostic(`${edition} ${water}, ${hulls.length} ${state}: greatest heel ${degreesOf(worst.heel).toFixed(1)}° (${worst.id})`)
      }
    }
    heeled.sort((a, b) => b.heel - a.heel)
    assert.equal(heeled.length, 0, `${edition}: ${heeled.length} moored hulls heel too far, the worst ` +
      heeled.slice(0, 10).map(({ name, heel }) => `${name} ${degreesOf(heel).toFixed(1)}°`).join(', '))
  })
}

/** The boats and ships of a collection as drawn on some ground, beside the same hulls on level water. */
function drawHulls(collection, water, ground, only = () => true) {
  const blocks = prepareEarlyBlocks({ ...collection, features: collection.features
    .filter(({ properties }) => ['boat', 'ship'].includes(properties.kind) && only(properties)) })
  const group = earlyBlockRoofGroup(blocks, origin, scale, '', { water, ground })
  const { geometry } = group.children.find(({ material }) => material.name.startsWith('early-block-craft-'))
  const { ids, faces } = geometry.userData.faceRecords
  const starts = new Map()
  faces.forEach((face, i) => { if (!starts.has(ids[face])) starts.set(ids[face], i * 9) })
  const points = values => Array.from({ length: values.length / 3 }, (_, i) => [...values.slice(i * 3, i * 3 + 3)])
  const drawn = blocks.parts.filter(({ properties }) => starts.has(properties.id)).map(({ geometry: { coordinates }, properties }) => {
    const outline = coordinates[0].slice(0, -1).map(local)
    const level = hullTriangles(outline, Number(properties.height)).hull
    const start = starts.get(properties.id)
    return { id: properties.id, outline, level: points(level), placed: points(geometry.getAttribute('position').array.slice(start, start + level.length)) }
  })
  return { drawn, ink: group.children.find(({ name }) => name === 'early-block-conjectural-ink') }
}
const hulls = (edition, water, only) => drawHulls(outputs[edition], water, point => reliefHeight(edition, water, point), only)
const apart = (a, b) => Math.hypot(...a.map((value, axis) => value - b[axis]))

const mix = (a, b, t) => a.map((value, axis) => value + (b[axis] - value) * t)

/** A placed hull keeps its built shape, no ground rises through it, and it touches the ground or water on every side of its middle. */
function assertRests({ outline, level, placed }, ground, name) {
  // Four corners of the hull that lie in no one plane fix every other: the bow, two shoulders and the bow's waterline.
  const fixed = [0, 1, 2, 5]
  for (const [i, point] of placed.entries()) {
    for (const k of fixed) assert.ok(Math.abs(apart(point, placed[k]) - apart(level[i], level[k])) < 0.005, `${name} bends`)
  }
  // The underside, from its middle out to the waterline and up the flare. Each side of the outline has six points in the hull.
  const sides = outline.map((_, i) => placed.slice(i * 12, i * 12 + 6))
  const middle = [0, 1, 2].map(axis => sides.reduce((sum, [point]) => sum + point[axis], 0) / sides.length)
  const touching = []
  for (const [a, b, c, , , d] of sides) {
    for (let t = 0; t < 1; t += 0.05) {
      const [foot, rim] = [mix(a, b, t), mix(d, c, t)]
      const under = [...Array.from({ length: 13 }, (_, k) => mix(middle, foot, k / 12)), mix(foot, rim, 0.5), rim]
      for (const [x, y, z] of under) {
        const clear = z - ground(x, y)
        assert.ok(clear >= -0.05, `${name}: ground ${(-clear).toFixed(2)} m through the hull`)
        if (clear <= 0.05) touching.push([x - middle[0], y - middle[1]])
      }
    }
  }
  for (let k = 0; k < 16; k++) {
    const [dx, dy] = [Math.cos(k * Math.PI / 8), Math.sin(k * Math.PI / 8)]
    assert.ok(touching.some(([x, y]) => x * dx + y * dy >= -0.05), `${name} rests on one side only`)
  }
}

test('every boat and ship of c. 840 keeps its built shape on the relief and rests on ground or water on every side of its middle', () => {
  for (const water of /** @type {const} */ (['low', 'working', 'high'])) {
    const { drawn } = hulls('c840', water)
    assert.ok(drawn.some(({ id }) => id === 'c840-ducal-centre-houses-boat-041'))
    for (const hull of drawn) assertRests(hull, (x, y) => reliefHeight('c840', water, lngLat(x, y)), `${water} ${hull.id}`)
  }
})

// A boat 6.4 m by 1.6 m on ground given in its own frame: metres toward its bow, and metres to port. `pitch` and `roll`
// are the angles in degrees by which its bow and its port side rise.
const headings = [0, 37, 90, 211]
function boatOn(ground, heading) {
  const [cos, sin] = [Math.cos(heading * Math.PI / 180), Math.sin(heading * Math.PI / 180)]
  const outline = hullOutline({ centre: [0, 0], u: [cos, sin], halfLength: 3.2, halfWidth: 0.8 })
  const [mx, my] = centroid(outline)
  const at = (x, y) => ground((x - mx) * cos + (y - my) * sin, (y - my) * cos - (x - mx) * sin)
  const boat = outputs.c840.features.find(({ properties }) => properties.kind === 'boat')
  const feature = { ...boat, geometry: { type: 'Polygon', coordinates: [[...outline, outline[0]].map(point => lngLat(...point))] } }
  const { drawn: [hull] } = drawHulls({ ...outputs.c840, features: [feature] }, 'working', point => at(...local(point)))
  // Each side of the outline has twelve points in the mesh; the sixth is its first corner on the gunwale.
  const rim = hull.outline.map((_, i) => hull.placed[i * 12 + 5])
  const rise = (from, to) => Math.asin((to[2] - from[2]) / apart(from, to)) * 180 / Math.PI
  return { hull, at, pitch: rise(rim[3], rim[0]), roll: rise(rim[5], rim[1]) }
}

for (const [name, ground] of Object.entries({
  'with its bow on a quay 1.5 m high': along => along > 2.4 ? 1.5 : 0,
  'with only the tip of its bow on a quay 1.5 m high': along => along > 3 ? 1.5 : 0,
  'with its bow on a post a little off its keel': (along, across) => Math.hypot(along - 2.5, across - 0.01) < 0.3 ? 1 : 0,
  'with its bow up an even bank': along => Math.max(0, 0.3 * along),
  'along a ridge that falls away evenly on both sides': (_, across) => 1 - 0.8 * Math.abs(across),
  'along a sloping ridge': (along, across) => 1 + 0.2 * along - 0.8 * Math.abs(across),
})) {
  test(`a boat ${name} does not roll`, () => {
    for (const heading of headings) {
      const { hull, at, pitch, roll } = boatOn(ground, heading)
      assert.ok(Math.abs(roll) < 0.5, `heading ${heading}: rolls ${roll.toFixed(1)}°`)
      if (!name.startsWith('along a ridge')) assert.ok(pitch > 5, `heading ${heading}: pitches ${pitch.toFixed(1)}°`)
      assertRests(hull, at, `heading ${heading}`)
    }
  })
}

test('a boat on ground that slopes across it heels with the slope, to either side', () => {
  const degrees = slope => Math.atan(slope) * 180 / Math.PI
  for (const heading of headings) {
    for (const side of [1, -1]) {
      const even = boatOn((_, across) => 1 + side * 0.25 * across, heading)
      assert.ok(Math.abs(even.roll - side * degrees(0.25)) < 0.3, `heading ${heading}: rolls ${even.roll.toFixed(1)}° on an even slope`)
      assert.ok(Math.abs(even.pitch) < 0.3, `heading ${heading}: pitches ${even.pitch.toFixed(1)}° on an even slope`)
      assertRests(even.hull, even.at, `even slope, heading ${heading}`)
      // Up a bank and across it at once: the bow and one side rise together.
      const both = boatOn((along, across) => 1 + 0.15 * along + side * 0.25 * across, heading)
      assert.ok(Math.abs(both.pitch - degrees(0.15)) < 0.5, `heading ${heading}: pitches ${both.pitch.toFixed(1)}° on a slanting slope`)
      assert.ok(Math.abs(both.roll - side * degrees(0.25)) < 0.5, `heading ${heading}: rolls ${both.roll.toFixed(1)}° on a slanting slope`)
      assertRests(both.hull, both.at, `slanting slope, heading ${heading}`)
      // One side on a bank, the other on the water.
      const bank = boatOn((_, across) => Math.max(0, 0.6 * side * across), heading)
      assert.ok(side * bank.roll > 5 && side * bank.roll < degrees(0.6), `heading ${heading}: rolls ${bank.roll.toFixed(1)}° on a bank`)
      assertRests(bank.hull, bank.at, `bank, heading ${heading}`)
    }
  }
})

test('a boat drawn up on a bank keeps the ink of its rim on the rim of its hull', () => {
  const { drawn: [{ level, placed }], ink } = hulls('c700', 'low', ({ id, drawn_up: drawnUp }) => id === 'c700-torcello-boat-026' && drawnUp)
  const top = Math.max(...level.map(point => point[2]))
  const rim = placed.filter((_, i) => level[i][2] === top)
  const positions = ink.geometry.getAttribute('position')
  assert.equal(positions.count, 12)
  for (let i = 0; i < positions.count; i++) {
    const end = [positions.getX(i), positions.getY(i), positions.getZ(i)]
    assert.ok(rim.some(point => apart(point, end) < 1e-3), 'an end of the rim line stands on the rim')
  }
})
