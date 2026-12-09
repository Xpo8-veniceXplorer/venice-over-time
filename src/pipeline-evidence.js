// Evidence for walls baked from the citywide pipelines (scripts/period_city/bake.py).
// Each wall carries its six attribute grades and an evidence key into research/data/period-city/tile-evidence.json.
import table from '../research/data/period-city/tile-evidence.json' with { type: 'json' }
import citySourceChecks from '../research/directory/sources/city-source-checks.json' with { type: 'json' }
import arsenale from '../research/data/district-work/castello-arsenale-precinct.json' with { type: 'json' }
import { evidenceAttributes } from './evidence-editions.js'
import { corroborationIds, eventCorroboration } from './event-corroboration.js'
import { addReference, bilingual as bi } from './evidence-sources.js'

/** @typedef {{ en: string, it: string }} Localized */
/** @typedef {{ kind: string, note: Localized, sources: Record<string, string[]>, notes?: Record<string, Localized> }} PipelineRecord */

const records = /** @type {Record<string, PipelineRecord>} */ (table.records)
// Closed 1997 and Today roofs that the Arsenale record leaves open, with the reason each is a placeholder (galeazze-ruins-roof).
const arsenaleRoofs = new Map(arsenale.open.flatMap(row => 'roofIds' in row ? row.roofIds.map(id => [id, row.roofNote]) : []))
export const arsenaleRoofIds = [...arsenaleRoofs.keys()]
// Santa Maria Formosa's crossing is carried back at its present height, but the 1926 restoration removed the drum
// beneath the dome and no source found gives the drum's height, so the editions before 1926 draw it without the drum
// and its height and roof rows say so (public/reviews/district-audits/castello-1500-independent-final-recheck-i6.json).
const formosaDrum = {
  id: 'osm-8142485202-a2c185a42d0d9d8c',
  sourceId: addReference('santa-maria-formosa-drum', 'Wikipedia (it), Chiesa di Santa Maria Formosa', '',
    'https://it.wikipedia.org/w/index.php?title=Chiesa_di_Santa_Maria_Formosa&oldid=151447677'),
  note: bi('The drum beneath the dome is not drawn. The engineer Giovanni Scolari’s restoration of 1926, after the 1916 bombing, removed it, and no source found gives its height, so the crossing stands at its present height.',
    'Il tamburo sotto la cupola non è disegnato. Il restauro dell’ingegnere Giovanni Scolari del 1926, dopo il bombardamento del 1916, lo eliminò, e nessuna fonte trovata ne indica l’altezza, perciò la crociera sta alla sua altezza attuale.'),
}
for (const [id, { title, url }] of Object.entries(table.references)) {
  addReference(id, title.en, '', url, { title: bi(title.en, title.it) })
}
// A date row that cites an event's source cites its corroboration beside it (src/event-corroboration.js).
const corroborated = new Map(Object.keys(eventCorroboration).map(id => ['period-city-event-' + id, corroborationIds(id)]))
// The bake cites an event's first secondary source. Santa Maria della Fava's revision dates the new church only to the early
// eighteenth century, so its date row and dated change also cite the account that gives 1705–1715
// (public/reviews/district-audits/castello-c1729-independent-final-recheck-i7.json).
const datedBy = new Map([['period-city-event-santa-maria-della-fava-rebuilt', [addReference('santa-maria-della-fava-corner-1758',
  'Flaminio Corner, Notizie storiche delle chiese e monasteri di Venezia, e di Torcello (Padova, 1758), p. 92', '',
  'https://archive.org/details/notiziestoriched00corn/page/n139/mode/1up')]],
  ['period-city-event-santa-maria-nova-demolished', [
    addReference('santa-maria-nova-tassini', 'Giuseppe Tassini, Curiosità veneziane (1872), S. Maria Nova (Campo)', '',
      'https://archive.org/details/bub_gb_O6jAykzH6-sC'),
    addReference('santa-maria-nova-levi', 'Cesare Augusto Levi, I campanili di Venezia (1890), §124, p. 81', '',
      'https://archive.org/details/icampanilidivene00levi/page/n82/mode/1up'),
  ]],
])
/** @param {string[]} ids */
const withCorroboration = ids => ids.flatMap(id => [id, ...(corroborated.get(id) ?? []), ...(datedBy.get(id) ?? [])])
const events = Object.fromEntries(Object.entries(table.events).map(([id, event]) => {
  const reuse = citySourceChecks.find(source => source.url === event.source.url)?.reuse
  const sourceId = addReference('period-city-event-' + id, event.source.title, '', event.source.url, reuse ? { rights: reuse } : {})
  const range = event.earliest === event.latest ? String(event.earliest) : `${event.earliest}–${event.latest}`
  const corroboration = corroborated.get(sourceId) ?? []
  return [id, {
    id: 'period-city-' + id, earliest: event.earliest, latest: event.latest, title: event.title,
    sourceIds: [sourceId, ...corroboration, ...(datedBy.get(sourceId) ?? [])],
    status: event.dateGrade === 'A' ? 'contemporary-record' : corroboration.length ? 'corroborated' : 'lead',
    note: event.note?.en && event.note.it && event.note.en !== event.note.it ? event.note : bi(`The dated event list places this change in ${range}, with date grade ${event.dateGrade}. The atlas applies it to the editions after that date.`,
      `L’elenco degli eventi datati colloca questa trasformazione nel ${range}, con grado della data ${event.dateGrade}. L’atlante la applica alle edizioni successive.`),
  }]
}))

