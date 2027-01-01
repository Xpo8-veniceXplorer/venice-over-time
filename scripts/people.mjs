// Place each edition's people at work: node scripts/people.mjs [edition ...]
// Reads the edition's record (research/data/people/<edition>.json) and its open ground, and writes
// public/city/people/<edition>.json: the record, so the reader needs no second file, and the people it places. Each
// rule names its anchors: the wellheads the edition draws, the sites it lists, the public ways of the modern map, or the
// gardens and pens of the conjectural settlement. A person stands wholly on open ground, clear of water, walls, bridges
// and wellheads, and of every other person. People on the water belong to the boats (scripts/boats.mjs), not to this
// layer.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { log } from 'node:console'
import { argv } from 'node:process'
import { fileURLToPath, pathToFileURL, URL } from 'node:url'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { Box3 } from 'three'
import { areaPolygons, cityAreas, exactWater, toLngLat, toLocal, waterTest } from './boats.mjs'
import { bridges1500 } from '../src/bridges-1500.js'
import { periodBridgeEditions } from '../src/bridges-period.js'
import { addIslandPeople, islandClearances } from './island-people.mjs'
import { campoFixtureForms, campoFixturesFor } from '../src/campo-fixture-evidence.js'
import { cityGardenOutlines } from '../src/city-gardens.js'
import { landmarkDefinitions } from '../src/city-landmarks.js'
import { earlyLandscape } from '../src/early-landscape.js'
import { earlySiteFeatures } from '../src/early-sites.js'
import { editionSlot } from '../src/evidence-editions.js'
import { figureReach, walkingPoseTypes } from '../src/figure-forms.js'
import { seededPersonId } from '../src/people-packing.js'
import { unitHash } from '../src/unit-hash.js'

const root = fileURLToPath(new URL('../', import.meta.url))
export const cityEditions = ['1500', 'c1600', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']
// The block-group editions stand their people among the medieval blocks, on flat ground.
export const blockEditions = ['c1200', 'c1346']
// The lagoon editions stand theirs on the relief, at the working water.
export const lagoonEditions = ['421', 'c540', 'c700', 'c840', 'c1000', 'c1050', 'c1100', 'c1120', 'c1160']
export const settlementEditions = ['c700', 'c840', 'c1000', 'c1050', 'c1100', 'c1120', 'c1160']
export const peopleEditions = [...lagoonEditions, ...blockEditions, ...cityEditions]
const radians = Math.PI / 180
// A person keeps this far from walls and the water's edge beyond the reach of their body and load, and this far from
// a bridge's line, so no one stands on a bridge's steps.
export const clearanceM = 0.15
export const bridgeClearanceM = 3

/** The year of an edition, as in its id; Today is 2026. @param {string} id */
export const editionYear = id => id === 'today' ? 2026 : Number(id.replace(/^c/, ''))

/** A type from a mix of shares, by a unit value. @param {Record<string, number>} mix @param {number} unit */
function pick(mix, unit) {
  let sum = 0
  const entries = Object.entries(mix)
  for (const [type, share] of entries) {
    sum += share
    if (unit < sum) return type
  }
  return entries.at(-1)[0]
}

const inRing = ([x, y], ring) => {
  let crossed = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[i]
    const [bx, by] = ring[j]
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) crossed = !crossed
  }
  return crossed
}
/** Whether a point lies in a polygon: inside its outer ring and outside its holes. */
const inPolygon = (point, [outer, ...holes]) => inRing(point, outer) && !holes.some(hole => inRing(point, hole))

/** Polygons in local metres, found by the 25 m cells their boxes meet, in the order they were added. */
export class PolygonIndex {
  constructor() {
    /** @type {{rings: number[][][], value: any, box: number[]}[]} */
    this.items = []
    /** @type {Map<string, number[]>} */
    this.cells = new Map()
  }
  /** @param {number[][][]} rings @param {any} [value] */
  add(rings, value = true) {
    const xs = rings[0].map(([x]) => x)
    const ys = rings[0].map(([, y]) => y)
    const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
    const index = this.items.push({ rings, value, box }) - 1
    for (let i = Math.floor(box[0] / 25); i <= Math.floor(box[2] / 25); i++) {
      for (let j = Math.floor(box[1] / 25); j <= Math.floor(box[3] / 25); j++) {
        const key = i + ',' + j
        if (!this.cells.has(key)) this.cells.set(key, [])
        this.cells.get(key).push(index)
      }
    }
  }
  /** The value of the last polygon added that holds the point, or undefined. @param {number} x @param {number} y */
  at(x, y) {
    const list = this.cells.get(Math.floor(x / 25) + ',' + Math.floor(y / 25)) ?? []
    for (let k = list.length - 1; k >= 0; k--) {
      const { rings, value, box } = this.items[list[k]]
      if (x >= box[0] && x <= box[2] && y >= box[1] && y <= box[3] && inPolygon([x, y], rings)) return value
    }
    return undefined
  }
  /** Whether a disc meets a polygon, including an edge in the next cell. */
  touches(x, y, radius) {
    for (let i = Math.floor((x - radius) / 25); i <= Math.floor((x + radius) / 25); i++) {
      for (let j = Math.floor((y - radius) / 25); j <= Math.floor((y + radius) / 25); j++) {
        for (const index of this.cells.get(i + ',' + j) ?? []) {
          const { rings, box } = this.items[index]
          if (x + radius < box[0] || x - radius > box[2] || y + radius < box[1] || y - radius > box[3]) continue
          if (inPolygon([x, y], rings) || rings.some(ring => lineDistance([x, y], ring) < radius)) return true
        }
      }
    }
    return false
  }
}

