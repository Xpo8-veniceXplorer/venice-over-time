// The bake cites one source per event: its primary record, else its first linked secondary source
// (scripts/period_city/bake.py, cited). The source audit raised these events to B on a second, independent account
// (research/notes/city/event-sources-audit.md), so their cards cite that account too (research/data/period-city/events.json, secondarySources).
import { addReference } from './evidence-sources.js'

export const eventCorroboration = {
  'san-nicola-da-tolentino-built': [['Flaminio Corner, Notizie storiche delle chiese e monasteri di Venezia, e di Torcello (Padova, 1758), p. 409',
    'https://archive.org/details/notiziestoriched00corn/page/n480/mode/1up']],
  'san-simeon-piccolo-rebuilt': [['Flaminio Corner, Notizie storiche delle chiese e monasteri di Venezia, e di Torcello (Padova, 1758), p. 386',
    'https://archive.org/details/notiziestoriched00corn/page/n455/mode/1up']],
  'santa-maria-nova-campanile-demolished': [['Cesare Augusto Levi, I campanili di Venezia (1890), §124, p. 81',
    'https://archive.org/details/icampanilidivene00levi/page/n82/mode/1up']],
  'teatro-san-cassiano-rebuilt': [['Venezia e le sue lagune, vol. 2, part 2 (Venezia, 1847), p. 395',
    'https://archive.org/details/veneziaelesuelag22corr/page/n418/mode/1up']],
}

/** The reference IDs of an event's corroborating accounts. @param {string} id @returns {string[]} */
export function corroborationIds(id) {
  return (eventCorroboration[/** @type {keyof typeof eventCorroboration} */ (id)] ?? []).map(([title, url], index) =>
    addReference(`period-city-event-${id}-corroboration-${index + 1}`, title, '', url))
}
