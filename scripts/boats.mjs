// Place each edition's boats: node scripts/boats.mjs [edition ...]
// Reads the edition's boat record (research/data/boats/<edition>.json) and its water, the pinned water tiles under the
// edition's dated ground as the shoreline bake reads them (scripts/shore-tiles.mjs), and writes
// public/city/boats/<edition>.json: the vessels placed one by one, the boats moored along the banks at the record's
// density for each class of water, and the boats under way. Every boat lies wholly on the edition's water, clear of
// bridges and piers, and of every other boat.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { log } from 'node:console'
import { argv } from 'node:process'
import { fileURLToPath, pathToFileURL, URL } from 'node:url'
import { join } from 'node:path'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { createHash } from 'node:crypto'
import { gunzipSync } from 'node:zlib'
import { datedGround } from './shore-tiles.mjs'
import { earlyLandscape } from '../src/early-landscape.js'
import { earlySiteFeatures } from '../src/early-sites.js'
import { giudeccaWaterTile, omittedWaterIds } from '../src/giudecca-water.js'

const root = fileURLToPath(new URL('../', import.meta.url))
export const cityEditions = ['1500', 'c1600', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']
// The block-group editions float their boats on the early lagoon's working water and the canals of their city.
export const earlyEditions = ['c1200', 'c1346']
export const boatEditions = [...earlyEditions, ...cityEditions]
// The modern piers and landing stages stand only in the editions that draw them; before 1997 they are not carried back.
const pierEditions = ['1997', 'today']
// Until 1913 the Arsenale is a closed state, then naval, yard: its basins hold only the vessels placed one by one,
// never the moored boats or the boats under way.
export const closedYardEditions = ['c1200', 'c1346', '1500', 'c1600', 'c1729', '1846', 'c1863', 'c1886', '1913']
export const cityAreas = ['cannaregio', 'castello', 'dorsoduro', 'san-marco', 'san-polo', 'santa-croce', 'giudecca']
const extent = 4096
const zoom = 14
const origin = [12.335, 45.435]
const radians = Math.PI / 180
const metresPerDegree = 6371008.8 * radians
const kx = Math.cos(origin[1] * radians) * metresPerDegree

/** Local east/north metres about the scene origin. @param {number[]} lngLat @returns {[number, number]} */
export const toLocal = ([lng, lat]) => [(lng - origin[0]) * kx, (lat - origin[1]) * metresPerDegree]
/** @param {number[]} point @returns {[number, number]} */
export const toLngLat = ([x, y]) => [origin[0] + x / kx, origin[1] + y / metresPerDegree]

// Water narrower than 25 m is a rio; from 25 to 90 m a canal, such as the Grand Canal; wider is open water,
// such as the basin of San Marco, the Giudecca canal and the Arsenale's basins.
export const classWidths = { rio: 25, canal: 90 }
/** @param {number} width */
export const waterClass = width => width < classWidths.rio ? 'rio' : width < classWidths.canal ? 'canal' : 'open'
// A moored boat lies this far off its bank, and every boat keeps this far from the next.
const offBank = 0.8
const keeled = ['galley', 'round', 'ship']
const clearance = 0.4
const pitch = 4

/** A stable value in [0, 1) for a key. @param {string} key */
export function unitHash(key) {
  let hash = 0x811c9dc5
  for (let i = 0; i < key.length; i++) hash = Math.imul(hash ^ key.charCodeAt(i), 0x01000193)
  hash ^= hash >>> 16
  hash = Math.imul(hash, 0x7feb352d)
  hash ^= hash >>> 15
  hash = Math.imul(hash, 0x846ca68b)
  hash ^= hash >>> 16
  return (hash >>> 0) / 2 ** 32
}

/** Points over a boat's whole footprint, its outline included, no more than half a metre apart. */
export function footprint([x, y], bearing, length, beam) {
  const along = [Math.sin(bearing * radians), Math.cos(bearing * radians)]
  const across = [along[1], -along[0]]
  const sides = Math.ceil(length / 0.5)
  const ends = Math.ceil(beam / 0.5)
  const points = []
  for (let i = 0; i <= sides; i++) {
    for (let j = 0; j <= ends; j++) {
      const [s, t] = [(i / sides - 0.5) * length, (j / ends - 0.5) * beam]
      points.push([x + along[0] * s + across[0] * t, y + along[1] * s + across[1] * t])
    }
  }
  return points
}

/** Whether two boats' rectangles, each grown by half the clearance, overlap. */
function overlaps(a, b) {
  const axes = [a, b].flatMap(({ bearing }) => {
    const along = [Math.sin(bearing * radians), Math.cos(bearing * radians)]
    return [along, [along[1], -along[0]]]
  })
  const corners = ({ x, y, bearing, length, beam }) => {
    const along = [Math.sin(bearing * radians), Math.cos(bearing * radians)]
    const across = [along[1], -along[0]]
    const [l, w] = [(length + clearance) / 2, (beam + clearance) / 2]
    return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([s, t]) =>
      [x + along[0] * s * l + across[0] * t * w, y + along[1] * s * l + across[1] * t * w])
  }
  const [ca, cb] = [corners(a), corners(b)]
  return axes.every(([ux, uy]) => {
    const project = points => points.map(([px, py]) => px * ux + py * uy)
    const [pa, pb] = [project(ca), project(cb)]
    return Math.max(...pa) > Math.min(...pb) && Math.max(...pb) > Math.min(...pa)
  })
}