const polygonsOf = geometry => geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.type === 'MultiPolygon' ? geometry.coordinates : []
const localRings = polygon => polygon.map(ring => ring.map(toLocal))

const tileOf = ([lng, lat], z) => {
  const n = 2 ** z
  return [Math.floor((lng + 180) / 360 * n), Math.floor((1 - Math.asinh(Math.tan(lat * radians)) / Math.PI) / 2 * n)]
}
/** A tile's extent, [west, south, east, north] in degrees. */
const tileBounds = (tx, ty, z) => {
  const n = 2 ** z
  const lat = y => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / n))) / radians
  return [tx / n * 360 - 180, lat(ty + 1), (tx + 1) / n * 360 - 180, lat(ty)]
}
function readTile(path) {
  // A pooled Node buffer can start at a byte offset that Pbf ignores, so copy the bytes first.
  return existsSync(path) ? new VectorTile(new Pbf(Uint8Array.from(readFileSync(path)))) : undefined
}

/** The tiles at a zoom that cover the points, padded by one tile. @param {number[][]} points @param {number} z */
function tilesAround(points, z) {
  const keys = new Set()
  for (const point of points) {
    const [x, y] = tileOf(point, z)
    for (const tx of [x - 1, x, x + 1]) for (const ty of [y - 1, y, y + 1]) keys.add(tx + '/' + ty)
  }
  return [...keys].map(key => key.split('/').map(Number))
}

/** The walls of a city edition in the baked z16 tiles around the anchors. @param {string} id @param {number[][]} points */
function cityWalls(id, points) {
  const slot = editionSlot(id)
  const walls = new PolygonIndex()
  for (const [tx, ty] of tilesAround(points, 16)) {
    const layer = readTile(join(root, `public/city/tiles/16/${tx}/${ty}.pbf`))?.layers.buildings
    for (let i = 0; i < (layer?.length ?? 0); i++) {
      const feature = layer.feature(i)
      const { tier, first, last } = feature.properties
      if (tier !== 'wall' || first > slot || last < slot) continue
      for (const polygon of polygonsOf(feature.toGeoJSON(tx, ty, 16).geometry)) walls.add(localRings(polygon))
    }
  }
  // Landmark cutouts in the wall tiles are occupied by the separate 3D models. Keep even a swinging arm
  // outside their oriented bounds, including the columns of the Procuratie and the wings of the Fondaco.
  for (const { coordinate, bearing, build } of landmarkDefinitions(id)) {
    const [cx, cy] = toLocal(coordinate)
    if (!points.some(point => {
      const [x, y] = toLocal(point)
      return Math.hypot(x - cx, y - cy) < 200
    })) continue
    const { min, max } = new Box3().setFromObject(build(false))
    const sin = Math.sin(bearing * radians), cos = Math.cos(bearing * radians)
    const corners = [[min.x, min.y], [max.x, min.y], [max.x, max.y], [min.x, max.y]]
    walls.add([corners.map(([x, y]) => [cx + x * cos + y * sin, cy - x * sin + y * cos])])
  }
  return walls
}

/** The bridges of the pinned modern map around the anchors, as segments in local metres. @param {number[][]} points */
function bridgeSegments(points) {
  const segments = []
  for (const [tx, ty] of tilesAround(points, 14)) {
    const layer = readTile(join(root, `public/modern/14/${tx}/${ty}.pbf`))?.layers.transportation
    for (let i = 0; i < (layer?.length ?? 0); i++) {
      const feature = layer.feature(i)
      if (feature.properties.brunnel !== 'bridge') continue
      const geometry = feature.toGeoJSON(tx, ty, 14).geometry
      const lines = geometry.type === 'LineString' ? [geometry.coordinates] : geometry.type === 'MultiLineString'
        ? geometry.coordinates : polygonsOf(geometry).flat()
      for (const line of lines) {
        const local = line.map(toLocal)
        for (let k = 1; k < local.length; k++) {
          const a = local[k - 1], b = local[k]
          segments.push({ a, b, left: Math.min(a[0], b[0]), right: Math.max(a[0], b[0]),
            bottom: Math.min(a[1], b[1]), top: Math.max(a[1], b[1]) })
        }
      }
    }
  }
  return segments
}

export function segmentDistance([px, py], [ax, ay], [bx, by]) {
  const [dx, dy] = [bx - ax, by - ay]
  const t = dx || dy ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy))) : 0
  return Math.hypot(px - ax - t * dx, py - ay - t * dy)
}

const wayCache = new Map()
/** The closed precincts a rule names, from their district-work records, as a lookup in local metres. @param {any} rule */
function closedGround(rule) {
  const closed = new PolygonIndex()
  for (const precinct of rule.closed ?? []) {
    const { geometry } = JSON.parse(readFileSync(join(root, 'research/data/district-work', precinct + '.json'), 'utf8')).precinct
    for (const polygon of polygonsOf(geometry)) closed.add(localRings(polygon))
  }
  return closed
}

/**
 * The public ways of the pinned modern map that a rule walks: their lines in local metres, the rule's areas and closed
 * precincts, and points along the lines inside the areas, one every `spacingM`, each with the way's direction there and
 * the line it lies on. Bridges, covered passages and the closed precincts the rule names (district-work records) are
 * left out. Each tile keeps only the points inside its own extent, so a way that runs into the next tile's margin is not
 * counted twice.
 * @param {{areas: string[], ways: string[], spacingM: number, closed?: string[]}} rule
 * @returns {{anchors: {id: string, coordinate: number[], along: number[], line: number}[], lines: number[][][],
 *   areas: PolygonIndex, closed: PolygonIndex}}
 */
