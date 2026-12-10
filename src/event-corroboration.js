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
  'salute-built': [['Flaminio Corner, Notizie storiche delle chiese e monasteri di Venezia, e di Torcello (Padova, 1758), pp. 455–456',
    'https://archive.org/details/notiziestoriched00corn/page/n528/mode/1up'],
    ['Basilica di Santa Maria della Salute, La Basilica',
    'https://basilicasalutevenezia.it/la-basilica/']],
  'san-beneto-rebuilt': [['Flaminio Corner, Notizie storiche delle chiese e monasteri di Venezia, e di Torcello (Padova, 1758), p. 214',
    'https://archive.org/details/notiziestoriched00corn/page/n277/mode/1up']],
  'san-boldo-demolished': [['Cesare Augusto Levi, I campanili di Venezia (Venezia, 1890), § 175, p. 107',
    'https://archive.org/details/icampanilidivene00levi/page/n108/mode/1up']],
  'san-geminiano-rebuilt': [['Balletti, Dabrowski, Guerra and Vernier, Digital Reconstruction of a Lost Heritage: the San Geminiano’s Church (IMEKO TC-4 MetroArchaeo 2020)',
    'https://www.imeko.org/publications/tc4-Archaeo-2020/IMEKO-TC4-MetroArchaeo2020-057.pdf']],
  'san-lio-transformed': [['Pietro Selvatico and Vincenzo Lazari, Guida di Venezia e delle isole circonvicine (Venezia, 1852), p. 115',
    'https://archive.org/details/guidadiveneziaed00selv/page/115/mode/1up']],
  'san-marziale-rebuilt': [['Flaminio Corner, Notizie storiche delle chiese e monasteri di Venezia, e di Torcello (Padova, 1758), pp. 262–263',
    'https://archive.org/details/notiziestoriched00corn/page/n325/mode/1up']],
  'san-zulian-rebuilt': [['Flaminio Corner, Notizie storiche delle chiese e monasteri di Venezia, e di Torcello (Padova, 1758), p. 235–236',
    'https://archive.org/details/notiziestoriched00corn/page/n298/mode/1up']],
  'sant-agostin-demolished': [['Wikipedia (it), Chiesa di Sant’Agostin',
    'https://it.wikipedia.org/wiki/Chiesa_di_Sant%27Agostin'],
    ['Cesare Augusto Levi, I campanili di Venezia (Venezia, 1890), § 2, p. 14',
    'https://archive.org/details/icampanilidivene00levi/page/n15/mode/1up']],
  'sant-antonin-rebuilt': [['Flaminio Corner, Notizie storiche delle chiese e monasteri di Venezia, e di Torcello (Padua, 1758), pp. 33–34',
    'https://archive.org/details/notiziestoriched00corn/page/n78/mode/1up'],
    ['Pietro Selvatico and Vincenzo Lazari, Guida di Venezia e delle isole circonvicine (Venezia, 1852), p. 100',
    'https://archive.org/details/guidadiveneziaed00selv/page/100/mode/1up']],
  'santa-sofia-restructured': [['Flaminio Corner, Notizie storiche delle chiese e monasteri di Venezia, e di Torcello (Padova, 1758), p. 267',
    'https://archive.org/details/notiziestoriched00corn/page/n330/mode/1up']],
  'santa-ternita-demolished': [['Giuseppe Tassini, Curiosità veneziane, 2nd edition (Venezia, 1872), archive.org scan, p. 729, entry “S. Ternita (Campo, Ponte, Rio)”',
    'https://archive.org/details/bub_gb_O6jAykzH6-sC'],
    ['Emmanuele Antonio Cicogna, Delle inscrizioni veneziane, vol. 5 (Venezia, 1842), p. 156',
    'https://archive.org/details/delleinscrizioni05cico/page/n163/mode/1up']],
  'santi-apostoli-rebuilt': [['Flaminio Corner, Notizie storiche delle chiese e monasteri di Venezia, e di Torcello (Padova, 1758), p. 268',
    'https://archive.org/details/notiziestoriched00corn/page/n331/mode/1up']],
}

/** The reference IDs of an event's corroborating accounts. @param {string} id @returns {string[]} */
export function corroborationIds(id) {
  return (eventCorroboration[/** @type {keyof typeof eventCorroboration} */ (id)] ?? []).map(([title, url], index) =>
    addReference(`period-city-event-${id}-corroboration-${index + 1}`, title, '', url))
}
