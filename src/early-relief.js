import maplibregl from 'maplibre-gl'
import { Group } from 'three'
import { lagoonModel as model } from './early-lagoon-model.js'
import { reliefEditions, reliefExaggeration } from './early-editions.js'
import { earlySiteFeatures } from './early-sites.js'
import { earlyMeshSites } from './early-style.js'
import { shadowStep } from './key-light.js'
import { defaultChurchReading } from './state.js'

// Relief for the lagoon editions in the 3D view. Each cell of the lagoon model
// stands at its schematic surface above the edition's water. Water and the flats under it lie
// level. The land and marsh rise at the same scale as the buildings.
// Each cell climbs to its height up a bank inside its own outline,
// so no water runs up a bank. The bank slope is illustrative. The browser draws the height tiles.
// MapLibre stands each extruded volume on the relief at one point and lays its shadow flat at that
// height, so every volume and its shadow stand on a level terrace (see terraces).
export { reliefEditions, reliefExaggeration }
// Metres of rise per metre inland. An island narrower than twice a bank's reach
// rises to a ridge rather than a level top.
export const bankSlope = 0.6
// A bank built out below a terrace steepens to this slope where it meets the water. Illustrative.
export const revetmentSlope = 3 * bankSlope
const tileSize = 512
// A pixel of a zoom 14 tile covers about 3.4 m; MapLibre stretches it beyond.
const maxzoom = 14
const protocol = 'early-relief'
const circumference = 40075016.686
const [west, south, east, north] = model.bounds

const mercatorX = (/** @type {number} */ lng) => (lng + 180) / 360
const mercatorY = (/** @type {number} */ lat) =>
  (1 - Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) / Math.PI) / 2
const latitude = (/** @type {number} */ y) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180 / Math.PI
const frame = { left: mercatorX(west), right: mercatorX(east), top: mercatorY(north), bottom: mercatorY(south) }

/**
 * @typedef {{id: string, height: number, edges: number[][], box: number[]}} ReliefCell
 * Each edge is [ax, ay, bx, by] in Mercator units; box is [left, top, right, bottom].
 */

/** @type {Map<string, ReliefCell[]>} */
const cache = new Map()

/**
 * The cells of an edition with their modelled heights above a water level, in metres.
 * The cells tile the model's frame. Cells at or under the water have no height.
 * @param {string} eraId @param {'low' | 'working' | 'high'} water
 * @returns {ReliefCell[]}
 */
export function reliefCells(eraId, water) {
  const key = eraId + '/' + water
  if (cache.has(key)) return cache.get(key)
  const edition = model.editions[eraId]
  const level = edition.levels[water]
  const cells = edition.features.map(({ id, surfaceM, geometry }) => {
    const polygons = geometry.type === 'MultiPolygon' ? geometry.coordinates : [geometry.coordinates]
    const edges = polygons.flat().flatMap(ring => ring.slice(1).map(([lng, lat], i) =>
      [mercatorX(ring[i][0]), mercatorY(ring[i][1]), mercatorX(lng), mercatorY(lat)]))
    const box = [Infinity, Infinity, -Infinity, -Infinity]
    for (const [ax, ay, bx, by] of edges) {
      box[0] = Math.min(box[0], ax, bx)
      box[1] = Math.min(box[1], ay, by)
      box[2] = Math.max(box[2], ax, bx)
      box[3] = Math.max(box[3], ay, by)
    }
    return { id, height: Math.max(0, surfaceM - level) * reliefExaggeration, edges, box }
  })
  cache.set(key, cells)
  return cells
}

/**
 * The reading a scene draws: the church reading and the edition's alternative reading, as
 * earlySiteFeatures takes them. Each reading stands its own volumes on terraces.
 * @typedef {{reading?: string, arcades?: string}} Readings
 */

/** @param {Readings} readings */
const readingKey = ({ reading = defaultChurchReading, arcades = '' } = {}) => [reading, arcades].filter(Boolean).join('+')

/** @type {Map<string, Float32Array>} */
const drawn = new Map()

