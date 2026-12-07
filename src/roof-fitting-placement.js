import maplibregl from 'maplibre-gl'
import rules from '../research/data/roof-fitting-rules.json' with { type: 'json' }
import { domesticFacadeFor } from './domestic-facades.js'
import { appearanceFor } from './period-materials.js'
import { isRialtoNonHouse } from './rialto-ordinary-finishes.js'
import { noFacade, ordinarySources } from './stock-sources.js'

const { MercatorCoordinate } = maplibregl
const tileCount = 2 ** 16

/** @typedef {keyof typeof rules.forms} FittingForm */
/** @typedef {import('./roof-fittings.js').RoofFittingPlacement} RoofFittingPlacement */

/** @param {string} key */
function unitHash(key) {
  let hash = 0x811c9dc5
  for (let i = 0; i < key.length; i++) hash = Math.imul(hash ^ key.charCodeAt(i), 0x01000193)
  hash ^= hash >>> 16
  hash = Math.imul(hash, 0x7feb352d)
  hash ^= hash >>> 15
  return (hash >>> 0) / 2 ** 32
}

/**
 * Select at most one fitting per ordinary building, with a stable draw across editions.
 * @param {string} eraId
 * @param {string} facade
 * @param {string} buildingId
 * @returns {FittingForm | undefined}
 */
export function fittingForm(eraId, facade, buildingId) {
  const edition = rules.editions[eraId]
  const density = rules.density[facade]
  if (!edition || !density) return
  const draw = unitHash(buildingId)
  const kind = draw < density.altana ? 'altana' : draw < density.altana + density.chimney ? 'chimney' : undefined
  if (!kind) return
  const forms = /** @type {FittingForm[]} */ (edition[kind])
    .filter(id => rules.forms[id].firstYear <= edition.year)
  return forms[Math.floor(unitHash(buildingId + '/form') * forms.length)]
}

/**
 * Test the anchor and supports against the same polygon, including courtyard holes.
 * @param {number[][][]} polygon
 * @param {number} lng
 * @param {number} lat
 */
function inside(polygon, lng, lat) {
  let crossing = false
  for (const ring of polygon) {
    for (let i = 1; i < ring.length; i++) {
      const [ax, ay] = ring[i - 1]
      const [bx, by] = ring[i]
      if ((ay > lat) !== (by > lat) && lng < ax + (bx - ax) * (lat - ay) / (by - ay)) crossing = !crossing
    }
  }
  return crossing
}

/** @typedef {ReturnType<import('maplibre-gl').Map['querySourceFeatures']>[number] & {tile?: {x:number, y:number, z:number}}} Wall */
/** @typedef {(x:number, y:number) => number | undefined} RoofHeight */

/**
 * Project the canonical wall anchor onto the mounted roof. The deck sits on the
 * highest support, with posts extended down through the lowest one.
 * @param {Wall} wall
 * @param {string} eraId
 * @param {import('maplibre-gl').MercatorCoordinate} origin
 * @param {number} scale
 * @param {RoofHeight} roofHeight
 * @param {ReadonlySet<string>} reserved
 * @param {string} defaultFacade
 * @returns {RoofFittingPlacement | undefined}
 */
