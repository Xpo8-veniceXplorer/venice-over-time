// Place each edition's boats: node scripts/boats.mjs [--islands] [edition ...]
// --islands refreshes only the island pass when the city inputs have not changed.
// Reads the edition's boat record (research/data/boats/<edition>.json) and its water, the pinned water tiles under the
// edition's dated ground as the shoreline bake reads them (scripts/shore-tiles.mjs), and writes
// public/city/boats/<edition>.json: the vessels placed one by one, the boats moored along the banks at the record's
// density for each class of water, and the boats under way with the routes they move along. Every boat lies wholly on
// the edition's water, clear of bridges and piers, and of every other boat; each boat under way has its own stretch of
// water, which no other boat enters.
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
import { earlyLandscape, earlySeaLevels } from '../src/early-landscape.js'
import { earlySiteFeatures } from '../src/early-sites.js'
import { giudeccaWaterTile, omittedWaterIds } from '../src/giudecca-water.js'
import { boatPose, boatRoute, pointAt, routeHeading } from '../src/boat-motion.js'
import { boatTriangles } from '../src/boat-forms.js'
import { islandBoatAreas } from '../src/boat-evidence.js'
import { editionSlot } from '../src/evidence-editions.js'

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
export function footprint(centre, bearing, length, beam) {
  const points = []
  everyPoint(centre, bearing, length, beam, (x, y) => points.push([x, y]))
  return points
}

/** Whether a test holds at every point of a boat's footprint, read in turn and without listing them. */
function everyPoint([x, y], bearing, length, beam, test) {
  const along = [Math.sin(bearing * radians), Math.cos(bearing * radians)]
  const across = [along[1], -along[0]]
  const sides = Math.ceil(length / 0.5)
  const ends = Math.ceil(beam / 0.5)
  for (let i = 0; i <= sides; i++) {
    for (let j = 0; j <= ends; j++) {
      const [s, t] = [(i / sides - 0.5) * length, (j / ends - 0.5) * beam]
      if (!test(x + along[0] * s + across[0] * t, y + along[1] * s + across[1] * t)) return false
    }
  }
  return true
}

/** Whether a test holds all round a boat's outline, read every tenth of a metre. */
function everyEdgePoint([x, y], bearing, length, beam, test) {
  const along = [Math.sin(bearing * radians), Math.cos(bearing * radians)]
  const across = [along[1], -along[0]]
  const at = (s, t) => test(x + along[0] * s + across[0] * t, y + along[1] * s + across[1] * t)
  const sides = Math.ceil(length / 0.1)
  const ends = Math.ceil(beam / 0.1)
  for (let i = 0; i <= sides; i++) {
    const s = (i / sides - 0.5) * length
    if (!at(s, -beam / 2) || !at(s, beam / 2)) return false
  }
  for (let j = 1; j < ends; j++) {
    const t = (j / ends - 0.5) * beam
    if (!at(-length / 2, t) || !at(length / 2, t)) return false
  }
  return true
}

/** Whether two boats' rectangles, each grown by half the clearance, overlap. */
function overlaps(a, b) {
  // Rectangles whose circumscribed circles do not meet cannot overlap.
  const reach = (Math.hypot(a.length + clearance, a.beam + clearance) + Math.hypot(b.length + clearance, b.beam + clearance)) / 2
  if ((a.x - b.x) ** 2 + (a.y - b.y) ** 2 > reach * reach) return false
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
 * Whether the runtime can move every boat an edition's record sets under way: whether each type in its mixes under way
 * has a speed. Only then are its boats under way placed with routes. @param {any} record
 */
export function movesUnderWay(record) {
  const types = ['rio', 'canal', 'open'].flatMap(kind => Object.keys(record.underWay?.[kind]?.mix ?? {}))
  return types.length > 0 && types.every(type => record.types[type].form.speedKmh > 0)
}

/**
 * Place an edition's boats on its water. Where the runtime can move them (movesUnderWay), a boat under way is placed only
 * where it has a route, clear of every other boat's place and route (see routeBoat), on a canal keeps to a lane, and,
 * where the record gives its type a zone, keeps its place, route and turns inside it (typeZones); elsewhere the boats
 * under way lie still in the middle of their channels, with no routes.
 * @param {any} record The edition's boat record.
 * @param {{water: (x: number, y: number) => boolean, blocked: (x: number, y: number) => boolean,
 *   areaAt: (x: number, y: number) => string | undefined, nearestArea: (x: number, y: number) => string | undefined,
 *   shores: number[][][], exact?: (x: number, y: number) => boolean, deep?: (x: number, y: number) => boolean,
 *   yard?: (x: number, y: number) => boolean, bridges?: (x: number, y: number) => boolean,
 *   depth?: (x: number, y: number) => number, soundings?: ReturnType<typeof depthIndex>,
 *   buildings?: ReturnType<typeof buildingIndex>, stillBuildings?: ReturnType<typeof buildingIndex>}} context Local
 *   metres throughout. `deep` is the water a keeled vessel under way can cross, by default all of it; `depth` is the
 *   water's depth at the working level for the routes' search, by default enough for any boat, and `soundings` the same
 *   read exactly for each pose; `yard` is a closed yard that holds only the vessels placed one by one; `bridges` is the
 *   part of `blocked` that a boat with neither masts nor funnels passes under; `buildings` are the edition's buildings,
 *   which no boat meets, even by a bridge; `stillBuildings` every building piece at any height, which no moored boat or
 *   berth meets, by default `buildings`.
 * @returns {{boats: {id: string, type: string, x: number, y: number, bearing: number, rule: string, water: string,
 *   area: string, nudgedM: number, length: number, beam: number}[], stats: Record<string, Record<string, number>>,
 *   routes: Record<string, number[][]>}} The routes as routeBoat gives them, by boat id.
 */
export function placeBoats(record, context) {
  const { water, blocked, areaAt, nearestArea, shores, exact = water, deep = water, yard = () => false,
    buildings = noBuildings, stillBuildings = buildings } = context
  const fleet = new Fleet()
  const routed = movesUnderWay(record)
  const claims = new Claims()
  const routes = {}
  const size = type => record.types[type].form
  const zoneOf = typeZones(record)
  // The raster finds the banks and their widths; whether a hull lies on water is read from the water polygons
  // themselves, as the 1 m cells along a bank can fall either side of it. The boat as it is drawn, at any height, meets no
  // building, read polygon by polygon: one under way none it cannot pass, a still one none at all.
  const fits = boat => {
    const points = footprint([boat.x, boat.y], boat.bearing, boat.length, boat.beam)
    const underWay = boat.rule === 'under-way'
    const whole = planAt([boat.x, boat.y], boat.bearing, drawnPlan(size(boat.type), underWay, Infinity))
    return points.every(([x, y]) => !blocked(x, y)) && fleet.clear(boat) &&
      !(underWay ? buildings : stillBuildings).meets(whole) && points.every(([x, y]) => exact(x, y))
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
      const { per100m, count } = rules[kind]
      const target = Math.round(per100m ? per100m[1] * lengths[kind] / 100 : count[1])
      const candidates = slots.filter(slot => slot.kind === kind)
        .map(slot => ({ slot, order: unitHash(record.edition + rule + slot.key) }))
        .sort((a, b) => a.order - b.order)
      // Keep the island estimate conservative: a short sample of banks may yield fewer moving boats.
      if (rule === 'underWay' && per100m) candidates.length = Math.min(candidates.length, 12 * target)
      // A boat of a type at a slot, placed if it fits there, and, under way, if it has a route.
      const place = (slot, type) => {
        const { lengthM, beamM } = size(type)
        // A moored boat lies along its bank; one under way keeps to the middle of a rio, to its lane on a canal, or out on
        // open water.
        const lane = routed && kind === 'canal' ? lanes[Math.floor(unitHash(record.edition + 'lane' + slot.key) * lanes.length)] : 0
        const out = rule === 'moored' ? offBank + beamM / 2
          : kind === 'open' ? 15 + unitHash(record.edition + 'out' + slot.key) * 120 : slot.width / 2 * (1 + lane)
        const x = slot.x + slot.normal[0] * out
        const y = slot.y + slot.normal[1] * out
        // A boat moored on a bend would cross it: the bank must run straight along the boat's length.
        if (!water(x, y)) return false
        const heading = Math.atan2(slot.tangent[0], slot.tangent[1]) / radians
        const bearing = heading + (unitHash(record.edition + 'bow' + slot.key) < 0.5 ? 0 : 180)
        let id = `${record.edition}-${rule === 'moored' ? 'm' : 'w'}-${Math.floor(unitHash(slot.key + rule) * 36 ** 6).toString(36).padStart(6, '0')}`
        while (ids.has(id)) id += 'x'
        const boat = make(id, type, x, y, bearing, rule === 'moored' ? 'moored' : 'under-way', slot.area, 0, kind)
        if (rule === 'moored' && !straightBank(slot, lengthM, water)) return false
        if (footprint([boat.x, boat.y], boat.bearing, boat.length, boat.beam).some(([px, py]) => yard(px, py))) return false
        // Ships keep to the deep channels; only small boats cross the flats.
        if (rule === 'underWay' && keeled.includes(size(type).hull) &&
          !footprint([boat.x, boat.y], boat.bearing, boat.length, boat.beam).every(([px, py]) => deep(px, py))) return false
        if (!fits(boat)) return false
        // A boat under way with nowhere to go is not placed: the next place is tried instead.
        if (rule === 'underWay' && routed) {
          const zone = zoneOf.get(type)
          if (zone && footprint([boat.x, boat.y], boat.bearing, boat.length, boat.beam).some(([px, py]) => !zone(px, py))) {
            return false
          }
          const route = routeBoat(size(type), boat, zone ? { ...context, zone } : context, fleet, claims)
          if (!route) return false
          routes[id] = route
        }
        fleet.add(boat)
        ids.add(id)
        return true
      }
      let placed = 0
      let types
      if (rule === 'underWay' && routed) {
        // Boats that move keep to the record's mix: each type has its quota, and the types that need the widest water
        // go first, so that the small boats do not take it from them. Each tries every place in turn until its quota
        // is met; a type that finds too few places stays short, and its shortfall passes to no other type.
        types = quotas(rules[kind].mix, target)
        const taken = new Set()
        for (const type of Object.keys(types).sort((a, b) => widestFirst(size(a), size(b)))) {
          for (const { slot } of candidates) {
            if (types[type][0] >= types[type][1]) break
            if (taken.has(slot) || !place(slot, type)) continue
            taken.add(slot)
            types[type][0]++
          }
          placed += types[type][0]
        }
      } else {
        for (const { slot } of candidates) {
          if (placed >= target) break
          if (place(slot, pick(rules[kind].mix, unitHash(record.edition + rule + 'type' + slot.key)))) placed++
        }
      }
      stats[rule] ??= {}
      stats[rule][kind] = rule === 'moored' ? Math.round(lengths[kind]) : target
      stats[rule][kind + 'Placed'] = placed
      if (types) stats[rule][kind + 'Types'] = types
      // Short of its target, the water holds no more boats with routes of their own: only its quota stops a type before
      // it has tried every place, so each type left short has tried them all.
      if (types && !per100m && placed < target) stats[rule][kind + 'Exhausted'] = true
    }
  }
  if (routed) stats.routes = routeStats(fleet.boats, routes)
  return { boats: fleet.boats, stats, routes }
}