export function wayGround(rule) {
  const key = JSON.stringify([rule.areas, rule.ways, rule.spacingM, rule.closed])
  if (wayCache.has(key)) return wayCache.get(key)
  const areas = new PolygonIndex()
  for (const { rings } of areaPolygons(rule.areas)) areas.add(rings)
  const closed = closedGround(rule)
  const anchors = []
  const lines = []
  const folder = join(root, 'public/modern/14')
  const numbers = names => names.map(name => Number(name.replace(/\.pbf$/, ''))).sort((a, b) => a - b)
  for (const tx of numbers(readdirSync(folder))) for (const ty of numbers(readdirSync(join(folder, String(tx))))) {
    const [west, south, east, north] = tileBounds(tx, ty, 14)
    const layer = readTile(join(folder, `${tx}/${ty}.pbf`))?.layers.transportation
    for (let i = 0; i < (layer?.length ?? 0); i++) {
      const feature = layer.feature(i)
      const { class: kind, subclass, brunnel } = feature.properties
      if (kind !== 'path' || !rule.ways.includes(String(subclass)) || brunnel) continue
      const geometry = feature.toGeoJSON(tx, ty, 14).geometry
      const paths = geometry.type === 'LineString' ? [geometry.coordinates] : geometry.type === 'MultiLineString'
        ? geometry.coordinates : polygonsOf(geometry).flat()
      for (const coordinates of paths) {
        const line = coordinates.map(toLocal)
        let next = rule.spacingM / 2, walked = 0
        for (let k = 1; k < line.length; k++) {
          const [ax, ay] = line[k - 1], [bx, by] = line[k]
          const length = Math.hypot(bx - ax, by - ay)
          for (; length && next <= walked + length; next += rule.spacingM) {
            const t = (next - walked) / length
            const x = ax + t * (bx - ax), y = ay + t * (by - ay)
            const [lng, lat] = toLngLat([x, y])
            if (lng < west || lng >= east || lat < south || lat >= north || !areas.at(x, y) || closed.at(x, y)) continue
            anchors.push({ id: 'w' + anchors.length.toString(36), coordinate: [+lng.toFixed(7), +lat.toFixed(7)],
              along: [(bx - ax) / length, (by - ay) / length], line: lines.length })
          }
          walked += length
        }
        lines.push(line)
      }
    }
  }
  const ground = { anchors, lines, areas, closed }
  wayCache.set(key, ground)
  return ground
}
/** The points along a rule's public ways. @param {Parameters<typeof wayGround>[0]} rule */
export const wayAnchors = rule => wayGround(rule).anchors

/** The distance from a point to a line of local metres. @param {number[][]} line */
export const lineDistance = ([x, y], line) => line.slice(1).reduce((nearest, b, k) => Math.min(nearest, segmentDistance([x, y], line[k], b)), Infinity)
/** How far from its way a passer-by may stand: the outermost lane, with a quarter metre for a walk's rounded bearing. */
export const wayTolerance = rule => Math.max(...rule.lanesM.map(Math.abs)) + 0.25
/** Points round a figure's reach, as the open-ground test samples them. @param {number} reach */
const reachSamples = reach => [[0, 0], ...Array.from({ length: 12 }, (_, k) =>
  [Math.cos(k * Math.PI / 6) * (reach + clearanceM), Math.sin(k * Math.PI / 6) * (reach + clearanceM)])]

/** The people placed so far, found by the 4 m cells around a point. */
class Crowd {
  constructor() {
    /** @type {Map<string, any[]>} */
    this.cells = new Map()
  }
  /** @param {{x: number, y: number}} person */
  add(person) {
    const key = Math.floor(person.x / 4) + ',' + Math.floor(person.y / 4)
    if (!this.cells.has(key)) this.cells.set(key, [])
    this.cells.get(key).push(person)
  }
  /** Everyone in the cells within `radius` of a point, and perhaps a few farther. */
  near(x, y, radius) {
    const found = []
    for (let i = Math.floor((x - radius) / 4); i <= Math.floor((x + radius) / 4); i++) {
      for (let j = Math.floor((y - radius) / 4); j <= Math.floor((y + radius) / 4); j++) found.push(...this.cells.get(i + ',' + j) ?? [])
    }
    return found
  }
}

/**
 * The count at a point of a rule with hubs: the working number rises towards each hub, up to its factor at the centre,
 * and never above the rule's high value. Without hubs, the rule's own count. @param {any} rule
 */
function busier(rule, x, y) {
  if (!rule.hubs) return undefined
  const [low, working, high] = rule.count
  const factor = Math.max(1, ...rule.hubs.map(hub => {
    const [hx, hy] = toLocal(hub.coordinate)
    return 1 + (hub.factor - 1) * Math.max(0, 1 - Math.hypot(x - hx, y - hy) / hub.radiusM)
  }))
  return [low, Math.min(high, working * factor), high]
}

/** Use the same anchors when loading nearby obstacles and when placing the people. */
function sitesFor(id, rule) {
  if (rule.anchors === 'ways') return wayGround(rule).anchors
  if (rule.anchors === 'campi') {
    // The public spaces survive the removal of the wellheads themselves.
    return campoFixturesFor('1500').map(({ id, coordinate }) => ({ id, coordinate }))
  }
  if (rule.anchors === 'crossings') {
    // For 1600 infer continuity only where the print and Ughi agree. For Today keep the mapped survivors.
    const bridges = id === '1500' ? bridges1500
      : id === 'c1600' ? bridges1500.filter(b => b.features.some(key => periodBridgeEditions.c1729.forms.has(key)))
        : id === 'today' ? periodBridgeEditions['1997'].bridges.filter(b => !b.last && b.features.length)
          : periodBridgeEditions[id].bridges.filter(b => b.features.length)
    // The 1846 Royal Gardens include the waterfront avenue west of the Zecca until it opens in 1857.
    return bridges.filter(bridge => id !== '1846' || bridge.id !== 'san-marco-ponte-de-la-zecca-o-de-la-pescaria')
      .map(({ id, lonLat }) => ({ id, coordinate: lonLat }))
  }
  return rule.sites ?? []
}