/** Placed boats, indexed by 50 m cells so a new boat checks only its neighbours. */
class Fleet {
  constructor() {
    this.boats = []
    this.cells = new Map()
    this.reach = 0
  }
  key(x, y) {
    return Math.floor(x / 50) + ',' + Math.floor(y / 50)
  }
  clear(boat) {
    const reach = Math.ceil((boat.length / 2 + this.reach) / 50)
    const [cx, cy] = [Math.floor(boat.x / 50), Math.floor(boat.y / 50)]
    for (let i = cx - reach; i <= cx + reach; i++) {
      for (let j = cy - reach; j <= cy + reach; j++) {
        for (const other of this.cells.get(i + ',' + j) ?? []) if (overlaps(boat, other)) return false
      }
    }
    return true
  }
  add(boat) {
    this.boats.push(boat)
    this.reach = Math.max(this.reach, boat.length / 2)
    const key = this.key(boat.x, boat.y)
    if (!this.cells.has(key)) this.cells.set(key, [])
    this.cells.get(key).push(boat)
  }
}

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

/**
 * Place an edition's boats on its water.
 * @param {any} record The edition's boat record.
 * @param {{water: (x: number, y: number) => boolean, blocked: (x: number, y: number) => boolean,
 *   areaAt: (x: number, y: number) => string | undefined, nearestArea: (x: number, y: number) => string | undefined,
 *   shores: number[][][], exact?: (x: number, y: number) => boolean, deep?: (x: number, y: number) => boolean,
 *   yard?: (x: number, y: number) => boolean}} context Local metres throughout. `deep` is the water a keeled vessel under
 *   way can cross, by default all of it; `yard` is a closed yard that holds only the vessels placed one by one.
 * @returns {{boats: {id: string, type: string, x: number, y: number, bearing: number, rule: string, water: string,
 *   area: string, nudgedM: number, length: number, beam: number}[], stats: Record<string, Record<string, number>>}}
 */
