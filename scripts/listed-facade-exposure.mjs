// Check every listed domestic façade edge against the shipped city tiles, edition by edition.
// An edge is exposed when the renderer's own edge test draws it from some tile copy.
// Report: node scripts/listed-facade-exposure.mjs [--rev <git revision>]
// Record:  node scripts/listed-facade-exposure.mjs --write  (research/data/domestic-facade-retirements.json)
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { log } from 'node:console'
import { argv } from 'node:process'
import { URL } from 'node:url'
import { VectorTile } from '@mapbox/vector-tile'
import maplibregl from 'maplibre-gl'
import Pbf from 'pbf'
import periodEdges from '../research/data/domestic-period-edges.json' with { type: 'json' }
import { cannaregioHouse } from '../src/cannaregio-c1863-facade.js'
import { domesticFacadeEditions } from '../src/domestic-facades.js'
import { parcel2091WallId } from '../src/wall-ids.js'
import { earlyDomesticGroups } from '../src/early-domestic-facades.js'
import { hasBespokeFrontage } from '../src/facade-types.js'
import { exposedEdges, footprintsByTile } from '../src/ordinary-facades.js'
import { sanLucaFrontage } from '../src/san-luca-frontage.js'

const zoom = 16
const extent = 4096
const buffer = 64
const worldExtent = extent * 2 ** zoom
const metresPerUnit = 1 / (maplibregl.MercatorCoordinate.fromLngLat([12.335, 45.435]).meterInMercatorCoordinateUnits() * worldExtent)
// The renderer's clearances: 0.55 m for every edge, 1.35 m except on a documented narrow lane.
const near = 0.55
const lane = 1.35
const tilesDir = new URL('../public/city/tiles/16/', import.meta.url)
export const retirementsPath = new URL('../research/data/domestic-facade-retirements.json', import.meta.url)

/** @typedef {[number, number]} Point */
/** @typedef {import('../src/ordinary-facades.js').Footprint} Footprint */
/** @typedef {'parcel' | 'window-pair' | 'frontage' | 'lane-frontage' | 'canal-house'} Kind */
/** @typedef {{kind: Kind, wall: string, edition: string, edge: number[], parcel?: string, narrowLane?: boolean}} ListedEdge */
/** @typedef {'exposed' | 'interior' | 'partial' | 'narrow' | 'not-drawn' | 'not-on-wall' | 'no-wall'} Status */
/** @typedef {ListedEdge & {status: Status, coveredBy: string[]}} EdgeResult */

/** @param {number[]} lngLat */
function gridPoint([lng, lat]) {
  const y = (180 - 180 / Math.PI * Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360))) / 360
  return [Math.round((lng + 180) / 360 * worldExtent), Math.round(y * worldExtent)]
}

/** Every specific edge the domestic façade records name, with its edition. */
export function listedEdges() {
  /** @type {ListedEdge[]} */
  const edges = []
  for (const [wall, rows] of Object.entries(periodEdges)) {
    for (const [mask, parcel, ...edge] of /** @type {[number, string, ...number[]][]} */ (rows)) {
      for (const [slot, edition] of domesticFacadeEditions.entries()) {
        // Parcel 2091's single edge fronts a documented narrow lane (see domesticParcelFacade).
        if (mask & (1 << slot)) edges.push({ kind: 'parcel', wall, edition, edge, parcel,
          narrowLane: wall === parcel2091WallId && rows.length === 1 })
      }
    }
  }
  for (const { edition, windowPair, frontage } of earlyDomesticGroups) {
    if (windowPair) edges.push({ kind: 'window-pair', wall: windowPair.buildingId, edition, edge: windowPair.edge,
      ...('parcel' in windowPair && { parcel: windowPair.parcel }) })
    if (frontage) edges.push({ kind: 'frontage', wall: frontage.buildingId, edition, edge: frontage.edge.flat() })
  }
  for (const edition of Object.keys(sanLucaFrontage.editions))
    edges.push({ kind: 'lane-frontage', wall: sanLucaFrontage.wallId, edition, edge: sanLucaFrontage.edge })
  edges.push({ kind: 'canal-house', wall: cannaregioHouse.id, edition: 'c1863',
    edge: [...gridPoint(cannaregioHouse.start), ...gridPoint(cannaregioHouse.end)] })
  return edges
}

