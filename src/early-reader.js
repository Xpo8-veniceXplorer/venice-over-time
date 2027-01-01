import { palmieriHouse } from './early-palmieri-evidence.js'
import { appearanceSection } from './appearance-reader.js'
import { evidenceAttributes } from './evidence-editions.js'
import { places } from './catalog.js'
import { copy } from './copy.js'
import { reliefEditions, reliefExaggeration } from './early-editions.js'
import { earlyReviewRows } from './early-review.js'
import { earlyWorkView } from './early-work-views.js'
import { personCard, personEvidence, personPlacement } from './people-evidence.js'
import { unpackPeople } from './people-packing.js'
import { earlyLandmarksForEra } from './early-landmark-history.js'
import { earlyLandscape, earlyLandscapeSources, earlySeaLevels, isRivoalto421Terrain, isRivoalto540Terrain, rivoalto540Limit } from './early-landscape.js'
import { earlyPiazzaFindings, earlyPiazzaId } from './early-piazza.js'
import { earlyBlocksFor } from './early-block-groups.js'
import { absorbedBlock } from './early-block-ids.js'
import { earlySiteFeatures, earlySiteRecord, torcelloHouses, torcelloWarehouse } from './early-sites.js'
import { appearanceFieldsFor, appearanceFor } from './period-materials.js'
import { arcadeReading, arcadeRecord, arcadeView, farsetti, loredan, timberHouse } from './grand-canal-arcades.js'
import { donatoBlocksId, donatoEras, donatoId, donatoPavement } from './murano-donato.js'
import { alternativeReading, boatBridgeReading, c1050Readings, c1120Readings, c1160Readings, churchReadings, harbourReading, harbourReadings, inscriptionReading, settlementEditions, torcelloHouseReading, torcelloInscription as torcello } from './state.js'
import ducal from '../research/data/early-ducal.json' with { type: 'json' }
import north from '../research/data/early-north.json' with { type: 'json' }
import pact from '../research/data/early-pact.json' with { type: 'json' }
import { areaReviewNotes, attributeName, gradeLegend, layerChips, reviewWords } from './review-common.js'
import { escape as h, icon } from './markup.js'
import { releasePath } from './release-path.js'
import { roofTerraceNotes } from './roof-terrace-notes.js'
import { researchLink } from './research-links.js'

const campoRialto421 = {
  en: 'Excavated sections beneath the Roman quarter at Campo Rialto record at least 70 cm of levelling fill, provisionally dated to the early Imperial period. The raising predates 421. The extent of the fill and the elevation of the ground surface in 421 remain uncertain.',
  it: 'Nelle sezioni di scavo sotto il quartiere romano di Campo Rialto sono documentati almeno 70 cm di riporti di livellamento, datati in via preliminare alla prima età imperiale. Il rialzamento precede il 421. L’estensione dei riporti e la quota del piano di calpestio nel 421 restano incerte.',
}
const campoRialtoRoad421 = {
  en: 'At Campo Rialto, east of the monumental quarter, a 20 × 14.5 m apsed building probably still stood in 421. Excavators found a few paving blocks from a Roman road resurfacing and compact clay at both edges of the road. The clay may have been a walking surface or bedding for paving. The excavators place the final stripping of the road and the quarter’s apsed building in a phase provisionally dated from the second half of the fifth century into the sixth. The road surface and its margins around 421 remain uncertain.',
  it: 'A Campo Rialto, a est del quartiere monumentale, un edificio absidato di 20 × 14,5 m era probabilmente ancora in piedi nel 421. Gli scavatori hanno rinvenuto alcuni basoli di un rifacimento della strada romana e argilla compatta su entrambi i margini. L’argilla poteva costituire un piano di calpestio o servire da sottofondo per una pavimentazione. Gli scavatori collocano la spoliazione finale della strada e dell’edificio absidato del quartiere in una fase datata in via preliminare tra la seconda metà del V e il VI secolo. La superficie della strada e dei suoi margini intorno al 421 resta incerta.',
}
const campoRialtoSource = north.sources['altinum-campo-rialto']

// earlySiteRecord below limits these links to the editions that draw each feature.
/** @type {Record<string, string[]>} */
const relatedPlaceRecords = {
  'early-malamocco': ['medieval-new-malamocco-santa-maria', 'medieval-new-malamocco-ground', 'medieval-new-malamocco-blocks'],
  'early-fusina': ['medieval-brenta-south-course'],
  'early-altinum': ['altinum-campo-rialto-late'],
  'early-lio-piccolo': ['lio-piccolo-salt-works', 'lio-piccolo-fish-pond'],
  'early-murano': [
    'medieval-murano-santo-stefano', 'medieval-murano-san-martino', 'murano-san-martino-early-church',
    'murano-san-salvatore-early-church', 'medieval-murano-san-salvatore',
    'san-cipriano-di-murano-early-church', 'medieval-murano-san-cipriano',
  ],
}

const earlyPlaceRecords = {
  'early-san-servolo': {
    c840: 'san-servolo-early-church',
    c1000: 'san-servolo-early-church',
    c1050: 'san-servolo-early-church',
    c1100: 'san-servolo-early-church',
    c1120: 'san-servolo-early-church',
    c1160: 'san-servolo-early-church',
  },
  'early-fusina': {
    c1160: 'medieval-brenta-north-course',
    c1200: 'medieval-brenta-north-course',
    c1346: 'medieval-fusina-embankment',
  },
  'early-altinum': {
    '421': 'altinum-episcopal-church-site',
    c540: 'altinum-episcopal-church',
    c700: 'altinum-episcopal-spoliation',
  },
  'early-torcello': {
    '421': 'torcello-late-roman-occupation',
    c540: 'torcello-west-occupation',
    c700: torcello.featureId,
    c840: torcello.featureId,
    c1000: torcello.featureId,
    c1050: 'torcello-cathedral-orseolo',
    c1100: 'torcello-cathedral-orseolo',
    c1120: 'torcello-cathedral-orseolo',
    c1160: 'torcello-cathedral-orseolo',
    c1200: 'torcello-cathedral-orseolo',
    c1346: 'torcello-cathedral-orseolo',
  },
  'early-ammiana': {
    '421': 'ammiana-late-roman-villa',
    c540: 'ammiana-reclamation',
    c700: 'ammiana-cemetery',
    c1200: 'ammiana-benedictine-site',
    c1346: 'ammiana-benedictine-site',
  },
  'early-lio-piccolo': {
    '421': 'lio-piccolo-timber-building',
    c540: 'lio-piccolo-brick-courtyard',
  },
  'early-san-francesco-del-deserto': {
    '421': 'san-francesco-north-bank-palisades',
    c540: 'san-francesco-north-bank-palisades-uncertain',
    c1346: 'san-francesco-minorite-site',
  },
  'early-burano': {
    c1100: 'medieval-burano-pievi',
    c1120: 'medieval-burano-pievi',
    c1160: 'medieval-burano-pievi',
    c1200: 'medieval-burano-pievi',
    c1346: 'medieval-burano-pievi',
  },
  'early-mazzorbo': {
    c1100: 'medieval-mazzorbo-pieve',
    c1120: 'medieval-mazzorbo-pieve',
    c1160: 'medieval-mazzorbo-pieve',
    c1200: 'medieval-mazzorbo-pieve',
    c1346: 'medieval-mazzorbo-pieve',
  },
  'early-murano': {
    c1000: 'murano-santa-maria-early-church',
    c1050: 'murano-santa-maria-early-church',
    c1100: 'murano-santa-maria-early-church',
    c1120: 'murano-santa-maria-early-church',
    c1160: donatoId,
    c1200: 'medieval-murano-donato-ground',
    c1346: 'medieval-murano-donato-ground',
  },
}

const localized = (value, locale) => typeof value === 'string' ? value : value?.[locale] || ''
const storyCitation = (url, title) =>
  `<a class="citation" href="${h(url)}" target="_blank" rel="noopener">${icon('book')}<span>${h(title)}</span><span aria-hidden="true">↗</span></a>`
const sourceLink = (source, locale) =>
  `<a href="${h(source.url)}" target="_blank" rel="noopener">${h(localized(source.title, locale))}</a>`
const sourceList = (sources, locale) =>
  `<ul>${sources.map(source => {
    const license = source.licenseUrl && sourceLink({
      title: locale === 'it' ? 'Licenza' : 'License', url: source.licenseUrl,
    }, locale)
    const rights = [h(localized(source.rights, locale)), license].filter(Boolean).join(' · ')
    const openCopy = source.openUrl ? ' · ' + sourceLink({
      title: locale === 'it' ? 'Testo integrale' : 'Full text', url: source.openUrl,
    }, locale) : ''
    return `<li>${sourceLink(source, locale)}${openCopy}${source.note ? `<p>${h(localized(source.note, locale))}</p>` : ''}
      ${rights ? `<small>${rights}</small>` : ''} <small>${researchLink('source', { source: source.url }, locale)}</small></li>`
  }).join('')}</ul>`
