import { roofFittingCard } from './roof-fitting-evidence.js'
import { castello5136Frontage } from './castello-5136-1846-frontage.js'
import { dieciSaviChimney } from './dieci-savi-chimney.js'
import giudecca1500GroupEvidence from '../data/district-work/giudecca-1500-group-evidence.json' with { type: 'json' }
import dorsoduroTodayAudit from '../public/reviews/district-audits/dorsoduro-today.json' with { type: 'json' }
import giudeccaStuckyPhase from '../data/district-work/giudecca-c1886-stucky-phase.json' with { type: 'json' }
import castello1500Inspector from '../data/district-work/castello-1500-inspector.json' with { type: 'json' }
import { carminiEdition, carminiPlaceId, carminiTowerId } from './carmini-1846.js'
import { sanLorenzo1500 } from './san-lorenzo-evidence.js'
import { sanSimeonPlates, sanSimeonWalls } from './san-simeon-1913-evidence.js'
import castello1913Inspector from '../data/district-work/castello-1913-inspector.json' with { type: 'json' }
import sanPolo1913Audit from '../public/reviews/district-audits/san-polo-1913.json' with { type: 'json' }
import tracingRightsIt from '../data/tracing-rights-it.json' with { type: 'json' }
import { calleOrbiWallId, domesticFacadeFor, formentiSouthWallId, parcelFrontageRequiresHit } from './domestic-facades.js'
import { campo1501Frontage } from './santa-croce-campo-frontage.js'
import { santaCroceFrontage } from './santa-croce-c1729-frontage.js'
import { tobaccoFrontage } from './santa-croce-tobacco-frontage.js'
import { santaGiustina } from './santa-giustina-c1886-evidence.js'
import { isRialtoNonHouse } from './rialto-ordinary-finishes.js'
import { appearanceSection } from './appearance-reader.js'
import { gradenigo1997 } from './gradenigo-1997-evidence.js'
import { barbarigoFrontage, barbarigoSources } from './barbarigo-1913-evidence.js'
import { bragora1913 } from './bragora-1913-frontage.js'
import { pieta1913Frontage } from './pieta-1913-frontage.js'
import { balbiId, balbiSurfaces, balbiWallId } from './balbi-evidence.js'
import { alaNapoleonicaId } from './ala-napoleonica-1913.js'
import { alaNapoleonica1886Id } from './ala-napoleonica-c1886.js'
import { rightBankAutochrome, rightBankComparison, rightBankFrontageFor } from './rialto-right-bank-1913.js'
import { isRialtoTodayWall, rialtoTodayFrontage, rialtoTodaySources } from './rialto-today-frontage.js'
import { isRamoQuintoTodayWall, ramoQuintoTodayFrontage } from './ramo-quinto-today-frontage.js'
import { bovolo } from './bovolo.js'
import { paradisoHouse, paradisoLink, paradisoSources } from './paradiso-house.js'
import { fregnanWallId, giudeccaFacadeEvidence } from './giudecca-domestic-facades.js'
import { fraternaFrontage, isFraternaWall } from './fraterna-1913-frontage.js'
import { santElenaFrontage } from './sant-elena-frontage.js'
import { mendicantiFrontage } from './mendicanti-1913-frontage.js'
import { giudeccaRoofColour, giudeccaRoofColourEvidence } from './giudecca-roof-colour.js'
import { escape as h } from './template.js'
import { botera1500Appearance, coverageRows, evidenceAttributes, evidenceEditionIds, evidenceSources, featureEvidence, giudeccaC1729TraceNotes } from './city-evidence.js'
import { cadastre1808 } from './cadastre-1808.js'
import { sites } from './evidence-landmarks.js'
import { grandCanalMouthAppearance, grandCanalMouthSource, hasGrandCanalMouthView } from './grand-canal-mouth.js'
import { giudeccaEarlyFrontage } from './giudecca-early-frontages.js'
import { appearanceFieldsFor, appearanceFor, periodAppearanceSources } from './period-materials.js'
import { wallTone } from './city-tones.js'
import { ghettoNuovoFrontage } from './ghetto-nuovo-frontage.js'
import { gradeColors } from './review-style.js'
import { reviewRoute } from './review-cameras.js'
import { santaSofiaFrontageHolds } from './santa-sofia-frontage-evidence.js'
import { releasePath } from './release-path.js'
import { giudecca1913Audit, giudecca1913Disposition, giudecca1913DispositionLabel, giudecca1913Source, giudecca1913Target } from './giudecca-1913-audit.js'
import { condulmer1997, dorsoduroLaterPhoto, ordinaryReviewAreas, ordinaryReviewDownload, ordinaryReviewSource } from './ordinary-review.js'
import { giustinianRecanatiGate } from './giustinian-recanati-1913.js'
import { grana1913Frontage } from './grana-1913-frontage.js'
import { pontePiccoloFrontage } from './ponte-piccolo-frontage.js'
import { earlyDomesticFacade } from './early-domestic-facades.js'
import { sanLucaFrontage } from './san-luca-frontage.js'
import { dorsoduro1846Disposition, dorsoduro1846Palette } from './dorsoduro-1846-ordinary.js'
import { marketRoof1997, sanPoloMarket1997 } from './san-polo-market-1997.js'
import { grassiGardenDisposition } from './grassi-garden-1913.js'

const words = {
  en: {
    notApplicable: 'Not applicable',
    tracings: 'Period tracings', traceNote: 'Select a provisional outline to read its dated source. The background shows modern waterways.',
    traceGo: 'Find a traced feature', unavailable: 'The tracing records could not load.',
    sample: 'Working-model building sample', draws: 'Download the working-model samples', candidateAudit: 'The district reports audit the proposed 1846 geometry. The chooser opens the frozen sample, including sites where later evidence removed a volume.', sampleOmitted: era => `Modern volume omitted in ${era}`, buildingOffscreen: 'Pan back to the sampled building or wait for its tile to load.',
    loadingSample: 'Loading the sample audit…', sampleUnavailable: 'The sample audit could not load.',
    overview: 'District overview', boundaryView: 'View across the boundary',
    fixedAudit: 'Download the fixed-area audit',
    inventory: 'Download all 86 area–edition records', districtData: 'District tracings, all editions (GeoJSON)', extentReport: 'Download measured tracing coverage',
    buildingsTraced: 'Building outlines', blocksTraced: 'Block outlines',
    tracedArea: 'Provisional tracings within the modern district', uncoveredArea: 'Area without a period tracing',
    noTraces: 'No district tracings are registered for this edition.', sourceDate: 'Source edition',
    title: 'Inspect the reconstruction', style: 'Map layer', materials: 'Period materials', cadastre: '1808 parcel survey',
    attrs: ['Position', 'Footprint', 'Height', 'Roof', 'Appearance', 'Date'],
    grades: ['Measured', 'Depicted', 'Inferred', 'Placeholder'], legend: 'Evidence grades', gradingNote: 'A requires a measurement for the edition or its nearest bracketing dates. B applies to an attribute visible in a dated plan, view or photograph.',
    lead: 'Primary record or independent corroboration needed', depiction: 'Period depiction', contemporary: 'Contemporary written record',
    coordinateSource: 'Coordinate source', sources: 'Evidence and rights', change: 'Dated changes', coverage: 'District coverage',
    approvals: 'Independent review', pending: 'Pending', apply: 'Show on map', approach: 'Landmark approaches',
    route: 'Follow the Grand Canal and lagoon', go: 'Go to view', record: 'Feature record',
    measured: 'The atlas uses the regional footprint and eaves survey where it overlaps the modern mapped fabric. The survey date of this building and continuity to this edition remain uncertain.',
    inspector: 'Select a parcel to read its record. The 1808 survey is visible at zoom 14 and closer.',
    evidence: 'Inspect a building or water feature on the map for its record.',
    waterAppearance: 'The shoreline colour shows the base water grade. Select the water for its record.',
    candidate: 'Sources awaiting verification', survey: 'Values from the regional survey in metres (base / eaves / height)',
    parcel: 'Parcel', benchmarks: 'Rooftop orbit benchmark', dense: 'Dense landmark · Rialto',
    boundary: 'District boundary · Accademia', running: 'Measuring the orbit…', interrupted: 'The orbit was interrupted.',
    reported: 'Rendered frames per second', timings: 'Frame time in milliseconds (median / p95 / slowest)', raw: 'Measurement record',
  },
  it: {
    notApplicable: 'Non applicabile',
    tracings: 'Tracciati storici', traceNote: 'Seleziona un tracciato provvisorio per consultarne la fonte datata. Sullo sfondo sono visibili i corsi d’acqua attuali.',
    traceGo: 'Trova una geometria tracciata', unavailable: 'Impossibile caricare le schede dei tracciati.',
    sample: 'Campione di edifici del modello', draws: 'Scarica i campioni del modello', candidateAudit: 'I rapporti dei distretti verificano le geometrie proposte per il 1846. L’elenco apre il campione fisso, compresi i siti in cui riscontri successivi hanno portato a omettere un volume.', sampleOmitted: era => `Volume moderno omesso nel ${era}`, buildingOffscreen: 'Torna all’edificio del campione o attendi il caricamento del tassello.',
    loadingSample: 'Caricamento della verifica del campione…', sampleUnavailable: 'Impossibile caricare la verifica del campione.',
    overview: 'Veduta della zona', boundaryView: 'Veduta del confine',
    fixedAudit: 'Scarica la verifica a campione fisso',
    inventory: 'Scarica tutte le 86 schede zona–edizione', districtData: 'Tracciati della zona, tutte le edizioni (GeoJSON)', extentReport: 'Scarica le misure di copertura dei tracciati',
    buildingsTraced: 'Sagome di edifici', blocksTraced: 'Sagome di isolati',
    tracedArea: 'Tracciati provvisori entro i confini attuali della zona', uncoveredArea: 'Area priva di tracciati storici',
    noTraces: 'Per questa edizione non sono registrati tracciati delle zone.', sourceDate: 'Edizione della fonte',
    title: 'Esamina la ricostruzione', style: 'Livello della mappa', materials: 'Materiali d’epoca', cadastre: 'Catasto napoleonico del 1808 (particelle)',
    attrs: ['Posizione', 'Sagoma in pianta', 'Altezza', 'Tetto', 'Aspetto', 'Data'],
    grades: ['Misurato', 'Raffigurato', 'Inferito', 'Segnaposto'], legend: 'Gradi di riscontro', gradingNote: 'A richiede una misura riferibile all’edizione o ai rilievi più vicini prima e dopo la sua data. B indica un attributo visibile in una pianta, una veduta o una fotografia datata.',
    lead: 'Serve una fonte primaria o una conferma indipendente', depiction: 'Raffigurazione d’epoca', contemporary: 'Testimonianza scritta coeva',
    coordinateSource: 'Fonte delle coordinate', corroboration: 'Fonte di riscontro',
    sources: 'Fonti e diritti', change: 'Cambiamenti datati', coverage: 'Copertura per zona',
    approvals: 'Revisione indipendente', pending: 'In attesa', apply: 'Mostra sulla mappa', approach: 'Vedute del monumento',
    route: 'Segui il Canal Grande e la laguna', go: 'Vai alla veduta', record: 'Scheda della geometria',
    measured: 'L’atlante riusa sagome in pianta e quote di gronda del rilievo regionale dove coincidono con il costruito cartografato. Restano da verificare la data del rilievo del singolo edificio e la sua corrispondenza allo stato dell’edizione.',
    inspector: 'Seleziona una particella per leggerne la scheda. Il catasto del 1808 è visibile dal livello di zoom 14.',
    evidence: 'Seleziona un edificio o un elemento idrografico sulla mappa per leggerne la scheda.',
    waterAppearance: 'Il colore della riva indica il grado della base idrica. Seleziona l’acqua per consultarne la scheda.',
    candidate: 'Fonti da verificare', survey: 'Valori del rilievo regionale in metri (quota al piede / quota di gronda / altezza relativa)',
    parcel: 'Particella', benchmarks: 'Misura dell’orbita sui tetti', dense: 'Area monumentale · Rialto',
    boundary: 'Confine tra sestieri · Accademia', running: 'Misurazione dell’orbita…', interrupted: 'Misurazione interrotta.',
    reported: 'Fotogrammi al secondo', timings: 'Tempo per fotogramma in millisecondi (mediana / p95 / massimo)', raw: 'Dati della misurazione',
  },
}
export const reviewWords = locale => words[locale]

export function fixedSampleDisposition(eraId, id) {
  return grassiGardenDisposition(eraId, id) ?? dorsoduro1846Disposition(eraId, id)
}

function sourceLinks(ids, locale, eraId = '', area = undefined) {
  return ids.map(id => sourceLink(ordinaryReviewSource(eraId, id, area) ?? evidenceSources[id], locale)).join('')
}

function sourceLink(source, locale) {
  const credit = source.rights?.[locale] ?? source.credit
  return `<li><a href="${h(source.url)}" target="_blank" rel="noopener">${h(source.title[locale])}</a>${credit ? ' · ' + h(credit) : ''}</li>`
}

const dorsoduroTodayAuditPath = '/reviews/district-audits/dorsoduro-today.json'
const dorsoduroTodayDraws = new Map(
  [...dorsoduroTodayAudit.previousOrdinary, ...dorsoduroTodayAudit.ordinary].map(record => [record.id, record]),
)
const roofDispositions = {
  observed: { en: 'Observed at the stated scale', it: 'Osservata alla scala indicata' },
  partial: { en: 'Partial correspondence', it: 'Corrispondenza parziale' },
  held: { en: 'Attribution on hold', it: 'Attribuzione in sospeso' },
}

function dorsoduroTodayDownload(locale) {
  return `<a href="${h(releasePath(dorsoduroTodayAuditPath))}" download>${h(words[locale].fixedAudit)}</a>`
}

function dorsoduroTodayRoofCard(record, locale) {
  const it = locale === 'it'
  const drawLabel = it ? 'Estrazione n.' : 'Draw'
  const comparison = 'comparison' in record ? dorsoduroTodayAudit.comparisons[record.comparison] : undefined
  const sources = dorsoduroTodayAudit.sources
  const sourceIds = [...new Set([...record.sourceIds, ...(comparison?.sourceIds ?? []), 'osm'])]
  const imagery = record.sourceIds
    .filter(id => ['agea-2012', 'biennale-2014', 'worldview-2025', 'lg01-2025'].includes(id))
    .map(id => sources[id].title[locale]).join(' · ')
  const title = 'title' in record ? record.title[locale] : dorsoduroTodayAudit.title[locale]
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 })
  const height = 'height' in record ? record.height : undefined
  const heights = height?.grade === 'C'
    ? [height.footM, height.eavesM, height.relativeM].map(m => number.format(m)).join(' / ') + ' m'
    : height ? number.format(height.wallTopM) + ' m' : ''
  const heightLabel = height?.grade === 'C' ? 'ARPAV · piede / gronda / altezza' :
    it ? 'Sommità schematica del muro' : 'Stock wall top'
  return `<details data-dorsoduro-today-draw="${record.draw}" open>
    <summary>${h(title)} · ${h(drawLabel)} ${record.draw}</summary>
    <p>${h(record.id)} · WGS84 ${h(record.anchor.map(coordinate => coordinate.toFixed(6)).join(', '))}</p>
    ${'disposition' in record ? `<p><b>${h(roofDispositions[record.disposition][locale])}</b></p>` : ''}
    <p>${h(imagery)}</p>
    <p>${h(record.note[locale])}</p>
    ${comparison ? `<h4>${h(comparison.title[locale])}</h4><p>${h(comparison.note[locale])}</p>
      <p>${h(comparison.measurements[locale])}</p>` : ''}
    ${height ? `<p>${h(heightLabel)} · ${h(heights)} · ${h(height.grade)}</p>` : ''}
    <p>${h(it
      ? 'Restano da verificare le quote di gronda attuali e il riferimento altimetrico. La continuità dopo l’ultima ripresa rimane un’inferenza.'
      : 'Present measured eaves and the vertical datum remain unresolved. Continuity after the last image remains inferred.')}</p>
    <p>${dorsoduroTodayDownload(locale)}</p>
    <details><summary>${h(words[locale].sources)}</summary><ul>${sourceIds
      .map(id => {
        const source = sources[id]
        return `<li><a href="${h(source.url)}" target="_blank" rel="noopener">${h(source.title[locale])}</a></li>`
      }).join('')}</ul></details></details>`
}