/**
 * The relief height in metres at a point as MapLibre draws it from zoom 14 up: it reads pixel i
 * of a tile at i / 512 of the tile and blends the four pixels around the point.
 * @param {string} eraId @param {'low' | 'working' | 'high'} water @param {number[]} lngLat @param {Readings} [readings]
 */
export function reliefHeight(eraId, water, lngLat, readings = {}) {
  return reliefSampler(eraId, water, readings)(lngLat)
}

/**
 * `reliefHeight` for the many points of one scene, which nearly always share a tile with the point before.
 * `mercator` reads it at a point in Mercator units.
 * @param {string} eraId @param {'low' | 'working' | 'high'} water @param {Readings} [readings]
 * @returns {((lngLat: number[]) => number) & {mercator: (x: number, y: number) => number}}
 */
export function reliefSampler(eraId, water, readings = {}) {
  const scale = 2 ** maxzoom * tileSize
  let column = NaN
  let row = NaN
  /** @type {Float32Array} */
  let tile
  const pixel = (/** @type {number} */ px, /** @type {number} */ py) => {
    if (Math.floor(px / tileSize) !== column || Math.floor(py / tileSize) !== row) {
      column = Math.floor(px / tileSize)
      row = Math.floor(py / tileSize)
      tile = drawnTile(eraId, water, column, row, readings)
    }
    return tile[(py % tileSize) * tileSize + px % tileSize]
  }
  const mercator = (/** @type {number} */ mx, /** @type {number} */ my) => {
    const fx = mx * scale
    const fy = my * scale
    const x = Math.floor(fx)
    const y = Math.floor(fy)
    const tx = fx - x
    const ty = fy - y
    const upper = pixel(x, y) * (1 - tx) + pixel(x + 1, y) * tx
    const lower = pixel(x, y + 1) * (1 - tx) + pixel(x + 1, y + 1) * tx
    return upper * (1 - ty) + lower * ty
  }
  return Object.assign((/** @type {number[]} */ [lng, lat]) => mercator(mercatorX(lng), mercatorY(lat)), { mercator })
}

/**
 * A zoom 14 tile, built once for the scene models and the terrain.
 * @param {string} eraId @param {'low' | 'working' | 'high'} water @param {number} column @param {number} row @param {Readings} readings
 */
function drawnTile(eraId, water, column, row, readings) {
  const key = `${eraId}/${water}/${readingKey(readings)}/${column}/${row}`
  let tile = drawn.get(key)
  if (!tile) {
    tile = reliefTile(eraId, water, maxzoom, column, row, tileSize, readings)
    drawn.set(key, tile)
    if (drawn.size > 16) drawn.delete(drawn.keys().next().value)
  }
  return tile
}

/**
 * The ground under an extrusion's outer ring, at the mean of its points as MapLibre places it,
 * leaving out the point that closes the ring.
 * @param {string} eraId @param {'low' | 'working' | 'high'} water @param {Readings} [readings]
 * @returns {(ring: number[][]) => number}
 */
export function footprintGround(eraId, water, readings = {}) {
  const ground = reliefSampler(eraId, water, readings)
  return ring => {
    const [first, last] = [ring[0], ring.at(-1)]
    const points = ring.length > 1 && first[0] === last[0] && first[1] === last[1] ? ring.slice(0, -1) : ring
    return ground([0, 1].map(axis => points.reduce((sum, point) => sum + point[axis], 0) / points.length))
  }
}

/**
 * The relief heights of one tile, `tileSize` pixels square, row by row from the north-west.
 * @param {string} eraId @param {'low' | 'working' | 'high'} water @param {number} z @param {number} x @param {number} y
 * @param {number} [size] @param {Readings} [readings]
 */