// A place card leads with the first two sentences of its text, and the rest waits behind Read more. The alternative
// readings, sea levels, terrain reference, further sources and longer notes wait behind Evidence and readings.
// A full stop after a lone capital, as in "S. Marco" or an initial, does not end a sentence.
const sentenceEnd = /(?<!(?:^|[\s(])\p{Lu})[.!?]["”’)]*\s+(?=["“‘(]?\p{Lu})/gu
const brief = (paragraphs, locale) => {
  const [first = '', ...others] = paragraphs
  const end = [...first.matchAll(sentenceEnd)][1]
  const at = end ? end.index + end[0].length : first.length
  const more = [first.slice(at), ...others].filter(Boolean).map(text => `<p>${h(text)}</p>`).join('')
  return `<p>${h(first.slice(0, at).trim())}</p>${more
    ? `<details class="read-more"><summary>${h(copy[locale].readMore)}</summary>${more}</details>` : ''}`
}
const readings = (markup, locale) =>
  `<details class="readings"><summary>${h(copy[locale].readings)}</summary>${markup}</details>`
const option = (key, label, current) =>
  `<option value="${h(key)}"${key === current ? ' selected' : ''}>${h(label)}</option>`
const readingLabel = reading => reading[0].toUpperCase() + reading.slice(1)

function torcelloHouseControls(state, locale) {
  const it = locale === 'it'
  const housley = north.sources['housley-2004']
  const reading = north.sources['torcello-house-reinterpretation-2014']
  const wall5119 = north.sources['torcello-warehouse-stripping']
  return `<section class="model-note" aria-labelledby="torcello-houses-heading">
    <h3 id="torcello-houses-heading">${it ? 'Lettura delle fondazioni a nord della basilica' : 'Reading of the footings north of the basilica'}</h3>
    <p>${it
    ? 'Ammerman e McClennen interpretano i resti a nord della basilica come case lignee del VI secolo su zoccoli di pietra e laterizio. Calaon riconduce invece queste strutture più antiche in laterizi di reimpiego al magazzino portuale, in attesa di scavi più estesi. Lo studio del muro 5119 colloca la costruzione del magazzino tra la fine del VI e l’inizio del VII secolo, perciò entrambe le letture del 540 circa lo omettono. Per impostazione la scena segue la lettura più recente di Calaon.'
    : 'Ammerman and McClennen read the remains north of the basilica as sixth-century timber houses on stone and tile footings. Calaon identifies these earlier reused-brick structures with the port warehouse instead, pending wider excavation. The study of wall 5119 places the warehouse’s construction in the late sixth or early seventh century, so both readings of c. 540 leave it out. By default the scene follows Calaon’s later reading.'}</p>
    <div class="early-controls">
      <label>${it ? 'Case lignee, 540 circa' : 'Timber houses, c. 540'}
        <select id="torcello-houses" data-torcello-houses>
          ${option('', it ? 'Nessuna casa (Calaon 2014)' : 'No houses (Calaon 2014)', state.houses)}
          ${option(torcelloHouseReading, it ? 'Aggiungi le case lignee (Ammerman e McClennen 2001)' : 'Add the timber houses (Ammerman and McClennen 2001)', state.houses)}
        </select>
      </label>
    </div>
    ${storyCitation(housley.url, housley.title)}${storyCitation(reading.url, reading.title)}${storyCitation(wall5119.url, wall5119.title)}
    ${state.houses === torcelloHouseReading ? `<div class="model-actions"><button class="notes" data-review-feature="${torcelloHouses}">${it ? 'Case lignee' : 'Timber houses'}</button></div>` : ''}
  </section>`
}

// The disputed dates of the Area 5000 harbour remains, with the record each reading draws, if any.
const harbourText = {
  c540: {
    heading: { en: 'The stone quay at Torcello', it: 'La banchina in pietra di Torcello' },
    note: {
      en: 'The 2014 excavation matrix places the stone quay of Area 5000 in the first half of the sixth century. Forti’s revised sequence dates it to the late sixth or early seventh century, with the warehouse. By default the scene follows the later dating and leaves the quay out. The other reading marks its approximate line.',
      it: 'La matrice di scavo del 2014 colloca la banchina in pietra dell’Area 5000 nella prima metà del VI secolo. La sequenza riveduta riportata da Forti la data tra la fine del VI e l’inizio del VII secolo, insieme al magazzino. Per impostazione la scena segue la datazione più tarda e omette la banchina. L’altra lettura ne segna il tracciato approssimativo.',
    },
    shown: { en: 'No quay yet (Forti)', it: 'Ancora nessuna banchina (Forti)' },
    other: { en: 'Early quay (2014 excavation matrix)', it: 'Banchina più antica (matrice di scavo del 2014)' },
    records: { shown: '', other: 'torcello-port-bank' },
    sources: ['torcello-scavata-matrix', 'torcello-forti-sequence', 'torcello-scavata-area-5000'],
  },
  c700: {
    heading: { en: 'Warehouse or timber house at Torcello', it: 'Magazzino o casa lignea a Torcello' },
    note: {
      en: 'Pottery attests the use of the Area 5000 warehouse in the second half of the seventh century, and Forti’s revised sequence keeps the port structures in use at least to the mid-eighth. The 2014 excavation matrix dates the first timber house on the same spot to the beginning of the eighth century. By default the scene draws the warehouse. The other reading replaces it with the approximate area of the house, without walls or a roof.',
      it: 'Le ceramiche attestano l’uso del magazzino dell’Area 5000 nella seconda metà del VII secolo, e la sequenza riveduta riportata da Forti mantiene in uso le strutture portuali almeno fino alla metà dell’VIII. La matrice di scavo del 2014 data la prima casa lignea nello stesso punto all’inizio dell’VIII secolo. Per impostazione la scena disegna il magazzino. L’altra lettura lo sostituisce con l’area approssimativa della casa, senza pareti né tetto.',
    },
    shown: { en: 'Port warehouse (Forti)', it: 'Magazzino portuale (Forti)' },
    other: { en: 'Early timber house (2014 excavation matrix)', it: 'Casa lignea più antica (matrice di scavo del 2014)' },
    records: { shown: torcelloWarehouse, other: 'torcello-canal-housing-evidence' },
    sources: ['torcello-scavata-matrix', 'torcello-forti-sequence', 'torcello-warehouse-use-deposit'],
  },
}

function harbourControls(era, state, locale) {
  const text = harbourText[era.id]
  const chosen = harbourReading(era.id, state.harbour)
  const shown = chosen ? 'other' : 'shown'
  const id = text.records[shown]
  const record = id && earlySiteRecord(id, era.id, state.reading, chosen)
  return `<section class="model-note" aria-labelledby="torcello-harbour-heading">
    <h3 id="torcello-harbour-heading">${h(text.heading[locale])}</h3>
    <p>${h(text.note[locale])}</p>
    <p class="reading-shown">${locale === 'it' ? 'La scena mostra: ' : 'The scene shows: '}${h(text[shown][locale])}.</p>
    <div class="early-controls">
      <label>${locale === 'it' ? 'Porto di Torcello' : 'Torcello harbour'}, ${h(era.label)}
        <select id="torcello-harbour" data-torcello-harbour>
          ${option('', text.shown[locale], chosen)}
          ${option(harbourReadings[era.id], text.other[locale], chosen)}
        </select>
      </label>
    </div>
    ${text.sources.map(key => storyCitation(north.sources[key].url, localized(north.sources[key].title, locale))).join('')}
    ${record ? `<div class="model-actions"><button class="notes" data-review-feature="${h(id)}">${h(record.properties.label[locale])}</button></div>` : ''}
  </section>`
}

function arcadeControls(state, locale) {
  const it = locale === 'it'
  return `<section class="model-note" aria-labelledby="arcade-heading">
    <h3 id="arcade-heading">${h(arcadeView.label[locale])}</h3>
    <p>${it ? 'Nella scena i fronti sorgono circa 15 m all’interno della riva schematica. La posizione della riva nel 1200 circa resta incerta.'
      : 'The frontages stand about 15 m inland of the schematic bank. The position of the bank around 1200 remains uncertain.'}</p>
    <div class="early-controls">
      <label>${it ? 'Lettura del 1200 circa' : 'c. 1200 reading'}
        <select id="arcade-reading" data-arcade-reading>
          ${option('', it ? 'Ca’ Farsetti e una casa in legno' : 'Ca’ Farsetti and a timber house', state.arcades)}
          ${option(arcadeReading, it ? 'Includi l’ipotesi di Ca’ Loredan' : 'Include the Ca’ Loredan hypothesis', state.arcades)}
        </select>
      </label>
    </div>
    <div class="model-actions">
      <button class="notes" data-approach="grand-canal-arcades">${it ? 'Vista dal canale' : 'Canal view'}</button>
      <button class="notes" data-review-feature="${farsetti}">Ca’ Farsetti</button>
      ${state.arcades === arcadeReading ? `<button class="notes" data-review-feature="${loredan}">Ca’ Loredan</button>` : ''}
      <button class="notes" data-review-feature="${timberHouse}">${it ? 'Casa in legno' : 'Timber house'}</button>
    </div>
  </section>`
}

// c. 1200's reading of the Rialto crossing. By default no bridge stands and boatmen ferry people across. The other
// reading draws the crossing on boats, which only later chroniclers date to the 12th century.
const boatBridge = 'medieval-rialto-boats'
const crossingText = {
  heading: { en: 'The crossing at Rialto', it: 'L’attraversamento a Rialto' },
  note: {
    en: 'Andrea Dandolo’s 14th-century chronicle places the building of a timber bridge under 1264–1265. Until then, he writes, the canal divided the city and people paid boatmen a quartarolo, a quarter of a denaro, to cross. Agazzi also dates the bridge to the 13th century, before 1264, with ferries and barges before it. The default reading leaves the canal open (C). The ferry and its landings are omitted because the sources do not locate them.',
    it: 'La cronaca trecentesca di Andrea Dandolo colloca la costruzione di un ponte di legno negli anni 1264–1265. Fino ad allora, scrive, il canale divideva la città e chi attraversava pagava ai barcaioli un quartarolo, un quarto di denaro. Anche Agazzi data il ponte al XIII secolo, prima del 1264, preceduto da traghetti e barche. Nella lettura predefinita il canale resta libero (C). Il traghetto e i suoi approdi non sono disegnati perché le fonti non ne precisano la posizione.',
  },
  tradition: {
    en: 'The earlier dates, 1173 and about 1180, rest on later chroniclers. The other reading follows that tradition with a schematic crossing on boats. Its position, width and form are conjectural (C).',
    it: 'Le date anteriori, il 1173 e il 1180 circa, si basano su cronisti più tardi. L’altra lettura segue questa tradizione con un passaggio schematico su barche. Posizione, larghezza e forma sono congetturali (C).',
  },
  shown: { en: 'Open canal, ferry omitted (Dandolo, Agazzi)', it: 'Canale libero, traghetto non disegnato (Dandolo, Agazzi)' },
  other: { en: 'Bridge on boats (later chroniclers)', it: 'Ponte su barche (cronisti più tardi)' },
  record: { en: 'Bridge on boats', it: 'Ponte su barche' },
  sources: [
    { title: { en: 'Andrea Dandolo, Chronica, ed. Pastorello, p. 313', it: 'Andrea Dandolo, Chronica, a cura di Pastorello, p. 313' },
      url: 'https://archive.org/details/rerumitalicarums121card/page/313/mode/1up' },
    { title: { en: 'Agazzi (2023), The Medieval Rialto, p. 11 and note 10', it: 'Agazzi (2023), The Medieval Rialto, p. 11 e nota 10' },
      url: 'https://edizionicafoscari.unive.it/media/pdf/books/978-88-6969-670-1/978-88-6969-670-1-ch-02_pS2mLAY.pdf' },
    { title: { en: 'Giovanni Malgarotto, Il Ponte di Rialto (1173)', it: 'Giovanni Malgarotto, Il Ponte di Rialto (1173)' },
      url: 'https://www.conoscerevenezia.it/?p=22584' },
    { title: { en: 'Wladimiro Dorigo, Le espressioni d’arte: gli edifici (c. 1180)', it: 'Wladimiro Dorigo, Le espressioni d’arte: gli edifici (1180 circa)' },
      url: 'https://www.treccani.it/enciclopedia/le-espressioni-d-arte-gli-edifici_(Storia-di-Venezia)/' },
  ],
}

function crossingControls(state, locale) {
  const text = crossingText
  const crossing = state.crossing === boatBridgeReading ? boatBridgeReading : ''
  return `<section class="model-note" aria-labelledby="rialto-crossing-heading">
    <h3 id="rialto-crossing-heading">${h(text.heading[locale])}</h3>
    <p>${h(text.note[locale])}</p>
    <p>${h(text.tradition[locale])}</p>
    <p class="reading-shown">${locale === 'it' ? 'La scena mostra: ' : 'The scene shows: '}${h((crossing ? text.other : text.shown)[locale])}.</p>
    <div class="early-controls">
      <label>${locale === 'it' ? 'Lettura dell’attraversamento' : 'Crossing reading'}
        <select id="rialto-crossing" data-rialto-crossing>
          ${option('', text.shown[locale], crossing)}
          ${option(boatBridgeReading, text.other[locale], crossing)}
        </select>
      </label>
    </div>
    ${text.sources.map(({ url, title }) => storyCitation(url, title[locale])).join('')}
    ${crossing ? `<div class="model-actions"><button class="notes" data-review-feature="${boatBridge}">${h(text.record[locale])}</button></div>` : ''}
  </section>`
}

// The readings c. 1100 and c. 1120 share: the west narthex and Santa Fosca’s date. c. 1160 has its own text below.
const c1120ReadingText = {
  narthex: {
    heading: { en: 'The west narthex of San Marco', it: 'Il nartece occidentale di San Marco' },
    note: {
      en: 'Cantone reports two datings. Zuliani puts the atrium in Doge Domenico Contarini’s programme, at the end of the 11th century. Polacco favours an addition in the early 12th century, without a closer date. Dandolo, writing in the 14th century, has Doge Vitale Michiel buried “in atrio ducalis capele” in 1102, and Lorenzoni thinks the Contarini church probably had its atrium on the façade side; the Procuratoria keeps façade remains of the 11th or early 12th century. By default the scene draws the west narthex of c. 1200 in bare brick (date C). The other reading follows Polacco and leaves it out. No record before 1102 names the atrium, and Dandolo’s chronicle is later.',
      it: 'Cantone riporta due datazioni. Zuliani colloca l’atrio nel programma del doge Domenico Contarini, alla fine dell’XI secolo. Polacco propende per un’aggiunta all’inizio del XII secolo, senza una data più precisa. Dandolo, che scrive nel XIV secolo, fa seppellire il doge Vitale Michiel “in atrio ducalis capele” nel 1102, e Lorenzoni ritiene che la chiesa contariniana avesse probabilmente l’atrio sul lato della facciata; la Procuratoria conserva resti della facciata dell’XI o del primo XII secolo. Per impostazione la scena disegna il nartece occidentale del 1200 circa in laterizio a vista (data C). L’altra lettura segue Polacco e lo omette. Nessuna fonte anteriore al 1102 nomina l’atrio, e la cronaca di Dandolo è più tarda.',
    },
    shown: { en: 'West narthex (Zuliani, Dandolo, Lorenzoni)', it: 'Nartece occidentale (Zuliani, Dandolo, Lorenzoni)' },
    other: { en: 'Without the narthex (Polacco)', it: 'Senza nartece (Polacco)' },
    record: { en: 'West narthex', it: 'Nartece occidentale' },
    sources: ['dandolo-pastorello', 'lorenzoni-1992', 'procuratoria-facade'],
    // Cantone’s survey, which reports Zuliani and Polacco.
    survey: { title: { en: 'Cantone (2016), pp. 143–145, on Zuliani and Polacco', it: 'Cantone (2016), pp. 143–145, su Zuliani e Polacco' },
      url: 'https://publ.actual-art.org/aptha/en/article/view/10529' },
  },
  fosca: {
    heading: { en: 'The date of Santa Fosca at Torcello', it: 'La datazione di Santa Fosca a Torcello' },
    note: {
      en: 'The deed of January 1011/12 names Santa Fosca but gives no plan. Lorenzoni places the Greek-cross church in the Orseolo works of the first half of the 11th century (C). Forlati and Brunetti date it to the late 12th century. In that reading the map omits the surviving form. The deed leaves the church’s form unknown. Trevisan dates the apse cornices to about 1095–1125. He disputes Tigler’s date for the church, the second quarter of the 12th century.',
      it: 'L’atto del gennaio 1011/12 nomina Santa Fosca ma non ne dà la pianta. Lorenzoni colloca la chiesa a croce greca nel cantiere orseoliano della prima metà dell’XI secolo (C). Forlati e Brunetti la datano alla fine del XII secolo. In questa lettura la carta omette la forma conservata. L’atto non dice che forma avesse la chiesa. Trevisan data le cornici absidali al 1095–1125 circa. Contesta la datazione della chiesa al secondo quarto del XII secolo proposta da Tigler.',
    },
    shown: { en: 'First half of the 11th century (Lorenzoni)', it: 'Prima metà dell’XI secolo (Lorenzoni)' },
    other: { en: 'Late 12th century (Forlati and Brunetti)', it: 'Fine del XII secolo (Forlati e Brunetti)' },
    record: { en: 'Santa Fosca', it: 'Santa Fosca' },
    sources: ['lorenzoni-1992', 'torcello-forlati-brunetti-1937', 'trevisan-2016-cornices', 'santa-fosca-gift'],
  },
}

/** The c. 1100 and c. 1120 switches. @param {'narthex' | 'fosca'} key */
function earlyReadingControls(era, key, state, locale) {
  const text = c1120ReadingText[key]
  const { value, site } = c1120Readings[key]
  const it = locale === 'it'
  const { sources } = earlySiteRecord(site, era.id)
  return `<section class="model-note" aria-labelledby="${era.id}-${key}-heading">
    <h3 id="${era.id}-${key}-heading">${h(text.heading[locale])}</h3>
    <p>${h(text.note[locale])}</p>
    <div class="early-controls">
      <label>${it ? 'Lettura del ' + h(era.label) : h(era.label) + ' reading'}
        <select id="${era.id}-${key}" data-${era.id}-${key}>
          ${option('', text.shown[locale], state[key])}
          ${option(value, text.other[locale], state[key])}
        </select>
      </label>
    </div>
    ${text.sources.map(id => storyCitation(sources[id].url, localized(sources[id].title, locale))).join('')}
    ${'survey' in text ? storyCitation(text.survey.url, text.survey.title[locale]) : ''}
    ${state[key] ? '' : `<div class="model-actions"><button class="notes" data-review-feature="${site}">${h(text.record[locale])}</button></div>`}
  </section>`
}

// c. 1160's switchable readings, each with the sources of both readings from the record it names, and a line saying which
// reading the scene shows.
const c1160ReadingText = {
  narthex: {
    heading: { en: 'The west narthex of San Marco', it: 'Il nartece occidentale di San Marco' },
    note: {
      en: 'Dandolo, writing in the 14th century, has Doge Vitale Michiel buried “in atrio ducalis capele” in 1102, and Lorenzoni thinks the Contarini church probably had its atrium on the façade side; the Procuratoria keeps façade remains of the 11th or early 12th century. By default the scene draws the west narthex of c. 1200 in bare brick (date C). The other reading leaves it out.',
      it: 'Dandolo, che scrive nel XIV secolo, fa seppellire il doge Vitale Michiel “in atrio ducalis capele” nel 1102, e Lorenzoni ritiene che la chiesa contariniana avesse probabilmente l’atrio sul lato della facciata; la Procuratoria conserva resti della facciata dell’XI o del primo XII secolo. Per impostazione la scena disegna il nartece occidentale del 1200 circa in laterizio a vista (data C). L’altra lettura lo omette.',
    },
    shown: { en: 'West narthex (Dandolo, Lorenzoni)', it: 'Nartece occidentale (Dandolo, Lorenzoni)' },
    other: { en: 'Without the narthex', it: 'Senza nartece' },
    record: 'ducal-basilica-west', sources: ['dandolo-pastorello', 'lorenzoni-1992', 'procuratoria-facade'],
  },
  batario: {
    heading: { en: 'The Rio Batario', it: 'Il rio Batario' },
    note: {
      en: 'The Rio Batario crossed the square about 60 m from the basilica. The Associazione Piazza San Marco and di Lenardo et al. have it filled under Sebastiano Ziani in 1172–1178 (“probably buried in 1172”), so by default the scene keeps it open. Italian Wikipedia puts its filling in 1156 under Vitale II Michiel, without a citation; that reading fills the gap the terrain leaves for it.',
      it: 'Il rio Batario attraversava la piazza a circa 60 m dalla basilica. L’Associazione Piazza San Marco e di Lenardo et al. lo fanno interrare sotto Sebastiano Ziani nel 1172–1178 («probably buried in 1172»), perciò per impostazione la scena lo tiene aperto. Wikipedia in italiano ne colloca l’interramento nel 1156 sotto Vitale II Michiel, senza citazione; quella lettura colma lo spazio che il terreno gli lascia.',
    },
    shown: { en: 'Open until Ziani’s works (Associazione; di Lenardo et al.)', it: 'Aperto fino ai lavori di Ziani (Associazione; di Lenardo et al.)' },
    other: { en: 'Filled in 1156 (Italian Wikipedia, no citation)', it: 'Interrato nel 1156 (Wikipedia in italiano, senza citazione)' },
    record: 'c1160-rio-batario-filled', sources: ['associazione-piazza', 'di-lenardo-2025', 'itwiki-piazza-san-marco'],
  },
  torcello: {
    heading: { en: 'Torcello’s campanile and Santa Fosca', it: 'Il campanile di Torcello e Santa Fosca' },
    note: {
      en: 'The regional record dates the tower to the 11th century. Lorenzoni places the Greek-cross church in the first half of that century (C). Forlati and Brunetti date it to the late 12th century. That reading keeps the campanile. The church named in January 1011/12 may have looked different. A third option shows only the cathedral. Trevisan dates the apse cornices to about 1095–1125. He disputes Tigler’s date for the church, the second quarter of the 12th century.',
      it: 'La scheda regionale data il campanile all’XI secolo. Lorenzoni colloca la chiesa a croce greca nella prima metà dello stesso secolo (C). Forlati e Brunetti la datano alla fine del XII secolo. Questa lettura mantiene il campanile. La chiesa citata nel gennaio 1011/12 poteva avere un aspetto diverso. Una terza opzione mostra la sola cattedrale. Trevisan data le cornici absidali al 1095–1125 circa. Contesta la datazione della chiesa al secondo quarto del XII secolo proposta da Tigler.',
    },
    shown: { en: 'Cathedral, campanile and Santa Fosca (Lorenzoni)', it: 'Cattedrale, campanile e Santa Fosca (Lorenzoni)' },
    other: { en: 'The cathedral alone, as at c. 1050', it: 'La sola cattedrale, come nel 1050 circa' },
    record: 'torcello-santa-fosca', sources: [...c1120ReadingText.fosca.sources, 'torcello-campanile-iccd'],
  },
}

/** The switch for one of c. 1160's readings. @param {'narthex' | 'batario' | 'torcello'} key */
function c1160ReadingControls(key, state, locale) {
  const text = c1160ReadingText[key]
  const { value } = c1160Readings[key]
  const it = locale === 'it'
  const { sources } = earlySiteRecord(text.record, 'c1160')
  const later = key === 'torcello' && !state.torcello && state.fosca === c1160Readings.fosca.value
  const selection = later ? c1160Readings.fosca.value : state[key]
  const tower = it ? 'Cattedrale e campanile (Forlati e Brunetti)' : 'Cathedral and campanile (Forlati and Brunetti)'
  const shown = later ? tower : (selection === value ? text.other : text.shown)[locale]
  return `<section class="model-note" aria-labelledby="c1160-${key}-heading">
    <h3 id="c1160-${key}-heading">${h(text.heading[locale])}</h3>
    <p>${h(text.note[locale])}</p>
    <p class="reading-shown">${h(it ? 'La scena mostra: ' : 'The scene shows: ')}${h(shown)}${h(selection
      ? (it ? '. Il testo della scheda qui sopra descrive la lettura predefinita.' : '. The card text above describes the default reading.') : '.')}</p>
    <div class="early-controls">
      <label>${it ? 'Lettura del 1160 circa' : 'c. 1160 reading'}
        <select id="c1160-${key}" data-c1160-${key}>
          ${option('', text.shown[locale], selection)}
          ${key === 'torcello' ? option(c1160Readings.fosca.value, tower, selection) : ''}
          ${option(value, text.other[locale], selection)}
        </select>
      </label>
    </div>
    ${text.sources.map(id => storyCitation(sources[id].url, localized(sources[id].title, locale))).join('')}
  </section>`
}

// c. 1050's switchable reading at Torcello, with the sources of the record it names, and a line saying which reading the
// scene shows.
const c1050ReadingText = {
  cathedral: {
    heading: { en: 'The raising of the Torcello cathedral', it: 'La sopraelevazione della cattedrale di Torcello' },
    note: {
      en: 'Bishop Orso Orseolo began rebuilding the cathedral in 1008 (John the Deacon). Lorenzoni reads the surviving church as that work, raised with two side apses and a finished crypt by Bishop Vitale, who held the see until about the middle of the century, so by default the scene draws the raised church (date C). No source dates the end of the works; in the other reading they run past 1050, and the scene draws only the church’s plan on the ground.',
      it: 'Il vescovo Orso Orseolo iniziò a ricostruire la cattedrale nel 1008 (Giovanni Diacono). Lorenzoni legge la chiesa conservata come quell’opera, sopraelevata con due absidi laterali e la cripta compiuta dal vescovo Vitale, che resse la sede fino a circa la metà del secolo, perciò per impostazione la scena disegna la chiesa sopraelevata (data C). Nessuna fonte data la fine dei lavori; nell’altra lettura proseguono oltre il 1050, e la scena disegna solo la pianta della chiesa sul terreno.',
    },
    shown: { en: 'The raised church (Lorenzoni)', it: 'La chiesa sopraelevata (Lorenzoni)' },
    other: { en: 'The works run past 1050: the plan only', it: 'I lavori proseguono oltre il 1050: solo la pianta' },
    record: 'c1050-torcello-cathedral-works', sources: ['lorenzoni-1992', 'john-deacon-1008'],
  },
}

/** The switch for c. 1050's reading. @param {'cathedral'} key */
function c1050ReadingControls(key, state, locale) {
  const text = c1050ReadingText[key]
  const { value } = c1050Readings[key]
  const it = locale === 'it'
  const { sources } = earlySiteRecord(text.record, 'c1050')
  const chosen = state[key] === value
  return `<section class="model-note" aria-labelledby="c1050-${key}-heading">
    <h3 id="c1050-${key}-heading">${h(text.heading[locale])}</h3>
    <p>${h(text.note[locale])}</p>
    <p class="reading-shown">${h(it ? 'La scena mostra: ' : 'The scene shows: ')}${h((chosen ? text.other : text.shown)[locale])}${h(chosen
      ? (it ? '. Il testo della scheda qui sopra descrive la lettura predefinita.' : '. The card text above describes the default reading.') : '.')}</p>
    <div class="early-controls">
      <label>${it ? 'Lettura del 1050 circa' : 'c. 1050 reading'}
        <select id="c1050-${key}" data-c1050-${key}>
          ${option('', text.shown[locale], chosen ? value : '')}
          ${option(value, text.other[locale], chosen ? value : '')}
        </select>
      </label>
    </div>
    ${text.sources.map(id => storyCitation(sources[id].url, localized(sources[id].title, locale))).join('')}
  </section>`
}

function earlyControls(era, state, locale) {
  const t = copy[locale].early
  const level = earlySeaLevels[state.terrainReference ? '1500' : era.id]
  const waterLabel = era.id === '421' && !state.terrainReference && !state.area ? t.rivoalto421.water : t.water
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 })
  const showReading = era.id === 'c840' && !state.terrainReference
  const record = showReading ? earlySiteRecord(`ducal-first-${state.reading}`, era.id, state.reading) : undefined
  const settlement = settlementEditions.includes(era.id) && !state.terrainReference
  return `<div class="early-controls">
    <label>${h(waterLabel)}<select id="early-water" data-early-water>${Object.entries(t.waterOptions).map(([key, label]) =>
      option(key, `${label} · ${number.format(level[key])} m`, state.water)).join('')}</select></label>
    ${settlement ? `<label>${h(t.settlement)}<select id="early-settlement" data-early-settlement aria-describedby="early-settlement-note">${
      Object.entries(t.settlementOptions).map(([key, label]) => option(key, label, state.settlement ?? '')).join('')}</select></label>
      <p id="early-settlement-note">${h(t.settlementNote)}</p>` : ''}
    ${showReading ? `<label>${h(t.reading)}<select id="early-reading" data-early-reading${record ? ' aria-describedby="early-reading-note"' : ''}>${churchReadings.map(reading =>
      option(reading, readingLabel(reading), state.reading)).join('')}</select></label>` : ''}
    ${showReading ? `<p>${h(t.readingDefault)} ${sourceLink({ ...ducal.sources['di-lenardo-2025'], title: 'Di Lenardo et al. (2025)' }, locale)}</p>` : ''}
    ${record ? `<div><p id="early-reading-note">${h(record.properties.note[locale])}</p>
      <small>${record.properties.sourceIds.map(key => record.sources[key]).filter(Boolean)
        .map(source => sourceLink(source, locale)).join(' · ')}</small></div>` : ''}</div>`
}