function historicalNoteCard(note, locale) {
  return `<details data-historical-note><summary>${h(note.title[locale])}</summary>
    ${note.note[locale].split('\n\n').map(paragraph => `<p>${h(paragraph)}</p>`).join('')}
    <ul>${note.sources.map(source => sourceLink(source, locale)).join('')}</ul></details>`
}

const papadopoliWallId = 'osm-20223010-ad2bb690f152cc28'
const papadopoliSourceNote = {
  title: {
    en: 'Palazzo Marcello–Pindemonte–Papadopoli · Draw 48',
    it: 'Palazzo Marcello–Pindemonte–Papadopoli · Estrazione n. 48',
  },
  note: {
    en: 'B · Ongania’s plate 56 shows tall openings, some with arched heads, projecting balconies, and sill and cornice bands on the palazzo at left. The plate was published by 1893. The exposure date, the exact placement of the photographed bays on the atlas wall and their continuity back to c. 1886 remain open, along with dimensions, materials, colours, roof form and the unseen elevations.',
    it: 'B · La tavola 56 di Ongania mostra, sul palazzo a sinistra, aperture alte, alcune ad arco, balconi aggettanti e fasce di davanzale e di cornice. La tavola fu pubblicata entro il 1893. Restano da accertare la data della ripresa, la posizione esatta delle campate fotografate sul muro dell’atlante e la loro continuità fino al 1886 circa, oltre a dimensioni, materiali, colori, forma del tetto e prospetti non visibili.',
  },
  sources: [
    {
      title: { en: 'Ferdinando Ongania · Calli e canali, plate 56', it: 'Ferdinando Ongania · Calli e canali, tavola 56' },
      url: 'https://archive.org/details/gri_33125000913786/page/n126/mode/1up',
      rights: { en: 'Getty Research Institute copy · 1893', it: 'Esemplare del Getty Research Institute · 1893' },
    },
    {
      title: { en: 'Plate 56 caption · Rio o Canale di S. Marina', it: 'Didascalia della tavola 56 · Rio o Canale di S. Marina' },
      url: 'https://archive.org/details/gri_33125000913786/page/n12/mode/1up',
      rights: { en: 'Ongania’s list of plates', it: 'Elenco delle tavole di Ongania' },
    },
    {
      title: { en: 'Giuseppe Tassini · Curiosità veneziane, pp. 419–420', it: 'Giuseppe Tassini · Curiosità veneziane, pp. 419–420' },
      url: 'https://books.google.com/books?id=O6jAykzH6-sC&pg=PA420',
      rights: { en: '1872 edition · property identification', it: 'Edizione del 1872 · identificazione della proprietà' },
    },
  ],
}

const sanGiorgioTowerNote = {
  en: 'Two sheets from Silvio Mazzoleni’s 1970 survey put the roof seat around 56–57 m and the cladding apex around 69–70.5 m above the respective drawn church grades. The reading envelopes are 54–59 m for the seat and 66–73 m for the apex. The two readings give a rise of 13.3–13.5 m within a 12–15 m envelope. The model uses a 13.3 m rise and an approximate local zero transferred from the drawn church grade. The tower threshold, vertical offset and tie to ZMPS remain unknown. Bon’s August 1997 photograph shows green cladding, a pale open belfry, a balustrade and the summit angel. Exact hues and member dimensions remain unverified. The model omits the replacement bronze, collar and mount because their dimensions are unverified.',
  it: 'Due tavole del rilievo di Silvio Mazzoleni del 1970 collocano l’imposta della copertura a circa 56–57 m e la punta del rivestimento a circa 69–70,5 m sopra i rispettivi piani di campagna disegnati per la chiesa. Gli intervalli di lettura sono 54–59 m per l’imposta e 66–73 m per la punta. Le due letture danno un rialzo di 13,3–13,5 m entro un intervallo di 12–15 m. Il modello usa un rialzo di 13,3 m e uno zero locale ricavato in modo approssimativo dal piano di campagna disegnato per la chiesa. Restano ignoti la quota della soglia del campanile, lo scarto altimetrico e il raccordo allo ZMPS. La fotografia di Bon dell’agosto 1997 mostra il rivestimento verde, la cella campanaria chiara e aperta, la balaustra e l’angelo sommitale. Le tinte esatte e le dimensioni degli elementi restano da verificare. Il modello omette la copia in bronzo, il collare e il supporto perché le loro dimensioni non sono verificate.',
}

const sanGiorgio1913TowerIds = new Set(['osm-3978244592-6130e9187370a4aa', 'osm-7772233822-b93d68e722cba9d2'])
const sanGiorgio1913TowerNote = {
  title: { en: 'Campanile · reported height and visible crown', it: 'Campanile · altezza riportata e coronamento visibile' },
  note: {
    en: 'Cesare Augusto Levi reported the rebuilt campanile as about 63 m high in 1890. The measurement endpoints are unspecified. Its absolute height in 1913 remains unverified (grade D). The period photographs show the visible tower crown above the separate crossing lantern; they do not establish a common height datum.',
    it: 'Nel 1890 Cesare Augusto Levi indicò per il campanile ricostruito un’altezza di circa 63 m. I punti di riferimento della misura non sono specificati. L’altezza assoluta nel 1913 resta da verificare (grado D). Le fotografie d’epoca mostrano il coronamento visibile del campanile sopra la distinta lanterna della crociera; non stabiliscono un riferimento altimetrico comune.',
  },
  sources: [{
    title: { en: 'Cesare Augusto Levi · I campanili di Venezia (1890), §67, p. 42', it: 'Cesare Augusto Levi · I campanili di Venezia (1890), §67, p. 42' },
    url: 'https://archive.org/download/icampanilidivene00levi/page/n43',
  }],
}

const sanGiorgioTowerPhoto = {
  title: { en: 'Bon · San Giorgio Maggiore, August 1997', it: 'Bon · San Giorgio Maggiore, agosto 1997' },
  url: 'https://commons.wikimedia.org/wiki/File:Venice_(178278658).jpg',
  rights: { en: 'CC BY 2.0', it: 'CC BY 2.0' },
}

const chioveretePhoto = {
  title: { en: 'Lothar John · Ramo de le Chioverete', it: 'Lothar John · Ramo de le Chioverete' },
  url: 'https://commons.wikimedia.org/wiki/File:Santa_Croce,_30100_Venezia,_Italy_-_panoramio_(52).jpg',
  rights: { en: 'Panoramio / Wikimedia Commons · CC BY-SA 3.0', it: 'Panoramio / Wikimedia Commons · CC BY-SA 3.0' },
}

function chiovereteFrontageSection(locale) {
  const it = locale === 'it'
  const title = it ? 'Fotografia successiva · 21 aprile 2009' : 'Later photograph · 21 April 2009'
  const observation = it
    ? 'Nel tratto visibile del prospetto sud-est sul Ramo de le Chioverete, in primo piano a sinistra, si vedono finestre rettangolari ai livelli inferiori, aperture ad arco più in alto e un balcone aggettante con balaustra.'
    : 'The visible part of the southeast frontage on Ramo de le Chioverete, in the left foreground, shows rectangular lower windows, arched openings above and a projecting balustraded balcony.'
  const limit = it
    ? 'L’aspetto del prospetto al 17 settembre 1997 resta da verificare (grado D).'
    : 'The frontage appearance on 17 September 1997 remains unverified (grade D).'
  return `<details data-chioverete-frontage-evidence><summary>${h(title)}</summary>
    <p><strong>B · ${h(words[locale].grades[1])}</strong> · ${h(observation)}</p>
    <p>${h(limit)}</p><ul>${sourceLink(chioveretePhoto, locale)}</ul></details>`
}

const casaZane1846Edition = evidenceEditionIds.indexOf('1846')
const casaZane1846Sources = [
  {
    title: { en: 'John Ruskin · House Book 2, p. 25', it: 'John Ruskin · House Book 2, p. 25' },
    url: 'https://www.lancaster.ac.uk/fass/ruskin/eSoV/transcripts/h2/h2p25t.html',
    rights: { en: 'Lancaster University transcription', it: 'Trascrizione della Lancaster University' },
  },
  {
    title: { en: 'Casa degli Zane · Daguerreotype, c. 1851–53', it: 'Casa degli Zane · Dagherrotipo, 1851–53 circa' },
    url: 'https://commons.wikimedia.org/wiki/File:Daguerreotype-venice.jpg',
    rights: { en: 'Wikimedia Commons reproduction · public domain', it: 'Riproduzione su Wikimedia Commons · pubblico dominio' },
  },
  {
    title: { en: 'House No. 70 · Identification and repeat photographs', it: 'Casa n. 70 · Identificazione e fotografie di confronto' },
    url: 'https://www.lancaster.ac.uk/fass/ruskin/eSoV/notes/h2no70.html',
    rights: { en: 'Lancaster University · 2002 and 2006 photographs', it: 'Lancaster University · fotografie del 2002 e del 2006' },
  },
  {
    title: { en: '1808 cadastre · Parcel 10839', it: 'Catasto del 1808 · Particella 10839' },
    url: 'https://doi.org/10.5281/zenodo.16761169',
    rights: { en: 'EPFL digital edition · CC BY 4.0', it: 'Edizione digitale EPFL · CC BY 4.0' },
  },
]

function casaZane1846Section(locale) {
  const it = locale === 'it'
  const title = 'Casa degli Zane · Santa Croce 2172'
  const observation = it
    ? 'Nel 1849–50 Ruskin descrive una fila di archi gotici nel prospetto su Campo Santa Maria Mater Domini. Il dagherrotipo del 1851–53 circa e le fotografie del 2002 e del 2006 mostrano le quattro cornici della quadrifora, il davanzale, quattro croci e otto tondi sopra gli archi.'
    : 'In 1849–50 Ruskin described a row of Gothic arches on the Campo Santa Maria Mater Domini frontage. The c. 1851–53 daguerreotype and the 2002 and 2006 photographs show all four Gothic surrounds, the sill, four crosses and eight roundels above the heads.'
  const inference = it
    ? 'La presenza delle cornici, del davanzale e degli ornamenti nel 1846 è inferita dalla loro documentazione di pochi anni successiva. Il catasto del 1808 registra una casa e corte d’affitto alla particella 10839 sullo stesso fronte.'
    : 'The surrounds, sill and ornaments are inferred to have been present in 1846 based on the evidence from a few years later. The 1808 cadastre records a rental house and court at parcel 10839 along the same frontage.'
  const limits = it
    ? 'La posizione della quadrifora resta incerta tra i due segmenti che si raccordano vicino ai civici 2172 e 2173. Il modello mostra un volume indicativo. Nel 1846 restano da verificare vetrate, porta, finitura, colore, tipo di pietra e profondità del rilievo.'
    : 'The group’s placement remains unresolved between the two model segments that meet near 2172 and 2173. The model shows schematic massing. The 1846 glazing, doorway, exact finish, hue, stone type and relief depth remain unverified.'
  const { grades } = words[locale]
  return `<details data-casa-zane-1846-evidence><summary>${h(title)}</summary>
    <p><strong>B · ${h(grades[1])}</strong> · ${h(observation)}</p>
    <p><strong>C · ${h(grades[2])}</strong> · ${h(inference)}</p>
    <p><strong>D · ${h(grades[3])}</strong> · ${h(limits)}</p>
    <ul>${casaZane1846Sources.map(source => sourceLink(source, locale)).join('')}</ul></details>`
}

const ramoQuintoPhoto = {
  title: { en: 'Alfonso Bussolin · Ramo Quinto de le Case Nove', it: 'Alfonso Bussolin · Ramo Quinto de le Case Nove' },
  url: 'https://www.conoscerevenezia.it/wp-content/uploads/photo-gallery/CSDD1983/DSC_5898.JPG',
  rights: { en: 'Conoscere Venezia · CC BY-NC-SA 4.0', it: 'Conoscere Venezia · CC BY-NC-SA 4.0' },
}

function ramoQuintoFrontageSection(locale) {
  const it = locale === 'it'
  const title = it ? 'Fotografia successiva · 18 dicembre 2017' : 'Later photograph · 18 December 2017'
  const observation = it
    ? 'Sulla facciata est dell’edificio sul lato ovest del Ramo Quinto si vedono quattro file di finestre rettangolari, imposte scure e cornici chiare su una superficie rossastra.'
    : 'The east face of the block on the west side of Ramo Quinto shows four rows of rectangular windows, dark shutters and light trim against a reddish wall surface.'
  const limit = it
    ? 'Al 17 settembre 1997 restano da verificare le aperture, le finiture e l’altezza di questa facciata (grado D).'
    : 'The openings, finishes and height of this wall on 17 September 1997 remain unverified (grade D).'
  return `<details data-ramo-quinto-frontage-evidence><summary>${h(title)}</summary>
    <p><strong>B · ${h(words[locale].grades[1])}</strong> · ${h(observation)}</p>
    <p>${h(limit)}</p><ul>${sourceLink(ramoQuintoPhoto, locale)}</ul></details>`
}

function ramoQuintoTodaySection(locale) {
  const it = locale === 'it'
  const title = it ? 'Ramo Quinto · prospetto est' : 'Ramo Quinto · east elevation'
  const observed = it
    ? 'Nella foto DSC_5898 di Alfonso Bussolin del 18 dicembre 2017 alle 10:06:26 si vedono quattro livelli di aperture rettangolari con imposte scure, cornici chiare e una superficie muraria apparentemente rossastra. Il nizioleto del Ramo Quinto e il breve risvolto a nord identificano il prospetto est.'
    : 'Alfonso Bussolin’s DSC_5898, taken on 18 December 2017 at 10:06:26, shows four levels of rectangular openings with dark shutters, pale trim and an apparently reddish wall surface. The Ramo Quinto street plaque and the short north return identify the east elevation.'
  const fit = it
    ? 'Il modello riprende le proporzioni relative sul solo lato est di 22,19 m, da (2384, 920) a (2392, 1132) nella tessera 16/35009/23463, parete 121. La sagoma corrisponde all’elemento OpenStreetMap 138843252 v4. L’altezza di 15 m deriva dall’estrusione schematica dell’atlante e le tinte sono indicative.'
    : 'The model follows relative proportions on the 22.19 m east edge alone, from (2384, 920) to (2392, 1132) in tile 16/35009/23463, wall 121. The footprint matches OpenStreetMap way 138843252 v4. The 15 m atlas extrusion is schematic and the tones are illustrative.'
  const limits = it
    ? 'Restano da verificare la continuità dell’aspetto dopo lo scatto, le altezze reali, i materiali, i pigmenti e i colori esatti. Il modello si limita al prospetto est visibile.'
    : 'Continuity after the photograph, measured heights, materials, pigments and exact colours remain unknown. The model is limited to the visible east elevation.'
  const grades = words[locale].grades
  return `<details data-ramo-quinto-today-frontage><summary>${h(title)}</summary>
    <dl class="attribute-grades">
      <div><dt>${it ? 'Prospetto fotografato' : 'Photographed elevation'}</dt><dd><strong>B · ${h(grades[1])}</strong> · ${h(observed)}</dd></div>
      <div><dt>${it ? 'Corrispondenza e resa' : 'Placement and rendering'}</dt><dd><strong>C · ${h(grades[2])}</strong> · ${h(fit)}</dd></div>
      <div><dt>${it ? 'Limiti del riscontro' : 'Evidence limits'}</dt><dd><strong>${it ? 'D · Da verificare' : 'D · Unresolved'}</strong> · ${h(limits)}</dd></div>
    </dl><ul>${sourceLink(ramoQuintoPhoto, locale)}</ul></details>`
}

const formentiSouthEdition = evidenceEditionIds.indexOf('1997')
const formentiSouthTodayEdition = evidenceEditionIds.indexOf('today')
const formentiSouthPhotos = [
  {
    title: { en: 'Alfonso Bussolin · Case Nuove, looking west', it: 'Alfonso Bussolin · Case Nuove, vista verso ovest' },
    url: ramoQuintoPhoto.url,
    rights: ramoQuintoPhoto.rights,
  },
  {
    title: { en: 'Alfonso Bussolin · Case Nuove, looking east', it: 'Alfonso Bussolin · Case Nuove, vista verso est' },
    url: 'https://www.conoscerevenezia.it/wp-content/uploads/photo-gallery/CSDD1983/DSC_5892.JPG',
    rights: ramoQuintoPhoto.rights,
  },
]

