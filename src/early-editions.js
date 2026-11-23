const bi = (en, it) => ({ en, it })
const citation = (en, it, url) => ({ title: bi(en, it), url })
const sources = {
  legend: citation('Treccani · The foundation tradition', 'Treccani · La tradizione della fondazione', 'https://www.treccani.it/enciclopedia/le-rappresentazioni-della-comunita_(Storia-di-Venezia)/'),
  daCanal: citation('Martino da Canal · Les Estoires de Venise · Polidori, p. 274', 'Martino da Canal · Les Estoires de Venise · Polidori, p. 274', 'https://archive.org/details/archiviostorico04patrgoog/page/274/mode/1up'),
  dondi: citation('Treccani · Jacopo Dondi’s account', 'Treccani · Il racconto di Jacopo Dondi', 'https://www.treccani.it/enciclopedia/iacopo-dondi-dall-orologio_(Dizionario-Biografico)/'),
  altinum: citation('Ninfo et al. · Aerial survey of Altinum', 'Ninfo et al. · Rilievo aereo di Altino', 'https://doi.org/10.1126/science.1174206'),
  cassiodorus: citation('Cassiodorus · Variae XII.24', 'Cassiodoro · Variae XII.24', 'https://fontesistrie.eu/537_CV3'),
  foscari: citation('Meadows et al. · Early medieval structures at Ca’ Foscari', 'Meadows et al. · Strutture altomedievali a Ca’ Foscari', 'https://www.cambridge.org/core/journals/radiocarbon/article/keeping-the-sea-out-early-medieval-structures-at-ca-foscari-university-venice-italy/59429AB2E224C33B266885BADE535B6D'),
  sanMarco: citation('Ammerman et al. · Excavations beneath San Marco', 'Ammerman et al. · Scavi sotto San Marco', 'https://doi.org/10.15184/aqy.2017.164'),
  pact: citation('Pactum Lotharii · 840', 'Pactum Lotharii · 840', 'https://fontesistrie.eu/840_PL'),
  olivolo: citation('Gelichi, Ferri and Moine · Archaeology of early Venice', 'Gelichi, Ferri e Moine · Archeologia delle origini di Venezia', 'https://iris.unive.it/bitstream/10278/3699379/1/Sauro%20Gelichi,%20Margherita%20Ferri,%20Cecilia%20Moine_SCISAM_8%20(2).pdf'),
  northSites: citation('Cadamuro, Cianciosi and Negrelli · Jesolo and Cittanova', 'Cadamuro, Cianciosi e Negrelli · Jesolo e Cittanova', 'https://www.rmoa.unina.it/3167/1/472-1645-2-PB.pdf'),
  ilario: citation('Documenti Veneziani · 819 donation to Sant’Ilario', 'Documenti Veneziani · Donazione a Sant’Ilario del 819', 'https://saame.it/fonte/documenti-veneziani-venezia-2/'),
  torcello: citation('Gelichi and Moine · Northern lagoon archaeology', 'Gelichi e Moine · Archeologia della laguna settentrionale', 'https://www.insegnadelgiglio.it/wp-content/uploads/2012/12/archeologia-medievale-XXXIX-anteprima.pdf'),
  coast: citation('Beltrame et al. · Northern lagoon survey', 'Beltrame et al. · Indagini nella laguna settentrionale', 'https://doi.org/10.1002/arp.70004'),
  palaeogeography: citation('Fontana et al. · Lagoon palaeogeography', 'Fontana et al. · Paleogeografia lagunare', 'https://doi.org/10.1016/j.quaint.2016.12.038'),
  metamauco: citation('Calaon · Archaeology of Metamauco', 'Calaon · Archeologia di Metamauco', 'https://ateneoveneto.org/wp-content/uploads/2022/01/TRASCRIZIONE-LEZIONE-CALAON.pdf'),
  rivers: citation('D’Alpaos · Evolution of the Venetian lagoon', 'D’Alpaos · Evoluzione della laguna di Venezia', 'https://www.comune.venezia.it/sites/default/files/publicCPSM2/pubblicazioni/D_Alpaos_ICPSM_L_evoluzione_morfologica_della_laguna_di_Venezia_2010.pdf'),
  dorigo: citation('Dorigo · Medieval buildings and documentary evidence', 'Dorigo · Edifici medievali e fonti documentarie', 'https://www.treccani.it/enciclopedia/le-espressioni-d-arte-gli-edifici_(Storia-di-Venezia)/'),
  paolino: citation('Biblioteca Marciana · Fra Paolino’s plan', 'Biblioteca Marciana · Pianta di fra Paolino', 'https://cultura.gov.it/evento/rappresentare-il-mondo-ai-tempi-di-marco-polo-tesori-cartografici-dal-vaticano-a-confronto-con-fra-mauro'),
  citta: citation('Schulz · The early topography of Venice', 'Schulz · La topografia delle origini di Venezia', 'https://www.cini.it/wp-content/uploads/2011/09/201003101300-1.pdf'),
}