export function placeBoats(record, { water, blocked, areaAt, nearestArea, shores, exact = water, deep = water, yard = () => false }) {
  const fleet = new Fleet()
  const size = type => record.types[type].form
  // The raster finds the banks and their widths; whether a hull lies on water is read from the water polygons
  // themselves, as the 1 m cells along a bank can fall either side of it.
  const fits = boat => {
    const points = footprint([boat.x, boat.y], boat.bearing, boat.length, boat.beam)
    return points.every(([x, y]) => !blocked(x, y)) && fleet.clear(boat) && points.every(([x, y]) => exact(x, y))
  }
  // A boat is checked where it ships: at its rounded coordinate and whole-degree heading.
  const make = (id, type, x, y, bearing, rule, area, nudgedM = 0, water = '') => {
    const [shippedX, shippedY] = toLocal(toLngLat([x, y]).map(value => +value.toFixed(7)))
    return { id, type, x: shippedX, y: shippedY, bearing: (Math.round(bearing) % 360 + 360) % 360, rule, water, area, nudgedM,
      length: size(type).lengthM, beam: size(type).beamM }
  }

  // Berths first: each vessel at its recorded place, or the nearest place within 80 m where it lies wholly on water.
  for (const berth of record.berths ?? []) {
    const [bx, by] = toLocal(berth.coordinate)
    let placed
    for (let radius = 0; radius <= 80 && !placed; radius += 2) {
      const steps = radius ? Math.ceil(2 * Math.PI * radius / 2) : 1
      for (let k = 0; k < steps && !placed; k++) {
        const angle = 2 * Math.PI * k / steps
        const boat = make(berth.id, berth.type, bx + radius * Math.cos(angle), by + radius * Math.sin(angle), berth.bearing, 'berth', '', radius)
        if (fits(boat)) placed = boat
      }
    }
    if (!placed) throw new Error(`${berth.id}: no open water within 80 m of its recorded place`)
    placed.area = areaAt(placed.x, placed.y) ?? nearestArea(placed.x, placed.y) ?? ''
    fleet.add(placed)
  }

  // Slots every few metres along each city bank: where the bank runs straight, which way the water lies and how wide it is.
  const slots = []
  const lengths = { rio: 0, canal: 0, open: 0 }
  for (const line of shores) {
    let carried = 0
    for (let i = 1; i < line.length; i++) {
      const [ax, ay] = line[i - 1]
      const [bx, by] = line[i]
      const span = Math.hypot(bx - ax, by - ay)
      if (!span) continue
      for (let along = (pitch - carried) % pitch; along < span; along += pitch) {
        const [x, y] = [ax + (bx - ax) * along / span, ay + (by - ay) * along / span]
        const tangent = [(bx - ax) / span, (by - ay) / span]
        let normal = [tangent[1], -tangent[0]]
        if (!water(x + normal[0] * 2, y + normal[1] * 2)) normal = [-normal[0], -normal[1]]
        // A bank has water on one side and land on the other.
        if (!water(x + normal[0] * 2, y + normal[1] * 2) || water(x - normal[0] * 2, y - normal[1] * 2)) continue
        if (yard(x + normal[0] * 2, y + normal[1] * 2)) continue
        const area = areaAt(x - normal[0] * 3, y - normal[1] * 3)
        if (!area) continue
        let width = 2
        while (width < classWidths.canal && water(x + normal[0] * (width + 1), y + normal[1] * (width + 1))) width += 1
        const kind = waterClass(width)
        lengths[kind] += pitch
        slots.push({ x, y, tangent, normal, width, kind, area, key: `${Math.round(x)},${Math.round(y)}` })
      }
      carried = (carried + span) % pitch
    }
  }

  const stats = {}
  const ids = new Set(fleet.boats.map(({ id }) => id))
  for (const rule of ['moored', 'underWay']) {
    const rules = record[rule]
    if (!rules) continue
    for (const kind of Object.keys(lengths)) {
      if (!rules[kind]) continue
      const range = rule === 'moored' ? rules[kind].per100m : rules[kind].count
      const target = Math.round(rule === 'moored' ? range[1] * lengths[kind] / 100 : range[1])
      const candidates = slots.filter(slot => slot.kind === kind)
        .map(slot => ({ slot, order: unitHash(record.edition + rule + slot.key) }))
        .sort((a, b) => a.order - b.order)
      let placed = 0
      for (const { slot } of candidates) {
        if (placed >= target) break
        const type = pick(rules[kind].mix, unitHash(record.edition + rule + 'type' + slot.key))
        const { lengthM, beamM } = size(type)
        // A moored boat lies along its bank; one under way keeps to the middle of a rio or canal, or out on open water.
        const out = rule === 'moored' ? offBank + beamM / 2
          : kind === 'open' ? 15 + unitHash(record.edition + 'out' + slot.key) * 120 : slot.width / 2
        const x = slot.x + slot.normal[0] * out
        const y = slot.y + slot.normal[1] * out
        // A boat moored on a bend would cross it: the bank must run straight along the boat's length.
        if (!water(x, y)) continue
        const heading = Math.atan2(slot.tangent[0], slot.tangent[1]) / radians
        const bearing = heading + (unitHash(record.edition + 'bow' + slot.key) < 0.5 ? 0 : 180)
        let id = `${record.edition}-${rule === 'moored' ? 'm' : 'w'}-${Math.floor(unitHash(slot.key + rule) * 36 ** 6).toString(36).padStart(6, '0')}`
        while (ids.has(id)) id += 'x'
        const boat = make(id, type, x, y, bearing, rule === 'moored' ? 'moored' : 'under-way', slot.area, 0, kind)
        if (rule === 'moored' && !straightBank(slot, lengthM, water)) continue
        if (footprint([boat.x, boat.y], boat.bearing, boat.length, boat.beam).some(([px, py]) => yard(px, py))) continue
        // Ships keep to the deep channels; only small boats cross the flats.
        if (rule === 'underWay' && keeled.includes(size(type).hull) &&
          !footprint([boat.x, boat.y], boat.bearing, boat.length, boat.beam).every(([px, py]) => deep(px, py))) continue
        if (!fits(boat)) continue
        fleet.add(boat)
        ids.add(id)
        placed++
      }
      stats[rule] ??= {}
      stats[rule][kind] = rule === 'moored' ? Math.round(lengths[kind]) : target
      stats[rule][kind + 'Placed'] = placed
    }
  }
  return { boats: fleet.boats, stats }
}