/** @param {Point[][]} rings */
function bounds(rings) {
  const xs = rings.flat().map(([x]) => x)
  const ys = rings.flat().map(([, y]) => y)
  return { minX: Math.min(...xs), minY: Math.min(...ys), maxX: Math.max(...xs), maxY: Math.max(...ys) }
}

/** Ray crossings over all rings subtract holes and join the parts of a multipolygon.
 * @param {{rings: number[][][], minX: number, minY: number, maxX: number, maxY: number}} footprint
 * @param {number} x @param {number} y */
function contains({ rings, minX, minY, maxX, maxY }, x, y) {
  if (x < minX || x > maxX || y < minY || y > maxY) return false
  let inside = false
  for (const ring of rings) {
    for (let i = 1; i < ring.length; i++) {
      const [ax, ay] = ring[i - 1]
      const [bx, by] = ring[i]
      if ((ay > y) !== (by > y) && x < ax + (bx - ax) * (y - ay) / (by - ay)) inside = !inside
    }
  }
  return inside
}

/** @param {string} [rev] @returns {(key: string) => Buffer | undefined} */
function tileReader(rev) {
  if (!rev) {
    const present = new Set(readdirSync(tilesDir).flatMap(x => readdirSync(new URL(`${x}/`, tilesDir))
      .map(file => `${x}/${file.replace('.pbf', '')}`)))
    return key => present.has(key) ? readFileSync(new URL(`${key}.pbf`, tilesDir)) : undefined
  }
  const prefix = 'public/city/tiles/16/'
  const listing = execFileSync('git', ['ls-tree', '-r', '--name-only', rev, prefix], { encoding: 'utf8' })
  const present = new Set(listing.split('\n').filter(Boolean).map(path => path.slice(prefix.length, -'.pbf'.length)))
  return key => present.has(key) ? execFileSync('git', ['show', `${rev}:${prefix}${key}.pbf`], { maxBuffer: 1 << 28 }) : undefined
}

/** The renderer's wall footprints of one tile for each edition slot, in global z16 grid units.
 * @param {Buffer} data @param {number} x @param {number} y */
function tileWalls(data, x, y) {
  const layer = new VectorTile(new Pbf(data)).layers.buildings
  const features = Array.from({ length: layer?.length ?? 0 }, (_, i) => ({
    ...layer.feature(i).toGeoJSON(x, y, zoom), tile: { x, y, z: zoom } }))
  return new Map(domesticFacadeEditions.map((_, slot) => [slot,
    footprintsByTile(/** @type {any} */ (features), slot).get(`${x}/${y}`) ?? []]))
}

/** @param {Footprint} footprint */
const idOf = ({ feature }) => String(feature.properties.building_id)

/** @param {{rings: number[][][]}} footprint @param {number[]} edge */
function hasEdge({ rings }, [ax, ay, bx, by]) {
  return rings.some(ring => ring.some(([x, y], i) => i > 0 && (
    (ring[i - 1][0] === ax && ring[i - 1][1] === ay && x === bx && y === by) ||
    (ring[i - 1][0] === bx && ring[i - 1][1] === by && x === ax && y === ay))))
}

/** Classify every listed edge against the shipped z16 tiles, or those of a git revision.
 * @param {ListedEdge[]} [edges] @param {string} [rev] @returns {EdgeResult[]} */