function formentiSouthFrontageSection(locale) {
  const it = locale === 'it'
  const title = it ? 'Fotografie successive · 18 dicembre 2017' : 'Later photographs · 18 December 2017'
  const observation = it
    ? 'Guardando verso ovest lungo Calle de le Case Nuove, l’edificio oltre il corpo rosso del Ramo Quinto mostra aperture rettangolari con cornici chiare su una superficie giallo chiaro presso l’angolo nord-est. La ripresa in senso opposto mostra un tratto del prospetto ovest con aperture rettangolari.'
    : 'Looking west along Calle de le Case Nuove, the block beyond the red Ramo Quinto building shows rectangular openings with light surrounds against a pale yellow wall surface near its northeast corner. The reverse view shows a strip of the west façade with rectangular openings.'
  const limit = it
    ? 'Al 17 settembre 1997 restano da verificare le aperture, i materiali e i colori di muri e cornici, il numero di piani e la quota di gronda (grado D).'
    : 'The openings, wall and trim materials and colours, storey count and eaves height on 17 September 1997 remain unverified (grade D).'
  return `<details data-formenti-south-frontage-evidence><summary>${h(title)}</summary>
    <p><strong>B · ${h(words[locale].grades[1])}</strong> · ${h(observation)}</p>
    <p>${h(limit)}</p><ul>${formentiSouthPhotos.map(source => sourceLink(source, locale)).join('')}</ul></details>`
}

function formentiSouthTodaySection(locale) {
  const it = locale === 'it'
  const title = it ? 'Formenti Sud · fotografie del 18 dicembre 2017' : 'Formenti South · photographs from 18 December 2017'
  const observation = it
    ? 'Nella vista verso ovest, dietro l’edificio rosso del Ramo Quinto, si vede un tratto di parete dalla superficie giallo chiaro con aperture rettangolari e cornici chiare presso l’angolo nord-est. La ripresa in senso opposto mostra solo parte del prospetto ovest, con aperture rettangolari.'
    : 'In the westward view, behind the red Ramo Quinto building, the strip near the northeast corner shows a pale yellow wall and rectangular openings with light surrounds. The reverse view shows only part of the west face, with rectangular openings.'
  const limit = it
    ? 'Restano da verificare i prospetti completi, le tinte esatte e i materiali della parete e delle cornici.'
    : 'Full elevations, exact colours, and wall and surround materials remain unverified.'
  return `<details data-formenti-south-today-evidence><summary>${h(title)}</summary>
    <p><strong>B · ${h(words[locale].grades[1])}</strong> · ${h(observation)}</p>
    <p><strong>D · ${it ? 'Da verificare' : 'Unresolved'}</strong> · ${h(limit)}</p>
    <ul>${formentiSouthPhotos.map(source => sourceLink(source, locale)).join('')}</ul></details>`
}

const caseNuovePhotoWalls = new Set(['osm-20804300-54775d1d87447d9a', 'osm-20804300-4e946e77c3432c3c'])

function photographDate(date, locale) {
  const language = locale === 'it' ? 'it' : 'en-GB'
  const value = new Date(date)
  if (/^\d{4}-\d{2}$/.test(date)) return value.toLocaleDateString(language, { month: 'long', year: 'numeric', timeZone: 'UTC' })
  return value.toLocaleDateString(language, { dateStyle: 'long', timeZone: 'UTC' })
}

function caseNuoveFrontageSection({ date, grade, note, sourceIds }, locale) {
  const it = locale === 'it'
  const title = it ? 'Fotografia successiva' : 'Later photograph'
  const taken = photographDate(date, locale)
  const limit = it
    ? 'L’aspetto del prospetto al 17 settembre 1997 resta da verificare (grado D).'
    : 'The frontage appearance on 17 September 1997 remains unverified (grade D).'
  return `<details data-case-nuove-frontage-evidence><summary>${h(title)} · ${h(taken)}</summary>
    <p><strong>${h(grade)} · ${h(words[locale].grades[1])}</strong> · ${h(note[locale])}</p>
    <p>${h(limit)}</p><ul>${sourceLinks(sourceIds, locale, '1997', 'dorsoduro')}</ul></details>`
}

const santaCroceFrontages = new Map([
  ['osm-20223010-fe01fa54505a6669', {
    date: { en: '21 September 2006', it: '21 settembre 2006' },
    observation: {
      en: 'Visible upper-floor openings above the Capitan Uncino awning on Campo San Giacomo dall’Orio (Santa Croce 1501) are rectangular.',
      it: 'Le aperture visibili ai piani superiori, sopra la tenda del Capitan Uncino sul campo San Giacomo dall’Orio (Santa Croce 1501), sono rettangolari.',
    },
    source: {
      title: { en: 'Manfred Heyde · Campo San Giacomo dall’Orio', it: 'Manfred Heyde · Campo San Giacomo dall’Orio' },
      url: 'https://commons.wikimedia.org/wiki/File:Venice_Campo_S._Giacomo_dell_Orio.jpg',
      rights: { en: 'Wikimedia Commons · CC BY-SA 4.0', it: 'Wikimedia Commons · CC BY-SA 4.0' },
    },
  }],
  ['osm-20804300-8ce3c9e69bebc9af', {
    date: { en: '13 August 2007', it: '13 agosto 2007' },
    observation: {
      en: 'The visible part of the Rio Novo frontage south of Sotoportego de Cà Bernardo shows rectangular upper-floor openings above the wooden bridge at Tre Ponti.',
      it: 'Nel tratto visibile del prospetto sul rio Novo, a sud del sotoportego de Cà Bernardo, si vedono aperture rettangolari ai piani superiori, sopra il ponte di legno dei Tre Ponti.',
    },
    source: {
      title: { en: 'Michael Paraskevas · Rio Novo at Tre Ponti', it: 'Michael Paraskevas · Rio Novo ai Tre Ponti' },
      url: 'https://commons.wikimedia.org/wiki/File:Hotel_Arlecchino_Venezia_-_Rio_Nuovo_-_panoramio.jpg',
      rights: { en: 'Panoramio / Wikimedia Commons · CC BY-SA 3.0', it: 'Panoramio / Wikimedia Commons · CC BY-SA 3.0' },
    },
  }],
])

function santaCroceFrontageSection({ date, observation, source }, locale) {
  const it = locale === 'it'
  const title = it ? 'Fotografia successiva' : 'Later photograph'
  const limit = it
    ? 'L’aspetto del prospetto al 17 settembre 1997 resta da verificare (grado D).'
    : 'The frontage appearance on 17 September 1997 remains unverified (grade D).'
  return `<details data-santa-croce-frontage-evidence><summary>${h(title)} · ${h(date[locale])}</summary>
    <p><strong>B · ${h(words[locale].grades[1])}</strong> · ${h(observation[locale])}</p>
    <p>${h(limit)}</p><ul>${sourceLink(source, locale)}</ul></details>`
}

const santaCroceEdition = evidenceEditionIds.indexOf('1997')

function gradenigoFrontageSection(locale) {
  const { title, depicted, inference, limits, sources } = gradenigo1997
  const { grades } = words[locale]
  const unresolved = locale === 'it' ? 'Da verificare' : 'Unresolved'
  return `<details data-gradenigo-frontage-evidence><summary>${h(title[locale])}</summary>
    <p><strong>B · ${h(grades[1])}</strong> · ${h(depicted[locale])}</p>
    <p><strong>C · ${h(grades[2])}</strong> · ${h(inference[locale])}</p>
    <p><strong>D · ${unresolved}</strong> · ${h(limits[locale])}</p>
    <ul>${sources.map(source => sourceLink(source, locale)).join('')}</ul></details>`
}

function condulmerFrontageSection(locale) {
  const { laterPhoto, research, edition } = condulmer1997
  const title = locale === 'it' ? 'Fotografia successiva' : 'Later photograph'
  return `<details data-santa-croce-frontage-evidence><summary>${h(title)} · ${h(photographDate(laterPhoto.date, locale))}</summary>
    <p><strong>${h(laterPhoto.grade)} · ${h(words[locale].grades[1])}</strong> · ${h(laterPhoto.note[locale])}</p>
    <p>${h(research.note[locale])}</p><ul>${sourceLinks([...laterPhoto.sourceIds, ...research.sourceIds], locale, edition, 'santa-croce')}</ul></details>`
}

/** @param {import('./rialto-right-bank-1913.js').RightBankFrontage} frontage */
function rightBankFrontageSection({ name, facade, roof, model, identitySource }, locale) {
  const it = locale === 'it'
  const title = it ? `${name} nell’autocromia del 1912` : `${name} in the 1912 autochrome`
  const scope = it
    ? 'L’autocromia dell’ottobre 1912 mostra solo una parte del prospetto sul Canal Grande. L’altezza del muro nell’atlante è schematica.'
    : 'The October 1912 autochrome shows only part of the Grand Canal elevation. The atlas wall height is schematic.'
  const limits = it
    ? 'Restano da verificare le tinte esatte, i materiali, la quota di gronda, i risvolti e le parti del tetto fuori campo.'
    : 'Exact colours, materials, eaves height, returns and unseen roof surfaces remain unresolved.'
  const depicted = it ? 'B · Raffigurato' : 'B · Depicted'
  return `<details data-rialto-right-bank-evidence><summary>${h(title)}</summary>
    <p>${h(scope)}</p>${model ? `<p>${h(model[locale])}</p>` : ''}<dl class="attribute-grades">
      <div><dt>${it ? 'Prospetto visibile' : 'Visible elevation'}</dt><dd><strong>${depicted}</strong> · ${h(facade[locale])}</dd></div>
      ${roof ? `<div><dt>${it ? 'Sagoma visibile del tetto' : 'Visible roof silhouette'}</dt><dd><strong>${depicted}</strong> · ${h(roof[locale])}</dd></div>` : ''}
      <div><dt>${it ? 'Limiti del riscontro' : 'Evidence limits'}</dt><dd><strong>${it ? 'D · Da verificare' : 'D · Unresolved'}</strong> · ${h(limits)}</dd></div>
    </dl><ul>${sourceLink(rightBankAutochrome, locale)}${sourceLink(rightBankComparison, locale)}${identitySource ? sourceLink(identitySource, locale) : ''}</ul></details>`
}

function rialtoTodayFrontageSection(locale) {
  const it = locale === 'it'
  const title = it ? 'Casa presso il ponte di Rialto' : 'House beside Rialto Bridge'
  const observed = it
    ? 'Il 5 aprile 2024 il prospetto corto rivolto verso il ponte mostra due finestre rettangolari alte sulla parete, due finestre ad arco con imposte scure e parapetti chiari, e una cornice chiara di gronda su fondo crema. Sotto il parapetto sinistro si vede la sommità di un altro arco, appena sopra la copertina del ponte.'
    : 'On 5 April 2024 the short bridge-facing elevation shows two high rectangular windows, two arched windows with dark shutters and pale guards, and a pale cornice on a cream wall. The crown of a lower arch is visible beneath the left guard, just above the bridge coping.'
  const fit = it
    ? 'La terrazza recintata e il piccolo volume coperto visibili l’11 dicembre aiutano a riconoscere l’edificio. La foto di aprile guida le proporzioni relative sul lato nord-ovest dell’unità CTRN 2847779. Le tinte sono indicative.'
    : 'The fenced terrace and small roofed enclosure visible on 11 December help identify the building. The April view guides the relative proportions on the northwest edge of CTRN unit 2847779. The tones are illustrative.'
  const limits = it
    ? 'Il ponte nasconde il resto dell’arco inferiore e gran parte della parete sottostante, resa come superficie priva di dettagli. Restano da verificare gli usi dei singoli piani, le misure reali, i materiali e i colori esatti.'
    : 'The bridge hides the rest of the lower arch and much of the wall below, represented as a plain surface. The uses of individual floors, measured dimensions, materials and exact colours remain unknown.'
  return `<details data-rialto-today-frontage><summary>${h(title)}</summary>
    <dl class="attribute-grades">
      <div><dt>${it ? 'Prospetto visibile' : 'Visible elevation'}</dt><dd><strong>${it ? 'B · Raffigurato' : 'B · Depicted'}</strong> · ${h(observed)}</dd></div>
      <div><dt>${it ? 'Corrispondenza e resa' : 'Placement and rendering'}</dt><dd><strong>${it ? 'C · Inferito' : 'C · Inferred'}</strong> · ${h(fit)}</dd></div>
      <div><dt>${it ? 'Limiti del riscontro' : 'Evidence limits'}</dt><dd><strong>${it ? 'D · Da verificare' : 'D · Unresolved'}</strong> · ${h(limits)}</dd></div>
    </dl><ul>${rialtoTodaySources.map(source => sourceLink(source, locale)).join('')}</ul></details>`
}

const queriniEdition = evidenceEditionIds.indexOf('1913')
const queriniSources = [
  {
    title: {
      en: 'Auguste Léon · October 1912 · A 4 028 (IF56355)',
      it: 'Auguste Léon · ottobre 1912 · A 4 028 (IF56355)',
    },
    url: 'https://collections.albert-kahn.hauts-de-seine.fr/document/campielo-querimi-a-cote-de-l-eglise-santa-maria-formosa/617a7a43cf8b8968b337e732',
    rights: { en: 'Archives de la Planète, musée Albert-Kahn · CC0', it: 'Archives de la Planète, musée Albert-Kahn · CC0' },
  },
  {
    title: {
      en: 'Lothar John · 6 May 2013 · location comparison',
      it: 'Lothar John · 6 maggio 2013 · confronto per la localizzazione',
    },
    url: 'https://commons.wikimedia.org/wiki/File:Castello,_30100_Venezia,_Italy_-_panoramio_(110).jpg',
    rights: { en: 'Wikimedia Commons · CC BY-SA 3.0', it: 'Wikimedia Commons · CC BY-SA 3.0' },
  },
  {
    title: {
      en: 'Abxbay · 11 August 2017 · location comparison',
      it: 'Abxbay · 11 agosto 2017 · confronto per la localizzazione',
    },
    url: 'https://commons.wikimedia.org/wiki/File:Priv_bridge_on_clo_querini.jpg',
    rights: { en: 'Wikimedia Commons · CC BY-SA 4.0', it: 'Wikimedia Commons · CC BY-SA 4.0' },
  },
]

function queriniFrontageSection(locale) {
  const it = locale === 'it'
  const title = it ? 'Campiello Querini Stampalia · prospetto sud sulla piazzetta' : 'Campiello Querini Stampalia · south façade facing the square'
  const scope = it
    ? 'L’autocromia dell’ottobre 1912 guida il modello 3D del tratto di muro sulla piazzetta presso l’angolo con il rio, vicino all’attuale civico Castello 5258. Il riscontro catastale del 1808 riguarda il muro ovest sul Rio del Mondo Novo.'
    : 'The October 1912 autochrome guides the 3D treatment of the square-facing wall fragment by the canal corner, near the present-day Castello 5258 address. The 1808 parcel evidence concerns the west wall along Rio del Mondo Novo.'
  const observation = it
    ? 'Nel tratto vicino all’angolo si vedono due finestre con imposte al piano superiore, un’apertura con inferriata al piano terra e una breve fascia di copertura dall’aspetto di coppi. La parete appare grigio crema chiaro, con una fascia più grigia e marezzata alla base.'
    : 'The fragment near the corner shows two upper shuttered windows, a low barred opening and a short strip of tiled-looking roof. The wall appears pale cream-grey, with a mottled greyer band at the base.'
  const limits = it
    ? 'L’altezza di 5 m del muro e la geometria della copertura nel modello sono schematiche. Le tinte e le posizioni delle aperture nel modello sono indicative. Restano da accertare l’altezza e la quota di gronda storiche, i materiali, le tinte esatte, la forma della copertura e l’aspetto nel 1913. La posizione della porta, del corpo rialzato e delle altre aperture fotografate rispetto al limite cartografato resta incerta, così come le aperture e le finiture del muro sul rio.'
    : 'The atlas wall height of 5 m and the roof geometry are schematic. The rendered shades and opening positions are illustrative. Historic wall and eaves heights, materials, exact colours, roof form and appearance in 1913 remain unresolved. The positions of the doorway, raised bay and other photographed openings relative to the mapped wall boundary are uncertain. The canal wall’s openings and finishes remain unknown.'
  return `<details data-querini-1913-evidence><summary>${h(title)}</summary>
    <p>${h(scope)}</p><p><strong>B · ${h(words[locale].grades[1])}</strong> · ${h(observation)}</p>
    <p><strong>D · ${it ? 'Da verificare' : 'Unresolved'}</strong> · ${h(limits)}</p>
    <ul>${queriniSources.map(source => sourceLink(source, locale)).join('')}</ul></details>`
}