/**
 * The water a record keeps each type under way to, where its sources place the type on particular water: a record's
 * `underWay.zones` lists each zone's types, its name and its area, a closed ring of [lng, lat]. A type in several zones
 * may use any of them. @param {any} record @returns {Map<string, (x: number, y: number) => boolean>}
 */
function typeZones(record) {
  const zones = new Map()
  for (const { types, area } of record.underWay?.zones ?? []) {
    const ring = area.map(toLocal)
    const xs = ring.map(([x]) => x)
    const ys = ring.map(([, y]) => y)
    const [x0, y0, x1, y1] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
    const within = (/** @type {number} */ x, /** @type {number} */ y) =>
      x >= x0 && x <= x1 && y >= y0 && y <= y1 && inside([x, y], [ring])
    for (const type of types) {
      const before = zones.get(type)
      zones.set(type, before ? (x, y) => before(x, y) || within(x, y) : within)
    }
  }
  return zones
}

/**
 * Each type's quota of `count` boats, as [placed, quota], by its share of the mix: the running total of the shares, as
 * parts of their sum, rounded, so that the quotas add up to the count even where the shares do not quite add up to 1.
 * @param {Record<string, number>} mix @param {number} count
 */
function quotas(mix, count) {
  const total = Object.values(mix).reduce((sum, share) => sum + share, 0)
  let sum = 0
  return Object.fromEntries(Object.entries(mix).map(([type, share]) => {
    const from = Math.round(sum / total * count)
    sum += share
    return [type, [0, Math.round(sum / total * count) - from]]
  }))
}

/**
 * Orders two types under way by the water they need, the widest first. The widest is where they turn: a circle as wide
 * as twice their plan's reach from the centre, oars and all, both ways along a route; then the breadth of the plan.
 * @param {any} a @param {any} b
 */
