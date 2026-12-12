import data from '../research/data/facade-types.json' with { type: 'json' }
import arsenale from '../research/data/district-work/castello-arsenale-precinct.json' with { type: 'json' }
import sanPolo1913Audit from '../public/reviews/district-audits/san-polo-1913.json' with { type: 'json' }
import santaCroce1913Audit from '../public/reviews/district-audits/santa-croce-1913.json' with { type: 'json' }
import { bovolo } from './bovolo.js'
import { cannaregioHouse } from './cannaregio-c1863-facade.js'
import { botera1500Appearance, featureEvidence } from './city-evidence.js'
import { cannaregioTypeFacadeIds } from './cannaregio-today-evidence.js'
import { domesticFacadeFor, isHeldWall } from './domestic-facades.js'
import { editionSlot, isEditionSlot } from './evidence-editions.js'
import { evidenceCards } from './evidence-cards/index.js'
import { addReference, bilingual } from './evidence-sources.js'
import { giudecca1913Disposition } from './giudecca-1913-audit.js'
import { giustinianRecanatiGate } from './giustinian-recanati-1913.js'
import { grassiGardenDisposition } from './grassi-garden-1913.js'
import { appearanceFieldsFor, periodAppearanceSources } from './period-materials.js'
import { isRialtoNonHouse } from './rialto-ordinary-finishes.js'
import { sanLucaFrontage } from './san-luca-frontage.js'
import { santaCroceFrontage } from './santa-croce-c1729-frontage.js'
import { noFacade, ordinarySources } from './stock-sources.js'

/** @typedef {'casa' | 'casa-a-schiera' | 'palazzetto' | 'palazzo' | 'institutional' | 'industrial'} FacadeType */
/** @typedef {'flat' | 'round' | 'pointed'} Arch */
/** @typedef {{width: number, height: number, arch: Arch}} Opening */
/** @typedef {{ground: number, nobile: number, storey: number, window: Opening, rhythm: number, groundWindows: boolean,
 *   polifora: null | {lights: number, width: number, height: number, arch: Arch | Arch[]},
 *   door: Opening & {every: number}, stringCourses: boolean,
 *   trim: {material: keyof typeof data.trimMaterials, firstYear: number, width: number},
 *   grade: 'C', sourceIds: (keyof typeof data.sources)[]}} FacadeRule */
/** @typedef {'arsenale-1808' | 'arsenale-parcel' | 'arsenale-block' | 'arsenale-footprint' | 'arsenale-basin' | 'arsenale-shed'} ArsenaleBasis */
/** @typedef {'tiles' | 'height' | ArsenaleBasis} TypeBasis */

/** @type {FacadeType[]} */
export const facadeTypeIds = ['casa', 'casa-a-schiera', 'palazzetto', 'palazzo', 'institutional', 'industrial']
export const facadeTypeEditions = /** @type {Record<string, number>} */ (data.editions)
export const facadeTypeSources = data.sources
const rules = /** @type {Record<string, Record<FacadeType, FacadeRule>>} */ (/** @type {unknown} */ (data.rules))
// c. 1600 builds its houses from the 1500 types, the types of its appearance profile (research/data/period-appearance.json).
/** @type {Record<string, string>} */
const ruleEditions = { c1600: '1500' }
// A conservative cutoff: above 32 m the shipped ordinary walls are mostly churches and bell towers at
// the 38 m massing cap. A few taller surveyed buildings in Today wait with them until the tiles assign a type.
const houseHeightLimit = 32

// Cards that cover only a roof or chimney leave the wall below its generated façade.
const roofOnlyCards = new Set(['san-polo-dieci-savi-roof', 'santa-croce-ponte-croce-c1729-chimney'])

