import data from '../data/facade-types.json' with { type: 'json' }
import sanPolo1913Audit from '../public/reviews/district-audits/san-polo-1913.json' with { type: 'json' }
import santaCroce1913Audit from '../public/reviews/district-audits/santa-croce-1913.json' with { type: 'json' }
import { bovolo } from './bovolo.js'
import { cannaregioHouse } from './cannaregio-c1863-facade.js'
import { botera1500Appearance, featureEvidence } from './city-evidence.js'
import { domesticFacadeEditions, domesticFacadeFor, heldWalls } from './domestic-facades.js'
import { evidenceCards } from './evidence-cards/index.js'
import { giudecca1913Disposition } from './giudecca-1913-audit.js'
import { giustinianRecanatiGate } from './giustinian-recanati-1913.js'
import { grassiGardenDisposition } from './grassi-garden-1913.js'
import { appearanceFieldsFor } from './period-materials.js'
import { isRialtoNonHouse } from './rialto-ordinary-finishes.js'
import { sanLucaFrontage } from './san-luca-frontage.js'
import { santaCroceFrontage } from './santa-croce-c1729-frontage.js'

/** @typedef {'casa' | 'casa-a-schiera' | 'palazzetto' | 'palazzo' | 'institutional' | 'industrial'} FacadeType */
/** @typedef {'flat' | 'round' | 'pointed'} Arch */
/** @typedef {{width: number, height: number, arch: Arch}} Opening */
/** @typedef {{ground: number, nobile: number, storey: number, window: Opening, rhythm: number, groundWindows: boolean,
 *   polifora: null | {lights: number, width: number, height: number, arch: Arch | Arch[]},
 *   door: Opening & {every: number}, stringCourses: boolean,
 *   trim: {material: keyof typeof data.trimMaterials, firstYear: number, width: number},
 *   grade: 'C', sourceIds: (keyof typeof data.sources)[]}} FacadeRule */
/** @typedef {{area: number, aspect: number}} FootprintMetrics */
/** @typedef {'tiles' | 'footprint' | 'height'} TypeBasis */

/** @type {FacadeType[]} */
export const facadeTypeIds = ['casa', 'casa-a-schiera', 'palazzetto', 'palazzo', 'institutional', 'industrial']
export const facadeTypeEditions = /** @type {Record<string, number>} */ (data.editions)
export const facadeTypeSources = data.sources
const rules = /** @type {Record<string, Record<FacadeType, FacadeRule>>} */ (/** @type {unknown} */ (data.rules))
const ordinarySources = ['atlas-modern-massing', 'arpav-ctrn-edifici']