export function listedEdgeExposure(edges = listedEdges(), rev = undefined) {
  const read = tileReader(rev)
  /** @type {Map<string, Map<number, Footprint[]>>} */
  const cache = new Map()
  /** @param {string} key */
  const tile = key => {
    if (!cache.has(key)) {
      const [x, y] = key.split('/').map(Number)
      const buffer = read(key)
      cache.set(key, buffer ? tileWalls(buffer, x, y) : new Map())
    }
    return /** @type {Map<number, Footprint[]>} */ (cache.get(key))
  }
  return edges.map(listed => {
    const [ax, ay, bx, by] = listed.edge
    const slot = domesticFacadeEditions.indexOf(listed.edition)
    /** @type {(status: Status, coveredBy?: string[]) => EdgeResult} */
    const result = (status, coveredBy = []) => ({ ...listed, status, coveredBy })
    // Every tile whose buffer holds the edge carries a copy of it.
    const keys = []
    for (let x = Math.floor((Math.min(ax, bx) - buffer) / extent); x <= Math.floor((Math.max(ax, bx) + buffer) / extent); x++)
      for (let y = Math.floor((Math.min(ay, by) - buffer) / extent); y <= Math.floor((Math.max(ay, by) + buffer) / extent); y++)
        keys.push(`${x}/${y}`)
    const copies = keys.map(key => tile(key).get(slot) ?? [])
    const own = (/** @type {Footprint} */ footprint) => idOf(footprint) === listed.wall && hasEdge(footprint, listed.edge)
    // The renderer draws the edge if any copy yields it.
    const narrowLane = listed.narrowLane ? /** @type {import('../src/domestic-facades.js').ParcelEdge} */ ([0, '', ...listed.edge]) : undefined
    const drawn = copies.some(walls => walls.filter(own).some(footprint =>
      [...exposedEdges(footprint, walls, metresPerUnit, narrowLane)].some(({ start, end }) =>
        [start, end].flat().join() === [ax, ay, bx, by].join() || [end, start].flat().join() === [ax, ay, bx, by].join())))
    if (drawn) return result('exposed')
    // Diagnose on the copy that holds the edge farthest inside its buffer, so a clipped copy
    // does not hide the neighbours beyond it.
    const margin = (/** @type {string} */ key) => {
      const [x, y] = key.split('/').map(Number)
      return Math.min(...[ax, bx].flatMap(px => [px - x * extent, (x + 1) * extent - px]),
        ...[ay, by].flatMap(py => [py - y * extent, (y + 1) * extent - py]))
    }
    const usable = keys.map((key, i) => ({ margin: margin(key), walls: copies[i] }))
      .filter(({ walls }) => walls.some(own)).sort((a, b) => b.margin - a.margin)
    const walls = usable[0]?.walls
    if (!walls) return result(copies.some(walls => walls.some(footprint => idOf(footprint) === listed.wall)) ? 'not-on-wall' : 'no-wall')
    const wall = /** @type {Footprint} */ (walls.find(own))
    const dx = bx - ax
    const dy = by - ay
    const length = Math.hypot(dx, dy)
    // The outward side is the one the wall itself does not cover.
    const probe = 2 / length
    const outward = contains(wall, (ax + bx) / 2 - dy * probe, (ay + by) / 2 + dx * probe) ? -1 : 1
    const samples = Math.max(3, Math.ceil(length * metresPerUnit / 1.6))
    /** @param {number} metres */
    const covers = metres => Array.from({ length: samples }, (_, sample) => {
      const t = (sample + 0.5) / samples
      const offset = outward * metres / metresPerUnit / length
      return walls.filter(footprint => contains(footprint, ax + t * dx - dy * offset, ay + t * dy + dx * offset))
        .map(idOf)
    })
    const inner = covers(near)
    const blocked = inner.filter(ids => ids.length).length
    const ids = (/** @type {string[][]} */ rows) => [...new Set(rows.flat())].sort()
    if (blocked === samples) return result('interior', ids(inner))
    if (blocked) return result('partial', ids(inner))
    const outer = listed.narrowLane ? [] : covers(lane)
    // Otherwise every copy clips the edge, leaves its apron outside the buffer or finds it under 3.2 m.
    return outer.some(ids => ids.length) ? result('narrow', ids(outer)) : result('not-drawn')
  })
}