const noPicture = bi('Reconstructed from archaeology. No picture survives.', 'Ricostruzione basata sull’archeologia. Non si conserva alcuna veduta.')
const noSurvey = bi('No survey survives from this date.', 'Non si conserva alcun rilievo di questa data.')
const citeOnly = bi('Source link only. Reproduction rights are unconfirmed.', 'Solo collegamento alla fonte. Diritti di riproduzione da verificare.')
const editionData = [
  {
    id: '421', year: 421, label: bi('421 · legendary', '421 · data leggendaria'),
    title: bi('The lagoon before Venice', 'La laguna prima di Venezia'), source: sources.legend,
    depiction: bi('The scene depicts Altinum, working sites in the northern lagoon and tidal ground at Rialto in the early fifth century. The foundation passage in Martino da Canal’s 13th-century chronicle gives only the year 421. Jacopo Dondi’s 14th-century account attributes the founding to three Paduan consuls at Rialto on 25 March 421. A later tradition names San Giacomo di Rialto as the first church. The earliest certain reference to the church dates to 1152.',
      'La scena mostra Altino, i siti di lavoro nella laguna settentrionale e i terreni soggetti alle maree a Rialto all’inizio del V secolo. Nel passo sulla fondazione della sua cronaca duecentesca, Martino da Canal indica soltanto l’anno 421. Nel Trecento Jacopo Dondi attribuisce la fondazione a tre consoli padovani a Rialto il 25 marzo 421. Una tradizione successiva indica San Giacomo di Rialto come prima chiesa. La prima attestazione certa della chiesa risale al 1152.'),
    accuracy: noPicture, citations: [sources.legend, sources.daCanal, sources.dondi, sources.altinum, sources.coast, sources.palaeogeography],
  },
  {
    id: 'c540', year: 540, label: bi('c. 540', '540 circa'),
    title: bi('Ports and tidal banks', 'Porti e rive soggette alle maree'), source: sources.cassiodorus,
    depiction: bi('Altinum remains occupied and Torcello develops a port quarter. In 537–538 Cassiodorus ordered maritime tribunes to carry wine, oil and grain from Istria to Ravenna. His description of dwellings in a tidal landscape provides regional context. Their location and whether any shipment passed through the Venetian Lagoon remain uncertain.',
      'Altino rimane abitata e a Torcello si sviluppa un quartiere portuale. Nel 537–538 Cassiodoro ordinò ai tribuni marittimi di trasportare vino, olio e grano dall’Istria a Ravenna. La sua descrizione di abitazioni in un ambiente di marea offre un quadro regionale. L’ubicazione delle abitazioni e l’eventuale passaggio dei carichi nella laguna veneta restano da accertare.'),
    accuracy: noPicture, citations: [sources.cassiodorus, sources.altinum, sources.torcello],
  },
  {
    id: 'c700', year: 700, label: bi('c. 700', '700 circa'),
    title: bi('Reclaiming ground at Rivoalto', 'Le colmate di Rivoalto'), source: sources.foscari,
    depiction: bi('Excavated timber and wattle structures show local reclamation. They establish dates at individual sites.',
      'Le strutture in legno e graticcio rinvenute negli scavi documentano colmate locali. Le datazioni riguardano i singoli siti.'),
    accuracy: noPicture, citations: [sources.foscari, sources.torcello, sources.palaeogeography],
  },
  {
    id: 'c840', year: 840, label: bi('c. 840', '840 circa'),
    title: bi('The ducal seat at Rivoalto', 'La sede ducale a Rivoalto'), source: sources.pact,
    depiction: bi('The 840 pact names Rivoalto and Olivolo. The plans and elevations of the first ducal complex and church of San Marco remain provisional.',
      'Il patto dell’840 nomina Rivoalto e Olivolo. Piante e alzati del primo complesso ducale e della prima chiesa di San Marco restano provvisori.'),
    accuracy: noPicture, citations: [sources.sanMarco, sources.pact, sources.foscari, sources.metamauco, sources.ilario],
  },
  {
    id: 'c1200', year: 1200, label: bi('c. 1200', '1200 circa'),
    title: bi('The Romanesque city', 'La città romanica'), source: sources.dorigo,
    depiction: bi('Deeds and surviving fabric help locate Ziani’s enlarged Piazza, the Rialto market and the settled waterfronts.',
      'Gli atti e le strutture superstiti aiutano a localizzare la piazza ampliata da Ziani, il mercato di Rialto e le rive abitate.'),
    accuracy: noSurvey, citations: [sources.dorigo, sources.citta, sources.rivers],
  },
  {
    id: 'c1346', year: 1346, label: bi('c. 1346', '1346 circa'),
    title: bi('The Gothic city under construction', 'La città gotica in costruzione'), source: sources.paolino,
    depiction: bi('Fra Paolino’s schematic plan and dated building records guide the medieval scene. The plan’s date and the age of individual details remain debated.',
      'La pianta schematica di fra Paolino e i documenti edilizi datati guidano la scena medievale. La data della pianta e quella dei singoli dettagli restano discusse.'),
    accuracy: noSurvey, citations: [sources.paolino, sources.dorigo, sources.rivers],
  },
]

