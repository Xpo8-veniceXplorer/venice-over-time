import maplibregl from 'maplibre-gl'
import { Group } from 'three'
import model from '../research/data/early-lagoon/geometry.json' with { type: 'json' }
import { reliefEditions, reliefExaggeration } from './early-editions.js'
import { earlySiteFeatures } from './early-sites.js'
import { earlyMeshSites } from './early-style.js'
import { shadowStep } from './key-light.js'
import { churchReadings } from './state.js'

// Relief for the lagoon editions before 900 in the 3D view. Each cell of the lagoon model
// stands at its schematic surface above the edition's water. Water and the flats under it lie
// level. The land and marsh rise under 3 m above the water, under 2 pixels at neighbourhood zoom, so
// the heights are exaggerated. Each cell climbs to its height up a bank inside its own outline,
// so no water runs up a bank. The bank slope is illustrative. The browser draws the height tiles.
// MapLibre stands each extruded volume on the relief at one point and lays its shadow flat at that
// height, so every volume and its shadow stand on a level terrace (see terraces).
export { reliefEditions, reliefExaggeration }
// Exaggerated metres of rise per metre inland. An island narrower than twice a bank's reach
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
 * The cells of an edition with their exaggerated heights above a water level, in metres.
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

/** @type {Map<string, Float32Array>} */
const drawn = new Map()

/**
 * The relief height in metres at a point as MapLibre draws it from zoom 14 up: it reads pixel i
 * of a tile at i / 512 of the tile and blends the four pixels around the point.
 * @param {string} eraId @param {'low' | 'working' | 'high'} water @param {number[]} lngLat
 */
export function reliefHeight(eraId, water, [lng, lat]) {
  const scale = 2 ** maxzoom * tileSize
  const fx = mercatorX(lng) * scale
  const fy = mercatorY(lat) * scale
  const pixel = (/** @type {number} */ px, /** @type {number} */ py) => {
    const key = `${eraId}/${water}/${Math.floor(px / tileSize)}/${Math.floor(py / tileSize)}`
    if (!drawn.has(key)) {
      drawn.set(key, reliefTile(eraId, water, maxzoom, Math.floor(px / tileSize), Math.floor(py / tileSize)))
      if (drawn.size > 16) drawn.delete(drawn.keys().next().value)
    }
    return drawn.get(key)[(py % tileSize) * tileSize + px % tileSize]
  }
  const x = Math.floor(fx)
  const y = Math.floor(fy)
  const [tx, ty] = [fx - x, fy - y]
  const upper = pixel(x, y) * (1 - tx) + pixel(x + 1, y) * tx
  const lower = pixel(x, y + 1) * (1 - tx) + pixel(x + 1, y + 1) * tx
  return upper * (1 - ty) + lower * ty
}

/**
 * The ground under an extrusion's outer ring, at the mean of its points as MapLibre places it,
 * leaving out the point that closes the ring.
 * @param {string} eraId @param {'low' | 'working' | 'high'} water
 * @returns {(ring: number[][]) => number}
 */
export function footprintGround(eraId, water) {
  return ring => {
    const [first, last] = [ring[0], ring.at(-1)]
    const points = ring.length > 1 && first[0] === last[0] && first[1] === last[1] ? ring.slice(0, -1) : ring
    return reliefHeight(eraId, water, [0, 1].map(axis => points.reduce((sum, point) => sum + point[axis], 0) / points.length))
  }
}

/**
 * The relief heights of one tile, `tileSize` pixels square, row by row from the north-west.
 * @param {string} eraId @param {'low' | 'working' | 'high'} water @param {number} z @param {number} x @param {number} y
 * @param {number} [size]
 */
