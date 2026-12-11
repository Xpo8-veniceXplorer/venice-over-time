// What a c. 1600 card adds to the card it shares with 1500 or c. 1729: why the state it shows stands in 1600, and grades
// no better than that reasoning allows (research/notes/city/period-city-1600.md#how-the-bake-builds-it).
import { bilingual as bi } from './evidence-sources.js'
import { editionSlot } from './evidence-editions.js'
import { pipelineEvent } from './pipeline-evidence.js'

const c1600 = editionSlot('c1600')
const build = 'research/data/period-city/c1600-build.json'

/** The weaker of a grade and a cap, with N left as it is. @param {string} grade @param {string} cap */
const atMost = (grade, cap) => grade === 'N' || grade >= cap ? grade : cap

/** @param {{ en: string, it: string }} lead @param {{ en: string, it: string }} note */
const join = (lead, note) => bi(`${lead.en} ${note.en}`, `${lead.it} ${note.it}`)

/**
 * Why a wall drawn in c. 1600 stands there, from the run it belongs to: kept from 1500 and c. 1729, carried back from
 * c. 1729, or kept from 1500 inside the site of a later change. A piece drawn for c. 1600 alone has its own note.
 * @param {number} first @param {number} last @param {{ en: string, it: string }} form
 */
export function carryBackNote(first, last, form) {
  if (first === c1600 && last === c1600) return undefined
  if (first <= editionSlot('1500') && last >= editionSlot('c1729')) {
    return bi(`c. 1600 keeps this building because it stands in both 1500 and c. 1729 in the same form, and no dated change between them touches its site (${build}). Its presence in 1600 is inferred between the two, so the date is C at most.`,
      `Il 1600 circa mantiene questo edificio perché compare sia nel 1500 sia nel 1729 circa nella stessa forma, e nessun cambiamento datato fra le due date ne tocca il sito (${build}). La sua presenza nel 1600 è dedotta fra le due, perciò la data vale al massimo C.`)
  }
  if (first === c1600) {
    return bi(`c. 1600 is built back from c. 1729: this building first stands in c. 1729 (“${form.en}”, on the sources below), and no dated change after 1600 touches its site (${build}), so its c. 1729 state is carried back to 1600. Its presence in 1600 is inferred, so the date is C at most.`,
      `Il 1600 circa è ricostruito a ritroso dal 1729 circa: questo edificio compare per la prima volta nel 1729 circa («${form.it}», sulle fonti sotto indicate), e nessun cambiamento datato dopo il 1600 ne tocca il sito (${build}), perciò il suo stato del 1729 circa è riportato al 1600. La sua presenza nel 1600 è dedotta, perciò la data vale al massimo C.`)
  }
  if (last === c1600) {
    return bi(`c. 1600 keeps the 1500 state here: the site belongs to a change dated after 1600 (${build}), so this building, drawn in 1500, stands in 1600 too. Its presence in 1600 is inferred, so the date is C at most.`,
      `Il 1600 circa mantiene qui lo stato del 1500: il sito appartiene a un cambiamento datato dopo il 1600 (${build}), perciò questo edificio, disegnato nel 1500, sta anche nel 1600. La sua presenza nel 1600 è dedotta, perciò la data vale al massimo C.`)
  }
  return undefined
}

// Walls whose shared card names the wrong building's event, corrected in c. 1600 (review of 7eb2636d8). The Zecca's tile
// card in the later editions is dated by the Library's construction, on the next site.
const corrected = {
  'osm-4310036220-7d6cd0d7228a44fc': {
    replaces: 'libreria-sansoviniana-built', event: 'zecca-rebuilt',
    date: bi('The outline is the Zecca, which Sansovino rebuilt in 1536–1545 beside the Library (event zecca-rebuilt, C). The later editions’ cards date it by the Library’s construction of 1537–1588, which stands on the next site along the Piazzetta.',
      'La sagoma è la Zecca, che Sansovino ricostruì nel 1536–1545 accanto alla Libreria (evento zecca-rebuilt, C). Le schede delle edizioni successive la datano con la costruzione della Libreria del 1537–1588, che sorge sul lotto accanto lungo la Piazzetta.'),
    appearance: bi('Sansovino’s rusticated stone front of the Zecca is not modelled: the tile draws the modern outline as a plain institutional volume, so the appearance is C for the volume only.',
      'Il fronte bugnato in pietra della Zecca di Sansovino non è modellato: il tassello disegna la sagoma moderna come un volume istituzionale semplice, perciò l’aspetto vale C solo per il volume.'),
  },
}

