// The sources and basis of a dated event as the bake writes them (scripts/period_city/bake.py, linked_sources and basis):
// every linked source of its entry in research/data/period-city/events.json, its primary record first, and what its
// date rests on under the dated-change rule (test/dated-change-rule.test.js).
import citySourceChecks from '../research/directory/sources/city-source-checks.json' with { type: 'json' }
import { addReference, bilingual as bi, evidenceSources } from './evidence-sources.js'

/**
 * The reference IDs of an event's sources. A primary record without a link comes first, cited by its title and by its
 * note, which says who cites it and whether it was inspected; it has no URL. The first linked source keeps the ID that
 * the bake's records cite, `period-city-event-<id>`.
 * @param {string} id @param {{ title: string, url: string }[]} sources
 * @param {{ title: string, note: { en: string, it: string } } | undefined} [unlinked] @returns {string[]}
 */
export function eventSourceIds(id, sources, unlinked) {
  const record = unlinked ? [addReference(`period-city-event-${id}-primary`, unlinked.title, '', '', {
    limits: bi(unlinked.note.en, unlinked.note.it) })] : []
  return [...record, ...sources.map(({ title, url }, index) => {
    const reuse = citySourceChecks.find(source => source.url === url)?.reuse
    return addReference(`period-city-event-${id}${index ? `-source-${index + 1}` : ''}`, title, '', url, reuse ? { rights: reuse } : {})
  })]
}

/** The dated-change status of a basis: a primary record, linked or cited only by the sources that read it, two
 * independent sources, or a lead that needs either. @param {string} basis @param {boolean} [linked] */
export const eventStatus = (basis, linked = true) =>
  basis === 'primary' ? (linked ? 'primary-record' : 'primary-cited') : basis === 'independent' ? 'corroborated' : 'lead'

/** Each link once, at its first ID: an event's source that a row already cites under another ID is not repeated.
 * @param {string[]} ids @returns {string[]} */
export function uniqueLinks(ids) {
  const seen = new Set()
  return ids.filter(id => {
    const url = evidenceSources[id]?.url
    if (url && seen.has(url)) return false
    if (url) seen.add(url)
    return true
  })
}
