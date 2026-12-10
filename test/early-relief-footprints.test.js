import assert from 'node:assert/strict'
import test from 'node:test'
import { featureFilter } from '@maplibre/maplibre-gl-style-spec'
import {
  footprintGround, reliefCells, reliefEditions, reliefHeight, reliefTile, revetmentSlope, terraces,
} from '../src/early-relief.js'
import { earlyStyle } from '../src/early-style.js'
import { localFrame, prismShadow } from '../src/ground-relief.js'
import { churchReadings, torcelloHouseReading } from '../src/state.js'

globalThis.location ??= /** @type {any} */ (new URL('https://example.com'))

const scenarios = /** @type {const} */ (['low', 'working', 'high'])
const mercatorX = (/** @type {number} */ lng) => (lng + 180) / 360
const mercatorY = (/** @type {number} */ lat) => (1 - Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) / Math.PI) / 2

/** Whether a point lies in a polygon, by the even-odd rule over all its rings. */
function includesPoint(rings, [x, y]) {
  let result = false
  for (const ring of rings) {
    for (let i = 1; i < ring.length; i++) {
      const [x1, y1] = ring[i - 1]
      const [x2, y2] = ring[i]
      if ((y1 > y) !== (y2 > y) && x < x1 + (y - y1) * (x2 - x1) / (y2 - y1)) result = !result
    }
  }
  return result
}

/** Each extruded polygon the 3D view draws in an edition at a water level, across every reading. */
function volumes(eraId, water) {
  /** @type {Map<string, {id: string, polygon: number[][][], top: number, base: number}>} */
  const found = new Map()
  for (const reading of churchReadings) {
    for (const houses of ['', torcelloHouseReading]) {
      const style = earlyStyle(eraId, { water, reading, arcades: houses })
      const layer = style.layers.find(({ id }) => id === 'early-site-volume')
      const filter = featureFilter(/** @type {any} */ (layer).filter)
      const source = /** @type {any} */ (style.sources['early-sites']).data
      for (const { geometry, properties } of source.features) {
        if (!filter.filter({ zoom: 17 }, { type: 3, properties, geometry: [] })) continue
        const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
        for (const [index, polygon] of polygons.entries()) {
          found.set(`${properties.id} ${index}`, {
            id: `${properties.id} ${index}`, polygon, top: Number(properties.height), base: Number(properties.base) || 0,
          })
        }
      }
    }
  }
  return [...found.values()]
}

/** Where MapLibre stands an extrusion on the terrain: the mean of its rings' points, leaving out each closing point. */
function centroid(polygon) {
  const points = polygon.flatMap(ring => ring.slice(0, -1))
  return [0, 1].map(axis => points.reduce((sum, point) => sum + point[axis], 0) / points.length)
}

/** Points about every half metre over a polygon's footprint. */
function footprintPoints(polygon) {
  const [lngs, lats] = [0, 1].map(axis => polygon[0].map(point => point[axis]))
  const [lngStep, latStep] = [0.5 / (111320 * Math.cos(lats[0] * Math.PI / 180)), 0.5 / 111320]
  const points = polygon.flat()
  for (let lng = Math.min(...lngs); lng <= Math.max(...lngs); lng += lngStep) {
    for (let lat = Math.min(...lats); lat <= Math.max(...lats); lat += latStep) {
      if (includesPoint(polygon, [lng, lat])) points.push([lng, lat])
    }
  }
  return points
}

/** Points about every half metre over the shadow the ground shadows draw for a prism (prismShadow). */
function shadowPoints(polygon, top, base) {
  const [lng0, lat0] = polygon[0][0]
  const origin = { x: mercatorX(lng0), y: mercatorY(lat0) }
  const scale = 1 / (40075016.686 * Math.cos(lat0 * Math.PI / 180))
  const toLocal = localFrame(origin, scale)
  const toLngLat = ([x, y]) => [(origin.x + x * scale) * 360 - 180,
    Math.atan(Math.sinh(Math.PI * (1 - 2 * (origin.y - y * scale)))) * 180 / Math.PI]
  /** @type {number[]} */
  const triangles = []
  prismShadow(polygon.map(ring => ring.map(toLocal)), top, triangles, base)
  const points = []
  for (let i = 0; i < triangles.length; i += 9) {
    const [a, b, c] = [0, 3, 6].map(offset => [triangles[i + offset], triangles[i + offset + 1]])
    const steps = Math.max(1, Math.ceil(Math.max(Math.hypot(b[0] - a[0], b[1] - a[1]), Math.hypot(c[0] - a[0], c[1] - a[1])) / 0.5))
    for (let u = 0; u <= steps; u++) {
      for (let v = 0; u + v <= steps; v++) {
        points.push(toLngLat([0, 1].map(axis => a[axis] + (b[axis] - a[axis]) * u / steps + (c[axis] - a[axis]) * v / steps)))
      }
    }
  }
  return points
}