export function reliefTile(eraId, water, z, x, y, size = tileSize, readings = {}) {
  const step = 1 / 2 ** z / size
  const rise = bankRise(step, (y + 0.5) / 2 ** z)
  const margin = Math.min(size, bankReach(eraId, water, rise))
  const width = size + 2 * margin
  const left = x / 2 ** z - margin * step
  const top = y / 2 ** z - margin * step
  const raised = cellHeights(eraId, water, left, top, step, width)
  // A dated canal the terrain does not draw, such as the Donato canal carried back to c. 1160, is cut to the water.
  for (const [column, row] of cutPixels(eraId, readings, left, top, step, width)) raised[row * width + column] = 0
  const heights = raised.slice()
  bankDown(heights, width, rise)
  // A scene model stands on the zoom 14 relief (reliefHeight), which alone levels the ground under it. At a coarser zoom
  // its footprint is a fraction of a pixel, and its terrace would raise the ground and the water around it.
  const levels = terraces(eraId, water, readings).filter(({ model }) => !model || z >= maxzoom)
  levelTerraces(heights, raised, levels, left, top, step, width, rise)
  const out = new Float32Array(size * size)
  for (let row = 0; row < size; row++) out.set(heights.subarray((row + margin) * width + margin, (row + margin) * width + margin + size), row * size)
  return out
}

/** The bank's rise across a pixel `step` Mercator units wide at Mercator `y`. @param {number} step @param {number} y */
const bankRise = (step, y) => bankSlope * step * circumference * Math.cos(latitude(y) * Math.PI / 180)

/**
 * A margin as wide as the longest bank, in pixels, keeps the tiles' edges in step with their neighbours.
 * @param {string} eraId @param {'low' | 'working' | 'high'} water @param {number} rise
 */
const bankReach = (eraId, water, rise) =>
  Math.ceil(Math.max(0, ...reliefCells(eraId, water).map(({ height }) => height)) / rise) + 1

/**
 * The raised cells' heights over a square of `width` pixels, row by row from the pixel at
 * (`left`, `top`), `step` Mercator units apart. The water is the floor, so only the raised cells are drawn.
 * @param {string} eraId @param {'low' | 'working' | 'high'} water
 * @param {number} left @param {number} top @param {number} step @param {number} width
 */
function cellHeights(eraId, water, left, top, step, width) {
  const cells = reliefCells(eraId, water).filter(({ height }) => height > 0)
  const heights = new Float32Array(width * width)
  // MapLibre places pixel i at i / size of the tile, so each pixel samples that point. It blends
  // neighbouring pixels, so the pixels within one of the model's frame stay at the water and the
  // banks reach it by the frame.
  const columns = Array.from({ length: width }, (_, i) => left + i * step)
  const [inLeft, inRight, inTop, inBottom] = [frame.left + step, frame.right - step, frame.top + step, frame.bottom - step]
  for (const cell of cells) {
    if (cell.box[0] > columns[width - 1] || cell.box[2] < columns[0]) continue
    // Where the cell's outline crosses each row. An edge is tested only on the rows between its ends, and one beyond
    // each for rounding.
    /** @type {number[][]} */
    const rows = []
    for (const [ax, ay, bx, by] of cell.edges) {
      const last = Math.min(width - 1, Math.ceil((Math.max(ay, by) - top) / step) + 1)
      for (let row = Math.max(0, Math.floor((Math.min(ay, by) - top) / step) - 1); row <= last; row++) {
        const py = top + row * step
        if ((ay > py) !== (by > py)) (rows[row] ??= []).push(ax + (py - ay) * (bx - ax) / (by - ay))
      }
    }
    for (const [row, crossings] of rows.entries()) {
      const py = top + row * step
      if (!crossings || py < inTop || py > inBottom) continue
      crossings.sort((a, b) => a - b)
      // Columns increase west to east, so one pass walks the spans.
      let span = 0
      for (let column = 0; column < width; column++) {
        const px = columns[column]
        while (span < crossings.length && crossings[span] <= px) span++
        if (span % 2 && px >= inLeft && px <= inRight) heights[row * width + column] = cell.height
      }
    }
  }
  return heights
}

