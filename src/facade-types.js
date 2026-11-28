import data from '../data/facade-types.json' with { type: 'json' }
import sanPolo1913Audit from '../public/reviews/district-audits/san-polo-1913.json' with { type: 'json' }
import santaCroce1913Audit from '../public/reviews/district-audits/santa-croce-1913.json' with { type: 'json' }
import { bovolo } from './bovolo.js'
import { cannaregioHouse } from './cannaregio-c1863-facade.js'
import { botera1500Appearance, featureEvidence } from './city-evidence.js'
import { cannaregioTypeFacadeIds } from './cannaregio-today-evidence.js'
import { domesticFacadeEditions, domesticFacadeFor, isHeldWall } from './domestic-facades.js'
import { evidenceCards } from './evidence-cards/index.js'
import { giudecca1913Disposition } from './giudecca-1913-audit.js'
import { giustinianRecanatiGate } from './giustinian-recanati-1913.js'
import { grassiGardenDisposition } from './grassi-garden-1913.js'
import { appearanceFieldsFor } from './period-materials.js'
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
/** @typedef {'tiles' | 'height'} TypeBasis */

/** @type {FacadeType[]} */
export const facadeTypeIds = ['casa', 'casa-a-schiera', 'palazzetto', 'palazzo', 'institutional', 'industrial']
export const facadeTypeEditions = /** @type {Record<string, number>} */ (data.editions)
export const facadeTypeSources = data.sources
const rules = /** @type {Record<string, Record<FacadeType, FacadeRule>>} */ (/** @type {unknown} */ (data.rules))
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
  return Object.hasOwn(rules, eraId) && Object.hasOwn(rules[eraId], type)
    ? rules[eraId][/** @type {FacadeType} */ (type)] : undefined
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

/** @param {Record<string, unknown>} properties @returns {{type: FacadeType, basis: TypeBasis}} */
export function facadeTypeFor(properties) {
  const assigned = properties.facade_type
  if (typeof assigned === 'string' && facadeTypeIds.includes(/** @type {FacadeType} */ (assigned))) {
    return { type: /** @type {FacadeType} */ (assigned), basis: 'tiles' }
  }
  return { type: inferFacadeType(properties), basis: 'height' }
}

/**
 * Ordinary walls without an individual record take a generated type façade. Listed domestic
 * façades, exact appearance records, audited walls and landmarks keep their own treatment.
 * @param {string} eraId @param {Record<string, unknown>} properties
 */
export function typeFacadeEligible(eraId, properties) {
  // Edition slots follow the city bake, not the key order of the rule data.
  const edition = Object.hasOwn(facadeTypeEditions, eraId) ? domesticFacadeEditions.indexOf(eraId) : -1
  const { building_id: id, tier, base, height, first, last, height_source: source } = properties
  return edition >= 0 && tier === 'wall' && base === 0 && typeof id === 'string' &&
    typeof height === 'number' && Number.isFinite(height) && height > 0 &&
    (height <= houseHeightLimit || facadeTypeIds.includes(/** @type {FacadeType} */ (properties.facade_type))) &&
    Number.isInteger(first) && Number.isInteger(last) && Number(first) <= edition && edition <= Number(last) &&
    ordinarySources.includes(String(source)) && properties.facade_type !== noFacade && !Object.hasOwn(properties, 'landmark_anchor') &&
    !Object.hasOwn(properties, 'ordinary_review') && !isRialtoNonHouse(id) && !bespokeFrontages.has(eraId + '/' + id) &&
    !isHeldWall(eraId, id) && !giudecca1913Disposition(eraId, id) && !grassiGardenDisposition(eraId, id) &&
    !appearanceFieldsFor(eraId, id).length && (!featureEvidence(eraId, id) || cannaregioTypeFacadeIds.has(id)) &&
    !domesticFacadeFor(eraId, properties)
}

const basisNotes = {
  tiles: { en: 'The city tiles assign this type.', it: 'Le tessere della città assegnano questo tipo.' },
  height: { en: 'The type is inferred from the wall height.', it: 'Il tipo è dedotto dall’altezza del muro.' },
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
  return {
    value: type, grade: rule.grade,
    sourceIds: /** @type {import('./period-materials.js').SourceId[]} */ ([...rule.sourceIds, ...trim]),
    note: {
      en: `${note.en} ${basisNotes[basis].en} Storey heights, window rhythm, doors and stone trim follow the type rule for this date. The dimensions are illustrative, and the elevation of this building remains unverified.`,
      it: `${note.it} ${basisNotes[basis].it} Altezze dei piani, ritmo delle finestre, porte e cornici in pietra seguono la regola del tipo per questa data. Le misure sono indicative e il prospetto di questo edificio resta da verificare.`,
    },
  }
}

/** Some types alternate window-group arches between walls. The choice is stable for a footprint ID.
 * @param {Arch | Arch[]} arch @param {string} id @returns {Arch} */
export function archFor(arch, id) {
  if (!Array.isArray(arch)) return arch
  let hash = 2166136261
  for (let i = 0; i < id.length; i++) hash = Math.imul(hash ^ id.charCodeAt(i), 16777619)
  return arch[(hash >>> 0) % arch.length]
}