// Dated changes whose event rows locate them by a parcel of 1808 that no wall cites; c. 1600's cards of the walls on that
// parcel show them (research/data/period-city/c1600-build.json, cardEvents).
export const parcelEvents = { 'ca-vendramin-calergi-built': 11522, 'fabbriche-vecchie-built': 14694 }
// The Fabbriche Nuove's parcel draws no wall after 1500: from c. 1600 the market frontage model draws the range, so its
// card shows the change (src/san-polo-market-c1729.js).
export const landmarkEvents = { 'san-polo-c1729-fabbriche-bank-range': ['fabbriche-nuove-built'] }

/** A landmark card in c. 1600 with the dated changes its model draws. @template T @param {T} card @param {string} id @returns {T} */
export function withLandmarkEvents(card, id) {
  const linked = (landmarkEvents[/** @type {keyof typeof landmarkEvents} */ (id)] ?? []).map(pipelineEvent).filter(Boolean)
  if (!linked.length) return card
  const events = /** @type {any[]} */ (/** @type {any} */ (card).events ?? [])
  return { ...card, events: [...events, ...linked.filter(event => !events.some(({ id: known }) => known === event.id))] }
}
// Ca' Vendramin's parcel of 1808 includes the wing Scamozzi enlarged over the garden in 1614, which no source locates.
const vendramin = bi('The outline is Ca’ Vendramin Calergi’s parcel of 1808, which includes the right wing that Scamozzi enlarged over the garden in 1614 (Italian Wikipedia; event ca-vendramin-calergi-built). No source locates the wing, so it cannot be cut back, and the footprint drawn in 1600 is too large there: D (open question c1600-ca-vendramin-wing).',
  'La sagoma è la particella del 1808 di Ca’ Vendramin Calergi, che comprende l’ala destra ampliata sul giardino da Scamozzi nel 1614 (Wikipedia in italiano; evento ca-vendramin-calergi-built). Nessuna fonte localizza l’ala, perciò non si può ritagliare, e l’impronta disegnata nel 1600 vi risulta troppo ampia: D (questione aperta c1600-ca-vendramin-wing).')

/** A card with the dated changes of its parcel's events, and Ca' Vendramin's footprint graded as its 1614 wing allows.
 * @template {{ attributes: Record<string, { grade: string, sourceIds: string[], note: { en: string, it: string } }> }} T
 * @param {T} card @param {string} buildingId @returns {T} */
function withParcelEvents(card, buildingId) {
  const linked = Object.entries(parcelEvents).filter(([, parcel]) => buildingId.startsWith(`roof-epfl1808-${parcel}-`))
    .map(([event]) => pipelineEvent(event)).filter(Boolean)
  if (!linked.length) return card
  const events = /** @type {any[]} */ (/** @type {any} */ (card).events ?? [])
  const own = { ...card, events: [...events, ...linked.filter(event => !events.some(({ id }) => id === event.id))] }
  if (!buildingId.startsWith('roof-epfl1808-11522-')) return own
  const { footprint } = card.attributes
  return { ...own, attributes: { ...card.attributes,
    footprint: { ...footprint, grade: 'D', sourceIds: [...new Set([...footprint.sourceIds, ...linked.flatMap(event => event.sourceIds)])],
      note: join(vendramin, footprint.note) } } }
}

/**
 * A wall card in c. 1600, with the reasoning for its presence leading its date row and the date at C at most.
 * @template {{ form: { en: string, it: string }, attributes: Record<string, { grade: string, sourceIds: string[], note: { en: string, it: string } }> }} T
 * @param {T} card @param {Record<string, unknown>} properties @returns {T}
 */