const sanSimeonEdition = evidenceEditionIds.indexOf('1913')
const bragoraEdition = evidenceEditionIds.indexOf(bragora1913.edition)
const bragoraAutochrome = {
  title: {
    en: 'Auguste Léon, Place Bandiera et Moro, October 1912 · A 4 010 (IF56337)',
    it: 'Auguste Léon, Place Bandiera et Moro, ottobre 1912 · A 4 010 (IF56337)',
  },
  url: 'https://collections.albert-kahn.hauts-de-seine.fr/document/place-bandiera-et-moro/617a7a43cf8b8968b337e658',
  rights: {
    en: 'Archives de la Planète, Département des Hauts-de-Seine, musée Albert-Kahn · CC0',
    it: 'Archives de la Planète, Département des Hauts-de-Seine, musée Albert-Kahn · CC0',
  },
}

const bragoraFrontage = {
  en: {
    title: 'Domestic frontage at Campo Bandiera e Moro',
    scope: `The October 1912 autochrome shows the northern part of the west elevation on the east side of the campo, across the alley from Palazzo Gritti Badoer. The 1913 detail uses approximate positions and dimensions on the larger schematic block, whose placeholder wall height is ${bragora1913.height} m.`,
    findings: [
      ['Visible wall finish and colour', 'B · Depicted', 'The plate shows a weathered, muted reddish-brown finish with pale worn patches near the ground, light narrow surrounds and darker shutters around some rectangular openings.'],
      ['Façade and roof details', 'B · Depicted', 'The plate shows three upper window rows over the ground floor, two clear entrances and three dormer-like projections on the visible tiled-looking roof slope. Laundry obscures several openings and the right edge cuts off the rest of the frontage.'],
      ['Materials', 'C · Inferred', 'Lime plaster, stone surrounds and clay roof tiles are plausible readings. The binder, stone type, and tile fabric are uncertain.'],
      ['Exact shades and unseen surfaces', 'D · Unresolved', 'Lighting, weathering and the scan cast limit colour precision. The southern part of the west elevation, the side and courtyard walls, and most of the roof are outside this view.'],
    ],
  },
  it: {
    title: 'Fronte residenziale in Campo Bandiera e Moro',
    scope: `L’autocromia dell’ottobre 1912 mostra il tratto nord del prospetto ovest, sul lato orientale del campo, oltre la calle che lo separa da Palazzo Gritti Badoer. I dettagli del 1913 hanno posizioni e dimensioni indicative sull’isolato schematico più esteso, con muri di altezza convenzionale pari a ${bragora1913.height} m.`,
    findings: [
      ['Finitura e colore visibili', 'B · Raffigurato', 'La lastra mostra una finitura bruno-rossastra attenuata e degradata, con chiazze chiare vicino a terra, cornici sottili e chiare e imposte più scure in corrispondenza di alcune aperture rettangolari.'],
      ['Dettagli della facciata e del tetto', 'B · Raffigurato', 'La lastra mostra tre file di finestre sopra il piano terra, due ingressi ben visibili e tre sporgenze simili ad abbaini sulla falda che appare rivestita di tegole. Il bucato nasconde alcune aperture e il margine destro taglia il resto del prospetto.'],
      ['Materiali', 'C · Inferito', 'Intonaco a calce, cornici in pietra e tegole in cotto sono letture plausibili. Restano incerti il legante, il tipo di pietra e l’impasto delle tegole.'],
      ['Tinte esatte e superfici fuori campo', 'D · Da verificare', 'Illuminazione, degrado e dominante della scansione limitano la precisione cromatica. Restano fuori campo il tratto sud del prospetto ovest, le pareti laterali e dei cortili e gran parte della copertura.'],
    ],
  },
}

function bragoraFrontageSection(locale) {
  const record = bragoraFrontage[locale]
  return `<details data-bragora-frontage-evidence><summary>${h(record.title)}</summary>
    <p>${h(record.scope)}</p>
    <dl class="attribute-grades">${record.findings.map(([label, grade, note]) =>
      `<div><dt>${h(label)}</dt><dd><strong>${h(grade)}</strong> · ${h(note)}</dd></div>`).join('')}</dl>
    <ul>${sourceLink(bragoraAutochrome, locale)}</ul></details>`
}

const ponteCroceEdition = evidenceEditionIds.indexOf('c1729')
const ponteCroceSources = [
  {
    title: {
      en: 'Canaletto · Grand Canal looking west · Royal Collection RCIN 407267',
      it: 'Canaletto · Canal Grande verso ovest · Royal Collection RCIN 407267',
    },
    url: 'https://col.rct.uk/collection/407267/the-grand-canal-looking-west-with-the-scalzi-and-san-simeone-piccolo',
  },
  {
    title: { en: '1740 land register · Ponte della Croce entries', it: 'Catastici del 1740 · voci del ponte della Croce' },
    url: 'https://github.com/epfl-timemachine/venice-1740-landregister/blob/6a01d71595738e168c9290b490c4b1bb408067a7/1740_Catastici_2026-05-12.tsv',
    rights: evidenceSources['catastici-1740'].rights,
  },
]

function ponteCroceChimneySection(locale) {
  const it = locale === 'it'
  const title = it ? 'Comignolo presso il ponte della Croce' : 'Chimney by Ponte della Croce'
  const depiction = it
    ? 'La veduta di Canaletto, datata al 1726–27 circa, raffigura un comignolo stretto con una sommità un poco più larga sopra il tetto basso presso il ponte della Croce.'
    : 'Canaletto’s view, dated about 1726–27, shows a narrow chimney with a slightly wider cap above the low roofline near Ponte della Croce.'
  const location = it
    ? 'I Catastici del 1740 documentano case e botteghe all’imbocco orientale del ponte, sul lato di San Simeone Piccolo. Tra le particelle del 1808 collegate a queste voci, la 12306 è la candidata principale e l’adiacente 12305 resta plausibile.'
    : 'The 1740 register records houses and shops at the east bridgehead on the San Simeone Piccolo side. Of the linked 1808 parcels, 12306 is the leading candidate and adjoining 12305 remains plausible.'
  const limits = it
    ? 'Nell’allineamento locale, i due punti scelti all’imbocco del rio sulla pianta di Ughi distano 27,15 m e 28,57 m dai rispettivi punti del catasto del 1808. Restano da accertare il tetto, il punto di appoggio e le dimensioni del comignolo.'
    : 'In the local alignment, the two points picked at the canal mouth on Ughi’s map fall 27.15 m and 28.57 m from the corresponding 1808 cadastral points. The chimney’s roof, mounting point and dimensions remain unresolved.'
  const { grades } = words[locale]
  return `<details data-ponte-croce-chimney-evidence><summary>${h(title)}</summary>
    <p><strong>B · ${h(grades[1])}</strong> · ${h(depiction)}</p>
    <p><strong>C · ${h(grades[2])}</strong> · ${h(location)}</p>
    <p><strong>D · ${it ? 'Da verificare' : 'Unresolved'}</strong> · ${h(limits)}</p>
    <ul>${ponteCroceSources.map(source => sourceLink(source, locale)).join('')}${sourceLinks(['cadastre-1808', 'c1729'], locale)}</ul></details>`
}

const barbarigoEdition = evidenceEditionIds.indexOf(barbarigoFrontage.edition)

function barbarigoFrontageSection(locale) {
  const it = locale === 'it'
  const title = it ? 'Palazzo Barbarigo della Terrazza sul Rio di San Polo' : 'Palazzo Barbarigo della Terrazza on the Rio di San Polo'
  const scope = it
    ? 'L’autocromia di Auguste Léon dell’ottobre 1912 mostra la parte bassa del prospetto principale, guardando lungo il rio verso l’interno. La lastra offre un confronto per l’edizione del 1913. L’atlante rappresenta un isolato più esteso, con un muro di altezza convenzionale pari a 5 m.'
    : 'Auguste Léon’s October 1912 autochrome shows the lower main façade looking inland along the rio. The plate provides a comparison for the 1913 edition. The atlas uses a larger block with a schematic 5 m wall.'
  const observation = it
    ? 'Nei tratti visibili si vedono il portale ad arco sull’acqua, le aperture ovali ai lati, il balcone su mensole, le cornici chiare, la finitura grigio-bruna smorzata e le grate scure.'
    : 'The visible details include the arched water portal, flanking oval openings, bracketed balcony, pale trim, muted grey-brown wall finish and dark grilles.'
  const treatment = it
    ? 'A distanza ravvicinata il modello riprende forme e contrasti del tratto visibile sul rio. Le tinte e le quote del disegno sono indicative.'
    : 'At close zoom the model shows the forms and contrasts of the visible section along the rio. The rendered shades and vertical layout are illustrative.'
  const limits = it
    ? 'Restano da verificare le tinte esatte, la composizione dei materiali, l’altezza e l’aspetto nel 1913. La parte alta del prospetto, la copertura e l’ala sul Canal Grande sono fuori campo.'
    : 'Exact colours, material composition, height and appearance in 1913 remain unresolved. The upper façade, the roof and the Grand Canal wing are outside the frame.'
  return `<details data-barbarigo-1913-evidence><summary>${h(title)}</summary>
    <p>${h(scope)}</p><p><strong>B · ${h(words[locale].grades[1])}</strong> · ${h(observation)}</p>
    <p><strong>D · ${it ? 'Da verificare' : 'Unresolved'}</strong> · ${h(limits)}</p>
    <p>${h(treatment)}</p><ul>${barbarigoSources.map(source => sourceLink(source, locale)).join('')}</ul></details>`
}

const calleOrbiSource = {
  title: { en: 'Giambattista Cecchini · Santa Maria Formosa (1863), Marciana 138.c.64',
    it: 'Giambattista Cecchini · Santa Maria Formosa (1863), Marciana 138.c.64' },
  url: 'https://www.europeana.eu/item/447/GEO0002960',
  rights: { en: 'Citation only.', it: 'Solo citazione.' },
}

function calleOrbiFrontageSection(locale) {
  const it = locale === 'it'
  const title = it ? 'Calle dei Orbi presso il ponte · 1863 circa' : 'Calle dei Orbi by the bridge · c. 1863'
  const observation = it
    ? 'Nella veduta di Giambattista Cecchini, catalogata al 1863, la casa all’imbocco del Ponte de Ruga Giuffa dal campo presenta due aperture superiori ad arco a tutto sesto. Più in basso un balcone gira l’angolo sul lato del rio.'
    : 'Giambattista Cecchini’s plate, catalogued to 1863, shows two round-headed upper openings on the house at the campo approach to Ponte de Ruga Giuffa. Below them, a balcony wraps around the corner onto the canal side.'
  const limits = it
    ? 'La veduta documenta questo tratto d’angolo. Restano da verificare la disposizione completa delle aperture, le dimensioni, i materiali, il colore e la data di realizzazione delle aperture e del balcone.'
    : 'The view documents this corner fragment. The full opening layout, dimensions, materials, colour and installation date of the openings and balcony remain unverified.'
  return `<details data-calle-orbi-c1863-evidence><summary>${h(title)}</summary>
    <p><strong>B · ${h(words[locale].grades[1])}</strong> · ${h(observation)}</p>
    <p><strong>D · ${it ? 'Da verificare' : 'Unresolved'}</strong> · ${h(limits)}</p>
    <ul>${sourceLink(calleOrbiSource, locale)}</ul></details>`
}

const castello6218WallId = 'osm-19269730-13c6cad667f24749'
const castello6218Edition = evidenceEditionIds.indexOf('1846')
const castello6218Sources = [
  {
    title: { en: 'John Ruskin · House Book 2, pp. 37L–37', it: 'John Ruskin · House Book 2, pp. 37L–37' },
    url: 'https://www.lancaster.ac.uk/fass/ruskin/eSoV/transcripts/h2/h2p37f.html',
    rights: { en: 'Lancaster University facsimile · RF1996P1618', it: 'Facsimile della Lancaster University · RF1996P1618' },
  },
  {
    title: { en: 'House No. 76 and the 2006 comparison photograph', it: 'Casa n. 76 e fotografia di confronto del 2006' },
    url: 'https://www.lancaster.ac.uk/fass/ruskin/eSoV/notes/h2houseno76.html',
    rights: { en: 'Lancaster University · editorial identification', it: 'Lancaster University · identificazione dei curatori' },
  },
  {
    title: { en: '1808 cadastre · Santa Maria Formosa, parcel 3546', it: 'Catasto del 1808 · Santa Maria Formosa, particella 3546' },
    url: 'https://doi.org/10.5281/zenodo.16761169',
    rights: { en: 'EPFL digital edition · CC BY 4.0', it: 'Edizione digitale EPFL · CC BY 4.0' },
  },
  {
    title: { en: 'Austrian cadastre · Castello II, lot 411', it: 'Catasto austriaco · Castello II, particella 411' },
    url: 'https://asve.arianna4.cloud/patrimonio/e4853284-b19a-453d-bae9-ca39c805a4bc',
    rights: { en: 'Archivio di Stato di Venezia · ASVE_MA_003236, series 1838–46', it: 'Archivio di Stato di Venezia · ASVE_MA_003236, serie 1838–46' },
  },
  {
    title: { en: 'Castello II crop used for the affine fit', it: 'Dettaglio di Castello II usato per la registrazione affine' },
    url: 'https://asvenezia.jarvis.memooria.org/images/iiif/db/bfce5c73-542d-4af8-abe4-d9c5da655876/8620,4130,1120,1600/1120,/0/default.jpg',
    rights: { en: 'Archivio di Stato di Venezia · sheet detail', it: 'Archivio di Stato di Venezia · dettaglio della mappa' },
  },
]

function castello6218Section(locale) {
  const it = locale === 'it'
  const { grades } = words[locale]
  const observation = it
    ? 'Nel 1849–50 Ruskin annotò due finestre del quarto ordine sia al primo sia al secondo piano della casa n. 76 e un rivestimento in legno sul fusto del piano inferiore.'
    : 'In 1849–50 Ruskin recorded two fourth-order windows on each of the first two upper storeys of House No. 76 and wood casing on the shaft at the lower of those storeys.'
  const registration = it
    ? 'Sulla parete del modello, sul lato est di Calle Trevisana o Cicogna, ricadono le posizioni cartografiche di due ingressi odierni, 6218 e 6219. La particella austriaca 411 corrisponde probabilmente alla casa d’affitto registrata nel 1808 alla particella 3546. Una registrazione affine locale della mappa austriaca su cinque vertici del catasto del 1808 colloca il fronte della particella 411 circa 2,5–2,7 m a est della parete del modello. Lo scarto quadratico medio sui sei vertici di controllo esclusi dal calcolo è di 1,60 m. Il confine preciso tra le due case resta incerto.'
    : 'The model wall on the east side of Calle Trevisana o Cicogna spans the mapped positions of two present-day doorways, 6218 and 6219. Austrian lot 411 probably corresponds to the rental house on 1808 parcel 3546. A local affine fit of the Austrian sheet to five corners in the 1808 cadastre places the lot 411 frontage about 2.5–2.7 m east of the model wall. Six withheld corners give a root-mean-square error of 1.60 m. The precise division between the houses remains uncertain.'
  const limits = it
    ? 'L’osservazione del 1849–50 è successiva al 1846 di tre o quattro anni e non dimostra lo stato delle finestre nel 1846. Per il 1846 restano da verificare la posizione e la larghezza delle aperture, le quote, le finiture e lo stato degli archi, dei fusti, del rivestimento ligneo, degli scuri e delle tamponature. Il modello lascia il rilievo delle finestre in sospeso.'
    : 'The 1849–50 observation is three to four years later than 1846 and does not establish the windows’ state in 1846. The 1846 opening positions and widths, their elevations, the wall finish and the state of the arches, shafts, wood casing, shutters and blocking remain unresolved. The window relief is left unplaced.'
  return `<details data-castello-6218-evidence open><summary>Castello 6218 · Calle Trevisana o Cicogna</summary>
    <p><strong>B · ${h(grades[1])}</strong> · ${h(observation)}</p>
    <p><strong>C · ${h(grades[2])}</strong> · ${h(registration)}</p>
    <p><strong>D · ${it ? 'Da verificare' : 'Unresolved'}</strong> · ${h(limits)}</p>
    <ul>${castello6218Sources.map(source => sourceLink(source, locale)).join('')}</ul></details>`
}

