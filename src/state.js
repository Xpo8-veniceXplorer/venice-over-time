import ponteScuole from '../research/data/district-work/giudecca-today-ponte-scuole.json' with { type: 'json' }
import torcelloInscription from '../research/data/early-torcello-readings.json' with { type: 'json' }
import { earlyEditionIds, placeForEra } from './catalog.js'
import { arcadeReading } from './grand-canal-arcades.js'
import { earlyPlaces } from './early-editions.js'
import { earlyDetailZoom } from './early-work-views.js'
import { hasPeople } from './people-switch.js'
import { insideBounds, lagoonBounds, lagoonMinZoom } from './lagoon-coverage.js'
import { sceneLocation } from './scene-location.js'

export { lagoonBounds as earlyBounds } from './lagoon-coverage.js'
export { torcelloInscription }
export const waterLevels = /** @type {const} */ (['low', 'working', 'high'])
export const defaultChurchReading = 'dorigo'
export const churchReadings = /** @type {const} */ (['cattaneo', 'forlati', 'dorigo', 'herzner'])
export const inscriptionReading = (value) => Object.hasOwn(torcelloInscription.readings, value) ? value : torcelloInscription.defaultReading
// The earlier reading of timber houses north of the Torcello basilica in c. 540. By default the scene follows
// Calaon's reading of the same reused-brick remains as the warehouse.
export const torcelloHouseReading = 'timber-houses'
// The disputed dates at Torcello's harbour (early-north.json): the stone quay as early as c. 540, and the first timber house
// as early as c. 700, where it replaces the warehouse on the same spot. By default the scene leaves both out.
/** @type {Record<string, string>} */
export const harbourReadings = { c540: 'early-quay', c700: 'early-timber-house' }
/** The harbour reading an edition offers, or '' for its default. The state joins both editions' choices with a comma.
 * @param {string} eraId @param {unknown} value */
export const harbourReading = (eraId, value) => Object.hasOwn(harbourReadings, eraId) && String(value).split(',').includes(harbourReadings[eraId]) ? harbourReadings[eraId] : ''
/** Set one edition's harbour reading and keep the other's. @param {string} eraId @param {unknown} harbour @param {unknown} value */
export const chooseHarbour = (eraId, harbour, value) => Object.keys(harbourReadings)
  .map(id => harbourReading(id, id === eraId ? value : harbour)).filter(Boolean).join(',')
// The Rialto crossing of c. 1200 as a bridge of boats. By default the scene keeps the ferry.
export const boatBridgeReading = 'boat-bridge'
// The later dating of the standing Santa Fosca omits it in all three editions. The west narthex
// of San Marco is a separate choice in the same editions. c. 1100 and c. 1120 share both readings.
export const foscaEditions = ['c1100', 'c1120', 'c1160']
export const c1120Readings = /** @type {const} */ ({
  narthex: { value: 'absent', site: 'ducal-basilica-west' },
  fosca: { value: 'later', site: 'torcello-santa-fosca' },
})
// At c. 1160 leave out Santa Fosca alone or show only the cathedral. San Marco’s narthex
// and the filling of the Rio Batario each have an independent reading.
export const c1160Readings = /** @type {const} */ ({
  narthex: { value: 'absent', sites: ['ducal-basilica-west'] },
  fosca: { value: c1120Readings.fosca.value, sites: [c1120Readings.fosca.site] },
  torcello: { value: 'cathedral-only', sites: ['torcello-campanile', c1120Readings.fosca.site] },
  batario: { value: 'filled', sites: ['batario-filled-1156'] },
})
// c. 1050 has one switchable reading: the raising of the Torcello cathedral begun in 1008 runs past 1050 (cathedral=works),
// which leaves out the raised church and draws its plan on the ground. By default the scene draws the raised church.
export const c1050Readings = /** @type {const} */ ({
  cathedral: { value: 'works', sites: ['torcello-cathedral-orseolo', 'torcello-works-1050'] },
})
// The site packets take one string of alternative readings per edition: the timber houses and the early quay in c. 540,
// the early timber house in c. 700, or the Ca' Loredan arcades and the bridge of boats in c. 1200. The two of c. 540 and
// the two of c. 1200 are independent and joined by a comma when both are chosen.
// From c. 1050 to c. 1160 it lists the affected sites, joined by commas.
export const alternativeReading = (eraId, state) => eraId === 'c540' ? [state.houses, harbourReading(eraId, state.harbour)].filter(Boolean).join(',')
  : eraId === 'c700' ? harbourReading(eraId, state.harbour)
  : eraId === 'c1100' || eraId === 'c1120' ? Object.entries(c1120Readings).filter(([key]) => state[key]).map(([, { site }]) => site).join(',')
  : eraId === 'c1160' ? Object.entries(c1160Readings).filter(([key]) => state[key] && !(key === 'fosca' && state.torcello)).flatMap(([, { sites }]) => sites).join(',')
  : eraId === 'c1050' ? Object.entries(c1050Readings).filter(([key]) => state[key]).flatMap(([, { sites }]) => sites).join(',')
  : eraId === 'c1200' ? [state.arcades, state.crossing].filter(Boolean).join(',')
    : state.arcades ?? ''