/**
 * The open ground of an edition near the record's anchors: whether a person of a given reach can stand at a point,
 * and the anchors themselves.
 * @param {string} id @param {any} record
 * @returns {{open: (x: number, y: number, reach: number) => boolean, wells: {id: string, x: number, y: number}[],
 *   plots: {id: string, use: string, rings: number[][][]}[]}}
 */
export function groundContext(id, record) {
  const points = [
    ...Object.values(record.rules ?? {}).flatMap(rule => sitesFor(id, rule).map(site => site.coordinate)),
    ...(record.figures ?? []).map(figure => figure.coordinate),
  ]
  /** @type {{id: string, x: number, y: number}[]} */
  const wells = []
  /** @type {{id: string, use: string, rings: number[][][]}[]} */
  const plots = []
  /** @type {{id: string, x: number, y: number}[]} */
  const houses = []
  /** @type {(x: number, y: number) => boolean} */
  let water = () => false
  /** @type {(x: number, y: number) => boolean} */
  let marsh = () => false
  const walls = new PolygonIndex()
  let segments = []
  if (cityEditions.includes(id)) {
    for (const fixture of campoFixturesFor(id).filter(({ kind }) => kind === 'wellhead')) {
      const [x, y] = toLocal(fixture.coordinate)
      wells.push({ id: fixture.id, x, y })
      points.push(fixture.coordinate)
    }
    water = exactWater(id)
    const index = cityWalls(id, points)
    walls.items = index.items
    walls.cells = index.cells
    for (const outline of cityGardenOutlines(id)) walls.add([outline.map(toLocal)])
    for (const geometry of islandClearances) {
      for (const polygon of polygonsOf(geometry)) walls.add(localRings(polygon))
    }
    segments = bridgeSegments(points)
  } else if (blockEditions.includes(id)) {
    water = waterTest(id)
    const blocks = JSON.parse(gunzipSync(readFileSync(join(root, `research/data/period-city/blocks-${id}.geojson.gz`))).toString('utf8'))
    for (const { geometry } of blocks.features) for (const polygon of polygonsOf(geometry)) walls.add(localRings(polygon))
    // The marsh at working water, last painted first: the landscape, then the dated sites' land and marsh.
    const marshes = new PolygonIndex()
    for (const { properties, geometry } of earlyLandscape(id, 'working').features) {
      for (const polygon of polygonsOf(geometry)) marshes.add(localRings(polygon), properties.classification === 'marsh')
    }
    for (const { properties, geometry } of earlySiteFeatures(id).features) {
      if (['water', 'land', 'marsh'].includes(properties.kind)) {
        for (const polygon of polygonsOf(geometry)) marshes.add(localRings(polygon), properties.kind === 'marsh')
      }
      if (properties.kind !== 'building' && !(properties.kind === 'block' && properties.height > 0)) continue
      for (const polygon of polygonsOf(geometry)) walls.add(localRings(polygon))
    }
    marsh = (x, y) => marshes.at(x, y) === true
  } else {
    // The lagoon at its working water: the last surface painted at a point says whether it is water.
    const surfaces = new PolygonIndex()
    // The marsh at working water, last painted first: a resident keeps off it, and a carrier who starts on dry ground does
    // not walk onto it.
    const marshes = new PolygonIndex()
    for (const { properties, geometry } of earlyLandscape(id, 'working').features) {
      for (const polygon of polygonsOf(geometry)) surfaces.add(localRings(polygon), ['channel', 'mudflat'].includes(properties.classification))
      for (const polygon of polygonsOf(geometry)) marshes.add(localRings(polygon), properties.classification === 'marsh')
    }
    marsh = (x, y) => marshes.at(x, y) === true
    for (const { properties, geometry } of earlySiteFeatures(id).features) {
      if (['water', 'land', 'marsh'].includes(properties.kind)) {
        for (const polygon of polygonsOf(geometry)) surfaces.add(localRings(polygon), properties.kind === 'water')
        for (const polygon of polygonsOf(geometry)) marshes.add(localRings(polygon), properties.kind === 'marsh')
      }
      if (properties.kind === 'building' || (properties.kind === 'block' && properties.height > 0)) {
        for (const polygon of polygonsOf(geometry)) walls.add(localRings(polygon))
      }
    }
    water = (x, y) => surfaces.at(x, y) !== false
    if (settlementEditions.includes(id)) {
      for (const { properties, geometry } of readSettlement(id).features) {
        if (properties.kind === 'roof-unit' || properties.kind === 'landing') {
          for (const polygon of polygonsOf(geometry)) walls.add(localRings(polygon))
        }
        // Each household has one house its people can stand outside. Its shed carries the household's number too.
        if (properties.kind === 'roof-unit' && properties.household > 0 && properties.building !== 'shed') {
          const ring = localRings(polygonsOf(geometry)[0])[0]
          houses.push({ id: properties.id, x: ring.reduce((sum, [x]) => sum + x, 0) / ring.length, y: ring.reduce((sum, [, y]) => sum + y, 0) / ring.length })
        }
        if (properties.kind === 'open-plot') {
          for (const polygon of polygonsOf(geometry)) plots.push({ id: properties.id, use: properties.use ?? properties.item, rings: localRings(polygon) })
        }
      }
    }
  }
  // The wellheads and the bridges, found by the cells around a point, so a check costs the same however wide the
  // edition's crowd spreads. A bridge is listed in every cell within the widest pad of its segment.
  const step = campoFixtureForms.wellhead.step[0] / 2
  const wellCells = new Map()
  for (const well of wells) {
    const key = Math.floor(well.x / 4) + ',' + Math.floor(well.y / 4)
    if (!wellCells.has(key)) wellCells.set(key, [])
    wellCells.get(key).push(well)
  }
  const widestPad = bridgeClearanceM + 2
  const bridgeCells = new Map()
  for (const s of segments) {
    for (let i = Math.floor((s.left - widestPad) / 25); i <= Math.floor((s.right + widestPad) / 25); i++) {
      for (let j = Math.floor((s.bottom - widestPad) / 25); j <= Math.floor((s.top + widestPad) / 25); j++) {
        const key = i + ',' + j
        if (!bridgeCells.has(key)) bridgeCells.set(key, [])
        bridgeCells.get(key).push(s)
      }
    }
  }
  const blocked = (/** @type {number} */ x, /** @type {number} */ y) => {
    if (walls.at(x, y)) return true
    for (let i = Math.floor((x - step) / 4); i <= Math.floor((x + step) / 4); i++) {
      for (let j = Math.floor((y - step) / 4); j <= Math.floor((y + step) / 4); j++) {
        if ((wellCells.get(i + ',' + j) ?? []).some(well => Math.abs(well.x - x) < step && Math.abs(well.y - y) < step)) return true
      }
    }
    return false
  }
  /** @type {Map<number, number[][]>} */
  const rings = new Map()
  return {
    open(x, y, reach) {
      if (reach + bridgeClearanceM > widestPad) throw new Error(`a reach of ${reach} m is wider than the bridge index allows`)
      if (!rings.has(reach)) {
        const r = reach + clearanceM
        rings.set(reach, [[0, 0], ...Array.from({ length: 12 }, (_, k) => [Math.cos(k * Math.PI / 6) * r, Math.sin(k * Math.PI / 6) * r])])
      }
      if (rings.get(reach).some(([dx, dy]) => water(x + dx, y + dy) || blocked(x + dx, y + dy))) return false
      const pad = bridgeClearanceM + reach
      return !(bridgeCells.get(Math.floor(x / 25) + ',' + Math.floor(y / 25)) ?? []).some(s => x > s.left - pad && x < s.right + pad &&
        y > s.bottom - pad && y < s.top + pad && segmentDistance([x, y], s.a, s.b) < pad)
    },
    wells, plots, houses, marsh,
  }
}