export const earlyEditionIds = editionData.map(({ id }) => id)

/** @param {'en' | 'it'} locale */
export function earlyEditions(locale = 'en') {
  return editionData.map(({ id, year, label, title, source, depiction, accuracy, citations }) => ({
    id, year, mode: 'early', label: label[locale], title: title[locale],
    credit: source.title[locale], url: source.url, citations,
    rights: citeOnly[locale], rightsIt: citeOnly.it,
    depiction: depiction[locale], depictionIt: depiction.it,
    accuracy: accuracy[locale], accuracyIt: accuracy.it,
  }))
}

const areas = {
  rivoalto: bi('Rivoalto and Olivolo', 'Rivoalto e Olivolo'),
  'northern-lagoon': bi('Northern lagoon', 'Laguna settentrionale'),
  'lido-mainland-edge': bi('Lido and mainland edge', 'Lido e margine di terraferma'),
  cannaregio: bi('Cannaregio', 'Cannaregio'),
  castello: bi('Castello', 'Castello'),
  dorsoduro: bi('Dorsoduro', 'Dorsoduro'),
  'san-marco': bi('San Marco', 'San Marco'),
  'san-polo': bi('San Polo', 'San Polo'),
  'santa-croce': bi('Santa Croce', 'Santa Croce'),
  giudecca: bi('Giudecca', 'Giudecca'),
}

const north = 'northern-lagoon'
const edge = 'lido-mainland-edge'

// The grade covers the historical position implied by the locator.
/** @param {[number, number]} coordinate @param {'site' | 'edge'} type @param {'C' | 'D'} positionGrade */
function place(id, name, aliases, area, coordinate, coordinateSource, type, year, title, text, source, positionGrade = 'C') {
  return {
    id: `early-${id}`, name, aliases, district: areas[area].it, coordinate, coordinateSource, type, positionGrade,
    observations: [{ year, title, text, source: source.title.en, url: source.url }],
  }
}