function widestFirst(a, b) {
  const room = form => {
    const [astern, ahead, starboard, port] = underWayPlan(form)
    const [long, wide] = [Math.max(-astern, ahead), Math.max(-starboard, port)]
    return [Math.hypot(long, wide), wide]
  }
  const [[reachA, wideA], [reachB, wideB]] = [room(a), room(b)]
  return reachB - reachA || wideB - wideA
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

// ---- The routes of the boats under way ----

// A boat in a rio or canal walks its channel in steps of 2 m, for at most 600 m in all; one on open water runs straight
// for at most 300 m each way. A boat whose route would be shorter than 40 m is not placed under way.
const routeStep = 2
const channelReach = 600
const openReach = 300
const shortestRoute = 40
// The walk reads each hull this much larger all round than the runtime's poses are read.
const walkSlack = 0.3
// How far the centre may stray sideways is capped at 4 m. At each end the hull turns about its centre through 180°,
// read every 15°, the headings across the channel first as they fail soonest.
const widestClear = 4
const turnings = [90, 75, 105, 60, 120, 45, 135, 30, 150, 15, 165, 0, 180]
// Twelve directions every 15°, for the narrowest chord through a point.
const chordDirections = Array.from({ length: 12 }, (_, k) => [Math.sin(k * 15 * radians), Math.cos(k * 15 * radians)])
// On a canal a boat keeps to its lane, the middle or halfway from it to either bank, so that several boats can run
// side by side, each on its own water.
const lanes = [0, -0.5, 0.5]
// Each route's water is its own: every pose of its boat keeps at least `routeGap` metres from every pose on every other
// route. The claimed water is kept on half-metre cells, and a hull is read at points no more than half a metre apart,
// so each pose claims the cells whose centres lie within the gap and a cell's diagonal of its hull.
const claimCell = 0.5
const routeGap = 0.3
const claimReach = routeGap + Math.SQRT2 * claimCell
// The runtime's poses are read every half metre along a route, more often where its heading turns by more than 1°
// in that (stations), and in 283 even steps of time through each turn: as the heading eases through half a circle, the most it
// turns in a step is π²/566, just under 1°. Between two poses a rotating plan sweeps past both near its corners, by
// its half-breadth over the cosine of its corner's angle times half the step: under 2 cm for a rowed gondola, under
// 4 cm for the longest vessels. The poses across the channel come first, as they fail soonest.
const poseStep = 0.5
const headingStep = 1
const turnSteps = 283
const turnOrder = Array.from({ length: turnSteps + 1 }, (_, k) => k)
  .sort((a, b) => Math.abs(2 * a - turnSteps) - Math.abs(2 * b - turnSteps) || a - b)

// The parts of a boat lower than this above the water can meet a quay, which stands as high.
const quayHeight = 2

const bearingOf = ([ax, ay], [bx, by]) => Math.atan2(bx - ax, by - ay) / radians
// A point where it ships, at 7 decimals of longitude and latitude.
const shippedPoint = point => toLocal(toLngLat(point).map(value => +value.toFixed(7)))

const plans = new Map()
/**
 * The plan of a boat as the runtime draws it (src/boat-forms.js), as [astern, ahead, starboard, port], each in metres
 * from its centre and to port positive: the rectangle of its length and beam, and every part of it lower than a height.
 * Under way it is drawn with its crew in both poses of the stroke and its sails furled or set, so that a rower's oar is
 * swept from the catch to the end of the push; moored, as it lies. Each triangle is cut at the height, so a part that
 * rises through it, such as a bowsprit, counts along all its length below. A boat's plan lower than a quay keeps it off
 * the banks; its whole plan, at any height, keeps it out of the buildings.
 * @param {any} form @param {boolean} underWay @param {number} height
 */
function drawnPlan(form, underWay, height) {
  if (!plans.has(form)) plans.set(form, new Map())
  const key = underWay + '/' + height
  if (plans.get(form).has(key)) return plans.get(form).get(key)
  const plan = [-form.lengthM / 2, form.lengthM / 2, -form.beamM / 2, form.beamM / 2]
  const add = (x, y) => {
    plan[0] = Math.min(plan[0], x)
    plan[1] = Math.max(plan[1], x)
    plan[2] = Math.min(plan[2], y)
    plan[3] = Math.max(plan[3], y)
  }
  for (const sails of underWay ? ['furled', 'set'] : ['furled']) {
    const { positions, stroke } = boatTriangles(form, { underWay, sails })
    for (const corners of [positions, stroke]) lowParts(corners, height, add)
  }
  plans.get(form).set(key, plan)
  return plan
}

/** A boat under way's plan lower than a quay. @param {any} form */
const underWayPlan = form => drawnPlan(form, true, quayHeight)

/**
 * A plan's rectangle about a boat at a point and bearing, grown all round, its centre ahead of the boat's and to port.
 * @param {number[]} point @param {number} bearing @param {number[]} plan @param {number} [grow]
 */
function planAt([x, y], bearing, [astern, ahead, starboard, port], grow = 0) {
  const [ux, uy] = [Math.sin(bearing * radians), Math.cos(bearing * radians)]
  const [s, t] = [(astern + ahead) / 2, (starboard + port) / 2]
  return {
    x: x + ux * s - uy * t, y: y + uy * s + ux * t, bearing, length: ahead - astern + 2 * grow, beam: port - starboard + 2 * grow,
  }
}

/**
 * Every point of a set of triangles, given as their corners x, y, z in turn, that bounds their parts lower than a height:
 * each corner below it, and each point where an edge crosses it.
 * @param {ArrayLike<number>} corners @param {number} height @param {(x: number, y: number) => void} add
 */
function lowParts(corners, height, add) {
  for (let i = 0; i < corners.length; i += 9) {
    for (let k = 0; k < 3; k++) {
      const [a, b] = [i + 3 * k, i + 3 * ((k + 1) % 3)]
      const [za, zb] = [corners[a + 2], corners[b + 2]]
      if (za < height) add(corners[a], corners[a + 1])
      if ((za < height) !== (zb < height)) {
        const t = (height - za) / (zb - za)
        add(corners[a] + (corners[b] - corners[a]) * t, corners[a + 1] + (corners[b + 1] - corners[a + 1]) * t)
      }
    }
  }
}

/** The water the routes have claimed, on half-metre cells kept in chunks of 64 by 64. */
class Claims {
  constructor() {
    this.chunks = new Map()
  }
  chunk(i, j, make = false) {
    const key = ((i >> 6) + 32768) * 65536 + (j >> 6) + 32768
    let chunk = this.chunks.get(key)
    if (!chunk && make) this.chunks.set(key, chunk = new Uint8Array(4096))
    return chunk
  }
  has(x, y) {
    const [i, j] = [Math.floor(x / claimCell), Math.floor(y / claimCell)]
    return this.chunk(i, j)?.[(j & 63) * 64 + (i & 63)] === 1
  }
  /** Claim every cell whose centre lies within `claimReach` of a boat's plan. */
  claim({ x, y, bearing, length, beam }) {
    const [ux, uy] = [Math.sin(bearing * radians), Math.cos(bearing * radians)]
    const reachX = Math.abs(ux) * length / 2 + Math.abs(uy) * beam / 2 + claimReach
    const reachY = Math.abs(uy) * length / 2 + Math.abs(ux) * beam / 2 + claimReach
    for (let i = Math.floor((x - reachX) / claimCell); i <= Math.floor((x + reachX) / claimCell); i++) {
      for (let j = Math.floor((y - reachY) / claimCell); j <= Math.floor((y + reachY) / claimCell); j++) {
        const [dx, dy] = [(i + 0.5) * claimCell - x, (j + 0.5) * claimCell - y]
        const s = Math.max(0, Math.abs(dx * ux + dy * uy) - length / 2)
        const t = Math.max(0, Math.abs(dx * uy - dy * ux) - beam / 2)
        if (s * s + t * t <= claimReach * claimReach) this.chunk(i, j, true)[(j & 63) * 64 + (i & 63)] = 1
      }
    }
  }
}

/** The boats under way on each class of water, those with a route and those still. */
function routeStats(boats, routes) {
  const stats = {}
  for (const { id, rule, water } of boats) {
    if (rule !== 'under-way') continue
    stats[water] ??= 0
    stats[water + 'Still'] ??= 0
    stats[water + (routes[id] ? '' : 'Still')]++
  }
  return stats
}

/**
 * The routes of given boats under way, each as routeBoat gives it, in turn: each keeps clear of the boats that are not
 * under way and of the routes before it.
 * @param {any} record The edition's boat record.
 * @param {Parameters<typeof placeBoats>[1]} context As for placeBoats.
 * @param {ReturnType<typeof placeBoats>['boats']} boats The boats.
 * @returns {{routes: Record<string, number[][]>, stats: Record<string, number>}} The routes by boat id, and the routed
 *   and still boats under way on each class of water.
 */
export function routeBoats(record, context, boats) {
  const fleet = new Fleet()
  for (const boat of boats) if (boat.rule !== 'under-way') fleet.add(boat)
  const claims = new Claims()
  const routes = {}
  const zoneOf = typeZones(record)
  for (const boat of boats) {
    if (boat.rule !== 'under-way') continue
    const zone = zoneOf.get(boat.type)
    const route = routeBoat(record.types[boat.type].form, boat, zone ? { ...context, zone } : context, fleet, claims)
    if (route) routes[boat.id] = route
  }
  return { routes, stats: routeStats(boats, routes) }
}

/**
 * A boat's route, for the runtime to move it along, or undefined where it has no room to move: the path of its centre,
 * from turning room to turning room through its own place, ordered from astern to ahead, as [x, y, clearM] in local
 * metres. A boat in a rio follows its channel's midline, and one on a canal its lane, easing aside only to pass a
 * moored boat or round a tight bend; one on open water runs straight along its bearing. Every pose the runtime gives the
 * boat (src/boat-motion.js) keeps the whole of it, oars and all (underWayPlan), on water, clear of every placed boat and
 * of the water every route before it has claimed; then the route claims its own. clearM is how far the centre may move
 * sideways either way at that vertex, the hull clear of the land and the placed boats.
 * @param {any} form The boat's form. @param {any} boat The boat, as placeBoats makes it.
 * @param {Parameters<typeof placeBoats>[1]} context @param {Fleet} fleet The placed boats. @param {Claims} claims
 * @param {number} [slack] How much larger all round the walk reads the hull.
 */
function routeBoat(form, boat, context, fleet, claims, slack = walkSlack) {
  const { water, blocked, bridges = () => false, buildings = noBuildings, exact = water, deep = water, depth = () => Infinity,
    soundings = noSoundings, yard = () => false, zone = () => true } = context
  const { length, beam } = boat
  const keel = keeled.includes(form.hull)
  // A boat keeps to water at least as deep as it draws at the working level; where the record gives no draught, it is
  // taken as 0.3 of the freeboard.
  const draught = form.draughtM ?? 0.3 * (form.freeboardM ?? 0)
  // Gondolas and sandoli pass under the city's bridges all day; a boat with masts or funnels stops before one, as does
  // any boat running straight across open water. No boat passes through a building, though one may stand by a bridge.
  const underBridges = boat.water !== 'open' && !form.masts?.length && !form.funnels?.length
  const passable = (x, y) => !buildings.at(x, y) && !(blocked(x, y) && !(underBridges && bridges(x, y))) && !yard(x, y) &&
    (!keel || deep(x, y)) && depth(x, y) >= draught && zone(x, y)
  const free = (x, y) => water(x, y) && passable(x, y)
  // The raster finds the banks. A plan is read on the water polygons, as for placement, and the boat's centre must lie
  // on the raster, which ends at the model's edge. Under way it keeps clear of the water claimed by the routes before it.
  // Its whole plan, at any height, meets no building, read polygon by polygon.
  const holds = ([x, y], plan, allowed, whole) => water(x, y) && fleet.clear(plan) && !buildings.meets(whole) &&
    everyPoint([plan.x, plan.y], plan.bearing, plan.length, plan.beam, (px, py) => allowed(px, py) && exact(px, py))
  const unclaimed = (x, y) => passable(x, y) && !claims.has(x, y)
  // The boat under way, oars and all, about a centre ahead of its own and to port, grown all round. It travels its
  // route both ways, its oars on the other side of the route each way, so where its plan is lopsided both are read.
  const lowPlan = underWayPlan(form)
  const whole = drawnPlan(form, true, Infinity)
  const [astern, bow, starboard, port] = lowPlan
  const ways = astern === -bow && starboard === -port ? [0] : [0, 180]
  // Each pose the runtime gives the boat is read all round its outline as well, every tenth of a metre, so that no
  // corner of a bank slips between the points of the half-metre grid; and its plan meets no water shallower than it
  // draws, read exactly on the water's polygons.
  const posed = ([x, y, bearing]) => {
    const at = planAt([x, y], bearing, lowPlan)
    return everyEdgePoint([at.x, at.y], bearing, at.length, at.beam, (px, py) => unclaimed(px, py) && exact(px, py)) &&
      !soundings.shallower(at, draught) && holds([x, y], at, unclaimed, planAt([x, y], bearing, whole))
  }
  // The route is walked with the boat a little larger all round, so that the runtime's poses, which look along a chord
  // over the boat's length rather than along each segment, keep clear as well; and as the box about its centre that
  // holds its plan either way, which the runtime's poses are then read against both ways.
  const box = ([astern, ahead, starboard, port]) =>
    [Math.max(-astern, ahead) + slack, Math.max(-starboard, port) + slack].map(half => 2 * half)
  const [[reach, breadth], [wholeReach, wholeBreadth]] = [box(lowPlan), box(whole)]
  const fits = ([x, y], bearing) => holds([x, y], { x, y, bearing, length: reach, beam: breadth }, unclaimed,
    { x, y, bearing, length: wholeReach, beam: wholeBreadth })
  const turns = (point, heading) => turnings.every(turn => fits(point, heading + turn))
  // At a vertex the hull swings from the heading of one segment to that of the next, read every 5° or less.
  const swings = (point, from, to) => {
    const delta = ((to - from) % 360 + 540) % 360 - 180
    const steps = Math.max(1, Math.ceil(Math.abs(delta) / 5))
    for (let k = 0; k < steps; k++) if (!fits(point, from + delta * k / steps)) return false
    return fits(point, to)
  }
  // Along a segment the hull is read at points no more than 5/3 m apart: every third of them is a point the tests read.
  const passes = (a, b) => {
    const bearing = bearingOf(a, b)
    const n = 3 * Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5)
    for (let k = 1; k < n; k++) {
      const t = k / n
      if (!fits([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], bearing)) return false
    }
    return true
  }

  const start = [boat.x, boat.y]
  if (!posed([...start, boat.bearing])) return
  const ahead = [Math.sin(boat.bearing * radians), Math.cos(boat.bearing * radians)]
  let forward = []
  let backward = []
  if (boat.water === 'open') {
    [forward, backward] = [1, -1].map(sign => {
      const points = []
      for (let s = routeStep; s <= openReach; s += routeStep) {
        const point = shippedPoint([start[0] + ahead[0] * sign * s, start[1] + ahead[1] * sign * s])
        if (!fits(point, boat.bearing)) break
        points.push(point)
      }
      return points
    })
  } else {
    const bound = classWidths[boat.water]
    // The free water on one side of a point, to the bank or to whatever this boat cannot pass, up to a limit.
    const probe = ([x, y], [dx, dy], limit) => {
      let s = 0.5
      while (s < limit && free(x + dx * s, y + dy * s)) s += 0.5
      return s - 0.25
    }
    // The narrowest chord through a point, on the water alone: at the class's bound the channel has met wider water.
    const narrowest = ([x, y]) => {
      let least = bound
      for (const [dx, dy] of chordDirections) {
        let chord = 0
        for (const sign of [1, -1]) {
          let s = 0.5
          while (chord + s < least && water(x + sign * dx * s, y + sign * dy * s)) s += 0.5
          chord += s
        }
        least = Math.min(least, chord)
      }
      return least
    }
    const [right, left] = [probe(start, [ahead[1], -ahead[0]], bound), probe(start, [-ahead[1], ahead[0]], bound)]
    const startWidth = right + left
    // On a canal the boat keeps to the lane it lies in: its share of the half-width to its right of the middle.
    const share = boat.water === 'canal' ? (left - right) / startWidth : 0
    // The middle of a lane across a point: its offset along the normal n, the lane lying its share of the half-width
    // along n from the middle of the channel. Each side counts only as far as the channel's width so far allows, so
    // that a side channel draws the lane over a little at most.
    const middle = (point, n, width, lane) => {
      const [a, c] = [probe(point, n, bound), probe(point, [-n[0], -n[1]], bound)]
      const [near, far] = [Math.min(a, width / 2 * (1 - lane) + 3), Math.min(c, width / 2 * (1 + lane) + 3)]
      return { offset: (near - far) / 2 + lane * (near + far) / 2, across: a + c }
    }
    // Each way from the boat a walker steps along the channel, steering for the middle of its lane half a width ahead,
    // or nearer where the channel turns, by at most 20° a step: the boat closes on its lane gently and follows its
    // bends, and a side channel draws it over a little at most.
    const walker = sign => {
      let p = start
      let h = [ahead[0] * sign, ahead[1] * sign]
      let previous = bearingOf([0, 0], h)
      let width = startWidth
      let wide = 0
      const side = { points: [], done: false, step: () => {
        if (!wide) {
          let reach = Math.max(4, Math.min(25, width / 2))
          while (reach > 2 && !free(p[0] + h[0] * reach, p[1] + h[1] * reach)) reach /= 2
          const far = [p[0] + h[0] * reach, p[1] + h[1] * reach]
          const { offset, across } = middle(far, [h[1], -h[0]], width, sign * share)
          // The width follows the banks, widening by at most half again a step.
          width = 0.7 * width + 0.3 * Math.min(across, 1.5 * width + 4)
          const bearing = bearingOf([0, 0], h)
          const delta = ((bearingOf(p, [far[0] + h[1] * offset, far[1] - h[0] * offset]) - bearing) % 360 + 540) % 360 - 180
          const turned = (bearing + Math.max(-20, Math.min(20, delta))) * radians
          h = [Math.sin(turned), Math.cos(turned)]
        }
        const q = [p[0] + h[0] * routeStep, p[1] + h[1] * routeStep]
        const n = [h[1], -h[0]]
        if (wide) wide += routeStep
        else if (narrowest(q) >= bound) wide = routeStep
        // Beside a moored boat, or round a tight bend, the boat eases over as little as it must, a quarter metre at a time.
        for (let k = 0; k <= 4 * width; k++) {
          const t = (k % 2 ? 1 : -1) * Math.ceil(k / 2) / 4
          const point = shippedPoint([q[0] + n[0] * t, q[1] + n[1] * t])
          const heading = bearingOf(p, point)
          // The hull fits at the new point, along the step, and as it swings onto the step's heading at the last point.
          if (!fits(point, heading) || !swings(p, previous, heading) || !passes(p, point)) continue
          side.points.push(point)
          const moved = Math.hypot(point[0] - p[0], point[1] - p[1])
          p = point
          previous = heading
          // Into wider water the boat runs on straight until it has room to turn, at most a hull's length and a little more.
          if (wide && (wide > length + 6 || turns(point, heading))) side.done = true
          return moved
        }
        side.done = true
        return 0
      } }
      return side
    }
    const walkers = [walker(1), walker(-1)]
    for (let walked = 0; walked < channelReach && walkers.some(({ done }) => !done);) {
      for (const side of walkers) if (!side.done && walked < channelReach) walked += side.step()
    }
    [forward, backward] = walkers.map(({ points }) => points)
  }

  const b = backward.length
  const points = [...backward.reverse(), start, ...forward]
  const last = points.length - 1
  if (!last) return
  const inHeading = i => i > 0 ? bearingOf(points[i - 1], points[i]) : bearingOf(points[i], points[i + 1])
  const outHeading = i => i < last ? bearingOf(points[i], points[i + 1]) : bearingOf(points[i - 1], points[i])
  const vertexFits = i => swings(points[i], inHeading(i), outHeading(i))
  const turnsAt = (i, j) => turns(points[i], bearingOf(points[Math.min(i, j)], points[Math.max(i, j)]))
  // Smoothed with weights 1, 2, 1, a point at a time and only where the hull still fits there, along both segments and
  // at both neighbours, holding the ends, their turning room and the boat's own place.
  if (boat.water !== 'open') {
    const ends = [turnsAt(0, 1), turnsAt(last, last - 1)]
    for (let pass = 0; pass < 6; pass++) {
      for (let i = 1; i < last; i++) {
        if (i === b) continue
        const was = points[i]
        const point = shippedPoint([0, 1].map(k => (points[i - 1][k] + 2 * was[k] + points[i + 1][k]) / 4))
        if (Math.hypot(point[0] - was[0], point[1] - was[1]) < 0.01) continue
        points[i] = point
        if (vertexFits(i) && passes(points[i - 1], point) && passes(point, points[i + 1]) && vertexFits(i - 1) &&
          vertexFits(i + 1) && (i > 1 || !ends[0] || turnsAt(0, 1)) && (i + 1 < last || !ends[1] || turnsAt(last, last - 1))) continue
        points[i] = was
      }
    }
  }
  // The longest run about the boat along which the hull keeps to the water, clear of the boats and the claimed water.
  if (!vertexFits(b)) return
  let [lo, hi] = [b, b]
  while (lo > 0 && passes(points[lo - 1], points[lo]) && vertexFits(lo - 1)) lo--
  while (hi < last && passes(points[hi], points[hi + 1]) && vertexFits(hi + 1)) hi++
  // Trimmed back at each end to where the hull has room to turn.
  while (lo < b && !turnsAt(lo, lo + 1)) lo++
  while (hi > b && !turnsAt(hi, hi - 1)) hi--
  if (lo === hi || !turnsAt(lo, lo + 1) || !turnsAt(hi, hi - 1)) return
  let total = 0
  for (let i = lo; i < hi; i++) total += Math.hypot(points[i + 1][0] - points[i][0], points[i + 1][1] - points[i][1])
  if (total < shortestRoute) return

  // Simplified by Douglas–Peucker to 0.3 m, keeping the boat's own place, then re-read: wherever the hull would leave
  // the water or meet a boat, or lose its turning room, a walked point goes back. The walked line itself passed.
  const farthest = (i, j) => {
    let [far, most] = [(i + j) >> 1, 0]
    for (let k = i + 1; k < j; k++) {
      const d = segmentDistance(points[k], points[i], points[j])
      if (d > most) [far, most] = [k, d]
    }
    return { far, most }
  }
  // No segment runs longer than 25 m, so that each vertex's clearM speaks for the stretch about it.
  const keep = new Set([lo, b, hi])
  const peucker = (i, j) => {
    if (j - i < 2) return
    const { far, most } = farthest(i, j)
    const long = Math.hypot(points[j][0] - points[i][0], points[j][1] - points[i][1]) > 25
    if (most <= 0.3 && !long) return
    const split = most > 0.3 ? far : (i + j) >> 1
    keep.add(split)
    peucker(i, split)
    peucker(split, j)
  }
  peucker(lo, b)
  peucker(b, hi)
  for (let size = 0; size !== keep.size;) {
    size = keep.size
    const kept = [...keep].sort((i, j) => i - j)
    for (let k = 1; k < kept.length; k++) {
      const [i, j] = [kept[k - 1], kept[k]]
      if (j - i > 1 && !passes(points[i], points[j])) keep.add(farthest(i, j).far)
    }
    for (let k = 1; k + 1 < kept.length; k++) {
      const [i, v, j] = [kept[k - 1], kept[k], kept[k + 1]]
      if (swings(points[v], bearingOf(points[i], points[v]), bearingOf(points[v], points[j]))) continue
      if (v - i > 1) keep.add(v - 1)
      if (j - v > 1) keep.add(v + 1)
    }
    const [first, second, before, end] = [kept[0], kept[1], kept.at(-2), kept.at(-1)]
    if (second - first > 1 && !turns(points[first], bearingOf(points[first], points[second]))) keep.add(first + 1)
    if (end - before > 1 && !turns(points[end], bearingOf(points[before], points[end]))) keep.add(end - 1)
  }

  // Then posed as the runtime poses it, and trimmed where a pose fails.
  const kept = [...keep].sort((i, j) => i - j)
  const settled = settle(kept.map(i => points[i]), kept.indexOf(b), length, posed, ways)
  // Where they do not hold, the boat walks its channel once more, giving all it passes twice the room.
  if (!settled) return slack > walkSlack ? undefined : routeBoat(form, boat, context, fleet, claims, 2 * walkSlack)
  const { path, poses } = settled

  // How far the centre may move sideways at each vertex, clear of the land and the placed boats: the most the hull may
  // grow on both sides, in steps of 0.1 m, and still fit at the vertex at the heading of each segment meeting there,
  // and all along both segments, so that the lesser clearM of a segment's ends holds anywhere along it.
  const roomy = (point, bearing, width, extent = length) => {
    const rectangle = { x: point[0], y: point[1], bearing, length: extent, beam: width }
    return holds(point, rectangle, passable, rectangle)
  }
  const room = test => {
    let [low, high] = [0, widestClear * 10]
    while (low < high) {
      const mid = Math.ceil((low + high) / 2)
      if (test(beam + mid / 5)) low = mid
      else high = mid - 1
    }
    return low / 10
  }
  const spans = path.slice(1).map((to, k) => {
    const from = path[k]
    const mid = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2]
    // Along a segment the hull sweeps a box as long as the segment and the hull together.
    return room(width => roomy(mid, bearingOf(from, to), width, Math.hypot(to[0] - from[0], to[1] - from[1]) + length))
  })
  const route = path.map((point, k) => {
    const sides = [spans[k - 1], spans[k]].filter(span => span !== undefined)
    const headings = [k > 0 && bearingOf(path[k - 1], point), k < spans.length && bearingOf(point, path[k + 1])]
      .filter(heading => heading !== false)
    return [...point, Math.min(room(width => headings.every(heading => roomy(point, heading, width))), ...sides)]
  })
  // The route's water, and the boat's own place, are its own.
  for (const [x, y, bearing] of [[...start, boat.bearing], ...poses]) claims.claim(planAt([x, y], bearing, lowPlan))
  return route
}