/**
 * A steep bank climbing from the water at the revetment slope: the most a terrace may build a
 * bank out towards the water, which stays level.
 * @param {Float32Array} raised The raised cells' heights. @param {number} width @param {number} rise
 */
function shore(raised, width, rise) {
  const heights = raised.map(height => (height > 0 ? Infinity : 0))
  bankDown(heights, width, rise * revetmentSlope / bankSlope)
  return heights
}

/**
 * @typedef {{level: number, footprints: number[][][], shadows: number[][][], fills: number[][][], box: number[], model: boolean}} Terrace
 * Footprints are the volumes' outer rings and shadows the ground each sweeps from an edge
 * (prismShadow), as closed rings in Mercator units; box is [left, top, right, bottom]. Fills are the
 * footprints of ground a reading fills, which raise only the pixels inside them. Model marks a terrace
 * only scene models stand on.
 */

/**
 * The distance from a point to the nearest of some closed rings, 0 inside one, in Mercator units.
 * @param {number[][][]} shapes @param {number[]} point
 */
function distanceTo(shapes, [x, y]) {
  let nearest = Infinity
  for (const ring of shapes) {
    let inside = false
    for (let i = 1; i < ring.length; i++) {
      const [ax, ay] = ring[i - 1]
      const [bx, by] = ring[i]
      if ((ay > y) !== (by > y) && x < ax + (y - ay) * (bx - ax) / (by - ay)) inside = !inside
      const [dx, dy] = [bx - ax, by - ay]
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)))
      nearest = Math.min(nearest, Math.hypot(x - ax - t * dx, y - ay - t * dy))
    }
    if (inside) return 0
  }
  return nearest
}

/**
 * The pixels, `step` Mercator units apart, that MapLibre blends into a point of some shapes:
 * every pixel within a diagonal of them, or with `inside` only those within them.
 * @param {number[][][]} shapes @param {number[]} box @param {number} left @param {number} top @param {number} step @param {number} width
 * @param {boolean} [inside]
 * @returns {number[][]} [column, row] pairs inside the square of `width` pixels from (`left`, `top`).
 */
function pixelsNear(shapes, box, left, top, step, width, inside = false) {
  const reach = inside ? 0 : Math.SQRT2 * step
  const pixels = []
  if (!shapes.length) return pixels
  for (let row = Math.max(0, Math.ceil((box[1] - reach - top) / step)); row <= Math.min(width - 1, (box[3] + reach - top) / step); row++) {
    for (let column = Math.max(0, Math.ceil((box[0] - reach - left) / step)); column <= Math.min(width - 1, (box[2] + reach - left) / step); column++) {
      if (distanceTo(shapes, [left + column * step, top + row * step]) <= reach) pixels.push([column, row])
    }
  }
  return pixels
}

/**
 * Level the ground under each terrace. Beyond it the ground falls back to the bank at the bank
 * slope, cut back where the bank stands higher and built out where it lies lower. A bank built out
 * towards the water steepens to the revetment slope at the shore, so the water stays level, except
 * under a footprint and the pixels blended into it: there the terrace stands over the water as a
 * quay, which drops straight to the water. A scene model's terrace builds no quay over the water.
 * @param {Float32Array} heights The banked relief, levelled in place. @param {Float32Array} raised The raised cells' heights.
 * @param {Terrace[]} levels @param {number} left @param {number} top @param {number} step @param {number} width @param {number} rise
 */