const cityPopulation = JSON.parse(readFileSync(join(root, 'research/data/city-population.json'), 'utf8'))
// Today draws 13,000 people in the historic city, the owner's choice of 14 December 2026. Every other edition draws the
// same share of its residents (research/data/city-population.json), except c. 700 to c. 1160. Their crowd goes with the
// houses drawn: the settlement's working number of Rialto households, at five people each. That is a visual assumption
// (D), not an estimate of the city's population, which stays in the table.
export const todayFigures = 13000
export const peoplePerHousehold = 5
const settlements = new Map()
/** The generated settlement of an edition from c. 700 to c. 1160. @param {string} id */
function readSettlement(id) {
  if (!settlements.has(id)) settlements.set(id, JSON.parse(readFileSync(join(root, `research/data/early-settlement-${id}.geojson`), 'utf8')))
  return settlements.get(id)
}
/** The residents an edition's crowd is sampled from. @param {string} id */
const crowdResidents = id => settlementEditions.includes(id)
  ? readSettlement(id).summary.rivoaltoHouseholds.workingValue * peoplePerHousehold : cityPopulation.editions[id].population
/** The number of people an edition draws in the historic city. @param {string} id */
export const cityTarget = id => Math.round(todayFigures * crowdResidents(id) / cityPopulation.editions.today.population)
let cityIndex
/** Whether a point in local metres lies in the historic city, the seven city areas. */
export const inCity = (x, y) => {
  if (!cityIndex) {
    cityIndex = new PolygonIndex()
    for (const { rings } of areaPolygons(cityAreas)) cityIndex.add(rings)
  }
  return Boolean(cityIndex.at(x, y))
}
const rialtoAnchors = new Map()
/**
 * Whether a person counts in an edition's historic city: inside the seven city areas, or at a house, garden or pen of a
 * Rialto nucleus. The modern outline cuts through Olivolo, whose households all count in the target.
 * @param {string} id @param {string} anchor The id of the person's anchor. @param {number} x @param {number} y
 */
export const inEditionCity = (id, anchor, x, y) => {
  if (settlementEditions.includes(id) && !rialtoAnchors.has(id)) {
    const features = readSettlement(id).features.map(({ properties }) => properties)
    const nuclei = new Set(features.filter(({ kind, area }) => kind === 'block-group' && area === 'rivoalto').map(({ setting }) => setting))
    rialtoAnchors.set(id, new Set(features.filter(({ kind, setting }) => ['roof-unit', 'open-plot'].includes(kind) && nuclei.has(setting))
      .map(feature => feature.id)))
  }
  return Boolean(rialtoAnchors.get(id)?.has(anchor)) || inCity(x, y)
}

/**
 * Place an edition's people on its open ground.
 * @param {any} record The edition's people record.
 * @param {ReturnType<typeof groundContext>} context
 * @returns {{people: {id: string, activity: string, x: number, y: number, bearing: number, rule: string, anchor: string,
 *   nudgedM: number, reach: number, walkM?: number}[], stats: Record<string, {anchors: number, target: number, placed: number}>,
 *   city: {target: number, scale: number, placed: number, leftOut: number}}} `city` gives the historic city's target, the
 *   crowd rules' scale, the people placed there and the surplus passers-by left out.
 */