/** The runtime's motion along a path at a metre a second from its first point: its poses do not depend on its speed. */
const motion = (path, length) => boatRoute(path, path.map(() => 0), {
  length, speed: 1, start: path[0], heading: Math.atan2(path[1][1] - path[0][1], path[1][0] - path[0][0]),
})

/** Distances from one to another no more than half a metre apart, both included. */
function spaced(from, to) {
  const n = Math.max(1, Math.ceil((to - from) / poseStep))
  return Array.from({ length: n + 1 }, (_, k) => from + (to - from) * k / n)
}

/**
 * Distances along a route from one to another, both included, no more than half a metre and 1° of heading apart. The
 * heading looks along a chord whose ends run along the route, so between the distances where an end passes a vertex
 * the chord's ends move along straight segments and its heading turns one way only. The route is cut at those
 * distances, and each piece halved until its ends lie close enough: within a piece no heading lies outside its ends'.
 * Where the chord folds back on itself, as on a route that doubles back, the heading jumps where no halving reaches,
 * and the route has no stations.
 * @param {import('../src/boat-motion.js').BoatRoute} route @param {number} from @param {number} to
 * @returns {number[] | undefined}
 */
export function stations(route, from, to) {
  const turn = (a, b) => Math.abs(((routeHeading(route, b) - routeHeading(route, a)) / radians % 360 + 540) % 360 - 180)
  const distances = [from]
  // Whether a piece could be halved into close enough stations.
  const halve = (a, b) => {
    if (b - a <= poseStep && turn(a, b) <= headingStep) return distances.push(b)
    const middle = (a + b) / 2
    if (middle <= a || middle >= b) return false
    return halve(a, middle) && halve(middle, b)
  }
  const cuts = route.along.flatMap(at => [at - route.window, at + route.window]).filter(at => at > from && at < to)
  const ends = [from, ...[...new Set(cuts)].sort((a, b) => a - b), to]
  for (let k = 1; k < ends.length; k++) if (!halve(ends[k - 1], ends[k])) return
  return distances
}

