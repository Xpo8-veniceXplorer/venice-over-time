import maplibregl from 'maplibre-gl'
import { LandmarkGeometry } from './landmark-geometry.js'
import { fondacoTurchiEdition, fondacoTurchiId } from './fondaco-turchi-evidence.js'

export { fondacoTurchiEdition, fondacoTurchiId }

// Canal edge of the courtyard volume in tile 16/35012/23460, west to east.
/** @type {[[number, number], [number, number]]} */
export const fondacoTurchiEdge = [
  [12.328478693962097, 45.44214238919869],
  [12.329004406929016, 45.44204547043964],
]

const [west, east] = fondacoTurchiEdge.map(point => maplibregl.MercatorCoordinate.fromLngLat(point))
const middle = new maplibregl.MercatorCoordinate((west.x + east.x) / 2, (west.y + east.y) / 2)
const { lng, lat } = middle.toLngLat()
const width = Math.hypot(east.x - west.x, east.y - west.y) / middle.meterInMercatorCoordinateUnits()
const bearing = Math.atan2(east.y - west.y, east.x - west.x) * 180 / Math.PI

function canalFront(overview) {
  const g = new LandmarkGeometry()
  const steps = overview ? 8 : 14
  const face = .52
  const spring = 3.18
  const sill = .66
  const pitch = width * .655 / 10
  const wingWidth = (width - 10 * pitch) / 2
  const wingPitch = (wingWidth - 1.35) / 3

  // The relief uses the lower 5 m of the wall. Its recessed shadows suggest
  // the loggia without assigning an unobstructed passage to individual bays.
  g.box(0, .18, 0, width, .30, 4.98, 'brick')
  g.box(0, .31, 4.76, width, .28, .22, 'trim')
  g.box(0, .31, 0, width, .25, .26, 'trim')
  for (let i = 0; i < 10; i++) {
    const x = (i - 4.5) * pitch
    const span = pitch - .34
    g.archedPanel(x, .27, .26, span, spring - .26 + span / 2)
    g.arch(x, face, spring, span, span / 2, .15, .21, 'trim', steps)
  }
  // Nine columns divide the ten central bays between the flanking walls.
  for (let i = 1; i < 10; i++) {
    const x = (i - 5) * pitch
    g.round(x, face, .26, .19, .15, spring - .26, 'trim', steps)
    g.box(x, face, spring - .20, .44, .39, .20, 'trim')
  }

  // The three arches on each flanking wall read as blind bays above a plinth.
  for (const side of [-1, 1]) {
    const wing = side * (width / 2 - wingWidth / 2)
    g.box(side * 5 * pitch, .39, .26, .36, .25, spring - .26, 'trim')
    g.box(wing, .32, .26, wingWidth, .27, sill - .26, 'trim')
    for (let bay = -1; bay <= 1; bay++) {
      const x = wing + bay * wingPitch
      const span = wingPitch - .31
      g.arch(x, .39, spring, span, span / 2, .12, .18, 'trim', steps)
      for (const edge of [-1, 1]) {
        g.box(x + edge * (span / 2 + .06), .39, sill, .12, .18, spring - sill, 'trim')
      }
    }
  }
  return g.finish('Fondaco dei Turchi · lower canal arcade')
}

/** @type {ReturnType<typeof import('./city-landmarks.js').landmarkDefinitions>[number]} */
export const fondacoTurchiLandmark = {
  id: fondacoTurchiId, coordinate: [lng, lat], bearing, checkExtrusions: true, build: canalFront,
}