// Walls with their own evidence card, and frontages modeled or held from dated depictions,
// keep their individual treatment.
const bespokeFrontages = new Set([
  ...evidenceCards.flatMap(({ edition, match }) => [edition].flat().flatMap(era =>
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
 * Area and principal-axis aspect of a footprint in metres, from its outer ring and holes.
 * @param {[number, number][][]} rings @param {number} metresPerUnit
 * @returns {FootprintMetrics}
 */
export function footprintMetrics(rings, metresPerUnit) {
  const [x0, y0] = rings[0][0]
  let area = 0
  let outer = 0
  let sx = 0
  let sy = 0
  let sxx = 0
  let syy = 0
  let sxy = 0
  for (const [index, ring] of rings.entries()) {
    let ringArea = 0
    for (let i = 1; i < ring.length; i++) {
      const ax = (ring[i - 1][0] - x0) * metresPerUnit
      const ay = (ring[i - 1][1] - y0) * metresPerUnit
      const bx = (ring[i][0] - x0) * metresPerUnit
      const by = (ring[i][1] - y0) * metresPerUnit
      const cross = ax * by - bx * ay
      ringArea += cross
      if (index) continue
      sx += (ax + bx) * cross
      sy += (ay + by) * cross
      sxx += (ax * ax + ax * bx + bx * bx) * cross
      syy += (ay * ay + ay * by + by * by) * cross
      sxy += (ax * by + 2 * ax * ay + 2 * bx * by + bx * ay) * cross
    }
    if (!index) outer = ringArea / 2
    area += Math.abs(ringArea / 2) * (index ? -1 : 1)
  }
  if (!outer) return { area: 0, aspect: 1 }
  // Central second moments of the outer ring give the elongation of an equivalent rectangle.
  // Dividing by the signed area makes them independent of the ring's winding.
  const cx = sx / (6 * outer)
  const cy = sy / (6 * outer)
  const ixx = (syy / 12) / outer - cy * cy
  const iyy = (sxx / 12) / outer - cx * cx
  const ixy = (sxy / 24) / outer - cx * cy
  const mean = (ixx + iyy) / 2
  const spread = Math.hypot((ixx - iyy) / 2, ixy)
  const aspect = mean - spread > 0 ? Math.sqrt((mean + spread) / (mean - spread)) : Infinity
  return { area: Math.max(0, area), aspect }
}

/**
 * Infer the building type of an ordinary wall from its height and, where the renderer has it, its footprint.
 * @param {Record<string, unknown>} properties @param {FootprintMetrics} [footprint]
 * @returns {FacadeType}
 */
export function inferFacadeType(properties, footprint) {
  const height = Number(properties.height)
  if (!footprint) return height >= 16 ? 'palazzo' : height >= 11 ? 'palazzetto' : 'casa'
  const { area, aspect } = footprint
  if (area >= 2000 && height < 14) return 'industrial'
  if (area >= 1500) return 'institutional'
  if (area >= 400 && height >= 14.5) return 'palazzo'
  if (area >= 150 && height >= 10.5) return 'palazzetto'
  if (area >= 60 && aspect >= 2.6 && height <= 12) return 'casa-a-schiera'
  return 'casa'
}

/** @param {Record<string, unknown>} properties @param {FootprintMetrics} [footprint]
 * @returns {{type: FacadeType, basis: TypeBasis}} */
export function facadeTypeFor(properties, footprint) {
  const assigned = properties.facade_type
  if (typeof assigned === 'string' && facadeTypeIds.includes(/** @type {FacadeType} */ (assigned))) {
    return { type: /** @type {FacadeType} */ (assigned), basis: 'tiles' }
  }
  return { type: inferFacadeType(properties, footprint), basis: footprint ? 'footprint' : 'height' }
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
    Number.isInteger(first) && Number.isInteger(last) && Number(first) <= edition && edition <= Number(last) &&
    ordinarySources.includes(String(source)) && !Object.hasOwn(properties, 'landmark_anchor') &&
    !Object.hasOwn(properties, 'ordinary_review') && !isRialtoNonHouse(id) && !bespokeFrontages.has(eraId + '/' + id) &&
    !heldWalls.has(id) && !giudecca1913Disposition(eraId, id) && !grassiGardenDisposition(eraId, id) &&
    !appearanceFieldsFor(eraId, id).length && !featureEvidence(eraId, id) && !domesticFacadeFor(eraId, properties)
}

// The scene publishes the types of the façades it currently draws, so the inspector
// reports the same type. A wall without a drawn façade reports its height-based type.
let drawn = { eraId: '', types: /** @type {Map<string, {type: FacadeType, basis: TypeBasis}>} */ (new Map()) }

/** @param {string} eraId @param {Map<string, {type: FacadeType, basis: TypeBasis}>} types */
export function publishFacadeTypes(eraId, types) {
  drawn = { eraId, types }
}

const basisNotes = {
  tiles: { en: 'The city tiles assign this type.', it: 'Le tessere della città assegnano questo tipo.' },
  footprint: { en: 'The type is inferred from the wall height and footprint size.', it: 'Il tipo è dedotto dall’altezza del muro e dalla superficie della sagoma.' },
  height: { en: 'The type is inferred from the wall height.', it: 'Il tipo è dedotto dall’altezza del muro.' },
}

/**
 * The generated façade as an appearance field for the inspector.
 * @param {string} eraId @param {Record<string, unknown>} properties
 */
export function typeFacadeFor(eraId, properties) {
  if (!typeFacadeEligible(eraId, properties)) return undefined
  const { type, basis } = (drawn.eraId === eraId && drawn.types.get(String(properties.building_id))) || facadeTypeFor(properties)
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
