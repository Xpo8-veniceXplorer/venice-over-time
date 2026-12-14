import assert from 'node:assert/strict'
import test from 'node:test'
import { featureFilter } from '@maplibre/maplibre-gl-style-spec'
import {
  bankSlope, footprintGround, reliefCells, reliefEditions, reliefHeight, reliefTile, revetmentSlope, terraces,
} from '../src/early-relief.js'
import { earlySceneLandmarks } from '../src/early-reconstruction.js'
import { earlySiteFeatures } from '../src/early-sites.js'
import { earlyMeshSites, earlyStyle } from '../src/early-style.js'
import * as groundRelief from '../src/ground-relief.js'
import { alternativeReading, c1120Readings, churchReadings, torcelloHouseReading } from '../src/state.js'

globalThis.location ??= /** @type {any} */ (new URL('https://example.com'))

const scenarios = /** @type {const} */ (['low', 'working', 'high'])
const mercatorX = (/** @type {number} */ lng) => (lng + 180) / 360
const mercatorY = (/** @type {number} */ lat) => (1 - Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) / Math.PI) / 2
const [z, size] = [14, 512]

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

/** The distance from a point to a ring, 0 inside it. */
function distanceToRing(ring, [x, y]) {
  if (includesPoint([ring], [x, y])) return 0
  return Math.min(...ring.slice(1).map(([bx, by], i) => {
    const [ax, ay] = ring[i]
    const [dx, dy] = [bx - ax, by - ay]
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)))
    return Math.hypot(x - ax - t * dx, y - ay - t * dy)
  }))
}

// The alternative readings the site packets take: the c. 540 houses, and at c. 1120 its two readings together, which
// leave out both their sites (test/early-c1120-edition.test.js checks each alone).
const alternatives = (/** @type {string} */ eraId) => eraId === 'c1120'
  ? ['', alternativeReading(eraId, Object.fromEntries(Object.entries(c1120Readings).map(([key, { value }]) => [key, value])))]
  : ['', torcelloHouseReading]

