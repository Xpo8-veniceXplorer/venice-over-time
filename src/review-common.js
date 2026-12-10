// Labels and small renderers shared by the city and early readers.
// Keep this module free of evidence and mesh imports: the startup bundle uses it.
import { cadastre1808 } from './cadastre-1808.js'
import { evidenceAttributes } from './evidence-editions.js'
import { gradeColors } from './grade-colors.js'
import { escape as h } from './markup.js'
import { releasePath } from './release-path.js'
import { researchLink } from './research-links.js'

export const words = {
  en: {
    notApplicable: 'Not applicable', unresolved: 'Unresolved',
    tracings: 'Period tracings', traceNote: 'Select a provisional outline to read its dated source. The background shows modern waterways.',
    traceGo: 'Find a traced feature', unavailable: 'The tracing records could not load.',
    sample: 'Working-model building sample', draws: 'Download the working-model samples', candidateAudit: 'The district reports audit the proposed 1846 geometry. The chooser opens the frozen sample, including sites where later evidence removed a volume.', sampleOmitted: era => `Modern volume omitted in ${era}`, frozenSample: 'Frozen sample, replaced by the 1808 cadastre fabric', buildingOffscreen: 'Pan back to the sampled building or wait for its tile to load.',
    loadingSample: 'Loading the sample audit…', sampleUnavailable: 'The sample audit could not load.',
    inspectorUnavailable: 'The reconstruction records could not load.',
    overview: 'District overview', boundaryView: 'View across the boundary',
    fixedAudit: 'Download the fixed-area audit',
    inventory: 'Download all 86 area–edition records', districtData: 'District tracings, all editions (GeoJSON)', extentReport: 'Download measured tracing coverage',
    buildingsTraced: 'Building outlines', blocksTraced: 'Block outlines',
    tracedArea: 'Provisional tracings within the modern district', uncoveredArea: 'Area without a period tracing',
    noTraces: 'No district tracings are registered for this edition.', sourceDate: 'Source edition',
    title: 'Inspect the reconstruction', style: 'Map layer', materials: 'Period materials', cadastre: '1808 parcel survey',
    attrs: ['Position', 'Footprint', 'Height', 'Roof', 'Appearance', 'Date'],
    grades: ['Measured', 'Depicted', 'Inferred', 'Placeholder'], legend: 'Evidence grades', gradingNote: 'A requires a measurement for the edition or its nearest bracketing dates. B applies to an attribute visible in a dated plan, view or photograph.',
    lead: 'Primary record or independent corroboration needed', corroborated: 'Two independent sources', depiction: 'Period depiction', contemporary: 'Contemporary written record', primary: 'Primary record', primaryCited: 'Primary record, cited by the sources below',
    coordinateSource: 'Coordinate source', sources: 'Evidence and rights', change: 'Dated changes', coverage: 'District coverage',
    approvals: 'Independent review', pending: 'Pending', approach: 'Landmark approaches', tools: 'Review tools',
    route: 'Follow the Grand Canal and lagoon', go: 'Go to view', record: 'Feature record',
    measured: 'The atlas uses the regional footprint and eaves survey where it overlaps the modern mapped fabric. The survey date of this building and continuity to this edition remain uncertain.',
    inspector: 'Select a parcel to read its record. The 1808 survey is visible at zoom 14 and closer.',
    evidence: 'Inspect a building or water feature on the map for its record.',
    waterAppearance: 'The shoreline colour shows the base water grade. Select the water for its record.',
    surveyEaves: 'Regional survey eaves elevation in metres',
    candidate: 'Sources awaiting verification', survey: 'Values from the regional survey in metres (base / eaves / height)',
    parcel: 'Parcel', benchmarks: 'Rooftop orbit benchmark', dense: 'Dense landmark · Rialto',
    boundary: 'District boundary · Accademia', running: 'Measuring the orbit…', interrupted: 'The orbit was interrupted.',
    reported: 'Rendered frames per second', timings: 'Frame time in milliseconds (median / p95 / slowest)', raw: 'Measurement record',
  },
  it: {
    notApplicable: 'Non applicabile', unresolved: 'Da verificare',
    tracings: 'Tracciati storici', traceNote: 'Seleziona un tracciato provvisorio per consultarne la fonte datata. Sullo sfondo sono visibili i corsi d’acqua attuali.',
    traceGo: 'Trova una geometria tracciata', unavailable: 'Impossibile caricare le schede dei tracciati.',
    sample: 'Campione di edifici del modello', draws: 'Scarica i campioni del modello', candidateAudit: 'I rapporti dei distretti verificano le geometrie proposte per il 1846. L’elenco apre il campione fisso, compresi i siti in cui riscontri successivi hanno portato a omettere un volume.', sampleOmitted: era => `Volume moderno omesso nel ${era}`, frozenSample: 'Campione congelato, sostituito dal tessuto del catasto del 1808', buildingOffscreen: 'Torna all’edificio del campione o attendi il caricamento del tassello.',
    loadingSample: 'Caricamento della verifica del campione…', sampleUnavailable: 'Impossibile caricare la verifica del campione.',
    inspectorUnavailable: 'Impossibile caricare le schede della ricostruzione.',
    overview: 'Veduta della zona', boundaryView: 'Veduta del confine',
    fixedAudit: 'Scarica la verifica a campione fisso',
    inventory: 'Scarica tutte le 86 schede zona–edizione', districtData: 'Tracciati della zona, tutte le edizioni (GeoJSON)', extentReport: 'Scarica le misure di copertura dei tracciati',
    buildingsTraced: 'Sagome di edifici', blocksTraced: 'Sagome di isolati',
    tracedArea: 'Tracciati provvisori entro i confini attuali della zona', uncoveredArea: 'Area priva di tracciati storici',
    noTraces: 'Per questa edizione non sono registrati tracciati delle zone.', sourceDate: 'Edizione della fonte',
    title: 'Esamina la ricostruzione', style: 'Livello della mappa', materials: 'Materiali d’epoca', cadastre: 'Catasto napoleonico del 1808 (particelle)',
    attrs: ['Posizione', 'Sagoma in pianta', 'Altezza', 'Tetto', 'Aspetto', 'Data'],
    grades: ['Misurato', 'Raffigurato', 'Inferito', 'Segnaposto'], legend: 'Gradi di riscontro', gradingNote: 'A richiede una misura riferibile all’edizione o ai rilievi più vicini prima e dopo la sua data. B indica un attributo visibile in una pianta, una veduta o una fotografia datata.',
    lead: 'Serve una fonte primaria o una conferma indipendente', corroborated: 'Due fonti indipendenti', depiction: 'Raffigurazione d’epoca', contemporary: 'Testimonianza scritta coeva', primary: 'Fonte primaria', primaryCited: 'Fonte primaria, citata dalle fonti qui sotto',
    coordinateSource: 'Fonte delle coordinate', corroboration: 'Fonte di riscontro',
    sources: 'Fonti e diritti', change: 'Cambiamenti datati', coverage: 'Copertura per zona',
    approvals: 'Revisione indipendente', pending: 'In attesa', approach: 'Vedute del monumento', tools: 'Strumenti di revisione',
    route: 'Segui il Canal Grande e la laguna', go: 'Vai alla veduta', record: 'Scheda della geometria',
    measured: 'L’atlante riusa sagome in pianta e quote di gronda del rilievo regionale dove coincidono con il costruito cartografato. Restano da verificare la data del rilievo del singolo edificio e la sua corrispondenza allo stato dell’edizione.',
    inspector: 'Seleziona una particella per leggerne la scheda. Il catasto del 1808 è visibile dal livello di zoom 14.',
    evidence: 'Seleziona un edificio o un elemento idrografico sulla mappa per leggerne la scheda.',
    waterAppearance: 'Il colore della riva indica il grado della base idrica. Seleziona l’acqua per consultarne la scheda.',
    surveyEaves: 'Quota di gronda del rilievo regionale in metri',
    candidate: 'Fonti da verificare', survey: 'Valori del rilievo regionale in metri (quota al piede / quota di gronda / altezza relativa)',
    parcel: 'Particella', benchmarks: 'Misura dell’orbita sui tetti', dense: 'Area monumentale · Rialto',
    boundary: 'Confine tra sestieri · Accademia', running: 'Misurazione dell’orbita…', interrupted: 'Misurazione interrotta.',
    reported: 'Fotogrammi al secondo', timings: 'Tempo per fotogramma in millisecondi (mediana / p95 / massimo)', raw: 'Dati della misurazione',
  },
}
export const reviewWords = locale => words[locale]