function inscriptionControls(state, locale, sources) {
  const id = inscriptionReading(state.inscription)
  const { date, dateGrade, note, sourceIds } = torcello.readings[id]
  const label = locale === 'it' ? 'Lettura dell’epigrafe di Torcello' : 'Torcello inscription reading'
  return `<section class="model-note"><div class="early-controls">
    <label>${h(label)}<select id="early-inscription" data-early-inscription aria-describedby="early-inscription-note">
      ${Object.entries(torcello.readings).map(([key, reading]) => option(key, reading.label, id)).join('')}
    </select></label>
    <div><p id="early-inscription-note"><b>${h(date[locale])} · ${h(dateGrade)}</b><br>${h(note[locale])}</p>
      <small>${sourceIds.map(key => sourceLink(sources[key], locale)).join(' · ')}</small></div>
  </div></section>`
}

function sanSalvadorAppearance(locale) {
  const it = locale === 'it'
  const sources = [
    {
      title: 'Francesco de Gratia, Chronicon, p. 78',
      url: 'https://archive.org/details/10006453bsb/page/n93/mode/1up',
    },
    {
      title: 'Andrea Dandolo, Chronica, p. 304',
      url: 'https://archive.org/details/rerumitalicarums121card/page/304/mode/1up',
    },
    {
      title: it ? 'Wladimiro Dorigo, nota 106' : 'Wladimiro Dorigo, note 106',
      url: 'https://www.treccani.it/enciclopedia/le-espressioni-d-arte-gli-edifici_(Storia-di-Venezia)/',
    },
  ]
  return `<details data-san-salvador-appearance>
    <summary>${it ? 'San Salvador · Copertura in paglia · C · Inferito' : 'San Salvador · Straw covering · C · Inferred'}</summary>
    <p>${it ? 'La cronaca del monastero riferisce che, tra settembre e dicembre del 1365, il priore fece rialzare la cupola della chiesa e la fece coprire con coppi. In precedenza la cupola era coperta di paglia. La paglia è quindi plausibile per il 1346 circa. La data di posa resta ignota.'
      : 'The monastery chronicle records that between September and December 1365 the prior had the church dome raised and covered with clay tiles. The dome had previously been covered with straw. Straw is therefore plausible around 1346. The date of its installation is unknown.'}</p>
    <p>${it ? 'Secondo Andrea Dandolo, intorno al 1252 il doge Marino Morosini fece decorare a mosaico l’interno della volta maggiore. Il rapporto fra quella volta e la cupola rialzata nel 1365 resta incerto. La pianta della chiesa medievale e il profilo della cupola prima del rialzo restano ignoti.'
      : 'Andrea Dandolo reports that around 1252 Doge Marino Morosini had the interior of the larger vault decorated with mosaic. Its relationship to the dome raised in 1365 remains uncertain. The medieval church footprint and the dome’s earlier profile are unknown.'}</p>
    ${sourceList(sources, locale)}</details>`
}