/** Every reading of an edition that draws a different set of volumes, with the polygons it extrudes. */
function readings(eraId, water) {
  /** @type {Map<string, {options: {reading: string, arcades: string}, volumes: {id: string, polygon: number[][][], top: number, base: number}[]}>} */
  const found = new Map()
  for (const reading of churchReadings) {
    for (const arcades of alternatives(eraId)) {
      const style = earlyStyle(eraId, { water, reading, arcades })
      const layer = style.layers.find(({ id }) => id === 'early-site-volume')
      const filter = featureFilter(/** @type {any} */ (layer).filter)
      const source = /** @type {any} */ (style.sources['early-sites']).data
      const volumes = source.features.filter(({ properties }) => filter.filter({ zoom: 17 }, { type: 3, properties, geometry: [] }))
        .flatMap(({ geometry, properties }) => (geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates)
          .map((polygon, index) => ({ id: `${properties.id} ${index}`, polygon, top: Number(properties.height), base: Number(properties.base) || 0 })))
      const key = volumes.map(({ id }) => id).sort().join()
      if (!found.has(key)) found.set(key, { options: { reading, arcades }, volumes })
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

/**
 * The ground shadow the period scene draws for a prism (prismShadow, kept to the ground at its
 * level by shadowOnGround), as points about every half metre, with the share of the shadow kept.
 */
function drawnShadow(polygon, top, base, level, groundAt) {
  const [lng0, lat0] = polygon[0][0]
  const origin = { x: mercatorX(lng0), y: mercatorY(lat0) }
  const scale = 1 / (40075016.686 * Math.cos(lat0 * Math.PI / 180))
  const toLocal = groundRelief.localFrame(origin, scale)
  const toLngLat = ([x, y]) => [(origin.x + x * scale) * 360 - 180,
    Math.atan(Math.sinh(Math.PI * (1 - 2 * (origin.y - y * scale)))) * 180 / Math.PI]
  /** @type {number[]} */
  const whole = []
  groundRelief.prismShadow(polygon.map(ring => ring.map(toLocal)), top, whole, base)
  const kept = groundRelief.shadowOnGround(whole, point => groundAt(toLngLat(point)), level)
  const area = (/** @type {number[]} */ triangles) => {
    let sum = 0
    for (let i = 0; i < triangles.length; i += 9) {
      sum += Math.abs((triangles[i + 3] - triangles[i]) * (triangles[i + 7] - triangles[i + 1]) -
        (triangles[i + 6] - triangles[i]) * (triangles[i + 4] - triangles[i + 1])) / 2
    }
    return sum
  }
  const points = []
  for (let i = 0; i < kept.length; i += 9) {
    const [a, b, c] = [0, 3, 6].map(offset => [kept[i + offset], kept[i + offset + 1]])
    const steps = Math.max(1, Math.ceil(Math.max(Math.hypot(b[0] - a[0], b[1] - a[1]), Math.hypot(c[0] - a[0], c[1] - a[1])) / 0.5))
    for (let u = 0; u <= steps; u++) {
      for (let v = 0; u + v <= steps; v++) {
        points.push(toLngLat([0, 1].map(axis => a[axis] + (b[axis] - a[axis]) * u / steps + (c[axis] - a[axis]) * v / steps)))
      }
    }
  }
  return { points, share: area(kept) / area(whole) }
}

/** The cell holding each point of a row at Mercator `y`, by x, with each cell's crossings of the row worked out once. */
function cellsAlong(cells, y) {
  const spans = cells.filter(({ box }) => y >= box[1] && y <= box[3]).map(cell => ({
    cell,
    crossings: cell.edges.filter(([, ay, , by]) => (ay > y) !== (by > y)).map(([ax, ay, bx, by]) => ax + (y - ay) * (bx - ax) / (by - ay)),
  }))
  return (/** @type {number} */ x) => spans.find(({ cell: { box }, crossings }) => x >= box[0] && x <= box[2] &&
    crossings.filter(crossing => x < crossing).length % 2)?.cell
}

/** The cell holding a point, in Mercator units. */
const cellAt = (cells, [x, y]) => cellsAlong(cells, y)(x)

/** The lowest and highest of many numbers. */
const extent = (/** @type {number[]} */ values) => values.reduce(([low, high], value) =>
  [Math.min(low, value), Math.max(high, value)], [Infinity, -Infinity])

// A building stands on the land it was built on, never lowered towards the water by its bank.
test('every volume before 900 stands at the surface of the cell it stands on', () => {
  const failures = []
  for (const eraId of reliefEditions) {
    for (const water of scenarios) {
      const cells = reliefCells(eraId, water)
      for (const { options, volumes } of readings(eraId, water)) {
        for (const { id, polygon } of volumes) {
          const [lng, lat] = centroid(polygon)
          const cell = cellAt(cells, [mercatorX(lng), mercatorY(lat)])
          const stand = reliefHeight(eraId, water, [lng, lat], options)
          if (Math.abs(stand - cell.height) > 0.01) failures.push(`${eraId} ${water} ${options.reading} ${id}: stands at ${stand.toFixed(2)} m on ${cell.id} at ${cell.height.toFixed(2)} m`)
        }
      }
    }
  }
  assert.deepEqual(failures, [])
})

// MapLibre lifts each extrusion to the relief at one point and lays its ground shadow flat at
// that height, so the ground must lie level under the volume and under the shadow drawn.
test('every volume before 900 stands on level ground with the shadow drawn on that ground', () => {
  const failures = []
  for (const eraId of reliefEditions) {
    for (const water of scenarios) {
      for (const { options, volumes } of readings(eraId, water)) {
        const groundAt = (/** @type {number[]} */ point) => reliefHeight(eraId, water, point, options)
        for (const { id, polygon, top, base } of volumes) {
          const name = `${eraId} ${water} ${options.reading}${options.arcades ? ` ${options.arcades}` : ''} ${id}`
          const stand = groundAt(centroid(polygon))
          const drawn = footprintGround(eraId, water, options)(polygon[0])
          if (Math.abs(drawn - stand) > 0.05) failures.push(`${name}: shadow drawn at ${drawn.toFixed(2)} m, volume at ${stand.toFixed(2)} m`)
          const [sunk, buried] = extent(footprintPoints(polygon).map(point => groundAt(point) - stand))
          if (buried > 0.3 || sunk < -0.3) failures.push(`${name}: ground under the walls from ${sunk.toFixed(2)} to +${buried.toFixed(2)} m of ${stand.toFixed(2)} m`)
          const { points, share } = drawnShadow(polygon, top, base, drawn, groundAt)
          const [floats, covers] = extent(points.map(point => groundAt(point) - drawn))
          if (floats < -0.5 || covers > 0.5) failures.push(`${name}: ground under the shadow from ${floats.toFixed(2)} to +${covers.toFixed(2)} m of ${drawn.toFixed(2)} m`)
          // A shadow loses only the part over ground below its terrace: here, the water beyond a quay.
          if (share < 0.6) failures.push(`${name}: draws ${(share * 100).toFixed(0)}% of its shadow`)
        }
      }
    }
  }
  assert.deepEqual(failures, [])
})

// A scene model, such as a basilica drawn as a mesh, stands on the relief at its anchor (onRelief), so the
// ground must lie level under its walls as under an extrusion: at every vertex and across its footprint.
test('every scene model on the relief stands with its walls on the ground at every water level', () => {
  const failures = []
  let checked = 0
  for (const eraId of reliefEditions) {
    for (const water of scenarios) {
      for (const reading of churchReadings) {
        for (const arcades of alternatives(eraId)) {
          const { features } = earlySiteFeatures(eraId, reading, arcades, { water })
          const outlines = new Map(features.filter(({ geometry }) => ['Polygon', 'MultiPolygon'].includes(geometry.type))
            .map(({ geometry, properties }) => [properties.id, geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates]))
          const groundAt = (/** @type {number[]} */ point) => reliefHeight(eraId, water, point, { reading, arcades })
          for (const { id, coordinate } of earlySceneLandmarks(eraId, features, reading, arcades, water)) {
            if (!outlines.has(id)) continue
            const stand = groundAt(coordinate)
            for (const polygon of outlines.get(id)) {
              const [sunk, buried] = extent(footprintPoints(polygon).map(point => groundAt(point) - stand))
              if (buried > 0.3 || sunk < -0.3) {
                failures.push(`${eraId} ${water} ${reading}${arcades ? ` ${arcades}` : ''} ${id}: ground under the walls from ${sunk.toFixed(2)} to +${buried.toFixed(2)} m of ${stand.toFixed(2)} m`)
              }
              checked++
            }
          }
        }
      }
    }
  }
  assert.ok(checked > 0)
  assert.deepEqual([...new Set(failures)], [])
})

/** The polygons a reading draws as scene models in place of extrusions, such as a basilica mesh. */
function sceneModels(eraId, water, { reading, arcades }) {
  const { features } = earlySiteFeatures(eraId, reading, arcades)
  const drawn = new Set(earlySceneLandmarks(eraId, features, reading, arcades, water).map(({ id }) => id))
  return features.filter(({ properties }) => earlyMeshSites(eraId).includes(properties.id) &&
    Number(properties.height) > (Number(properties.base) || 0)).flatMap(({ geometry, properties }) => {
    assert.ok(drawn.has(properties.id), `${eraId} ${properties.id} is drawn as a scene model`)
    return geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.type === 'MultiPolygon' ? geometry.coordinates : []
  })
}

// Tiles are drawn per reading, so a reading's terraces hold exactly the volumes it draws: its extrusions and its scene models.
test('each reading levels the ground under its own volumes only', () => {
  for (const eraId of reliefEditions) {
    for (const water of scenarios) {
      for (const { options, volumes } of readings(eraId, water)) {
        assert.equal(terraces(eraId, water, options).flatMap(({ footprints }) => footprints).length,
          volumes.length + sceneModels(eraId, water, options).length, `${eraId} ${water} ${JSON.stringify(options)}`)
      }
    }
  }
})

// A terrace cuts and builds out the banks around it. The water rises only as a quay, within one
// blending margin of an extruded footprint, and no other bank steepens beyond the revetment slope,
// at every zoom the map draws. A scene model builds no quay.
test('the terraces raise the water only as quays and steepen no other bank beyond the revetment slope', () => {
  let checked = 0
  for (const eraId of reliefEditions) {
    for (const water of scenarios) {
      const cells = reliefCells(eraId, water)
      const highest = Math.max(...cells.map(({ height }) => height))
      for (const { options, volumes } of readings(eraId, water)) {
        const rings = volumes.map(({ polygon }) => polygon[0].map(([lng, lat]) => [mercatorX(lng), mercatorY(lat)]))
        const boxes = terraces(eraId, water, options).map(({ box }) => box)
        for (let zoom = 0; zoom <= z; zoom++) {
          const step = 1 / 2 ** zoom / size
          // Within a bank's reach of a terrace: 60 pixels at zoom 14, and at a coarser zoom a diagonal and the pixels a
          // bank from the highest ground spans, at the lagoon's northern edge, where a pixel is narrowest.
          const reach = (zoom === z ? 60 : Math.SQRT2 + Math.ceil(highest / (bankSlope * step * 40075016.686 * Math.cos(46 * Math.PI / 180))) + 1) * step
          const tiles = new Set(boxes.flatMap(box => {
            const [x0, y0, x1, y1] = (zoom === z ? box : [box[0] - reach, box[1] - reach, box[2] + reach, box[3] + reach]).map(value => Math.floor(value * 2 ** zoom))
            return Array.from({ length: (x1 - x0 + 1) * (y1 - y0 + 1) }, (_, i) => `${x0 + i % (x1 - x0 + 1)}/${y0 + Math.floor(i / (x1 - x0 + 1))}`)
          }))
          for (const key of tiles) {
            const [x, y] = key.split('/').map(Number)
            const tile = reliefTile(eraId, water, zoom, x, y, size, options)
            const latitude = Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + 0.5) / 2 ** zoom)))
            const steepest = revetmentSlope * 40075016.686 * Math.cos(latitude) / 2 ** zoom / size * 1.01
            const at = (/** @type {number} */ column, /** @type {number} */ row) => [(x * size + column) * step, (y * size + row) * step]
            // The quays: the pixels MapLibre blends into an extruded footprint, those within a diagonal of it.
            const quay = new Set()
            for (const ring of rings) {
              const [left, top] = [0, 1].map(axis => Math.floor(Math.min(...ring.map(point => point[axis])) / step) - 2)
              const [right, bottom] = [0, 1].map(axis => Math.ceil(Math.max(...ring.map(point => point[axis])) / step) + 2)
              for (let row = Math.max(0, top - y * size); row <= Math.min(size - 1, bottom - y * size); row++) {
                for (let column = Math.max(0, left - x * size); column <= Math.min(size - 1, right - x * size); column++) {
                  if (distanceToRing(ring, at(column, row)) <= Math.SQRT2 * step) quay.add(row * size + column)
                }
              }
            }
            // Every other pixel of a cell at the water, within a bank's reach of a terrace, stays at the water. Zoom 14
            // is checked at every other pixel; the coarser zooms, where a terrace covers a few pixels, at every pixel.
            const stride = zoom === z ? 2 : 1
            for (const box of boxes) {
              const [left, top] = [0, 1].map(axis => Math.max(0, Math.ceil((box[axis] - reach) / step) - [x, y][axis] * size))
              const [right, bottom] = [0, 1].map(axis => Math.min(size - 1, Math.floor((box[axis + 2] + reach) / step) - [x, y][axis] * size))
              for (let row = top + top % stride; row <= bottom; row += stride) {
                // The cells' crossings of a row are found once, and every pixel of the row is compared against them.
                const cellOnRow = cellsAlong(cells, at(0, row)[1])
                for (let column = left + left % stride; column <= right; column += stride) {
                  if (quay.has(row * size + column)) continue
                  const cell = cellOnRow(at(column, row)[0])
                  if (cell?.height !== 0) continue
                  // The message is built only on a failure: these checks run for every pixel of every tile.
                  if (tile[row * size + column] !== 0) assert.equal(tile[row * size + column], 0, `${eraId} ${water} ${options.reading} ${cell.id} at ${column}, ${row} of ${zoom}/${key}`)
                  checked++
                }
              }
            }
            for (let row = 0; row < size; row++) {
              for (let column = 0; column < size; column++) {
                const i = row * size + column
                if (quay.has(i)) continue
                if (column > 0 && !quay.has(i - 1) && !(Math.abs(tile[i] - tile[i - 1]) <= steepest)) assert.fail(`${eraId} ${water} ${zoom}/${key} ${column}, ${row}`)
                if (row > 0 && !quay.has(i - size) && !(Math.abs(tile[i] - tile[i - size]) <= steepest)) assert.fail(`${eraId} ${water} ${zoom}/${key} ${column}, ${row}`)
              }
            }
          }
        }
      }
    }
  }
  assert.ok(checked > 0, 'the terraces stand near the water')
})