const ghettoNuovoPhotos = ['R05', 'R06'].map(frame => ({
  title: { en: `Marc Ryckaert · 22 May 2014, ${frame}`, it: `Marc Ryckaert · 22 maggio 2014, ${frame}` },
  url: `https://commons.wikimedia.org/wiki/File:Campo_del_Ghetto_Nuovo_${frame}.jpg`,
  rights: { en: 'CC BY-SA 4.0', it: 'CC BY-SA 4.0' },
}))

const ghettoNuovoFootprint = {
  title: { en: 'OpenStreetMap · building footprint 138841474', it: 'OpenStreetMap · sagoma dell’edificio 138841474' },
  url: 'https://www.openstreetmap.org/way/138841474',
  rights: { en: 'ODbL 1.0', it: 'ODbL 1.0' },
}

function ghettoNuovoFrontageSection(eraId, locale) {
  const it = locale === 'it'
  const modern = eraId === 'today'
  const title = it ? 'Campo del Ghetto Nuovo · abitazioni sul lato occidentale' : 'Campo del Ghetto Nuovo · west-side apartments'
  const photograph = it
    ? 'Le fotografie del 22 maggio 2014 mostrano due file superiori di quattro aperture rettangolari con cornici chiare nel tratto vicino al memoriale.'
    : 'The 22 May 2014 photographs show two upper rows of four rectangular openings with pale surrounds in the section nearest the memorial.'
  const placement = it
    ? 'L’estremità presso il memoriale e l’allineamento sul campo collocano le aperture sul tratto settentrionale del prospetto orientale della sagoma 138841474.'
    : 'The end beside the memorial and the alignment along the campo place the openings on the northern section of the east-facing wall of footprint 138841474.'
  const aerial = it
    ? 'Il mosaico AIMA mostra il corpo di fabbrica sul lato occidentale del campo. L’indice al centro del prospetto restituisce il fotogramma 127160w, datato agosto 1996. Le fotografie del 2014 servono da confronto moderno.'
    : 'The AIMA mosaic shows the range on the west side of the campo. The index at the frontage returns frame 127160w, dated August 1996. The 2014 photos provide a modern comparison.'
  const model = it ? 'Le proporzioni e le tinte del modello sono indicative.' : 'The modeled proportions and shades are illustrative.'
  const limits = modern
    ? it ? 'Restano da verificare dimensioni, materiale delle cornici e colori esatti.'
      : 'Dimensions, surround material and exact colours remain unresolved.'
    : it ? 'Restano da verificare aperture, finiture e colori del prospetto al 17 settembre 1997.'
      : 'The openings, finishes and colours of the elevation on 17 September 1997 remain unresolved.'
  const sources = modern ? [ghettoNuovoFootprint, ...ghettoNuovoPhotos] : [
    {
      title: periodAppearanceSources['domestic-1996-aerial'].title,
      url: periodAppearanceSources['domestic-1996-aerial'].url,
      rights: { en: 'Reference citation', it: 'Citazione della fonte' },
    },
    ...ghettoNuovoPhotos,
  ]
  return `<details data-ghetto-nuovo-frontage><summary>${h(title)}</summary>
    ${modern ? `<p><strong>B · ${h(words[locale].grades[1])}</strong> · ${h(photograph)}</p>` : ''}
    <p><strong>C · ${h(words[locale].grades[2])}</strong> · ${h(modern ? placement + ' ' + model : aerial)}</p>
    <p><strong>D · ${it ? 'Da verificare' : 'Unresolved'}</strong> · ${h(limits)}</p>
    <ul>${sources.map(source => sourceLink(source, locale)).join('')}</ul></details>`
}

const roofComparisonSource = {
  title: { en: 'MASE / Blom CGR colour orthophoto · 2000 series', it: 'Ortofoto a colori MASE / Blom CGR · serie 2000' },
  url: 'https://www.pcn.minambiente.it/geoportal/csw?SERVICE=CSW&VERSION=2.0.2&REQUEST=GetRecordById&outputSchema=http%3A%2F%2Fwww.isotc211.org%2F2005%2Fgmd&elementSetName=full&ID=m_amte%3A299FN3%3A2637cb18-6d0c-4508-bd6e-64804e85a550',
  rights: { en: 'Reference citation. Image reuse pending.', it: 'Citazione della fonte. Riutilizzo dell’immagine da verificare.' },
}

const roofColourWords = {
  en: {
    title: 'Roof colour evidence',
    family: 'C · Inferred muted warm roof family',
    bracket: 'The two ranges are visible in August 1996 grayscale imagery. Frame 45_1284, dated 31 August 1999, shows warm tones at the scale of the roof group. The map uses an illustrative tone for the pair.',
    exact: 'D · Exact colour on 17 September 1997 unresolved',
    comparison: 'B · Visible colour in the comparison image',
    comparisonNote: 'The 2000-series mosaic shows one or more exposed roof components. The local capture date is unresolved and the samples cannot establish the edition’s exact colour.',
    hold: 'The comparison image yielded no reliable component sample for this footprint.',
  },
  it: {
    title: 'Riscontri sul colore del tetto',
    family: 'C · Famiglia cromatica calda e smorzata, inferita',
    bracket: 'I due corpi sono visibili nelle immagini in bianco e nero dell’agosto 1996. Il fotogramma 45_1284, datato 31 agosto 1999, mostra toni caldi alla scala del gruppo di tetti. La mappa usa una tinta indicativa per i due corpi.',
    exact: 'D · Colore esatto al 17 settembre 1997 da verificare',
    comparison: 'B · Colore visibile nell’immagine di confronto',
    comparisonNote: 'Il mosaico della serie 2000 mostra una o più parti esposte del tetto. La data di ripresa locale resta incerta e i campioni non consentono di stabilire il colore esatto dell’edizione.',
    hold: 'L’immagine di confronto non ha fornito campioni affidabili per questa sagoma.',
  },
}

function giudeccaRoofColourSection(eraId, id, locale) {
  const record = giudeccaRoofColourEvidence(eraId, id)
  if (!record) return ''
  const t = roofColourWords[locale]
  return `<details data-roof-colour-evidence><summary>${h(t.title)}</summary>
    ${giudeccaRoofColour(eraId, id) ? `<p><strong>${h(t.family)}</strong></p><p>${h(t.bracket)}</p>
      <ul>${sourceLinks(['giudecca-aima', 'veneto-1999-strip45'], locale)}</ul>` : ''}
    <p><strong>${h(t.exact)}</strong></p>
    ${record.comparisonComponents ? `<p><strong>${h(t.comparison)}</strong></p><p>${h(t.comparisonNote)}</p>`
      : `<p>${h(t.hold)}</p>`}
    <ul>${sourceLink(roofComparisonSource, locale)}</ul></details>`
}

export function bovoloCard(locale) {
  return `<section data-bovolo-evidence><h3 id="bovolo-card-title" tabindex="-1">${h(bovolo.title[locale])}</h3><p>${h(bovolo.note[locale])}</p>
    <dl class="attribute-grades">${bovolo.findings.map(({ label, grade, note }) =>
      `<div><dt>${h(label[locale])}</dt><dd><strong>${h(grade)}</strong> · ${h(note[locale])}</dd></div>`).join('')}</dl>
    <p><strong>${h(bovolo.coverage[locale])}</strong><br>${h(bovolo.modelNote[locale])}</p>
    <ul>${sourceLinks([bovolo.sourceId], locale)}</ul>
    <button class="notes" data-bovolo-locate>${h(bovolo.locate[locale])}</button></section>`
}

export function gradeLegend(locale) {
  return Object.entries(gradeColors).map(([grade, color], index) =>
    `<span class="grade-key"><i style="background:${color}" aria-hidden="true"></i>${grade} · ${h(words[locale].grades[index])}</span>`).join('')
}

export function attributeName(attribute, locale) {
  return words[locale].attrs[evidenceAttributes.indexOf(attribute)]
}

export function cadastreCredit() {
  return `<a href="${cadastre1808.doi}">${h(cadastre1808.credit)}</a> · <a href="${cadastre1808.license}">CC BY 4.0</a>`
}

const geometryUseStatusIt = new Map([
  ['No known restrictions', 'Nessuna restrizione nota'],
  ['Public domain', 'Pubblico dominio'],
])

const sanZanDegolaWoodcut = {
  title: {
    en: 'San Zan Degolà in the 1500 woodcut',
    it: 'San Zan Degolà nella xilografia del 1500',
  },
  note: {
    en: 'The inscription and tall campanile beside the crossing, east of the rio, identify San Giovanni Decollato in the print (B, depicted). The tower’s exact base and dimensions remain unknown. The nearby wall runs roughly parallel to the south edge of the flat outline inferred from four 1808 cadastral vertices. Its apparent western turn and the point where a roof hides it to the east miss the corresponding corners. The wall, its openings and the nearby pitched roofs remain unassigned to the church.',
    it: 'L’iscrizione e l’alto campanile, presso l’attraversamento sulla riva orientale del rio, identificano San Giovanni Decollato nella stampa (B, raffigurato). Restano incerti la posizione esatta della base e le dimensioni del campanile. Il muro vicino corre quasi parallelo al lato sud della sagoma in pianta inferita da quattro vertici catastali del 1808. L’apparente svolta a ovest e il punto in cui un tetto nasconde il muro a est non coincidono con i vertici corrispondenti. L’attribuzione alla chiesa del muro, delle sue aperture e dei tetti a falde vicini resta incerta.',
  },
  sources: [evidenceSources['1500']],
}

export function traceCard(eraId, trace, sources, locale) {
  const t = words[locale]
  const appearance = giudeccaFacadeEvidence(eraId, trace.id)
  const group = eraId === '1500' && Object.hasOwn(giudecca1500GroupEvidence, trace.id)
    ? giudecca1500GroupEvidence[trace.id] : undefined
  const sanZanDegola = eraId === '1500' && trace.id === 'santa-croce-san-zan-degola-core-1500'
  const historicalNote = eraId === 'c1729' && Object.hasOwn(giudeccaC1729TraceNotes, trace.id)
    ? giudeccaC1729TraceNotes[trace.id] : undefined
  const industrialFrontage = eraId === 'c1863' && trace.id === 'santa-croce-rio-sant-andrea-west-c1863'
    ? tobaccoFrontage : undefined
  const stuckyPhase = eraId === 'c1886' && trace.id === 'giudecca-molini-stucky-block-c1886'
  return `<div class="review-panel"><h2>${h(trace.label[locale])}</h2><p>${h(trace.note[locale])}</p>
      <p class="record-id">${h(eraId)} / ${h(trace.id)}</p><dl class="attribute-grades">${evidenceAttributes.map(attr =>
        `<div><dt>${h(attributeName(attr, locale))}</dt><dd>${h(trace.grades[attr])}</dd></div>`).join('')}</dl>
      <p class="grade-legend">${gradeLegend(locale)}</p><h3>${h(t.sources)}</h3><ul>${trace.sourceIds.map(key => {
        const source = sources[key]
        const coordinate = trace.geometrySourceIds?.includes(key)
        let role = ''
        let rights = source.rights
        if (coordinate) {
          const useStatus = locale === 'it' ? geometryUseStatusIt.get(source.geometryLicense) : undefined
          role = `<span> · ${h(t.coordinateSource)} · ${h(useStatus ?? source.geometryLicense)}</span>`
        }
        if (locale === 'it') {
          if (coordinate === false) role = `<span> · ${h(words.it.corroboration)}</span>`
          if (typeof source.rightsIt === 'string' && source.rightsIt.trim()) rights = source.rightsIt
          else if (Object.hasOwn(tracingRightsIt, rights)) rights = tracingRightsIt[rights]
        }
        return `<li><a href="${h(source.url)}">${h(source.title)}</a>
          ${role}<br>${h(rights)}</li>`
      }).join('')}</ul>${appearance ? appearanceSection(appearance, locale) : ''}
      ${group ? `<details data-giudecca-1500-group-evidence>
        <summary>${locale === 'it' ? 'Il gruppo nella xilografia del 1500' : 'The group in the 1500 woodcut'}</summary>
        <p><strong>B · ${h(t.grades[1])}</strong> · ${h(group.depicted[locale])}</p>
        <p>${h(group.limits[locale])}</p>
        <p><a href="${h(releasePath('/prints/1500-v1/details/' + trace.id + '.png'))}">${locale === 'it' ? 'Apri il dettaglio della xilografia (Cleveland, CC0)' : 'Open the woodcut detail (Cleveland, CC0)'}</a></p>
      </details>` : ''}
      ${giudeccaRoofColourSection(eraId, trace.id, locale)}${historicalNote ? historicalNoteCard(historicalNote, locale) : ''}${industrialFrontage ? historicalNoteCard(industrialFrontage, locale) : ''}${sanZanDegola ? historicalNoteCard(sanZanDegolaWoodcut, locale) : ''}
      ${stuckyPhase ? historicalNoteCard(giudeccaStuckyPhase, locale) : ''}</div>`
}

function paradisoCard(locale) {
  const it = locale === 'it'
  const plan = it
    ? 'La particella 723 del foglio Castello II (serie catastale austriaca, 1838–1846) raffigura una sagoma sul rio, a nord-ovest del Ponte del Paradiso. La particella 2692 del 1808 e il civico 5744 aiutano a localizzarla.'
    : 'Lot 723 on sheet Castello II (Austrian cadastral series, 1838–1846) depicts a canal-side footprint northwest of Ponte del Paradiso. The 1808 parcel 2692 and civic address 5744 help locate it.'
  const form = it
    ? 'Nel taccuino del 1849–50 Ruskin annota tre aperture strette e una più larga, tutte del suo secondo ordine. Lo schizzo a fronte di p. 5 mostra la più larga a destra. A p. 65 è disegnata la porta d’acqua a sesto acuto.'
    : 'In his 1849–50 notebook Ruskin records three narrow openings and a wider one, all of his second order. The sketch facing p. 5 shows the wider one at right. On p. 65 he draws the pointed water door.'
  const inference = it
    ? 'Per il 1846 si ipotizza la continuità delle quattro aperture. La loro posizione è approssimativa sul muro dell’atlante, che accorpa più particelle. La porta d’acqua è documentata nella fonte.'
    : 'The model infers continuity of the four openings back to 1846. Their position is approximate on the atlas wall, which spans several parcels. The water door is documented in the source.'
  const limits = it
    ? 'Contrasto e tinte del modello sono indicativi. Restano da verificare le quote e le larghezze, le finiture, la copertura e gli altri prospetti.'
    : 'Model contrast and colours are illustrative. Opening elevations and widths, finishes, the roof and other elevations remain unverified.'
  return `<h3>${h(paradisoHouse.title[locale])}</h3>
    <p class="record-id">1846 / ${h(paradisoHouse.id)} / ${h(paradisoHouse.wallId)}</p>
    <p><b>B · ${h(words[locale].grades[1])}</b> · ${h(form)} ${h(plan)}</p>
    <p><b>C · ${h(words[locale].grades[2])}</b> · ${h(inference)}</p>
    <p><b>D · ${h(words[locale].grades[3])}</b> · ${h(limits)}</p>
    <p><a href="${h(paradisoLink(locale))}">${it ? 'Veduta 3D del fronte' : '3D view of the frontage'}</a></p>
    <details><summary>${h(words[locale].sources)}</summary><ul>${paradisoSources.map(source => sourceLink(source, locale)).join('')}</ul></details>`
}

function giudeccaAuditLink(locale) {
  return `<a href="${h(releasePath(giudecca1913Audit.record))}" download>${h(giudecca1913Audit.label[locale])}</a>`
}

const santaCroce1913DrawIds = new Set([
  'osm-20901570-41c26caf054b131b',
  'osm-20804300-5652869f1f7e461d',
  'osm-8176808360-747f362c1293cebd',
  'osm-18047380-410130edb3059d4f',
])

