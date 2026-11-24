import maplibregl from 'maplibre-gl'
import { earlyArcadeLandmarks } from './early-arcades.js'
import { earlyDucalLandmarks } from './early-ducal.js'
import { earlySiteFeatures } from './early-sites.js'
import { createEngravingLayer as engraveLandmarks } from './engraving.js'
import { LandmarkGeometry } from './landmark-geometry.js'

/** @returns {{id: string, coordinate: [number, number], bearing: number, pickable: boolean, build: (overview: boolean) => import('three').Group}[]} */
export function earlyAltinumLandmarks(features) {
  const hall = features.find(({ properties }) => properties.id === 'altinum-episcopal-church')
  if (!hall) return []
  const { id, height, roofRise } = hall.properties
  // The authored hall has due east–west eaves. Use the wall footprint's corners.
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
      geometry.gable(0, 0, height, width, length, roofRise)
      return geometry.finish('Inferred episcopal hall roof at Altinum')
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
  return engraveLandmarks(landmarks, grades ? id => grades.get(id) ?? 'D' : undefined, eraId)
}