// Walls with their own evidence card, and frontages modeled or held from dated depictions,
// keep their individual treatment.
const bespokeFrontages = new Set([
  ...evidenceCards.filter(({ id }) => !roofOnlyCards.has(id)).flatMap(({ edition, match }) => [edition].flat().flatMap(era =>
    [match.building ?? match.sample ?? []].flat().map(id => era + '/' + id))),
  ...[bovolo, giustinianRecanatiGate, santaCroceFrontage].map(({ edition, wallId }) => edition + '/' + wallId),
  // The Rio della Pietà frontage is a landmark card. Its mesh module stays out of the reader.
  '1913/osm-19269730-9eeceed61e81c698',
  ...Object.keys(sanLucaFrontage.editions).map(edition => edition + '/' + sanLucaFrontage.wallId),
  'c1863/' + cannaregioHouse.id, '1500/' + botera1500Appearance.wallId,
  // Fixed-sample audit draws with their own cards.
  ...[sanPolo1913Audit, santaCroce1913Audit].flatMap(({ edition, ordinary }) =>
    ordinary.filter(row => 'title' in row).map(row => edition + '/' + row.id)),
])

/** Whether a wall has its own frontage module, card or fixed-sample record. @param {string} eraId @param {string} id */
export function hasBespokeFrontage(eraId, id) {
  return bespokeFrontages.has(eraId + '/' + id)
}

/** @param {string} eraId @param {string} type @returns {FacadeRule | undefined} */
export function facadeTypeRule(eraId, type) {
  const edition = ruleEditions[eraId] ?? eraId
  return Object.hasOwn(rules, edition) && Object.hasOwn(rules[edition], type)
    ? rules[edition][/** @type {FacadeType} */ (type)] : undefined
}

/** Stone trim is drawn only from the material's first supported year. @param {string} eraId @param {FacadeRule} rule */
export function trimWidth(eraId, rule) {
  return facadeTypeEditions[eraId] >= rule.trim.firstYear ? rule.trim.width : 0
}

/**
 * Infer the building type of an ordinary wall from its height. Every tile copy of a building
 * carries the same height, so the type never changes as tiles load or unload.
 * @param {Record<string, unknown>} properties
 * @returns {FacadeType}
 */
export function inferFacadeType(properties) {
  const height = Number(properties.height)
  return height >= 16 ? 'palazzo' : height >= 11 ? 'palazzetto' : 'casa'
}

// The 1997 and Today pipeline gives untagged Arsenale workshops and sheds a house type
// (castello-1997-independent-final.json, bakeCorrections[1]), and in 1846–1913 the parcel pipeline types the 1808
// Arsenale parcels from their area and shape (castello-1846-independent-final-recheck-i3.json). A wall inside the 1808
// register's Arsenale precinct, or a named Arsenale shed, takes the industrial type (research/data/district-work/castello-arsenale-precinct.json).
const houseTypes = new Set(['casa', 'casa-a-schiera', 'palazzetto', 'palazzo'])
const arsenalePolygons = arsenale.precinct.geometry.coordinates
const arsenaleSheds = new Set(arsenale.sheds.map(({ id }) => id))
// Walls whose anchor lies outside the precinct, decided one by one from their footprint or the 1808 basin they stand on.
// Each carries its own sources and the note that explains its decision.
/** @typedef {{basis: ArsenaleBasis, sourceIds: string[], note: {en: string, it: string}}} ListedWall */
/** @type {Map<string, ListedWall>} */
const arsenaleListed = new Map([
  ...arsenale.footprintWalls.map(({ id, ...wall }) => /** @type {[string, ListedWall]} */ ([id, { ...wall, basis: 'arsenale-footprint' }])),
  ...arsenale.basinWalls.map(({ id, ...wall }) => /** @type {[string, ListedWall]} */ ([id, { ...wall, basis: 'arsenale-basin' }])),
])