export function gradeLegend(locale) {
  return Object.entries(gradeColors).map(([grade, color], index) =>
    `<span class="grade-key"><i style="background:${color}" aria-hidden="true"></i>${grade} · ${h(words[locale].grades[index])}</span>`).join('')
}

/** The map-layer chips. Each one submits the inspection form with its own layer.
 * @param {[string, string][]} layers value and label @param {string} current @param {string} locale */
export function layerChips(layers, current, locale) {
  return `<form id="inspection-form"><fieldset class="layer-chips"><legend>${h(words[locale].style)}</legend>${layers.map(([value, label]) =>
    `<button name="inspection" value="${h(value)}" aria-pressed="${value === current}">${h(label)}</button>`).join('')}</fieldset></form>`
}

/** Attributes of a graded row: the grade and its map colour for the badge, and with `attr` the grade strip's target. */
export const gradeRow = (grade, attr = '') =>
  ` data-grade="${h(grade)}" style="--grade:${gradeColors[grade] ?? '#8a8f98'}"${attr ? ` data-grade-attr="${h(attr)}"` : ''}`

export function attributeName(attribute, locale) {
  return words[locale].attrs[evidenceAttributes.indexOf(attribute)]
}

export function cadastreCredit() {
  return `<a href="${cadastre1808.doi}">${h(cadastre1808.credit)}</a> · <a href="${cadastre1808.license}">CC BY 4.0</a>`
}

