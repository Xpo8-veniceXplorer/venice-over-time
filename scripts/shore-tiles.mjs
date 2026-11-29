// Bake each edition's city shoreline: node scripts/shore-tiles.mjs
// The water is the pinned water tiles under the edition's dated ground, read from
// the layers, filters and colours the city style paints. Adjacent water polygons
// share seams across open water. An edge is shore only where one side is water and
// the other is not, so seams never get a kerb.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { log } from 'node:console'
import { argv } from 'node:process'
import { fileURLToPath, pathToFileURL, URL } from 'node:url'
import { dirname, join } from 'node:path'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { fromGeojsonVt } from '@maplibre/vt-pbf'
import { Color, createPropertyExpression, featureFilter, latest } from '@maplibre/maplibre-gl-style-spec'
import { cityStyle } from '../src/city-style.js'
import { cityModelBounds } from '../src/lagoon-coverage.js'
import { giudeccaWaterTile } from '../src/giudecca-water.js'

globalThis.location ??= /** @type {any} */ (new URL('http://bake.invalid/'))

const root = fileURLToPath(new URL('../public/', import.meta.url))
const editions = ['1500', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']
// The style layers that turn modern water into dated land or land into dated water.
const groundLayers = new Set(['city-historic-ground', 'city-raised-ground', 'city-raised-ground-1846',
  'city-filled-streets', 'city-giudecca-1846-ground', 'city-giudecca-c1863-ground',
  'city-giudecca-land', 'city-giudecca-water', 'city-giudecca-square', 'city-giudecca-building'])
// Timber landing decks and canopies stand over the bank, so the shore runs beneath
// them; the style draws them above it.
const overhangs = new Set(['deck', 'canopy-projection'])
const extent = 4096
// About 1.5 m at z14: wide enough to step over hairline gaps between seams.
const probe = 4
const piece = 48
const fine = 2

/** @typedef {{x: number, y: number}} Point */
/** @typedef {{rings: Point[][], box: number[], water: boolean}} Surface */

/** @param {Point} point @param {Point[]} ring */
function crossings(point, ring) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i]
    const b = ring[j]
    if ((a.y > point.y) !== (b.y > point.y) && point.x < (b.x - a.x) * (point.y - a.y) / (b.y - a.y) + a.x) inside = !inside
  }
  return inside
}

/** @param {Point} point @param {Point[][]} rings */
function inside(point, rings) {
  return rings.reduce((within, ring) => crossings(point, ring) !== within, false)
}

/** @param {Point[][]} rings */
function box(rings) {
  const xs = rings.flat().map(point => point.x)
  const ys = rings.flat().map(point => point.y)
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
}

/**
 * The part of a segment inside the tile square (Liang–Barsky), as a range of t.
 * @param {Point} a @param {Point} b @returns {[number, number] | undefined}
 */
function clip(a, b) {
  let low = 0
  let high = 1
  const dx = b.x - a.x
  const dy = b.y - a.y
  for (const [p, q] of [[-dx, a.x], [dx, extent - a.x], [-dy, a.y], [dy, extent - a.y]]) {
    if (!p) {
      if (q < 0) return
      continue
    }
    const t = q / p
    if (p < 0) low = Math.max(low, t)
    else high = Math.min(high, t)
    if (low >= high) return
  }
  return [low, high]
}

/**
 * Shore lines in tile coordinates, each with the water on its right, as the
 * style's line offsets expect. Later surfaces paint over earlier ones, as in the style.
 * @param {Point[][][]} water The base water polygons.
 * @param {Surface[]} surfaces The dated ground, in paint order.
 */