export function placePeople(record, { open, wells, plots, houses = [], marsh = () => false }) {
  const year = editionYear(record.edition)
  for (const [id, activity] of Object.entries(record.activities)) {
    if (year < activity.years[0] || year > activity.years[1]) throw new Error(`${record.edition}: ${id} is dated ${activity.years.join('–')}`)
  }
  const placed = []
  const crowd = new Crowd()
  const walkers = []
  const ids = new Set()
  const reaches = Object.fromEntries(Object.entries(record.activities).map(([key, activity]) => [key, figureReach(activity.form)]))
  const widest = Math.max(...Object.values(reaches))
  const clear = (x, y, reach) => open(x, y, reach) &&
    crowd.near(x, y, reach + widest + clearanceM).every(other => Math.hypot(other.x - x, other.y - y) >= other.reach + reach + clearanceM)
  // A person is checked where they ship: at their rounded coordinate.
  const rounded = (x, y) => toLocal(toLngLat([x, y]).map(value => +value.toFixed(7)))
  const bearingTo = (x, y, tx, ty) => ((Math.atan2(tx - x, ty - y) / radians) % 360 + 360) % 360
  const add = person => {
    let id = person.id
    while (ids.has(id)) id += 'x'
    ids.add(id)
    person.id = id
    placed.push(person)
    crowd.add(person)
  }

  // Figures placed one by one: at their recorded place, or the nearest open ground within their radius.
  for (const figure of record.figures ?? []) {
    const [fx, fy] = toLocal(figure.coordinate)
    const reach = reaches[figure.activity]
    let spot
    for (let radius = 0; radius <= (figure.radiusM ?? 10) && !spot; radius += 0.5) {
      const steps = radius ? Math.ceil(2 * Math.PI * radius / 0.5) : 1
      for (let k = 0; k < steps && !spot; k++) {
        const [x, y] = rounded(fx + radius * Math.cos(2 * Math.PI * k / steps), fy + radius * Math.sin(2 * Math.PI * k / steps))
        if (clear(x, y, reach)) spot = [x, y, Math.round(radius * 10) / 10]
      }
    }
    if (!spot) throw new Error(`${figure.id}: no open ground within ${figure.radiusM ?? 10} m of its recorded place`)
    add({ id: figure.id, activity: figure.activity, x: spot[0], y: spot[1], bearing: figure.bearing, rule: 'figure', anchor: figure.anchor ?? '',
      nudgedM: spot[2], reach })
  }

  /** @type {Record<string, {anchors: number, target: number, placed: number}>} */
  const stats = {}
  // A passer-by keeps to the way that supplied their point: near its line, inside the rule's areas and with their whole
  // reach outside its closed precincts and off the marsh, both where they stand and at every step of their walk.
  // Residents stay outside the fenced plots. At most half a step separates the nearest sample
  // from the point of closest approach to a fence, so allow for that along the walk as well.
  const walkStepM = 0.25
  const fenced = new PolygonIndex()
  for (const plot of plots) fenced.add(plot.rings)
  const keepsTo = Object.fromEntries(Object.entries(record.rules ?? {}).filter(([, rule]) => ['ways', 'houses'].includes(rule.anchors))
    .map(([ruleId, rule]) => {
      if (rule.anchors === 'houses') return [ruleId, (anchor, x, y, reach) =>
        !fenced.touches(x, y, Math.hypot(reach + clearanceM, walkStepM / 2)) && !reachSamples(reach).some(([dx, dy]) => marsh(x + dx, y + dy))]
      const { lines, areas, closed } = wayGround(rule)
      const tolerance = wayTolerance(rule)
      return [ruleId, (anchor, x, y, reach) => lineDistance([x, y], lines[anchor.line]) <= tolerance && Boolean(areas.at(x, y)) &&
        !reachSamples(reach).some(([dx, dy]) => closed.at(x + dx, y + dy) || marsh(x + dx, y + dy))]
    }))
  const anchorsOf = Object.fromEntries(Object.entries(record.rules ?? {}).map(([ruleId, rule]) => [ruleId,
    rule.anchors === 'wellheads' ? wells.map(({ id, x, y }) => ({ id, x, y, radius: rule.radiusM }))
      : rule.anchors === 'houses' ? houses.map(({ id, x, y }) => ({ id, x, y, radius: rule.radiusM }))
      : rule.anchors === 'plots' ? plots.filter(({ use }) => rule.uses.includes(use)).map(plot => {
        const xs = plot.rings[0].map(([x]) => x)
        const ys = plot.rings[0].map(([, y]) => y)
        return { id: plot.id, x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2, plot }
      })
        : sitesFor(record.edition, rule).map(site => {
          const [x, y] = toLocal(site.coordinate)
          return { id: site.id, x, y, radius: site.radiusM ?? rule.radiusM, count: site.count ?? busier(rule, x, y), along: site.along,
            line: site.line }
        // A modern way counts only where it crosses the edition's own firm open ground, not its water, buildings or marsh.
        }).filter(anchor => !anchor.along || (open(anchor.x, anchor.y, 0) && !marsh(anchor.x, anchor.y)))]))
  // The crowd rules, the passers-by, scale together in the historic city so that it holds the edition's target. They aim 3%
  // above it, and the surplus is left out once everyone is placed. The work, the figures and the people outside the city
  // keep their own samples.
  const target = cityTarget(record.edition)
  const counts = (/** @type {string} */ anchor, /** @type {number} */ x, /** @type {number} */ y) => inEditionCity(record.edition, anchor, x, y)
  let fixed = (record.figures ?? []).filter(({ anchor, coordinate }) => counts(anchor, ...toLocal(coordinate))).length, crowding = 0
  for (const [ruleId, rule] of Object.entries(record.rules ?? {})) {
    for (const anchor of anchorsOf[ruleId].filter(({ id, x, y }) => counts(id, x, y))) {
      const [low, working, high] = anchor.count ?? rule.count
      if (rule.crowd) crowding += working
      else fixed += Math.max(low, Math.min(high, working))
    }
  }
  const scale = crowding ? Math.max(0, (target - fixed) / crowding) * 1.03 : 1
  for (const [ruleId, rule] of Object.entries(record.rules ?? {})) {
    const anchors = anchorsOf[ruleId]
    const stat = stats[ruleId] = { anchors: anchors.length, target: 0, placed: 0 }
    for (const anchor of anchors) {
      const [low, base, top] = anchor.count ?? rule.count
      // A crowd anchor in the city scales, and its people stand in the city too.
      const city = rule.crowd && counts(anchor.id, anchor.x, anchor.y)
      const [working, high] = city ? [base * scale, top * scale] : [base, top]
      // Each anchor takes the working number on average: a share of one more person, by its own seeded value, and never
      // more than the whole people its high value allows.
      const want = Math.max(low, Math.min(Math.floor(high), Math.floor(working + unitHash(record.edition + ruleId + anchor.id))))
      stat.target += want
      for (let k = 0; k < want; k++) {
        const key = `${record.edition}/${ruleId}/${anchor.id}/${k}`
        const activity = pick(rule.mix, unitHash(key + 'activity'))
        const reach = reaches[activity]
        let spot
        if (anchor.along) {
          // On the way: at a seeded step along it and on a seeded side of it, or else at the stretch's other steps and
          // lanes, so passers-by spread along and across the street.
          const [ux, uy] = anchor.along
          const half = rule.spacingM / 2
          const first = Math.floor(unitHash(key + 'start') * (4 * half + 1)) / 2 - half
          const steps = [first]
          for (let d = 0.5; d <= 2 * half; d += 0.5) steps.push(...[first + d, first - d].filter(s => Math.abs(s) <= half))
          const side = unitHash(key + 'side') < 0.5 ? 1 : -1
          for (const along of steps) {
            for (const lane of rule.lanesM) {
              const [x, y] = rounded(anchor.x + along * ux + side * lane * uy, anchor.y + along * uy - side * lane * ux)
              if (keepsTo[ruleId](anchor, x, y, reach) && clear(x, y, reach)) {
                // Face along the way's direction on its right-hand side and against it on the left. Every walk then goes
                // there and back along the same lane.
                spot = [x, y, Math.atan2(ux, uy) / radians + (side * lane < 0 || (!lane && side < 0) ? 180 : 0)]
                break
              }
            }
            if (spot) break
          }
        } else if (anchor.plot) {
          // A seeded point inside the plot whose whole reach stays in it.
          const xs = anchor.plot.rings[0].map(([x]) => x)
          const ys = anchor.plot.rings[0].map(([, y]) => y)
          for (let tries = 0; tries < 40 && !spot; tries++) {
            const [x, y] = rounded(Math.min(...xs) + unitHash(key + 'x' + tries) * (Math.max(...xs) - Math.min(...xs)),
              Math.min(...ys) + unitHash(key + 'y' + tries) * (Math.max(...ys) - Math.min(...ys)))
            // Measure to the actual edges. Four compass points miss a hoe crossing a diagonal fence.
            const inside = inPolygon([x, y], anchor.plot.rings) &&
              anchor.plot.rings.every(ring => lineDistance([x, y], ring) >= reach + clearanceM)
            if (inside && clear(x, y, reach)) spot = [x, y]
          }
        } else {
          // Rings out from a seeded distance, each started at a seeded angle, then back in towards the anchor, so the
          // people of a site spread over it; a wellhead's people stand just beyond its step.
          const near = rule.anchors === 'wellheads' ? campoFixtureForms.wellhead.step[0] / 2 + reach + 0.2 : 0
          const seed = unitHash(key + 'start')
          const spread = activity === 'pedestrian' ? Math.sqrt(seed) * anchor.radius : seed * (rule.anchors === 'wellheads' ? 3 : 0.7 * anchor.radius)
          const start = near + Math.floor(spread * 2) / 2
          const radii = []
          for (let radius = start; radius <= anchor.radius; radius += 0.5) radii.push(radius)
          for (let radius = start - 0.5; radius >= near; radius -= 0.5) radii.push(radius)
          const turn = unitHash(key + 'angle') * 2 * Math.PI
          for (const radius of radii) {
            if (spot) break
            const steps = radius ? Math.max(8, Math.ceil(2 * Math.PI * radius / 0.75)) : 1
            for (let s = 0; s < steps && !spot; s++) {
              const angle = turn + 2 * Math.PI * s / steps
              const [x, y] = rounded(anchor.x + radius * Math.cos(angle), anchor.y + radius * Math.sin(angle))
              if ((!city || counts(anchor.id, x, y)) && (!keepsTo[ruleId] || keepsTo[ruleId](anchor, x, y, reach)) && clear(x, y, reach)) spot = [x, y]
            }
          }
        }
        if (!spot) continue
        const [x, y] = spot
        const facing = rule.facing === 'lanes' ? spot[2] : rule.facing === 'anchor' ? bearingTo(x, y, anchor.x, anchor.y)
          : rule.facing === 'away-or-anchor' ? bearingTo(x, y, anchor.x, anchor.y) + (unitHash(key + 'away') < 0.5 ? 0 : 180)
            : unitHash(key + 'bearing') * 360
        const person = { id: seededPersonId(record.edition, ruleId, anchor.id, k),
          activity, x, y, bearing: Math.round(((facing % 360) + 360) % 360), rule: ruleId, anchor: anchor.id, nudgedM: 0, reach }
        add(person)
        if (anchor.radius && walkingPoseTypes.includes(record.activities[activity].form.pose)) walkers.push({ person, anchor })
        stat.placed++
      }
    }
  }
  // Leave out the city's surplus passers-by, in a seeded order that spreads the gaps across the city.
  const surplus = new Set(placed.filter(({ x, y, rule, anchor }) => record.rules[rule]?.crowd && counts(anchor, x, y))
    .sort((a, b) => unitHash(a.id + 'surplus') - unitHash(b.id + 'surplus'))
    .slice(0, Math.max(0, placed.filter(({ x, y, anchor }) => counts(anchor, x, y)).length - target)))
  if (surplus.size) {
    for (const person of surplus) {
      ids.delete(person.id)
      stats[person.rule].placed--
    }
    placed.splice(0, placed.length, ...placed.filter(person => !surplus.has(person)))
    walkers.splice(0, walkers.length, ...walkers.filter(({ person }) => !surplus.has(person)))
    crowd.cells.clear()
    for (const person of placed) crowd.add(person)
  }
  // Keep every original placement. A carrier can walk either way along the bearing, within the site's radius.
  // Check each quarter metre against the ground and reserve the whole walk against later carriers, even on turns.
  const point = (p, d) => [p.x + d * Math.sin(p.bearing * radians), p.y + d * Math.cos(p.bearing * radians)]
  // Six metres unless a rule allows passers-by a longer stretch of street.
  const walkLimit = person => record.rules[person.rule]?.maxWalkM ?? 6
  const longest = Math.max(6, ...Object.values(record.rules ?? {}).map(rule => rule.maxWalkM ?? 6))
  for (const { person, anchor } of walkers) {
    const maxWalk = walkLimit(person)
    // Only nearby routes can intersect, even if both walkers head straight towards each other.
    const neighbours = crowd.near(person.x, person.y, maxWalk + longest + person.reach + widest + clearanceM + 0.02)
      .filter(other => other !== person && Math.hypot(other.x - person.x, other.y - person.y) <=
        maxWalk + longest + person.reach + other.reach + clearanceM + 0.02)
    // A carrier at a landing who starts on dry ground keeps to it, as at the Torcello quay beside the marsh.
    const dry = record.rules[person.rule]?.anchors === 'landings' && !marsh(person.x, person.y)
    // A passer-by of a crowd who belongs to the city, by their anchor or where they stand, keeps to it as they walk.
    const city = Boolean(record.rules[person.rule]?.crowd) && (counts(anchor.id, anchor.x, anchor.y) || inCity(person.x, person.y))
    const length = direction => {
      let distance = 0
      for (let d = walkStepM; d <= maxWalk; d += walkStepM) {
        const [x, y] = point(person, direction * d)
        if (Math.hypot(x - anchor.x, y - anchor.y) > anchor.radius || !open(x, y, person.reach) || (dry && marsh(x, y)) ||
          (keepsTo[person.rule] && !keepsTo[person.rule](anchor, x, y, person.reach)) || (city && !counts(anchor.id, x, y))) break
        if (neighbours.some(other =>
          segmentDistance([x, y], [other.x, other.y], point(other, other.walkM ?? 0)) < person.reach + other.reach + clearanceM + 0.02)) break
        distance = d
      }
      return Math.floor(distance)
    }
    const forward = length(1), back = length(-1)
    if (Math.max(forward, back) >= 2) person.walkM = forward >= back ? forward : -back
  }
  // Give the selected market workers their checked lanes after sampling, so a queue doesn't move the rest of the crowd.
  // The full paths, working poses and shared loads are checked together in people-ground.test.js.
  for (const { actors } of record.encounters ?? []) {
    for (const { id, coordinate, bearing, walkM } of actors) {
      const person = placed.find(p => p.id === id)
      if (!person) throw new Error(`${id}: missing participant in ${record.edition}`)
      if (coordinate) [person.x, person.y] = toLocal(coordinate)
      if (bearing !== undefined) person.bearing = bearing
      if (walkM !== undefined) person.walkM = walkM
    }
  }
  return { people: placed, stats, city: { target, scale: +scale.toFixed(4), placed: placed.filter(({ x, y, anchor }) => counts(anchor, x, y)).length,
    leftOut: surplus.size } }
}