export function reliefTile(eraId, water, z, x, y, size = tileSize) {
  const step = 1 / 2 ** z / size
  const rise = bankRise(step, (y + 0.5) / 2 ** z)
  const margin = Math.min(size, bankReach(eraId, water, rise))
  const width = size + 2 * margin
  const left = x / 2 ** z - margin * step
  const top = y / 2 ** z - margin * step
  const raised = cellHeights(eraId, water, left, top, step, width)
  const heights = raised.slice()
  bankDown(heights, width, rise)
  levelTerraces(heights, raised, terraces(eraId, water), left, top, step, width, rise)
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
  for (let row = 0; row < width; row++) {
    const py = top + row * step
    if (py < inTop || py > inBottom) continue
    for (const cell of cells) {
      if (py < cell.box[1] || py > cell.box[3] || cell.box[0] > columns[width - 1] || cell.box[2] < columns[0]) continue
      const crossings = []
      for (const [ax, ay, bx, by] of cell.edges) {
        if ((ay > py) !== (by > py)) crossings.push(ax + (py - ay) * (bx - ax) / (by - ay))
      }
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
 * @typedef {{level: number, shapes: number[][][], box: number[]}} Terrace
 * Shapes are closed rings in Mercator units; box is [left, top, right, bottom].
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
 * The pixels, `step` Mercator units apart, that MapLibre blends into a point of a terrace:
 * every pixel within a diagonal of it.
 * @param {{shapes: number[][][], box: number[]}} terrace @param {number} left @param {number} top @param {number} step @param {number} width
 * @returns {number[][]} [column, row] pairs inside the square of `width` pixels from (`left`, `top`).
 */
function terracePixels({ shapes, box }, left, top, step, width) {
  const reach = Math.SQRT2 * step
  const pixels = []
  for (let row = Math.max(0, Math.ceil((box[1] - reach - top) / step)); row <= Math.min(width - 1, (box[3] + reach - top) / step); row++) {
    for (let column = Math.max(0, Math.ceil((box[0] - reach - left) / step)); column <= Math.min(width - 1, (box[2] + reach - left) / step); column++) {
      if (distanceTo(shapes, [left + column * step, top + row * step]) <= reach) pixels.push([column, row])
    }
  }
  return pixels
}

/**
 * Level the ground under each terrace. Beyond it the ground falls back to the bank at the bank
 * slope, cut back where the bank stands higher and built out where it lies lower. A bank built
 * out towards the water steepens to the revetment slope at the shore, so the water stays level.
 * @param {Float32Array} heights The banked relief, levelled in place. @param {Float32Array} raised The raised cells' heights.
 * @param {Terrace[]} levels @param {number} left @param {number} top @param {number} step @param {number} width @param {number} rise
 */
function levelTerraces(heights, raised, levels, left, top, step, width, rise) {
  const covered = levels.map(terrace => terracePixels(terrace, left, top, step, width))
  if (!covered.some(pixels => pixels.length)) return
  // The highest the ground may stand, and the lowest negated, from the terraces outwards.
  const ceiling = new Float32Array(width * width).fill(Infinity)
  const floor = new Float32Array(width * width).fill(Infinity)
  for (const [i, pixels] of covered.entries()) {
    for (const [column, row] of pixels) {
      ceiling[row * width + column] = levels[i].level
      floor[row * width + column] = -levels[i].level
    }
  }
  bankDown(ceiling, width, rise)
  bankDown(floor, width, rise)
  const most = shore(raised, width, rise)
  for (let i = 0; i < heights.length; i++) heights[i] = Math.min(Math.max(heights[i], Math.min(-floor[i], most[i])), ceiling[i])
}

/** @type {Map<string, Terrace[]>} */
const terraceCache = new Map()

/**
 * The level terraces of an edition at a water level. Each extruded volume of every reading stands
 * on one under its footprint and its ground shadow. Volumes whose terraces could not both lie level
 * share one, at the height the largest of them stands at on the banked relief. A terrace that
 * reaches the water lies at the water.
 * @param {string} eraId @param {'low' | 'working' | 'high'} water
 * @returns {Terrace[]}
 */
export function terraces(eraId, water) {
  const key = eraId + '/' + water
  if (terraceCache.has(key)) return terraceCache.get(key)
  const step = 1 / 2 ** maxzoom / tileSize
  /** @type {{members: ReturnType<typeof extrudedVolumes>, pixels: Map<string, number[]>, rise: number, level: number}[]} */
  const groups = []
  for (const volume of extrudedVolumes(eraId)) {
    // Every pixel of the zoom 14 tiles the volume's terrace covers, by its global column and row.
    const pixels = new Map(terracePixels(volume, 0, 0, step, Infinity).map(pixel => [pixel.join(), pixel]))
    const group = { members: [volume], pixels, rise: bankRise(step, volume.centroid[1]), level: 0 }
    // Terraces that overlap share a level.
    for (const other of groups.filter(({ pixels: theirs }) => [...pixels.keys()].some(key => theirs.has(key)))) {
      groups.splice(groups.indexOf(other), 1)
      group.members.push(...other.members)
      for (const [key, pixel] of other.pixels) pixels.set(key, pixel)
    }
    groups.push(group)
  }
  const levelOf = (/** @type {typeof groups[number]} */ group) =>
    terraceLevel(eraId, water, group.members, [...group.pixels.values()], step, group.rise)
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
    shapes: members.flatMap(({ shapes }) => shapes),
    box: [0, 1, 2, 3].map(i => (i < 2 ? Math.min : Math.max)(...members.map(({ box }) => box[i]))),
  }))
  terraceCache.set(key, result)
  return result
}