export function santaCroce1913SamplePath(eraId, id) {
  if (eraId === '1913' && santaCroce1913DrawIds.has(id))
    return releasePath('/reviews/district-audits/santa-croce-1913.json')
}

export function santaCroce1913SampleCard(audit, id, locale) {
  const index = audit.ordinary.findIndex(row => row.id === id)
  const row = audit.ordinary[index]
  if (!row?.title) return
  const t = words[locale]
  const drawLabel = locale === 'it' ? 'Estrazione n.' : 'Draw'
  const downloadLabel = locale === 'it' ? 'Scarica la verifica del campione' : 'Download the fixed-sample audit'
  return `<h3>${h(row.title[locale])}</h3>
    <p class="record-id">1913 / ${h(row.id)} / ${h(drawLabel)} ${index + 1}</p>
    <p>${h(row.note[locale])}</p>
    <dl class="attribute-grades">${evidenceAttributes.map((attribute, i) =>
      `<div><dt>${h(t.attrs[i])}</dt><dd>${h(row.grades[attribute])}</dd></div>`).join('')}</dl>
    <h3>${h(t.sources)}</h3><ul>${row.sourceIds.map(sourceId => {
      const source = audit.sources[sourceId]
      const credit = source.credit ? ' · ' + h(source.credit) : ''
      return `<li><a href="${h(source.url)}" target="_blank" rel="noopener">${h(source.title[locale])}</a>${credit}</li>`
    }).join('')}</ul>
    <p><a href="${h(santaCroce1913SamplePath('1913', row.id))}" download>${h(downloadLabel)}</a></p>`
}