// The conjectural houses of c. 700 to c. 1160 are drawn unless a link switches them off.
export const settlementEditions = ['c700', 'c840', 'c1000', 'c1050', 'c1100', 'c1120', 'c1160']
export const hiddenSettlement = 'hidden'
// The people at work are drawn in every 3D scene unless a link switches them off.
export const hiddenPeople = 'hidden'

const earlyPlaceIds = new Set(earlyPlaces.map(({ id }) => id))
const evidenceAttributes = ['position', 'footprint', 'height', 'roof', 'appearance', 'date']

// Follow the work at human scale in the early 3D scenes. The other maps keep their district scale.
export const zoomLimit = (eraId, view) => view === '3d' && earlyEditionIds.includes(eraId) && hasPeople(eraId) ? earlyDetailZoom : 18

export const defaultCamera = {
  center: [12.3359, 45.438],
  zoom: 14.7,
  pitch: 45,
  bearing: -60,
}
export const homePlace = 'ponte-di-rialto'
export const defaultSurveySplit = 52
// Opening views look north-east up the Grand Canal to the Rialto. Before the first
// crossing a wider frame follows the tidal channel past Rivoalto. From c. 1200 the
// crossing sits on the lower third with the bend towards the Fondaco beyond it.
const lagoonOpening = { center: [12.33593, 45.43804], zoom: 14.6, pitch: 45, bearing: 45 }
const cityOpening = { center: [12.3363, 45.43831], zoom: 17.75, pitch: 60, bearing: 45 }
const lagoonOpeningEditions = ['421', 'c540', 'c700', 'c840', 'c1000', 'c1050', 'c1100', 'c1120', 'c1160']

export function openingCamera(eraId) {
  const camera = lagoonOpeningEditions.includes(eraId) ? lagoonOpening : cityOpening
  return { ...camera, center: [...camera.center] }
}
export const lidoMainlandArea = 'lido-mainland-edge'
export const lidoMainlandAreaEditions = ['421', 'c540', 'c700', 'c840', 'c1000', 'c1050', 'c1100', 'c1120', 'c1160']
export const lidoMainlandOverview = { center:[12.380, 45.410], zoom:12.35, pitch:0, bearing:0 }

export const northernLagoonFrame = 'northern-lagoon'
export const northernLagoonOverview = { center:[12.436, 45.512], zoom:11, pitch:0, bearing:0, fit:true }

function hasNorthernLagoonFrame(era, place, frame) {
  return era === '421' && place === 'early-torcello' && frame === northernLagoonFrame
}

export function editionView(era, requested) {
  if (earlyEditionIds.includes(era.id)) return requested === 'flat' ? 'flat' : '3d'
  if (requested === '3d' || era.mode === 'reconstruction') return '3d'
  if (era.mode !== 'survey') return era.mode
  return ['historic', 'today'].includes(requested) ? requested : 'split'
}

/** The c. 1160 readings a link sets. @param {URLSearchParams} params @param {boolean} shown */
function c1160Reading(params, shown) {
  /** @type {{narthex?: string, torcello: string, batario: string}} */
  const state = { torcello: '', batario: '' }
  if (!shown) return state
  if (params.get('narthex') === c1160Readings.narthex.value) state.narthex = c1160Readings.narthex.value
  for (const key of /** @type {const} */ (['torcello', 'batario'])) if (params.get(key) === c1160Readings[key].value) state[key] = c1160Readings[key].value
  return state
}