function levelTerraces(heights, raised, levels, left, top, step, width, rise) {
  // A filled rio raises only the pixels inside it, so the basin beyond its mouth stays water.
  const quays = levels.map(({ footprints, fills, box }) => [
    ...pixelsNear(footprints.filter(footprint => !fills.includes(footprint)), box, left, top, step, width),
    ...pixelsNear(fills, box, left, top, step, width, true),
  ])
  const shades = levels.map(({ shadows, box }) => pixelsNear(shadows, box, left, top, step, width))
  if (![...quays, ...shades].some(pixels => pixels.length)) return
  // The highest the ground may stand, and the lowest negated, from the terraces outwards.
  const ceiling = new Float32Array(width * width).fill(Infinity)
  const floor = new Float32Array(width * width).fill(Infinity)
  for (const [i, { level }] of levels.entries()) {
    for (const [column, row] of [...quays[i], ...shades[i]]) {
      ceiling[row * width + column] = level
      floor[row * width + column] = -level
    }
  }
  bankDown(ceiling, width, rise)
  bankDown(floor, width, rise)
  const most = shore(raised, width, rise)
  for (let i = 0; i < heights.length; i++) heights[i] = Math.min(Math.max(heights[i], Math.min(-floor[i], most[i])), ceiling[i])
  for (const [i, { level, model }] of levels.entries()) {
    for (const [column, row] of quays[i]) if (!model || raised[row * width + column] > 0) heights[row * width + column] = level
  }
}

/** @type {Map<string, Terrace[]>} */
const terraceCache = new Map()
/** @type {Map<string, {rings: number[][][], box: number[]}[]>} */
const cutCache = new Map()

/**
 * The pixels of a tile's square inside the water sites a reading marks `cutsRelief`.
 * @param {string} eraId @param {Readings} readings @param {number} left @param {number} top @param {number} step @param {number} width
 */
function cutPixels(eraId, readings, left, top, step, width) {
  const key = `${eraId}/${readingKey(readings)}`
  if (!cutCache.has(key)) {
    const { reading = defaultChurchReading, arcades = '' } = readings
    cutCache.set(key, earlySiteFeatures(eraId, reading, arcades).features
      .filter(({ geometry, properties }) => properties.cutsRelief && geometry.type === 'Polygon')
      .map(({ geometry }) => {
        const rings = [/** @type {GeoJSON.Polygon} */ (geometry).coordinates[0].map(([lng, lat]) => [mercatorX(lng), mercatorY(lat)])]
        return { rings, box: [0, 1, 0, 1].map((axis, i) => (i < 2 ? Math.min : Math.max)(...rings[0].map(point => point[axis]))) }
      }))
  }
  return cutCache.get(key).flatMap(({ rings, box }) => pixelsNear(rings, box, left, top, step, width, true))
}

/**
 * The level terraces of an edition at a water level, in a reading. Each volume the reading
 * extrudes or draws as a scene model stands on one under its footprint and its ground shadow, at
 * the surface of the cell it stands on. Volumes whose terraces could not both lie level share one,
 * at the surface of the cell the largest of them stands on.
 * @param {string} eraId @param {'low' | 'working' | 'high'} water @param {Readings} [readings]
 * @returns {Terrace[]}
 */
