import { evidenceGrade } from './city-evidence.js'
import { landmarkDefinitions } from './city-landmarks.js'
import { createEngravingLayer as engraveLandmarks } from './engraving.js'
import { appearanceFor } from './period-materials.js'
import { attachOrdinaryFacades } from './ordinary-facades.js'
import { attachRoofFittings, rialtoRoofFittings } from './roof-fittings.js'
import { attachRoofscape } from './roofscape.js'

export { cityStyle } from './city-style.js'

export function createEngravingLayer({ eraId, grade, onBusy }) {
  const landmarks = landmarkDefinitions(eraId).map(model => ({ ...model, pickable: true }))
  return engraveLandmarks(landmarks,
    grade ? id => evidenceGrade(eraId, id, grade) : undefined, eraId,
    grade ? undefined : (map, scene, origin, scale) => {
      const removeRoofs = attachRoofscape(map, scene, eraId, origin, scale, undefined, onBusy)
      const removeFacades = attachOrdinaryFacades(map, scene, eraId, origin, scale, appearanceFor)
      const removeFittings = attachRoofFittings(map, scene, eraId, origin, scale, rialtoRoofFittings)
      return () => {
        removeFittings()
        removeFacades()
        removeRoofs()
      }
    },
  )
}