/** Review lines of one area–edition, then a link to its research. `key` is the area–edition, such as `giudecca/1846`. */
export function areaReviewNotes(review, locale, { showNotes = true, key = '' } = {}) {
  const it = locale === 'it'
  const labels = {
    research: it ? 'Verifica precedente della ricerca' : 'Earlier research review',
    artist: it ? 'Verifica precedente del modello' : 'Earlier model review',
    editor: it ? 'Verifica precedente del campione' : 'Earlier sample audit',
    independent: words[locale].approvals,
    archaeology: it ? 'Revisione archeologica' : 'Archaeology review',
    specialist: it ? 'Revisione specialistica facoltativa' : 'Optional specialist review',
    italian: it ? 'Revisione linguistica facoltativa' : 'Optional Italian language review',
  }
  const statuses = {
    pending: words[locale].pending,
    passed: it ? 'Approvata' : 'Passed',
    'corrections-required': it ? 'Correzioni necessarie' : 'Corrections required',
  }
  const reportLabel = showNotes ? (it ? 'Rapporto' : 'Review report')
    : (it ? 'Rapporto storico' : 'Historical review report')
  return Object.entries(labels).map(([stage, label]) => {
    const decision = review[stage]
    if (!decision || (decision.status === 'pending' && !['independent', 'archaeology'].includes(stage))) return ''
    const { status, reviewer, date, record, download } = decision
    const linkLabel = download ? (it ? 'Scarica il rapporto' : 'Download review report') : reportLabel
    const reference = typeof record === 'string' && /^\/reviews\/[a-z0-9/-]+\.json$/.test(record)
      ? `<a href="${h(releasePath(record))}"${download ? ' download' : ''}>${h(linkLabel)}</a>` : h(record ?? '')
    const evidence = reviewer ? ` · ${h(reviewer)} · ${h(date)} · ${reference}` : ''
    const note = showNotes && decision.note?.[locale]
    const update = decision.followUp?.[locale]
    return `<p data-review-stage="${stage}">${h(label)} · ${h(statuses[status])}${evidence}</p>${note ? `<p>${h(note)}</p>` : ''}${update ? `<p><b>${it ? 'Verifica successiva' : 'Follow-up check'}</b> · ${h(update)}</p>` : ''}`
  }).join('') + (key ? `<p>${researchLink('area', { ae: key }, locale)}</p>` : '')
}