// Walls the record leaves open keep the house type the tiles assign, but no checkable source gives their use, so that
// type is only the pipeline's fallback and their appearance is a placeholder (castello-1997-independent-final-recheck-i3.json).
export const arsenaleOpenIds = arsenale.open.flatMap(({ ids }) => ids ?? [])
const arsenaleOpen = new Set(arsenaleOpenIds)
export const arsenaleEditions = arsenale.editions
export const arsenaleModernSources = arsenale.heightSources
const openNote = {
  en: ' No checkable source gives this building’s use. It stands beside the Arsenale on ground that the record of the Arsenale precinct leaves open, so the house type is only the pipeline’s fallback and the appearance is a placeholder (D).',
  it: ' Nessuna fonte verificabile indica l’uso di questo edificio. Sorge accanto all’Arsenale, su un terreno che il record del recinto dell’Arsenale lascia aperto, perciò il tipo abitativo è solo il ripiego della pipeline e l’aspetto è provvisorio (D).',
}

/** Whether a 1997 or Today pipeline wall is one the Arsenale record leaves open. @param {Record<string, unknown>} properties */
function arsenaleOpenWall(properties) {
  return arsenale.heightSources.includes(String(properties.height_source)) && arsenaleOpen.has(String(properties.building_id))
}

/** @param {number[][]} ring @param {number} x @param {number} y */
function inRing(ring, x, y) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

/** Inside the outer ring and outside every hole, such as the 1808 basin. @param {number[][][]} polygon @param {number} x @param {number} y */
function inPolygon([outer, ...holes], x, y) {
  return inRing(outer, x, y) && !holes.some(hole => inRing(hole, x, y))
}

/** Why a pipeline wall is an Arsenale workshop, if it is one. @param {Record<string, unknown>} properties
 * @returns {ArsenaleBasis | undefined} */
export function arsenaleBasis(properties) {
  const { building_id: id, building_lon: x, building_lat: y, height_source: source } = properties
  const inside = typeof x === 'number' && typeof y === 'number' && arsenalePolygons.some(polygon => inPolygon(polygon, x, y))
  // 1846–1913: an 1808 parcel volume of the precinct, which the parcel pipeline types from its area and shape.
  if (arsenale.parcelHeightSources.includes(String(source))) return inside ? 'arsenale-parcel' : undefined
  // 1500 and c. 1729: a roof unit carried back from an 1808 parcel of the precinct, which takes that parcel's type.
  if (arsenale.blockHeightSources.includes(String(source))) return inside ? 'arsenale-block' : undefined
  if (!arsenale.heightSources.includes(String(source))) return undefined
  if (arsenaleSheds.has(String(id))) return 'arsenale-shed'
  const listed = arsenaleListed.get(String(id))
  if (listed) return listed.basis
  return inside ? 'arsenale-1808' : undefined
}

/** @param {Record<string, unknown>} properties @returns {{type: FacadeType, basis: TypeBasis}} */
export function facadeTypeFor(properties) {
  const assigned = properties.facade_type
  /** @type {{type: FacadeType, basis: TypeBasis}} */
  const resolved = typeof assigned === 'string' && facadeTypeIds.includes(/** @type {FacadeType} */ (assigned))
    ? { type: /** @type {FacadeType} */ (assigned), basis: 'tiles' } : { type: inferFacadeType(properties), basis: 'height' }
  const arsenaleWorkshop = resolved.basis === 'tiles' && houseTypes.has(resolved.type) ? arsenaleBasis(properties) : undefined
  return arsenaleWorkshop ? { type: 'industrial', basis: arsenaleWorkshop } : resolved
}

/**
 * Ordinary walls without an individual record take a generated type façade. Listed domestic
 * façades, exact appearance records, audited walls and landmarks keep their own treatment.
 * @param {string} eraId @param {Record<string, unknown>} properties
 */