export function terraces(eraId, water, readings = {}) {
  const key = `${eraId}/${water}/${readingKey(readings)}`
  if (terraceCache.has(key)) return terraceCache.get(key)
  const step = 1 / 2 ** maxzoom / tileSize
  /** @type {{members: ReturnType<typeof standingVolumes>, pixels: Map<string, number[]>, rise: number, level: number}[]} */
  const groups = []
  for (const volume of standingVolumes(eraId, readings)) {
    // Every pixel of the zoom 14 tiles the volume's terrace covers, by its global column and row.
    const near = pixelsNear([volume.footprint, ...volume.sweeps], volume.box, 0, 0, step, Infinity)
    const pixels = new Map(near.map(pixel => [pixel.join(), pixel]))
    const group = { members: [volume], pixels, rise: bankRise(step, volume.centroid[1]), level: 0 }
    // Terraces that overlap share a level.
    for (const other of groups.filter(({ pixels: theirs }) => [...pixels.keys()].some(key => theirs.has(key)))) {
      groups.splice(groups.indexOf(other), 1)
      group.members.push(...other.members)
      for (const [key, pixel] of other.pixels) pixels.set(key, pixel)
    }
    groups.push(group)
  }
  const levelOf = (/** @type {typeof groups[number]} */ { members }) => {
    const [x, y] = members.reduce((largest, member) => (member.area > largest.area ? member : largest)).centroid
    const cell = reliefCells(eraId, water).find(({ box, edges }) => x >= box[0] && x <= box[2] && y >= box[1] && y <= box[3] &&
      edges.filter(([ax, ay, bx, by]) => (ay > y) !== (by > y) && x < ax + (y - ay) * (bx - ax) / (by - ay)).length % 2)
    return cell?.height ?? 0
  }
  for (const group of groups) group.level = levelOf(group)
  // Two terraces lie level only if a bank can climb between them.
  const corners = (/** @type {typeof groups[number]} */ { pixels }) =>
    [0, 1, 0, 1].map((axis, i) => (i < 2 ? Math.min : Math.max)(...[...pixels.values()].map(pixel => pixel[axis])))
  for (let i = 0; i < groups.length; i++) {
    for (let j = i + 1; j < groups.length; j++) {
      const [a, b] = [groups[i], groups[j]]
      const climb = Math.abs(a.level - b.level) / Math.min(a.rise, b.rise)
      const [boxA, boxB] = [corners(a), corners(b)]
      if (Math.hypot(Math.max(0, boxA[0] - boxB[2], boxB[0] - boxA[2]), Math.max(0, boxA[1] - boxB[3], boxB[1] - boxA[3])) > climb) continue
      const near = [...a.pixels.values()].some(([ac, ar]) => [...b.pixels.values()].some(([bc, br]) => Math.hypot(ac - bc, ar - br) <= climb))
      if (!near) continue
      a.members.push(...b.members)
      for (const [key, pixel] of b.pixels) a.pixels.set(key, pixel)
      a.level = levelOf(a)
      groups.splice(j, 1)
      // Start again: the new level may clash with a terrace already passed.
      i = -1
      break
    }
  }
  const result = groups.map(({ members, level }) => ({
    level,
    footprints: members.map(({ footprint }) => footprint),
    shadows: members.flatMap(({ sweeps }) => sweeps),
    fills: members.filter(({ fill }) => fill).map(({ footprint }) => footprint),
    box: [0, 1, 2, 3].map(i => (i < 2 ? Math.min : Math.max)(...members.map(({ box }) => box[i]))),
    model: members.every(({ model }) => model),
  }))
  terraceCache.set(key, result)
  return result
}

/**
 * Each polygon that stands on the relief at one point in an edition's reading: those the map
 * extrudes, and those a scene model such as a basilica mesh draws, which stands at its anchor
 * (onRelief). Each has its outer ring, the ground its shadow sweeps from each edge (prismShadow),
 * the point MapLibre stands an extrusion at and the area of its outer ring, in Mercator units, and
 * whether a scene model draws it.
 * @param {string} eraId @param {Readings} readings
 */