const forms = {
  parcel: bi('Building from the 1808 cadastre', 'Edificio dal catasto del 1808'),
  persisted: bi('Church, tower or large building carried back', 'Chiesa, torre o grande edificio riportato'),
  'period-plan': bi('Palace drawn in its period plan', 'Palazzo disegnato nella sua pianta d’epoca'),
  'palazzo-ducale': bi('Palazzo Ducale', 'Palazzo Ducale'),
  event: bi('Building dated by an event', 'Edificio datato da un evento'),
  'city-1997': bi('Ordinary building, September 1997', 'Edificio ordinario, settembre 1997'),
  'city-today': bi('Ordinary building', 'Edificio ordinario'),
  block: bi('Roof unit of a block carried back from the 1808 cadastre', 'Unità di tetto di un isolato desunto dal catasto del 1808'),
  'block-group': bi('Block traced from a period source', 'Isolato da un tracciato d’epoca'),
  typology: bi('Ordinary building, height from the storey rule', 'Edificio ordinario, altezza dalla regola dei piani'),
  'kept-tall': bi('Church, tower or tall building kept from the modern outline', 'Chiesa, torre o edificio alto dalla sagoma moderna'),
  traced: bi('Lost building traced from period sources', 'Edificio scomparso ricostruito da fonti d’epoca'),
  vessel: bi('Vessel drawn as a plain hull', 'Imbarcazione disegnata come scafo semplice'),
  // The Zitelle church body and dome drum, drawn from their CTRN records (giudecca-*-independent-final-recheck-i7.json).
  survey: bi('Church volume from a survey record', 'Volume di chiesa da un record del rilievo'),
  // The 1808 bell-tower parcels and the standing towers drawn on them (research/data/period-city/bell-towers.json).
  tower: bi('Bell tower', 'Campanile'),
}

// A Today record's note explains only how the height was found. The other attributes rest on the mapped outline.
const todayOutline = bi(
  'The position, outline and date follow the building as mapped in the 15 November 2026 OpenStreetMap extract. The roof is generated from the outline and the façade from the building type.',
  'Posizione, sagoma e data seguono l’edificio cartografato nell’estrazione OpenStreetMap del 15 novembre 2026. Il tetto è generato dalla sagoma e la facciata dal tipo edilizio.')