const domesticRoofNotes = {
  c1200: {
    note: {
      en: 'Wladimiro Dorigo cites two Venetian deeds. He describes a shingle roof with masonry walls at San Marco in September 1161 and a timber building with clay roof tiles at Santa Maria Jubanico in February 1199, using his published dates. The examples locate the materials by parish. The exact sites, whether the roofs were still in place around 1200 and their prevalence in Venice are unknown. Straw is a regional covering example. As a later local comparison, Cecchetti cites permission for a reed roof at San Geremia on 11 October 1353. Whether the roof was laid remains unknown.',
      it: 'Wladimiro Dorigo cita due atti veneziani. Descrive un tetto in scandole associato a murature a San Marco nel settembre 1161 e un edificio in legno coperto di coppi a Santa Maria Jubanico nel febbraio 1199, secondo le date da lui pubblicate. Gli esempi attestano i materiali a scala di parrocchia. Restano ignoti i siti precisi, la presenza delle stesse coperture intorno al 1200 e la loro diffusione in città. La paglia è un esempio di copertura a scala regionale. Come confronto locale più tardo, Cecchetti cita un permesso per un tetto in canna a San Geremia l’11 ottobre 1353. Resta ignoto se il tetto sia stato realizzato.',
    },
    sources: [
      {
        title: { en: 'Wladimiro Dorigo, note 105 · Codice diplomatico veneziano, nos. 2445 and 4756', it: 'Wladimiro Dorigo, nota 105 · Codice diplomatico veneziano, nn. 2445 e 4756' },
        url: 'https://www.treccani.it/enciclopedia/le-espressioni-d-arte-gli-edifici_(Storia-di-Venezia)/',
      },
      { title: 'Bartolomeo Cecchetti, Archivio veneto 28, p. 278 n. 5', url: 'https://archive.org/details/ArchivioVeneto28/page/278/mode/2up' },
      { title: 'Bartolomeo Cecchetti, Archivio veneto 27, p. 21 n. 3', url: 'https://archive.org/details/ArchivioVeneto27/page/21/mode/2up' },
    ],
  },
  c1346: {
    note: {
      en: 'Bartolomeo Cecchetti reports a restriction on reed and straw roofing in a Quarantia decision of 30 July 1341. He also cites permission to roof one small house at San Geremia with reed on 11 October 1353. The registers still need to be checked for the restriction’s wording and geographic scope. Enforcement, whether the reed roof was ever laid, and the prevalence of reed and straw around 1346 remain unknown.',
      it: 'Bartolomeo Cecchetti riferisce una restrizione alle coperture in canna e paglia in una deliberazione della Quarantia del 30 luglio 1341. Cita anche il permesso di coprire di canna una casupola a San Geremia l’11 ottobre 1353. Il testo e l’ambito geografico della norma restano da verificare nei registri. Restano ignoti l’applicazione della norma, l’effettiva posa della copertura in canna e la diffusione di canna e paglia intorno al 1346.',
    },
    sources: [
      { title: 'Bartolomeo Cecchetti, Archivio veneto 28, p. 278 n. 5', url: 'https://archive.org/details/ArchivioVeneto28/page/278/mode/2up' },
      { title: 'Bartolomeo Cecchetti, Archivio veneto 27, p. 21 n. 3', url: 'https://archive.org/details/ArchivioVeneto27/page/21/mode/2up' },
      { title: { en: 'ASVe catalogue · Capisestiere, LXXVI, 5 (fol. 72)', it: 'Catalogo ASVe · Capisestiere, LXXVI, 5 (c. 72)' }, url: 'https://asve.arianna4.cloud/patrimonio/dfe2aa04-5dd2-4f24-9fcb-1d6ab2c0f6f6/0950-fondo-capisestiere' },
      { title: { en: 'ASVe catalogue · Grazie, reg. 13 (fol. 25)', it: 'Catalogo ASVe · Grazie, reg. 13 (c. 25)' }, url: 'https://asve.arianna4.cloud/patrimonio/e6fe2d71-5519-4ae3-b61b-beb33aaa7dae/13-grazie-01-set-1352-26-set-1356' },
    ],
  },
}

function waterEvidence(eraId, locale) {
  const t = copy[locale].early
  const { uncertaintyAreaM2, sourceIds } = earlySeaLevels[eraId]
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 })
  return `<p>${h(t.waterDatum)}</p>
    <p>${h(eraId === '421' ? t.rivoalto421.waterRange : eraId === 'c1200'
      ? (locale === 'it' ? 'Area sensibile del modello lagunare' : 'Lagoon-wide model sensitivity area')
      : eraId === 'c1346'
        ? (locale === 'it' ? 'Superficie sensibile al livello dell’acqua in tutta la laguna' : 'Area sensitive to water levels across the lagoon')
        : t.waterRange)} · ${number.format(uncertaintyAreaM2 / 1e6)} km²</p>
    ${eraId === 'c1200' ? `<p>${locale === 'it'
      ? 'La cifra misura la superficie delle unità che cambiano classe tra lo scenario basso e quello alto. Le aree interpretative e le basi degli edifici sono escluse dal calcolo.'
      : 'The figure measures the area of terrain cells that change class between low and high water. Site overlays and building bases are outside the calculation.'}</p>` : ''}
    ${sourceList(sourceIds.map(id => earlyLandscapeSources[id]).filter(Boolean), locale)}`
}

function rivoalto421Notes(locale) {
  const { area, sensitivity, outlines } = copy[locale].early.rivoalto421
  return `<p>${h(area)}</p><p>${h(sensitivity)}</p><p>${h(outlines)}</p>`
}

function pactRegister(locale) {
  const t = copy[locale].early
  return `<details data-early-pact><summary>${h(t.pact)}</summary><p>${h(t.pactNote)}</p>
    ${sourceList(Object.values(pact.sources), locale)}
    <ul>${pact.places.map(place => `<li><b>${h(place.label[locale])}</b> · <i lang="la">${h(place.latin)}</i>
      ${place.status === 'unlocated' ? `<small> · ${h(t.unlocated)}</small>` : ''}
      <p>${h(place.note[locale])}</p>${place.sourceIds.map(id => sourceLink(pact.sources[id], locale)).join(' · ')}</li>`).join('')}</ul></details>`
}

function paolinoRegister(locale) {
  const text = locale === 'it'
    ? {
      title: 'Registro delle chiese nella pianta di Paolino',
      scope: 'La trascrizione di lavoro del foglio 7r della Marciana usa siti moderni e di epoche successive come termini di confronto. Le datazioni proposte per il disegno vanno dagli anni Venti del Trecento al 1346 circa. Alcune iscrizioni potrebbero essere state aggiunte dopo il disegno.',
      error: 'Sugli 11 siti esclusi dal calcolo, lo scarto quadratico medio è di 233,8 m per la trasformazione affine e di 223,6 m per la spline a piastra sottile.',
      grades: 'Il grado B riguarda la presenza di un elemento identificato con sicurezza nel disegno o nelle iscrizioni. Il grado C riguarda la riva e l’ordine lungo il canale, dove confermati. Per collocare un sito o una fase edilizia intorno al 1346 servono fonti con una datazione indipendente. Piante, altezze, coperture, aspetto, larghezza dei canali e tracciato preciso delle rive richiedono altre fonti.',
      download: 'Scarica il registro (JSON in inglese)',
    }
    : {
      title: 'Church register for Paolino’s plan',
      scope: 'This working transcription of Marciana folio 7r uses modern and later-period sites for comparison. Proposed dates for the drawing range from the 1320s to around 1346. Some labels may have been added after the drawing.',
      error: 'Across 11 withheld sites, the root-mean-square error is 233.8 m for the affine fit and 223.6 m for the thin-plate spline.',
      grades: 'Grade B records that a securely identified feature appears in the drawing or labels. Grade C covers corroborated bank relationships and site order. Placing a site or building phase around 1346 requires separately dated evidence. Building footprints, heights, roofs, appearance, canal widths and exact shorelines also require other sources.',
      download: 'Download the register (JSON, in English)',
    }
  return `<details data-paolino-register><summary>${h(text.title)}</summary>
    <p>${h(text.scope)}</p><p>${h(text.error)}</p><p>${h(text.grades)}</p>
    <p><a href="${h(releasePath('/reviews/paolino-c1346.json'))}" download>${h(text.download)}</a></p></details>`
}

export function earlyEditionNotes(era, locale) {
  const t = copy[locale]
  const limits = (locale === 'it' && era.accuracyIt) || era.accuracy
  const depiction = (locale === 'it' && era.depictionIt) || era.depiction
  const legendary = era.id === '421'
  const roofs = domesticRoofNotes[era.id]
  const ducalNote = locale === 'it'
    ? 'Nella vista 3D le linee sfumate lungo le piante ipotetiche a San Marco indicano gli edifici di cui è attestata la presenza. L’altezza, la forma del tetto e i materiali restano incerti. Delle tre torri del palazzo, Giovanni Diacono menziona solo la torre orientale.'
    : 'In the 3D view, fading lines along the inferred plans at San Marco mark buildings known to have stood here. Their height, roof shape and materials remain uncertain. Of the three palace towers, John the Deacon mentions only the eastern tower.'
  return `<div class="review-panel"><h2>${h(t.notes)}</h2><p class="date-pill">${h(era.label)}</p><h3>${h(era.title)}</h3>
    ${legendary ? `<h3>${h(t.early.legend)}</h3>` : ''}<p>${h(depiction)}</p>
    ${legendary ? rivoalto421Notes(locale) : ''}
    ${limits ? `<h3>${h(t.early.limits)}</h3><p>${h(limits)}</p>` : ''}
    ${['c1000', 'c1050', 'c1100', 'c1120'].includes(era.id) ? `<p>${h(ducalNote)}</p>` : ''}
    ${era.id === 'c1346' ? sanSalvadorAppearance(locale) : ''}
    ${roofs ? `<details data-domestic-roof-notes><summary>${locale === 'it' ? 'Coperture degli edifici' : 'Building roofs'}</summary>
      <p>${h(roofs.note[locale])}</p>${sourceList(roofs.sources, locale)}</details>` : ''}
    ${roofTerraceNotes(era.id, locale)}
    <h3>${h(t.early.sources)}</h3>${sourceList(era.citations, locale)}
    <h3>${h(t.early.water)}</h3>${waterEvidence(era.id, locale)}
    ${reliefEditions.includes(era.id) ? `<h3>${h(t.early.relief)}</h3><p>${h(t.early.reliefNote(reliefExaggeration))}</p>` : ''}
    ${era.id === pact.era ? pactRegister(locale) : ''}
    ${era.id === 'c1346' ? paolinoRegister(locale) : ''}
    <h3>${h(t.rights)}</h3><p>${h((locale === 'it' && era.rightsIt) || era.rights)}</p></div>`
}

// Keep the order of the encounter. The first person describes the action, but each has their own evidence.
export function earlyWorkPeople({ record, people }, action) {
  const { actors } = record.encounters.find(scene => scene.action === action)
  return actors.map(actor => {
    const row = people.find(([id]) => id === actor.id)
    return personEvidence(record, personPlacement(row))
  })
}

const workRecordLabel = locale => locale === 'it' ? 'Scheda della scena' : 'Work scene record'

export function earlyWorkRecord(data, action, locale) {
  const people = earlyWorkPeople(unpackPeople(data), action)
  const choose = locale === 'it' ? 'Persona nella scena' : 'Person in this scene'
  const picker = people.length > 1 ? `<label>${choose}<select data-work-person autofocus>
    ${people.map((person, i) => option(person.id, `${i + 1} · ${person.name[locale]}`, people[0].id)).join('')}</select></label>` : ''
  return `<div class="review-panel"><h2>${workRecordLabel(locale)}</h2>${picker}
    <div aria-live="polite">${people.map((person, i) => `<div data-participant="${h(person.id)}"${i ? ' hidden' : ''}>
      ${personCard(data.edition, { person }, locale)}</div>`).join('')}</div></div>`
}