/** The lowest and highest of many numbers. */
const extent = (/** @type {number[]} */ values) => values.reduce(([low, high], value) =>
  [Math.min(low, value), Math.max(high, value)], [Infinity, -Infinity])

// MapLibre lifts each extrusion to the relief at one point and lays its ground shadow flat at
// that height, so the ground must lie level under the volume and its shadow.
test('every volume before 900 stands on level ground with its shadow on that ground', () => {
  const failures = []
  for (const eraId of reliefEditions) {
    for (const water of scenarios) {
      for (const { id, polygon, top, base } of volumes(eraId, water)) {
        const stand = reliefHeight(eraId, water, centroid(polygon))
        const drawn = footprintGround(eraId, water)(polygon[0])
        if (Math.abs(drawn - stand) > 0.05) failures.push(`${eraId} ${water} ${id}: shadow drawn at ${drawn.toFixed(2)} m, volume at ${stand.toFixed(2)} m`)
        const [sunk, buried] = extent(footprintPoints(polygon).map(point => reliefHeight(eraId, water, point) - stand))
        if (buried > 0.3 || sunk < -0.3) {
          failures.push(`${eraId} ${water} ${id}: ground under the walls from ${sunk.toFixed(2)} to +${buried.toFixed(2)} m of ${stand.toFixed(2)} m`)
        }
        const [floats, covers] = extent(shadowPoints(polygon, top, base).map(point => reliefHeight(eraId, water, point) - drawn))
        if (floats < -0.5 || covers > 0.5) {
          failures.push(`${eraId} ${water} ${id}: ground under the shadow from ${floats.toFixed(2)} to +${covers.toFixed(2)} m of ${drawn.toFixed(2)} m`)
        }
      }
    }
  }
  assert.deepEqual(failures, [])
})

// A terrace cuts and builds out the banks around it, so it must leave the water level and steepen
// a bank no further than the revetment slope.
test('the terraces leave the water level and steepen no bank beyond the revetment slope', () => {
  const [z, size] = [14, 512]
  let checked = 0
  for (const eraId of reliefEditions) {
    for (const water of scenarios) {
      const cells = reliefCells(eraId, water)
      for (const { box } of terraces(eraId, water)) {
        const [x0, y0, x1, y1] = box.map(value => Math.floor(value * 2 ** z))
        for (let x = x0; x <= x1; x++) {
          for (let y = y0; y <= y1; y++) {
            const tile = reliefTile(eraId, water, z, x, y)
            const latitude = Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + 0.5) / 2 ** z)))
            const steepest = revetmentSlope * 40075016.686 * Math.cos(latitude) / 2 ** z / size * 1.01
            for (let row = 0; row < size; row++) {
              for (let column = 0; column < size; column++) {
                const i = row * size + column
                if (column > 0) assert.ok(Math.abs(tile[i] - tile[i - 1]) <= steepest, `${eraId} ${water} ${x}/${y} ${column}, ${row}`)
                if (row > 0) assert.ok(Math.abs(tile[i] - tile[i - size]) <= steepest, `${eraId} ${water} ${x}/${y} ${column}, ${row}`)
              }
            }
            // Every pixel of a cell at the water, within a bank's reach of the terrace, stays at the water.
            const reach = 60 / size / 2 ** z
            for (let row = 0; row < size; row += 2) {
              const py = (y * size + row) / size / 2 ** z
              if (py < box[1] - reach || py > box[3] + reach) continue
              for (let column = 0; column < size; column += 2) {
                const px = (x * size + column) / size / 2 ** z
                if (px < box[0] - reach || px > box[2] + reach) continue
                const cell = cells.find(({ box: [left, top, right, bottom], edges }) => px >= left && px <= right && py >= top && py <= bottom &&
                  edges.filter(([ax, ay, bx, by]) => (ay > py) !== (by > py) && px < ax + (py - ay) * (bx - ax) / (by - ay)).length % 2)
                if (cell?.height !== 0) continue
                assert.equal(tile[row * size + column], 0, `${eraId} ${water} ${cell.id} at ${column}, ${row} of ${x}/${y}`)
                checked++
              }
            }
          }
        }
      }
    }
  }
  assert.ok(checked > 0, 'the terraces stand near the water')
})