/**
 * The runtime's poses `distance` along a route, as [x, y, bearing], heading along the chord over the boat's length: out
 * along the route, and back along it as well for each of `ways` past the first.
 */
function posesAt(route, distance, ways) {
  const { x, y } = pointAt(route, distance)
  const bearing = 90 - routeHeading(route, distance) / radians
  return ways.map(way => [x, y, bearing + way])
}

/** The runtime's poses through the turn at the far end of a route (1) or its near end (0), across the channel first. */
function turning(route, end) {
  const { legTime, turnTime } = route
  const begin = end ? legTime : 2 * legTime + turnTime
  return turnOrder.map(k => {
    const { x, y, heading } = boatPose(route, begin + turnTime * k / turnSteps)
    return [x, y, 90 - heading / radians]
  })
}

/** A path cut `end` along it, its last point where it ships, given the distance along it to each point. */
function cutAt(path, along, end) {
  const i = along.findIndex(distance => distance > end - 0.01)
  if (along[i] <= end + 0.01) return path.slice(0, i + 1)
  const u = (end - along[i - 1]) / (along[i] - along[i - 1])
  return [...path.slice(0, i), shippedPoint([0, 1].map(k => path[i - 1][k] + (path[i][k] - path[i - 1][k]) * u))]
}

/**
 * A path as the runtime poses it: its every pose, along it at the heading of the chord over the boat's length and
 * through the turn about each end, read at its stations and turn steps, must hold. Where one fails the far end comes
 * back, half a metre at a time, until every pose up to it and its turn hold, and then the near end in the same way; the
 * boat's own place stays on the route.
 * @param {number[][]} path @param {number} b The index of the boat's own place on the path. @param {number} length
 * @param {(pose: number[]) => boolean} test Whether a pose, [x, y, bearing], holds.
 * @param {number[]} ways [0] where the boat's plan is the same either way along the route, or [0, 180].
 * @returns {{path: number[][], poses: number[][]} | undefined} The route and its poses, where it is long enough.
 */
function settle(path, b, length, test, ways) {
  const ahead = trimEnd(path, b, length, test, ways)
  const astern = ahead && trimEnd([...ahead].reverse(), ahead.length - 1 - b, length, test, ways)?.reverse()
  if (!astern) return
  const route = motion(astern, length)
  const along = stations(route, 0, route.total)
  if (route.total < shortestRoute || !along) return
  const poses = [...along.flatMap(distance => posesAt(route, distance, ways)), ...turning(route, 1), ...turning(route, 0)]
  if (poses.every(test)) return { path: astern, poses }
}

/** A path cut back beyond its point b to where every pose up to its far end, and the turn there, holds. */
function trimEnd(path, b, length, test, ways) {
  const route = motion(path, length)
  const holdsAt = (on, distance) => posesAt(on, distance, ways).every(test)
  const from = route.along[b]
  const along = stations(route, from, route.total)
  if (!along) return
  const failure = along.find(distance => !holdsAt(route, distance))
  if (failure === from) return
  if (failure === undefined && turning(route, 1).every(test)) return path
  for (const end of spaced(from, failure ?? route.total).reverse().slice(1)) {
    const cut = cutAt(path, route.along, end)
    if (cut.length < 2) return
    const shorter = motion(cut, length)
    // Within half a boat of the new end the heading looks along a shorter chord.
    if (turning(shorter, 1).every(test) &&
      stations(shorter, Math.max(from, end - shorter.window), end)?.every(distance => holdsAt(shorter, distance))) {
      return cut
    }
  }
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
export function areaPolygons(ids = cityAreas) {
  const areas = JSON.parse(readFileSync(join(root, 'research/data/production-areas.geojson'), 'utf8'))
  return areas.features.filter(({ properties }) => ids.includes(properties.areaId)).flatMap(({ properties, geometry }) =>
    (geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates)
      .map(polygon => ({ area: properties.areaId, name: properties.name, rings: polygon.map(ring => ring.map(toLocal)) })))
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
  // Each tile reads its own modern water. A 1 m cell that no edge of a ground polygon, of the tile's water or of the
  // tile itself comes near is wholly water or wholly land, so the first point read in it answers for the whole cell:
  // 0 not yet read, 1 water, 2 land, 3 near an edge and read point by point.
  const tiles = new Map()
  const tileAt = (/** @type {number} */ tx, /** @type {number} */ ty) => {
    const key = tx + '/' + ty
    if (tiles.has(key)) return tiles.get(key)
    const features = waterFeatures(id, tx, ty)
    const [west, north] = toLocal(fromTile(0, 0, tx, ty))
    const [east, south] = toLocal(fromTile(extent, extent, tx, ty))
    const width = Math.ceil(east - west) + 1
    const height = Math.ceil(north - south) + 1
    const states = new Uint8Array(width * height)
    // Every cell an edge passes through lies within a cell of a point read every quarter metre along it.
    const near = ([ax, ay], [bx, by]) => {
      if (Math.max(ax, bx) < west - 2 || Math.min(ax, bx) > east + 2) return
      if (Math.max(ay, by) < south - 2 || Math.min(ay, by) > north + 2) return
      const steps = Math.ceil(Math.hypot(bx - ax, by - ay) / 0.25)
      for (let s = 0; s <= steps; s++) {
        const i = Math.floor(ax + (bx - ax) * s / steps - west)
        const j = Math.floor(north - ay - (by - ay) * s / steps)
        for (let u = Math.max(0, i - 1); u <= Math.min(width - 1, i + 1); u++) {
          for (let v = Math.max(0, j - 1); v <= Math.min(height - 1, j + 1); v++) states[v * width + u] = 3
        }
      }
    }
    const edge = [[[west, north], [east, north], [east, south], [west, south]]]
    for (const rings of [...ground.map(({ rings }) => rings), ...features, edge]) {
      for (const ring of rings) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) near(ring[j], ring[i])
    }
    const tile = { banded: features.map(bandedRings), west, north, east, south, width, height, states }
    tiles.set(key, tile)
    return tile
  }
  // A point well inside the tile last read is in that tile.
  let recent
  return (/** @type {number} */ x, /** @type {number} */ y) => {
    let tile = recent
    if (!tile || x < tile.west + 2 || x > tile.east - 2 || y > tile.north - 2 || y < tile.south + 2) {
      const [u, v] = tileOf(toLngLat([x, y]))
      tile = recent = tileAt(Math.floor(u), Math.floor(v))
    }
    const [i, j] = [Math.floor(x - tile.west), Math.floor(tile.north - y)]
    const index = i >= 0 && j >= 0 && i < tile.width && j < tile.height ? j * tile.width + i : -1
    const state = index < 0 ? 3 : tile.states[index]
    if (state === 1 || state === 2) return state === 1
    const wet = groundAt(x, y) ?? tile.banded.some(feature => insideBanded(x, y, feature))
    if (state === 0) tile.states[index] = wet ? 1 : 2
    return wet
  }
  /** Whether the last ground polygon painted at a point is water, or undefined where none is. */
  function groundAt(/** @type {number} */ x, /** @type {number} */ y) {
    for (const { rings, water, box } of cells.get(cell(x, y)) ?? []) {
      if (x >= box[0] && x <= box[2] && y >= box[1] && y <= box[3] && inside([x, y], rings)) return water
    }
  }
}

// The modern water polygons run to thousands of vertices, so each feature's edges are filed by 4 m bands of northing:
// a point's test then reads only the edges of its own band, with the same crossing rule as `inside`.
const band = 4

/** A feature's edges by band, with its box. @param {number[][][]} rings */
function bandedRings(rings) {
  const bands = new Map()
  const points = rings.flat()
  const xs = points.map(([x]) => x)
  const ys = points.map(([, y]) => y)
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const edge = [...ring[i], ...ring[j]]
      for (let k = Math.floor(Math.min(edge[1], edge[3]) / band); k <= Math.floor(Math.max(edge[1], edge[3]) / band); k++) {
        if (!bands.has(k)) bands.set(k, [])
        bands.get(k).push(edge)
      }
    }
  }
  return { bands, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }
}

/** Whether a point lies inside a banded feature, by the even–odd rule over all its rings. */
function insideBanded(x, y, { bands, box }) {
  if (x < box[0] || x > box[2] || y < box[1] || y > box[3]) return false
  let crossed = false
  for (const [ax, ay, bx, by] of bands.get(Math.floor(y / band)) ?? []) {
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) crossed = !crossed
  }
  return crossed
}

/** The city's areas, the 1 m rasters over them, and the area lookups. */
function cityFrame(areas = areaPolygons()) {
  const ids = [...new Set(areas.map(({ area }) => area))]
  const points = areas.flatMap(({ rings }) => rings[0])
  const margin = 400
  const bounds = [Math.min(...points.map(([x]) => x)) - margin, Math.min(...points.map(([, y]) => y)) - margin,
    Math.max(...points.map(([x]) => x)) + margin, Math.max(...points.map(([, y]) => y)) + margin]
  const areaGrid = new Grid(bounds)
  areas.forEach(({ rings }, i) => areaGrid.fill(rings, ids.indexOf(areas[i].area) + 1))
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
  return { bounds, water: new Grid(bounds), blocked: new Grid(bounds), areaAt: (x, y) => ids[areaGrid.at(x, y) - 1], nearestArea }
}

const polygonsOf = geometry => geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.type === 'MultiPolygon' ? geometry.coordinates : []