/** The kind of a pipeline wall's evidence record, such as `vessel` for a boat drawn as a plain hull.
 * @param {Record<string, unknown>} properties @returns {string | undefined} */
export function pipelineKind(properties) {
  const key = properties?.evidence_id
  return typeof key === 'string' && Object.hasOwn(records, key) ? records[key].kind : undefined
}

/**
 * The reader record for a pipeline wall, built on the record the atlas would otherwise show.
 * A review still drawn on the wall keeps its own grades except for the pipeline height and, where the bake gave
 * the wall the pipeline grade, each attribute the review graded D. A district
 * review of the earlier placeholder, which the bake removed from the wall, gives way to the pipeline.
 * @template {{ form: Localized, note: Localized, attributes: Record<string, { grade: string, sourceIds: string[], note: Localized }>,
 *   sourceIds: string[], events: unknown[], ordinaryReview?: boolean }} T
 * @param {Record<string, unknown>} properties @param {T | undefined} base @returns {T | undefined}
 */
export function pipelineEvidence(properties, base) {
  const key = properties?.evidence_id
  const record = typeof key === 'string' && Object.hasOwn(records, key) ? records[key] : undefined
  if (!record || !base) return base
  const parcel = typeof properties.parcel_id === 'string' ? properties.parcel_id : undefined
  const note = parcel ? bi(`${record.note.en} 1808 parcel: ${parcel}.`, `${record.note.it} Particella del 1808: ${parcel}.`) : record.note
  const today = properties.height_source === 'period-city-today'
  const attributes = Object.fromEntries(evidenceAttributes.map(attribute => [attribute, {
    grade: String(properties[attribute + '_grade'] ?? base.attributes[attribute].grade),
    sourceIds: withCorroboration(record.sources[attribute] ?? []),
    note: record.notes?.[attribute] ?? (today && attribute !== 'height' ? todayOutline : note),
  }]))
  const openRoof = ['city-1997', 'city-today'].includes(record.kind) ? arsenaleRoofs.get(String(properties.building_id)) : undefined
  if (openRoof) {
    const { roof } = attributes
    attributes.roof = { ...roof, grade: 'D', note: bi(`${roof.note.en} ${openRoof.en}`, `${roof.note.it} ${openRoof.it}`) }
  }
  if (properties.building_id === formosaDrum.id && record.kind === 'persisted') {
    for (const attribute of ['height', 'roof']) {
      const { sourceIds, note } = attributes[attribute]
      attributes[attribute] = { ...attributes[attribute], sourceIds: [...sourceIds, formosaDrum.sourceId],
        note: bi(`${note.en} ${formosaDrum.note.en}`, `${note.it} ${formosaDrum.note.it}`) }
    }
  }
  if (base.ordinaryReview && properties.ordinary_review) {
    // Where the bake gave a reviewed wall the pipeline's grade in place of the review's D, the pipeline's reasoning
    // leads and the review's note and sources stay alongside (scripts/ordinary_review.py).
    const reviewed = Object.fromEntries(evidenceAttributes.map(attribute => {
      const review = base.attributes[attribute]
      if (attribute === 'height' || review.grade !== 'D' || attributes[attribute].grade === 'D') return [attribute, review]
      const pipeline = attributes[attribute]
      return [attribute, { grade: pipeline.grade, sourceIds: [...new Set([...pipeline.sourceIds, ...review.sourceIds])],
        note: bi(`${pipeline.note.en} ${review.note.en}`, `${pipeline.note.it} ${review.note.it}`) }]
    }))
    return { ...base, attributes: { ...reviewed, height: attributes.height } }
  }
  const dated = String(properties.event_ids ?? '').split(',').filter(id => Object.hasOwn(events, id)).map(id => events[id])
  return {
    ...base, ordinaryReview: false, form: forms[/** @type {keyof typeof forms} */ (record.kind)] ?? base.form, note, attributes,
    sourceIds: [...new Set(withCorroboration(Object.values(record.sources).flat()))], events: [...base.events, ...dated],
  }
}