export function typeFacadeEligible(eraId, properties) {
  // Edition slots follow the city bake, not the key order of the rule data.
  const edition = Object.hasOwn(facadeTypeEditions, eraId) ? editionSlot(eraId) : -1
  const { building_id: id, tier, base, height, first, last, height_source: source } = properties
  return edition >= 0 && tier === 'wall' && base === 0 && typeof id === 'string' &&
    typeof height === 'number' && Number.isFinite(height) && height > 0 &&
    (height <= houseHeightLimit || facadeTypeIds.includes(/** @type {FacadeType} */ (properties.facade_type))) &&
    isEditionSlot(first) && isEditionSlot(last) && Number(first) <= edition && edition <= Number(last) &&
    ordinarySources.includes(String(source)) && properties.facade_type !== noFacade && !Object.hasOwn(properties, 'landmark_anchor') &&
    !Object.hasOwn(properties, 'ordinary_review') && !isRialtoNonHouse(id) && !bespokeFrontages.has(eraId + '/' + id) &&
    !isHeldWall(eraId, id) && !giudecca1913Disposition(eraId, id) && !grassiGardenDisposition(eraId, id) &&
    !appearanceFieldsFor(eraId, id).length && (!featureEvidence(eraId, id) || cannaregioTypeFacadeIds.has(id)) &&
    !domesticFacadeFor(eraId, properties)
}

