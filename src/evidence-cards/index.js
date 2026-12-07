// Per-building evidence cards, one data module per production area.
// See "Evidence cards" in research/notes/city/city-evidence.md for the schema.
// Area modules hold data only and must not import mesh modules (three or maplibre-gl).
import { evidenceEditionIds } from '../evidence-editions.js'
import cannaregio from './cannaregio.js'
import castello from './castello.js'
import dorsoduro from './dorsoduro.js'
import giudecca from './giudecca.js'
import sanMarco from './san-marco.js'
import sanPolo from './san-polo.js'
import santaCroce from './santa-croce.js'

/** @typedef {{ en: string, it: string }} Localized */
/** @typedef {{ title: Localized, url: string, rights?: Localized, credit?: string }} CardSourceRecord */
/** @typedef {string | CardSourceRecord} CardSource A source record, or the ID of a shared evidence source. */
/** @typedef {'measured' | 'depicted' | 'inferred' | 'placeholder' | 'unresolved'} GradeLabel */
/** @typedef {{ label: Localized, grade: string, gradeLabel?: GradeLabel, note: Localized, sources?: CardSource[] }} Finding */
/**
 * @typedef {{ text: Localized, grade?: string, label?: GradeLabel }
 *   | { paragraphs: Localized }
 *   | { findings: Finding[], nested?: boolean }
 *   | { view: { label: Localized, params: Record<string, string> } }
 *   | { link: { label: Localized, path: string } }} CardBlock
 */
/**
 * @typedef {{
 *   feature?: string, trace?: string, place?: string, sample?: string | string[],
 *   building?: string | string[], facade?: string, tier?: string, base?: number, height?: number,
 *   range?: 'within' | 'exact', flag?: string, heightSource?: string, parcelEdges?: boolean,
 * }} CardMatch
 */
/**
 * @typedef {{
 *   id: string, edition: string | string[], match: CardMatch,
 *   slot: 'card' | 'intro' | 'record' | 'appearance' | 'section' | 'trace' | 'place',
 *   area?: string, title?: Localized, heading?: Localized, recordId?: string, marker?: string, open?: boolean,
 *   blocks?: CardBlock[], sources?: CardSource[], sourcesHeading?: boolean, sourcesDetails?: boolean,
 *   text?: Localized, tileRoofGrade?: boolean, feature?: string, periodRoof?: Localized,
 * }} EvidenceCard
 */

/** @type {Record<string, EvidenceCard[]>} */
const areas = { cannaregio, castello, dorsoduro, giudecca, 'san-marco': sanMarco, 'san-polo': sanPolo, 'santa-croce': santaCroce }

/** @type {EvidenceCard[]} */
export const evidenceCards = Object.entries(areas).flatMap(([area, cards]) => cards.map(card => ({ ...card, area })))

const byId = new Map(evidenceCards.map(card => [card.id, card]))

/** @param {string} id */
export function evidenceCard(id) {
  return byId.get(id)
}

/**
 * Select the cards in one slot that apply to a picked feature, in registry order.
 * @param {EvidenceCard['slot']} slot
 * @param {string} eraId
 * @param {{ feature?: string, trace?: string, place?: string, properties?: Record<string, any>, parcelEdges?: boolean }} selection
 */
export function evidenceCardsFor(slot, eraId, { feature, trace, place, properties = {}, parcelEdges = false }) {
  const index = evidenceEditionIds.indexOf(eraId)
  const among = (value, accepted) => [accepted].flat().includes(value)
  return evidenceCards.filter(({ slot: cardSlot, edition, match: m }) => cardSlot === slot && among(eraId, edition) &&
    (!('feature' in m) || feature === m.feature) &&
    (!('trace' in m) || trace === m.trace) &&
    (!('place' in m) || place === m.place) &&
    (!('sample' in m) || among(properties.building_id ?? feature, m.sample)) &&
    (!('building' in m) || among(properties.building_id, m.building)) &&
    (!('facade' in m) || properties.facade_id === m.facade) &&
    (!('tier' in m) || properties.tier === m.tier) &&
    (!('base' in m) || properties.base === m.base) &&
    (!('height' in m) || properties.height === m.height) &&
    (!('heightSource' in m) || properties.height_source === m.heightSource) &&
    (!('flag' in m) || Boolean(properties[m.flag])) &&
    (!('parcelEdges' in m) || parcelEdges === m.parcelEdges) &&
    (m.range !== 'within' || (properties.first <= index && properties.last >= index)) &&
    (m.range !== 'exact' || (properties.first === index && properties.last === index)))
}