export function earlyStory(era, place, observation, state, locale, terrainHref, area = undefined) {
  const t = copy[locale]
  const terrainLink = `<a class="notes" data-early-reference href="${h(terrainHref)}">${icon('swap')}${
    h(state.terrainReference ? t.early.backFromTerrain + ' ' + era.label : t.early.terrainReference)
  }</a>`
  if (state.terrainReference) return `<section class="model-note">
    <p>${h(t.early.terrainNote)}</p>
    <div class="model-actions">
      ${terrainLink}
      <button class="notes" data-info>${icon('info')}${h(t.early.terrainSources)}</button>
    </div></section>
    ${readings(earlyControls(era, state, locale), locale)}`
  const rt = reviewWords(locale)
  const arcades = era.id === 'c1200' && place?.id === 'ponte-di-rialto' ? crossingControls(state, locale) + arcadeControls(state, locale)
    : era.id === 'c540' && place?.id === 'early-torcello' ? torcelloHouseControls(state, locale) + harbourControls(era, state, locale)
      : era.id === 'c700' && place?.id === 'early-torcello' ? harbourControls(era, state, locale)
      : (era.id === 'c1100' || era.id === 'c1120') && place?.id === 'basilica-di-san-marco' ? earlyReadingControls(era, 'narthex', state, locale)
        : (era.id === 'c1100' || era.id === 'c1120') && place?.id === 'early-torcello' ? earlyReadingControls(era, 'fosca', state, locale)
          : era.id === 'c1160' && place?.id === 'basilica-di-san-marco' ? c1160ReadingControls('narthex', state, locale) + c1160ReadingControls('batario', state, locale)
            : era.id === 'c1160' && place?.id === 'early-torcello' ? c1160ReadingControls('torcello', state, locale)
              : era.id === 'c1050' && place?.id === 'early-torcello' ? c1050ReadingControls('cathedral', state, locale) : ''
  if (area) return `<section class="story-card"><div class="story-copy">
    <p class="evidence"><span>${h(era.label)}</span>${h(t.early.landscape)}</p>
    ${brief(area.gaps.map(note => note[locale]), locale)}
    </div></section>
    <div class="model-actions story-actions"><button class="notes" data-review>${h(rt.title)}</button></div>
    ${readings(`<section class="model-note">${earlyControls(era, state, locale)}
      <div class="model-actions">${terrainLink}</div></section>
      <section class="model-note"><h3>${h(t.areaSources)}</h3>${sourceList(area.citations, locale)}</section>`, locale)}`
  const forEdition = observation.year === era.year
  const evidenceDate = observation.dateLabel?.[locale] ?? (forEdition ? era.label : observation.year)
  const northernLocator = era.id === 'c840' && ['early-altinum', 'early-ammiana'].includes(place.id)
  const evidenceLabel = place.type === 'future-site' || northernLocator ? t.early.orientationPoint : forEdition ? t.early.editionEvidence : t.nearest
  const oldAnchor = !place.id.startsWith('early-') && !forEdition
  const legend = era.id === '421' ? `<h3>${h(t.early.legend)}</h3><p>${h(t.early.legendNote)}</p>` : ''
  const rivoaltoAnchor = ['ponte-di-rialto', 'piazza-san-marco'].includes(place.id)
  const rivoalto421 = era.id === '421' && rivoaltoAnchor
  const apostoli1200 = era.id === 'c1200' && place.id === 'santi-apostoli'
  const showScene = oldAnchor || (rivoalto421 && place.id === 'ponte-di-rialto')
  // Under c. 1050's other reading the raised cathedral is hidden, so the evidence button opens the plan's record.
  const c1050Works = era.id === 'c1050' && place.id === 'early-torcello' && state.cathedral === c1050Readings.cathedral.value
  const firstChurch = era.id === 'c840' && place.id === 'basilica-di-san-marco'
  const id = c1050Works ? c1050ReadingText.cathedral.record
    : firstChurch ? `ducal-first-${state.reading}` : place.recordId ?? earlyPlaceRecords[place.id]?.[era.id]
  const record = id && earlySiteRecord(id, era.id, state.reading, undefined, state.inscription ?? '')
  // The inscription readings date the first church, so they apply only to the editions they cover.
  const inscription = id === torcello.featureId && record && torcello.eras.includes(era.id) ? inscriptionControls(state, locale, record.sources) : ''
  const work = earlyWorkView(era.id, place.id)
  const donatoView = place.id === 'early-murano' && donatoEras.includes(era.id)
    ? `<button class="notes" data-approach="murano-donato">${locale === 'it' ? 'Vedi l’abside dal canale' : 'View the apse from the canal'}</button>` : ''
  const donatoCard = donatoView && era.id === 'c1200'
    ? `<button class="notes" data-review-feature="${donatoId}">${locale === 'it' ? 'Scheda dell’abside e del pavimento' : 'Apse and pavement record'}</button>` : ''
  // The observation's first source stays on the card. Its further sources wait in Evidence and readings.
  const note = `<h3>${h(observation.title[locale])}</h3>${brief([observation.text[locale]], locale)}
    ${storyCitation(observation.url, locale === 'it' ? observation.sourceIt ?? observation.source : observation.source)}
    ${record ? `<button class="notes" data-review-feature="${h(record.properties.id)}">${h(rt.record)}</button>` : ''}
    ${donatoCard}${donatoView}
    ${work ? `<button class="notes" data-approach="early-work">${h(work.label[locale])}</button>
      <button class="notes" data-work-record="${h(work.action)}">${workRecordLabel(locale)}</button>` : ''}`
  const sources = `${(observation.citations ?? []).map(source => storyCitation(source.url, source.title[locale])).join('')}
    ${apostoli1200 ? storyCitation(releasePath('/reviews/paolino-c1346.json'), locale === 'it' ? 'Registro della pianta di fra Paolino' : 'Fra Paolino plan register') : ''}`
  const campoRialtoNote = era.id === '421' && place.id === 'early-altinum'
    ? `<p>${h(campoRialto421[locale])}</p><p>${h(campoRialtoRoad421[locale])}</p>${storyCitation(campoRialtoSource.url, campoRialtoSource.title)}` : ''
  const relatedLinks = (relatedPlaceRecords[place.id] ?? []).map(id => {
    const item = earlySiteRecord(id, era.id, state.reading)
    return item ? `<button class="notes" data-review-feature="${id}">${h(item.properties.label[locale])}</button>` : ''
  }).join('')
  const sceneNote = `<p class="evidence"><span>${h(era.label)}</span>${h(t.early.landscape)}</p>
    ${legend ? `<h3>${h(t.early.legend)}</h3>` : ''}${brief([legend ? t.early.legendNote : (locale === 'it' && era.depictionIt) || era.depiction], locale)}`
  const notes = `${legend && !showScene ? legend : ''}${campoRialtoNote}
    ${rivoalto421 ? rivoalto421Notes(locale) : ''}
    ${era.id === 'c540' && rivoaltoAnchor ? `<p>${h(rivoalto540Limit[locale])}</p>${sourceList([earlyLandscapeSources.fortiOlivolo540], locale)}` : ''}`
  return `<section class="story-card"><div class="story-copy">
    ${showScene ? sceneNote : ''}
    ${!showScene || apostoli1200 ? `<p class="evidence"><span>${h(evidenceDate)}</span>${h(evidenceLabel)}</p>${note}` : ''}
    ${relatedLinks}
    ${place.type === 'edge' ? `<p>${h(t.early.outsidePlace)}</p>` : ''}
    </div></section>
    <div class="model-actions story-actions">
      <button class="notes" data-review>${h(rt.title)}</button>
      <button class="notes" data-info>${icon('info')}${h(t.notes)}</button>
      <a class="notes" href="${h(era.url)}" target="_blank" rel="noopener">${icon('book')}${h(era.id === '421' ? t.source : t.openSource)}</a>
      <button class="notes" data-compare-today>${icon('swap')}${h(t.compareToday)}</button>
    </div>
    ${readings(`${inscription}${arcades}<section class="model-note">${earlyControls(era, state, locale)}
      <div class="model-actions">${terrainLink}</div></section>
      ${notes.trim() ? `<section class="model-note"><div>${notes}</div></section>` : ''}
      ${sources.trim() ? `<section class="model-note"><h3>${h(t.otherSources)}</h3><div>${sources}</div></section>` : ''}`, locale)}
    ${oldAnchor ? `<section class="across"><details>
      <summary><b>${h(evidenceDate)}</b> ${h(t.nearest)}</summary>${note}</details></section>` : ''}`
}

function gradesList(grades, locale) {
  const { notApplicable } = reviewWords(locale)
  return `<dl class="attribute-grades">${evidenceAttributes.map(attr =>
    `<div><dt>${h(attributeName(attr, locale))}</dt><dd>${h(grades[attr] === 'N' ? notApplicable : grades[attr])}</dd></div>`).join('')}</dl>`
}

const rialtoTerrainPairs = [
  {
    siteId: 'medieval-grand-canal', terrainId: 'c1200-medieval-grand-canal-1',
    levelLabel: { en: 'Illustrative channel bed', it: 'Quota indicativa del fondo del canale' },
  },
  {
    siteId: 'medieval-rialto-west-bank', terrainId: 'c1200-rialto-west-bank-1',
    levelLabel: { en: 'Illustrative ground level', it: 'Quota indicativa del suolo' },
  },
]

const malamoccoExcavation = {
  note: {
    en: 'Excavations in Campo della Chiesa in the 1990s recovered pottery and maiolica now displayed in the Malamocco museum. The 2021 project notice presents the objects as coming from the thirteenth century, without a published chronology, and associates the finds with the site of the first Palazzo Pretorio. The finds document medieval activity in the village.',
    it: 'Gli scavi degli anni Novanta in Campo della Chiesa hanno restituito ceramiche e maioliche oggi esposte nel museo di Malamocco. La presentazione del progetto del 2021 descrive gli oggetti come provenienti dal XIII secolo, senza una cronologia pubblicata, e associa i reperti al sito del primo Palazzo Pretorio. I reperti documentano attività medievali nel borgo.',
  },
  limit: {
    en: 'The edge of today’s square lies about 42 m from the nearest modeled block. The published account supplies no surveyed trench locations, secure dates of deposition, or domestic building fabric dated to around 1346. Where and how individual houses were built remain uncertain.',
    it: 'Il margine della piazza attuale dista circa 42 m dal volume più vicino nel modello. La descrizione pubblicata non fornisce un rilievo della posizione dei saggi, date certe di deposizione o strutture abitative datate intorno al 1346. Restano incerti la posizione delle singole case e il modo in cui furono costruite.',
  },
  sources: [
    {
      title: {
        en: 'MARVE and EVR · Malamocco museum project notice (2021)',
        it: 'MARVE ed EVR · Presentazione del progetto per il museo di Malamocco (2021)',
      },
      url: 'https://www.mar-ve.it/?p=4550',
    },
    {
      title: {
        en: 'OpenStreetMap · Outline of the modern Campo della Chiesa',
        it: 'OpenStreetMap · Perimetro attuale di Campo della Chiesa',
      },
      url: 'https://www.openstreetmap.org/way/130205042/history/7',
    },
  ],
}

export function earlyFeatureCard(id, eraId, reading, locale, arcades = '', inscription = '') {
  const t = copy[locale].early
  const rt = reviewWords(locale)
  const record = id && earlySiteRecord(id, eraId, reading, arcades, inscription)
  if (!record) return `<p>${h(t.noFeature)}</p>`
  const { properties: f, sources } = record
  const excavation = eraId === 'c1346' && id === 'medieval-new-malamocco-blocks' && malamoccoExcavation
  const citations = f.sourceIds.map(key => sources[key]).filter(Boolean)
  if (excavation) citations.push(...excavation.sources)
  const base = 'base' in f ? f.base : 0
  const volume = (f.kind === 'building' || f.kind === 'block') && f.height > base
  const terrain = eraId === 'c1200' && rialtoTerrainPairs.find(pair => pair.siteId === id)
  const arcade = arcadeRecord(id, eraId)
  const donato1200 = eraId === 'c1200' && id === donatoId
  const donatoBlocks1200 = eraId === 'c1200' && id === donatoBlocksId
  const fields = appearanceFieldsFor(eraId, id).filter(field => {
    if (!volume) return field === 'surface' || (id === 'lio-piccolo-brick-courtyard' && field === 'wall')
    if (arcade) return true
    if (['wall', 'colour', 'foundation', 'foundationColour', 'floor', 'upperWall'].includes(field)) return true
    // Recorded roof fields also describe placeholder caps and representative samples.
    if (field === 'roof') return true
    if (field === 'trim') return (id === donatoId && donatoEras.includes(eraId)) || donatoBlocks1200 ||
      (eraId === 'c1346' && (id === 'ducal-basilica' || id === 'ducal-basilica-west-marble' || id === palmieriHouse))
    if (field === 'facade') return donatoBlocks1200
    return false
  })
  const absorbed = absorbedBlock(eraId, id) ? {
    en: 'The block groups of this edition now draw the houses here. This representative group is no longer drawn. Its record is kept for its sources.',
    it: 'I gruppi di isolato di questa edizione disegnano ora le case di quest’area. Il gruppo esemplificativo non è più disegnato. La scheda resta per le sue fonti.',
  }[locale] : ''
  return `<section><h3${terrain ? ' tabindex="-1"' : ''}>${h(f.label[locale])}</h3>${absorbed ? `<p>${h(absorbed)}</p>` : ''}<p>${h(f.note[locale])}</p>${
    excavation ? `<p>${h(excavation.note[locale])}</p><p>${h(excavation.limit[locale])}</p>` : ''}
    ${'dateGrade' in f ? `<p><b>${h(f.date[locale])} · ${h(f.dateGrade)}</b></p>` : ''}
    <p class="record-id">${h(eraId)} / ${h(id)}</p>
    ${terrain ? `<button type="button" class="notes" data-early-terrain="${h(terrain.terrainId)}">${locale === 'it' ? 'Scheda del terreno sottostante' : 'Underlying terrain record'}</button>` : ''}
    ${fields.length ? appearanceSection(appearanceFor(eraId, id), locale, fields) : ''}
    ${donato1200 ? `<h4>${h(donatoPavement.label[locale])}</h4><p>${h(donatoPavement.note[locale])}</p>` : ''}
    ${id === earlyPiazzaId ? `<dl class="attribute-grades">${Object.values(earlyPiazzaFindings).map(({ label, grade, note }) =>
      `<div><dt>${h(label[locale])}</dt><dd><b>${h(grade)}</b> · ${h(note[locale])}</dd></div>`).join('')}</dl>` : ''}
    ${gradesList(f.grades, locale)}
    ${arcade?.evidence.length ? `<h4>${locale === 'it' ? 'Parti conservate e ricostruzione' : 'Surviving fabric and reconstruction'}</h4>
      <ul>${arcade.evidence.map(({ grade, sourceId, label, note }) =>
        `<li><b>${h(grade)} · ${h(label[locale])}</b><p>${h(note[locale])}</p>${sourceLink(sources[sourceId], locale)}</li>`,
      ).join('')}</ul>` : ''}
    <h4>${h(rt.sources)}</h4>${sourceList(citations, locale)}</section>`
}

const blockWords = {
  en: {
    unit: 'House in a block group', plot: 'Open plot or garden', group: 'Block group',
    unavailable: 'This block record is not loaded.',
    describe: (wall, roof, storeys, height) =>
      `${wall[0].toUpperCase() + wall.slice(1)} walls, ${roof} roof, ${storeys} ${storeys === 1 ? 'storey' : 'storeys'}, eaves at ${height} m.`,
    plotNote: 'No house is drawn on this lot. The lot stays open as a plot, yard or garden.',
    groupNote: (units, plots, from, to, source, traces) => `${units} ${units === 1 ? 'house' : 'houses'} and ${plots} open ${plots === 1 ? 'plot' : 'plots'}. ${
      from === to ? from : `${from}–${to}`} ${to === 1 ? 'storey' : 'storeys'}. ${traces
      ? `Drawn on the lost buildings traced for 1500: ${traces.join(', ')}.` : `Carried back from the 1500 group ${source}.`}`,
    passage: 'A passage runs under the house, as in the 1500 group.',
    replaces: 'Replaces the representative group',
    reasoning: 'Grades and reasoning',
    houses: 'houses', plots: 'open plots', groupLink: 'Block group record', replacedOption: 'replaced by the block groups',
    breakdown: (setting, houses, plots) => `${setting}: ${houses} ${houses === 1 ? 'house' : 'houses'}, ${plots} open ${plots === 1 ? 'plot' : 'plots'}.`,
  },
  it: {
    unit: 'Casa in un gruppo di isolato', plot: 'Lotto libero od orto', group: 'Gruppo di isolato',
    unavailable: 'La scheda di questo isolato non è caricata.',
    describe: (wall, roof, storeys, height) =>
      `Pareti in ${wall}, tetto in ${roof}, ${storeys} ${storeys === 1 ? 'piano' : 'piani'}, gronda a ${height} m.`,
    plotNote: 'Su questo lotto non è disegnata alcuna casa. Il lotto resta libero come terreno, corte od orto.',
    groupNote: (units, plots, from, to, source, traces) => `${units} ${units === 1 ? 'casa' : 'case'} e ${plots} ${plots === 1 ? 'lotto libero' : 'lotti liberi'}. ${
      from === to ? from : `${from}–${to}`} ${to === 1 ? 'piano' : 'piani'}. ${traces
      ? `Disegnato sugli edifici scomparsi ricalcati per il 1500: ${traces.join(', ')}.` : `Riportato dal gruppo del 1500 ${source}.`}`,
    passage: 'Sotto la casa passa un sottoportico, come nel gruppo del 1500.',
    replaces: 'Sostituisce il gruppo esemplificativo',
    reasoning: 'Gradi e motivazioni',
    houses: 'case', plots: 'lotti liberi', groupLink: 'Scheda del gruppo di isolato', replacedOption: 'elemento sostituito dai gruppi di isolato',
    breakdown: (setting, houses, plots) => `${setting}: ${houses} ${houses === 1 ? 'casa' : 'case'}, ${plots} ${plots === 1 ? 'lotto libero' : 'lotti liberi'}.`,
  },
}
const blockMaterials = {
  timber: { en: 'timber', it: 'legno' },
  'wattle-and-daub': { en: 'reed matting and clay plaster on posts', it: 'incannucciato e intonaco d’argilla su pali' },
  'reed-thatch': { en: 'reed thatch', it: 'canna palustre' },
  'altinella-brick': { en: 'altinella brick', it: 'mattoni altinelle' },
  'reused-roman-brick': { en: 'reused Roman brick', it: 'laterizi romani di reimpiego' },
  'gothic-brick': { en: 'Gothic brick', it: 'mattoni gotici' },
  'clay-roof-tile': { en: 'clay tile', it: 'coppi' },
  shingle: { en: 'shingle', it: 'scandole' },
  'straw-thatch': { en: 'straw thatch', it: 'paglia' },
}