/** The surfaces of a block-group edition in paint order, each water or not, shallow where it is mudflat, and with the
 * depth of its water at the working level: the lagoon at that level, each cell's water down to its modelled ground,
 * the canals of the city, then the ground and water of its dated sites, the depth of these two unmodelled and taken as
 * enough for any boat. @param {string} id */
function earlySurfaces(id) {
  const canals = JSON.parse(gunzipSync(readFileSync(join(root, `research/data/period-city/canals-${id}.geojson.gz`))).toString('utf8'))
  const working = earlySeaLevels[id].working
  const surface = (geometry, water, shallow = false, depth = water ? Infinity : 0) =>
    polygonsOf(geometry).map(polygon => ({ rings: polygon.map(ring => ring.map(toLocal)), water, shallow, depth }))
  return [
    ...earlyLandscape(id, 'working').features.flatMap(({ properties, geometry }) => {
      const water = ['channel', 'mudflat'].includes(properties.classification)
      return surface(geometry, water, properties.classification === 'mudflat', water ? working - properties.surfaceM : 0)
    }),
    ...canals.features.flatMap(({ geometry }) => surface(geometry, true)),
    ...earlySiteFeatures(id).features.filter(({ properties }) => ['water', 'land', 'marsh', 'block'].includes(properties.kind))
      .flatMap(({ properties, geometry }) => surface(geometry, properties.kind === 'water')),
  ]
}

/** The exact water test of any boat edition, polygon by polygon. @param {string} id */
export function waterTest(id) {
  if (!earlyEditions.includes(id)) return exactWater(id)
  const surfaceAt = earlySurfaceAt(id)
  return (/** @type {number} */ x, /** @type {number} */ y) => surfaceAt(x, y)?.water ?? false
}

/**
 * The depth of an edition's water at its working level, read exactly (depthIndex). A city edition models none.
 * @param {string} id
 */
export const waterSoundings = id => depthIndex(earlyEditions.includes(id) ? earlySurfaces(id) : [])

/**
 * Surfaces in paint order, each water or not with the depth of its water, filed by the 25 m cells their boxes meet:
 * whether a rectangle {x, y, bearing, length, beam} meets water shallower than a draught over any area, the last
 * surface painted at each point deciding it, so that deeper water painted over a flat is deep. The rectangle is cut,
 * across its length, at every corner of a surface and every point where two edges cross inside it; between two cuts no
 * edges cross, so each piece of each strip lies wholly on one surface, and one point at its middle tells which.
 * @param {{rings: number[][][], water: boolean, depth: number}[]} surfaces
 */
export function depthIndex(surfaces) {
  const filed = surfaces.map((surface, order) => {
    const points = surface.rings.flat()
    const xs = points.map(([x]) => x)
    const ys = points.map(([, y]) => y)
    const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
    return { ...surface, order, banded: bandedRings(surface.rings), box }
  })
  const cells = new Map()
  const key = (/** @type {number} */ i, /** @type {number} */ j) => (i + 32768) * 65536 + j + 32768
  for (const surface of filed) {
    const [x0, y0, x1, y1] = surface.box
    for (let i = Math.floor(x0 / 25); i <= Math.floor(x1 / 25); i++) {
      for (let j = Math.floor(y0 / 25); j <= Math.floor(y1 / 25); j++) {
        if (!cells.has(key(i, j))) cells.set(key(i, j), [])
        cells.get(key(i, j)).push(surface)
      }
    }
  }
  return {
    shallower: ({ x, y, bearing, length, beam }, draught) => {
      const [ux, uy] = [Math.sin(bearing * radians), Math.cos(bearing * radians)]
      const [half, side] = [length / 2, beam / 2]
      const reach = Math.hypot(half, side)
      const near = new Set()
      for (let i = Math.floor((x - reach) / 25); i <= Math.floor((x + reach) / 25); i++) {
        for (let j = Math.floor((y - reach) / 25); j <= Math.floor((y + reach) / 25); j++) {
          for (const surface of cells.get(key(i, j)) ?? []) {
            const { box } = surface
            if (box[0] <= x + reach && box[2] >= x - reach && box[1] <= y + reach && box[3] >= y - reach) near.add(surface)
          }
        }
      }
      if (![...near].some(surface => surface.water && surface.depth < draught)) return false
      const painted = [...near].sort((a, b) => b.order - a.order)
      // The surfaces' edges near the rectangle, in its frame: s along it, t across it.
      const frame = ([px, py]) => [(px - x) * ux + (py - y) * uy, (px - x) * uy - (py - y) * ux]
      const edges = []
      for (const { rings } of near) {
        for (const ring of rings) {
          for (let k = 1; k < ring.length; k++) {
            const [a, b] = [frame(ring[k - 1]), frame(ring[k])]
            if (Math.max(a[0], b[0]) < -half || Math.min(a[0], b[0]) > half) continue
            if (Math.max(a[1], b[1]) < -side || Math.min(a[1], b[1]) > side) continue
            edges.push([a, b])
          }
        }
      }
      const cuts = new Set([-half, half])
      const cut = s => { if (s > -half && s < half) cuts.add(s) }
      for (const [a, b] of edges) {
        for (const [s, t] of [a, b]) if (Math.abs(t) <= side) cut(s)
        for (const t of [-side, side]) if ((a[1] - t) * (b[1] - t) < 0) cut(a[0] + (b[0] - a[0]) * (t - a[1]) / (b[1] - a[1]))
      }
      for (let i = 0; i < edges.length; i++) {
        for (let j = i + 1; j < edges.length; j++) {
          const [[a, b], [c, d]] = [edges[i], edges[j]]
          const denominator = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0])
          if (!denominator) continue
          const u = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / denominator
          const v = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / denominator
          if (u >= 0 && u <= 1 && v >= 0 && v <= 1 && Math.abs(a[1] + (b[1] - a[1]) * u) <= side) cut(a[0] + (b[0] - a[0]) * u)
        }
      }
      const strips = [...cuts].sort((a, b) => a - b)
      for (let k = 1; k < strips.length; k++) {
        if (strips[k] - strips[k - 1] < 1e-9) continue
        const s = (strips[k - 1] + strips[k]) / 2
        const across = [-side, side]
        for (const [a, b] of edges) {
          if ((a[0] - s) * (b[0] - s) >= 0) continue
          const t = a[1] + (b[1] - a[1]) * (s - a[0]) / (b[0] - a[0])
          if (Math.abs(t) < side) across.push(t)
        }
        across.sort((a, b) => a - b)
        for (let n = 1; n < across.length; n++) {
          if (across[n] - across[n - 1] < 1e-9) continue
          const t = (across[n - 1] + across[n]) / 2
          const [px, py] = [x + ux * s + uy * t, y + uy * s - ux * t]
          const surface = painted.find(({ banded, box }) =>
            px >= box[0] && px <= box[2] && py >= box[1] && py <= box[3] && insideBanded(px, py, banded))
          if (surface?.water && surface.depth < draught) return true
        }
      }
      return false
    },
  }
}

/** The surface last painted at a point of a block-group edition, polygon by polygon. @param {string} id */
function earlySurfaceAt(id) {
  const surfaces = earlySurfaces(id).map(surface => {
    const xs = surface.rings[0].map(([x]) => x)
    const ys = surface.rings[0].map(([, y]) => y)
    const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
    return { ...surface, banded: bandedRings(surface.rings), box }
  })
  // Each 200 m cell lists the surfaces whose box meets it, last painted first.
  const cells = new Map()
  for (let k = surfaces.length - 1; k >= 0; k--) {
    const [x0, y0, x1, y1] = surfaces[k].box
    for (let i = Math.floor(x0 / 200); i <= Math.floor(x1 / 200); i++) {
      for (let j = Math.floor(y0 / 200); j <= Math.floor(y1 / 200); j++) {
        const key = i + ',' + j
        if (!cells.has(key)) cells.set(key, [])
        cells.get(key).push(surfaces[k])
      }
    }
  }
  return (/** @type {number} */ x, /** @type {number} */ y) =>
    (cells.get(Math.floor(x / 200) + ',' + Math.floor(y / 200)) ?? [])
      .find(({ banded, box }) => x >= box[0] && x <= box[2] && y >= box[1] && y <= box[3] && insideBanded(x, y, banded))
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

/** The water, banks and areas of a block-group edition, with the depth of its water, on the raster for the routes' search
 * and polygon by polygon for each pose they keep. Its dated buildings are kept clear (drawnBuildings). @param {string} id */
export function earlyEditionContext(id, areas, shared) {
  const { bounds, water, blocked, areaAt, nearestArea } = cityFrame(areas)
  const surfaces = shared?.surfaces ?? earlySurfaces(id)
  // The depth of each 1 m cell's water in centimetres, up to 2.55 m; a point counts the shallowest water of the cells
  // about its own, so that the exact edge of a shallow cell lies within the raster's reach. Land is the water test's.
  const depth = new Grid(bounds)
  for (const { rings, water: wet, shallow, depth: metres } of surfaces) {
    water.fill(rings, wet ? shallow ? 2 : 1 : 0)
    depth.fill(rings, wet ? Math.max(1, Math.min(255, Math.round(metres * 100))) : 0)
  }
  return {
    water: (x, y) => water.at(x, y) > 0,
    deep: (x, y) => water.at(x, y) === 1,
    depth: (x, y) => {
      let least = 255
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) least = Math.min(least, depth.at(x + i, y + j) || 255)
      return least / 100
    },
    soundings: shared?.soundings ?? waterSoundings(id),
    blocked: (x, y) => blocked.at(x, y) === 1,
    buildings: shared?.buildings ?? buildingIndex(drawnBuildings(id)),
    yard: closedYard(id, bounds),
    areaAt, nearestArea,
    surfaces, shores: surfaces.flatMap(({ rings }) => rings),
    exact: shared?.exact ?? waterTest(id),
  }
}

/**
 * The buildings an edition draws, as polygons of local metres with their boxes. A city edition's come from the tiles
 * the map draws them from (public/city/tiles, layer buildings, at zoom 16): the walls that stand in the edition, its slot
 * between their first and last, and rise from lower than a quay above the water, among them the buildings over the
 * water; and the landing stages' shelters, drawn as canopies 3–5 m up, under which float their pontoons (landingShelter).
 * The pieces raised above a quay that span a rio, such as rooms or bridges between its banks, are passed under. A
 * block-group edition's are its dated sites' buildings, among them the crossing on boats at Rialto. No boat may meet
 * one. A moored boat or berth never moves, so it keeps clear of every piece at any height (anyHeight), canopies and
 * spans included, which would hide it from above.
 * @param {string} id @param {{anyHeight?: boolean}} [options]
 * @returns {{rings: number[][][], box: number[]}[]}
 */
