// What a c. 1600 card adds to the card it shares with 1500 or c. 1729: why the state it shows stands in 1600, and grades
// no better than that reasoning allows (research/notes/city/period-city-1600.md#how-the-bake-builds-it).
import { addReference, bilingual as bi } from './evidence-sources.js'
import { editionSlot } from './evidence-editions.js'
import { pipelineEvent } from './pipeline-evidence.js'
import { islandAreas, islandCoverage } from './island-evidence.js'
import cardIndex from '../research/data/period-city/c1600-cards.json' with { type: 'json' }

const c1600 = editionSlot('c1600')

// The works marker of San Giovanni Grisostomo's bell tower cites Levi (research/data/period-city/c1600-build.json).
addReference('levi-1890-campanili', 'Cesare Augusto Levi · I campanili di Venezia (1890)', 'Internet Archive',
  'https://archive.org/details/icampanilidivene00levi', {
    publication: bi('1890', '1890'),
    limits: bi('Levi follows Stringa’s edition of Sansovino (1604) in having San Giovanni Grisostomo’s bell tower finished only in Stringa’s time. The entry’s page is not recorded here.',
      'Levi segue l’edizione di Stringa della Venetia di Sansovino (1604) nel dire il campanile di San Giovanni Grisostomo compiuto solo al tempo di Stringa. La pagina della voce non è registrata qui.'),
  })
const build = 'research/data/period-city/c1600-build.json'

/** The weaker of a grade and a cap, with N left as it is. @param {string} grade @param {string} cap */
const atMost = (grade, cap) => grade === 'N' || grade >= cap ? grade : cap

/** @param {{ en: string, it: string }} lead @param {{ en: string, it: string }} note */
const join = (lead, note) => bi(`${lead.en} ${note.en}`, `${lead.it} ${note.it}`)

// What the bake writes for these cards: the walls carried back from c. 1729 that 1500 does not draw on the same outline, why
// each wall kept from 1500 keeps that state, and the kind and run of each surface standing in c. 1600.
const notTwins = new Set(cardIndex.notTwins)
const kept = /** @type {Record<string, string>} */ (cardIndex.kept)
const reasons = /** @type {Record<string, { en: string, it: string }>} */ (cardIndex.reasons)
/** The kind and run of each surface standing in c. 1600. */
export const c1600Surfaces = /** @type {Record<string, [string, number, number]>} */ (/** @type {unknown} */ (cardIndex.surfaces))

const inferred = bi('Its presence in 1600 is inferred between the two, so the date is C at most.',
  'La sua presenza nel 1600 è dedotta fra le due, perciò la data vale al massimo C.')
const unchanged = bi('no dated change between 1600 and c. 1729 touches its site', 'nessun cambiamento datato fra il 1600 e il 1729 circa ne tocca il sito')
// Ca' Vendramin's parcel of 1808 includes the wing Scamozzi enlarged in 1614, which no source locates.
const enlarged = bi('the only change known on its site between 1600 and c. 1729, Scamozzi’s enlargement of its garden wing in 1614, cannot be located (the footprint row grades it D)',
  'l’unico cambiamento noto sul suo sito fra il 1600 e il 1729 circa, l’ampliamento dell’ala sul giardino di Scamozzi nel 1614, non si può localizzare (la riga dell’impronta lo valuta D)')
/** @typedef {(id: string, form: { en: string, it: string }, change: { en: string, it: string }) => { en: string, it: string }} Lead */
/** @type {Record<string, Lead>} */
const leads = {
  both: () => join(bi(`c. 1600 keeps this building because it stands on the same outline and in the same form in 1500 and in c. 1729, and no dated change between them touches its site (${build}).`,
    `Il 1600 circa mantiene questo edificio perché compare sulla stessa sagoma e nella stessa forma nel 1500 e nel 1729 circa, e nessun cambiamento datato fra le due date ne tocca il sito (${build}).`), inferred),
  twin: (id, form, change) => join(bi(`c. 1600 draws this building’s c. 1729 state (“${form.en}”, on the sources below): it stands on the same outline in 1500 and in c. 1729, and ${change.en} (${build}), so its c. 1729 state is carried back to 1600.`,
    `Il 1600 circa disegna lo stato del 1729 circa di questo edificio («${form.it}», sulle fonti sotto indicate): compare sulla stessa sagoma nel 1500 e nel 1729 circa, e ${change.it} (${build}), perciò il suo stato del 1729 circa è riportato al 1600.`), inferred),
  c1729: (id, form, change) => bi(`c. 1600 is built back from c. 1729: this building first stands on this outline in c. 1729 (“${form.en}”, on the sources below), and ${change.en} (${build}), so its c. 1729 state is carried back to 1600. Its presence in 1600 is inferred, so the date is C at most.`,
    `Il 1600 circa è ricostruito a ritroso dal 1729 circa: questo edificio compare per la prima volta su questa sagoma nel 1729 circa («${form.it}», sulle fonti sotto indicate), e ${change.it} (${build}), perciò il suo stato del 1729 circa è riportato al 1600. La sua presenza nel 1600 è dedotta, perciò la data vale al massimo C.`),
  1500: id => {
    const why = reasons[kept[id]] ?? bi('the site belongs to a change dated after 1600', 'il sito appartiene a un cambiamento datato dopo il 1600')
    return bi(`c. 1600 keeps the 1500 state here: ${why.en} (${build}), so this building, drawn in 1500, stands in 1600 too. Its presence in 1600 is inferred, so the date is C at most.`,
      `Il 1600 circa mantiene qui lo stato del 1500: ${why.it} (${build}), perciò questo edificio, disegnato nel 1500, sta anche nel 1600. La sua presenza nel 1600 è dedotta, perciò la data vale al massimo C.`)
  },
}
/** A change the card lists that begins between 1600 and c. 1729 but ends after it, so c. 1729 still draws the state before it.
 * @param {{ title: { en: string, it: string }, earliest: number, latest: number }} event */