const basisNotes = {
  tiles: { en: 'The city tiles assign this type.', it: 'Le tessere della città assegnano questo tipo.' },
  height: { en: 'The type is inferred from the wall height.', it: 'Il tipo è dedotto dall’altezza del muro.' },
  'arsenale-1808': {
    en: 'The city tiles give this wall a house type, the pipeline’s fallback when it finds no usable OpenStreetMap class for the outline as a whole. Its anchor lies inside the Arsenale precinct of the 1808 register (the parcels its map labels “Cantieri”, “Cantieri dell’Arsenale”, “Arsenale” and “Fabrica de’ Cordami”, and the Arsenale entry, Sommarioni reg. 6bis, p. 213), so it takes the industrial type.',
    it: 'Le tessere della città assegnano a questo muro un tipo abitativo, il ripiego della pipeline quando non trova alcuna classe utilizzabile di OpenStreetMap per la sagoma nel suo insieme. Il suo punto di riferimento ricade nel recinto dell’Arsenale del catasto del 1808 (le particelle che la mappa indica come «Cantieri», «Cantieri dell’Arsenale», «Arsenale» e «Fabrica de’ Cordami» e la voce Arsenale, Sommarioni reg. 6bis, p. 213), perciò ha il tipo industriale.',
  },
  'arsenale-footprint': {
    en: 'The city tiles give this wall a house type, the pipeline’s fallback when it finds no usable OpenStreetMap class for the outline as a whole. Its anchor lies just outside the Arsenale precinct of the 1808 register, but most of its footprint lies inside it (the parcels its map labels “Cantieri”, “Cantieri dell’Arsenale”, “Arsenale” and “Fabrica de’ Cordami”, and the Arsenale entry, Sommarioni reg. 6bis, p. 213), so it takes the industrial type.',
    it: 'Le tessere della città assegnano a questo muro un tipo abitativo, il ripiego della pipeline quando non trova alcuna classe utilizzabile di OpenStreetMap per la sagoma nel suo insieme. Il suo punto di riferimento cade appena fuori dal recinto dell’Arsenale del catasto del 1808, ma la maggior parte della sua impronta vi ricade (le particelle che la mappa indica come «Cantieri», «Cantieri dell’Arsenale», «Arsenale» e «Fabrica de’ Cordami» e la voce Arsenale, Sommarioni reg. 6bis, p. 213), perciò ha il tipo industriale.',
  },
  'arsenale-basin': {
    en: 'The city tiles give this wall a house type, the pipeline’s fallback when it finds no usable OpenStreetMap class for the outline as a whole. Its anchor lies on the basin that the 1808 register maps as water of the state shipyards (the “Cantieri” water, geometry 15800) and OpenStreetMap maps as the Arsenale’s military harbour, the Darsena Arsenale Vecchio. OpenStreetMap maps the wall as a building over that water, not a vessel, so it takes the industrial type.',
    it: 'Le tessere della città assegnano a questo muro un tipo abitativo, il ripiego della pipeline quando non trova alcuna classe utilizzabile di OpenStreetMap per la sagoma nel suo insieme. Il suo punto di riferimento ricade sulla darsena che il catasto del 1808 registra come acqua dei cantieri dello Stato (l’acqua «Cantieri», geometria 15800) e OpenStreetMap come porto militare dell’Arsenale, la Darsena Arsenale Vecchio. OpenStreetMap registra il muro come edificio su quell’acqua, non come imbarcazione, perciò ha il tipo industriale.',
  },
  'arsenale-parcel': {
    en: 'The parcel pipeline gives this 1808 parcel a house type inferred from its area, shape, eaves and frontage. Its anchor lies inside the Arsenale precinct of the 1808 register (the parcels its map labels “Cantieri”, “Cantieri dell’Arsenale”, “Arsenale” and “Fabrica de’ Cordami”, and the Arsenale entry, Sommarioni reg. 6bis, p. 213), so it takes the industrial type.',
    it: 'La pipeline delle particelle assegna a questa particella del 1808 un tipo abitativo desunto da superficie, forma, gronda e fronte. Il suo punto di riferimento ricade nel recinto dell’Arsenale del catasto del 1808 (le particelle che la mappa indica come «Cantieri», «Cantieri dell’Arsenale», «Arsenale» e «Fabrica de’ Cordami» e la voce Arsenale, Sommarioni reg. 6bis, p. 213), perciò ha il tipo industriale.',
  },
  'arsenale-block': {
    en: 'The block export gives this roof unit, carried back from the 1808 cadastre, the house type of its 1808 parcel, inferred from that parcel’s area, shape, eaves and frontage. Its anchor lies inside the Arsenale precinct of the 1808 register (the parcels its map labels “Cantieri”, “Cantieri dell’Arsenale”, “Arsenale” and “Fabrica de’ Cordami”, and the Arsenale entry, Sommarioni reg. 6bis, p. 213), so it takes the industrial type. The precinct is that of 1808. Whether this building already belonged to the shipyards at this date is not established.',
    it: 'L’esportazione degli isolati assegna a questa unità di tetto, riportata indietro dal catasto del 1808, il tipo abitativo della sua particella del 1808, desunto da superficie, forma, gronda e fronte di quella particella. Il suo punto di riferimento ricade nel recinto dell’Arsenale del catasto del 1808 (le particelle che la mappa indica come «Cantieri», «Cantieri dell’Arsenale», «Arsenale» e «Fabrica de’ Cordami» e la voce Arsenale, Sommarioni reg. 6bis, p. 213), perciò ha il tipo industriale. Il recinto è quello del 1808: non è accertato che l’edificio appartenesse già ai cantieri a questa data.',
  },
  'arsenale-shed': {
    en: 'The city tiles give this wall a house type, the pipeline’s fallback when it finds no usable OpenStreetMap class for the outline as a whole. It is the Arsenale’s Lamierini shed (OpenStreetMap way 138801197), which a published account of its 1996–1997 conversion describes as brick workshop sheds, so it takes the industrial type.',
    it: 'Le tessere della città assegnano a questo muro un tipo abitativo, il ripiego della pipeline quando non trova alcuna classe utilizzabile di OpenStreetMap per la sagoma nel suo insieme. È il capannone Lamierini dell’Arsenale (OpenStreetMap, way 138801197), che un resoconto pubblicato del recupero del 1996–1997 descrive come capannoni in laterizio per officine, perciò ha il tipo industriale.',
  },
}
/** @type {Partial<Record<TypeBasis, import('./period-materials.js').SourceId[]>>} */
const basisSources = {
  'arsenale-1808': [/** @type {import('./period-materials.js').SourceId} */ (arsenale.precinct.sourceId)],
  'arsenale-parcel': [/** @type {import('./period-materials.js').SourceId} */ (arsenale.precinct.sourceId)],
  'arsenale-block': [/** @type {import('./period-materials.js').SourceId} */ (arsenale.precinct.sourceId)],
  'arsenale-shed': arsenale.sheds.map(({ sourceId }) => /** @type {import('./period-materials.js').SourceId} */ (sourceId)),
}

