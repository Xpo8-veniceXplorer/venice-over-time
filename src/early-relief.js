import maplibregl from 'maplibre-gl'
import { Group } from 'three'
import model from '../research/data/early-lagoon/geometry.json' with { type: 'json' }
import { reliefEditions, reliefExaggeration } from './early-editions.js'

// Relief for the lagoon editions before 900 in the 3D view. Each cell of the lagoon model
// stands at its schematic surface above the edition's water. Water and the flats under it lie
// level. The whole lagoon spans under 3 m of height, under 2 pixels at neighbourhood zoom, so
// the heights are exaggerated. Each cell climbs to its height up a bank inside its own outline,
// so no water runs up a bank. The bank slope is illustrative. The browser draws the height tiles.
export { reliefEditions, reliefExaggeration }
// Exaggerated metres of rise per metre inland. An island narrower than twice a bank's reach
// rises to a ridge rather than a level top.
export const bankSlope = 0.6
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
const clamp = (value, low, high) => Math.min(high, Math.max(low, value))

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

/** Whether a Mercator point lies inside a cell, by the even-odd rule over all its rings. */
function inside(/** @type {ReliefCell} */ { edges }, x, y) {
  let result = false
  for (const [ax, ay, bx, by] of edges) {
    if ((ay > y) !== (by > y) && x < ax + (y - ay) * (bx - ax) / (by - ay)) result = !result
  }
  return result
}

/** The squared distance from a point to a segment. @param {number} x @param {number} y @param {number[]} edge */
function segmentDistance(x, y, edge) {
  const [ax, ay, bx, by] = edge
  const dx = bx - ax
  const dy = by - ay
  const t = dx || dy ? clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1) : 0
  return (x - ax - t * dx) ** 2 + (y - ay - t * dy) ** 2
}

/**
 * The relief height in metres at a point: the least, over every cell, of the cell's height plus
 * the bank's rise across the distance to it. Inside a cell that is the cell's height unless
 * lower ground lies within a bank's reach. Points beyond the model take the height at its edge.
 * @param {string} eraId @param {'low' | 'working' | 'high'} water @param {number[]} lngLat
 */
export function reliefHeight(eraId, water, [lng, lat]) {
  const x = clamp(mercatorX(lng), frame.left, frame.right)
  const y = clamp(mercatorY(lat), frame.top, frame.bottom)
  // Mercator units to metres at this latitude.
  const metres = circumference * Math.cos(latitude(y) * Math.PI / 180)
  const cells = reliefCells(eraId, water)
  let best = cells.find(cell => cell.height > 0 && inside(cell, x, y))?.height ?? 0
  for (const cell of cells) {
    if (cell.height >= best) continue
    const reach = (best - cell.height) / bankSlope / metres
    if (cell.box[0] > x + reach || cell.box[2] < x - reach || cell.box[1] > y + reach || cell.box[3] < y - reach) continue
    let nearest = inside(cell, x, y) ? 0 : Infinity
    for (const edge of cell.edges) if (nearest) nearest = Math.min(nearest, segmentDistance(x, y, edge))
    best = Math.min(best, cell.height + Math.sqrt(nearest) * metres * bankSlope)
  }
  return best
}

/**
 * The ground under an extrusion's outer ring, at the mean of its points as MapLibre places it.
 * @param {string} eraId @param {'low' | 'working' | 'high'} water
 * @returns {(ring: number[][]) => number}
 */
export function footprintGround(eraId, water) {
  return ring => reliefHeight(eraId, water, [0, 1].map(axis => ring.reduce((sum, point) => sum + point[axis], 0) / ring.length))
}

/**
 * The relief heights of one tile, `tileSize` pixels square, row by row from the north-west.
 * @param {string} eraId @param {'low' | 'working' | 'high'} water @param {number} z @param {number} x @param {number} y
 * @param {number} [size]
 */
export function reliefTile(eraId, water, z, x, y, size = tileSize) {
  // The water is the tile's floor, so only the raised cells are drawn.
  const cells = reliefCells(eraId, water).filter(({ height }) => height > 0)
  const step = 1 / 2 ** z / size
  const metres = step * circumference * Math.cos(latitude((y + 0.5) / 2 ** z) * Math.PI / 180)
  const rise = bankSlope * metres
  // A margin as wide as the longest bank keeps the tiles' edges in step with their neighbours.
  const margin = Math.min(size, Math.ceil(Math.max(0, ...cells.map(({ height }) => height)) / rise) + 1)
  const width = size + 2 * margin
  const left = x / 2 ** z - margin * step
  const top = y / 2 ** z - margin * step
  const heights = new Float32Array(width * width)
  // Beyond the model's frame each pixel samples the frame's edge.
  const columns = Array.from({ length: width }, (_, i) => clamp(left + (i + 0.5) * step, frame.left, frame.right))
  for (let row = 0; row < width; row++) {
    const py = clamp(top + (row + 0.5) * step, frame.top, frame.bottom)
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
        if (span % 2) heights[row * width + column] = cell.height
      }
    }
  }
  bankDown(heights, width, rise)
  const out = new Float32Array(size * size)
  for (let row = 0; row < size; row++) out.set(heights.subarray((row + margin) * width + margin, (row + margin) * width + margin + size), row * size)
  return out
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