export function readState(search, eras, places) {
  const params = new URLSearchParams(search)
  const requested = params.get('view')
  const fresh = !['era', 'view', 'place', 'cam', 'split'].some((key) => params.has(key))
  // The atlas opens in the 3D city unless a link names another view. A link without a valid
  // edition keeps the earlier fallback: 1500 for a fresh visit, otherwise the first surveyed plan.
  const city = !requested || requested === '3d'
  const initialMode = fresh || requested === '3d' ? 'print' : 'survey'
  const fallback = eras.find((era) => era.mode === initialMode) || eras.at(-1)
  const era = eras.find((era) => era.id === params.get('era')) || fallback
  const compareFrom = params.get('from')
  const early = earlyEditionIds.includes(era.id)
  const view = editionView(era, city ? '3d' : requested)
  const comparing = era.id === 'today' && view === 'today' && earlyEditionIds.includes(compareFrom)
  const earlyOptions = early || comparing
  const readingEra = comparing ? compareFrom : era.id
  const laterReadings = c1160Reading(params, readingEra === 'c1160')
  const requestedPlace = params.get('place')
  const area = lidoMainlandAreaEditions.includes(era.id) && !requestedPlace && params.get('area') === lidoMainlandArea ? lidoMainlandArea : ''
  const place = earlyOptions
    ? placeForEra(era, requestedPlace, 'en', compareFrom) || placeForEra(era, homePlace)
    : places.find((place) => place.id === requestedPlace && !earlyPlaceIds.has(place.id)) ||
      places.find((place) => place.id === homePlace) || places[0]
  const frame = hasNorthernLagoonFrame(era.id, place.id, params.get('frame')) ? northernLagoonFrame : ''
  const raw = params.get('cam')?.split(',')
  const center = view === '3d' ? sceneLocation(place) : place.coordinate
  /** @type {typeof defaultCamera & { fit?: boolean }} */
  let camera = { ...defaultCamera, center }
  if (view === '3d') {
    camera = place.id === homePlace ? openingCamera(era.id) : { center, zoom: 17.7, pitch: 55, bearing: 22, ...place.camera }
  } else if (earlyOptions) camera = { ...camera, pitch: 0, bearing: 0 }
  if (earlyOptions && !insideBounds(center, lagoonBounds)) {
    const [west, south, east, north] = lagoonBounds
    camera.center = [
      Math.min(east, Math.max(west, center[0])),
      Math.min(north, Math.max(south, center[1])),
    ]
  }
  if (area) camera = { ...lidoMainlandOverview }
  if (frame) camera = { ...northernLagoonOverview }
  if (
    raw?.length === 5 &&
    raw.every((value) => value.trim() && Number.isFinite(Number(value)))
  ) {
    const [lng, lat, zoom, pitch, bearing] = raw.map(Number)
    if (
      insideBounds([lng, lat], lagoonBounds) &&
      zoom >= lagoonMinZoom &&
      zoom <= zoomLimit(era.id, view) &&
      pitch >= 0 &&
      pitch <= 60
    ) {
      camera = {
        center: [lng, lat],
        zoom,
        pitch,
        bearing: ((bearing % 360) + 360) % 360,
      }
    }
  }
  const requestedInspection = params.get('inspect')
  const attributes = (early || view === '3d') && evidenceAttributes.includes(requestedInspection)
  const legacyLayers = !early && view === '3d' && ['cadastre', 'tracings'].includes(requestedInspection)
  const inspection = attributes || legacyLayers ? requestedInspection : ''
  const requestedBuilding = params.get('building') || ''
  const building = era.id === 'today' && requestedBuilding === ponteScuole.retiredBuildingId
    ? ponteScuole.buildingId : requestedBuilding
  const trace = params.get('trace') || ''
  const requestedSplit = Number(params.get('split') || NaN)
  const split = Number.isFinite(requestedSplit) ? requestedSplit : defaultSurveySplit
  const water = earlyOptions ? waterLevels.find((level) => level === params.get('water')) : undefined
  const reading = earlyOptions ? churchReadings.find((reading) => reading === params.get('reading')) : undefined
  return {
    era: era.id,
    place: area ? '' : place.id,
    area,
    frame,
    view,
    camera,
    compareFrom: comparing ? compareFrom : '',
    compareView: comparing ? (params.get('fromView') === 'flat' ? 'flat' : '3d') : '',
    terrainReference: early && params.get('terrain') === '1500',
    water: water ?? 'working',
    reading: reading ?? defaultChurchReading,
    inscription: inscriptionReading(torcelloInscription.eras.includes(comparing ? compareFrom : era.id) ? params.get('inscription') : ''),
    arcades: (era.id === 'c1200' || (comparing && compareFrom === 'c1200')) && params.get('arcades') === arcadeReading
      ? arcadeReading : '',
    crossing: readingEra === 'c1200' && params.get('crossing') === boatBridgeReading ? boatBridgeReading : '',
    houses: (era.id === 'c540' || (comparing && compareFrom === 'c540')) && params.get('houses') === torcelloHouseReading
      ? torcelloHouseReading : '',
    harbour: params.get('harbour') === harbourReadings[readingEra] ? harbourReadings[readingEra] : '',
    narthex: ['c1100', 'c1120'].includes(readingEra) && params.get('narthex') === c1120Readings.narthex.value
      ? c1120Readings.narthex.value : '',
    fosca: foscaEditions.includes(readingEra) && !laterReadings.torcello && params.get('fosca') === c1120Readings.fosca.value
      ? c1120Readings.fosca.value : '',
    ...laterReadings,
    cathedral: (era.id === 'c1050' || (comparing && compareFrom === 'c1050')) && params.get('cathedral') === c1050Readings.cathedral.value
      ? c1050Readings.cathedral.value : '',
    settlement: settlementEditions.includes(comparing ? compareFrom : era.id) && params.get('settlement') === hiddenSettlement
      ? hiddenSettlement : '',
    people: params.get('people') !== hiddenPeople,
    inspection,
    trace: inspection === 'tracings' && /^[a-z0-9-]{1,150}$/.test(trace) ? trace : '',
    building: inspection && !['cadastre', 'tracings'].includes(inspection) && /^[a-z0-9-]{1,90}$/.test(building) ? building : '',
    split: Math.min(95, Math.max(5, split)),
    // Every edition but Today can set its 3D city beside Today's, divided like the survey split.
    todaySplit: view === '3d' && era.id !== 'today' && Number.isFinite(requestedSplit),
  }
}

