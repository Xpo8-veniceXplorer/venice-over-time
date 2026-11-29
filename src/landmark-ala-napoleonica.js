import maplibregl from 'maplibre-gl'
import { alaNapoleonicaEdge, alaNapoleonicaId, alaNapoleonicaWallHeight } from './ala-napoleonica-1913.js'
import { LandmarkGeometry } from './landmark-geometry.js'
import { alaNapoleonica1886Id } from './ala-napoleonica-c1886.js'

const [south, north] = alaNapoleonicaEdge.map(point => maplibregl.MercatorCoordinate.fromLngLat(point))
const middle = new maplibregl.MercatorCoordinate((south.x + north.x) / 2, (south.y + north.y) / 2)
const { lng, lat } = middle.toLngLat()
const width = Math.hypot(north.x - south.x, south.y - north.y) / middle.meterInMercatorCoordinateUnits()
const bearing = -Math.atan2(south.y - north.y, north.x - south.x) * 180 / Math.PI
const bays = 15
const pitch = width / bays
// The levels are drawn in the proportions of an 18 m front and scaled to the wall's height.
const drawnHeight = 18

function arcade(g, foot, spring, top, pier, face, steps) {
  const radius = (pitch - pier) / 2
  for (let i = 0; i <= bays; i++) {
    const x = (i - bays / 2) * pitch
    g.round(x, face, foot, pier * .53, pier * .46, spring - foot, 'wall', steps)
    g.box(x, face, spring - .18, pier * 1.1, .62, .18, 'wall')
  }
  for (let bay = 0; bay < bays; bay++) {
    const x = (bay + .5 - bays / 2) * pitch
    const points = [[x - pitch / 2, top], [x - pitch / 2, spring]]
    for (let step = steps; step >= 0; step--) {
      const angle = Math.PI * step / steps
      points.push([x + radius * Math.cos(angle), spring + radius * Math.sin(angle)])
    }
    points.push([x + pitch / 2, spring], [x + pitch / 2, top])
    g.profile(points, face, .50, 'wall')
    g.arch(x, face - .25, spring, 2 * radius, radius, .15, .22, 'wall', steps)
  }
}

function piazzaFrontage(overview) {
  const g = new LandmarkGeometry()
  const steps = overview ? 8 : 16
  // Local y increases into the building. A shallow relief ahead of the stock
  // extrusion makes the openings legible without replacing the tiled volume.
  g.box(0, -.28, .10, width, .10, 14.40, 'ink')
  arcade(g, .18, 4.1, 6.36, .91, -.98, steps)
  arcade(g, 7.68, 11.75, 14.30, .73, -.86, steps)
  for (const [z, height, depth] of [[.08, .15, 1.05], [6.35, .83, .96], [7.11, .15, .98],
    [7.59, .18, .79], [14.28, .43, 1.05], [17.70, .30, 1.06]]) {
    g.box(0, -.75, z, width, depth, height, 'wall')
  }
  for (let bay = 0; bay < bays; bay++) {
    const x = (bay + .5 - bays / 2) * pitch
    g.box(x - pitch / 2, -.90, 7.26, .74, .53, .34, 'wall')
    for (const offset of [-.90, -.60, -.30, 0, .30, .60, .90]) {
      g.round(x + offset, -.91, 7.26, .08, .09, .34, 'wall', 6)
    }
  }
  g.box(width / 2, -.90, 7.26, .74, .53, .34, 'wall')
  g.box(0, -.55, 14.71, width, .80, 3, 'wall')
  // Represent the attic's repeated relief fields and long central panel.
  for (const bay of [-7, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7]) {
    g.box(bay * pitch, -.99, 15.65, pitch * .76, .16, 1.30, 'wall')
  }
  g.box(0, -.99, 15.65, pitch * 2.80, .16, 1.30, 'wall')
  const model = g.finish('Ala Napoleonica · Piazza façade')
  for (const mesh of /** @type {import('three').Mesh[]} */ (model.children)) mesh.geometry.scale(1, 1, alaNapoleonicaWallHeight / drawnHeight)
  return model
}

/** @type {ReturnType<typeof import('./city-landmarks.js').landmarkDefinitions>[number]} */
export const alaNapoleonicaLandmark = {
  id: alaNapoleonicaId, coordinate: [lng, lat], bearing, checkExtrusions: true, build: piazzaFrontage,
}

export const alaNapoleonica1886Landmark = { ...alaNapoleonicaLandmark, id: alaNapoleonica1886Id }