const gradeOrder = ['A', 'B', 'C', 'D']

const landmarkWords = {
  en: {
    church: 'Parish church', palace: 'Palace', selected: 'Selected part',
    parts: { nave: 'nave', 'aisle-left': 'aisle', 'aisle-right': 'aisle', apse: 'apse', 'apse-left': 'side apse',
      'apse-right': 'side apse', campanile: 'campanile', body: 'palace' },
  },
  it: {
    church: 'Chiesa parrocchiale', palace: 'Palazzo', selected: 'Parte selezionata',
    parts: { nave: 'navata centrale', 'aisle-left': 'navata laterale', 'aisle-right': 'navata laterale', apse: 'abside',
      'apse-left': 'absidiola', 'apse-right': 'absidiola', campanile: 'campanile', body: 'palazzo' },
  },
}

/** The record of a church, campanile or palace drawn with the c. 1200 and c. 1346 block groups. */
function landmarkCard(part, blocks, era, locale) {
  const t = landmarkWords[locale]
  const rt = reviewWords(locale)
  const record = blocks.landmarks[part.landmark]
  const sourceIds = [...new Set(Object.values(record.sources).flat())]
  return `<div class="review-panel"><h2>${h(rt.record)}</h2><section>
    <h3 tabindex="-1">${h(record.name[locale])} · ${h(t[record.kind])}</h3>
    <p>${h(era.label)}</p>
    <p>${h(record.description[locale])}</p>
    <p>${h(t.selected)}: ${h(t.parts[part.part])}</p>
    <p class="record-id">${h(era.id)} / ${h(record.id)}</p>
    <h4>${h(blockWords[locale].reasoning)}</h4>
    <dl class="attribute-grades">${evidenceAttributes.map(attribute => `<div><dt>${h(attributeName(attribute, locale))}</dt><dd><b>${
      h(record.grades[attribute])}</b> · ${h(record.reasoning[attribute][locale])}</dd></div>`).join('')}</dl>
    <h4>${h(rt.sources)}</h4>${sourceList(sourceIds.map(key => blocks.sources[key]).filter(Boolean), locale)}</section></div>`
}

/** Grades and reasoning of one setting's houses or open plots. An open plot has no walls or roof.
 * A plot on documented open ground keeps the share it was drawn from. */
function blockEvidence(profile, plot, documented) {
  return {
    grades: plot ? profile.plotGrades : profile.grades,
    reasoning: plot ? { ...profile.reasoning, ...profile.plotReasoning, ...documented?.reasoning } : profile.reasoning,
  }
}

const canalWords = {
  en: {
    title: 'Canal reach',
    filled: (title, from, to, grade) => `${title}. The register of dated changes places the fill ${from === to ? `in ${from}`
      : `between ${from} and ${to}, the earliest and latest years its sources give`}. Date grade ${grade}.`,
  },
  it: {
    title: 'Tratto di rio',
    filled: (title, from, to, grade) => `${title}. Il registro dei cambiamenti datati colloca l’interramento ${from === to ? `nel ${from}`
      : `tra il ${from} e il ${to}, il primo e l’ultimo anno indicati dalle sue fonti`}. Grado della data ${grade}.`,
  },
}

/** The record of a reach of the c. 1200 or c. 1346 canal network. */
function canalCard(f, blocks, era, locale) {
  const rt = reviewWords(locale)
  const profile = blocks.canals.profiles[f.reach]
  const event = f.event ? blocks.canals.events[f.event] : undefined
  const sourceIds = [...profile.sources, ...(f.epfl.length ? ['epfl-1808'] : []),
    ...(f.osm ?? []).map(way => way === 'way/172200633' ? 'osm-maddalena' : 'osm-' + way.replace('/', '-'))]
  return `<div class="review-panel"><h2>${h(rt.record)}</h2><section>
    <h3 tabindex="-1">${h(canalWords[locale].title)} · ${h(profile.label[locale])}</h3>
    <p>${h(era.label)}</p>
    ${event ? `<p>${h(canalWords[locale].filled(event.title[locale], event.earliest, event.latest, event.dateGrade))}</p>` : ''}
    ${event?.note ? `<p>${h(event.note[locale])}</p>` : ''}
    <p class="record-id">${h(era.id)} / ${h(f.id)}</p>
    <h4>${h(blockWords[locale].reasoning)}</h4>
    <dl class="attribute-grades">${evidenceAttributes.map(attribute => `<div><dt>${h(attributeName(attribute, locale))}</dt><dd><b>${
      h(f.grades[attribute] === 'N' ? rt.notApplicable : f.grades[attribute])}</b> · ${h(profile.reasoning[attribute][locale])}</dd></div>`).join('')}</dl>
    <h4>${h(rt.sources)}</h4>${sourceList([...[...new Set(sourceIds)].map(key => blocks.sources[key]).filter(Boolean),
      ...(event?.sources ?? [])], locale)}</section></div>`
}

