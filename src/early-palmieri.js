import maplibregl from 'maplibre-gl'
import { LandmarkGeometry } from './landmark-geometry.js'

export const palmieriHouse = 'medieval-ca-palmieri-pesaro'
export const palmieriTowers = 'medieval-ca-palmieri-towers'

export const palmieriNotes = {
  [palmieriHouse]: {
    en: 'Dorigo’s reconstruction, dated to c. 1225 on chronicle evidence, is shown in c. 1346 as grade-C relief. The north canal front is 25 + 96 + 24 Roman feet (about 43 m). The lower portico arch system is 15 + 6 feet high (6.2 m), and the upper loggia is 12 + 3 feet (4.4 m). The ten lower and eighteen upper bays, their spacing and the trim are illustrative. The rear outline and total wall height are schematic (D). The neutral flat top is a grade-D placeholder. The map pin marks this modeled canal front. The modeled apron is schematic and offset from the present Fondaco footprint. The medieval bank position and the building’s relationship to it remain unresolved. The model omits the attic openings and merlons. The palace is absent in c. 1200.',
    it: 'La ricostruzione di Dorigo, datata al 1225 circa su base cronachistica, è resa a rilievo di grado C nel 1346 circa. Il fronte nord sul canale misura 25 + 96 + 24 piedi romani (circa 43 m). Il sistema d’archi del portico inferiore è alto 15 + 6 piedi (6,2 m) e quello della loggia superiore 12 + 3 piedi (4,4 m). I dieci fornici inferiori e i diciotto superiori, i loro interassi e le finiture sono indicativi. Il profilo posteriore e l’altezza muraria complessiva sono schematici (D). La sommità piana di tinta neutra è una chiusura indicativa di grado D. Il punto in mappa indica il fronte sul canale del modello. Lo spazio davanti al palazzo è schematico e spostato rispetto al perimetro del Fondaco odierno. Restano incerti la posizione della riva medievale e il suo rapporto con l’edificio. Il modello omette le aperture del sottotetto e i merli. Il palazzo è assente nel 1200 circa.',
  },
  [palmieriTowers]: {
    en: 'Dorigo’s reconstruction and the museum’s building history identify corner towers. Their presence in c. 1346 is inferred (C). The locations within the end sections, square plans and 15 m model height are illustrative (D). The neutral flat tops are grade-D placeholders for unknown crowns and coverings. The towers are absent in c. 1200.',
    it: 'La ricostruzione di Dorigo e la storia dell’edificio pubblicata dal museo indicano torri d’angolo. La loro presenza nel 1346 circa è inferita (C). Posizione nelle sezioni laterali, piante quadrate e altezza di 15 m nel modello sono indicative (D). Le sommità piane di tinta neutra sono chiusure indicative di grado D per coronamenti e coperture ignoti. Le torri sono assenti nel 1200 circa.',
  },
}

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