/** Whether the bank stays straight and close along a moored boat's length: the water's edge lies within a metre of
 * the slot's bank line at both ends of the boat. */
function straightBank(slot, length, water) {
  for (const s of [-0.5, 0.5]) {
    const [x, y] = [slot.x + slot.tangent[0] * s * length, slot.y + slot.tangent[1] * s * length]
    // Land just behind the bank line, water just in front of it.
    if (water(x - slot.normal[0] * 1, y - slot.normal[1] * 1) || !water(x + slot.normal[0] * 1, y + slot.normal[1] * 1)) return false
  }
  return true
}

// ---- The edition's water, banks, bridges and areas ----

/** A raster of the city at 1 m. */
class Grid {
  constructor([west, south, east, north]) {
    this.west = west
    this.north = north
    this.width = Math.ceil(east - west)
    this.height = Math.ceil(north - south)
    this.cells = new Uint8Array(this.width * this.height)
  }
  at(x, y) {
    const i = Math.floor(x - this.west)
    const j = Math.floor(this.north - y)
    return i < 0 || j < 0 || i >= this.width || j >= this.height ? 0 : this.cells[j * this.width + i]
  }
  /** Set the cells whose centres lie inside the rings, by the even–odd rule. @param {number[][][]} rings @param {number} value */
  fill(rings, value) {
    const columns = rings.map(ring => ring.map(([x, y]) => [x - this.west, this.north - y]))
    const rows = columns.flat().map(([, v]) => v)
    const top = Math.max(0, Math.floor(Math.min(...rows)))
    const bottom = Math.min(this.height - 1, Math.ceil(Math.max(...rows)))
    for (let j = top; j <= bottom; j++) {
      const v = j + 0.5
      const crossings = []
      for (const ring of columns) {
        for (let k = 0, l = ring.length - 1; k < ring.length; l = k++) {
          const [u0, v0] = ring[l]
          const [u1, v1] = ring[k]
          if ((v0 > v) !== (v1 > v)) crossings.push(u0 + (v - v0) * (u1 - u0) / (v1 - v0))
        }
      }
      crossings.sort((a, b) => a - b)
      for (let k = 0; k + 1 < crossings.length; k += 2) {
        const from = Math.max(0, Math.ceil(crossings[k] - 0.5))
        const to = Math.min(this.width - 1, Math.floor(crossings[k + 1] - 0.5))
        if (to >= from) this.cells.fill(value, j * this.width + from, j * this.width + to + 1)
      }
    }
  }
}