const unfinished = event => bi(`${event.title.en} (${event.earliest}–${event.latest}), which the card lists, ends after c. 1729, and c. 1729 still draws the state before it.`,
  `${event.title.it} (${event.earliest}–${event.latest}), che la scheda elenca, termina dopo il 1729 circa, e il 1729 circa disegna ancora lo stato precedente.`)
// Why a piece is drawn for c. 1600 alone, where the bake cut the wall it shares with another edition.
/** @type {Record<string, { en: string, it: string }>} */
const cuts = {
  band: bi('c. 1600 draws only the part of it behind the Fondamente Nove band: the rest stands on ground filled only from 1588 and still bare in 1600 (fondamente-nove-sacche-filled), so the wall is cut at the band.',
    'Il 1600 circa ne disegna solo la parte dietro la fascia delle Fondamente Nove: il resto sta su terreno interrato solo dal 1588 e ancora nudo nel 1600 (fondamente-nove-sacche-filled), perciò il muro è tagliato alla fascia.'),
  facade: bi('c. 1600 draws only the part of it outside the strip of San Giorgio Maggiore’s west front, still under construction in 1600 (san-giorgio-maggiore-facade-c1600), so the wall is cut at the strip.',
    'Il 1600 circa ne disegna solo la parte fuori dalla fascia della facciata ovest di San Giorgio Maggiore, ancora in costruzione nel 1600 (san-giorgio-maggiore-facade-c1600), perciò il muro è tagliato alla fascia.'),
}

/**
 * Why a wall drawn in c. 1600 stands there, from the run it belongs to and the bake's index: kept on the same outline from
 * 1500 and c. 1729, carried back from c. 1729 onto an outline 1500 draws too or not, or kept from 1500 inside the site of
 * a later change, which it names. A piece drawn for c. 1600 alone has a note only where the bake cut or regraded it. A
 * wall carried from c. 1729 whose card lists a change begun by then but ended after it says that c. 1729 shows the state
 * before it.
 * @param {Record<string, unknown>} properties @param {{ en: string, it: string }} form
 * @param {{ title: { en: string, it: string }, earliest: number, latest: number }[]} [events]
 */
export function carryBackNote(properties, form, events = []) {
  const first = Number(properties.first)
  const last = Number(properties.last)
  const id = String(properties.building_id)
  const alone = first === c1600 && last === c1600
  const from = alone ? String(properties.c1600_from ?? '')
    : first <= editionSlot('1500') && last >= editionSlot('c1729') ? 'both'
      : last === c1600 ? '1500'
        : first === c1600 ? notTwins.has(id) ? 'c1729' : 'twin' : ''
  if (!Object.hasOwn(leads, from)) return undefined
  const change = id.startsWith('roof-epfl1808-11522-') ? enlarged : unchanged
  const pending = from === '1500' ? [] : events.filter(event => event.earliest > 1600 && event.earliest <= 1729 && event.latest > 1729)
  return [...pending.map(unfinished), alone ? cuts[String(properties.c1600_reason)] : undefined]
    .reduce((note, extra) => extra ? join(note, extra) : note, leads[from](id, form, change))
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
 * An island wall's card in c. 1600 with its area's c. 1600 note in place of the note of the input it was carried from,
 * which describes that edition's states (src/island-evidence.js).
 * @template {{ attributes: Record<string, { grade: string, sourceIds: string[], note: { en: string, it: string } }> }} T
 * @param {T} card @param {Record<string, unknown>} properties @returns {T}
 */
function withIslandNote(card, properties) {
  const area = String(properties.island_area ?? '')
  if (!Object.hasOwn(islandAreas, area)) return card
  // Estimated blocks have their own source notes. Replacing them with area coverage loses the
  // evidence for individual groups such as the warehouse of 1565 and Punta Vela.
  if (properties.footprint_grade === 'D' && String(properties.building_id).startsWith('island-block-')) return card
  const own = islandCoverage(/** @type {keyof typeof islandAreas} */ (area), 'c1600').note
  const inherited = /** @type {any} */ (card).note
  return { ...card, note: own, attributes: Object.fromEntries(Object.entries(card.attributes).map(([name, row]) =>
    [name, row.note === inherited ? { ...row, note: own } : row])) }
}

/**
 * A wall card in c. 1600, with the reasoning for its presence leading its date row and the date at C at most.
 * @template {{ form: { en: string, it: string }, attributes: Record<string, { grade: string, sourceIds: string[], note: { en: string, it: string } }> }} T
 * @param {T} card @param {Record<string, unknown>} properties @returns {T}
 */
export function carriedBack(card, properties) {
  card = withIslandNote(card, properties)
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
  const lead = carryBackNote(properties, dated.form, /** @type {any} */ (dated).events)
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