export function carriedBack(card, properties) {
  const fix = corrected[/** @type {keyof typeof corrected} */ (String(properties.building_id))]
  const event = fix && pipelineEvent(fix.event)
  const wrong = fix && pipelineEvent(fix.replaces)
  // The shared record names the wrong event in every row: `<title> (<years>)`, as src/pipeline-evidence.js writes it.
  const named = (/** @type {any} */ item) => `${item.title.en} (${item.earliest}–${item.latest})`
  const nominato = (/** @type {any} */ item) => `${item.title.it} (${item.earliest}–${item.latest})`
  const renamed = (/** @type {{ en: string, it: string }} */ note) => wrong && event
    ? bi(note.en.replaceAll(named(wrong), named(event)), note.it.replaceAll(nominato(wrong), nominato(event))) : note
  const own = fix && event ? {
    ...card,
    note: renamed(/** @type {any} */ (card).note),
    events: [.../** @type {any[]} */ (/** @type {any} */ (card).events ?? []).filter(({ id }) => id !== 'period-city-' + fix.replaces), event],
    attributes: { ...Object.fromEntries(Object.entries(card.attributes).map(([name, row]) => [name, { ...row, note: renamed(row.note) }])),
      date: { ...card.attributes.date, sourceIds: event.sourceIds, note: fix.date },
      appearance: { ...card.attributes.appearance, note: fix.appearance } },
  } : card
  const dated = withParcelEvents(own, String(properties.building_id))
  const lead = carryBackNote(Number(properties.first), Number(properties.last), dated.form)
  if (!lead) return dated
  const { date } = dated.attributes
  return { ...dated, attributes: { ...dated.attributes, date: { ...date, grade: atMost(date.grade, 'C'), note: join(lead, date.note) } } }
}

const locatorNotes = {
  footprint: bi('The locator outlines the site as a later record draws it; where the building of this edition stood on it is inferred (C).',
    'Il localizzatore delimita il sito come lo disegna un documento successivo; dove vi sorgesse l’edificio di questa edizione è dedotto (C).'),
  undrawn: bi('A site locator draws no building, so this attribute does not apply.',
    'Un localizzatore di sito non disegna alcun edificio, perciò questo attributo non si applica.'),
}
const waterHeight = bi('Open water has no height.', 'L’acqua libera non ha altezza.')
const carriedAppearance = bi('c. 1600 carries this surface back from c. 1729, whose view shows it; no dated record shows its banks in 1600, so the appearance is C.',
  'Il 1600 circa riporta questa superficie dal 1729 circa, la cui veduta la mostra; nessun documento datato ne mostra le rive nel 1600, perciò l’aspetto è C.')

/**
 * A surface card in c. 1600: a site locator grades its outline C and the building it does not draw N, open water has no
 * height, and a surface carried back from c. 1729 shows its appearance at C at most.
 * @template {{ attributes: Record<string, { grade: string, sourceIds: string[], note: { en: string, it: string } }> }} T
 * @param {T} card @param {{ kind: string, first: number, last: number }} revision @returns {T}
 */
export function c1600Surface(card, revision) {
  const attributes = { ...card.attributes }
  const set = (/** @type {string} */ attribute, /** @type {string} */ grade, /** @type {{ en: string, it: string }} */ note) => {
    attributes[attribute] = { ...attributes[attribute], grade, note }
  }
  if (revision.kind === 'site-locator') {
    if (attributes.footprint.grade === 'D') set('footprint', 'C', locatorNotes.footprint)
    for (const attribute of ['height', 'roof', 'appearance']) set(attribute, 'N', locatorNotes.undrawn)
  }
  if (revision.kind === 'water' && attributes.height.grade !== 'N') set('height', 'N', waterHeight)
  if (revision.first === c1600 && revision.last >= editionSlot('c1729') && ['A', 'B'].includes(attributes.appearance.grade)) {
    set('appearance', 'C', join(carriedAppearance, attributes.appearance.note))
  }
  return { ...card, attributes }
}