export function shoreLines(water, surfaces) {
  const isWater = (/** @type {Point} */ point) => {
    let wet = water.some(rings => inside(point, rings))
    for (const surface of surfaces) {
      const [west, north, east, south] = surface.box
      if (point.x >= west && point.x <= east && point.y >= north && point.y <= south && inside(point, surface.rings)) {
        wet = surface.water
      }
    }
    return wet
  }
  /** @type {number[][][]} */
  const lines = []
  // Base water and dated ground can trace the same bank; draw it once.
  /** @type {Map<string, number[][]>} */
  const drawn = new Map()
  const cell = (/** @type {number} */ x, /** @type {number} */ y) => `${Math.floor(x / 16)},${Math.floor(y / 16)}`
  // Whether a drawn kerb running the same way already passes this point. Kerbs
  // are filed by their midpoint, up to half a piece (24 units) from either end.
  const drawnAt = (/** @type {Point} */ point, /** @type {number} */ dx, /** @type {number} */ dy) => {
    for (let i = -2; i <= 2; i++) {
      for (let j = -2; j <= 2; j++) {
        for (const [ax, ay, bx, by] of drawn.get(cell(point.x + i * 16, point.y + j * 16)) ?? []) {
          const length = Math.hypot(bx - ax, by - ay) || 1
          const along = ((point.x - ax) * (bx - ax) + (point.y - ay) * (by - ay)) / length ** 2
          const across = Math.abs((point.x - ax) * (by - ay) - (point.y - ay) * (bx - ax)) / length
          if (dx * (bx - ax) + dy * (by - ay) > 0 && along >= 0 && along <= 1 && across <= 1.5) return true
        }
      }
    }
    return false
  }
  for (const rings of [...water, ...surfaces.map(surface => surface.rings)]) {
    for (const ring of rings) {
      /** @type {number[][]} */
      let run = []
      let side = 0
      const close = () => {
        if (run.length > 1) lines.push(side < 0 ? run.reverse() : run)
        run = []
      }
      /** @param {number[]} from @param {number[]} to @param {number} state */
      const add = (from, to, state) => {
        const [start, end] = state < 0 ? [to, from] : [from, to]
        if (!state || (from[0] === to[0] && from[1] === to[1])) {
          close()
          return
        }
        const last = run.at(-1)
        if (last && (state !== side || last[0] !== from[0] || last[1] !== from[1])) close()
        if (!run.length) {
          run.push(from)
          side = state
        }
        run.push(to)
        const key = cell((from[0] + to[0]) / 2, (from[1] + to[1]) / 2)
        drawn.set(key, [...drawn.get(key) ?? [], [...start, ...end]])
      }
      for (let i = 0; i < ring.length - 1; i++) {
        const a = ring[i]
        const b = ring[i + 1]
        const length = Math.hypot(b.x - a.x, b.y - a.y)
        const range = length ? clip(a, b) : undefined
        if (!range) {
          close()
          continue
        }
        // The unit normal points to the right of a→b in tile coordinates (y down).
        const nx = (a.y - b.y) / length
        const ny = (b.x - a.x) / length
        const at = (/** @type {number} */ t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })
        // 1 with water on the right, -1 with water on the left, 0 off the shore
        // or where an earlier ring already drew this bank.
        const state = (/** @type {number} */ t) => {
          const point = at(t)
          const right = isWater({ x: point.x + nx * probe, y: point.y + ny * probe })
          if (right === isWater({ x: point.x - nx * probe, y: point.y - ny * probe })) return 0
          const side = right ? 1 : -1
          return drawnAt(point, side * (b.x - a.x), side * (b.y - a.y)) ? 0 : side
        }
        const point = (/** @type {number} */ t) => {
          const { x, y } = at(t)
          return [Math.round(x), Math.round(y)]
        }
        // Split where the shore starts or stops inside a piece, down to about 1 m.
        const refine = (/** @type {number} */ t0, /** @type {number} */ t1, /** @type {number} */ s0, /** @type {number} */ s1) => {
          const middle = (t0 + t1) / 2
          const sm = state(middle)
          if ((s0 === sm && sm === s1) || (t1 - t0) * length <= fine) add(point(t0), point(t1), sm)
          else {
            refine(t0, middle, s0, sm)
            refine(middle, t1, sm, s1)
          }
        }
        const [low, high] = range
        const steps = Math.max(1, Math.ceil((high - low) * length / piece))
        const inset = Math.min(0.5 / length, (high - low) / steps / 4)
        for (let step = 0; step < steps; step++) {
          const t0 = low + (high - low) * step / steps
          const t1 = low + (high - low) * (step + 1) / steps
          refine(t0, t1, state(t0 + inset), state(t1 - inset))
        }
      }
      close()
    }
  }
  return lines
}

// Two garden ponds on the Giudecca (OSM 1232459025 and 1232459031) are modern and stay out of the period editions,
// as in the city style's water layer.
const modernPonds = new Set([1232459025, 1232459031])

/** @param {string} file @param {boolean} [period] @returns {Point[][][]} */
function waterTile(file, period = false) {
  if (!existsSync(file)) return []
  const layer = new VectorTile(new Pbf(readFileSync(file))).layers.water
  if (!layer) return []
  return Array.from({ length: layer.length }, (_, i) => layer.feature(i))
    .filter(feature => !period || !modernPonds.has(Number(feature.properties.id)))
    .map(feature => feature.loadGeometry())
}

/** @type {Map<string, any>} */
const geojson = new Map()

/**
 * Each dated ground polygon the edition paints, in paint order, in lon/lat.
 * @param {string} id
 */