const tileOf = ([lng, lat], z = zoom) => {
  const n = 2 ** z
  return [(lng + 180) / 360 * n, (1 - Math.asinh(Math.tan(lat * radians)) / Math.PI) / 2 * n]
}
const fromTile = (u, v, tx, ty, z = zoom) => {
  const n = 2 ** z
  const lng = (tx + u / extent) / n * 360 - 180
  const lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (ty + v / extent) / n))) / radians
  return [lng, lat]
}

/** The city's production areas, in local metres. */
export function areaPolygons() {
  const areas = JSON.parse(readFileSync(join(root, 'research/data/production-areas.geojson'), 'utf8'))
  return areas.features.filter(({ properties }) => cityAreas.includes(properties.areaId)).flatMap(({ properties, geometry }) =>
    (geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates)
      .map(polygon => ({ area: properties.areaId, rings: polygon.map(ring => ring.map(toLocal)) })))
}

function readTile(path) {
  return existsSync(path) ? new VectorTile(new Pbf(readFileSync(path))) : undefined
}

/** The modern water tile under an edition, as rings of local metres for each feature. */
function waterFeatures(id, tx, ty) {
  const path = id === '1997' && giudeccaWaterTile(zoom, tx, ty)
    ? join(root, 'public/city/giudecca-1997-water', `${zoom}/${tx}/${ty}.pbf`) : join(root, 'public/modern', `${zoom}/${tx}/${ty}.pbf`)
  const layer = readTile(path)?.layers.water
  if (!layer) return []
  const omitted = new Set(omittedWaterIds(id))
  return Array.from({ length: layer.length }, (_, i) => layer.feature(i))
    .filter(feature => !omitted.has(Number(feature.properties.id)))
    .map(feature => feature.loadGeometry().map(ring => ring.map(({ x, y }) => toLocal(fromTile(x, y, tx, ty)))))
}

const inside = ([x, y], rings) => rings.reduce((within, ring) => {
  let crossed = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[i]
    const [bx, by] = ring[j]
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) crossed = !crossed
  }
  return crossed !== within
}, false)

/**
 * The exact water test for an edition, polygon by polygon: the modern water under the dated ground, the last
 * ground polygon painted at a point deciding it. Slower than the raster, so it checks only placed boats.
 * @param {string} id
 */
export function exactWater(id) {
  const ground = datedGround(id).flatMap(({ polygons, water }) => polygons.map(polygon => {
    const rings = polygon.map(ring => ring.map(toLocal))
    const xs = rings[0].map(([x]) => x)
    const ys = rings[0].map(([, y]) => y)
    return { rings, water, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }
  }))
  // Each 50 m cell lists the ground polygons whose box meets it, last painted first.
  const cells = new Map()
  const cell = (/** @type {number} */ x, /** @type {number} */ y) => Math.floor(x / 50) + ',' + Math.floor(y / 50)
  for (let k = ground.length - 1; k >= 0; k--) {
    const [x0, y0, x1, y1] = ground[k].box
    for (let i = Math.floor(x0 / 50); i <= Math.floor(x1 / 50); i++) {
      for (let j = Math.floor(y0 / 50); j <= Math.floor(y1 / 50); j++) {
        const key = i + ',' + j
        if (!cells.has(key)) cells.set(key, [])
        cells.get(key).push(ground[k])
      }
    }
  }
  const tiles = new Map()
  return (/** @type {number} */ x, /** @type {number} */ y) => {
    for (const { rings, water, box } of cells.get(cell(x, y)) ?? []) {
      if (x >= box[0] && x <= box[2] && y >= box[1] && y <= box[3] && inside([x, y], rings)) return water
    }
    const [u, v] = tileOf(toLngLat([x, y]))
    const key = Math.floor(u) + '/' + Math.floor(v)
    if (!tiles.has(key)) tiles.set(key, waterFeatures(id, Math.floor(u), Math.floor(v)))
    return tiles.get(key).some(rings => inside([x, y], rings))
  }
}

