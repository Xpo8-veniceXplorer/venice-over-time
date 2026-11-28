import maplibregl from 'maplibre-gl'
import { palmieriHouse, palmieriNotes, palmieriTowers } from './early-palmieri-evidence.js'
import { LandmarkGeometry } from './landmark-geometry.js'

export { palmieriHouse, palmieriNotes, palmieriTowers }

const romanFoot = 0.2968
// Dorigo treats the apparent total of 145 Roman feet as a nominal 144.
const frontage = [25, 96, 24]
const toMercator = coordinate => maplibregl.MercatorCoordinate.fromLngLat(coordinate)

/** @param {LandmarkGeometry} geometry */
function arcadeRelief(geometry, left, width, count, base, springFeet, riseFeet, thickness) {
  const spacing = width / count
  const spring = base + springFeet * romanFoot
  const rise = riseFeet * romanFoot - thickness
  const floor = base + 0.18
  const half = spacing / 2 - thickness
  for (let i = 0; i < count; i++) {
    const x = left + (i + 0.5) * spacing
    const opening = Array.from({ length: 13 }, (_, step) => {
      const angle = Math.PI * step / 12
      return [x + half * Math.cos(angle), spring + rise * Math.sin(angle)]
    })
    geometry.profile([[x - half, floor], [x + half, floor], ...opening], -0.03, 0.08, 'ink')
    geometry.arch(x, -0.10, spring, half * 2, rise, thickness, 0.30, 'trim', 12)
  }
  for (let i = 0; i <= count; i++) {
    geometry.round(left + i * spacing, -0.08, floor, thickness, thickness * 0.9, spring - floor)
  }
  geometry.box(left + width / 2, -0.08, base + 0.08, width, 0.26, 0.10, 'trim')
}

/** @param {GeoJSON.Feature[]} features */
export function earlyPalmieriLandmarks(features) {
  const house = features.find(({ properties }) => properties.id === palmieriHouse)
  const towers = features.find(({ properties }) => properties.id === palmieriTowers)
  if (house?.geometry.type !== 'Polygon' || towers?.geometry.type !== 'MultiPolygon') return []

  // The existing north edge locates the façade. Local +x follows it westward,
  // as seen from the canal, and +y runs inland. The rear and towers keep their schematic plans.
  const [rear, , east, west] = house.geometry.coordinates[0].map(toMercator)
  const anchor = new maplibregl.MercatorCoordinate((east.x + west.x) / 2, (east.y + west.y) / 2, 0)
  const angle = Math.atan2(west.y - east.y, west.x - east.x)
  const bearing = angle * 180 / Math.PI
  const scale = anchor.meterInMercatorCoordinateUnits()
  const coordinate = anchor.toLngLat().toArray()
  const local = point => {
    const x = (point.x - anchor.x) / scale
    const y = (point.y - anchor.y) / scale
    return [x * Math.cos(angle) + y * Math.sin(angle), x * Math.sin(angle) - y * Math.cos(angle)]
  }
  const [, depth] = local(rear)
  const towerPlans = towers.geometry.coordinates.map(([ring]) => {
    const [a, b, c] = ring.map(toMercator).map(local)
    return {
      x: (a[0] + c[0]) / 2, y: (a[1] + c[1]) / 2,
      width: Math.abs(c[0] - b[0]), depth: Math.abs(b[1] - a[1]),
    }
  })
  const width = frontage.reduce((sum, feet) => sum + feet, 0) * romanFoot
  const central = frontage[1] * romanFoot
  const left = frontage[0] * romanFoot - width / 2

  return [{
    id: palmieriHouse,
    coordinate,
    bearing,
    pickable: true,
    checkExtrusions: true,
    build() {
      const geometry = new LandmarkGeometry()
      const { height } = house.properties
      geometry.box(0, depth / 2, 0, width, depth, height, 'brick', 'roof')
      // The repeated bays illustrate the two tiers. They do not fix medieval bay widths.
      arcadeRelief(geometry, left, central, 10, 0, 15, 6, 0.20)
      arcadeRelief(geometry, left, central, 18, 21 * romanFoot, 12, 3, 0.12)
      return geometry.finish(palmieriHouse)
    },
  }, {
    id: palmieriTowers,
    coordinate,
    bearing,
    pickable: true,
    checkExtrusions: true,
    build(overview) {
      const geometry = new LandmarkGeometry(overview)
      const { height } = towers.properties
      for (const { x, y, width, depth } of towerPlans) {
        geometry.box(x, y, 0, width, depth, height, 'brick', 'roof')
      }
      return geometry.finish(palmieriTowers)
    },
  }]
}