// The existing ponte-di-rialto place anchors the city centre. Edge labels carry
// their geographic locations, which may fall outside the shared scene extent.
export const earlyPlaces = [
  place('altinum', 'Altinum', ['Altino', 'Roman Altinum'], north, [12.3989, 45.5464], 'https://en.wikipedia.org/wiki/Altinum', 'site', 421,
    bi('The Roman city on the mainland edge', 'La città romana sul margine di terraferma'),
    bi('Aerial survey locates streets, walls, canals and public buildings. Their condition in the fifth century is only partly known.', 'Il rilievo aereo localizza strade, mura, canali ed edifici pubblici. Il loro stato nel V secolo è noto solo in parte.'), sources.altinum),
  place('torcello', 'Torcello', ['Torcèlo'], north, [12.4173, 45.4966], 'https://en.wikipedia.org/wiki/Torcello', 'site', 540,
    bi('The early port quarter', 'Il primo quartiere portuale'),
    bi('The excavated bank and nearby structures document port activity. The extent of the settlement remains uncertain.', 'La riva e le strutture vicine rinvenute negli scavi documentano l’attività portuale. L’estensione dell’abitato resta incerta.'), sources.torcello),
  place('olivolo', 'Olivolo', ['San Pietro di Castello', 'Isola di San Pietro', 'Rivoalto orientale'], 'rivoalto', [12.35986, 45.43454], 'https://www.openstreetmap.org/way/138800730', 'site', 700,
    bi('Occupation at the eastern edge of Rivoalto', 'Occupazione al margine orientale di Rivoalto'),
    bi('The marker uses the present church as an approximate locator. Excavations nearby found timber structures and early masonry. The trench limits and the position of the later documented castle remain unresolved here.', 'Il punto usa la chiesa attuale come riferimento approssimativo. Gli scavi vicini hanno individuato strutture lignee e prime murature. Restano incerti i limiti degli scavi e la posizione del castello documentato più tardi.'), sources.olivolo),
  place('ammiana', 'San Lorenzo di Ammiana', ['Ammiana', 'Motta di San Lorenzo'], north, [12.45, 45.51], 'https://en.wikipedia.org/wiki/Ammiana', 'site', 421,
    bi('Late antique occupation at Ammiana', 'Occupazione tardoantica ad Ammiana'),
    bi('Excavated remains document a villa. This point marks the district approximately.', 'I resti di scavo documentano una villa. Il punto indica la zona in modo approssimativo.'), sources.torcello),
  place('lio-piccolo', 'Lio Piccolo', ['Canale Rigà'], north, [12.4825, 45.4935], sources.coast.url, 'site', 421,
    bi('Working sites along the northern shore', 'Siti di lavoro lungo la riva settentrionale'),
    bi('Survey and excavations document Roman and late antique activity. The locator is approximate and the period shore remains inferred.', 'Indagini e scavi documentano attività romane e tardoantiche. Il punto è approssimativo e la riva dell’epoca è ipotetica.'), sources.coast),
  place('san-francesco-del-deserto', 'San Francesco del Deserto', ['S. Francesco del Deserto'], north, [12.4169, 45.4731], 'https://en.wikipedia.org/wiki/San_Francesco_del_Deserto', 'site', 421,
    bi('Timber bank structures', 'Strutture lignee di sponda'),
    bi('Late antique palisades anchor a local stretch of bank. The evidence leaves the rest of the shore open.', 'Le palizzate tardoantiche localizzano un tratto di sponda. Il resto della riva rimane incerto.'), sources.coast),
  place('murano', 'Murano', ['Muran'], north, [12.3536, 45.4575], 'https://en.wikipedia.org/wiki/Murano', 'site', 700,
    bi('Occupation in the northern lagoon', 'Occupazione nella laguna settentrionale'),
    bi('Local archaeological evidence helps situate early activity. The modern island outline is a locator.', 'I riscontri archeologici locali aiutano a situare le prime attività. Il profilo attuale dell’isola serve da riferimento.'), sources.citta),
  place('malamocco', 'Malamocco', ['Metamauco'], edge, [12.3383, 45.3717], 'https://en.wikipedia.org/wiki/Malamocco', 'site', 840,
    bi('Metamauco remains unlocated', 'Metamauco resta da localizzare'),
    bi('The point marks present-day Malamocco. The 840 pact names Madamauci without locating the older settlement. Calaon reports that excavations at the modern village reached twelfth-century deposits and proposes several sites along the old Brenta as one possible interpretation.', 'Il punto indica l’odierna Malamocco. Il patto dell’840 nomina Madamauci senza localizzare l’abitato più antico. Calaon riferisce che gli scavi nel borgo attuale hanno raggiunto depositi del XII secolo e propone come ipotesi più siti lungo l’antico Brenta.'), sources.metamauco, 'D'),
  place('fusina', 'Fusina', ['Medoacus', 'Brenta'], edge, [12.2567, 45.4192], 'https://it.wikipedia.org/wiki/Fusina', 'site', 840,
    bi('An early landing at the mainland margin', 'Un primo approdo al margine di terraferma'),
    bi('Excavated piles date local activity to the eighth century. The historical river mouth and landing extent remain uncertain.', 'I pali rinvenuti datano l’attività locale all’VIII secolo. La foce storica e l’estensione dell’approdo restano incerte.'), sources.metamauco),
  place('cittanova', 'Cittanova', ['Eraclea', 'Heracliana'], north, [12.6586, 45.6383], 'https://it.wikipedia.org/wiki/Cittanova_(Eraclea)', 'edge', 700,
    bi('Early settlement at the northeastern edge', 'Insediamento antico al margine nord-orientale'),
    bi('This edge label uses the modern village as a reference. Excavations distinguish former fields from the island-like patterns in aerial photographs. The point gives no position for a medieval centre or government building.', 'Questa etichetta marginale usa il borgo attuale come riferimento. Gli scavi distinguono i campi antichi dalle forme simili a isole nelle fotografie aeree. Il punto non localizza un centro medievale o un edificio di governo.'), sources.northSites),
  place('equilo', 'Equilo', ['Jesolo', 'Le Mure'], north, [12.6386, 45.5428], 'https://it.wikipedia.org/wiki/Antiche_Mura', 'edge', 421,
    bi('Late Roman remains at Le Mure', 'Resti tardoromani alle Mure'),
    bi('This edge label points approximately to the excavated district at Le Mure. Fifth-century structures document local activity. The point gives no surveyed position for the trench or the full extent of Equilo.', 'Questa etichetta marginale indica in modo approssimativo la zona degli scavi alle Mure. Le strutture del V secolo documentano attività locali. Il punto non fornisce la posizione rilevata della trincea né l’estensione di Equilo.'), sources.northSites),
  place('sant-ilario', 'Sant’Ilario', ['Abbazia di Sant’Ilario', 'Sant Ilario'], edge, [12.198, 45.417], 'https://it.wikipedia.org/wiki/Abbazia_di_Sant%27Ilario', 'edge', 819,
    bi('The documented chapel of Sant’Ilario', 'La cappella documentata di Sant’Ilario'),
    bi('The May 819 donation names a chapel by the river Una. This edge label marks the approximate area of the later abbey. The chapel’s footprint and exact location remain unresolved.', 'La donazione del maggio 819 nomina una cappella presso il fiume Una. Questa etichetta marginale indica la zona approssimativa dell’abbazia successiva. La sagoma e la posizione esatta della cappella restano incerte.'), sources.ilario),
]