/** The city's areas, the 1 m rasters over them, and the area lookups. */
function cityFrame() {
  const areas = areaPolygons()
  const points = areas.flatMap(({ rings }) => rings[0])
  const margin = 400
  const bounds = [Math.min(...points.map(([x]) => x)) - margin, Math.min(...points.map(([, y]) => y)) - margin,
    Math.max(...points.map(([x]) => x)) + margin, Math.max(...points.map(([, y]) => y)) + margin]
  const areaGrid = new Grid(bounds)
  areas.forEach(({ rings }, i) => areaGrid.fill(rings, cityAreas.indexOf(areas[i].area) + 1))
  const nearestArea = (x, y) => {
    let best
    let distance = 600
    for (const { area, rings } of areas) {
      for (const ring of rings) {
        for (let k = 1; k < ring.length; k++) {
          const d = segmentDistance([x, y], ring[k - 1], ring[k])
          if (d < distance) [best, distance] = [area, d]
        }
      }
    }
    return best
  }
  return { bounds, water: new Grid(bounds), blocked: new Grid(bounds), areaAt: (x, y) => cityAreas[areaGrid.at(x, y) - 1], nearestArea }
}

const polygonsOf = geometry => geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.type === 'MultiPolygon' ? geometry.coordinates : []

/** The surfaces of a block-group edition in paint order, each water or not, and shallow where it is mudflat: the lagoon
 * at its working level, the canals of the city, then the ground and water of its dated sites. @param {string} id */
function earlySurfaces(id) {
  const canals = JSON.parse(gunzipSync(readFileSync(join(root, `research/data/period-city/canals-${id}.geojson.gz`))).toString('utf8'))
  const surface = (geometry, water, shallow = false) =>
    polygonsOf(geometry).map(polygon => ({ rings: polygon.map(ring => ring.map(toLocal)), water, shallow }))
  return [
    ...earlyLandscape(id, 'working').features.flatMap(({ properties, geometry }) =>
      surface(geometry, ['channel', 'mudflat'].includes(properties.classification), properties.classification === 'mudflat')),
    ...canals.features.flatMap(({ geometry }) => surface(geometry, true)),
    ...earlySiteFeatures(id).features.filter(({ properties }) => ['water', 'land', 'marsh', 'block'].includes(properties.kind))
      .flatMap(({ properties, geometry }) => surface(geometry, properties.kind === 'water')),
  ]
}

/** The exact water test of any boat edition, polygon by polygon. @param {string} id */
export function waterTest(id) {
  if (!earlyEditions.includes(id)) return exactWater(id)
  const surfaces = earlySurfaces(id).map(surface => {
    const xs = surface.rings[0].map(([x]) => x)
    const ys = surface.rings[0].map(([, y]) => y)
    return { ...surface, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }
  })
  return (/** @type {number} */ x, /** @type {number} */ y) => {
    for (let k = surfaces.length - 1; k >= 0; k--) {
      const { rings, water, box } = surfaces[k]
      if (x >= box[0] && x <= box[2] && y >= box[1] && y <= box[3] && inside([x, y], rings)) return water
    }
    return false
  }
}

// The Arsenale's walled water: the Darsena Vecchia, the Darsena Grande, the Canal delle Galeazze and the Novissima,
// traced on the c. 1729 water around the 1808 register's precinct (research/data/district-work/
// castello-arsenale-precinct.json). It closes at the water gate the atlas models (src/city-landmarks.js) and at the
// circuit wall Ughi draws along the lagoon, and leaves out the rii outside the west wall and the Vergini canals.
const arsenaleYard = [[12.35035, 45.43488], [12.351282, 45.434604], [12.354449, 45.434189], [12.355269, 45.434604],
  [12.355321, 45.435631], [12.358295, 45.435865], [12.358679, 45.436928], [12.354359, 45.437973], [12.350833, 45.43864],
  [12.351064, 45.438532], [12.35045, 45.43668], [12.3497, 45.435], [12.34985, 45.43487]]

// The Arsenale's dry docks north-east of the Porta Nuova, which the 1913 plan marks "Bacini di Raddobbo": two finger
// docks and the long dock (not yet drawn in c. 1886), each closed at its mouth. From c. 1886 they hold no ordinary boat;
// in 1997 and Today the long dock lies dry on the orthophotos.
export const dryDockEditions = ['c1886', '1913', '1997', 'today']
const dryDocks = [
  [[12.361255, 45.440277], [12.361793, 45.440304], [12.362485, 45.438074], [12.361985, 45.438002]],
  [[12.359194, 45.438365], [12.359576, 45.438496], [12.360768, 45.437345], [12.360411, 45.437178]],
  [[12.358691, 45.437305], [12.358948, 45.437426], [12.359884, 45.436895], [12.359575, 45.436739]],
]