// The editions whose links carry each choice. Harbour readings are kept for each edition by chooseHarbour.
const choiceEditions = {
  water: earlyEditionIds, reading: earlyEditionIds, inscription: torcelloInscription.eras, settlement: settlementEditions,
  houses: ['c540'], cathedral: ['c1050'], narthex: foscaEditions, fosca: foscaEditions,
  torcello: ['c1160'], batario: ['c1160'], arcades: ['c1200'], crossing: ['c1200'],
}
/** The choices kept in a history entry, since its link carries only those of the edition shown. */
export const savedChoices = (state) => Object.fromEntries([...Object.keys(choiceEditions), 'harbour', 'chosenPlace']
  .map(key => [key, state[key] ?? '']))
/** Add the saved choices that a link leaves out. The link decides every choice it can carry.
 * @param {ReturnType<typeof readState>} linked @param {any} saved */
export function restoreChoices(linked, saved) {
  const eraId = linked.compareFrom || linked.era
  const hidden = Object.entries(choiceEditions).filter(([key, editions]) =>
    saved?.[key] && (!editions.includes(eraId) || (key === 'fosca' && linked.torcello)))
  return {
    ...linked,
    .../** @type {Partial<ReturnType<typeof readState>>} */ (Object.fromEntries(hidden.map(([key]) => [key, saved[key]]))),
    harbour: chooseHarbour(eraId, saved?.harbour, linked.harbour),
    chosenPlace: String(saved?.chosenPlace ?? ''),
  }
}
/** The place shown on reaching an edition. A chosen place it lacks is kept until an edition has it again.
 * @param {{place: string, chosenPlace: string}} state @param {{id: string}[]} places @param {() => {id: string}} nearest */
export function arrivalPlace(state, places, nearest) {
  const has = (id) => places.some(place => place.id === id)
  const chosen = state.chosenPlace || state.place
  if (has(chosen)) return { place: chosen, chosenPlace: '' }
  return { place: has(state.place) ? state.place : nearest().id, chosenPlace: chosen }
}
/** The Torcello choices after its c. 1160 control changes. The cathedral alone keeps the Santa Fosca reading of c. 1100 and c. 1120.
 * @param {string} value @param {string} fosca */
export const chooseTorcello = (value, fosca) => value === c1160Readings.torcello.value ? { torcello: value, fosca }
  : { torcello: '', fosca: value === c1160Readings.fosca.value ? value : '' }

