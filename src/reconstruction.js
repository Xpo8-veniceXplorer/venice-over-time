import { evidenceGrade } from './city-evidence.js'
import { landmarkDefinitions } from './city-landmarks.js'
import { createEngravingLayer as engraveLandmarks } from './engraving.js'
import { attachRoofscape } from './roofscape.js'

export { cityStyle } from './city-style.js'

export function createEngravingLayer({ eraId, grade, onBusy }) {
  return engraveLandmarks(landmarkDefinitions(eraId),
    grade ? id => evidenceGrade(eraId, id, grade) : undefined,
    grade ? undefined : (map, scene, origin, scale, engrave) =>
      attachRoofscape(map, scene, eraId, origin, scale, engrave, onBusy),
  )
}
