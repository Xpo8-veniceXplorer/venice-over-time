import maplibregl from 'maplibre-gl'
import { earlyArcadeLandmarks } from './early-arcades.js'
import { earlyDucalLandmarks } from './early-ducal.js'
import { earlySiteFeatures } from './early-sites.js'
import { createEngravingLayer as engraveLandmarks } from './engraving.js'
import { LandmarkGeometry } from './landmark-geometry.js'
import { appearanceFor } from './period-materials.js'

const altinumHall = 'altinum-episcopal-church'
const foundationWidth = 4
const foundationBand = 0.45

/** @returns {{id: string, coordinate: [number, number], bearing: number, pickable: boolean, build: (overview: boolean) => import('three').Group}[]} */
export function earlyAltinumLandmarks(features) {
  const hall = features.find(({ properties }) => properties.id === altinumHall)
  if (!hall) return []
  const { id, height, roofRise } = hall.properties
  // The authored hall has due east–west eaves. Fit the mesh to its map footprint.
  const [northwest, , southeast] = hall.geometry.coordinates[0]
  const west = maplibregl.MercatorCoordinate.fromLngLat(northwest)
  const east = maplibregl.MercatorCoordinate.fromLngLat(southeast)
  const centre = new maplibregl.MercatorCoordinate((west.x + east.x) / 2, (west.y + east.y) / 2, 0)
  const scale = centre.meterInMercatorCoordinateUnits()
  const width = (east.y - west.y) / scale
  const length = (east.x - west.x) / scale
  return [{
    id,
    coordinate: centre.toLngLat().toArray(),
    bearing: 90,
    pickable: true,
    build(overview) {
      const geometry = new LandmarkGeometry(overview)
      // With bearing 90, local +x is south and -y is west.
      const cornerX = (width - foundationWidth) / 2
      const cornerY = (foundationWidth - length) / 2
      geometry.box(cornerX, cornerY, 0, foundationWidth, foundationWidth, foundationBand, 'foundation')
      geometry.box(-foundationWidth / 2, 0, 0, width - foundationWidth, length, foundationBand, 'wall')
      geometry.box(cornerX, foundationWidth / 2, 0, foundationWidth, length - foundationWidth, foundationBand, 'wall')
      geometry.box(0, 0, foundationBand, width, length, height - foundationBand, 'wall')
      geometry.gable(0, 0, height, width, length, roofRise, 'wall', 'roof')
      return geometry.finish('Inferred episcopal hall at Altinum')
    },
  }]
}

// The first edge runs inland from the canal front. The tile roof runs along it.
/** @param {ReturnType<typeof earlySiteFeatures>['features']} features
 * @returns {ReturnType<typeof earlyAltinumLandmarks>} */
export function earlyDorsoduroRoofs(features) {
  return features.flatMap(({ geometry, properties }) => {
    const { id, height, roofRise, site } = properties
    if (geometry.type !== 'Polygon' || site !== 'medieval-dorsoduro' || !(roofRise > 0)) return []
    const [front, back, opposite, otherFront] = geometry.coordinates[0].map(
      ([lng, lat]) => maplibregl.MercatorCoordinate.fromLngLat([lng, lat]))
    const centre = new maplibregl.MercatorCoordinate((front.x + opposite.x) / 2, (front.y + opposite.y) / 2, 0)
    const scale = centre.meterInMercatorCoordinateUnits()
    const width = Math.hypot(otherFront.x - front.x, otherFront.y - front.y) / scale
    const depth = Math.hypot(back.x - front.x, back.y - front.y) / scale
    const bearing = Math.atan2(otherFront.y - front.y, otherFront.x - front.x) * 180 / Math.PI
    return [{
      id,
      coordinate: centre.toLngLat().toArray(),
      bearing,
      pickable: true,
      build(overview) {
        const geometry = new LandmarkGeometry(overview)
        geometry.gable(0, 0, height, width, depth, roofRise, 'wood', 'roof')
        return geometry.finish('Inferred San Gregorio tile roof')
      },
    }]
  })
}

export function createEngravingLayer({ eraId, grade, reading, arcades = '' }) {
  const { features } = earlySiteFeatures(eraId, reading, arcades)
  const grades = grade ? new Map(features.map(({ properties }) =>
    [properties.id, properties[grade + '_grade']])) : undefined
  const dorsoduroRoofs = earlyDorsoduroRoofs(features)
  const landmarks = [
    ...earlyDucalLandmarks(eraId, reading),
    ...earlyAltinumLandmarks(features),
    ...dorsoduroRoofs,
    ...earlyArcadeLandmarks(eraId, arcades),
  ]
  const hallAppearance = grade === 'appearance' && grades?.has(altinumHall) ? appearanceFor(eraId, altinumHall) : undefined
  return engraveLandmarks(landmarks, grades ? (id, tone) => {
    if (id === altinumHall && hallAppearance) {
      const member = { foundation: hallAppearance.foundation, wall: hallAppearance.wall, roof: hallAppearance.roof }[tone]
      if (member) return member.grade
    }
    return grades.get(id) ?? 'D'
  } : undefined, eraId)
}