function standingVolumes(eraId, { reading = defaultChurchReading, arcades = '' }) {
  const meshes = earlyMeshSites(eraId)
  return earlySiteFeatures(eraId, reading, arcades).features.flatMap(({ geometry, properties }) => {
    // Ground a reading fills, such as the Rio Batario filled in 1156 at c. 1160, is levelled to the ground at the point it
    // names, without a shadow.
    if (properties.raisesTo && geometry.type === 'Polygon') {
      const [footprint] = geometry.coordinates.map(ring => ring.map(([lng, lat]) => [mercatorX(lng), mercatorY(lat)]))
      const box = [0, 1, 0, 1].map((axis, i) => (i < 2 ? Math.min : Math.max)(...footprint.map(point => point[axis])))
      const area = Math.abs(footprint.slice(1).reduce((sum, [bx, by], i) => sum + footprint[i][0] * by - bx * footprint[i][1], 0)) / 2
      return [{ footprint, sweeps: [], box, centroid: [mercatorX(properties.raisesTo[0]), mercatorY(properties.raisesTo[1])], area, model: false, fill: true }]
    }
    const top = Number(properties.height)
    if (!(top > (Number(properties.base) || 0))) return []
    const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.type === 'MultiPolygon' ? geometry.coordinates : []
    return polygons.map(polygon => {
      const rings = polygon.map(ring => ring.map(([lng, lat]) => [mercatorX(lng), mercatorY(lat)]))
      // MapLibre stands a volume at the mean of its rings' points, leaving out each closing point.
      const points = rings.flatMap(ring => ring.slice(0, -1))
      const centroid = [0, 1].map(axis => points.reduce((sum, point) => sum + point[axis], 0) / points.length)
      const [footprint] = rings
      // The shadow falls this far per metre of height, east and north, in Mercator units.
      const metre = 1 / (circumference * Math.cos(polygon[0][0][1] * Math.PI / 180))
      const [sx, sy] = [shadowStep[0] * top * metre, -shadowStep[1] * top * metre]
      const sweeps = footprint.slice(1).map(([bx, by], i) => {
        const [ax, ay] = footprint[i]
        return [[ax, ay], [bx, by], [bx + sx, by + sy], [ax + sx, ay + sy], [ax, ay]]
      })
      const corners = [footprint, ...sweeps].flat()
      const box = [0, 1, 0, 1].map((axis, i) => (i < 2 ? Math.min : Math.max)(...corners.map(point => point[axis])))
      const area = Math.abs(footprint.slice(1).reduce((sum, [bx, by], i) => sum + footprint[i][0] * by - bx * footprint[i][1], 0)) / 2
      return { footprint, sweeps, box, centroid, area, model: meshes.includes(properties.id), fill: false }
    })
  })
}

/**
 * Lower each pixel to its neighbours' height plus the rise across the gap, in two raster passes:
 * every pixel ends at most `rise` per pixel above the lowest ground near it.
 * @param {Float32Array} heights @param {number} width @param {number} rise
 */
export function bankDown(heights, width, rise) {
  const diagonal = rise * Math.SQRT2
  const last = width - 1
  for (let row = 0, i = 0; row < width; row++) {
    for (let column = 0; column < width; column++, i++) {
      let value = heights[i]
      if (column > 0) value = Math.min(value, heights[i - 1] + rise)
      if (row > 0) {
        value = Math.min(value, heights[i - width] + rise)
        if (column > 0) value = Math.min(value, heights[i - width - 1] + diagonal)
        if (column < last) value = Math.min(value, heights[i - width + 1] + diagonal)
      }
      heights[i] = value
    }
  }
  for (let row = last, i = width * width - 1; row >= 0; row--) {
    for (let column = last; column >= 0; column--, i--) {
      let value = heights[i]
      if (column < last) value = Math.min(value, heights[i + 1] + rise)
      if (row < last) {
        value = Math.min(value, heights[i + width] + rise)
        if (column < last) value = Math.min(value, heights[i + width + 1] + diagonal)
        if (column > 0) value = Math.min(value, heights[i + width - 1] + diagonal)
      }
      heights[i] = value
    }
  }
}

/**
 * Terrarium encoding: height + 32768 m, as red × 256 + green + blue / 256.
 * @param {Float32Array} heights
 */
export function encodeTerrarium(heights) {
  const rgba = new Uint8ClampedArray(heights.length * 4)
  for (const [i, height] of heights.entries()) {
    const value = height + 32768
    rgba[i * 4] = Math.floor(value / 256)
    rgba[i * 4 + 1] = Math.floor(value) % 256
    rgba[i * 4 + 2] = Math.floor((value - Math.floor(value)) * 256)
    rgba[i * 4 + 3] = 255
  }
  return rgba
}

/** Browsers that cannot build an image from pixels keep the flat ground. */
const supported = () => typeof globalThis.createImageBitmap === 'function' && typeof globalThis.ImageData === 'function'

/**
 * Whether an early style stands on relief: the 3D view of a lagoon edition. The inspection
 * views and the 1500 terrain reference stay flat, as their banks do.
 * @param {string} eraId @param {{flat?: boolean, grade?: string, terrainReference?: boolean}} [options]
 */
export function reliefShown(eraId, { flat = false, grade = '', terrainReference = false } = {}) {
  return reliefEditions.includes(eraId) && !flat && !grade && !terrainReference && supported()
}

