import maplibregl from 'maplibre-gl'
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

export function createEngravingLayer({ eraId, grade, reading }) {
  const { features } = earlySiteFeatures(eraId, reading)
  const grades = grade ? new Map(features.map(({ properties }) =>
    [properties.id, properties[grade + '_grade']])) : undefined
  const landmarks = [...earlyDucalLandmarks(eraId, reading), ...earlyAltinumLandmarks(features)]
  return engraveLandmarks(landmarks, grades ? id => grades.get(id) ?? 'D' : undefined, eraId)
}
