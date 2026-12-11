import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import maplibregl from 'maplibre-gl'
import { editions, outputPath } from '../scripts/early-settlement.mjs'
import { prepareEarlyBlocks } from '../src/early-block-groups.js'
import { earlyBlockRoofGroup } from '../src/early-block-roofs.js'
import { reliefHeight } from '../src/early-relief.js'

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

test('on the relief at every water level, no ground rises through a conjectural house, landing, boat or fence, and none floats', () => {
  for (const edition of editions) {
    const blocks = prepareEarlyBlocks(outputs[edition])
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
      for (const mesh of group.children) {
        const records = mesh.geometry.userData.faceRecords
        const positions = mesh.geometry.getAttribute('position').array
        if (mesh.name === 'early-block-shadow') continue
        // The walls of the houses and the sides of the landings reach under the ground; every other point stands on or above it.
        const wall = mesh.material.name.startsWith('early-block-wall-')
        const fence = mesh.material.name.startsWith('early-block-fence-')
        const craft = mesh.material.name.startsWith('early-block-craft-')
        for (let i = 0; i < positions.length; i += 9) {
          const id = records?.ids[records.faces[i / 9]]
          if (id) drawn.add(id)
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
    }
  }
})

test('a boat drawn up on a bank keeps the ink of its rim on the rim of its draped hull', () => {
  const collection = outputs.c700
  const boat = collection.features.find(({ properties }) => properties.id === 'c700-torcello-boat-026')
  assert.ok(boat?.properties.drawn_up)
  const blocks = prepareEarlyBlocks({ ...collection, features: [boat] })
  const ground = (x, y) => reliefHeight('c700', 'low', lngLat(x, y))
  const group = earlyBlockRoofGroup(blocks, origin, scale, '', { water: 'low', ground: point => reliefHeight('c700', 'low', point) })
  const ink = group.children.find(({ name }) => name === 'early-block-conjectural-ink')
  const positions = ink.geometry.getAttribute('position').array
  const freeboard = Number(boat.properties.height)
  // Along each segment of the line, not only at its ends.
  for (let i = 0; i < positions.length; i += 6) {
    for (const t of [0, 0.25, 0.5, 0.75, 1]) {
      const [x, y, z] = [0, 1, 2].map(axis => positions[i + axis] + (positions[i + 3 + axis] - positions[i + axis]) * t)
      const above = z - ground(x, y)
      assert.ok(Math.abs(above - freeboard) <= 0.05, `the rim line stands ${above.toFixed(2)} m above the ground, the rim ${freeboard} m`)
    }
  }
})