/**
 * Stand an early style on the relief: a terrain source, a hillshade lit like the scene's key light,
 * and no painted banks, which the relief replaces. The tiles follow the style's reading.
 * @param {import('maplibre-gl').StyleSpecification} style @param {string} eraId
 * @param {{water?: 'low' | 'working' | 'high', flat?: boolean, grade?: string, terrainReference?: boolean} & Readings} [options]
 * @returns {import('maplibre-gl').StyleSpecification}
 */
export function withRelief(style, eraId, options = {}) {
  if (!reliefShown(eraId, options)) return style
  const layers = style.layers.filter(({ id }) => !id.startsWith('early-bank-'))
  // The shading falls on the ground and the water, under the sites drawn above them.
  const sites = layers.findIndex(layer => 'source' in layer && layer.source === 'early-sites')
  layers.splice(sites < 0 ? layers.length : sites, 0, {
    id: 'early-relief-shade', type: 'hillshade', source: 'early-relief-shade',
    paint: {
      // The key light comes from the south-west (key-light.js).
      'hillshade-illumination-direction': 231,
      'hillshade-illumination-anchor': 'map',
      'hillshade-exaggeration': 0.6,
      'hillshade-shadow-color': '#2e3a2c',
      'hillshade-highlight-color': '#fff4dc',
      'hillshade-accent-color': '#4a5a3f',
    },
  })
  /** @type {import('maplibre-gl').RasterDEMSourceSpecification} */
  const heights = {
    type: 'raster-dem', tiles: [`${protocol}://${eraId}/${options.water ?? 'working'}/${readingKey(options)}/{z}/{x}/{y}`],
    tileSize, maxzoom, encoding: 'terrarium', bounds: /** @type {[number, number, number, number]} */ (model.bounds),
  }
  return {
    ...style,
    // MapLibre shades better from its own copy of the heights; the protocol builds each tile once.
    sources: { ...style.sources, 'early-relief': heights, 'early-relief-shade': { ...heights } },
    terrain: { source: 'early-relief', exaggeration: 1 },
    layers,
  }
}

/**
 * Stand a period-scene landmark on the relief at its anchor. The ground height rides on the
 * returned group so its shadow falls on the same ground.
 * @template {{coordinate: number[], build: (overview: boolean) => import('three').Object3D}} T
 * @param {T} landmark @param {string} eraId @param {'low' | 'working' | 'high'} water @param {Readings} [readings]
 * @returns {T}
 */
export function onRelief(landmark, eraId, water, readings = {}) {
  const ground = reliefHeight(eraId, water, landmark.coordinate, readings)
  if (!(ground > 0)) return landmark
  return {
    ...landmark,
    build(overview) {
      const model = landmark.build(overview)
      model.position.z += ground
      const group = new Group()
      group.add(model)
      group.userData.ground = ground
      return group
    },
  }
}

if (supported()) {
  // The terrain and the hillshade ask for the same tiles. MapLibre hands each bitmap to a worker,
  // so the pixels are kept and every request gets its own bitmap.
  /** @type {Map<string, ImageData>} */
  const recent = new Map()
  maplibregl.addProtocol(protocol, async ({ url }) => {
    let image = recent.get(url)
    if (!image) {
      const [eraId, water, readings, z, x, y] = url.slice(protocol.length + 3).split('/')
      const [reading, arcades = ''] = readings.split('+')
      const level = /** @type {'low' | 'working' | 'high'} */ (water)
      const heights = Number(z) === maxzoom ? drawnTile(eraId, level, Number(x), Number(y), { reading, arcades })
        : reliefTile(eraId, level, Number(z), Number(x), Number(y), tileSize, { reading, arcades })
      image = new ImageData(encodeTerrarium(heights), tileSize, tileSize)
      recent.set(url, image)
      if (recent.size > 64) recent.delete(recent.keys().next().value)
    }
    return { data: await createImageBitmap(image, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }) }
  })
}