/**
 * The generated façade as an appearance field for the inspector.
 * @param {string} eraId @param {Record<string, unknown>} properties
 */
export function typeFacadeFor(eraId, properties) {
  if (!typeFacadeEligible(eraId, properties)) return undefined
  const { type, basis } = facadeTypeFor(properties)
  const rule = /** @type {FacadeRule} */ (facadeTypeRule(eraId, type))
  const { note } = data.types[type]
  const trim = trimWidth(eraId, rule) ? data.trimMaterials[rule.trim.material].sourceIds : []
  const listed = arsenaleListed.get(String(properties.building_id))
  const wall = listed?.basis === basis ? listed : undefined
  const open = basis === 'tiles' && arsenaleOpenWall(properties)
  const own = { en: wall ? ' ' + wall.note.en : open ? openNote.en : '', it: wall ? ' ' + wall.note.it : open ? openNote.it : '' }
  return {
    value: type, grade: /** @type {'C' | 'D'} */ (open ? 'D' : rule.grade),
    sourceIds: /** @type {import('./period-materials.js').SourceId[]} */ ([...rule.sourceIds, ...trim, ...wall?.sourceIds ?? basisSources[basis] ?? []]),
    note: {
      en: `${note.en} ${basisNotes[basis].en}${own.en} Storey heights, window rhythm, doors and stone trim follow the type rule for this date. The dimensions are illustrative, and the elevation of this building remains unverified.`,
      it: `${note.it} ${basisNotes[basis].it}${own.it} Altezze dei piani, ritmo delle finestre, porte e cornici in pietra seguono la regola del tipo per questa data. Le misure sono indicative e il prospetto di questo edificio resta da verificare.`,
    },
  }
}

/**
 * A wall retyped as an Arsenale workshop grades its appearance on the type's sources, not on the domestic typology
 * study that its 1997 evidence key cites (castello-1997-independent-final-recheck-2.json, followUps[1]).
 * @template {{sourceIds: string[], grade: string, note: {en: string, it: string}}} A
 * @param {string} eraId @param {Record<string, unknown>} properties @param {A} attribute @returns {A}
 */
export function typeAppearanceAttribute(eraId, properties, attribute) {
  const facade = typeFacadeFor(eraId, properties)
  // A wall the Arsenale record leaves open grades its appearance as a placeholder, as its façade row does.
  if (facade?.grade === 'D') return { ...attribute, grade: 'D', note: bilingual(attribute.note.en + openNote.en, attribute.note.it + openNote.it) }
  const { basis } = facadeTypeFor(properties)
  if (!facade || !basis.startsWith('arsenale-')) return attribute
  // The grade rows cite from the evidence registry, as the pipeline's own references do (pipeline-evidence.js).
  const sourceIds = facade.sourceIds.map(id => {
    const { title, url } = periodAppearanceSources[id]
    return addReference(id, title.en, '', url, { title: bilingual(title.en, title.it) })
  })
  // A parcel wall's note gives the parcel pipeline's house typing, so it also gives the precinct's reason for the workshop.
  const note = basis === 'arsenale-parcel'
    ? bilingual(`${attribute.note.en} ${basisNotes[basis].en}`, `${attribute.note.it} ${basisNotes[basis].it}`) : attribute.note
  return { ...attribute, sourceIds, note }
}

/** Some types alternate window-group arches between walls. The choice is stable for a footprint ID.
 * @param {Arch | Arch[]} arch @param {string} id @returns {Arch} */
export function archFor(arch, id) {
  if (!Array.isArray(arch)) return arch
  let hash = 2166136261
  for (let i = 0; i < id.length; i++) hash = Math.imul(hash ^ id.charCodeAt(i), 16777619)
  return arch[(hash >>> 0) % arch.length]
}