/**
 * A terrace's level: the height its largest volume stands at on the banked relief, as MapLibre
 * places it, but no higher than the steepest bank from the water allows.
 * @param {string} eraId @param {'low' | 'working' | 'high'} water
 * @param {{centroid: number[], area: number}[]} members @param {number[][]} pixels Global zoom 14 columns and rows.
 * @param {number} step @param {number} rise
 */
function terraceLevel(eraId, water, members, pixels, step, rise) {
  const margin = bankReach(eraId, water, rise)
  const [column0, row0] = [0, 1].map(axis => Math.min(...pixels.map(pixel => pixel[axis])) - margin)
  const width = Math.max(...[0, 1].map(axis => Math.max(...pixels.map(pixel => pixel[axis])) - Math.min(...pixels.map(pixel => pixel[axis])))) + 1 + 2 * margin
  const [left, top] = [column0 * step, row0 * step]
  const raised = cellHeights(eraId, water, left, top, step, width)
  const ground = raised.slice()
  bankDown(ground, width, rise)
  const most = shore(raised, width, rise)
  const { centroid } = members.reduce((largest, member) => (member.area > largest.area ? member : largest))
  const [fx, fy] = [(centroid[0] - left) / step, (centroid[1] - top) / step]
  const [x, y] = [Math.floor(fx), Math.floor(fy)]
  const at = (/** @type {number} */ column, /** @type {number} */ row) => ground[row * width + column]
  const upper = at(x, y) * (1 - fx + x) + at(x + 1, y) * (fx - x)
  const lower = at(x, y + 1) * (1 - fx + x) + at(x + 1, y + 1) * (fx - x)
  const stands = upper * (1 - fy + y) + lower * (fy - y)
  return Math.min(stands, ...pixels.map(([column, row]) => most[(row - row0) * width + column - column0]))
}

/**
 * Each polygon the map extrudes in an edition, in any reading: its terrace's shapes (the outer
 * ring and the ground its shadow sweeps from each edge, prismShadow), the point MapLibre stands it
 * at and the area of its outer ring, in Mercator units.
 * @param {string} eraId
 */
function extrudedVolumes(eraId) {
  const meshes = earlyMeshSites(eraId)
  /** @type {Map<string, {shapes: number[][][], box: number[], centroid: number[], area: number}>} */
  const volumes = new Map()
  for (const reading of churchReadings) {
    for (const { geometry, properties } of earlySiteFeatures(eraId, reading).features) {
      const top = Number(properties.height)
      if (meshes.includes(properties.id) || !(top > (Number(properties.base) || 0))) continue
      const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.type === 'MultiPolygon' ? geometry.coordinates : []
      for (const [index, polygon] of polygons.entries()) {
        const rings = polygon.map(ring => ring.map(([lng, lat]) => [mercatorX(lng), mercatorY(lat)]))
        // MapLibre stands a volume at the mean of its rings' points, leaving out each closing point.
        const points = rings.flatMap(ring => ring.slice(0, -1))
        const centroid = [0, 1].map(axis => points.reduce((sum, point) => sum + point[axis], 0) / points.length)
        const [outer] = rings
        // The shadow falls this far per metre of height, east and north, in Mercator units.
        const metre = 1 / (circumference * Math.cos(polygon[0][0][1] * Math.PI / 180))
        const [sx, sy] = [shadowStep[0] * top * metre, -shadowStep[1] * top * metre]
        const sweeps = outer.slice(1).map(([bx, by], i) => {
          const [ax, ay] = outer[i]
          return [[ax, ay], [bx, by], [bx + sx, by + sy], [ax + sx, ay + sy], [ax, ay]]
        })
        const shapes = [outer, ...sweeps]
        const corners = shapes.flat()
        const box = [0, 1, 0, 1].map((axis, i) => (i < 2 ? Math.min : Math.max)(...corners.map(point => point[axis])))
        const area = Math.abs(outer.slice(1).reduce((sum, [bx, by], i) => sum + outer[i][0] * by - bx * outer[i][1], 0)) / 2
        volumes.set(`${properties.id} ${index}`, { shapes, box, centroid, area })
      }
    }
  }
  return [...volumes.values()]
}