export function drawnBuildings(id, { anyHeight = false } = {}) {
  const buildings = []
  const add = rings => {
    const points = rings.flat()
    const xs = points.map(([x]) => x)
    const ys = points.map(([, y]) => y)
    buildings.push({ rings, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] })
  }
  if (earlyEditions.includes(id)) {
    for (const { properties, geometry } of earlySiteFeatures(id).features) {
      if (properties.kind === 'building') for (const polygon of polygonsOf(geometry)) add(polygon.map(ring => ring.map(toLocal)))
    }
    return buildings
  }
  const slot = editionSlot(id)
  const folder = join(root, 'public/city/tiles/16')
  // The raised pieces of each building, gathered from every tile that clips one.
  const raised = new Map()
  for (const column of readdirSync(folder)) {
    for (const name of readdirSync(join(folder, column))) {
      const layer = readTile(join(folder, column, name))?.layers.buildings
      for (let i = 0; i < (layer?.length ?? 0); i++) {
        const feature = layer.feature(i)
        const { tier, first, last, base = 0, building_id: building } = feature.properties
        if (tier !== 'wall' || first > slot || last < slot) continue
        const [tx, ty] = [Number(column), parseInt(name)]
        const rings = feature.loadGeometry().map(ring => ring.map(({ x, y }) => toLocal(fromTile(x, y, tx, ty, 16))))
        if (base < quayHeight) add(rings)
        else raised.set(building, [...raised.get(building) ?? [], rings])
      }
    }
  }
  const water = anyHeight ? undefined : waterTest(id)
  for (const pieces of raised.values()) if (anyHeight || landingShelter(pieces, water)) pieces.forEach(add)
  return buildings
}

/**
 * Whether a building piece raised above a quay is a landing stage's shelter, under which floats its pontoon: at least
 * half its footprint lies on water, and its outline touches no more than one bank, where a room or bridge spanning a rio
 * touches land on both sides. The piece is given as the polygons each tile clips it to; its outline is read every
 * quarter metre, leaving out the edges that lie well inside another of its polygons, where a tile cut it.
 * @param {number[][][][]} pieces @param {(x: number, y: number) => boolean} water
 */
export function landingShelter(pieces, water) {
  const within = point => pieces.some(rings => inside(point, rings))
  const points = pieces.flat(2)
  const [x0, y0, x1, y1] = [Math.min(...points.map(([x]) => x)), Math.min(...points.map(([, y]) => y)),
    Math.max(...points.map(([x]) => x)), Math.max(...points.map(([, y]) => y))]
  let [area, wet] = [0, 0]
  for (let x = x0 + 0.25; x < x1; x += 0.5) {
    for (let y = y0 + 0.25; y < y1; y += 0.5) {
      if (!within([x, y])) continue
      area++
      if (water(x, y)) wet++
    }
  }
  if (!area || wet < area / 2) return false
  // The points of its outline on land, gathered into banks: points less than 2 m apart lie on the same bank.
  const land = []
  const wellInside = (point, rings) => inside(point, rings) &&
    rings.every(ring => ring.every((corner, k) => !k || segmentDistance(point, ring[k - 1], corner) > 0.05))
  pieces.forEach((rings, i) => {
    for (const ring of rings) {
      for (let k = 1; k < ring.length; k++) {
        const [a, b] = [ring[k - 1], ring[k]]
        const span = Math.hypot(b[0] - a[0], b[1] - a[1])
        for (let s = 0; s < span; s += 0.25) {
          const point = [a[0] + (b[0] - a[0]) * s / span, a[1] + (b[1] - a[1]) * s / span]
          if (!water(...point) && !pieces.some((other, j) => j !== i && wellInside(point, other))) land.push(point)
        }
      }
    }
  })
  const bank = land.map((_, k) => k)
  const bankOf = k => bank[k] === k ? k : (bank[k] = bankOf(bank[k]))
  for (let a = 0; a < land.length; a++) {
    for (let b = a + 1; b < land.length; b++) {
      if (Math.hypot(land[a][0] - land[b][0], land[a][1] - land[b][1]) < 2) bank[bankOf(a)] = bankOf(b)
    }
  }
  return new Set(land.map((_, k) => bankOf(k))).size <= 1
}

/**
 * Buildings filed by the 25 m cells their boxes meet, each read exactly: whether a point lies in one, and whether a
 * rectangle {x, y, bearing, length, beam} meets one, its sides crossing an edge or either holding a point of the other.
 * @param {{rings: number[][][], box: number[]}[]} buildings
 */
export function buildingIndex(buildings) {
  const cells = new Map()
  const key = (/** @type {number} */ i, /** @type {number} */ j) => (i + 32768) * 65536 + j + 32768
  for (const building of buildings) {
    const [x0, y0, x1, y1] = building.box
    for (let i = Math.floor(x0 / 25); i <= Math.floor(x1 / 25); i++) {
      for (let j = Math.floor(y0 / 25); j <= Math.floor(y1 / 25); j++) {
        if (!cells.has(key(i, j))) cells.set(key(i, j), [])
        cells.get(key(i, j)).push(building)
      }
    }
  }
  return {
    at: (/** @type {number} */ x, /** @type {number} */ y) => (cells.get(key(Math.floor(x / 25), Math.floor(y / 25))) ?? [])
      .some(({ rings, box }) => x >= box[0] && x <= box[2] && y >= box[1] && y <= box[3] && inside([x, y], rings)),
    meets: ({ x, y, bearing, length, beam }) => {
      const [ux, uy] = [Math.sin(bearing * radians), Math.cos(bearing * radians)]
      const corners = [[1, 1], [1, -1], [-1, -1], [-1, 1]]
        .map(([s, t]) => [x + (ux * s * length + uy * t * beam) / 2, y + (uy * s * length - ux * t * beam) / 2])
      const xs = corners.map(([cx]) => cx)
      const ys = corners.map(([, cy]) => cy)
      const [x0, y0, x1, y1] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
      const within = ([px, py]) => Math.abs((px - x) * ux + (py - y) * uy) <= length / 2 &&
        Math.abs((px - x) * uy - (py - y) * ux) <= beam / 2
      const seen = new Set()
      for (let i = Math.floor(x0 / 25); i <= Math.floor(x1 / 25); i++) {
        for (let j = Math.floor(y0 / 25); j <= Math.floor(y1 / 25); j++) {
          for (const building of cells.get(key(i, j)) ?? []) {
            if (seen.has(building)) continue
            seen.add(building)
            const { rings, box } = building
            if (box[0] > x1 || box[2] < x0 || box[1] > y1 || box[3] < y0) continue
            if (corners.some(corner => inside(corner, rings))) return true
            for (const ring of rings) {
              for (let k = 0; k < ring.length; k++) {
                if (within(ring[k])) return true
                const next = ring[(k + 1) % ring.length]
                if (corners.some((corner, c) => crosses(corner, corners[(c + 1) % 4], ring[k], next))) return true
              }
            }
          }
        }
      }
      return false
    },
  }
}

/** No buildings, for water that has none. */
const noBuildings = buildingIndex([])
/** No depth read, for water deep enough throughout. */
const noSoundings = { shallower: () => false }

/** Whether two segments meet, touching included. */
function crosses(a, b, c, d) {
  const side = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]))
  const [d1, d2, d3, d4] = [side(a, b, c), side(a, b, d), side(c, d, a), side(c, d, b)]
  if (d1 * d2 > 0 || d3 * d4 > 0) return false
  // Collinear segments meet only where their extents overlap.
  return d1 || d2 || d3 || d4 || Math.max(a[0], b[0]) >= Math.min(c[0], d[0]) && Math.max(c[0], d[0]) >= Math.min(a[0], b[0]) &&
    Math.max(a[1], b[1]) >= Math.min(c[1], d[1]) && Math.max(c[1], d[1]) >= Math.min(a[1], b[1])
}