/** The closed Arsenale and dry docks of an edition, as a lookup in local metres. @param {string} id @param {number[]} bounds */
function closedYard(id, bounds) {
  const outlines = [...closedYardEditions.includes(id) ? [arsenaleYard] : [], ...dryDockEditions.includes(id) ? dryDocks : []]
  if (!outlines.length) return () => false
  const yard = new Grid(bounds)
  for (const outline of outlines) yard.fill([outline.map(toLocal)], 1)
  return (/** @type {number} */ x, /** @type {number} */ y) => yard.at(x, y) === 1
}

/** The water, banks and areas of a block-group edition. Its dated buildings are kept clear, among them the
 * crossing on boats at Rialto. @param {string} id */
export function earlyEditionContext(id) {
  const { bounds, water, blocked, areaAt, nearestArea } = cityFrame()
  const surfaces = earlySurfaces(id)
  for (const { rings, water: wet, shallow } of surfaces) water.fill(rings, wet ? shallow ? 2 : 1 : 0)
  for (const { properties, geometry } of earlySiteFeatures(id).features) {
    if (properties.kind !== 'building') continue
    for (const polygon of polygonsOf(geometry)) blocked.fill(polygon.map(ring => ring.map(toLocal)), 1)
  }
  return {
    water: (x, y) => water.at(x, y) > 0,
    deep: (x, y) => water.at(x, y) === 1,
    blocked: (x, y) => blocked.at(x, y) === 1,
    yard: closedYard(id, bounds),
    areaAt, nearestArea,
    shores: surfaces.flatMap(({ rings }) => rings),
    exact: waterTest(id),
  }
}

/** The water, banks, bridges, piers and areas of a city edition. @param {string} id */
export function editionContext(id) {
  if (earlyEditions.includes(id)) return earlyEditionContext(id)
  const { bounds, water, blocked, areaAt, nearestArea } = cityFrame()

  const [u0, v0] = tileOf(toLngLat([bounds[0], bounds[3]]))
  const [u1, v1] = tileOf(toLngLat([bounds[2], bounds[1]]))
  const shores = []
  for (let tx = Math.floor(u0); tx <= Math.floor(u1); tx++) {
    for (let ty = Math.floor(v0); ty <= Math.floor(v1); ty++) {
      for (const rings of waterFeatures(id, tx, ty)) water.fill(rings, 1)
      // Bridges from the pinned modern map, and the piers in the editions that draw them: no boat lies under a bridge
      // or against a pier.
      const transport = readTile(join(root, 'public/modern', `${zoom}/${tx}/${ty}.pbf`))?.layers.transportation
      for (let i = 0; i < (transport?.length ?? 0); i++) {
        const feature = transport.feature(i)
        if (feature.properties.brunnel !== 'bridge' && !(feature.properties.class === 'pier' && pierEditions.includes(id))) continue
        for (const ring of feature.loadGeometry()) {
          const line = ring.map(({ x, y }) => toLocal(fromTile(x, y, tx, ty)))
          for (let k = 1; k < line.length; k++) mark(blocked, line[k - 1], line[k], 4)
          if (feature.type === 3) blocked.fill([line], 1)
        }
      }
      const layer = readTile(join(root, 'public/city/shore', id, `${zoom}/${tx}/${ty}.pbf`))?.layers.shore
      for (let i = 0; i < (layer?.length ?? 0); i++) {
        for (const line of layer.feature(i).loadGeometry()) {
          // Keep only the part of each line inside its own tile, so the tiles' overlapping buffers add no bank twice.
          let run = []
          for (let k = 0; k < line.length; k++) {
            const { x, y } = line[k]
            const next = line[k + 1]
            const own = point => point.x >= 0 && point.x < extent && point.y >= 0 && point.y < extent
            run.push(toLocal(fromTile(x, y, tx, ty)))
            if (!next || !(own(line[k]) || own(next))) {
              if (run.length > 1) shores.push(run)
              run = []
            }
          }
        }
      }
    }
  }
  for (const { polygons, water: wet } of datedGround(id)) {
    for (const polygon of polygons) water.fill(polygon.map(ring => ring.map(toLocal)), wet ? 1 : 0)
  }
  return {
    water: (x, y) => water.at(x, y) === 1,
    blocked: (x, y) => blocked.at(x, y) === 1,
    yard: closedYard(id, bounds),
    areaAt, nearestArea,
    shores,
    exact: exactWater(id),
  }
}