/**
 * Lower each pixel to its neighbours' height plus the rise across the gap, in two raster passes:
 * every pixel ends at most `rise` per pixel above the lowest ground near it.
 * @param {Float32Array} heights @param {number} width @param {number} rise
 */
export function bankDown(heights, width, rise) {
  const diagonal = rise * Math.SQRT2
  const at = (row, column) => heights[row * width + column]
  for (let row = 0; row < width; row++) {
    for (let column = 0; column < width; column++) {
      let value = at(row, column)
      if (column > 0) value = Math.min(value, at(row, column - 1) + rise)
      if (row > 0) {
        value = Math.min(value, at(row - 1, column) + rise)
        if (column > 0) value = Math.min(value, at(row - 1, column - 1) + diagonal)
        if (column < width - 1) value = Math.min(value, at(row - 1, column + 1) + diagonal)
      }
      heights[row * width + column] = value
    }
  }
  for (let row = width - 1; row >= 0; row--) {
    for (let column = width - 1; column >= 0; column--) {
      let value = at(row, column)
      if (column < width - 1) value = Math.min(value, at(row, column + 1) + rise)
      if (row < width - 1) {
        value = Math.min(value, at(row + 1, column) + rise)
        if (column < width - 1) value = Math.min(value, at(row + 1, column + 1) + diagonal)
        if (column > 0) value = Math.min(value, at(row + 1, column - 1) + diagonal)
      }
      heights[row * width + column] = value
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
 * Whether an early style stands on relief: the 3D view of an edition before 900. The inspection
 * views and the 1500 terrain reference stay flat, as their banks do.
 * @param {string} eraId @param {{flat?: boolean, grade?: string, terrainReference?: boolean}} [options]
 */
export function reliefShown(eraId, { flat = false, grade = '', terrainReference = false } = {}) {
  return reliefEditions.includes(eraId) && !flat && !grade && !terrainReference && supported()
}

/**
 * Stand an early style on the relief: a terrain source, a hillshade lit like the scene's key light,
 * and no painted banks, which the relief replaces.
 * @param {import('maplibre-gl').StyleSpecification} style @param {string} eraId
 * @param {{water?: 'low' | 'working' | 'high', flat?: boolean, grade?: string, terrainReference?: boolean}} [options]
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
    type: 'raster-dem', tiles: [`${protocol}://${eraId}/${options.water ?? 'working'}/{z}/{x}/{y}`],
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
 * @param {T} landmark @param {string} eraId @param {'low' | 'working' | 'high'} water
 * @returns {T}
 */
export function onRelief(landmark, eraId, water) {
  const ground = reliefHeight(eraId, water, landmark.coordinate)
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
      const [eraId, water, z, x, y] = url.slice(protocol.length + 3).split('/')
      const heights = reliefTile(eraId, /** @type {'low' | 'working' | 'high'} */ (water), Number(z), Number(x), Number(y))
      image = new ImageData(encodeTerrarium(heights), tileSize, tileSize)
      recent.set(url, image)
      if (recent.size > 64) recent.delete(recent.keys().next().value)
    }
    return { data: await createImageBitmap(image, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }) }
  })
}
