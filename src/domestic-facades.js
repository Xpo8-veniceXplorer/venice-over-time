import periodEdges from '../research/data/domestic-period-edges.json' with { type: 'json' }
import retirements from '../research/data/domestic-facade-retirements.json' with { type: 'json' }
import { paradisoHouse } from './paradiso-house.js'
import data from '../research/data/domestic-facades.json' with { type: 'json' }
import { cannaregioHouse } from './cannaregio-c1863-facade.js'
import { earlyDomesticColour, earlyDomesticFacade, earlyDomesticIds } from './early-domestic-facades.js'
import { featureEvidence } from './city-evidence.js'
import { giudeccaFacadeWall } from './giudecca-domestic-facades.js'
import { appearanceFieldsFor } from './period-materials.js'
import { isRialtoFacadeWall, isRialtoNonHouse, rialtoFacadeBounds, rialtoFacadeEditions } from './rialto-ordinary-finishes.js'
import { modernStockSources, surveySource } from './stock-sources.js'
import { editionAtSlot, editionBit, editionSlot, editionTable, isEditionSlot } from './evidence-editions.js'

/** @typedef {import('./period-materials.js').Appearance} Appearance */
/** @typedef {Appearance['facade']} Facade */
/** @typedef {import('./period-materials.js').SourceId} SourceId */
/** @typedef {'historic' | 'block' | 'giudecca' | 'rialto'} Variant */
/** @typedef {[district: string, editionMask: number, parcel: string, way: number, version: number, precedent?: keyof typeof developments | null, survey?: string]} Cohort */
// Endpoints are ordered global grid coordinates at z16 and extent 4096.
/** @typedef {[mask: number, parcel: string, ax: number, ay: number, bx: number, by: number]} ParcelEdge */
/** @typedef {{variant: Variant, facade?: Facade, appearance?: Partial<Appearance>, canalHouse?: typeof cannaregioHouse,
 *   parcelEdges?: ParcelEdge[], narrowLaneEdge?: ParcelEdge, pairedWindows?: import('./early-domestic-facades.js').GridEdge,
 *   frontageEdge?: import('./early-domestic-facades.js').FrontageEdge,
 *   laneFrontage?: import('./early-domestic-facades.js').LaneFrontage, openingDetail?: import('./early-domestic-facades.js').OpeningDetail}} DomesticFacade */