export function ordinaryRoofFitting(wall, eraId, origin, scale, roofHeight, reserved,
  defaultFacade = appearanceFor(eraId).facade.value) {
  const { building_id: id, building_lon: lng, building_lat: lat, height: wallHeight, landmark_anchor: landmark,
    roofless, height_source: source, facade_type: facadeType } = wall.properties
  const { minimumWallHeight, maximumWallHeight, maxRoofRise } = rules.placement
  if (!id || reserved.has(id) || landmark || roofless ||
      !ordinarySources.includes(source) || facadeType === noFacade ||
      !(wallHeight >= minimumWallHeight && wallHeight <= maximumWallHeight) ||
      !Number.isFinite(lng) || !Number.isFinite(lat) ||
      isRialtoNonHouse(id)) return
  const anchor = MercatorCoordinate.fromLngLat([lng, lat])
  const tile = wall.tile
  if (tile?.z !== 16 || Math.floor(anchor.x * tileCount) !== tile.x || Math.floor(anchor.y * tileCount) !== tile.y) return
  const domestic = domesticFacadeFor(eraId, wall.properties)
  const facade = domestic?.facade?.value ?? (domestic?.variant === 'block' || domestic?.variant === 'giudecca'
    ? 'residential-block' : defaultFacade)
  const form = fittingForm(eraId, facade, id)
  if (!form) return

  const { geometry } = wall
  if (geometry.type !== 'Polygon' && geometry.type !== 'MultiPolygon') return
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
  const polygon = polygons.find(rings => inside(rings, lng, lat))
  if (!polygon) return

  const { dimensions: [width, depth, height], kind, minimumSpan } = rules.forms[form]
  const x = (anchor.x - origin.x) / scale
  const y = (origin.y - anchor.y) / scale
  const roofZ = roofHeight(x, y)
  if (roofZ === undefined || roofZ < wallHeight - 0.25 || roofZ > wallHeight + maxRoofRise) return

  // Use the longest wall edge to align the platform and square chimney caps.
  const ring = polygon[0]
  let longest = 0
  let bearing = 0
  for (let i = 1; i < ring.length; i++) {
    const east = (ring[i][0] - ring[i - 1][0]) * 78000
    const north = (ring[i][1] - ring[i - 1][1]) * 111000
    const length = east * east + north * north
    if (length > longest) {
      longest = length
      bearing = ((Math.atan2(east, north) * 180 / Math.PI) + 360) % 180
    }
  }
  if (longest < minimumSpan ** 2) return

  const angle = bearing * Math.PI / 180
  const alongX = Math.sin(angle)
  const alongY = Math.cos(angle)
  let top = roofZ
  let bottom = roofZ
  for (const along of [-width / 2, width / 2]) {
    for (const across of [-depth / 2, depth / 2]) {
      const east = along * alongX - across * alongY
      const north = along * alongY + across * alongX
      if (!inside(polygon, lng + east / 78000, lat + north / 111000)) return
      const z = roofHeight(x + east, y + north)
      if (z === undefined || z < wallHeight - 0.25 || z > wallHeight + maxRoofRise) return
      top = Math.max(top, z)
      bottom = Math.min(bottom, z)
    }
  }
  // The normalized supports continue below the origin. Reject slopes beyond their reach.
  if (top - bottom > (kind === 'altana' ? 0.35 : 0.23) * height) return
  return {
    featureId: id, kind: kind === 'altana' ? 'altana' : 'chimney', form, coordinate: [lng, lat],
    roofZ: top, width, depth, height, bearing, editions: [eraId],
  }
}

/**
 * Index rendered roof triangles in 12 m cells, once per mounted roof mesh.
 * @param {import('three').Mesh} mesh
 * @returns {RoofHeight}
 */
export function roofHeightSampler(mesh) {
  const points = mesh.geometry.getAttribute('position')
  const { position: { x: dx, y: dy }, scale: { x: scale } } = mesh.parent
  const cell = 12
  // Each chunk spans 540 m. Pack the signed cell indices as a single numeric key.
  const key = (col, row) => col * 65536 + row
  /** @type {Map<number, number[]>} */
  const grid = new Map()
  for (let i = 0; i < points.count; i += 3) {
    const ax = points.getX(i), bx = points.getX(i + 1), cx = points.getX(i + 2)
    const ay = points.getY(i), by = points.getY(i + 1), cy = points.getY(i + 2)
    const left = Math.floor(Math.min(ax, bx, cx) / cell)
    const right = Math.floor(Math.max(ax, bx, cx) / cell)
    const bottom = Math.floor(Math.min(ay, by, cy) / cell)
    const top = Math.floor(Math.max(ay, by, cy) / cell)
    for (let col = left; col <= right; col++) {
      for (let row = bottom; row <= top; row++) {
        const id = key(col, row)
        let triangles = grid.get(id)
        if (!triangles) grid.set(id, triangles = [])
        triangles.push(i)
      }
    }
  }
  return (worldX, worldY) => {
    const x = (worldX - dx) / scale
    const y = (worldY - dy) / scale
    let z
    for (const i of grid.get(key(Math.floor(x / cell), Math.floor(y / cell))) ?? []) {
      const ax = points.getX(i), ay = points.getY(i)
      const ux = points.getX(i + 1) - ax, uy = points.getY(i + 1) - ay
      const vx = points.getX(i + 2) - ax, vy = points.getY(i + 2) - ay
      const area = ux * vy - uy * vx
      if (!area) continue
      const u = ((x - ax) * vy - (y - ay) * vx) / area
      const v = (ux * (y - ay) - uy * (x - ax)) / area
      if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue
      const height = ((1 - u - v) * points.getZ(i) + u * points.getZ(i + 1) + v * points.getZ(i + 2)) * scale
      z = Math.max(z ?? -Infinity, height)
    }
    return z
  }
}