const earlyAreaIds = ['rivoalto', north, edge]
const medievalAreaIds = ['cannaregio', 'castello', 'dorsoduro', 'san-marco', 'san-polo', 'santa-croce', 'giudecca', north, edge]
const areaEvidence = {
  rivoalto: [sources.foscari, sources.sanMarco, sources.olivolo],
  [north]: [sources.altinum, sources.torcello, sources.coast, sources.northSites],
  [edge]: [sources.metamauco, sources.rivers, sources.ilario],
}
const areaGaps = {
  rivoalto: bi('Rialto’s present bridge anchors the view. Locate the dated trenches individually. Early settlement extent and bank levels remain uncertain.', 'Il ponte attuale di Rialto orienta la veduta. Localizzare separatamente le trincee datate. L’estensione dei primi abitati e le quote di sponda restano incerte.'),
  [north]: bi('Check the prehistoric and medieval shore against local cores, excavations and different sea-level datums.', 'Verificare la riva preistorica e medievale con carotaggi locali, scavi e diversi riferimenti altimetrici marini.'),
  [edge]: bi('Confirm river mouths, lagoon inlets and the disputed location of Metamauco.', 'Verificare le foci fluviali, le bocche lagunari e l’ubicazione discussa di Metamauco.'),
  cannaregio: bi('Locate dated canals, parish margins and incomplete built frontages.', 'Localizzare canali datati, confini parrocchiali e fronti edilizi incompleti.'),
  castello: bi('Check Olivolo, the Arsenale limits and the earlier eastern shoreline.', 'Verificare Olivolo, i limiti dell’Arsenale e la linea di riva orientale precedente.'),
  dorsoduro: bi('Compare dated canal banks and monastery sites with surviving fabric.', 'Confrontare le rive datate dei canali e i siti monastici con le strutture superstiti.'),
  'san-marco': bi('Reconcile Piazza phases, palace works and the early shoreline.', 'Conciliare le fasi della piazza, i lavori al palazzo e la linea di riva antica.'),
  'san-polo': bi('Check market frontages, early bridge approaches and the dating of surviving fabric.', 'Verificare i fronti del mercato, i primi approdi del ponte e la datazione delle strutture superstiti.'),
  'santa-croce': bi('Resolve the western settlement edge, canal routes and marsh boundaries.', 'Precisare il margine occidentale dell’abitato, i percorsi dei canali e i limiti palustri.'),
  giudecca: bi('Identify dated settlement and gardens along the medieval bank.', 'Identificare abitati e orti datati lungo la riva medievale.'),
}

export const earlyCoverageRows = editionData.flatMap(({ id: eraId, year, citations, accuracy }) =>
  (year < 1200 ? earlyAreaIds : medievalAreaIds).map(areaId => ({
    areaId, eraId, name: areas[areaId],
    gaps: [areaGaps[areaId], accuracy],
    citations: [...new Set([...(areaEvidence[areaId] ?? [sources.dorigo]), ...citations])],
    review: { archaeology: { status: 'pending', reviewer: null, date: null, record: null } },
  })))
