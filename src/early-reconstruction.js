import { earlyDucalLandmarks } from './early-ducal.js'
import { earlySiteFeatures } from './early-sites.js'
import { createEngravingLayer as engraveLandmarks } from './engraving.js'

export function createEngravingLayer({ eraId, grade, reading }) {
  const grades = grade ? new Map(earlySiteFeatures(eraId, reading).features.map(({ properties }) =>
    [properties.id, properties[grade + '_grade']])) : undefined
  return engraveLandmarks(earlyDucalLandmarks(eraId, reading), grades ? id => grades.get(id) ?? 'D' : undefined)
}