/** The edition's people in the shipped form, [id, activity, lng, lat, bearing, rule, anchor, nudge in metres, walk?], which
 * src/people-evidence.js reads. */
export function shippedPeople(people) {
  return people.map(({ id, activity, x, y, bearing, rule, anchor, nudgedM, walkM }) => {
    const [lng, lat] = toLngLat([x, y])
    const row = [id, activity, +lng.toFixed(7), +lat.toFixed(7), bearing, rule, anchor, nudgedM]
    if (walkM) row.push(walkM)
    return row
  })
}

export const peopleRecordPath = id => join(root, 'research/data/people', id + '.json')
export const readPeopleRecord = id => addIslandPeople(JSON.parse(readFileSync(peopleRecordPath(id), 'utf8')), editionYear(id))
export const peopleOutputPath = id => join(root, 'public/city/people', id + '.json')

if (argv[1] && import.meta.url === pathToFileURL(argv[1]).href) {
  const available = readdirSync(join(root, 'research/data/people')).map(name => name.replace(/\.json$/, ''))
  const ids = argv.length > 2 ? argv.slice(2) : peopleEditions.filter(id => available.includes(id))
  mkdirSync(join(root, 'public/city/people'), { recursive: true })
  for (const id of ids) {
    const record = readPeopleRecord(id)
    const { people, stats, city } = placePeople(record, groundContext(id, record))
    writeFileSync(peopleOutputPath(id), JSON.stringify({ edition: id, city, stats, record, people: shippedPeople(people) }) + '\n')
    log(id, people.length, 'people', JSON.stringify(city), JSON.stringify(stats))
  }
}