export function featureCard(eraId, featureId, locale, properties = {}) {
  if (featureId === 'roof-fitting') return roofFittingCard(eraId, properties, locale)
  const marketId = properties.building_id
  const market = featureId === 'ordinary-building' && marketRoof1997(eraId, marketId)
  if (market) {
    const { grades, sources: sourceHeading } = words[locale]
    return `<h3>${h(market.label[locale])}</h3><p class="record-id">${h(eraId)} / ${h(marketId)}</p>
      <p><strong>C · ${h(grades[2])}</strong> · ${h(sanPoloMarket1997.position[locale])} ${h(market.form[locale])}</p>
      <p><strong>D · ${h(grades[3])}</strong> · ${h(sanPoloMarket1997.limits[locale])}</p>
      <h3>${h(sourceHeading)}</h3><ul>${[...sanPoloMarket1997.aerials, ...market.sources].map(source =>
        sourceLink(source, locale)).join('')}</ul>`
  }
  if (eraId === giustinianRecanatiGate.edition && featureId === giustinianRecanatiGate.id) {
    const { id, wallId, title, depicted, registration, limits, sources } = giustinianRecanatiGate
    const { grades, sources: sourceHeading } = words[locale]
    return `<h3>${h(title[locale])}</h3><p class="record-id">${h(eraId)} / ${h(id)} / ${h(wallId)}</p>
      <p><strong>B · ${h(grades[1])}</strong> · ${h(depicted[locale])}</p>
      <p><strong>C · ${h(grades[2])}</strong> · ${h(registration[locale])}</p>
      <p><strong>D · ${locale === 'it' ? 'Da verificare' : 'Unresolved'}</strong> · ${h(limits[locale])}</p>
      <h3>${h(sourceHeading)}</h3><ul>${sources.map(source => sourceLink(source, locale)).join('')}</ul>`
  }
  if (eraId === pieta1913Frontage.edition && featureId === pieta1913Frontage.id) {
    const { id, wallId, title, depicted, registration, limits, sources } = pieta1913Frontage
    const { grades, sources: sourceHeading } = words[locale]
    return `<h3>${h(title[locale])}</h3><p class="record-id">${h(eraId)} / ${h(id)} / ${h(wallId)}</p>
      <p><strong>B · ${h(grades[1])}</strong> · ${h(depicted[locale])}</p>
      <p><strong>C · ${h(grades[2])}</strong> · ${h(registration[locale])}</p>
      <p><strong>D · ${h(grades[3])}</strong> · ${h(limits[locale])}</p>
      <h3>${h(sourceHeading)}</h3><ul>${sources.map(source => sourceLink(source, locale)).join('')}</ul>`
  }
  if (eraId === sanLorenzo1500.edition && featureId === sanLorenzo1500.id) {
    const { id, title, findings, sources } = sanLorenzo1500
    return `<h3>${h(title[locale])}</h3><p class="record-id">${h(eraId)} / ${h(id)}</p>
      <dl class="attribute-grades">${findings.map(({ label, grade, note }) =>
        `<div><dt>${h(label[locale])}</dt><dd><strong>${h(grade)}</strong> · ${h(note[locale])}</dd></div>`).join('')}</dl>
      <h3>${h(words[locale].sources)}</h3><ul>${sources.map(source => sourceLink(source, locale)).join('')}</ul>`
  }
  const t = words[locale]
  const sampleId = properties.building_id ?? featureId
  const giudeccaSite = giudecca1913Disposition(eraId, sampleId)
  if (giudeccaSite) {
    return `<h3>${h(giudecca1913DispositionLabel(giudeccaSite, locale))}</h3>
      <p class="record-id">${h(eraId)} / ${h(sampleId)}</p>
      <p>${h(giudeccaSite.note[locale])}</p>
      <h3>${h(t.sources)}</h3>
      <ul>${giudeccaSite.sourceIds.map(id => {
        const source = giudecca1913Source(id)
        return `<li><a href="${h(source.url)}" target="_blank" rel="noopener">${h(source.title[locale])}</a></li>`
      }).join('')}</ul>
      <p>${giudeccaAuditLink(locale)}</p>`
  }
  const garden = grassiGardenDisposition(eraId, sampleId)
  if (garden) {
    const drawLabel = locale === 'it' ? 'Estrazione n.' : 'Draw'
    return `<h3>${h(garden.title[locale])}</h3>
      <p class="record-id">${h(eraId)} / ${h(sampleId)} / ${h(drawLabel)} ${garden.draw}</p>
      <p><strong>B</strong> · ${h(garden.chronology[locale])}</p>
      <p><strong>C</strong> · ${h(garden.disposition[locale])}</p>
      <p><strong>D</strong> · ${h(garden.holds[locale])}</p>
      <h3>${h(t.sources)}</h3>
      <ul>${sourceLink({ ...garden.history, url: garden.historyUrl[locale] }, locale)}${sourceLink(garden.photoplan, locale)}</ul>
      <p><a href="${h(releasePath('/reviews/building-draws.json'))}" download>${h(t.draws)}</a></p>`
  }
  if (eraId === sanPolo1913Audit.edition) {
    const index = sanPolo1913Audit.ordinary.findIndex(row => row.id === sampleId && row.title)
    if (index >= 0) {
      const { title, note, grades, sourceIds } = sanPolo1913Audit.ordinary[index]
      const drawLabel = locale === 'it' ? 'Estrazione n.' : 'Draw'
      const auditLink = releasePath('/reviews/district-audits/san-polo-1913.json')
      return `<h3>${h(title[locale])}</h3>
        <p class="record-id">${h(eraId)} / ${h(sampleId)} / ${h(drawLabel)} ${index + 1}</p>
        <p>${h(note[locale])}</p>
        <dl class="attribute-grades">${evidenceAttributes.map((attr, i) =>
          `<div><dt>${h(t.attrs[i])}</dt><dd>${h(grades[attr])} · ${h(t.grades[['A', 'B', 'C', 'D'].indexOf(grades[attr])])}</dd></div>`).join('')}</dl>
        <h3>${h(t.sources)}</h3><ul>${sourceIds.map(id => sourceLink(sanPolo1913Audit.sources[id], locale)).join('')}</ul>
        <p><a href="${h(auditLink)}" download>${locale === 'it' ? 'Scarica la verifica del campione' : 'Download the fixed-sample audit'}</a></p>`
    }
  }
  const disposition = dorsoduro1846Disposition(eraId, sampleId)
  if (disposition) {
    const { title, note, draw, sourceIds } = disposition
    const download = releasePath(ordinaryReviewDownload(eraId, 'dorsoduro'))
    const drawLabel = locale === 'it' ? 'Estrazione n.' : 'Draw'
    return `<h3>${h(title[locale])}</h3>
      <p class="record-id">${h(eraId)} / ${h(sampleId)} / ${h(drawLabel)} ${draw}</p>
      <p>${h(note[locale])}</p>
      <ul>${sourceLinks(sourceIds, locale, eraId, 'dorsoduro')}</ul>
      <p><a href="${h(download)}" download>${h(locale === 'it' ? 'Scarica i riscontri sugli edifici ordinari' : 'Download ordinary building evidence')}</a></p>`
  }
  if (eraId === castello5136Frontage.edition && featureId === 'ordinary-building' &&
      properties.tier === 'wall' && properties.building_id === castello5136Frontage.wallId &&
      properties.facade_id === castello5136Frontage.id) {
    const { id, wallId, title, inference, observation, limits, sources } = castello5136Frontage
    return `<h3>${h(title[locale])}</h3><p class="record-id">${h(eraId)} / ${h(wallId)} / ${h(id)}</p>
      <p><strong>C · ${h(t.grades[2])}</strong> · ${h(inference[locale])}</p>
      <p><strong>B · ${h(t.grades[1])}</strong> · ${h(observation[locale])}</p>
      <p><strong>D · ${h(t.grades[3])}</strong> · ${h(limits[locale])}</p>
      <h3>${h(t.sources)}</h3><ul>${sources.map(source => sourceLink(source, locale)).join('')}</ul>`
  }
  if (eraId === mendicantiFrontage.edition && featureId === 'ordinary-building' &&
      properties.tier === 'wall' && properties.building_id === mendicantiFrontage.wallId &&
      properties.facade_id === mendicantiFrontage.id) {
    const { id, wallId, title, findings, sources } = mendicantiFrontage
    const grades = { B: t.grades[1], C: t.grades[2], D: t.grades[3] }
    return `<h3>${h(title[locale])}</h3><p class="record-id">${h(eraId)} / ${h(wallId)} / ${h(id)}</p>
      <dl class="attribute-grades">${findings.map(({ label, grade, note }) =>
        `<div><dt>${h(label[locale])}</dt><dd><strong>${h(grade)} · ${h(grades[grade])}</strong> · ${h(note[locale])}</dd></div>`).join('')}</dl>
      <h3>${h(t.sources)}</h3><ul>${sources.map(source => sourceLink(source, locale)).join('')}</ul>`
  }
  const registeredFrontage = [pontePiccoloFrontage, grana1913Frontage, fraternaFrontage].find(frontage =>
    eraId === frontage.edition && properties.building_id === frontage.wallId && properties.facade_id === frontage.id)
  if (registeredFrontage && featureId === 'ordinary-building' && properties.tier === 'wall' &&
      (registeredFrontage !== fraternaFrontage || isFraternaWall(properties))) {
    const { id, wallId, title, depicted, registration, limits, sources } = registeredFrontage
    return `<h3>${h(title[locale])}</h3><p class="record-id">${h(eraId)} / ${h(wallId)} / ${h(id)}</p>
      <p><strong>B · ${h(t.grades[1])}</strong> · ${h(depicted[locale])}</p>
      <p><strong>C · ${h(t.grades[2])}</strong> · ${h(registration[locale])}</p>
      <p><strong>D · ${h(t.grades[3])}</strong> · ${h(limits[locale])}</p>
      <h3>${h(t.sources)}</h3><ul>${sources.map(source => sourceLink(source, locale)).join('')}</ul>`
  }
  if (eraId === paradisoHouse.edition && featureId === 'ordinary-building' &&
      properties.tier === 'wall' && properties.building_id === paradisoHouse.wallId) {
    return paradisoCard(locale)
  }
  if (eraId === '1913' && featureId === 'modern-water' && String(properties.id) === '138999284') {
    const slot = castello1913Inspector.records.find(record => record.modernWaterId === 138999284)
    return traceCard(eraId, slot, castello1913Inspector.sources, locale)
  }
  const dorsoduroTodayDraw = eraId === dorsoduroTodayAudit.edition && dorsoduroTodayDraws.get(sampleId)
  const botera = eraId === '1500' && featureId === 'ordinary-building' &&
    properties.tier === 'wall' && properties.building_id === botera1500Appearance.wallId &&
    properties.facade_id === botera1500Appearance.facadeId
    ? botera1500Appearance : undefined
  const f = featureEvidence(eraId, properties.building_id) || featureEvidence(eraId, featureId)
  const measured = Boolean(properties.height_source_id)
  const genericMeasured = measured && f?.id === 'ordinary-building'
  if (!f) return ''
  let appearance = ''
  const domestic = featureId === 'ordinary-building' && (f.id === 'ordinary-building' || f.ordinaryReview)
    ? domesticFacadeFor(eraId, properties) : undefined
  const giudeccaFacade = domestic?.variant === 'giudecca' ? giudeccaFacadeEvidence(eraId,
    properties.building_id === fregnanWallId ? properties.facade_id : properties.building_id) : undefined
  const inferredFacade = parcelFrontageRequiresHit(eraId, domestic?.parcelEdges) &&
    properties.facade_id !== properties.building_id ? undefined : domestic?.facade
  const auditedDorsoduro1846 = eraId === '1846' && f.area === 'dorsoduro' && f.ordinaryReview
  const exactWall = featureId === 'ordinary-building' && properties.tier === 'wall' && properties.building_id
    ? appearanceFieldsFor(eraId, properties.building_id) : []
  const sanSimeon = eraId === '1913' && featureId === 'ordinary-building' &&
    properties.tier === 'wall' && properties.base === 0 &&
    properties.first <= sanSimeonEdition && properties.last >= sanSimeonEdition
    ? sanSimeonWalls.get(properties.building_id) : undefined
  if (featureId === 'ordinary-building' && properties.facade_id === rialtoTodayFrontage.id && isRialtoTodayWall(eraId, properties)) {
    appearance = rialtoTodayFrontageSection(locale)
  } else if (featureId === 'ordinary-building' && properties.facade_id === ramoQuintoTodayFrontage.id && isRamoQuintoTodayWall(eraId, properties)) {
    appearance = ramoQuintoTodaySection(locale)
  } else if (sanSimeon) {
    const grades = { B: t.grades[1], C: t.grades[2], D: locale === 'it' ? 'Da verificare' : 'Unresolved' }
    appearance = `<details data-san-simeon-1913-evidence><summary>${locale === 'it' ? 'Autocromie dell’ottobre 1912' : 'October 1912 autochromes'}</summary>
      <dl class="attribute-grades">${sanSimeon.findings.map(({ label, grade, note }) =>
        `<div><dt>${h(label[locale])}</dt><dd><details>
          <summary>${h(grade)} · ${h(grades[grade])}</summary>
          <p>${h(note[locale])}</p></details></dd></div>`).join('')}</dl>
      <h3>${h(t.sources)}</h3><ul>${sanSimeonPlates.map(source => sourceLink(source, locale)).join('')}</ul></details>`
  } else if (eraId === bragora1913.edition && featureId === 'ordinary-building' && properties.tier === 'wall' && properties.base === 0 &&
      properties.first <= bragoraEdition && properties.last >= bragoraEdition &&
      properties.building_id === bragora1913.wallId) {
    appearance = bragoraFrontageSection(locale)
  } else if (featureId === 'ordinary-building' && properties.building_id === dieciSaviChimney.featureId &&
      (eraId === '1500' || eraId === 'c1729')) {
    const { roof } = appearanceFor(eraId, properties.building_id)
    appearance = appearanceSection({ roof: { ...roof, note: {
      en: 'The selected roof slopes use the clay tiles inferred for this edition. The historical covering at this footprint is unknown.',
      it: 'Le falde selezionate usano i coppi ipotizzati per questa edizione. Il manto storico in questo punto resta sconosciuto.',
    } } }, locale, ['roof'])
  } else if (exactWall.length) {
    appearance = appearanceSection(appearanceFor(eraId, properties.building_id, properties), locale, exactWall)
  } else if (domestic?.laneFrontage && properties.facade_id !== sanLucaFrontage.id) {
    appearance = appearanceSection(earlyDomesticFacade(eraId, sanLucaFrontage.wallId, false).appearance, locale)
  } else if (domestic?.appearance) {
    const selected = eraId === santaCroceFrontage.edition && properties.building_id === santaCroceFrontage.wallId &&
      properties.facade_id === santaCroceFrontage.id
    appearance = appearanceSection(selected && inferredFacade ? {
      ...domestic.appearance,
      facade: {
        ...inferredFacade,
        sourceIds: [...inferredFacade.sourceIds, santaCroceFrontage.source],
        note: santaCroceFrontage.note,
      },
    } : domestic.appearance, locale)
  } else if (domestic?.canalHouse) {
    appearance = appearanceSection(domestic.canalHouse.appearance, locale)
  } else if (giudeccaFacade) {
    appearance = appearanceSection(giudeccaFacade, locale)
  } else if (domestic?.variant === 'rialto') {
    appearance = appearanceSection(appearanceFor(eraId, properties.building_id, properties), locale)
  } else if (auditedDorsoduro1846) {
    const palette = dorsoduro1846Palette()
    appearance = appearanceSection(properties.tier === 'wall'
      ? { ...palette, facade: domestic?.parcelEdges ? inferredFacade : undefined }
      : { roof: palette.roof }, locale)
  } else if (inferredFacade) {
    const finish = appearanceFor(eraId, properties.building_id, properties)
    const facadeOnly = domestic.variant === 'block' || Boolean(domestic.parcelEdges)
    const late = eraId === '1997' || eraId === 'today'
    const note = {
      en: 'Illustrative finish for this housing type. The individual material and colour remain open.',
      it: 'Finitura indicativa per questo tipo di abitazione. Restano da verificare il materiale e il colore del singolo edificio.',
    }
    /** @type {import('./period-materials.js').Appearance['wall']} */
    const unknown = { value: 'unspecified', grade: 'D', sourceIds: inferredFacade.sourceIds, note: {
      en: 'The material and colour of this building remain unknown.',
      it: 'Il materiale e il colore di questo edificio restano da accertare.',
    } }
    const roof = { ...unknown, note: {
      en: 'The displayed covering is illustrative. The material, tint and individual roof details remain open.',
      it: 'Il manto rappresentato è indicativo. Restano da verificare il materiale, la tinta e i dettagli della singola copertura.',
    } }
    appearance = appearanceSection(facadeOnly
      ? { facade: inferredFacade, ...(late && { wall: unknown, trim: unknown, roof }) }
      : { facade: inferredFacade, ...(late && { wall: { ...finish.wall, note }, roof }),
        trim: late ? { ...finish.trim, note } : finish.trim }, locale)
  } else if (featureId === 'ordinary-building' && f.id === 'ordinary-building' &&
      properties.tier === 'wall' && properties.base === 0 && properties.height > 0 &&
      !isRialtoNonHouse(properties.building_id) &&
      ['atlas-modern-massing', 'arpav-ctrn-edifici'].includes(properties.height_source)) {
    const { wall, roof, colour } = appearanceFor(eraId, properties.building_id, properties)
    appearance = appearanceSection({
      wall: { ...wall, note: {
        en: 'Illustrative edition palette. The materials and colour of this building remain unverified.',
        it: 'Tavolozza indicativa dell’edizione. Restano da verificare i materiali e il colore di questo edificio.',
      } },
      roof,
      colour: { ...colour, value: wallTone(colour.value, properties.building_id) },
    }, locale)
  } else if (properties.id === f.id && Object.hasOwn(sites, f.id) && ['present', 'inferred'].includes(f.state)) {
    const fields = appearanceFieldsFor(eraId, f.id)
    if (fields.length) appearance = appearanceSection(appearanceFor(eraId, f.id), locale, fields, f.id === 'ponte-dell-accademia')
  }
  if (featureId === 'ordinary-building' && ['roof', 'ridge'].includes(properties.tier) && properties.building_id === sanLucaFrontage.wallId) {
    const roof = earlyDomesticFacade(eraId, sanLucaFrontage.wallId)?.appearance.roof
    if (roof) appearance = appearanceSection({ roof }, locale)
  }
  if (featureId === 'ordinary-building' && ['roof', 'ridge'].includes(properties.tier) &&
      ((eraId === '1846' && !auditedDorsoduro1846) ||
       (eraId === 'c1863' && (properties.building_id === calleOrbiWallId || properties.schematicRoof)))) {
    const roof = appearanceFor(eraId).roof
    appearance = appearanceSection({ roof: { ...roof, note: {
      en: 'The covering illustrates the period roof type. The slope, ridge and covering of this individual roof remain unverified.',
      it: 'Il manto illustra la tipologia di copertura del periodo. Restano da verificare la pendenza, il colmo e il manto di questo singolo tetto.',
    } } }, locale)
  }
  const giudeccaFrontage = properties.id === f.id && giudeccaEarlyFrontage(eraId, f.id)
  if (giudeccaFrontage) {
    appearance = appearanceSection(giudeccaFrontage.appearance, locale)
    if (f.id === 'il-redentore') appearance = `<p>${h(giudeccaFrontage.scope[locale])}</p>${appearance}`
  }
  if (f.id === balbiId) {
    const heading = locale === 'it' ? 'Fronte sul Canal Grande e tetto' : 'Grand Canal façade and roof'
    appearance = `<details data-appearance-evidence><summary>${h(heading)}</summary>
      <dl class="attribute-grades">${balbiSurfaces.map(({ label, grade, note, sourceIds }) =>
        `<div><dt>${h(label[locale])}</dt><dd><details><summary>${h(grade)} · ${h(t.grades[['A', 'B', 'C', 'D'].indexOf(grade)])}</summary>
          <p>${h(note[locale])}</p><ul>${sourceLinks(sourceIds, locale)}</ul></details></dd></div>`).join('')}</dl></details>`
  }
  if (hasGrandCanalMouthView(eraId, f.id)) {
    const { title, notes } = grandCanalMouthAppearance
    appearance += `<details data-appearance-evidence><summary>${h(title[locale])}</summary>
      <p>${h(notes[locale])}</p><ul>${sourceLinks([grandCanalMouthSource.id], locale)}</ul></details>`
  }
  if (eraId === '1500' && featureId === 'ordinary-building' && properties.tier === 'wall' &&
      properties.base === 0 && properties.first === 0 && properties.last >= 0 &&
      Object.hasOwn(santaSofiaFrontageHolds, properties.building_id)) {
    const { area, building, court, note, sources } = santaSofiaFrontageHolds[properties.building_id]
    const metres = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    const title = locale === 'it' ? 'Fronte di Santa Sofia · aspetto da verificare' : 'Santa Sofia waterfront · appearance on hold'
    const group = locale === 'it'
      ? 'B · La xilografia del 1500 raffigura una schiera lungo il Canal Grande. C · La pianta di Ughi colloca il tratto tra Campo Santa Sofia e il rio dei Santi Apostoli.'
      : 'B · The 1500 woodcut depicts a row along the Grand Canal. C · Ughi’s plan locates the reach between Campo Santa Sofia and the Rio dei Santi Apostoli.'
    const measured = locale === 'it'
      ? `Dei ${metres.format(area)} m² della sagoma moderna, ${metres.format(building)} m² ricadono nelle particelle edificate del fronte e ${metres.format(court)} m² nelle corti del catasto del 1808.`
      : `Of the ${metres.format(area)} m² modern footprint, ${metres.format(building)} m² overlaps the frontage’s built parcels and ${metres.format(court)} m² overlaps courts in the 1808 cadastre.`
    const status = locale === 'it'
      ? 'D · Prospetto, altezze, aperture, copertura e finiture del singolo edificio nel 1500 restano da verificare.'
      : 'D · The individual 1500 elevation, heights, openings, roof and finishes remain unresolved.'
    appearance += `<details data-santa-sofia-hold><summary>${h(title)}</summary>
      <p>${h(group)}</p><p>${h(measured)}</p><p>${h(note[locale])}</p><p>${h(status)}</p>
      <ul>${sourceLinks(['1500', 'c1729', 'cadastre-1808', 'today'], locale)}${sources.map(source => sourceLink(source, locale)).join('')}</ul></details>`
  }
  if (eraId === 'c1729' && featureId === 'ordinary-building' && properties.tier === 'wall' &&
      properties.base === 0 && properties.first <= ponteCroceEdition && properties.last >= ponteCroceEdition &&
      properties.building_id === 'osm-20804300-2f35176fd10fb478') {
    appearance += ponteCroceChimneySection(locale)
  }
  if (eraId === 'c1886' && featureId === 'ordinary-building' && properties.building_id === papadopoliWallId &&
      properties.tier === 'wall' && properties.base === 0 && properties.first <= 4 && properties.last >= 4) {
    appearance += historicalNoteCard(papadopoliSourceNote, locale)
  }
  if (eraId === bovolo.edition && featureId === 'ordinary-building' && properties.building_id === bovolo.wallId) {
    appearance += bovoloCard(locale)
  }
  if (eraId === barbarigoFrontage.edition && featureId === 'ordinary-building' && properties.building_id === barbarigoFrontage.wallId &&
      properties.tier === 'wall' && properties.base === 0 &&
      properties.first <= barbarigoEdition && properties.last >= barbarigoEdition) appearance += barbarigoFrontageSection(locale)
  if (eraId === '1846' && featureId === 'ordinary-building' && properties.tier === 'wall' &&
      properties.base === 0 && properties.building_id === castello6218WallId &&
      properties.first <= castello6218Edition && properties.last >= castello6218Edition) {
    appearance += castello6218Section(locale)
  }
  if (eraId === '1846' && featureId === 'ordinary-building' && properties.tier === 'wall' && properties.base === 0 &&
      properties.building_id === 'osm-20223010-e6d950de06605680' &&
      properties.first <= casaZane1846Edition && properties.last >= casaZane1846Edition) {
    appearance += casaZane1846Section(locale)
  }
  if (eraId === '1997' && featureId === 'ordinary-building' && properties.tier === 'wall' &&
      properties.base === 0 && properties.building_id === 'osm-20804300-53dc9ee65759e2ef') {
    appearance += ramoQuintoFrontageSection(locale)
  }
  if (eraId === '1997' && featureId === 'ordinary-building' && properties.tier === 'wall' &&
      properties.base === 0 && properties.building_id === formentiSouthWallId &&
      properties.first === formentiSouthEdition && properties.last === formentiSouthEdition) {
    appearance += formentiSouthFrontageSection(locale)
  }
  if (eraId === 'today' && featureId === 'ordinary-building' && properties.tier === 'wall' &&
      properties.base === 0 && properties.building_id === formentiSouthWallId &&
      properties.first === formentiSouthTodayEdition && properties.last === formentiSouthTodayEdition) {
    appearance += formentiSouthTodaySection(locale)
  }
  if (eraId === '1997' && featureId === 'ordinary-building' && properties.tier === 'wall' &&
      properties.base === 0 && properties.first === formentiSouthEdition && properties.last === formentiSouthEdition &&
      caseNuovePhotoWalls.has(properties.building_id)) {
    const photo = dorsoduroLaterPhoto(properties.building_id)
    if (photo) appearance += caseNuoveFrontageSection(photo, locale)
  }
  const laterFrontage = eraId === '1997' && featureId === 'ordinary-building' && properties.tier === 'wall' &&
    properties.building_id === 'osm-18047380-aa91d5a16d30a405' ? chiovereteFrontageSection(locale) : ''
  const rightBankFrontage = featureId === 'ordinary-building' ? rightBankFrontageFor(eraId, properties) : undefined
  if (rightBankFrontage) appearance += rightBankFrontageSection(rightBankFrontage, locale)
  if (eraId === '1997' && featureId === 'ordinary-building' && properties.tier === 'wall' &&
      properties.base === 0 && properties.first <= santaCroceEdition && properties.last >= santaCroceEdition) {
    const frontage = santaCroceFrontages.get(properties.building_id)
    if (frontage) appearance += santaCroceFrontageSection(frontage, locale)
    if (properties.building_id === gradenigo1997.wallId && properties.gradenigoFrontage) {
      appearance += gradenigoFrontageSection(locale)
    }
    if (properties.building_id === condulmer1997.buildingId &&
        properties.first === santaCroceEdition && properties.last === santaCroceEdition &&
        properties.facade_id === condulmer1997.laterPhoto.edge.id) appearance += condulmerFrontageSection(locale)
  }
  if (eraId === '1913' && featureId === 'ordinary-building' &&
      properties.building_id === 'osm-19269730-e441812e00ec301d' && properties.tier === 'wall' && properties.base === 0 &&
      properties.first <= queriniEdition && properties.last >= queriniEdition) appearance += queriniFrontageSection(locale)
  if (eraId === 'c1863' && featureId === 'ordinary-building' &&
      properties.building_id === calleOrbiWallId && domestic?.parcelEdges) {
    appearance += calleOrbiFrontageSection(locale)
  }
  if (eraId === campo1501Frontage.edition && featureId === 'ordinary-building' && properties.tier === 'wall' &&
      properties.facade_id === campo1501Frontage.id && properties.building_id === campo1501Frontage.wallId) {
    const { title, observation, placement, limits, sources } = campo1501Frontage
    const { grades } = words[locale]
    const unresolved = locale === 'it' ? 'Da verificare' : 'Unresolved'
    appearance += `<details data-santa-croce-campo-1501 open><summary>${h(title[locale])}</summary>
      <p><strong>B · ${h(grades[1])}</strong> · ${h(observation[locale])}</p>
      <p><strong>C · ${h(grades[2])}</strong> · ${h(placement[locale])}</p>
      <p><strong>D · ${h(unresolved)}</strong> · ${h(limits[locale])}</p>
      <ul>${sources.map(source => sourceLink(source, locale)).join('')}</ul></details>`
  }
  if (eraId === santaGiustina.edition && featureId === 'ordinary-building' && properties.tier === 'wall' &&
      properties.building_id === santaGiustina.wallId) {
    const { title, documented, inferred, unresolved, sources } = santaGiustina
    appearance += `<details data-santa-giustina-evidence open><summary>${h(title[locale])}</summary>
      <p><strong>B</strong> · ${h(documented[locale])}</p>
      <p><strong>C</strong> · ${h(inferred[locale])}</p>
      <p><strong>D</strong> · ${h(unresolved[locale])}</p>
      <ul>${sources.map(source => sourceLink(source, locale)).join('')}</ul></details>`
  }
  if (eraId === santElenaFrontage.edition && featureId === 'ordinary-building' && properties.tier === 'wall' &&
      properties.facade_id === santElenaFrontage.id && properties.building_id === santElenaFrontage.wallId) {
    const { title, observation, placement, limits, sources } = santElenaFrontage
    appearance += `<details data-sant-elena-frontage open><summary>${h(title[locale])}</summary>
      <p><strong>B</strong> · ${h(observation[locale])}</p>
      <p><strong>C</strong> · ${h(placement[locale])}</p>
      <p><strong>D</strong> · ${h(limits[locale])}</p>
      <ul>${sources.map(source => sourceLink(source, locale)).join('')}</ul></details>`
  }
  if (['today', '1997'].includes(eraId) && featureId === 'ordinary-building' && properties.tier === 'wall' &&
      properties.building_id === ghettoNuovoFrontage.wallId && properties.facade_id === ghettoNuovoFrontage.id) {
    appearance += ghettoNuovoFrontageSection(eraId, locale)
  }
  if (f.arsenaleDial) {
    const { title, grade, note, sourceIds } = f.arsenaleDial
    appearance += `<details data-arsenale-dial-evidence open><summary>${h(title[locale])}</summary>
      <p><strong>${h(grade)} · ${h(t.grades[1])}</strong> · ${h(note[locale])}</p>
      <ul>${sourceLinks(sourceIds, locale)}</ul></details>`
  }
  if (eraId === 'c1863' && featureId === 'ordinary-building' &&
      properties.building_id === 'osm-20901570-76246bef9cc7a54f' && properties.tier === 'wall' &&
      properties.base === 0 && properties.first <= 3 && properties.last >= 3) {
    const it = locale === 'it'
    const note = it
      ? 'Il catasto austriaco mostra un edificio affacciato sul rio nella particella 941, subito a nord del ponte Renier. La corrispondenza con questo fronte intorno al 1863 è dedotta. Restano incerti l’allineamento esatto del muro, l’altezza e l’aspetto a quella data. Le fotografie del 2008 e del 2015 documentano la facciata a quelle date.'
      : 'The Austrian cadastre shows a building fronting the canal on lot 941, just north of Ponte Renier. Its correspondence with this frontage around 1863 is inferred. The exact wall line, height and appearance at that date remain uncertain. The 2008 and 2015 photographs show the façade on those dates.'
    appearance += `<details data-ponte-renier-frontage><summary>${it ? 'Fronte a nord del ponte Renier' : 'Frontage north of Ponte Renier'}</summary>
      <p>${h(note)}</p>
      <p>${it ? 'C · Corrispondenza dedotta del fronte. D · Allineamento esatto e aspetto irrisolti.' : 'C · Inferred frontage correspondence. D · Exact wall placement and appearance unresolved.'}</p>
      <ul><li><a href="https://asve.arianna4.cloud/patrimonio/06f972de-bfb7-47d7-ac91-a7b391bbd35f" target="_blank" rel="noopener noreferrer">${it ? 'Catasto austriaco · foglio V' : 'Austrian cadastre · sheet V'}</a></li>
      <li><a href="https://commons.wikimedia.org/wiki/File:Venezia_Rio_Santa_Margherita_Ponte_Renier_20080212.jpg" target="_blank" rel="noopener noreferrer">2008</a></li>
      <li><a href="https://commons.wikimedia.org/wiki/File:Rio_di_Santa_Margherita_(Venise).jpg" target="_blank" rel="noopener noreferrer">2015</a></li></ul></details>`
  }
  const fitting = f.roofFitting
  const ordinaryDownload = f.ordinaryReview && ordinaryReviewDownload(eraId, f.area)
  const ordinaryEra = ordinaryDownload ? eraId : ''
  const ordinaryArea = ordinaryDownload ? f.area : undefined
  const towerNote = eraId === '1997' && properties.height_source === 'san-giorgio-1970-local-model'
    ? sanGiorgioTowerNote[locale] : undefined
  const tower1913 = eraId === '1913' && sanGiorgio1913TowerIds.has(sampleId)
  const modelHeight = properties.wall_height
  const giudeccaTarget = giudecca1913Target(eraId, sampleId)
  const downloadLabel = locale === 'it' ? 'Scarica i riscontri sugli edifici ordinari' : 'Download ordinary building evidence'
  const modelLabel = locale === 'it' ? 'Altezza schematica del muro' : 'Schematic wall height'
  return `<h3>${h(sanSimeon?.title[locale] ?? f.form[locale])}</h3>
    <p>${h(towerNote ?? (genericMeasured ? t.measured : f.note[locale]))}</p>
    <p class="record-id">${h(eraId)} / ${h(properties.building_id || properties.id || f.id)}</p>
    ${tower1913 ? historicalNoteCard(sanGiorgio1913TowerNote, locale) : ''}
    ${giudeccaTarget ? `<p>${h(giudeccaTarget.note[locale])} ${giudeccaAuditLink(locale)}</p>` : ''}
    ${dorsoduroTodayDraw ? dorsoduroTodayRoofCard(dorsoduroTodayDraw, locale) : ''}
    ${towerNote ? `<ul>${sourceLink(sanGiorgioTowerPhoto, locale)}</ul>` : ''}
    ${ordinaryDownload ? `<p>${Number.isFinite(modelHeight) ? h(modelLabel) + ' · ' + h(new Intl.NumberFormat(locale).format(modelHeight)) + ' m · ' : ''}<a href="${h(releasePath(ordinaryDownload))}" download>${h(downloadLabel)}</a></p>` : ''}
    ${properties.height_source_id ? `<p>${h(t.survey)} · ${h([properties.survey_foot_m, properties.survey_eaves_m, properties.survey_height_m].join(' / '))}<br>ARPAV · ${h(properties.height_source_id)}</p>` : ''}
    <dl class="attribute-grades">${evidenceAttributes.map((attr, index) => {
      const inferred = attr === 'appearance' && !botera && !f.ordinaryReview && !domestic?.parcelEdges
        ? (domestic?.canalHouse?.appearance.facade ?? inferredFacade) : undefined
      const observedGrade = attr === 'height' && f.id !== balbiId && !auditedDorsoduro1846 ? properties.height_grade :
        attr === 'roof' && towerNote ? properties.roof_grade : undefined
      const attribute = attr === 'appearance' && botera ? botera : f.attributes[attr]
      const grade = inferred?.grade ?? observedGrade ?? attribute.grade
      const gradeLabel = grade === 'N' ? t.notApplicable : t.grades[['A', 'B', 'C', 'D'].indexOf(grade)]
      const regional = genericMeasured && ['height','position','footprint'].includes(attr)
      const attrSources = regional ? [properties.height_source, 'today'] : attribute.sourceIds
      return `<div><dt>${h(t.attrs[index])}</dt><dd><details><summary>${h(grade)} · ${h(gradeLabel)}</summary><p>${h(inferred ? inferred.note[locale] : regional ? t.measured : attribute.note[locale])}</p>${inferred ? '' : `<ul>${sourceLinks(attrSources, locale, ordinaryEra, ordinaryArea)}</ul>`}</details></dd></div>`
    }).join('')}</dl>
    ${appearance}${laterFrontage}
    ${giudeccaRoofColourSection(eraId, properties.building_id || f.id, locale)}
    ${fitting ? `<details data-roof-fitting-evidence><summary>${h(fitting.title[locale])}</summary>
      <dl class="attribute-grades">${fitting.attributes.map(({ label, grade, note, sourceIds }) =>
        `<div><dt>${h(label[locale])}</dt><dd><details><summary>${h(grade)} · ${h(t.grades[['A','B','C','D'].indexOf(grade)])}</summary>
        <p>${h(note[locale])}</p>${sourceIds.length ? `<ul>${sourceLinks(sourceIds, locale)}</ul>` : ''}</details></dd></div>`
      ).join('')}</dl></details>` : ''}
    ${f.events.length ? `<details><summary>${h(t.change)}</summary><ul>${f.events.map(e =>
      `<li><b>${h(e.earliest)}${e.earliest === e.latest ? '' : '–' + h(e.latest)}</b> · ${h(e.title[locale])}<p>${h(e.note[locale])}</p><small>${h(e.status === 'period-depiction' ? t.depiction : e.status === 'contemporary-record' ? t.contemporary : t.lead)}</small><ul>${sourceLinks(e.sourceIds, locale)}</ul></li>`).join('')}</ul></details>` : ''}
    <details><summary>${h(t.sources)}</summary><ul>${sourceLinks([...new Set([...f.sourceIds, ...(measured ? [properties.height_source] : [])])], locale, ordinaryEra, ordinaryArea)}</ul></details>`
}