// A scene model stands on the relief of the zoom 14 tiles (reliefHeight), and only they level the ground under it.
// At a coarser zoom its footprint is a fraction of a pixel, and a terrace there would raise the lagoon around it. A bank
// only lowers the ground, so away from the extrusions' terraces no pixel near a scene model stands above the surface of
// the cell at its point.
test('below zoom 14 no scene model raises the ground above the surface of its cell', () => {
  let checked = 0
  const failures = []
  for (const eraId of reliefEditions) {
    for (const water of scenarios) {
      const cells = reliefCells(eraId, water)
      const highest = Math.max(...cells.map(({ height }) => height))
      for (const { options } of readings(eraId, water)) {
        const models = new Set(sceneModels(eraId, water, options).map(([[[lng, lat]]]) => `${mercatorX(lng)},${mercatorY(lat)}`))
        const levels = terraces(eraId, water, options)
        const ofModel = (/** @type {{footprints: number[][][]}} */ { footprints }) => footprints.every(([[x, y]]) => models.has(`${x},${y}`))
        const others = levels.filter(level => !ofModel(level)).map(({ box }) => box)
        for (const { box } of levels.filter(ofModel)) {
          const latitude = Math.atan(Math.sinh(Math.PI * (1 - box[1] - box[3])))
          for (let zoom = 0; zoom < z; zoom++) {
            const step = 1 / 2 ** zoom / size
            // Within a diagonal of the terrace, or down a bank from it.
            const rise = bankSlope * step * 40075016.686 * Math.cos(latitude)
            const reach = (Math.SQRT2 + Math.ceil(highest / rise) + 1) * step
            const near = (/** @type {number[]} */ b, /** @type {number[]} */ [px, py]) =>
              px >= b[0] - reach && px <= b[2] + reach && py >= b[1] - reach && py <= b[3] + reach
            const [x0, y0, x1, y1] = [box[0] - reach, box[1] - reach, box[2] + reach, box[3] + reach].map(value => Math.floor(value * 2 ** zoom))
            for (let x = x0; x <= x1; x++) {
              for (let y = y0; y <= y1; y++) {
                const tile = reliefTile(eraId, water, zoom, x, y, size, options)
                for (let row = 0; row < size; row++) {
                  for (let column = 0; column < size; column++) {
                    const point = [(x * size + column) * step, (y * size + row) * step]
                    if (!near(box, point) || others.some(other => near(other, point))) continue
                    const surface = cellAt(cells, point)?.height ?? 0
                    const height = tile[row * size + column]
                    if (height > surface + 1e-4) failures.push(`${eraId} ${water} ${options.reading} z${zoom} ${x}/${y} ${column},${row}: ${height.toFixed(2)} m on ground at ${surface.toFixed(2)} m`)
                    checked++
                  }
                }
              }
            }
          }
        }
      }
    }
  }
  assert.ok(checked > 0)
  assert.deepEqual(failures, [])
})