export function datedGround(id) {
  const style = cityStyle(id)
  const waterLayer = style.layers.find(layer => layer.id === 'city-water')
  const waterColour = /** @type {string} */ (waterLayer?.type === 'fill' && waterLayer.paint?.['fill-color'])
  const wet = Color.parse(waterColour)
  /** @type {{polygons: number[][][][], water: boolean}[]} */
  const ground = []
  for (const layer of style.layers) {
    if (!groundLayers.has(layer.id) || layer.type !== 'fill') continue
    const source = /** @type {import('maplibre-gl').GeoJSONSourceSpecification} */ (style.sources[layer.source])
    const path = new URL(/** @type {string} */ (source.data)).pathname
    if (!geojson.has(path)) geojson.set(path, JSON.parse(readFileSync(join(root, path), 'utf8')))
    const filter = featureFilter(layer.filter)
    const colour = createPropertyExpression(layer.paint?.['fill-color'], latest.paint_fill['fill-color'])
    const sortKey = layer.layout?.['fill-sort-key']
    const order = sortKey === undefined ? undefined : createPropertyExpression(sortKey, latest.layout_fill['fill-sort-key'])
    if (colour.result !== 'success' || order?.result === 'error') throw new Error('Unreadable paint in ' + layer.id)
    const painted = []
    for (const feature of geojson.get(path).features) {
      const { type, coordinates } = feature.geometry
      if ((type !== 'Polygon' && type !== 'MultiPolygon') || overhangs.has(feature.properties.kind)) continue
      const candidate = { type: 3, properties: feature.properties, id: feature.id }
      if (!filter.filter({ zoom: 14 }, /** @type {any} */ (candidate))) continue
      const fill = colour.value.evaluate({ zoom: 14 }, /** @type {any} */ (candidate))
      painted.push({
        id: feature.properties.id,
        polygons: type === 'Polygon' ? [coordinates] : coordinates,
        water: fill.r === wet.r && fill.g === wet.g && fill.b === wet.b,
        key: order?.result === 'success' ? order.value.evaluate({ zoom: 14 }, /** @type {any} */ (candidate)) : 0,
      })
    }
    // A higher sort key draws on top; equal keys keep source order.
    ground.push(...painted.map((item, i) => ({ item, i })).sort((a, b) => a.item.key - b.item.key || a.i - b.i).map(({ item }) => item))
  }
  return ground
}

/**
 * @param {{polygons: number[][][][], water: boolean}[]} ground
 * @param {number} z @param {number} x @param {number} y
 * @returns {Surface[]}
 */
function tileSurfaces(ground, z, x, y) {
  const n = 2 ** z
  const project = (/** @type {number[]} */ [lng, lat]) => ({
    x: ((lng + 180) / 360 * n - x) * extent,
    y: ((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * n - y) * extent,
  })
  const surfaces = []
  for (const { polygons, water } of ground) {
    for (const polygon of polygons) {
      const rings = polygon.map(ring => ring.map(project))
      const bounds = box(rings)
      if (bounds[2] < -piece || bounds[0] > extent + piece || bounds[3] < -piece || bounds[1] > extent + piece) continue
      surfaces.push({ rings, box: bounds, water })
    }
  }
  return surfaces
}

/** @param {number} z */
function tileRange(z) {
  const n = 2 ** z
  const column = (/** @type {number} */ lng) => Math.floor((lng + 180) / 360 * n)
  const row = (/** @type {number} */ lat) => Math.floor((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) * n / 2)
  const [west, south, east, north] = cityModelBounds
  return { columns: [column(west), column(east)], rows: [row(north), row(south)] }
}

if (argv[1] && import.meta.url === pathToFileURL(argv[1]).href) {
  const output = join(root, 'city', 'shore')
  rmSync(output, { recursive: true, force: true })
  rmSync(join(root, 'city', 'shore-1997'), { recursive: true, force: true })
  for (const id of editions) {
    const ground = datedGround(id)
    let count = 0
    for (let z = 12; z <= 14; z++) {
      const { columns, rows } = tileRange(z)
      for (let x = columns[0]; x <= columns[1]; x++) {
        for (let y = rows[0]; y <= rows[1]; y++) {
          const tile = `${z}/${x}/${y}.pbf`
          const base = id === '1997' && giudeccaWaterTile(z, x, y)
            ? join(root, 'city', 'giudecca-1997-water', tile) : join(root, 'modern', tile)
          const lines = shoreLines(waterTile(base, id !== 'today'), tileSurfaces(ground, z, x, y))
          const features = lines.length ? [{ type: 2, geometry: lines, tags: {} }] : []
          const path = join(output, id, tile)
          mkdirSync(dirname(path), { recursive: true })
          writeFileSync(path, fromGeojsonVt({ shore: /** @type {any} */ ({ features }) }, { extent, version: 2 }))
          count++
        }
      }
    }
    log(id, count, 'tiles,', ground.length, 'dated surfaces')
  }
}