/**
 * Retire each parcel edge that no longer faces open ground in an edition. Bespoke frontages, and the
 * early pair, frontage and lane edges whose groups describe them in their notes, stay as conflicts.
 * @param {EdgeResult[]} results
 */
export function retirementRecord(results) {
  /** @type {Map<string, {wall: string, parcel?: string, edge: number[], reason: Status, coveredBy: string[], editions: string[]}>} */
  const retired = new Map()
  /** @type {Map<string, {kind: Kind, wall: string, edge: number[], reason: Status, coveredBy: string[], editions: string[]}>} */
  const conflicts = new Map()
  for (const { kind, wall, edition, edge, parcel, status, coveredBy } of results) {
    if (status === 'exposed') continue
    const conflict = kind !== 'parcel' || hasBespokeFrontage(edition, wall)
    const key = JSON.stringify([kind, wall, edge, status, coveredBy])
    const rows = conflict ? conflicts : retired
    if (!rows.has(key)) rows.set(key, conflict ? { kind, wall, edge, reason: status, coveredBy, editions: [] }
      : { wall, parcel, edge, reason: status, coveredBy, editions: [] })
    rows.get(key)?.editions.push(edition)
  }
  return {
    note: 'Written by scripts/listed-facade-exposure.mjs --write from the shipped z16 city tiles. Each row withdraws a listed domestic façade edge in the named editions. The edge record stays in domestic-period-edges.json with its sources. Reasons: interior, another wall lies within 0.55 m along the whole outer side; partial, along part of it; narrow, within 1.35 m; not-drawn, the renderer clips the edge in every tile copy or finds it under 3.2 m; not-on-wall, the edition wall no longer has this edge; no-wall, the wall is absent. coveredBy names the tile walls found there, usually 1808 parcels. Conflicts are bespoke or described edges that a retirement row cannot withdraw.',
    retired: [...retired.values()],
    conflicts: [...conflicts.values()],
  }
}

const areas = JSON.parse(readFileSync(new URL('../research/data/production-areas.geojson', import.meta.url), 'utf8'))

/** @param {number[]} edge */
function areaOf([ax, ay, bx, by]) {
  const x = (ax + bx) / 2 / worldExtent
  const y = (ay + by) / 2 / worldExtent
  const lng = x * 360 - 180
  const lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180 / Math.PI
  for (const { properties: { areaId }, geometry } of /** @type {{properties: {areaId: string}, geometry: {type: string, coordinates: any}}[]} */ (areas.features)) {
    const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
    if (polygons.some(rings => contains({ rings: /** @type {Point[][]} */ (rings), ...bounds(/** @type {Point[][]} */ (rings)) }, lng, lat)))
      return areaId
  }
  return 'outside'
}

if (import.meta.url === `file://${argv[1]}`) {
  const rev = argv.includes('--rev') ? argv[argv.indexOf('--rev') + 1] : undefined
  const results = listedEdgeExposure(listedEdges(), rev)
  if (argv.includes('--write')) {
    const { note, retired, conflicts } = retirementRecord(results)
    /** @param {object[]} rows */
    const list = rows => rows.length ? `[\n    ${rows.map(row => JSON.stringify(row)).join(',\n    ')}\n  ]` : '[]'
    writeFileSync(retirementsPath, `{\n  "note": ${JSON.stringify(note)},\n  "retired": ${list(retired)},\n  "conflicts": ${list(conflicts)}\n}\n`)
  } else {
    /** @type {Record<string, Record<string, number>>} */
    const table = {}
    for (const { edition, edge, status } of results) {
      const row = `${edition} ${areaOf(edge)}`
      table[row] ??= { listed: 0, exposed: 0 }
      table[row].listed++
      table[row][status] = (table[row][status] ?? 0) + 1
    }
    log(Object.fromEntries(Object.entries(table).sort(([a], [b]) =>
      domesticFacadeEditions.indexOf(a.split(' ')[0]) - domesticFacadeEditions.indexOf(b.split(' ')[0]) || a.localeCompare(b))))
  }
}
