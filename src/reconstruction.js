import { evidenceGrade } from './city-evidence.js'
import { landmarkDefinitions } from './city-landmarks.js'
import { createPeriodSceneLayer as renderLandmarks } from './engraving.js'
import { balbiFrontageFor } from './balbi-frontage.js'
import { attachBenvenutiFrontage } from './benvenuti-frontage.js'
import { appearanceFor } from './period-materials.js'
import { attachFregnanCourtyard, attachOrdinaryFacades } from './ordinary-facades.js'
import { typeFacades } from './type-facades.js'
import { attachGradenigoFrontage } from './gradenigo-1997-frontage.js'
import { attachCityRoofFittings } from './roof-fittings.js'
import { attachCampoFixtures } from './campo-fixtures-1500.js'
import { attachCamerlenghiFrontage } from './camerlenghi-frontage.js'
import { attachBarbarigoFrontage } from './barbarigo-frontage.js'
import { attachBragoraFrontage } from './bragora-1913-frontage.js'
import { attachMostoFrontage } from './mosto-1913-frontage.js'
import { attachParadisoFrontage } from './paradiso-frontage.js'
import { attachQueriniFrontage } from './querini-frontage.js'
import { attachRoofscape } from './roofscape.js'
import { attachBoats, hasBoats } from './boats.js'
import { attachPeople, hasPeople } from './people.js'
import { attachBridgeDecks, attachGroundShadows, attachQuayWalls } from './ground-relief.js'
import { attachPeriodGround } from './period-ground.js'
import { bridge1500Forms } from './bridges-1500.js'
import { periodBridgeEditions } from './bridges-period.js'
import { attachSanSimeonFrontage } from './san-simeon-frontage.js'
import { doganaFor } from './dogana-c1729.js'
import { giustinianGateFor } from './giustinian-recanati-gate.js'
import { attachGranaFrontage } from './grana-1913-frontage.js'
import { attachDolfinFrontage } from './dolfin-frontage.js'
import { attachGhettoNuovoFrontage } from './ghetto-nuovo-frontage.js'
import { attachPontePiccoloFrontage } from './ponte-piccolo-frontage.js'
import { santaLuciaFrontage } from './santa-lucia-frontage.js'
import { pietaFrontageFor } from './pieta-1913-frontage.js'

export { cityStyle } from './city-style.js'

/** @type {import('./ground-relief.js').Caster[]} */
const cityShadowCasters = [
  ...['city-buildings', 'city-belfry-detail', 'city-belfry-overview', 'city-spire-overview']
    .map(layer => ({ layer, source: 'buildings', sourceLayer: 'buildings' })),
  { layer: 'city-giudecca-building-walls', source: 'giudecca-surfaces' },
]

export function createPeriodSceneLayer({ eraId, grade, onBusy }) {
  const landmarks = landmarkDefinitions(eraId).map(model => ({ ...model, pickable: true }))
  if (eraId === 'c1886') landmarks.push(santaLuciaFrontage)
  const balbi = grade ? undefined : balbiFrontageFor(eraId)
  if (balbi) landmarks.push(balbi)
  const pietaFrontage = grade ? undefined : pietaFrontageFor(eraId)
  if (pietaFrontage) landmarks.push(pietaFrontage)
  const dogana = grade ? undefined : doganaFor(eraId)
  if (dogana) landmarks.push(dogana)
  const gate = giustinianGateFor(eraId, grade)
  if (gate) landmarks.push(gate)
  return renderLandmarks(landmarks,
    grade ? id => id === gate?.id ? 'B' : evidenceGrade(eraId, id, grade) : undefined, eraId,
    grade ? hasBoats(eraId) || hasPeople(eraId) ? (map, scene, origin, scale) => {
      const removeBoats = attachBoats(map, scene, eraId, origin, scale, { grade })
      const removePeople = attachPeople(map, scene, eraId, origin, scale, { grade })
      return () => {
        removePeople()
        removeBoats()
      }
    } : undefined
      : (map, scene, origin, scale) => {
      const fittings = attachCityRoofFittings(map, scene, eraId, origin, scale)
      const removeCampoFixtures = attachCampoFixtures(scene, eraId, origin, scale)
      const removeRoofs = attachRoofscape(map, scene, eraId, origin, scale, undefined, onBusy, fittings.setRoofs)
      const removeFacades = attachOrdinaryFacades(map, scene, eraId, origin, scale, appearanceFor, typeFacades)
      const removeFregnan = eraId === 'today' ? attachFregnanCourtyard(map, scene, origin, scale) : undefined
      const removeCamerlenghi = eraId === '1913' ? attachCamerlenghiFrontage(map, scene, origin, scale) : undefined
      const removeBarbarigo = attachBarbarigoFrontage(map, scene, eraId, origin, scale)
      const removeBenvenuti = attachBenvenutiFrontage(map, scene, eraId, origin, scale)
      const removeBragora = attachBragoraFrontage(map, scene, eraId, origin, scale)
      const removeMosto = attachMostoFrontage(map, scene, eraId, origin, scale)
      const removeParadiso = attachParadisoFrontage(map, scene, eraId, origin, scale)
      const removeQuerini = attachQueriniFrontage(map, scene, eraId, origin, scale)
      const removeSanSimeon = attachSanSimeonFrontage(map, scene, eraId, origin, scale)
      const removeDolfin = attachDolfinFrontage(map, scene, eraId, origin, scale)
      const removeGrana = attachGranaFrontage(map, scene, eraId, origin, scale)
      const removePontePiccolo = attachPontePiccoloFrontage(map, scene, eraId, origin, scale)
      const removeGhettoNuovo = attachGhettoNuovoFrontage(map, scene, eraId, origin, scale)
      const removeGradenigo = attachGradenigoFrontage(map, scene, eraId, origin, scale)
      const removeGround = attachPeriodGround(map, eraId, origin, scale)
      const removeShadows = attachGroundShadows(map, scene, origin, scale, cityShadowCasters)
      const removeQuays = attachQuayWalls(map, scene, origin, scale)
      const removeBoats = attachBoats(map, scene, eraId, origin, scale)
      const removePeople = attachPeople(map, scene, eraId, origin, scale)
      const period = periodBridgeEditions[eraId]
      const removeBridges = eraId === 'today' || eraId === '1500' || period ? attachBridgeDecks(map, scene, origin, scale,
        landmarks.filter(({ id }) => id.startsWith('ponte-')).map(({ coordinate }) => coordinate),
        eraId === '1500' ? bridge1500Forms : period?.forms,
        period ? { layer: 'city-period-bridges', outlines: 'city-period-bridge-outlines' } : undefined) : undefined
      return () => {
        removeBridges?.()
        removePeople()
        removeBoats()
        removeQuays()
        removeShadows()
        removeGround()
        removeGradenigo?.()
        removeGhettoNuovo?.()
        removePontePiccolo?.()
        removeGrana?.()
        removeDolfin?.()
        removeSanSimeon?.()
        removeQuerini?.()
        removeParadiso?.()
        removeBragora?.()
        removeMosto?.()
        removeBenvenuti?.()
        removeBarbarigo?.()
        removeCamerlenghi?.()
        fittings.remove()
        removeCampoFixtures()
        removeFregnan?.()
        removeFacades()
        removeRoofs()
      }
    },
  )
}