const settlementWords = {
  en: {
    house: 'Conjectural house', elite: 'Conjectural two-level house', large: 'Conjectural large building',
    shed: 'Conjectural shed or dependant’s hut', hut: 'Conjectural work hut', landing: 'Conjectural landing', group: 'Conjectural settlement',
    stall: 'Conjectural market stall',
    describe: (width, length, storeys, eaves, roof, pitch, wall) => `${width} × ${length} m, ${storeys} ${storeys === 1 ? 'storey' : 'levels'}, ` +
      `eaves at ${eaves} m, ${roof} roof at ${pitch}°, walls of ${wall}.`,
    landingNote: 'A plank landing on posts in front of its house, for the household’s boats, afloat or drawn up beside it. The number and width of the planks are illustrative.',
    plotPattern: {
      garden: 'The beds illustrate cultivation. Their spacing and direction are unknown. The weave of the fence is illustrative.',
      vineyard: 'The rows illustrate a vineyard. Their spacing and direction are unknown.',
      pen: 'The worn ground suggests how the pen was used. It gives no count of animals. The spacing of the stakes is illustrative.',
    },
    high: 'Hidden in the high-water scenario, where the terrain model shows marsh under it.',
    count: (g, n) => g.on_bank ? `${g.stalls} of ${g.stalls_target} timber stalls drawn side by side in one row on the canal bank, facing the water.` :
      g.stalls_target ? `${g.stalls} of ${g.stalls_target} timber stalls drawn in rows in the market block of ${n(g.extent_ha)} ha, ` +
      `${n(g.roofed_share_pct)}% of it roofed; the rest is open market ground.` :
      !g.households_target ? `${g.buildings} of ${g.buildings_target} work ${g.buildings_target === 1 ? 'hut' : 'huts'} drawn beside ` +
      `the dated reclamation patch, on ${n(g.extent_ha)} ha of firm ground (target ${n(g.extent_target_ha)} ha).` :
      `${g.households} of ${g.households_target} ${g.households_target === 1 ? 'household' : 'households'} drawn (working value ${g.households_target}, range ` +
      `${g.households_range[0]}–${g.households_range[1]}), in ${g.buildings} of ${g.buildings_target} buildings` +
      (g.huts ? `, ${g.huts} of them work huts` : '') + `, with ${g.landings} ${g.landings === 1 ? 'landing' : 'landings'}. ` +
      `They hold ${n(g.extent_ha)} ha of firm ground (target ${n(g.extent_target_ha)} ha), ${n(g.density_per_ha)} households per ha, ` +
      `with ${n(g.roofed_share_pct)}% of it roofed.`,
    shortfall: 'The firm ground of the terrain model near the nucleus holds no more, so fewer are drawn. None stands in water or marsh.',
    narrow: (g, n) => `The houses cover less than the ${n(g.extent_range_ha[0])}–${n(g.extent_range_ha[1])} ha range, because the terrain model ` +
      'holds no more firm ground near the nucleus; they stand closer together instead.',
    unplaced: count => `${count} ${count === 1 ? 'shed found' : 'sheds found'} no room near ${count === 1 ? 'its house' : 'their houses'} and ${count === 1 ? 'is' : 'are'} not drawn.`,
    inland: count => `${count} ${count === 1 ? 'building stands' : 'buildings stand'} in rows more than 30 m from a modelled bank, because the terrain draws too little bank near the nucleus.`,
    plannedInland: count => `${count} ${count === 1 ? 'building stands' : 'buildings stand'} in the planned back rows, more than 30 m from a modelled bank.`,
    marsh: count => `${count} ${count === 1 ? 'building faces' : 'buildings face'} a marsh edge rather than open water.`,
    hidden: count => `${count} ${count === 1 ? 'building is' : 'buildings are'} hidden at high water.`,
    groupLink: 'Settlement record', countHeading: 'Count and extent',
    items: {
      boat: 'Conjectural moored boat', 'boat-drawn-up': 'Conjectural boat drawn up on the marsh', 'boat-under-way': 'Conjectural boat under way',
      ship: 'Conjectural ship',
      fence: 'Conjectural reed fish fence', garden: 'Conjectural garden', vineyard: 'Conjectural walled vineyard', pen: 'Conjectural animal pen',
      'bank-garden': 'Conjectural garden', 'bank-pen': 'Conjectural animal pen',
    },
    craft: { logboat: 'Logboat', 'plank-boat': 'Flat-bottomed plank boat', coaster: 'Small coaster', 'merchant-ship': 'Merchant ship' },
    describeItem: (f, n, name) => ({
      boat: `${name}, ${n(f.length)} × ${n(f.beam)} m, with ${n(f.height)} m of freeboard, moored at the landing of a conjectural house.`,
      'boat-drawn-up': `${name}, ${n(f.length)} × ${n(f.beam)} m, with ${n(f.height)} m of freeboard, drawn up on the marsh beside ` +
        'the landing of a conjectural house.',
      'boat-under-way': `${name}, ${n(f.length)} × ${n(f.beam)} m, with ${n(f.height)} m of freeboard.`,
      ship: `${name}, ${n(f.length)} × ${n(f.beam)} m, with ${n(f.height)} m of freeboard and a mast of ${n(f.mast)} m with a sloping lateen yard running fore and aft. No sail is set. ` +
        'The two quarter rudders are inferred by comparison with Byzantine ships (C); their size and position are conjectural (D).',
      fence: `Reeds set upright and close in a straight run of ${n(f.length)} m, ${n(f.height)} m above the water.`,
      garden: `${n(f.width)} × ${n(f.length)} m behind its house, inside a wattle fence ${n(f.height)} m high.`,
      vineyard: `${n(f.width)} × ${n(f.length)} m, inside a wall ${n(f.height)} m high.`,
      pen: `${n(f.width)} × ${n(f.length)} m behind its house, inside a fence of stakes ${n(f.height)} m high.`,
      'bank-garden': `${n(f.width)} × ${n(f.length)} m on a bank without houses, inside a wattle fence ${n(f.height)} m high.`,
      'bank-pen': `${n(f.width)} × ${n(f.length)} m on a bank without houses, inside a fence of stakes ${n(f.height)} m high.`,
    })[f.item],
    highItem: 'Hidden in the high-water scenario with its house, whose ground the terrain model shows as marsh then.',
    itemCount: (item, g, w) => {
      const of = (count, target, one, many) => `${count} of ${target} ${target === 1 ? one : many} drawn`
      return {
        boat: `${of(g.boats, g.boats_target, 'boat', 'boats')} at the landings of this settlement.`,
        'boat-under-way': `${of(w.underWay.placed, w.underWay.target, 'boat under way', 'boats under way')} in this edition ` +
          `(range ${w.underWay.range[0]}–${w.underWay.range[1]}), ${g.under_way} of them nearest this settlement.`,
        ship: `${of(w.ships.placed, w.ships.target, 'ship', 'ships')} in this edition (range ${w.shipsRange[0]}–${w.shipsRange[1]}), ` +
          `${g.ships} at this settlement.`,
        fence: `${of(g.fences, g.fences_target, 'reed fish fence', 'reed fish fences')} near this settlement.`,
        garden: `${of(g.gardens, g.gardens_target, 'garden', 'gardens')} at this settlement.`,
        vineyard: `${of(g.vineyards, g.vineyards_target, 'walled vineyard', 'walled vineyards')} at this settlement.`,
        pen: `${of(g.pens, g.pens_target, 'animal pen', 'animal pens')} at this settlement.`,
      }[item]
    },
    itemShortfall: {
      boat: 'The rest find no landing with room for them: each takes at most two boats, on free water or marsh beside it in the terrain model.',
      ship: 'The deep channels near the settlement hold no more clear of the banks, landings and boats.',
      fence: 'The tidal flats near the settlement hold no more clear of the channels, landings and boats.',
      garden: 'The firm ground of the settlement holds no more behind its houses.',
      vineyard: 'The firm ground of the settlement holds no more behind its houses.',
      pen: 'The firm ground of the settlement holds no more behind its houses.',
    },
    water: g => {
      const parts = [[g.boats, 'boat at the landings', 'boats at the landings'], [g.ships, 'ship', 'ships'], [g.under_way, 'boat under way nearby', 'boats under way nearby'],
        [g.fences, 'reed fish fence', 'reed fish fences'], [g.gardens, 'garden', 'gardens'], [g.vineyards, 'walled vineyard', 'walled vineyards'],
        [g.pens, 'animal pen', 'animal pens']].filter(([count]) => count).map(([count, one, many]) => `${count} ${count === 1 ? one : many}`)
      return parts.length ? `With them: ${parts.slice(0, -1).join(', ')}${parts.length > 1 ? ' and ' : ''}${parts.at(-1)}.` : ''
    },
  },
  it: {
    house: 'Casa congetturale', elite: 'Casa congetturale su due livelli', large: 'Grande edificio congetturale',
    shed: 'Tettoia o capanna congetturale', hut: 'Capanna da lavoro congetturale', landing: 'Approdo congetturale', group: 'Abitato congetturale',
    stall: 'Bancarella del mercato congetturale',
    describe: (width, length, storeys, eaves, roof, pitch, wall) => `${width} × ${length} m, ${storeys} ${storeys === 1 ? 'piano' : 'livelli'}, ` +
      `gronda a ${eaves} m, tetto in ${roof} a ${pitch}°, pareti di ${wall}.`,
    landingNote: 'Un approdo di tavole su pali davanti alla sua casa, per le barche della famiglia, in acqua o tirate in secco accanto. Il numero e la larghezza delle tavole sono indicativi.',
    plotPattern: {
      garden: 'Le aiuole illustrano la coltivazione dell’orto. La distanza e l’orientamento sono ignoti. L’intreccio del graticcio è indicativo.',
      vineyard: 'I filari illustrano la vigna. La distanza e l’orientamento sono ignoti.',
      pen: 'Il terreno calpestato suggerisce l’uso del recinto. Non indica il numero di animali. La distanza fra i pali è indicativa.',
    },
    high: 'Nascosto nello scenario di acqua alta, in cui il modello del terreno vi mostra una barena.',
    count: (g, n) => g.on_bank ? `Disegnate ${g.stalls} bancarelle lignee su ${g.stalls_target}, affiancate in una sola fila sulla riva del canale, rivolte verso l’acqua.` :
      g.stalls_target ? `Disegnate ${g.stalls} bancarelle lignee su ${g.stalls_target}, in file nell’isolato del mercato di ${n(g.extent_ha)} ha, ` +
      `coperto per il ${n(g.roofed_share_pct)}%; il resto è terreno aperto da mercato.` :
      !g.households_target ? `${g.buildings === 1 ? 'Disegnata una capanna' : `Disegnate ${g.buildings} capanne`} da lavoro su ${g.buildings_target} accanto all’area di ` +
      `bonifica datata, su ${n(g.extent_ha)} ha di terreno solido (obiettivo ${n(g.extent_target_ha)} ha).` :
      `${g.households === 1 ? 'Disegnato un nucleo familiare' : `Disegnati ${g.households} nuclei familiari`} su ${g.households_target} (valore di lavoro ${g.households_target}, intervallo ` +
      `${g.households_range[0]}–${g.households_range[1]}), in ${g.buildings === 1 ? 'un edificio' : `${g.buildings} edifici`} su ${g.buildings_target}` +
      (g.huts ? `, di cui ${g.huts} capanne da lavoro` : '') + `, con ${g.landings} ${g.landings === 1 ? 'approdo' : 'approdi'}. ` +
      `L’abitato occupa ${n(g.extent_ha)} ha di terreno solido (obiettivo ${n(g.extent_target_ha)} ha), con ${n(g.density_per_ha)} nuclei per ha ` +
      `(superficie coperta ${n(g.roofed_share_pct)}%).`,
    shortfall: 'Il terreno solido del modello vicino al nucleo non ne accoglie di più, perciò ne sono disegnati meno. Nessuno sorge in acqua o in barena.',
    narrow: (g, n) => `Le case occupano meno dell’intervallo di ${n(g.extent_range_ha[0])}–${n(g.extent_range_ha[1])} ha, perché il modello del terreno ` +
      'non ha altro terreno solido vicino al nucleo; sorgono quindi più fitte.',
    unplaced: count => count === 1 ? 'Una tettoia non ha trovato posto vicino alla sua casa e non è disegnata.'
      : `${count} tettoie non hanno trovato posto vicino alle loro case e non sono disegnate.`,
    inland: count => `${count} ${count === 1 ? 'edificio sorge' : 'edifici sorgono'} in file a più di 30 m da una riva del modello, perché il terreno vi disegna troppo poca riva.`,
    plannedInland: count => `${count} ${count === 1 ? 'edificio sorge' : 'edifici sorgono'} nelle file interne pianificate, a più di 30 m da una riva del modello.`,
    marsh: count => `${count} ${count === 1 ? 'edificio è rivolto' : 'edifici sono rivolti'} verso un margine di barena anziché verso l’acqua aperta.`,
    hidden: count => `${count} ${count === 1 ? 'edificio è nascosto' : 'edifici sono nascosti'} con l’acqua alta.`,
    groupLink: 'Scheda dell’abitato', countHeading: 'Numero ed estensione',
    items: {
      boat: 'Barca ormeggiata congetturale', 'boat-drawn-up': 'Barca congetturale tirata in secco sulla barena',
      'boat-under-way': 'Barca in navigazione congetturale', ship: 'Nave congetturale',
      fence: 'Chiusura da pesca in canne congetturale', garden: 'Orto congetturale', vineyard: 'Vigna cinta da muro congetturale',
      pen: 'Recinto per animali congetturale', 'bank-garden': 'Orto congetturale', 'bank-pen': 'Recinto per animali congetturale',
    },
    craft: { logboat: 'Piroga monossile', 'plank-boat': 'Barca a fondo piatto in tavole', coaster: 'Piccola nave da cabotaggio', 'merchant-ship': 'Nave mercantile' },
    describeItem: (f, n, name) => ({
      boat: `${name}, ${n(f.length)} × ${n(f.beam)} m, con ${n(f.height)} m di bordo libero, ormeggiata all’approdo di una casa congetturale.`,
      'boat-drawn-up': `${name}, ${n(f.length)} × ${n(f.beam)} m, con ${n(f.height)} m di bordo libero, tirata in secco sulla barena ` +
        'accanto all’approdo di una casa congetturale.',
      'boat-under-way': `${name}, ${n(f.length)} × ${n(f.beam)} m, con ${n(f.height)} m di bordo libero.`,
      ship: `${name}, ${n(f.length)} × ${n(f.beam)} m, con ${n(f.height)} m di bordo libero e un albero di ${n(f.mast)} m con l’antenna inclinata nel senso della lunghezza. Nessuna vela è spiegata. ` +
        'I due timoni laterali sono dedotti dal confronto con navi bizantine (C); le loro dimensioni e la posizione sono congetturali (D).',
      fence: `Canne infisse diritte e fitte in un tratto rettilineo di ${n(f.length)} m, alte ${n(f.height)} m sopra l’acqua.`,
      garden: `${n(f.width)} × ${n(f.length)} m dietro la sua casa, entro un graticcio di vimini alto ${n(f.height)} m.`,
      vineyard: `${n(f.width)} × ${n(f.length)} m, entro un muro alto ${n(f.height)} m.`,
      pen: `${n(f.width)} × ${n(f.length)} m dietro la sua casa, entro un recinto di pali alto ${n(f.height)} m.`,
      'bank-garden': `${n(f.width)} × ${n(f.length)} m su una riva senza case, entro un graticcio di vimini alto ${n(f.height)} m.`,
      'bank-pen': `${n(f.width)} × ${n(f.length)} m su una riva senza case, entro un recinto di pali alto ${n(f.height)} m.`,
    })[f.item],
    highItem: 'Nascosto nello scenario di acqua alta insieme alla sua casa, il cui terreno il modello mostra allora come barena.',
    itemCount: (item, g, w) => {
      // Disegnata, disegnato, disegnate or disegnati, agreeing with the count drawn.
      const of = (count, target, one, many, feminine) => `${count === 1 ? (feminine ? 'Disegnata' : 'Disegnato') : (feminine ? 'Disegnate' : 'Disegnati')} ` +
        `${count} ${count === 1 ? one : many} su ${target}`
      return {
        boat: `${of(g.boats, g.boats_target, 'barca', 'barche', true)} agli approdi di questo abitato.`,
        'boat-under-way': `${of(w.underWay.placed, w.underWay.target, 'barca in navigazione', 'barche in navigazione', true)} in questa edizione ` +
          `(intervallo ${w.underWay.range[0]}–${w.underWay.range[1]}), di cui ${g.under_way} più vicine a questo abitato.`,
        ship: `${of(w.ships.placed, w.ships.target, 'nave', 'navi', true)} in questa edizione (intervallo ${w.shipsRange[0]}–${w.shipsRange[1]}), ` +
          `di cui ${g.ships} presso questo abitato.`,
        fence: `${of(g.fences, g.fences_target, 'chiusura da pesca in canne', 'chiusure da pesca in canne', true)} vicino a questo abitato.`,
        garden: `${of(g.gardens, g.gardens_target, 'orto', 'orti', false)} in questo abitato.`,
        vineyard: `${of(g.vineyards, g.vineyards_target, 'vigna cinta da muro', 'vigne cinte da muro', true)} in questo abitato.`,
        pen: `${of(g.pens, g.pens_target, 'recinto per animali', 'recinti per animali', false)} in questo abitato.`,
      }[item]
    },
    itemShortfall: {
      boat: 'Le altre non trovano posto agli approdi: ognuno ne accoglie al massimo due, su acqua libera o barena accanto, nel modello del terreno.',
      ship: 'I canali profondi vicino all’abitato non ne accolgono altre lontano da rive, approdi e barche.',
      fence: 'Le velme vicino all’abitato non ne accolgono altre lontano da canali, approdi e barche.',
      garden: 'Il terreno solido dell’abitato non ne accoglie altri dietro le case.',
      vineyard: 'Il terreno solido dell’abitato non ne accoglie altre dietro le case.',
      pen: 'Il terreno solido dell’abitato non ne accoglie altri dietro le case.',
    },
    water: g => {
      const parts = [[g.boats, 'barca agli approdi', 'barche agli approdi'], [g.ships, 'nave', 'navi'],
        [g.under_way, 'barca in navigazione nei pressi', 'barche in navigazione nei pressi'],
        [g.fences, 'chiusura da pesca in canne', 'chiusure da pesca in canne'], [g.gardens, 'orto', 'orti'],
        [g.vineyards, 'vigna cinta da muro', 'vigne cinte da muro'], [g.pens, 'recinto per animali', 'recinti per animali']]
        .filter(([count]) => count).map(([count, one, many]) => `${count} ${count === 1 ? one : many}`)
      return parts.length ? `Con le case: ${parts.slice(0, -1).join(', ')}${parts.length > 1 ? ' e ' : ''}${parts.at(-1)}.` : ''
    },
  },
}

/** The count section of a conjectural boat, ship, fence, garden, vineyard or pen: its kind's count at the nucleus or in the edition. */
function itemCount(f, g, blocks, t) {
  const item = f.item
  const short = { boat: g.boats < g.boats_target, ship: g.ships < g.ships_target, fence: g.fences < g.fences_target,
    garden: g.gardens < g.gardens_target, vineyard: g.vineyards < g.vineyards_target, pen: g.pens < g.pens_target }[item]
  return `<h4>${h(t.countHeading)}</h4><p>${h(t.itemCount(item, g, blocks.summary.waterAndYards))}</p>
    ${short ? `<p>${h(t.itemShortfall[item])}</p>` : ''}`
}

/** The record of a conjectural house, shed, landing, boat, ship, fish fence, garden, vineyard, pen or settlement from
 * c. 700 to c. 1160, with its nucleus's count and grades. */
function settlementCard(f, blocks, era, locale) {
  const t = settlementWords[locale]
  const rt = reviewWords(locale)
  const isGroup = f.kind === 'block-group'
  const g = isGroup ? f : blocks.groups.get(f.block_id)?.properties
  const profile = blocks.profiles[f.setting]
  const landing = f.kind === 'landing'
  // Boats, fences, gardens and pens share their grades, reasoning and sources across the nuclei.
  const item = f.item ? blocks.waterYards[f.item] : undefined
  // A house a deed records takes the deed's grades, reasoning and sources.
  const fixed = f.fixed ? profile.fixed[f.fixed] : undefined
  const grades = item?.grades ?? fixed?.grades ?? (landing ? profile.landingGrades : profile.grades)
  const reasoning = item?.reasoning ?? (fixed ? { ...profile.reasoning, ...fixed.reasoning } : landing ? profile.landingReasoning : profile.reasoning)
  const n = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format
  const material = key => blockMaterials[key][locale]
  // A boat at a landing that faces marsh lies drawn up on the marsh rather than moored.
  const itemKind = f.drawn_up ? 'boat-drawn-up' : f.item
  const title = isGroup ? t.group : item ? t.items[itemKind] : landing ? t.landing : t[f.building]
  const sourceIds = item ? item.sources : [...new Set([...Object.values(profile.sources).flat(), ...(fixed?.sources ?? [])])]
  const water = isGroup ? t.water(g) : ''
  return `<div class="review-panel"><h2>${h(rt.record)}</h2><section>
    <h3 tabindex="-1">${h(title)} · ${h(profile.label[locale])}</h3>
    <p>${h(era.label)}</p>
    ${f.kind === 'roof-unit' ? `<p>${h(t.describe(n(f.width), n(f.length), f.storeys, n(f.height), material(f.roof), f.pitch, material(f.wall)))}</p>` : ''}
    ${item ? `<p>${h(t.describeItem({ ...f, item: itemKind }, n, t.craft[f.boat]))}</p>` : ''}
    ${landing ? `<p>${h(t.landingNote)}</p>` : ''}
    ${f.kind === 'open-plot' && t.plotPattern[f.use] ? `<p>${h(t.plotPattern[f.use])}</p>` : ''}
    ${f.marsh_at_high && !isGroup ? `<p>${h(item && f.kind !== 'open-plot' ? t.highItem : t.high)}</p>` : ''}
    <p>${h((item?.note ?? profile.note)[locale])}</p>
    ${g && item ? itemCount(f, g, blocks, t) : g ? `<h4>${h(t.countHeading)}</h4><p>${h(t.count(g, n))}</p>
      ${g.households < g.households_target || (!g.households_target && g.buildings < g.buildings_target) ? `<p>${h(t.shortfall)}</p>`
        : g.buildings < g.buildings_target ? `<p>${h(t.unplaced(g.buildings_target - g.buildings))}</p>` : ''}
      ${g.households_target && g.extent_range_ha && g.extent_ha < g.extent_range_ha[0] ? `<p>${h(t.narrow(g, n))}</p>` : ''}
      ${g.inland ? `<p>${h((g.planned_rows ? t.plannedInland : t.inland)(g.inland))}</p>` : ''}${g.facing_marsh ? `<p>${h(t.marsh(g.facing_marsh))}</p>` : ''}
      ${g.marsh_at_high ? `<p>${h(t.hidden(g.marsh_at_high))}</p>` : ''}${water ? `<p>${h(water)}</p>` : ''}` : ''}
    <p class="record-id">${h(era.id)} / ${h(f.id)}</p>
    ${!isGroup && g ? `<button type="button" class="notes" data-early-block="${h(g.id)}">${h(t.groupLink)}</button>` : ''}
    <h4>${h(blockWords[locale].reasoning)}</h4>
    <dl class="attribute-grades">${evidenceAttributes.map(attribute => `<div><dt>${h(attributeName(attribute, locale))}</dt><dd><b>${
      h(grades[attribute] === 'N' ? rt.notApplicable : grades[attribute])}</b>${grades[attribute] === 'N' ? '' : ` · ${h(reasoning[attribute][locale])}`}</dd></div>`).join('')}</dl>
    <h4>${h(rt.sources)}</h4>${sourceList(sourceIds.map(key => blocks.sources[key]).filter(Boolean), locale)}</section></div>`
}

