import maplibregl from 'maplibre-gl'
import { LandmarkGeometry } from './landmark-geometry.js'
import { arsenaleGate } from './scene-location.js'

// The plan is drawn in metres from the water gate. Local +x crosses the old basin
// toward the east and +y runs north along it, on the axis of the present Darsena Vecchia.
export const arsenaleBearing = 20

const wallIds = ['medieval-arsenale-walls', 'medieval-arsenale-gorne-wall']
const towerIds = ['medieval-arsenale-corner-towers', 'medieval-arsenale-water-gate']
const timberSlips = 'medieval-arsenale-old-sheds'
const masonrySlips = 'medieval-arsenale-new-yards'
export const arsenaleMeshIds = [...wallIds, ...towerIds, timberSlips, masonrySlips]

const merlon = { height: 1.2, width: 1.1, spacing: 2.2 }
// Twelve slips a side in the old yard and eighteen on the Isolotto.
const bayWidths = { [timberSlips]: 12.2, [masonrySlips]: 166 / 18 }

const anchor = maplibregl.MercatorCoordinate.fromLngLat(arsenaleGate)
const metres = anchor.meterInMercatorCoordinateUnits()
const angle = arsenaleBearing * Math.PI / 180

/** @param {number[]} lngLat @returns {[number, number]} */
export function arsenaleLocal([lng, lat]) {
  const point = maplibregl.MercatorCoordinate.fromLngLat([lng, lat])
  const east = (point.x - anchor.x) / metres
  const south = (point.y - anchor.y) / metres
  return [east * Math.cos(angle) + south * Math.sin(angle), east * Math.sin(angle) - south * Math.cos(angle)]
}

/** @param {GeoJSON.Geometry} geometry */
function polygonsOf(geometry) {
  return geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.type === 'MultiPolygon' ? geometry.coordinates : []
}

/** The local bounds of each authored rectangle. @param {GeoJSON.Geometry} geometry */
export function arsenalePlans(geometry) {
  return polygonsOf(geometry).map(([ring]) => {
    const points = ring.map(arsenaleLocal)
    const xs = points.map(([x]) => x)
    const ys = points.map(([, y]) => y)
    return { west: Math.min(...xs), south: Math.min(...ys), east: Math.max(...xs), north: Math.max(...ys) }
  })
}

/** @param {LandmarkGeometry} g */
function wall(g, { west, south, east, north }, height) {
  const walk = height - merlon.height
  const lengthwise = east - west > north - south
  const length = lengthwise ? east - west : north - south
  const thickness = lengthwise ? north - south : east - west
  g.box((west + east) / 2, (south + north) / 2, 0, east - west, north - south, walk, 'brick')
  const count = Math.floor(length / merlon.spacing)
  const first = (length - (count - 1) * merlon.spacing) / 2
  for (let i = 0; i < count; i++) {
    const along = first + i * merlon.spacing
    if (lengthwise) g.box(west + along, (south + north) / 2, walk, merlon.width, thickness, merlon.height, 'brick')
    else g.box((west + east) / 2, south + along, walk, thickness, merlon.width, merlon.height, 'brick')
  }
}

/** @param {LandmarkGeometry} g */
function tower(g, { west, south, east, north }, height) {
  const walk = height - merlon.height
  const [x, y, size] = [(west + east) / 2, (south + north) / 2, east - west]
  g.box(x, y, 0, size, north - south, walk, 'brick')
  for (const offset of [-1, 0, 1]) {
    for (const side of [-1, 1]) {
      g.box(x + offset * size / 3, y + side * (size / 2 - 0.3), walk, merlon.width, 0.6, merlon.height, 'brick')
      g.box(x + side * (size / 2 - 0.3), y + offset * size / 3, walk, 0.6, merlon.width, merlon.height, 'brick')
    }
  }
}

// Plank roofs on posts run from the wall down to the basin. The ridges cross the row.
// Overview geometry drops slender parts, so distant rows keep thicker posts at each end.
/** @param {LandmarkGeometry} g */
function timberSlipRow(g, { west, south, east, north }, eaves, rise) {
  const count = Math.round((north - south) / bayWidths[timberSlips])
  const bay = (north - south) / count
  const depth = east - west
  const posts = g.overview ? 2 : Math.round(depth / 5) + 1
  const post = g.overview ? 0.7 : 0.3
  for (let i = 0; i <= count; i++) {
    for (let j = 0; j < posts; j++) g.box(west + j * depth / (posts - 1), south + i * bay, 0, post, post, eaves, 'wood')
  }
  for (let i = 0; i < count; i++) {
    const y = south + (i + 0.5) * bay
    // The quarter turn lays the profile's x axis along -y and its depth along +x.
    g.profile([[-y - bay / 2, eaves], [-y + bay / 2, eaves], [-y, eaves + rise]], (west + east) / 2, depth,
      'wood', 'wood', -Math.PI / 2)
  }
}

// Brick party walls and a back wall carry tiled gables. The fronts open onto the basin.
/** @param {LandmarkGeometry} g */
function masonrySlipRow(g, { west, south, east, north }, eaves, rise) {
  const count = Math.round((east - west) / bayWidths[masonrySlips])
  const bay = (east - west) / count
  const depth = north - south
  for (let i = 0; i <= count; i++) g.box(west + i * bay, (south + north) / 2, 0, 0.6, depth, eaves, 'brick')
  g.box((west + east) / 2, north - 0.3, 0, east - west, 0.6, eaves, 'brick')
  for (let i = 0; i < count; i++) g.gable(west + (i + 0.5) * bay, (south + north) / 2, eaves, bay, depth, rise, 'brick', 'roof')
}

/** @param {GeoJSON.Feature[]} features */
export function earlyArsenaleLandmarks(features) {
  return features.flatMap(({ geometry, properties }) => {
    const { id, height, roofRise } = properties
    if (!arsenaleMeshIds.includes(id)) return []
    const plans = arsenalePlans(geometry)
    const points = polygonsOf(geometry).flat(2)
    const lngs = points.map(([lng]) => lng)
    const lats = points.map(([, lat]) => lat)
    return [{
      id,
      coordinate: arsenaleGate,
      // Long walls and the Isolotto row reach far from the gate. Keep them while any part is in view.
      bounds: /** @type {[number, number, number, number]} */ ([Math.min(...lngs), Math.min(...lats), Math.max(...lngs), Math.max(...lats)]),
      bearing: arsenaleBearing,
      pickable: true,
      /** @param {boolean} overview */
      build(overview) {
        const g = new LandmarkGeometry(overview)
        for (const plan of plans) {
          if (wallIds.includes(id)) wall(g, plan, height)
          else if (towerIds.includes(id)) tower(g, plan, height)
          else if (id === timberSlips) timberSlipRow(g, plan, height, roofRise)
          else masonrySlipRow(g, plan, height, roofRise)
        }
        return g.finish(id)
      },
    }]
  })
}