/** The water, banks, bridges, piers and areas of a city edition. @param {string} id */
export function editionContext(id, areas, shared) {
  if (earlyEditions.includes(id)) return earlyEditionContext(id, areas, shared)
  const { bounds, water, blocked, areaAt, nearestArea } = cityFrame(areas)
  const bridges = new Grid(bounds)

  const [u0, v0] = tileOf(toLngLat([bounds[0], bounds[3]]))
  const [u1, v1] = tileOf(toLngLat([bounds[2], bounds[1]]))
  const shores = []
  for (let tx = Math.floor(u0); tx <= Math.floor(u1); tx++) {
    for (let ty = Math.floor(v0); ty <= Math.floor(v1); ty++) {
      for (const rings of waterFeatures(id, tx, ty)) water.fill(rings, 1)
      // Bridges from the pinned modern map, and the piers in the editions that draw them: no boat lies under a bridge
      // or against a pier. The bridges are kept apart too, as a boat without masts or funnels passes under them.
      const transport = readTile(join(root, 'public/modern', `${zoom}/${tx}/${ty}.pbf`))?.layers.transportation
      for (let i = 0; i < (transport?.length ?? 0); i++) {
        const feature = transport.feature(i)
        const bridge = feature.properties.brunnel === 'bridge'
        if (!bridge && !(feature.properties.class === 'pier' && pierEditions.includes(id))) continue
        for (const ring of feature.loadGeometry()) {
          const line = ring.map(({ x, y }) => toLocal(fromTile(x, y, tx, ty)))
          for (const grid of bridge ? [blocked, bridges] : [blocked]) {
            for (let k = 1; k < line.length; k++) mark(grid, line[k - 1], line[k], 4)
            if (feature.type === 3) grid.fill([line], 1)
          }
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
    buildings: shared?.buildings ?? buildingIndex(drawnBuildings(id)),
    stillBuildings: shared?.stillBuildings ?? buildingIndex(drawnBuildings(id, { anyHeight: true })),
    bridges: (x, y) => bridges.at(x, y) === 1,
    yard: closedYard(id, bounds),
    areaAt, nearestArea,
    shores,
    exact: shared?.exact ?? exactWater(id),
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

/** The routes in the shipped form, [lng, lat, clearM] at each vertex, which the runtime moves the boats along. */
export function shippedRoutes(routes) {
  return Object.fromEntries(Object.entries(routes).map(([id, route]) => [id, route.map(([x, y, clear]) => {
    const [lng, lat] = toLngLat([x, y])
    return [+lng.toFixed(7), +lat.toFixed(7), clear]
  })]))
}

// ---- Island traffic, estimated separately from the measured city samples ----

// Where the island registers attest settlement or a landing. The polygons select a neighbourhood only:
// every bank and every hull is read on the edition's own ground. See research/notes/city/boats-method.md.
function islandBanks(id) {
  const early = earlyEditions.includes(id)
  const modern = pierEditions.includes(id)
  const minor = JSON.parse(readFileSync(join(root, 'research/data/islands/minor-islands-events.json'), 'utf8'))
    .editions[id === 'c1600' ? '1500' : id].islands
  const areas = areaPolygons(islandBoatAreas)
  // The cemetery islands are part of the old city bake but lack a production polygon.
  if (!early) areas.push({ area: 'murano', name: 'San Michele', rings: [[
    [12.3425, 45.4448], [12.350, 45.4448], [12.350, 45.4508], [12.3425, 45.4508], [12.3425, 45.4448],
  ].map(toLocal)] })
  return areas.filter(({ area, name }) => {
    if (area === 'minor-islands') {
      // The northern register covers these two convents before the minor-island inventory.
      if (name === 'San Giacomo in Paludo' && boatEditions.indexOf(id) <= boatEditions.indexOf('c1729')) return true
      if (name === 'Santa Cristina' && id === 'c1346') return true
      const key = name.toLowerCase().replaceAll('’', '-').replaceAll(' ', '-')
      const served = ['San Servolo', 'San Lazzaro degli Armeni', 'San Clemente', 'Sacca Sessola', 'Lazzaretto Vecchio',
        'San Giacomo in Paludo', 'Santa Cristina']
      if (!modern) served.push('La Grazia', 'Santo Spirito', 'Poveglia', 'San Secondo', 'San Giorgio in Alga', 'Sant’Angelo della Polvere')
      return minor[key]?.status === 'present' && served.includes(name)
    }
    if (area === 'burano-torcello') return ['Burano', 'Mazzorbo', 'Torcello'].includes(name) ||
      name === 'San Francesco del Deserto' && id !== 'c1200' || name === 'Mazzorbetto' && modern ||
      name === 'Madonna del Monte' && id === 'c1346'
    if (area === 'sant-erasmo') return ['Sant’Erasmo', 'Lazzaretto Nuovo'].includes(name) ||
      name === 'La Certosa' && id !== 'c1200' || name === 'Sant’Andrea' && !early ||
      name === 'Le Vignole' && boatEditions.indexOf(id) >= boatEditions.indexOf('1846')
    return true
  })
}

// Keep to the lagoon side of the long coastal islands and the settled part of Torcello.
function settledBank(id, name, x, y) {
  const near = (lng, lat, metres) => {
    const [a, b] = toLocal([lng, lat])
    return Math.hypot(x - a, y - b) < metres
  }
  if (name === 'Torcello') return near(12.418, 45.497, 450)
  if (name === 'Sant’Erasmo') return near(12.38737, 45.45401, 380) ||
    boatEditions.indexOf(id) >= boatEditions.indexOf('1846') && (near(12.39316, 45.44507, 280) || near(12.409, 45.458, 450))
  if (name === 'Lido') return near(12.38153, 45.42792, 430) || near(12.33841, 45.37197, 380) ||
    boatEditions.indexOf(id) >= boatEditions.indexOf('c1729') && near(12.36893, 45.41722, 400) ||
    boatEditions.indexOf(id) >= boatEditions.indexOf('1846') && near(12.317, 45.345, 360)
  return true
}

// The city's sampled mixes, restricted to lagoon working and passenger craft and renormalised. The
// lower density on exposed water also applies at the small convent and farm islands.
function islandRecord(record, name) {
  const urban = ['Murano', 'Burano', 'Mazzorbo'].includes(name)
  // Detached ponds and drainage ditches on the farming islands are not landing places.
  const kinds = urban ? ['rio', 'canal', 'open'] : ['canal', 'open']
  const allowed = ['barca', 'cargo-boat', 'burchio', 'sandolo', 'topo', 'peata', 'bragozzo', 'motor-launch', 'water-taxi']
  const placement = rule => Object.fromEntries(kinds.map(kind => {
    const shares = Object.entries(record[rule][kind].mix).filter(([type]) => allowed.includes(type))
    const sum = shares.reduce((n, [, share]) => n + share, 0)
    const mix = Object.fromEntries(shares.map(([type, share]) => [type, share / sum]))
    const rate = rule === 'underWay' ? (urban ? 0.12 : 0.06)
      : record.moored[kind].per100m[1] * (urban && kind !== 'open' ? 0.6 : 0.2)
    return [kind, { mix, per100m: [0, rate, rate] }]
  }))
  const berths = record.berths?.filter(berth => berth.island === name)
  return { edition: record.edition, types: record.types, berths, moored: placement('moored'), underWay: placement('underWay') }
}

// Keep the entire water of earlier passes clear, turns included. A box around each prior route,
// widened by the full length of its boat, deliberately leaves space between neighbouring islands.
function occupiedWater({ types }, { boats, routes }) {
  return buildingIndex(boats.map(([id, type, lng, lat]) => {
    const points = (routes[id] ?? [[lng, lat]]).map(toLocal)
    const xs = points.map(([x]) => x), ys = points.map(([, y]) => y)
    const pad = types[type].form.lengthM
    const [a, b, c, d] = [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad]
    return { box: [a, b, c, d], rings: [[[a, b], [c, b], [c, d], [a, d]]] }
  }))
}

/** Append the islands after the city so its reviewed boats, routes and observed counts stay unchanged. */
function addIslandBoats(record, shared, output) {
  const id = record.edition
  const counts = output.stats.islands = {}
  for (const island of islandBanks(id)) {
    const context = editionContext(id, [island], shared)
    const { areaAt, yard } = context
    const occupied = occupiedWater(record, output)
    context.areaAt = (x, y) => areaAt(x, y) && settledBank(id, island.name, x, y) ? island.area : undefined
    // Santa Cristina’s fish-farm basins lie inside the island outline.
    context.yard = (x, y) => yard(x, y) || occupied.at(x, y) || island.name === 'Santa Cristina' && Boolean(areaAt(x, y))
    const { boats, routes } = placeBoats(islandRecord(record, island.name), context)
    // On the coarse medieval terrain a documented island can be entirely working water.
    // Show only passing traffic off its western edge, never a mooring where no bank is drawn.
    if (!boats.length && earlyEditions.includes(id)) {
      const [west, north] = island.rings[0].reduce((a, b) => a[0] < b[0] ? a : b)
      const [x, y] = shippedPoint([west - 90, north])
      const form = record.types.barca.form
      const key = `${id}-w-${Math.floor(unitHash([x, y].join()) * 36 ** 6).toString(36)}`
      const boat = { id: key, type: 'barca', x, y, bearing: Math.round(unitHash(key) * 180), area: island.area,
        rule: 'under-way', water: 'open', nudgedM: 0, length: form.lengthM, beam: form.beamM }
      const route = routeBoat(form, boat, { ...context, zone: (a, b) => !areaAt(a, b) }, new Fleet(), new Claims())
      if (!route) continue
      routes[key] = route
      boats.push(boat)
    }
    if (!boats.length) continue
    const row = counts[island.area] ??= { moored: 0, underWay: 0, berths: 0 }
    row.moored += boats.filter(boat => boat.rule === 'moored').length
    row.berths += boats.filter(boat => boat.rule === 'berth').length
    row.underWay += Object.keys(routes).length
    output.boats.push(...shippedBoats(boats))
    Object.assign(output.routes, shippedRoutes(routes))
  }
}

export const boatRecordPath = id => join(root, 'research/data/boats', id + '.json')
export const boatOutputPath = id => join(root, 'public/city/boats', id + '.json')

if (argv[1] && import.meta.url === pathToFileURL(argv[1]).href && argv[2] === '--sample') {
  // node scripts/boats.mjs --sample <edition> <run>: reproduce the city review before the independent island draw.
  const [edition, run] = argv.slice(3)
  const { boats } = JSON.parse(readFileSync(boatOutputPath(edition), 'utf8'))
  const city = boats.filter(row => row[5] !== 'berth' && !islandBoatAreas.includes(row[7]))
  log(reviewSample(edition, run, city.map(([id]) => id)).join('\n'))
} else if (argv[1] && import.meta.url === pathToFileURL(argv[1]).href) {
  const available = readdirSync(join(root, 'research/data/boats')).map(name => name.replace(/\.json$/, ''))
  const islandsOnly = argv[2] === '--islands'
  const requested = argv.slice(islandsOnly ? 3 : 2)
  const ids = requested.length ? requested : boatEditions.filter(id => available.includes(id))
  mkdirSync(join(root, 'public/city/boats'), { recursive: true })
  for (const id of ids) {
    if (!boatEditions.includes(id)) throw new Error(id + ' has no boat placement: its boats, if any, come with its settlement')
    const record = JSON.parse(readFileSync(boatRecordPath(id), 'utf8'))
    const context = editionContext(id)
    let output
    if (islandsOnly) {
      output = JSON.parse(readFileSync(boatOutputPath(id), 'utf8'))
      for (const [key, , , , , , , area] of output.boats) if (islandBoatAreas.includes(area)) delete output.routes[key]
      output.boats = output.boats.filter(row => !islandBoatAreas.includes(row[7]))
    } else {
      const city = { ...record, berths: record.berths?.filter(berth => !berth.island) }
      const { boats, stats, routes } = placeBoats(city, context)
      output = { edition: id, stats, boats: shippedBoats(boats), routes: shippedRoutes(routes) }
    }
    addIslandBoats(record, context, output)
    writeFileSync(boatOutputPath(id), JSON.stringify(output) + '\n')
    log(id, output.boats.length, 'boats', JSON.stringify(output.stats))
  }
}