export const formentiSouthWallId = 'osm-20804300-22dc23d32e279751'
export const calleOrbiWallId = 'osm-19269730-cd36371d1833614f'
// The editions with domestic façade records, each at its slot. c. 1600 has none: no dated depiction or register of 1600
// shows an ordinary house front, so its walls take type façades only (src/facade-types.js).
export const domesticFacadeEditions = ['1500', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']
export const domesticCohorts = /** @type {Record<string, Cohort[]>} */ (/** @type {unknown} */ (data))

const domesticPeriodEdges = /** @type {Record<string, ParcelEdge[]>} */ (/** @type {unknown} */ (periodEdges))
// Parcel edges that no longer face open ground in an edition's tiles (scripts/listed-facade-exposure.mjs).
const retiredEdges = new Set(retirements.retired.flatMap(({ wall, edge, editions }) =>
  editions.map(eraId => [eraId, wall, ...edge].join('/'))))
export const parcel2091WallId = 'osm-4492680980-d07a8da04fae4d6d'
const reservedFrontages = new Set([paradisoHouse.wallId, cannaregioHouse.id, 'osm-19269730-85198f5bbbd31cdc'])

const heldWalls = new Set([
  'osm-19269730-c4878cc25064f2d5', // Calle Gambara court
  'osm-19269730-46761328914815a2', // Accademia proxy spanning two lots
  'osm-18041640-e2969aa41c8d605a', // San Gallo parcel boundary
  'osm-20804210-7fffe6c949b2c3d5', // Ex-Fregnan Lot 2
  'osm-20804210-f6726d0537930a01', // Stucky
  'osm-20804210-9012c7bd7c0d2a73', // Junghans
])
// The Calle Gambara hold covers the 1808 court in 1500–1913. In 1997 and Today the wall takes the pipeline
// height and grades (public/reviews/district-audits/dorsoduro-1997-independent-final.json).
const heldWallEditions = new Map([['osm-19269730-c4878cc25064f2d5', ['1500', 'c1729', '1846', 'c1863', 'c1886', '1913']]])

/** Whether a wall is held in an edition. @param {string} eraId @param {string} id */
export function isHeldWall(eraId, id) {
  return heldWalls.has(id) && (heldWallEditions.get(id)?.includes(eraId) ?? true)
}
/** @type {(SourceId | undefined)[]} */
const periodSources = [undefined, 'domestic-1740-study', 'domestic-1846-plan', 'domestic-1863-plan',
  'domestic-1886-plan', 'domestic-1913-plan', 'domestic-1996-aerial']

const developments = {
  'santelena': { en: 'Building of the Sant’Elena housing district began in 1924.',
    it: 'La costruzione del quartiere residenziale di Sant’Elena iniziò nel 1924.' },
  'santa-marta': { en: 'The Santa Marta housing estates were built from 1924 after demolition of the older quarter.',
    it: 'I quartieri residenziali di Santa Marta furono costruiti dal 1924 dopo la demolizione del precedente abitato.' },
  'sacca-fisola': { en: 'The Sacca Fisola housing estate was built from the 1960s. The early estate ranges here are outside the ex-Fregnan lots.',
    it: 'Il quartiere di Sacca Fisola fu costruito a partire dagli anni Sessanta. I primi corpi residenziali qui considerati sono fuori dai lotti ex Fregnan.' },
}

/** @param {number} edition @param {Cohort} cohort @param {Record<string, unknown>} properties @returns {Facade} */
function inferredFacade(edition, [, , parcel, way, version, precedent, survey], properties) {
  const historic = parcel && edition < 7
  const continuity = edition === 6 && !parcel && !precedent
  const ground = historic
    ? { en: `The 1808 register identifies housing at parcel reference ${parcel}. Its association with this mapped wall and continuity to the selected date are inferred.`,
      it: `Il catasto del 1808 indica l’uso abitativo alla particella ${parcel}. La corrispondenza con questo muro cartografato e la continuità alla data scelta sono inferite.` }
    : { en: `OpenStreetMap way ${way} (v${version}) classifies the footprint as residential.`,
      it: `La geometria OpenStreetMap ${way} (v${version}) classifica la sagoma come residenziale.` }
  /** @type {Facade['value']} */
  const value = edition === 1 ? 'early-modern-house'
    : edition < 6 ? 'nineteenth-century-domestic-frontage'
      : parcel ? 'historic-domestic-frontage' : precedent ? 'residential-block' : 'residential-frontage'
  /** @type {SourceId[]} */
  const sourceIds = [historic ? 'domestic-1808-sommarioni' : 'domestic-osm-use',
    parcel ? (edition >= 6 ? 'domestic-trincanato' : 'domestic-morse') : 'sacca-fisola-housing-photos']
  if (continuity) sourceIds.push('domestic-2025-aerial')
  const period = periodSources[edition]
  if (!historic && parcel) sourceIds.push('domestic-1808-sommarioni')
  if (period) sourceIds.push(period)
  if (edition === 6) sourceIds.push('domestic-1999-aerial')
  const surveyId = survey ?? (edition === 7 && properties.height_source === 'arpav-ctrn-edifici'
    ? properties.height_source_id : undefined)
  const surveyNote = surveyId ? {
    en: `ARPAV CTRN unit ${surveyId} supplies a footprint comparison. Its individual survey date is unresolved.`,
    it: `L’unità CTRN ARPAV ${surveyId} offre un confronto per la sagoma. La data del singolo rilievo resta da accertare.`,
  } : undefined
  if (surveyId) sourceIds.push('domestic-arpav-buildings')
  if (precedent) sourceIds.push(`domestic-${precedent}`)
  if (precedent === 'sacca-fisola') sourceIds.push('domestic-sacca-fisola-street-2011')
  const context = precedent ? developments[precedent] : edition === 1
    ? { en: 'An approximately located house-use entry in the 1740 register supports the inference back to c. 1729.',
      it: 'Una registrazione di uso abitativo localizzata in modo approssimativo nei Catastici del 1740 sostiene l’inferenza per il 1729 circa.' }
    : parcel && !historic
      ? { en: `The 1808 housing entry at parcel reference ${parcel} is spatially consistent with this wall. Its continuity is inferred.`,
        it: `L’uso abitativo registrato nel 1808 alla particella ${parcel} è compatibile con la posizione del muro. La continuità è inferita.` }
      : undefined
  const comparison = parcel || precedent === 'sacca-fisola' ? undefined : {
    en: 'The regular openings use Sacca Fisola as a comparison. The photographs show housing there.',
    it: 'Le aperture regolari prendono a confronto gli edifici di Sacca Fisola, documentati dalle fotografie.',
  }
  const aerial = edition === 6 ? {
    en: 'Nearby AIMA flight-index samples date to August 1996. The local exposure date in the mosaic remains unresolved. The 1999 CIRCE flight provides district context. The exact September 1997 appearance remains unknown.',
    it: 'I fotogrammi AIMA indicizzati nelle vicinanze risalgono all’agosto 1996. La data di ripresa locale nel mosaico resta da accertare. Il volo CIRCE del 1999 documenta il contesto del quartiere. L’aspetto esatto nel settembre 1997 resta da verificare.',
  } : undefined
  const date = continuity ? {
    en: 'Recurring roof outlines in the AIMA mosaic and the 30 March 2025 image support continuity of the mapped range. Residential use in 1997 is inferred from the current classification.',
    it: 'I profili delle coperture ricorrenti nel mosaico AIMA e nella ripresa del 30 marzo 2025 sostengono la continuità del corpo cartografato. L’uso abitativo nel 1997 è dedotto dalla classificazione attuale.',
  } : !parcel && !precedent ? {
    en: 'The footprint’s construction date is unverified.',
    it: 'La data di costruzione dell’edificio resta da verificare.',
  } : undefined
  return {
    value, grade: 'C', sourceIds,
    note: {
      en: [ground.en, context?.en, comparison?.en, aerial?.en, surveyNote?.en, date?.en, 'The layout and openings are illustrative. Storey count and individual elevations remain unverified.'].filter(Boolean).join(' '),
      it: [ground.it, context?.it, comparison?.it, aerial?.it, surveyNote?.it, date?.it, 'La disposizione e le aperture sono indicative. Restano da verificare il numero di piani e i singoli prospetti.'].filter(Boolean).join(' '),
    },
  }
}

/** @param {number} edition @param {ParcelEdge[]} edges @returns {Facade} */
function parcelFacade(edition, edges) {
  const parcels = [...new Set(edges.map(([, parcel]) => parcel))]
  const reference = parcels.join(', ')
  return {
    value: edition >= 5 ? 'historic-domestic-frontage' : 'nineteenth-century-domestic-frontage',
    grade: 'C',
    sourceIds: ['domestic-1808-sommarioni', periodSources[edition], 'domestic-morse', 'period-appearance-plan'],
    note: {
      en: `The 1808 Sommarioni records housing at parcel reference ${reference}. Its boundary aligns with an exterior edge of the atlas wall. Housing continuity to this edition is inferred. The model places illustrative windows along the matched edge. Window positions, storey count, height and finishes at this date remain unverified.`,
      it: `I Sommarioni del 1808 registrano l’uso abitativo alla particella di riferimento ${reference}. Il confine corrisponde a un tratto esterno del muro dell’atlante. La continuità dell’uso abitativo fino alla data rappresentata è ipotizzata. Il modello dispone finestre indicative lungo il tratto corrispondente. Restano da verificare la posizione delle aperture, il numero di piani, l’altezza e le finiture a questa data.`,
    },
  }
}

/** @param {number} edition @returns {Facade} */
function parcel2091Facade(edition) {
  const late = edition === 6
  /** @type {SourceId[]} */
  const sourceIds = ['domestic-1808-sommarioni', 'domestic-2091-austrian-cadastre', periodSources[edition]]
  if (late) sourceIds.push('domestic-1999-aerial')
  const context = late ? {
    en: 'A narrow trace in the AIMA mosaic follows the lane. The local flight index points to August 1996, and the mosaic exposure date remains unresolved. The August 1999 CIRCE preview supplies neighbourhood context. Continuity to September 1997 is inferred.',
    it: 'Una traccia stretta nel mosaico AIMA segue il percorso della calle. L’indice di volo locale rimanda all’agosto 1996 e la data di ripresa nel mosaico resta da accertare. L’anteprima CIRCE dell’agosto 1999 documenta il contesto del quartiere. La continuità fino al settembre 1997 è ipotizzata.',
  } : {
    en: 'The selected plan shows the surrounding district at a broader scale. Continuity to this edition is inferred.',
    it: 'La pianta dell’edizione mostra il quartiere a una scala più ampia. La continuità fino alla data rappresentata è ipotizzata.',
  }
  return {
    value: edition >= 5 ? 'historic-domestic-frontage' : 'nineteenth-century-domestic-frontage',
    grade: 'C',
    sourceIds,
    note: {
      en: `The 1808 Sommarioni record a rental house and shop at parcel 2091. The cadastral maps support a west face onto Ramo Calle de Mezo. ${context.en} The model places illustrative windows only along this lane face. The individual openings, storeys, height and finishes remain unverified.`,
      it: `I Sommarioni del 1808 registrano una casa e una bottega in affitto alla particella 2091. Le mappe catastali documentano un fronte occidentale su Ramo Calle de Mezo. ${context.it} Il modello dispone finestre indicative soltanto sul fronte lungo la calle. Restano da verificare le singole aperture, il numero di piani, l’altezza e le finiture.`,
    },
  }
}

/** @param {number} edition @param {string} id @param {boolean} [keepRetired] */
export function domesticParcelFacade(edition, id, keepRetired = false) {
  const eraId = /** @type {string} */ (editionAtSlot(edition))
  const edges = Object.hasOwn(domesticPeriodEdges, id)
    ? domesticPeriodEdges[id].filter(([mask, , ...edge]) => mask & (1 << editionBit(eraId)) &&
      (keepRetired || !retiredEdges.has([eraId, id, ...edge].join('/'))))
    : undefined
  if (!edges?.length) return
  // The sole registered edge of parcel 2091 fronts a documented narrow lane.
  if (id === parcel2091WallId && edges.length === 1)
    return { facade: parcel2091Facade(edition), parcelEdges: edges, narrowLaneEdge: edges[0] }
  return { facade: parcelFacade(edition, edges), parcelEdges: edges }
}

/** @param {string} eraId @param {ParcelEdge[]} [edges] */
export function parcelFrontageRequiresHit(eraId, edges) {
  return eraId === '1846' && edges?.some(([, parcel]) => ['11920', '14822', '12813'].includes(parcel))
}

/**
 * Use the same dated wall identity for the normal draw and its evidence card.
 * @param {string} eraId
 * @param {Record<string, unknown>} properties
 * @param {boolean} [keepRetired] Include parcel edges retired since the tiles were baked.
 * @returns {DomesticFacade | undefined}
 */
export function domesticFacadeFor(eraId, properties, keepRetired = false) {
  const edition = domesticFacadeEditions.includes(eraId) ? editionSlot(eraId) : -1
  const { building_id: id, tier, height, base, first, last, height_source: source } = properties
  if (edition < 0 || tier !== 'wall' || base !== 0 || typeof id !== 'string' || typeof height !== 'number' ||
      !Number.isFinite(height) || height < 5 || height > 24 || !isEditionSlot(first) ||
      !isEditionSlot(last) || edition < Number(first) || edition > Number(last) ||
      isHeldWall(eraId, id) || isRialtoNonHouse(id) || appearanceFieldsFor(eraId, id).length ||
      !((modernStockSources.includes(String(source)) && id.startsWith('osm-')) ||
        (source === surveySource && id.startsWith('ctrn-')))) return

  if (height >= 5.5 && eraId === 'today' && giudeccaFacadeWall(properties)) return { variant: 'giudecca' }
  const evidence = featureEvidence(eraId, id)
  if (!evidence && eraId === 'c1863' && height >= 5.5 && id === cannaregioHouse.id) return { variant: 'historic', canalHouse: cannaregioHouse }
  if (edition >= 2 && edition <= 6) {
    if (edition <= 5 && reservedFrontages.has(id)) return
    // The audit grades the whole proxy. A localized edge can add a
    // comparison where the audit corroborates the block position.
    const blockLocated = evidence?.ordinaryReview && evidence.attributes.position.grade === 'C' &&
      evidence.attributes.appearance.grade === 'D'
    const parcel = (!evidence || blockLocated) && domesticParcelFacade(edition, id, keepRetired)
    if (parcel) return { variant: 'historic', ...parcel }
  }
  if (height < 5.5 || evidence) return
  if (edition < 2 && !Object.hasOwn(properties, 'ordinary_review') && !isRialtoFacadeWall(properties, edition)) {
    const earlyDomestic = earlyDomesticFacade(eraId, id, true, properties.facade_id === id)
    if (earlyDomestic) return { ...earlyDomestic, facade: earlyDomestic.appearance.facade }
  }
  if (Object.hasOwn(domesticCohorts, id)) {
    const cohort = domesticCohorts[id].find(([, mask]) => mask & (1 << editionBit(eraId)))
    if (cohort) return { variant: cohort[2] ? 'historic' : 'block', facade: inferredFacade(edition, cohort, properties) }
  }
  if (Object.hasOwn(rialtoFacadeEditions, eraId) && isRialtoFacadeWall(properties, edition)) return { variant: 'rialto' }
}

/** Whole-wall review colours cover the legacy and early cohorts. Parcel edges are scoped within their wall pick.
 * @param {string} eraId
 */
export function domesticIdsFor(eraId) {
  const edition = domesticFacadeEditions.includes(eraId) ? editionSlot(eraId) : -1
  if (edition < 0) return []
  const active = Object.keys(domesticCohorts).filter(id =>
    domesticCohorts[id].some(([, mask]) => mask & (1 << editionBit(eraId))))
  return [...new Set([...active, ...earlyDomesticIds(eraId)])].filter(id =>
    !isHeldWall(eraId, id) && !isRialtoNonHouse(id) &&
    !(edition >= 2 && edition <= 5 && reservedFrontages.has(id)) &&
    !appearanceFieldsFor(eraId, id).length && !featureEvidence(eraId, id))
}

/**
 * The same exact identities tint the stock extrusion before detail fades in.
 * @param {string} eraId
 * @param {import('maplibre-gl').DataDrivenPropertyValueSpecification<string>} fallback
 * @returns {import('maplibre-gl').DataDrivenPropertyValueSpecification<string>}
 */
export function domesticWallPaint(eraId, fallback) {
  const edition = domesticFacadeEditions.includes(eraId) ? editionSlot(eraId) : -1
  const listed = earlyDomesticIds(eraId)
  if (!listed.length) return fallback
  const eligible = new Set(domesticIdsFor(eraId))
  const ids = listed.filter(id => eligible.has(id))
  if (!ids.length) return fallback
  const colours = Object.fromEntries(ids.map(id => [id, earlyDomesticColour(eraId, id)]))
  const previous = /** @type {string | import('maplibre-gl').ExpressionSpecification} */ (fallback)
  const { west, south, east, north } = rialtoFacadeBounds
  return ['case', ['all',
    ['!', ['has', 'ordinary_review']], ['==', ['get', 'tier'], 'wall'], ['==', ['get', 'base'], 0],
    ['>=', ['get', 'height'], 5.5], ['<=', ['get', 'height'], 24],
    ['<=', ['get', 'first'], edition], ['>=', ['get', 'last'], edition],
    ['in', ['get', 'first'], ['literal', editionTable.map(({ slot }) => slot)]], ['in', ['get', 'last'], ['literal', editionTable.map(({ slot }) => slot)]],
    ['!', ['all', ['>=', ['number', ['get', 'building_lon'], 0], west], ['<=', ['number', ['get', 'building_lon'], 0], east],
      ['>=', ['number', ['get', 'building_lat'], 0], south], ['<=', ['number', ['get', 'building_lat'], 0], north]]],
    ['any',
      ['all', ['in', ['get', 'height_source'], ['literal', modernStockSources]], ['==', ['slice', ['get', 'building_id'], 0, 4], 'osm-']],
      ['all', ['==', ['get', 'height_source'], surveySource], ['==', ['slice', ['get', 'building_id'], 0, 5], 'ctrn-']],
    ],
  ], ['coalesce', ['get', ['get', 'building_id'], ['literal', colours]], previous], previous]
}