function segmentDistance([px, py], [ax, ay], [bx, by]) {
  const [dx, dy] = [bx - ax, by - ay]
  const t = dx || dy ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy))) : 0
  return Math.hypot(px - ax - t * dx, py - ay - t * dy)
}

/** Mark the cells within `radius` metres of a segment. */
function mark(grid, [ax, ay], [bx, by], radius) {
  const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay)))
  for (let s = 0; s <= steps; s++) {
    const [x, y] = [ax + (bx - ax) * s / steps, ay + (by - ay) * s / steps]
    for (let i = -radius; i <= radius; i++) {
      for (let j = -radius; j <= radius; j++) {
        if (i * i + j * j > radius * radius) continue
        const u = Math.floor(x + i - grid.west)
        const v = Math.floor(grid.north - y - j)
        if (u >= 0 && v >= 0 && u < grid.width && v < grid.height) grid.cells[v * grid.width + u] = 1
      }
    }
  }
}

/** The edition's placed boats in the shipped form, [id, type, lng, lat, bearing, rule, water, area, nudge in metres],
 * which src/boat-evidence.js reads. */
export function shippedBoats(boats) {
  return boats.map(({ id, type, x, y, bearing, rule, water, area, nudgedM }) => {
    const [lng, lat] = toLngLat([x, y])
    return [id, type, +lng.toFixed(7), +lat.toFixed(7), bearing, rule, water, area, nudgedM]
  })
}

/**
 * The moored boats and boats under way a review samples: the first `count` in the SHA-256 order of the edition, the
 * review's run and each id, as the area–edition audits draw theirs (scripts/evidence-audit.mjs).
 * @param {string} edition @param {string} run @param {string[]} ids @param {number} [count]
 */
export function reviewSample(edition, run, ids, count = 12) {
  return ids.map(id => ({ id, hash: createHash('sha256').update(JSON.stringify(['boats', edition, run, id])).digest('hex') }))
    .sort((a, b) => a.hash.localeCompare(b.hash, 'en') || a.id.localeCompare(b.id, 'en')).slice(0, count).map(({ id }) => id)
}

export const boatRecordPath = id => join(root, 'research/data/boats', id + '.json')
export const boatOutputPath = id => join(root, 'public/city/boats', id + '.json')

if (argv[1] && import.meta.url === pathToFileURL(argv[1]).href && argv[2] === '--sample') {
  // node scripts/boats.mjs --sample <edition> <run>: the boats a review of the edition samples.
  const [edition, run] = argv.slice(3)
  const { boats } = JSON.parse(readFileSync(boatOutputPath(edition), 'utf8'))
  log(reviewSample(edition, run, boats.filter(row => row[5] !== 'berth').map(([id]) => id)).join('\n'))
} else if (argv[1] && import.meta.url === pathToFileURL(argv[1]).href) {
  const available = readdirSync(join(root, 'research/data/boats')).map(name => name.replace(/\.json$/, ''))
  const ids = argv.length > 2 ? argv.slice(2) : boatEditions.filter(id => available.includes(id))
  mkdirSync(join(root, 'public/city/boats'), { recursive: true })
  for (const id of ids) {
    if (!boatEditions.includes(id)) throw new Error(id + ' has no boat placement: its boats, if any, come with its settlement')
    const record = JSON.parse(readFileSync(boatRecordPath(id), 'utf8'))
    const { boats, stats } = placeBoats(record, editionContext(id))
    writeFileSync(boatOutputPath(id), JSON.stringify({ edition: id, stats, boats: shippedBoats(boats) }) + '\n')
    log(id, boats.length, 'boats', JSON.stringify(stats))
  }
}