/** The record of a house, open plot, block group, church, palace or canal reach in the c. 1200 and c. 1346 block groups,
 * or of a conjectural house of c. 700 or c. 840. */
export function earlyBlockCard(id, era, locale) {
  const t = blockWords[locale]
  const rt = reviewWords(locale)
  const blocks = earlyBlocksFor(era.id)
  const record = blocks?.records.get(id)
  if (!record) return `<div class="review-panel"><h2>${h(rt.record)}</h2><p>${h(t.unavailable)}</p></div>`
  const f = record.properties
  if (f.conjectural) return settlementCard(f, blocks, era, locale)
  if (f.kind === 'landmark-part') return landmarkCard(f, blocks, era, locale)
  if (f.kind === 'canal') return canalCard(f, blocks, era, locale)
  const isGroup = f.kind === 'block-group'
  const g = blocks.groups.get(isGroup ? f.id : f.block_id)?.properties
  // A group's evidence is that of its houses and open plots, setting by setting.
  const members = isGroup ? blocks.parts.filter(({ properties }) => properties.block_id === f.id).map(({ properties }) => properties) : [f]
  const entries = []
  for (const member of members) {
    const plot = member.kind === 'open-plot'
    const documented = plot && member.documented ? blocks.documented[member.documented] : undefined
    const entry = entries.find(item => item.setting === member.setting && item.plot === plot && item.documented === documented)
    if (entry) entry.count++
    else entries.push({ setting: member.setting, plot, documented, count: 1, ...blockEvidence(blocks.profiles[member.setting], plot, documented) })
  }
  const label = entry => [blocks.profiles[entry.setting].label[locale], entry.plot ? t.plots : t.houses,
    entry.documented?.label[locale]].filter(Boolean).join(' · ')
  const grades = Object.fromEntries(evidenceAttributes.map(attribute => {
    const values = entries.map(entry => entry.grades[attribute]).filter(grade => grade !== 'N')
    return [attribute, values.length ? values.reduce((worst, grade) => gradeOrder.indexOf(grade) > gradeOrder.indexOf(worst) ? grade : worst) : 'N']
  }))
  const reasons = attribute => {
    const applicable = entries.filter(entry => entry.grades[attribute] !== 'N')
    const texts = [...new Set(applicable.map(entry => entry.reasoning[attribute][locale]))]
    if (texts.length === 1) return h(texts[0])
    return applicable.map(entry => `<br>${h(label(entry))}: ${h(entry.reasoning[attribute][locale])}`).join('')
  }
  const settings = [...new Set(entries.map(entry => entry.setting))]
  const title = isGroup ? t.group : f.kind === 'open-plot' ? t.plot : t.unit
  const material = key => blockMaterials[key][locale]
  const sourceIds = [...new Set([...settings.flatMap(setting => Object.values(blocks.profiles[setting].sources).flat()),
    ...(members.some(member => member.events?.length) || g?.events?.length ? ['citywide-dated-events', 'osm-maddalena'] : [])])]
  const documented = [...new Set(members.map(member => member.documented).filter(Boolean))].map(key => blocks.documented[key])
  return `<div class="review-panel"><h2>${h(rt.record)}</h2><section>
    <h3 tabindex="-1">${h(title)}${settings.length === 1 ? ` · ${h(blocks.profiles[settings[0]].label[locale])}` : ''}</h3>
    <p>${h(era.label)}</p>
    ${f.kind === 'roof-unit' ? `<p>${h(t.describe(material(f.wall), material(f.roof), f.storeys,
      new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(f.height)))}</p>` : ''}
    ${f.kind === 'roof-unit' && f.base ? `<p>${h(t.passage)}</p>` : ''}
    ${f.kind === 'open-plot' ? `<p>${h(t.plotNote)}</p>` : ''}
    ${g ? `<p>${h(t.groupNote(g.units, g.open_plots, g.storeys[0], g.storeys[1], g.block_1500, g.traces))}</p>` : ''}
    ${isGroup ? `<ul>${settings.map(setting => `<li>${h(t.breakdown(blocks.profiles[setting].label[locale],
      entries.find(entry => entry.setting === setting && !entry.plot)?.count ?? 0,
      entries.find(entry => entry.setting === setting && entry.plot)?.count ?? 0))}</li>`).join('')}</ul>` : ''}
    ${documented.map(note => `<p>${h(note[locale])}</p>`).join('')}
    ${settings.map(setting => `<p>${h(blocks.profiles[setting].note[locale])}</p>`).join('')}
    <p class="record-id">${h(era.id)} / ${h(id)}</p>
    ${!isGroup && g ? `<button type="button" class="notes" data-early-block="${h(g.id)}">${h(t.groupLink)}</button>` : ''}
    ${g?.absorbs?.length ? `<p>${h(t.replaces)}: ${g.absorbs.map(absorbed =>
      `<button type="button" class="notes" data-review-feature="${h(absorbed)}">${h(earlySiteRecord(absorbed, era.id)?.properties.label[locale] ?? absorbed)}</button>`).join(' ')}</p>` : ''}
    <h4>${h(t.reasoning)}</h4>
    <dl class="attribute-grades">${evidenceAttributes.map(attribute => `<div><dt>${h(attributeName(attribute, locale))}</dt><dd><b>${
      h(grades[attribute] === 'N' ? rt.notApplicable : grades[attribute])}</b>${grades[attribute] === 'N' ? '' : ` · ${reasons(attribute)}`}</dd></div>`).join('')}</dl>
    <h4>${h(rt.sources)}</h4>${sourceList(sourceIds.map(key => blocks.sources[key]).filter(Boolean), locale)}</section></div>`
}

export function earlyLandscapeCard(id, era, { water, terrainReference }, locale) {
  const t = copy[locale].early
  const terrainId = terrainReference ? '1500' : era.id
  const feature = id ? earlyLandscape(terrainId, water).features.find(f => f.properties.id === id)?.properties : undefined
  const rialtoSite = feature && terrainId === 'c1200' && rialtoTerrainPairs.find(pair => pair.terrainId === id)
  const rivoalto1200 = terrainId === 'c1200' && feature?.zone === 'rivoalto-south'
  const rivoalto421 = feature && isRivoalto421Terrain(terrainId, feature.zone)
  const sources = feature?.sourceIds.map(key => rivoalto421 && key === 'cassiodorus'
    ? { ...earlyLandscapeSources[key], note: t.rivoalto421.cassiodorus }
    : earlyLandscapeSources[key]).filter(Boolean) || []
  const classLabel = feature?.zone === 'adriatic'
    ? (locale === 'en' ? 'Open sea' : 'Mare aperto')
    : feature?.zone === 'lagoon' && feature.classification === 'channel'
    ? (locale === 'en' ? 'Open lagoon water' : 'Acque aperte della laguna')
    : t.landscapeKinds[feature?.classification]
  const terrainClass = feature && [classLabel, feature.uncertain && t.landscapeKinds.uncertain]
    .filter(Boolean).join(' · ')
  const number = new Intl.NumberFormat(locale, { minimumFractionDigits: 2 })
  return `<div class="review-panel"><h2${rialtoSite ? ' tabindex="-1"' : ''}>${h(terrainReference ? t.terrainReference : feature?.label[locale] || t.landscape)}</h2>
    <p>${h(terrainReference ? terrainId : era.label)} · ${h(t.waterOptions[water])} · ${number.format(earlySeaLevels[terrainId][water])} m ZMPS</p>
    ${terrainReference ? `<p>${h(t.terrainNote)}</p>` : ''}
    ${terrainReference && feature ? `<h3>${h(feature.label[locale])}</h3>` : ''}
    ${feature ? `<p>${h(terrainClass)}</p>` : ''}
    ${feature && (terrainId === 'c1200' || isRivoalto540Terrain(terrainId, feature.zone) ||
      (terrainId === 'c1346' && feature.note)) ? `<p class="record-id">${h(feature.id)}</p>` : ''}
    ${rialtoSite ? `<p>${h(rialtoSite.levelLabel[locale])} · ${number.format(feature.surfaceM)} m ZMPS</p>
      <button type="button" class="notes" data-review-feature="${h(rialtoSite.siteId)}">${locale === 'it' ? 'Scheda del sito' : 'Site record'}</button>` : ''}
    ${rivoalto1200 ? `<p>${locale === 'it'
      ? 'I limiti delle celle e le quote appartengono al modello. Il grado C della data indica l’attribuzione generale al 1200 circa. I tempi di emersione, consolidamento e bonifica delle singole celle restano incerti.'
      : 'Cell boundaries and elevations belong to the model. Date grade C refers to the broad c. 1200 assignment. The timing of emergence, consolidation and reclamation of individual cells remains uncertain.'}</p>` : ''}
    ${feature?.note ? `<p>${h(feature.note[locale])}</p>` : ''}
    ${rivoalto421 ? `<p>${h(t.rivoalto421.terrainDate)}</p>
      ${feature.grades.position === 'D' ? `<p>${h(t.rivoalto421.channel)}</p>` : ''}
      ${rivoalto421Notes(locale)}` : ''}
    ${feature ? `${gradesList(feature.grades, locale)}${sourceList(sources, locale)}` : ''}
    ${terrainReference && !feature ? `<h3>${h(t.terrainSources)}</h3>
      ${sourceList(['woodcut1500', 'sabbadino1546', 'sabbadino1556', 'sabbadino1557', 'zendrini-ports']
        .map(key => earlyLandscapeSources[key]).filter(Boolean), locale)}` : ''}
    ${waterEvidence(terrainId, locale)}</div>`
}

export function earlyReview(era, state, locale, featureId = '') {
  const t = copy[locale].early
  const rt = reviewWords(locale)
  const features = earlySiteFeatures(era.id, state.reading, alternativeReading(era.id, state)).features
  const rows = earlyReviewRows.filter(row => row.eraId === era.id)
  return `<div class="review-panel"><h2>${h(rt.title)}</h2><p>${h(era.label)} · ${h(era.title)}</p>
    ${layerChips([['', t.landscape], ...evidenceAttributes.map(attr => /** @type {[string, string]} */ ([attr, attributeName(attr, locale)]))],
      state.inspection ?? '', locale)}
    <details><summary>${h(rt.legend)}</summary><p class="grade-legend">${gradeLegend(locale)}</p><p>${h(rt.gradingNote)}</p></details>
    ${era.id === 'c840' ? `<p>${h(t.readingNote)} <b>${h(readingLabel(state.reading))}</b></p>` : ''}
    <h3>${h(t.features)}</h3>
    <label>${h(t.chooseFeature)}<select id="early-feature" data-early-feature>
      ${option('', '—', featureId)}
      ${features.map(({ properties: f }) => option(f.id, f.label[locale], featureId)).join('')}
      ${earlySiteFeatures(era.id, state.reading, state.arcades ?? '', { absorbed: true }).features.map(({ properties: f }) =>
        option(f.id, `${f.label[locale]} · ${blockWords[locale].replacedOption}`, featureId)).join('')}</select></label>
    <div id="early-feature-record" aria-live="polite">${earlyFeatureCard(featureId, era.id, state.reading, locale, alternativeReading(era.id, state), state.inscription)}</div>
    <details data-early-landmarks><summary>${h(t.landmarkHistory)} · ${h(era.label)}</summary>
      ${earlyLandmarksForEra(era.id).map(row => `<section data-landmark-id="${h(row.siteId)}">
        <h4>${h(places.find(place => place.id === row.siteId).name)}</h4>
        <p><b>${h(row.label[locale])}</b></p><p>${h(row.note[locale])}</p>
        ${sourceList(row.sources, locale)}</section>`).join('')}</details>
    <details data-early-coverage><summary>${h(t.coverage)} · ${h(era.label)}</summary>
      <p><a href="${h(releasePath('/reviews/coverage.json'))}" download>${h(t.inventory)}</a></p>
      <p><a href="${h(releasePath('/reviews/early-coverage.json'))}" download>${h(t.earlyInventory)}</a></p>
      <p><a href="${h(releasePath('/reviews/early-polygon-audit.json'))}" download>${h(era.year <= 840 ? t.polygonAudit : t.terrainAudit)}</a></p>
      ${rows.map(row => `<section data-area-id="${h(row.areaId)}"><h4>${h(row.name[locale])}</h4>
        <h5>${h(t.limits)}</h5>${row.gaps.map(gap => `<p>${h(gap[locale])}</p>`).join('')}
        ${row.releaseNotes ? `<h5>${locale === 'it' ? 'Edizione attuale' : 'Current release'}</h5>
          ${row.releaseNotes.map(note => `<p>${h(note[locale])}</p>`).join('')}` : ''}
        ${areaReviewNotes(row.review, locale, { showNotes: !row.releaseNotes, key: row.areaId + '/' + row.eraId })}
        <details><summary>${h(rt.sources)}</summary>${sourceList(row.citations, locale)}</details></section>`).join('')}</details>
    ${era.id === pact.era ? pactRegister(locale) : ''}
  </div>`
}