export function areaReviewNotes(review, locale, { showNotes = true } = {}) {
  const it = locale === 'it'
  const labels = {
    research: it ? 'Ricerca' : 'Research',
    artist: it ? 'Verifica del modello' : 'Model review',
    editor: it ? 'Verifica del campione' : 'Sample audit',
    independent: words[locale].approvals,
    archaeology: it ? 'Revisione archeologica (facoltativa)' : 'Archaeology review (optional)',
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
  }).join('')
}

function balbiCoverageLinks(locale) {
  const path = releasePath(locale === 'it' ? '/it/' : '/')
  const params = new URLSearchParams({ era: 'c1729', view: '3d', cam: '12.32712,45.43494,18.00,60.0,349.0' })
  const view = path + '?' + params
  params.set('inspect', 'appearance')
  params.set('building', balbiWallId)
  const evidence = path + '?' + params
  return `<p><a href="${h(view)}">${h(featureEvidence('c1729', balbiId).form[locale])}</a>
    · <a href="${h(evidence)}">${h(words[locale].record)}</a></p>`
}

const sanMarco1500FootprintNote = {
  en: 'Written sources locate Palazzo Pesaro degli Orfei and the sites of Ca’ Farsetti and Ca’ Loredan. The 1500 view shows the built frontage and canal opening near San Beneto. The 1808 cadastre records later building outlines. In the 1500 model, modern outlines give an approximate block pattern at these sites. The building boundaries around 1500 remain uncertain.',
  it: 'Le fonti scritte permettono di localizzare Palazzo Pesaro degli Orfei e le sedi di Ca’ Farsetti e Ca’ Loredan. La veduta del 1500 mostra il fronte edificato e lo sbocco del rio nei pressi di San Beneto. Il catasto del 1808 documenta sagome edilizie di epoca successiva. Nel modello del 1500, le sagome moderne indicano in modo approssimativo la disposizione degli isolati in queste zone. I perimetri degli edifici intorno al 1500 restano incerti.',
}

export function reviewPanel(era, place, places, inspection, locale) {
  const t = words[locale]
  const castelloInspector = era.id === '1500' ? castello1500Inspector : era.id === '1913' ? castello1913Inspector : null
  const ordinaryDownloadLabel = locale === 'it' ? 'Scarica i riscontri sugli edifici ordinari' : 'Download ordinary building evidence'
  const choice = (value, label) => `<option value="${h(value)}"${inspection === value ? ' selected' : ''}>${h(label)}</option>`
  const rows = coverageRows.filter(row => row.eraId === era.id)
  const fixedPacketLabel = locale === 'it' ? 'Scarica la verifica del campione' : 'Download the fixed-sample audit'
  const sampleAudit = rows.find(row => row.fixedPacketAudit &&
    ((row.areaId === 'san-marco' && era.id === '1913') || (row.areaId === 'san-polo' && era.id === '1997')))
  const sampleAuditDownload = sampleAudit
    ? ` · <a href="${h(releasePath(sampleAudit.fixedPacketAudit.record))}" download>${h(fixedPacketLabel + ' · ' + sampleAudit.area)}</a>`
    : ''
  const alaId = era.id === 'c1886' ? alaNapoleonica1886Id : era.id === '1913' ? alaNapoleonicaId : undefined
  const ordinaryDownloads = ordinaryReviewAreas(era.id).map(area => {
    const name = rows.find(row => row.areaId === area)?.area ?? area
    return ` · <a href="${h(releasePath(ordinaryReviewDownload(era.id, area)))}" download>${h(ordinaryDownloadLabel + ' · ' + name)}</a>`
  }).join('')
  return `<div class="review-panel"><h2>${h(t.title)}</h2><p>${h(era.label)} · ${h(place.name)}</p>
    <form id="inspection-form"><label>${h(t.style)} <select name="inspection">
      ${choice('', t.materials)}${evidenceAttributes.map((attribute, index) => choice(attribute, t.attrs[index])).join('')}${choice('cadastre', t.cadastre)}${choice('tracings', t.tracings)}</select></label>
      <button class="notes">${h(t.apply)}</button></form>
    <details><summary>${h(t.legend)}</summary><p class="grade-legend">${gradeLegend(locale)}</p><p>${h(t.gradingNote)}</p></details>
    <details id="trace-chooser"><summary>${h(t.traceGo)}</summary><div></div></details>
    ${featureCard(era.id, place.id, locale, { id: place.id })}
    ${era.id === carminiEdition && place.id === carminiPlaceId ? `<details>
      <summary>${h(featureEvidence(era.id, carminiTowerId).form[locale])}</summary>
      ${featureCard(era.id, carminiTowerId, locale)}</details>` : ''}
    ${alaId && place.id === 'piazza-san-marco' ? `<details>
      <summary>${h(featureEvidence(era.id, alaId).form[locale])}</summary>
      ${featureCard(era.id, alaId, locale)}</details>` : ''}
    <details id="district-coverage"><summary>${h(t.coverage)} · ${h(era.label)}</summary><p><a href="${releasePath('/reviews/coverage.json')}" download>${h(t.inventory)}</a> · <a href="${releasePath('/reviews/traced-extents.json')}" download>${h(t.extentReport)}</a></p>${rows.map(row => {
      const sanMarco1500 = row.areaId === 'san-marco' && era.id === '1500'
      const sourceIds = sanMarco1500
        ? [...new Set([...row.sourceIds, '1500', 'cadastre-1808', 'san-marco-dorigo-arcade'])]
        : row.sourceIds
      return `<section><h4>${h(row.area)}</h4><p data-area-extent="${h(row.areaId)}" hidden></p><p>${h(row.extent[locale])} ${h(row.geometry[locale])}</p>
        ${row.featureIds.includes(balbiId) ? balbiCoverageLinks(locale) : ''}
        ${row.areaId === paradisoHouse.area && era.id === paradisoHouse.edition
          ? `<p><a href="${h(paradisoLink(locale, true))}">${h(paradisoHouse.title[locale])}</a></p>` : ''}
        ${row.areaId === bovolo.district && era.id === bovolo.edition
          ? `<button class="notes" data-bovolo-entry>${h(bovolo.entry[locale])}</button>` : ''}
        ${row.gaps.filter(gap => gap[locale] !== row.geometry[locale]).map(gap => `<p>${h(gap[locale])}</p>`).join('')}
        ${sanMarco1500 ? `<p>${h(sanMarco1500FootprintNote[locale])}</p>` : ''}
        ${row.historicalNote ? historicalNoteCard(row.historicalNote, locale) : ''}
        ${row.additionalHistoricalNotes?.map(note => historicalNoteCard(note, locale)).join('') ?? ''}
        <div class="model-actions"><button class="notes" data-district="${h(row.areaId)}" data-approach="overview">${h(t.overview)}</button>
          <button class="notes" data-district="${h(row.areaId)}" data-approach="boundary">${h(t.boundaryView)}</button></div>
        ${row.fixedPacketAudit ? `<p>${h(row.fixedPacketAudit.note[locale])}</p>
          <p><a href="${h(releasePath(row.fixedPacketAudit.record))}" download>${h(fixedPacketLabel)}</a></p>` : ''}
        ${row.areaId === dorsoduroTodayAudit.area && era.id === dorsoduroTodayAudit.edition
          ? `<p>${dorsoduroTodayDownload(locale)}</p>` : ''}
        ${areaReviewNotes(row.review, locale)}
        ${row.fixedAudit ? `<p><a href="${h(releasePath(row.fixedAudit.record))}" download>${h(t.fixedAudit)}</a></p>` : ''}
        ${row.areaId === 'castello' && castelloInspector ? `<p>${h(castelloInspector.note[locale])}</p>
          <details><summary>${locale === 'it' ? 'Confronti e questioni aperte' : 'Comparisons and open questions'}</summary>
          ${castelloInspector.records.map(record => traceCard(era.id, record, castelloInspector.sources, locale)).join('')}</details>` : ''}
        <details><summary>${h(t.sources)}</summary><ul>${sourceLinks(sourceIds, locale)}
          ${sanMarco1500 ? `<li><a href="https://fortuny.visitmuve.it/en/building-and-history/" target="_blank" rel="noopener">Museo Fortuny · ${locale === 'it' ? 'Il palazzo e la storia' : 'Building and history'}</a></li>
          <li><a href="https://archive.org/details/gri_venetiacitta00sans/page/n281/mode/1up" target="_blank" rel="noopener">Francesco Sansovino · Venetia città nobilissima et singolare (1581), IX, f. 143v</a></li>` : ''}</ul></details>
        ${row.candidateSourceIds.length ? `<details><summary>${h(t.candidate)}</summary><ul>${sourceLinks(row.candidateSourceIds, locale)}</ul></details>` : ''}</section>`
    }).join('')}</details>
    <details id="sample-chooser"><summary>${h(t.sample)} · ${h(era.label)}</summary><p>${era.id === '1846' ? h(t.candidateAudit) + ' ' : ''}<a href="${releasePath('/reviews/building-draws.json')}" download>${h(t.draws)}</a>${ordinaryDownloads}${sampleAuditDownload}${era.id === '1913' ? ' · ' + giudeccaAuditLink(locale) : ''}</p><div></div></details>
    <h3>${h(t.approach)}</h3><div class="model-actions">${['first','second','third'].map((approach,i) =>
      `<button class="notes" data-approach="${approach}" aria-label="${h(t.approach)} ${i + 1}">${i + 1}</button>`).join('')}</div>
    <form id="route-form"><label>${h(t.route)} <select name="stop">${reviewRoute.map(([id]) => {
      const stop = places.find(p => p.id === id)
      return `<option value="${h(id)}"${id === place.id ? ' selected' : ''}>${h(stop.name)}</option>`
    }).join('')}</select></label><button class="notes">${h(t.go)}</button></form>
    <details><summary>${h(t.benchmarks)}</summary><div class="model-actions"><button class="notes" data-orbit="dense">${h(t.dense)}</button>
      <button class="notes" data-orbit="boundary">${h(t.boundary)}</button></div></details></div>`
}