export function stateURL(state, href) {
  const url = new URL(href)
  const { center, zoom, pitch, bearing } = state.camera
  url.searchParams.set('era', state.era)
  if (lidoMainlandAreaEditions.includes(state.era) && !state.place && state.area === lidoMainlandArea) {
    url.searchParams.set('area', state.area)
    url.searchParams.delete('place')
  } else {
    url.searchParams.delete('area')
    url.searchParams.set('place', state.place)
  }
  url.searchParams.set('view', state.view)
  const early = earlyEditionIds.includes(state.era)
  const comparing = state.era === 'today' && state.view === 'today' && earlyEditionIds.includes(state.compareFrom)
  if (comparing) {
    url.searchParams.set('from', state.compareFrom)
    url.searchParams.set('fromView', state.compareView === 'flat' ? 'flat' : '3d')
  } else {
    url.searchParams.delete('from')
    url.searchParams.delete('fromView')
  }
  if (early && state.terrainReference) url.searchParams.set('terrain', '1500')
  else url.searchParams.delete('terrain')
  if (comparing || early) {
    url.searchParams.set('water', waterLevels.includes(state.water) ? state.water : 'working')
    url.searchParams.set('reading', churchReadings.includes(state.reading) ? state.reading : defaultChurchReading)
  } else {
    url.searchParams.delete('water')
    url.searchParams.delete('reading')
  }
  if (torcelloInscription.eras.includes(comparing ? state.compareFrom : state.era))
    url.searchParams.set('inscription', inscriptionReading(state.inscription))
  else url.searchParams.delete('inscription')
  if ((state.era === 'c1200' || (comparing && state.compareFrom === 'c1200')) && state.arcades === arcadeReading)
    url.searchParams.set('arcades', arcadeReading)
  else url.searchParams.delete('arcades')
  if ((state.era === 'c540' || (comparing && state.compareFrom === 'c540')) && state.houses === torcelloHouseReading)
    url.searchParams.set('houses', torcelloHouseReading)
  else url.searchParams.delete('houses')
  const readingEra = comparing ? state.compareFrom : state.era
  const harbour = harbourReading(readingEra, state.harbour)
  if (harbour) url.searchParams.set('harbour', harbour)
  else url.searchParams.delete('harbour')
  if (readingEra === 'c1200' && state.crossing === boatBridgeReading) url.searchParams.set('crossing', boatBridgeReading)
  else url.searchParams.delete('crossing')
  const shows1160 = readingEra === 'c1160'
  if ((['c1100', 'c1120'].includes(readingEra) || shows1160) && state.narthex === c1120Readings.narthex.value)
    url.searchParams.set('narthex', state.narthex)
  else url.searchParams.delete('narthex')
  if (foscaEditions.includes(readingEra) && !(shows1160 && state.torcello) && state.fosca === c1120Readings.fosca.value)
    url.searchParams.set('fosca', state.fosca)
  else url.searchParams.delete('fosca')
  for (const key of /** @type {const} */ (['torcello', 'batario'])) {
    if (shows1160 && state[key] === c1160Readings[key].value) url.searchParams.set(key, c1160Readings[key].value)
    else url.searchParams.delete(key)
  }
  if ((state.era === 'c1050' || (comparing && state.compareFrom === 'c1050')) && state.cathedral === c1050Readings.cathedral.value)
    url.searchParams.set('cathedral', c1050Readings.cathedral.value)
  else url.searchParams.delete('cathedral')
  if (settlementEditions.includes(comparing ? state.compareFrom : state.era) && state.settlement === hiddenSettlement)
    url.searchParams.set('settlement', hiddenSettlement)
  else url.searchParams.delete('settlement')
  if (state.people === false) url.searchParams.set('people', hiddenPeople)
  else url.searchParams.delete('people')
  const northernFrame = hasNorthernLagoonFrame(state.era, state.place, state.frame)
  if (northernFrame) url.searchParams.set('frame', northernLagoonFrame)
  else url.searchParams.delete('frame')
  if (northernFrame && state.camera.fit) url.searchParams.delete('cam')
  else url.searchParams.set(
    'cam',
    [
      ...center.map((n) => n.toFixed(5)),
      zoom.toFixed(2),
      pitch.toFixed(1),
      (((bearing % 360) + 360) % 360).toFixed(1),
    ].join(','),
  )
  const inspecting = (state.view === '3d' || early) && state.inspection
  if (inspecting) url.searchParams.set('inspect', state.inspection)
  else url.searchParams.delete('inspect')
  if (inspecting && state.building) url.searchParams.set('building', state.building)
  else url.searchParams.delete('building')
  if (state.view === '3d' && state.inspection === 'tracings' && state.trace) url.searchParams.set('trace', state.trace)
  else url.searchParams.delete('trace')
  if (state.view === 'split' || (state.view === '3d' && state.todaySplit && state.era !== 'today'))
    url.searchParams.set('split', String(Math.round(state.split)))
  else url.searchParams.delete('split')
  return url
}

// Ray crossing on the small geographic footprint of a Venice sheet.
export function insideFootprint([lng, lat], ring) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [x1, y1] = ring[i],
      [x2, y2] = ring[j]
    if (
      y1 > lat !== y2 > lat &&
      lng < ((x2 - x1) * (lat - y1)) / (y2 - y1) + x1
    )
      inside = !inside
  }
  return inside
}
