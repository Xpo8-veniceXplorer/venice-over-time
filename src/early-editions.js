import { areaReview } from './area-review.js'
import { copy } from './copy.js'
import { earlyLandscapeSources, rivoalto540Limit } from './early-landscape-sources.js'

const bi = (en, it) => ({ en, it })
const citation = (en, it, url) => ({ title: bi(en, it), url })
const sources = {
  legend: citation('Treccani · The foundation tradition', 'Treccani · La tradizione della fondazione', 'https://www.treccani.it/enciclopedia/le-rappresentazioni-della-comunita_(Storia-di-Venezia)/'),
  daCanal: citation('Martino da Canal · Les Estoires de Venise · Polidori, p. 274', 'Martino da Canal · Les Estoires de Venise · Polidori, p. 274', 'https://archive.org/details/archiviostorico04patrgoog/page/274/mode/1up'),
  dondi: citation('Treccani · Jacopo Dondi’s account', 'Treccani · Il racconto di Jacopo Dondi', 'https://www.treccani.it/enciclopedia/iacopo-dondi-dall-orologio_(Dizionario-Biografico)/'),
  annals: {
    ...citation('Simonsfeld · Venetian annals', 'Simonsfeld · Annali veneziani', 'https://www.dmgh.de/mgh_ss_14/index.htm#page/1/mode/1up'),
    note: bi('The Metz Annales Veneti (Médiathèque Verlaine, MS 1154, formerly Salis 8, fol. 76v) date the building of the city of Venice to 421 (“cccc xxi … edificatio civitatis venetiarum”), and the Vatican manuscript of the Annales Venetici breves (Vat. lat. 5273, fol. 8r, right column, before the list of doges) also gives 421. Both give the year alone, without 25 March. Which account came first remains open, and a fifth-century witness has yet to be established.',
      'Gli Annales Veneti di Metz (Médiathèque Verlaine, MS 1154, già Salis 8, c. 76v) datano al 421 l’edificazione della città di Venezia («cccc xxi … edificatio civitatis venetiarum»), e anche il manoscritto vaticano degli Annales Venetici breves (Vat. lat. 5273, c. 8r, colonna destra, prima dell’elenco dei dogi) indica il 421. Entrambi riportano soltanto l’anno, senza il 25 marzo. Resta da stabilire quale racconto sia il più antico, e manca un’attestazione accertata del V secolo.'),
  },
  sanGiacomo: {
    ...citation('Veneziamuseo · Marin Sanudo and the reported 1152 testament', 'Veneziamuseo · Marin Sanudo e la menzione del testamento del 1152', 'https://www.veneziamuseo.it/terra/San_Polo/Zuane/zuane_cie_giacometo.htm'),
    note: bi('Marin Sanudo, Diarii, vol. 17, col. 461, January 1514. The same account cites Piero Zusto’s testament of 1152, which names Enrico Navigaioso as parish priest of San Giovanni and San Giacomo at Rialto. The primary testament record awaits verification. Its reported reference concerns the parish. The dates of construction and consecration remain open.',
      'Marin Sanudo, Diarii, vol. 17, col. 461, gennaio 1514. La stessa fonte cita il testamento di Piero Zusto del 1152, che nomina Enrico Navigaioso come parroco di San Giovanni e San Giacomo a Rialto. Il documento originale è ancora da verificare. La menzione riportata riguarda la parrocchia. Le date di costruzione e consacrazione restano incerte.'),
  },
  altinum: citation('Ninfo et al. · Aerial survey of Altinum', 'Ninfo et al. · Rilievo aereo di Altino', 'https://doi.org/10.1126/science.1174206'),
  cassiodorus: citation('Cassiodorus · Variae XII.24', 'Cassiodoro · Variae XII.24', 'https://fontesistrie.eu/537_CV3'),
  dorigoLagoon: citation('Dorigo · The setting of Cassiodorus’s letter, p. 18', 'Dorigo · Il contesto della lettera di Cassiodoro, p. 18', 'https://www.cini.it/wp-content/uploads/2026/10/Studi_Veneziani_ns_33.pdf#page=20'),
  foscari: citation('Meadows et al. · Early medieval structures at Ca’ Foscari', 'Meadows et al. · Strutture altomedievali a Ca’ Foscari', 'https://www.cambridge.org/core/journals/radiocarbon/article/keeping-the-sea-out-early-medieval-structures-at-ca-foscari-university-venice-italy/59429AB2E224C33B266885BADE535B6D'),
  sanMarco: citation('Ammerman et al. · Excavations beneath San Marco', 'Ammerman et al. · Scavi sotto San Marco', 'https://doi.org/10.15184/aqy.2017.164'),
  pact: citation('Pactum Lotharii · 840', 'Pactum Lotharii · 840', 'https://fontesistrie.eu/840_PL'),
  olivolo: citation('Gliozzo, Ferri & Braschi (2025) · Olivolo, pp. 1, 3', 'Gliozzo, Ferri & Braschi (2025) · Olivolo, pp. 1, 3', 'https://doi.org/10.1007/s12520-025-02317-0'),
  olivoloWest: citation('Fozzati & Bortoletto (2022) · Western excavation sector, p. 116', 'Fozzati e Bortoletto (2022) · Settore occidentale dello scavo, p. 116', 'https://ateneoveneto.org/wp-content/uploads/2023/06/Fozzati-Bortoletto.pdf'),
  olivoloForti: citation('Forti · Revised Olivolo sequence, pp. 88–89', 'Forti · Sequenza riveduta di Olivolo, pp. 88–89', 'https://iris.unive.it/bitstream/10278/5108607/2/Tesi_Forti_pdfA.pdf'),
  olivoloMonograph: citation('Dadà & Negrelli (eds.) · Excavation report preview, p. 12', 'Dadà e Negrelli (a cura di) · Anteprima del volume di scavo, p. 12', 'https://www.insegnadelgiglio.it/wp-content/uploads/2026/05/anteprima-MONOARC-162-LIBRO.pdf'),
  olivoloCathedral: citation('SAAME · Will of Bishop Orso (853)', 'SAAME · Testamento del vescovo Orso (853)', 'https://saame.it/fonte/documenti-veneziani-venezia-5/'),
  northSites: citation('Cadamuro, Cianciosi and Negrelli · Jesolo and Cittanova', 'Cadamuro, Cianciosi e Negrelli · Jesolo e Cittanova', 'https://www.rmoa.unina.it/3167/1/472-1645-2-PB.pdf'),
  equilo: citation('Cadamuro, Cianciosi and Negrelli (2015) · Jesolo, Le Mure, pp. 160 and 181', 'Cadamuro, Cianciosi e Negrelli (2015) · Jesolo, Le Mure, pp. 160 e 181', 'https://www.rmoa.unina.it/3167/1/472-1645-2-PB.pdf'),
  ilario: citation('Documenti Veneziani · 819 donation to Sant’Ilario', 'Documenti Veneziani · Donazione a Sant’Ilario dell’819', 'https://saame.it/fonte/documenti-veneziani-venezia-2/'),
  torcello: citation('Gelichi and Moine · Northern lagoon archaeology', 'Gelichi e Moine · Archeologia della laguna settentrionale', 'https://www.insegnadelgiglio.it/wp-content/uploads/2012/12/archeologia-medievale-XXXIX-anteprima.pdf'),
  coast: citation('Beltrame et al. · Northern lagoon survey', 'Beltrame et al. · Indagini nella laguna settentrionale', 'https://doi.org/10.1002/arp.70004'),
  palaeogeography: citation('Fontana et al. · Lagoon palaeogeography', 'Fontana et al. · Paleogeografia lagunare', 'https://doi.org/10.1016/j.quaint.2016.12.038'),
  fusinaAiasub: citation('Fozzati and Bressan · Fusina 1, a submerged site (AIASub, Anzio 1996)', 'Fozzati e Bressan · Fusina 1. Un sito sommerso nella laguna di Venezia (AIASub, Anzio 1996)', 'https://www.archeosub.it/aiasub/anzio.htm'),
  fusinaPark: citation('Archeosub · Fusina in the lagoon archaeological park list', 'Archeosub · Fusina nell’elenco del parco archeologico della laguna', 'https://www.archeosub.it/articoli/laguna/lgnparco.htm'),
  faveroEmergence: citation('Favero and Serandrei Barbero (1983) · Seventh-century emergence, p. 100', 'Favero e Serandrei Barbero (1983) · Emersione del VII secolo, p. 100', 'https://caiscuola.cai.it/wp-content/uploads/2022/08/favero.pdf'),
  metamauco: citation('Calaon · Archaeology of Metamauco', 'Calaon · Archeologia di Metamauco', 'https://ateneoveneto.org/wp-content/uploads/2022/01/TRASCRIZIONE-LEZIONE-CALAON.pdf'),
  rivers: citation('D’Alpaos · Evolution of the Venetian lagoon', 'D’Alpaos · Evoluzione della laguna di Venezia', 'https://www.comune.venezia.it/sites/default/files/publicCPSM2/pubblicazioni/D_Alpaos_ICPSM_L_evoluzione_morfologica_della_laguna_di_Venezia_2010.pdf'),
  dorigo: citation('Dorigo · Medieval buildings and documentary evidence', 'Dorigo · Edifici medievali e fonti documentarie', 'https://www.treccani.it/enciclopedia/le-espressioni-d-arte-gli-edifici_(Storia-di-Venezia)/'),
  paolino: citation('Biblioteca Marciana · Fra Paolino’s plan, fol. 7r', 'Biblioteca Marciana · Pianta di fra Paolino, c. 7r', 'https://www.internetculturale.it/jmms/iccuviewer/iccu.jsp?id=oai%3A193.206.197.121%3A18%3AVE0049%3ACSTOR.243.14917&mode=all&teca=marciana'),
  citta: citation('Schulz · The Origins of Venice: Urbanism on the Upper Adriatic Coast, p. 15', 'Schulz · Le origini di Venezia: l’urbanistica sulla costa dell’Alto Adriatico, p. 15', 'https://www.cini.it/wp-content/uploads/2011/09/201003101300-1.pdf#page=9'),
  lorenzoni: citation('Lorenzoni · Medieval monuments', 'Lorenzoni · Monumenti medievali', 'https://www.treccani.it/enciclopedia/espressioni-d-arte-i-principali-monumenti-architettonici_(Storia-di-Venezia)/'),
  castagnetti: citation('Castagnetti · Settlements and communities', 'Castagnetti · Insediamenti e populi', 'https://www.treccani.it/enciclopedia/insediamenti-e-populi_(Storia-di-Venezia)/'),
  annals1106: citation('Annales Venetici breves · The fires of 1106, p. 70', 'Annales Venetici breves · Gli incendi del 1106, p. 70', 'https://archive.org/details/gri_33125006186684/page/70/mode/1up'),
  dandolo: citation('Dandolo · Chronica per extensum descripta, ed. Pastorello', 'Dandolo · Chronica per extensum descripta, a cura di Pastorello', 'https://archive.org/details/rerumitalicarums121card'),
  annals1120: citation('Annales Venetici breves · The fire of 1120, p. 71', 'Annales Venetici breves · L’incendio del 1120, p. 71', 'https://archive.org/details/gri_33125006186684/page/71/mode/1up'),
  ongania1151: citation('Ongania · The charter of January 1151 for the campanile, doc. 79, p. 9', 'Ongania · La quietanza del gennaio 1151 per il campanile, doc. 79, p. 9', 'https://archive.org/details/gri_33125014620641/page/n48/mode/1up'),
  annals1149: citation('Annales Venetici breves · The fires of 1149 and 1167, p. 71', 'Annales Venetici breves · Gli incendi del 1149 e del 1167, p. 71', 'https://archive.org/details/gri_33125006186684/page/71/mode/1up'),
  dandolo1110: citation('Dandolo · Chronica, ed. Pastorello, p. 227 · The battle on the Brenta, 1110', 'Dandolo · Chronica, a cura di Pastorello, p. 227 · La battaglia sul Brenta, 1110', 'https://archive.org/details/rerumitalicarums121card/page/227/mode/1up'),
  corner: citation('Corner · Notizie storiche delle chiese e monasteri di Venezia, e di Torcello (1758)', 'Corner · Notizie storiche delle chiese e monasteri di Venezia, e di Torcello (1758)', 'https://archive.org/details/notiziestoriched00corn'),
  vianelli: citation('Vianelli · The decree of 1110 moving the see to Chioggia, p. 69', 'Vianelli · Il decreto del 1110 che trasferisce la sede a Chioggia, p. 69', 'https://archive.org/details/bub_gb_jVY1AK4B_sgC/page/n82/mode/1up'),
  bondesan: citation('Bondesan and Furlanetto (2012) · Fluvial diversions of the lagoon mainland', 'Bondesan e Furlanetto (2012) · Diversioni fluviali della terraferma lagunare', 'https://doi.org/10.4000/geomorphologie.9815'),
}

const noPicture = bi('Reconstructed from archaeology. No picture survives.', 'Ricostruzione basata sull’archeologia. Non si conserva alcuna veduta.')
const noSurvey = bi('No survey survives from this date.', 'Non si conserva alcun rilievo di questa data.')
const citeOnly = bi('Source link only. Reproduction rights are unconfirmed.', 'Solo collegamento alla fonte. Diritti di riproduzione da verificare.')
const editionData = [
  {
    id: '421', year: 421, label: bi('421 · legendary', '421 · data leggendaria'),
    title: bi('The lagoon before Venice', 'La laguna prima di Venezia'), source: sources.legend,
    depiction: bi(copy.en.early.legendNote, copy.it.early.legendNote),
    accuracy: noPicture, citations: [sources.legend, sources.daCanal, sources.dondi, sources.annals, sources.sanGiacomo,
      sources.altinum, sources.coast, sources.palaeogeography],
  },
  {
    id: 'c540', year: 540, label: bi('c. 540', '540 circa'),
    title: bi('Ports and tidal banks', 'Porti e rive soggette alle maree'), source: sources.cassiodorus,
    depiction: bi('Altinum remains occupied and Torcello develops a port quarter. In 537–538 Cassiodorus ordered maritime tribunes to carry wine, oil and grain from Istria to Ravenna. The original letter is lost. Fontes Istrie transcribes an early 13th-century copy held at the Bibliothèque nationale de France in Paris (Latin 2186, fols. 43r–v). Cassiodorus’s description of dwellings in a tidal landscape provides regional context. Dorigo questioned whether the setting described was the Venetian Lagoon. The location of the dwellings and whether any shipment passed through the lagoon remain uncertain.',
      'Altino rimane abitata e a Torcello si sviluppa un quartiere portuale. Nel 537–538 Cassiodoro ordinò ai tribuni marittimi di trasportare vino, olio e grano dall’Istria a Ravenna. L’originale della lettera è perduto. Fontes Istrie trascrive una copia dell’inizio del XIII secolo conservata a Parigi presso la Bibliothèque nationale de France (Latin 2186, ff. 43r–v). La descrizione di abitazioni in un ambiente di marea offre un quadro regionale. Dorigo ha messo in dubbio l’identificazione del paesaggio descritto con la laguna veneta. L’ubicazione delle abitazioni e l’eventuale passaggio dei carichi nella laguna restano da accertare.'),
    accuracy: noPicture, citations: [sources.cassiodorus, sources.dorigoLagoon, sources.altinum, sources.torcello],
  },
  {
    id: 'c700', year: 700, label: bi('c. 700', '700 circa'),
    title: bi('Reclaiming ground at Rivoalto', 'Le colmate di Rivoalto'), source: sources.foscari,
    depiction: bi('Excavated timber and wattle structures show local reclamation. They establish dates at individual sites. A core beneath the later basilica of San Marco held sediment that Ammerman et al. interpret as the filling of a canal.',
      'Le strutture in legno e graticcio rinvenute negli scavi documentano colmate locali. Le datazioni riguardano i singoli siti. Un carotaggio sotto la futura basilica di San Marco ha restituito un sedimento che Ammerman et al. interpretano come interramento di un canale.'),
    accuracy: noPicture, citations: [sources.foscari, sources.sanMarco, sources.torcello, sources.palaeogeography,
      sources.olivolo, sources.olivoloWest, sources.olivoloForti, sources.olivoloMonograph],
  },
  {
    id: 'c840', year: 840, label: bi('c. 840', '840 circa'),
    title: bi('The ducal seat at Rivoalto', 'La sede ducale a Rivoalto'), source: sources.pact,
    depiction: bi('The 840 pact names Rivoalto and Olivolo. The plans and elevations of the first ducal complex and church of San Marco remain provisional. The ground reclaimed at the excavated seventh-century sites is still shown as land.',
      'Il patto dell’840 nomina Rivoalto e Olivolo. Piante e alzati del primo complesso ducale e della prima chiesa di San Marco restano provvisori. Il terreno bonificato nei siti scavati del VII secolo è ancora rappresentato come terreno emerso.'),
    accuracy: noPicture, citations: [sources.sanMarco, sources.pact, sources.foscari, sources.metamauco, sources.ilario],
  },
  {
    id: 'c1000', year: 1000, label: bi('c. 1000', '1000 circa'),
    title: bi('The Orseolo city', 'La città degli Orseolo'), source: sources.lorenzoni,
    depiction: bi('Around the year 1000 the doge’s castle stands on the basin, repaired with San Marco after the fire of 976. In the reading followed here, Pietro Tribuno’s civitas of 897 is a strip of houses running west to Santa Maria Zobenigo. The Rialto forum, recorded by 959, lies on the San Bartolomeo bank, and no bridge yet crosses the Grand Canal. About 1,800 households are drawn as conjectural timber houses in the strip and in hamlets round 19 churches, among gardens, marsh, fish ponds and salt pans.',
      'Intorno al Mille il castello del doge sorge sul bacino, restaurato con San Marco dopo l’incendio del 976. Nella lettura qui seguita, la civitas di Pietro Tribuno dell’897 è una fascia di case che si allunga verso ovest fino a Santa Maria Zobenigo. Il foro di Rialto, attestato entro il 959, sorge sulla riva di San Bartolomeo, e nessun ponte attraversa ancora il Canal Grande. Circa 1.800 nuclei familiari sono resi come case lignee ipotetiche nella fascia e in piccoli abitati attorno a 19 chiese, tra orti, paludi, peschiere e saline.'),
    accuracy: bi('Reconstructed from documents and archaeology. No picture or survey survives.',
      'Ricostruzione basata su documenti e archeologia. Non si conserva alcuna veduta né alcun rilievo.'),
    citations: [sources.lorenzoni, sources.dorigo, sources.castagnetti],
  },
  {
    id: 'c1100', year: 1100, label: bi('c. 1100', '1100 circa'),
    title: bi('The Contarini basilica', 'La basilica dei Contarini'), source: sources.lorenzoni,
    depiction: bi('The new San Marco, consecrated in 1094, rises with low brick domes beside the old ducal castle. Parishes now divide the city into confinia, and since 1097 a row of public shops has stood in the Rialto market. Most houses are still timber, a few years before the fires of 1106. About 1,840 households are drawn as conjectural houses in the civitas and in hamlets round the parish churches, a few of them two storeys high or of brick, with rows of timber stalls in the market block at San Giovanni Elemosinario.',
      'Il nuovo San Marco, consacrato nel 1094, si innalza con basse cupole in laterizio accanto al vecchio castello ducale. Le parrocchie dividono ormai la città in confinia, e dal 1097 una fila di botteghe pubbliche sorge nel mercato di Rialto. Quasi tutte le case sono ancora di legno, pochi anni prima degli incendi del 1106. Circa 1.840 nuclei familiari sono resi come case ipotetiche nella civitas e in piccoli abitati attorno alle chiese parrocchiali, poche a due piani o in laterizio, con file di bancarelle lignee nell’isolato del mercato a San Giovanni Elemosinario.'),
    accuracy: bi('Reconstructed from documents, archaeology and the surviving fabric of San Marco and Torcello. No picture or survey survives.',
      'Ricostruzione basata su documenti, archeologia e strutture superstiti di San Marco e Torcello. Non si conserva alcuna veduta né alcun rilievo.'),
    citations: [sources.lorenzoni, sources.dorigo, sources.castagnetti],
  },
  {
    id: 'c1120', year: 1120, label: bi('c. 1120', '1120 circa'),
    title: bi('After the great fires', 'Dopo i grandi incendi'), source: sources.annals1106,
    depiction: bi('Around 1120 San Marco and the doge’s palace are back in use after the fire of April 1106, which with the fire of that January burned some thirty churches and their houses from Castello to Dorsoduro. Old Metamauco’s cathedral has gone under the sea, and its bishop now sits at Chioggia. Most houses are still timber, roofed with thatch or shingles.',
      'Intorno al 1120 San Marco e il palazzo del doge sono di nuovo in uso dopo l’incendio dell’aprile 1106, che con quello del gennaio precedente bruciò una trentina di chiese e le loro case da Castello a Dorsoduro. La cattedrale dell’antica Metamauco è finita sotto il mare e il suo vescovo risiede ora a Chioggia. Quasi tutte le case sono ancora di legno, coperte di paglia o di scandole.'),
    accuracy: bi('Reconstructed from documents; no picture or survey survives.',
      'Ricostruzione da documenti; non sopravvive alcuna immagine né rilievo.'),
    citations: [sources.annals1106, sources.dandolo, sources.dorigo, sources.lorenzoni],
  },
  {
    id: 'c1160', year: 1160, label: bi('c. 1160', '1160 circa'),
    title: bi('The Morosini campanile', 'Il campanile dei Morosini'), source: sources.ongania1151,
    depiction: bi('Around 1160 the campanile of San Marco stands at its full height, finished under Doge Domenico Morosini but still without its bell chamber. The low brick basilica and the old ducal castle face a small square crossed by the Rio Batario. After the fires of 1106–1149 about fifty churches rise among timber houses, gardens and marsh, from Castello to the Mendicoli.',
      'Intorno al 1160 il campanile di San Marco ha raggiunto la sua piena altezza, compiuto sotto il doge Domenico Morosini ma ancora privo della cella campanaria. La bassa basilica in laterizio e il vecchio castello ducale si affacciano su una piccola piazza attraversata dal rio Batario. Dopo gli incendi del 1106–1149 una cinquantina di chiese sorge tra case di legno, orti e paludi, da Castello ai Mendicoli.'),
    accuracy: bi('No bridge crosses at Rialto; no picture or survey survives.',
      'Nessun ponte attraversa a Rialto; non sopravvive alcuna immagine né rilievo.'),
    citations: [sources.ongania1151, sources.annals1149, sources.dorigo, sources.lorenzoni],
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
// In the 3D view the lagoon editions to c. 1160 stand on relief this many times taller than
// the lagoon model's heights (early-relief.js).
export const reliefEditions = ['421', 'c540', 'c700', 'c840', 'c1000', 'c1100', 'c1120', 'c1160']
export const reliefExaggeration = 20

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

const observation = (year, title, text, source) => ({ year, title, text, source: source.title.en, sourceIt: source.title.it, url: source.url })
// An observation of c. 1000 describes that edition only; c. 1200 and later keep the observation they had before it.
const atYear1000 = (/** @type {ReturnType<typeof observation>} */ entry) => ({ ...entry, until: 1000 })
// The same for c. 1100: an observation of c. 1100 describes that edition only.
const atYear1100 = (/** @type {ReturnType<typeof observation>} */ entry) => ({ ...entry, until: 1100 })
// And for c. 1120.
const atYear1120 = (/** @type {ReturnType<typeof observation>} */ entry) => ({ ...entry, until: 1120 })

// A first observation can carry its evidence date and further readings linked after its main source.
const annotateFirst = (entry, extra) => ({ ...entry, observations: entry.observations.map((item, index) => index ? item : { ...item, ...extra }) })

// The grade covers the historical position implied by the locator.
/** @param {[number, number]} coordinate @param {'site' | 'edge' | 'locator'} type @param {'C' | 'D'} positionGrade */
function place(id, name, aliases, area, coordinate, coordinateSource, type, year, title, text, source, positionGrade = 'C', ...laterObservations) {
  return {
    id: `early-${id}`, name, aliases, district: areas[area].en, districtIt: areas[area].it,
    coordinate, coordinateSource, type, positionGrade,
    observations: [observation(year, title, text, source), ...laterObservations],
  }
}

const altinumChurch = citation('Calaon and Ferraris · Excavations at Altino', 'Calaon e Ferraris · Scavi ad Altino', 'https://www.archeomedia.net/altino-ve-la-chiesa-piu-antica-del-territorio-veneziano-riemerge-dallo-scavo-di-ca-foscari/')
const torcelloEarlyActivity = citation('Housley et al. · That Sinking Feeling', 'Housley et al. · That Sinking Feeling', 'https://repository.royalholloway.ac.uk/file/3f95bce6-3672-f586-14f6-db35113d5cee/8/ThatSinkingFeeling.pdf')
const torcelloExcavations = citation('Calaon · Area 5000 and the early church', 'Calaon · Area 5000 e la prima basilica', 'https://iris.unive.it/handle/10278/43962')
const torcelloTimberPhasesTitle = 'Torcello scavata 2 (2014), §§ 2.3.2.5, 2.3.4.2–3, pp. 99, 102'
const torcelloTimberPhases = citation(torcelloTimberPhasesTitle, torcelloTimberPhasesTitle, 'https://iris.unive.it/handle/10278/43962')
const torcelloCathedral = citation('Lorenzoni · Medieval monuments', 'Lorenzoni · Monumenti medievali', 'https://www.treccani.it/enciclopedia/espressioni-d-arte-i-principali-monumenti-architettonici_(Storia-di-Venezia)/')
const ammianaExcavations = citation('Gelichi and Moine · Excavations at San Lorenzo di Ammiana', 'Gelichi e Moine · Scavi a San Lorenzo di Ammiana', 'https://iris.unive.it/handle/10278/40762')
const ammianaReassessment = citation('Gelichi · Ammiana’s occupation sequence', 'Gelichi · La sequenza di frequentazione di Ammiana', 'https://iris.unive.it/handle/10278/3677671')
const sparesera = citation('Cottica et al. · Excavations at Sparesera (2026), pp. 199–204', 'Cottica et al. · Scavi a Sparesera (2026), pp. 199–204', 'https://iris.unive.it/handle/10278/5101855')
const desertPalisades = citation('Housley, Ammerman and McClennen · That Sinking Feeling', 'Housley, Ammerman e McClennen · That Sinking Feeling', 'https://repository.royalholloway.ac.uk/file/3f95bce6-3672-f586-14f6-db35113d5cee/8/ThatSinkingFeeling.pdf')
const desertChapel = citation('Friars Minor · History of San Francesco del Deserto', 'Frati Minori · Storia di San Francesco del Deserto', 'https://www.sanfrancescodeldeserto.it/storia.html')

// The existing ponte-di-rialto place anchors the city centre. Edge labels carry
// their geographic locations, which may fall outside the shared scene extent.
export const earlyPlaces = [
  place('altinum', 'Altinum', ['Altino', 'Roman Altinum'], north, [12.3989, 45.5464], 'https://en.wikipedia.org/wiki/Altinum', 'site', 421,
    bi('The Roman city on the mainland edge', 'La città romana sul margine di terraferma'),
    bi('The 2007 aerial survey plan, registered to modern roads and drains with held-out errors of 10.4 m RMS and 19.2 m at the 90th percentile, gives the walls, central canal, theatres and amphitheatre their traced outlines. The forum follows the registered archaeological map. The harbour gate uses its excavated dimensions where the authors’ plan marks it. Near Via Sant’Eliodoro, excavators identified an early episcopal church that may still have been under construction around 421. Its footprint uses the reported 30 × 20 m. Ground elevations around 421 remain uncertain at all eight sites.',
      'La pianta del rilievo aereo del 2007, georeferenziata su strade e scoli attuali con errori sui punti di verifica di 10,4 m in media quadratica e 19,2 m al 90° percentile, fornisce i contorni ricalcati di mura, canale centrale, teatri e anfiteatro. Il foro segue la carta archeologica georeferenziata. La porta-approdo riprende le misure di scavo nel punto segnato sulla pianta degli autori. Presso via Sant’Eliodoro, gli scavi hanno individuato una prima chiesa episcopale, forse ancora in costruzione intorno al 421. La sua sagoma riprende le misure riportate di 30 × 20 m. Le quote del suolo intorno al 421 restano incerte in tutti e otto i siti.'), altinumChurch, 'C',
    observation(540, bi('The episcopal church', 'La chiesa episcopale'),
      bi('The hall near Via Sant’Eliodoro uses the reported dimensions of 30 × 20 m and an approximate centre. A schematic band marks reused Roman paving blocks found in the southwest foundation. The walls are drawn as masonry, and the floor material is inferred to be mosaic, after the Aquileia halls the excavators compare. The original roof covering remains unknown. Comparable halls at Aquileia and Poreč inform the two-pitched roof. The 7 m eaves and 3 m rise to the ridge are estimates.',
        'L’aula presso via Sant’Eliodoro riprende le dimensioni di scavo di 30 × 20 m e ha una posizione approssimativa. Una fascia schematica indica i basoli romani di reimpiego rinvenuti nella fondazione sud-occidentale. I muri sono resi in muratura e per il pavimento si ipotizza un mosaico, sul modello delle aule di Aquileia richiamate dagli scavatori. Il manto originario resta ignoto. Il tetto a due falde si ispira ad aule analoghe di Aquileia e Parenzo. La quota di gronda di 7 m e il dislivello di 3 m fino al colmo sono ipotetici.'), altinumChurch),
    observation(700, bi('Former episcopal church site', 'Sito dell’antica chiesa episcopale'),
      bi('Excavators report wall-stripping trenches and propose that the church was dismantled in the first half of the seventh century. That dating partly relies on the disputed link with the 639 inscription. A marker near Via Sant’Eliodoro indicates the former site.',
        'Gli scavatori segnalano fosse di spoliazione delle murature e propongono uno smantellamento della chiesa nella prima metà del VII secolo. La datazione si basa in parte sul collegamento discusso con l’epigrafe del 639. Un simbolo presso via Sant’Eliodoro indica il sito dell’antica aula.'), altinumChurch),
    observation(840, bi('Location of Altinum', 'Posizione di Altino'),
      bi('The point gives the geographic location of Altinum. The c. 700 marker shows where the former episcopal hall stood. The extent of later occupation at Altinum remains unresolved here.',
        'Il punto indica la posizione geografica di Altino. Il simbolo del 700 circa indica dove sorgeva l’antica aula episcopale. L’estensione della successiva frequentazione di Altino resta qui incerta.'), sources.altinum)),
  place('torcello', 'Torcello', ['Torcèlo'], north, [12.4173, 45.4966], 'https://en.wikipedia.org/wiki/Torcello', 'site', 421,
    bi('Late Roman activity at Torcello', 'Frequentazione tardoromana a Torcello'),
    bi('Fifth-century walls and other finds attest to sparse activity near the later cathedral. The marker gives the approximate location of the finds. The excavated port quarter belongs to a later phase.',
      'Muri del V secolo e altri reperti attestano una frequentazione sporadica presso la futura cattedrale. Il simbolo indica la posizione approssimativa dei ritrovamenti. Il quartiere portuale rinvenuto negli scavi appartiene a una fase successiva.'), torcelloEarlyActivity, 'C',
    observation(540, bi('The early port quarter', 'Il primo quartiere portuale'),
      bi('Area 5000 exposed a quay and just over 3 m of reused Roman brick foundation with a canal-side plinth whose base measured about 0.8 × 0.8 m. The warehouse may have been built in the sixth century. Pottery beneath the proposed portico attests use in the second half of the seventh century. The displayed warehouse plan of 25 × 11 m is inferred. Wall finishes are illustrative and the roof remains unknown.',
        'Nell’Area 5000 sono emersi un molo e poco più di 3 m di fondazione in laterizi romani di reimpiego, con un plinto sul lato del canale dalla base di circa 0,8 × 0,8 m. Il magazzino potrebbe risalire al VI secolo. Le ceramiche sotto il portico ipotizzato attestano l’uso nella seconda metà del VII secolo. La pianta di 25 × 11 m del magazzino è ipotetica. Le finiture delle pareti sono indicative e la copertura resta ignota.'), torcelloExcavations),
    observation(700, bi('From warehouse to timber housing', 'Dal magazzino alle abitazioni lignee'),
      bi('In Area 5000, postholes cut the stripped warehouse and reused bricks served as wedges. The scene marks the earlier quay and the housing evidence, including yellow clay make-up. The excavation matrix places the first timber house at the beginning of the eighth century. In the separate Area 6000 trench, compact clay make-up belongs to a timber dwelling assigned to the same period. The excavators infer a plank floor over the clay from the dark occupation layers. The reused stone thresholds belong to a brick rebuild of the thirteenth to fifteenth centuries. The early floor’s extent and doorway location remain uncertain, as does occupation around 700. Excavation places the early church and first baptistery in the late seventh or early eighth century. Their presence around 700 remains tentative. The attribution of the 639 inscription to Torcello remains disputed.',
        'Nell’Area 5000 le buche di palo tagliano i resti del magazzino spogliato e laterizi di reimpiego servivano da zeppe. La scena indica il molo precedente e le testimonianze abitative, tra cui i riporti di argilla gialla. La matrice stratigrafica colloca la prima casa lignea all’inizio dell’VIII secolo. Nel distinto saggio dell’Area 6000, un riporto di argilla compatta appartiene a un’abitazione lignea attribuita allo stesso periodo. Dagli strati scuri di frequentazione gli scavatori deducono la possibile presenza di un assito sopra l’argilla. Le soglie in pietra di reimpiego appartengono a una ricostruzione in laterizi del XIII–XV secolo. Restano incerti l’estensione del primo piano di calpestio, la posizione dell’ingresso e l’uso intorno al 700. Gli scavi collocano la prima chiesa e il primo battistero tra la fine del VII e l’inizio dell’VIII secolo. La loro presenza intorno al 700 resta ipotetica. L’attribuzione a Torcello dell’epigrafe del 639 resta discussa.'), torcelloTimberPhases),
    observation(840, bi('Earlier housing and the episcopal site', 'Le abitazioni precedenti e il sito episcopale'),
      bi('The excavated Area 5000 timber dwelling had a beaten-clay floor and a hearth. The excavation matrix dates its use to the second half of the eighth century and its stripping and abandonment to the late eighth or early ninth century. The floor and hearth remain archaeological evidence of that earlier phase. The church floor and baptistery indicate the early episcopal phase. The floor attributed to 864–867 and the rebuilding begun in 1008 belong to later phases.',
        'L’abitazione lignea rinvenuta nell’Area 5000 aveva un battuto d’argilla e un focolare. La matrice stratigrafica ne colloca l’uso nella seconda metà dell’VIII secolo e la spoliazione e l’abbandono tra la fine dell’VIII e l’inizio del IX secolo. Il battuto e il focolare documentano quella fase precedente. Il pavimento della chiesa e il battistero indicano la prima fase episcopale. Il pavimento attribuito all’864–867 e la ricostruzione avviata nel 1008 appartengono a fasi successive.'), torcelloTimberPhases),
    atYear1000(observation(1000, bi('The ninth-century cathedral before 1008', 'La cattedrale del IX secolo prima del 1008'),
      bi('Around 1000 Torcello is the bishop’s seat, and its cathedral is still the church of the ninth century. John the Deacon’s chronicle ends with the rebuilding of Santa Maria Assunta that Bishop Orso Orseolo began in 1008. The form of the earlier church and the extent of the settlement around 1000 remain uncertain.',
        'Intorno al Mille Torcello è sede vescovile e la sua cattedrale è ancora la chiesa del IX secolo. La cronaca di Giovanni Diacono si chiude con la ricostruzione di Santa Maria Assunta avviata nel 1008 dal vescovo Orso Orseolo. Restano incerti la forma della chiesa precedente e l’estensione dell’abitato intorno al Mille.'), torcelloCathedral)),
    atYear1100(observation(1100, bi('The Orseolo cathedral', 'La cattedrale orseoliana'),
      bi('Bishop Orso Orseolo began rebuilding Santa Maria Assunta in 1008, and Lorenzoni infers a second phase that raised it with two side apses and a finished crypt. Around 1100 the scene shows the cathedral alone: no source read dates the campanile or Santa Fosca before 1100. Its outline carries back the surviving church as an approximation.',
        'Il vescovo Orso Orseolo avviò la ricostruzione di Santa Maria Assunta nel 1008, e Lorenzoni deduce una seconda fase che la sopraelevò con due absidi laterali e una cripta compiuta. Intorno al 1100 la scena mostra solo la cattedrale: nessuna fonte letta data il campanile o Santa Fosca prima del 1100. Il perimetro attuale è usato come approssimazione della chiesa medievale.'), sources.lorenzoni)),
    atYear1120(observation(1120, bi('The cathedral, campanile and Santa Fosca', 'La cattedrale, il campanile e Santa Fosca'),
      bi('In the default reading the Orseolo cathedral stands around 1120 with its campanile and the martyrium of Santa Fosca, drawn in their c. 1200 forms; the reading that dates Santa Fosca later can be chosen below. The regional record assigns the whole campanile to the 11th century, and Lorenzoni puts Santa Fosca in the Orseolo works of the first half of that century; no stage is dated separately. Their roofs are drawn in reused Roman flanged tiles, since the lagoon’s curved tiles date from 1197. The outlines carry back the surviving buildings as an approximation.',
        'Nella lettura predefinita, intorno al 1120 la cattedrale orseoliana sorge con il campanile e il martyrium di Santa Fosca, disegnati nelle forme del 1200 circa; la lettura che data più tardi Santa Fosca si può scegliere qui sotto. La scheda regionale assegna l’intero campanile all’XI secolo, e Lorenzoni colloca Santa Fosca nei lavori orseoliani della prima metà di quel secolo; nessuna fase è datata a parte. I tetti sono resi con tegole romane ad alette di reimpiego, perché i coppi della laguna risalgono al 1197. I perimetri riportano gli edifici conservati come approssimazione.'), sources.lorenzoni)),
    observation(1200, bi('The cathedral complex after 1008', 'Il complesso della cattedrale dopo il 1008'),
      bi('Orso Orseolo began rebuilding Santa Maria Assunta in 1008. The scene shows the cathedral complex with the baptistery, campanile and Santa Fosca. The outlines based on surviving buildings are approximate for the medieval period.',
        'Orso Orseolo avviò la ricostruzione di Santa Maria Assunta nel 1008. La scena mostra il complesso della cattedrale con il battistero, il campanile e Santa Fosca. Le sagome basate sugli edifici superstiti sono approssimative per il periodo medievale.'), torcelloCathedral)),
  annotateFirst(place('olivolo', 'Olivolo', ['San Pietro di Castello', 'Isola di San Pietro', 'Rivoalto orientale'], 'rivoalto', [12.35986, 45.43454], 'https://www.openstreetmap.org/way/138800730', 'site', 700,
    bi('Excavated phases around 700', 'Fasi archeologiche intorno al 700'),
    bi('Fozzati and Bortoletto date occupation in the western part of the excavation to the late sixth through mid-seventh century. In the reassessed sequence, Period 1 waterfront structures date from the fourth to the mid-sixth century. Period 2 dates from the late sixth to the late seventh century, with roads linking a building to the lagoon. After the earlier building was dismantled, its Period 3 replacement (early eighth to early ninth century) had foundations incorporating brick, roof tile and reused stone, clay floors and a probable timber superstructure. Forti’s account of the same revision dates Period 1 from the mid-fifth to the mid-sixth century and Period 2 from the late sixth to the early eighth century. It places the first large masonry building in the late seventh or early eighth century and the dismantling and abandonment of the area in the second half of the eighth century. The c. 700 edition falls near the transition between Periods 2 and 3. Which structures were standing or exposed then, and their visible materials and colours, remain uncertain. The pin uses the present church as an approximate locator.',
      'Fozzati e Bortoletto datano l’occupazione nella parte occidentale dello scavo tra la fine del VI e la metà del VII secolo. Nella sequenza riveduta, le strutture di sponda del Periodo 1 risalgono a un arco compreso tra il IV e la metà del VI secolo. Il Periodo 2 va dalla fine del VI alla fine del VII secolo, con strade che collegavano un edificio alla laguna. Dopo lo smantellamento del primo edificio, quello del Periodo 3 (dall’inizio dell’VIII all’inizio del IX secolo) aveva fondazioni con mattoni, tegole e pietra di reimpiego, pavimenti in argilla e un probabile elevato ligneo. Il resoconto di Forti della stessa revisione data il Periodo 1 tra la metà del V e la metà del VI secolo e il Periodo 2 tra la fine del VI e l’inizio dell’VIII secolo. Colloca il primo grande edificio in muratura tra la fine del VII e l’inizio dell’VIII secolo e lo smontaggio delle strutture e l’abbandono dell’area nella seconda metà dell’VIII secolo. Il 700 circa si colloca in prossimità del passaggio tra i Periodi 2 e 3. Rimane incerto quali strutture fossero ancora in piedi o affiorassero allora, così come i loro materiali e colori visibili. Il punto prende come riferimento approssimativo la chiesa attuale.'), sources.olivolo, 'C',
    observation(840, bi('The early cathedral and the castle of Olivolo', 'La prima cattedrale e il castello di Olivolo'),
      bi('Bishop Orso’s will of 853 records that he built the cathedral. The scene shows an inferred volume at the modern church site. The 840 pact names the castle of Olivolo. The round marker locates the island as a whole because the castle’s position and form remain unknown.',
        'Il testamento del vescovo Orso dell’853 ricorda che fece costruire la cattedrale. La scena mostra un volume ipotetico sul sito della chiesa attuale. Il patto dell’840 nomina il castello di Olivolo. Il segno circolare indica l’isola nel suo insieme perché la posizione e la forma del castello restano ignote.'), sources.olivoloCathedral),
    atYear1000(observation(1000, bi('The cathedral of San Pietro', 'La cattedrale di San Pietro'),
      bi('Around 1000 Olivolo keeps the cathedral of San Pietro that Bishop Orso built in the ninth century. In 976 the conspirators against Doge Pietro IV Candiano met there. The church’s form remains unknown. The pin uses the present church as an approximate locator.',
        'Intorno al Mille Olivolo conserva la cattedrale di San Pietro costruita dal vescovo Orso nel IX secolo. Nel 976 vi si riunirono i congiurati contro il doge Pietro IV Candiano. La forma della chiesa resta ignota. Il punto prende come riferimento approssimativo la chiesa attuale.'), sources.lorenzoni)),
    atYear1100(observation(1100, bi('The cathedral and the bishop’s palace', 'La cattedrale e il palazzo vescovile'),
      bi('Around 1100 Olivolo keeps Bishop Orso’s cathedral of San Pietro, and beside it the bishop’s palace, which burned in 1120. The church’s form remains unknown. The pin uses the present church as an approximate locator.',
        'Intorno al 1100 Olivolo conserva la cattedrale di San Pietro del vescovo Orso e accanto il palazzo vescovile, che bruciò nel 1120. La forma della chiesa resta ignota. Il punto prende come riferimento approssimativo la chiesa attuale.'), sources.lorenzoni)),
    atYear1120(observation(1120, bi('The cathedral before the fire of 1120', 'La cattedrale prima dell’incendio del 1120'),
      bi('Around 1120 Olivolo keeps Bishop Orso’s cathedral of San Pietro and the bishop’s house beside it. On 17 December 1120, after the moment this edition shows, the church, the whole bishop’s house and several houses beside it burned. Dorigo has the bishop’s palace rebuilt afterwards; no date for the rebuilding of the church was found. The church’s form remains unknown. The pin uses the present church as an approximate locator.',
        'Intorno al 1120 Olivolo conserva la cattedrale di San Pietro del vescovo Orso e accanto la casa del vescovo. Il 17 dicembre 1120, dopo il momento che questa edizione mostra, bruciarono la chiesa, tutta la casa del vescovo e diverse case vicine. Secondo Dorigo il palazzo vescovile fu poi ricostruito; non è stata trovata una data per la ricostruzione della chiesa. La forma della chiesa resta ignota. Il punto prende come riferimento approssimativo la chiesa attuale.'), sources.annals1120))), { citations: [sources.dorigo, sources.olivoloForti, sources.olivoloWest] }),
  place('ammiana', 'San Lorenzo di Ammiana', ['Ammiana', 'Motta di San Lorenzo'], north, [12.46167, 45.50336], 'https://www.wikidata.org/wiki/Q3860494', 'site', 421,
    bi('Possible villa at Motta di San Lorenzo', 'Possibile villa alla Motta di San Lorenzo'),
    bi('Excavation points to a late antique building, possibly a villa. An earlier excavation recorded a beaten-lime surface in the area. Its relation to the building and what was visible in 421 remain uncertain. The ground marker locates the islet.',
      'Gli scavi indicano la presenza di un edificio tardoantico, forse una villa. Uno scavo precedente ha documentato un battuto di calce nell’area. Restano incerti il rapporto con l’edificio e ciò che era visibile nel 421. Il simbolo a terra localizza l’isolotto.'), ammianaExcavations, 'C',
    observation(540, bi('Reclamation after flooding', 'Colmate dopo le inondazioni'),
      bi('Sixth-century reclamation followed flooding. The marker locates the islet. The extent of the fill and what lay above water around 540 remain uncertain.',
        'Nel VI secolo le inondazioni furono seguite da colmate. Il simbolo localizza l’isolotto. Restano incerti l’estensione delle colmate e i terreni emersi intorno al 540.'), ammianaExcavations),
    observation(700, bi('Early medieval burials', 'Sepolture altomedievali'),
      bi('Burials followed late antique occupation. The date of individual graves around 700 remains unresolved. The marker locates the islet. Gelichi’s reassessment places the excavated church after 1000 and assigns the presumed fortification walls to later phases.',
        'Le sepolture seguirono la frequentazione tardoantica. La datazione delle singole tombe intorno al 700 resta incerta. Il simbolo localizza l’isolotto. La rilettura di Gelichi colloca dopo il Mille la chiesa scavata e attribuisce a fasi più tarde le presunte murature difensive.'), ammianaReassessment),
    observation(840, bi('Location of San Lorenzo di Ammiana', 'Posizione di San Lorenzo di Ammiana'),
      bi('The 840 pact names the wider Ammiana settlement group. The point locates Motta di San Lorenzo. Gelichi reports a gap in known occupation levels between the funerary activity and the tenth century. The extent of activity around 840 remains unresolved.',
        'Il patto dell’840 nomina il più ampio gruppo di insediamenti di Ammiana. Il punto localizza la Motta di San Lorenzo. Gelichi segnala una lacuna nei livelli di frequentazione noti tra l’uso funerario e il X secolo. L’entità della frequentazione intorno all’840 resta incerta.'), ammianaReassessment),
    atYear1000(observation(1000, bi('Occupation resumes at Ammiana', 'Ammiana di nuovo abitata'),
      bi('Gelichi reports occupation levels again from the tenth century, after the gap that followed the burials. He places the excavated church after 1000. The point locates Motta di San Lorenzo. The extent of activity around 1000 remains unresolved.',
        'Gelichi segnala di nuovo livelli di frequentazione dal X secolo, dopo la lacuna seguita alle sepolture. Colloca dopo il Mille la chiesa scavata. Il punto localizza la Motta di San Lorenzo. L’entità della frequentazione intorno al Mille resta incerta.'), ammianaReassessment)),
    atYear1100(observation(1100, bi('Ammiana after 1000', 'Ammiana dopo il Mille'),
      bi('Gelichi places the excavated church after 1000, on occupation levels that resume from the tenth century. Its date and form around 1100 remain unresolved. The point locates Motta di San Lorenzo.',
        'Gelichi colloca dopo il Mille la chiesa scavata, su livelli di frequentazione che riprendono dal X secolo. Restano incerte la sua data e la sua forma intorno al 1100. Il punto localizza la Motta di San Lorenzo.'), ammianaReassessment)),
    atYear1120(observation(1120, bi('Ammiana after 1000', 'Ammiana dopo il Mille'),
      bi('Gelichi places the excavated church after 1000, on occupation levels that resume from the tenth century. Its date and form around 1120 remain unresolved. The point locates Motta di San Lorenzo.',
        'Gelichi colloca dopo il Mille la chiesa scavata, su livelli di frequentazione che riprendono dal X secolo. Restano incerte la sua data e la sua forma intorno al 1120. Il punto localizza la Motta di San Lorenzo.'), ammianaReassessment)),
    observation(1200, bi('Benedictine nunnery site', 'Sito del monastero benedettino femminile'),
      bi('In 1185 the bishop of Torcello granted the existing church and its appurtenances to two women to found a Benedictine nunnery. The ground marker indicates the site. The layout and appearance of the buildings remain uncertain.',
        'Nel 1185 il vescovo di Torcello concesse la chiesa preesistente e le sue pertinenze a due donne perché fondassero un monastero benedettino femminile. Il simbolo a terra indica il sito. La disposizione e l’aspetto degli edifici restano incerti.'), ammianaExcavations),
    observation(1346, bi('Benedictine nunnery site', 'Sito del monastero benedettino femminile'),
      bi('The Benedictine nuns were still on the islet around 1346. They left in 1438. The ground marker indicates the site. The layout and appearance of the buildings around 1346 remain uncertain.',
        'Intorno al 1346 le monache benedettine vivevano ancora sull’isolotto, che lasciarono nel 1438. Il simbolo a terra indica il sito. La disposizione e l’aspetto degli edifici in quest’epoca restano incerti.'), ammianaExcavations)),
  place('lio-piccolo', 'Lio Piccolo', ['Canale Rigà'], north, [12.4825, 45.4935], sources.coast.url, 'site', 421,
    bi('Timber foundation at Sparesera', 'Fondazione lignea a Sparesera'),
    bi('Seven oak posts were found in the villa’s productive wing, on ground raised with clay fill in a coastal wetland. The strip gives their approximate location. Excavators suggest the timber building served as a warehouse and that some rooms in the residential wing had a service function. The use of any individual room in 421 remains uncertain. The full building plan, local shoreline and ground elevation around 421 remain uncertain. The surrounding colours show regional water scenarios.',
      'Nel settore produttivo della villa sono stati rinvenuti sette pali di quercia, su un terreno rialzato con riporti d’argilla in una zona umida costiera. Il tratto ne indica la posizione approssimativa. Gli archeologi ipotizzano che l’edificio ligneo fungesse da magazzino e che alcuni ambienti dell’ala residenziale fossero di servizio. Resta incerto l’uso dei singoli ambienti nel 421. La pianta complessiva dell’edificio, la linea di riva locale e la quota del suolo intorno al 421 restano incerte. I colori circostanti mostrano gli scenari idrici regionali.'), sparesera, 'C',
    observation(540, bi('Courtyard wall foundations at Sparesera', 'Fondazioni dei muri del cortile di Sparesera'),
      bi('Excavators interpret two parallel foundations as the edges of an open courtyard built after a timber building that may have served as a warehouse. The diagram gives their approximate location. The surrounding terrain illustrates regional water scenarios, and the nearby patch marks the site vicinity schematically. The local shoreline, wall material and condition of the courtyard around 540 remain uncertain.',
        'Gli archeologi interpretano due fondazioni parallele come limiti di un cortile aperto, realizzato dopo un edificio ligneo che potrebbe aver avuto funzione di magazzino. Lo schema ne indica la posizione approssimativa. Il terreno circostante illustra gli scenari idrici regionali e il poligono vicino rappresenta schematicamente i dintorni del sito. Restano incerti la linea di riva locale, il materiale dei muri e lo stato del cortile intorno al 540.'), sparesera),
    observation(700, bi('Location of Lio Piccolo', 'Posizione di Lio Piccolo'),
      bi('The point locates Lio Piccolo. The evidence used here illustrates the site up to c. 540. From c. 700 onward the atlas gives a geographic reference only.',
        'Il punto indica Lio Piccolo. Le testimonianze qui utilizzate illustrano il sito fino al 540 circa. Dal 700 circa l’atlante offre solo un riferimento geografico.'), sparesera)),
  place('san-francesco-del-deserto', 'San Francesco del Deserto', ['S. Francesco del Deserto'], north, [12.4169, 45.4731], 'https://en.wikipedia.org/wiki/San_Francesco_del_Deserto', 'site', 421,
    bi('North-bank palisade site', 'Sito delle palizzate sulla sponda nord'),
    bi('Excavation north of the present church found successive late antique timber revetments. The ground marker locates the excavation vicinity. The plan of the revetment around 421 remains uncertain.',
      'Gli scavi a nord della chiesa attuale hanno individuato più fasi di protezione spondale in legno di epoca tardoantica. Il simbolo a terra indica l’area degli scavi. La pianta delle strutture intorno al 421 resta incerta.'), desertPalisades, 'C',
    observation(540, bi('Palisade survival uncertain', 'Sopravvivenza incerta delle palizzate'),
      bi('The north-bank marker locates the excavated timber revetments, which the investigators date between the late fourth and early sixth centuries. Whether they survived around 540 remains uncertain.',
        'Il simbolo sulla sponda nord indica le strutture lignee rinvenute negli scavi, che gli scavatori datano tra la fine del IV e l’inizio del VI secolo. Resta incerto se le strutture fossero ancora in uso intorno al 540.'), desertPalisades),
    observation(700, bi('Location of San Francesco del Deserto', 'Posizione di San Francesco del Deserto'),
      bi('The point locates the island. The atlas shows no dated structures here between the early north-bank evidence and the later documented chapel.',
        'Il punto indica l’isola. Tra le testimonianze più antiche sulla sponda nord e quelle sulla cappella documentata più tardi, l’atlante non mostra strutture per questo periodo.'), desertPalisades),
    observation(1346, bi('Franciscan chapel site', 'Sito della cappella francescana'),
      bi('The 1233 donation to the Friars Minor records a chapel. The marker gives its approximate site at the present church. The medieval chapel’s plan and height remain uncertain.',
        'La donazione del 1233 ai Frati Minori attesta una cappella. Il simbolo ne indica il sito approssimativo presso la chiesa attuale. La pianta e l’altezza della cappella medievale restano incerte.'), desertChapel)),
  place('murano', 'Murano', ['Muran'], north, [12.3536, 45.4575], 'https://en.wikipedia.org/wiki/Murano', 'site', 700,
    bi('Occupation in the northern lagoon', 'Occupazione nella laguna settentrionale'),
    bi('Local archaeological evidence helps situate early activity. The modern island outline is a locator.', 'I riscontri archeologici locali aiutano a situare le prime attività. Il profilo attuale dell’isola serve da riferimento.'), sources.citta, 'C',
    atYear1000(observation(1000, bi('Tithe payers and salt pans', 'Contribuenti della decima e saline'),
      bi('Tithe lists from the reigns of Tribuno Memmo and Pietro II Orseolo name payers from Murano. The terrain draws three salt-pan complexes against the edge of the islands. The buildings and the extent of the settlement around 1000 remain uncertain. The modern island outline is a locator.',
        'Le liste delle decime dei dogati di Tribuno Memmo e Pietro II Orseolo nominano contribuenti di Murano. Il terreno mostra tre complessi di saline sul margine delle isole. Restano incerti gli edifici e l’estensione dell’abitato intorno al Mille. Il profilo attuale dell’isola serve da riferimento.'), sources.castagnetti)),
    atYear1100(observation(1100, bi('Santa Maria and the salt pans', 'Santa Maria e le saline'),
      bi('Around 1100 the church of Santa Maria, named in 999, still stands before its 12th-century rebuilding; the floor of 1141 is later. The terrain keeps the three salt-pan complexes of c. 1000. The buildings and the extent of the settlement remain uncertain. The modern island outline is a locator.',
        'Intorno al 1100 la chiesa di Santa Maria, nominata nel 999, sorge ancora prima della ricostruzione del XII secolo; il pavimento del 1141 è più tardo. Il terreno mantiene i tre complessi di saline del 1000 circa. Restano incerti gli edifici e l’estensione dell’abitato. Il profilo attuale dell’isola serve da riferimento.'), sources.castagnetti)),
    atYear1120(observation(1120, bi('Santa Maria, San Salvatore and San Cipriano', 'Santa Maria, San Salvatore e San Cipriano'),
      bi('Around 1120 the church of Santa Maria still stands before its rebuilding, and San Salvatore, built before 1068, stands about 180 m away. In 1109–1111 the monks of San Cipriano, leaving Metamauco to the sea, built their abbey on a plot Pietro Gradenigo gave them; no houses are drawn round it. The terrain keeps the three salt-pan complexes of c. 1000. The modern island outline is a locator.',
        'Intorno al 1120 la chiesa di Santa Maria sorge ancora prima della ricostruzione, e San Salvatore, costruita prima del 1068, sorge a circa 180 m. Nel 1109–1111 i monaci di San Cipriano, lasciando Metamauco al mare, costruirono la loro abbazia su un terreno donato da Pietro Gradenigo; attorno non sono disegnate case. Il terreno mantiene i tre complessi di saline del 1000 circa. Il profilo attuale dell’isola serve da riferimento.'), sources.corner))),
  place('malamocco', 'Malamocco attuale', ['Malamocco'], edge, [12.3383, 45.3717], 'https://en.wikipedia.org/wiki/Malamocco', 'locator', 840,
    bi('Present-day Malamocco', 'Malamocco attuale'),
    bi('The pin marks the present-day village on the Lido. Excavations there reached twelfth-century deposits. The older settlement, Metamauco, appears as Madamauci in the 840 pact. Its location remains unknown, and the pact register lists it as unlocated.',
      'Il punto indica il borgo attuale sul Lido. Gli scavi nel borgo hanno raggiunto depositi del XII secolo. L’abitato più antico, Metamauco, compare come Madamauci nel patto dell’840. La sua ubicazione resta ignota e il registro del patto lo elenca tra i luoghi non localizzati.'), sources.metamauco, 'D',
    atYear1120(observation(1120, bi('Old Metamauco lost to the sea', 'L’antica Metamauco perduta in mare'),
      bi('By April 1110 the cathedral of old Metamauco had gone under the sea, and a decree of Doge Ordelaffo Falier let the bishop move the see and the relics to Chioggia Maggiore; the monks of San Cipriano and the nuns of Santi Basso e Leone had already left for Murano and San Servolo. The old town remains unlocated, so it is a label only. No record read places the new village before 1120, so no houses are drawn. The pin marks the present-day village.',
        'Entro l’aprile 1110 la cattedrale dell’antica Metamauco era finita sotto il mare, e un decreto del doge Ordelaffo Falier permise al vescovo di trasferire la sede e le reliquie a Chioggia Maggiore; i monaci di San Cipriano e le monache dei Santi Basso e Leone erano già partiti per Murano e San Servolo. L’antico abitato resta da localizzare, perciò è solo un’etichetta. Nessuna fonte letta colloca il nuovo borgo prima del 1120, perciò non sono disegnate case. Il punto indica il borgo attuale.'), sources.vianelli))),
  annotateFirst(place('fusina', 'Fusina', ['Medoacus', 'Brenta'], edge, [12.2567, 45.4192], 'https://it.wikipedia.org/wiki/Fusina', 'site', 840,
    bi('An eighth-century timber structure at Fusina', 'Una struttura lignea dell’VIII secolo a Fusina'),
    bi('Calaon reports that piles at the Fusina 1 site, excavated in 1997, belong to a timber structure radiocarbon-dated to the eighth century. A summary of Fozzati and Bressan’s 1996 conference paper reads the submerged remains as a production settlement intended, after the Brenta mouth was diverted there after 1400, to supply drinking water to Venice. The lagoon park list records a Roman pier base found at Fusina in 1994. Use of the structure in 840 is unproven. The marker gives a broad locality only. The exact position, the historical river mouth and the structure’s extent and dimensions remain uncertain.', 'Calaon riferisce che i pali del sito di Fusina 1, scavato nel 1997, appartengono a una struttura lignea datata al radiocarbonio all’VIII secolo. Il resoconto della relazione di Fozzati e Bressan al convegno del 1996 interpreta i resti sommersi come un insediamento produttivo destinato, dopo la deviazione della foce del Brenta in quell’area dopo il 1400, all’approvvigionamento di acqua potabile per Venezia. L’elenco del parco archeologico lagunare segnala la base di un molo di età romana individuata a Fusina nel 1994. L’uso della struttura nell’840 non è dimostrato. Il simbolo indica soltanto la località generale. Restano incerte la posizione esatta, la foce storica, l’estensione e le dimensioni della struttura.'), sources.metamauco, 'C',
    atYear1000(observation(1000, bi('Fusina around 1000: an uncertain locality', 'Fusina intorno al Mille: una località incerta'),
      bi('The marker gives only the broad locality of the Fusina 1 timber structure, whose piles Calaon dates to the eighth century. Whether it was still in use around 1000 is unproven. The exact position, the river mouths of the time and the structure’s extent remain uncertain.',
        'Il simbolo indica soltanto la località generale della struttura lignea di Fusina 1, i cui pali Calaon data all’VIII secolo. Non è dimostrato che fosse ancora in uso intorno al Mille. Restano incerte la posizione esatta, le foci fluviali dell’epoca e l’estensione della struttura.'), sources.metamauco)),
    atYear1100(observation(1100, bi('Fusina around 1100: an uncertain locality', 'Fusina intorno al 1100: una località incerta'),
      bi('The marker gives only the broad locality of the Fusina 1 timber structure, whose piles Calaon dates to the eighth century. Whether it was still in use around 1100 is unproven. The Brenta reaches the lagoon here only after the cut of 1143.',
        'Il simbolo indica soltanto la località generale della struttura lignea di Fusina 1, i cui pali Calaon data all’VIII secolo. Non è dimostrato che fosse ancora in uso intorno al 1100. Il Brenta raggiunge qui la laguna solo dopo il taglio del 1143.'), sources.metamauco)),
    { ...atYear1120(observation(1120, bi('Fusina around 1120: an uncertain locality', 'Fusina intorno al 1120: una località incerta'),
      bi('The marker gives only the broad locality of the Fusina 1 timber structure, whose piles Calaon dates to the eighth century. Whether it was still in use around 1120 is unproven. In 1110 the Venetians fought the Paduans on the Brenta near Sant’Ilario, but the river reaches the lagoon here only after the cut of 1143.',
        'Il simbolo indica soltanto la località generale della struttura lignea di Fusina 1, i cui pali Calaon data all’VIII secolo. Non è dimostrato che fosse ancora in uso intorno al 1120. Nel 1110 i Veneziani combatterono i Padovani sul Brenta presso Sant’Ilario, ma il fiume raggiunge qui la laguna solo dopo il taglio del 1143.'), sources.metamauco)), citations: [sources.dandolo1110, sources.bondesan] }),
    { dateLabel: bi('Eighth century', 'VIII secolo'), citations: [sources.fusinaAiasub, sources.fusinaPark] }),
  place('cittanova', 'Cittanova', ['Eraclea', 'Heracliana'], north, [12.6586, 45.6383], 'https://it.wikipedia.org/wiki/Cittanova_(Eraclea)', 'edge', 700,
    bi('Early settlement at the northeastern edge', 'Insediamento antico al margine nord-orientale'),
    bi('This edge label uses the modern village as a reference. Excavations distinguish former fields from the island-like patterns in aerial photographs. The point gives no position for a medieval centre or government building.', 'Questa etichetta marginale usa il borgo attuale come riferimento. Gli scavi distinguono i campi antichi dalle forme simili a isole nelle fotografie aeree. Il punto non localizza un centro medievale o un edificio di governo.'), sources.northSites),
  place('equilo', 'Equilo', ['Jesolo', 'Le Mure'], north, [12.6386, 45.5428], 'https://it.wikipedia.org/wiki/Antiche_Mura', 'edge', 421,
    bi('Late Roman remains at Le Mure', 'Resti tardoromani alle Mure'),
    bi('This edge label points approximately to the excavated district at Le Mure. Fifth-century structures document local activity. The point gives no surveyed position for the trench or the full extent of Equilo.', 'Questa etichetta marginale indica in modo approssimativo la zona degli scavi alle Mure. Le strutture del V secolo documentano attività locali. Il punto non fornisce la posizione rilevata della trincea né l’estensione di Equilo.'), sources.equilo),
  place('sant-ilario', 'Sant’Ilario', ['Abbazia di Sant’Ilario', 'Sant Ilario'], edge, [12.198, 45.417], 'https://it.wikipedia.org/wiki/Abbazia_di_Sant%27Ilario', 'edge', 819,
    bi('The documented chapel of Sant’Ilario', 'La cappella documentata di Sant’Ilario'),
    bi('The May 819 donation names a chapel by the river Una. This edge label marks the approximate area of the later abbey. The label lies west of the modeled terrain. Presence in 840 is a continuity inference from 819; the chapel’s footprint, exact location and dimensions remain unresolved.', 'La donazione del maggio 819 nomina una cappella presso il fiume Una. Questa etichetta marginale indica la zona approssimativa dell’abbazia successiva. L’etichetta si trova a ovest del terreno modellato. La presenza nell’840 è un’inferenza di continuità dall’819; la sagoma, la posizione esatta e le dimensioni della cappella restano incerte.'), sources.ilario, 'C',
    atYear1000(observation(1000, bi('The documented abbey of Sant’Ilario', 'L’abbazia documentata di Sant’Ilario'),
      bi('From 883 the documents name two churches of the abbey, Sant’Ilario and San Benedetto, by the river Una, and both are still recorded in the 12th century. The edge label marks the approximate area of the abbey, west of the modeled terrain. Its buildings, plan and exact position around 1000 remain unresolved.',
        'Dall’883 i documenti nominano due chiese dell’abbazia, Sant’Ilario e San Benedetto, presso il fiume Una, ed entrambe sono ancora attestate nel XII secolo. L’etichetta marginale indica la zona approssimativa dell’abbazia, a ovest del terreno modellato. Restano incerti gli edifici, la pianta e la posizione esatta intorno al Mille.'), sources.lorenzoni)),
    atYear1100(observation(1100, bi('The abbey of Sant’Ilario around 1100', 'L’abbazia di Sant’Ilario intorno al 1100'),
      bi('The abbey’s two churches, Sant’Ilario and San Benedetto, named from 883, are still recorded in the 12th century. The edge label marks the approximate area of the abbey, west of the modeled terrain. Its buildings, plan and exact position around 1100 remain unresolved.',
        'Le due chiese dell’abbazia, Sant’Ilario e San Benedetto, nominate dall’883, sono ancora attestate nel XII secolo. L’etichetta marginale indica la zona approssimativa dell’abbazia, a ovest del terreno modellato. Restano incerti gli edifici, la pianta e la posizione esatta intorno al 1100.'), sources.lorenzoni)),
    { ...atYear1120(observation(1120, bi('The abbey of Sant’Ilario around 1120', 'L’abbazia di Sant’Ilario intorno al 1120'),
      bi('The abbey’s two churches, Sant’Ilario and San Benedetto, named from 883, are still recorded in the 12th century, and in 1109 its abbot gave San Servolo to the nuns of Santi Basso e Leone from Metamauco. The edge label marks the approximate area of the abbey, west of the modeled terrain. Its buildings, plan and exact position around 1120 remain unresolved.',
        'Le due chiese dell’abbazia, Sant’Ilario e San Benedetto, nominate dall’883, sono ancora attestate nel XII secolo, e nel 1109 il suo abate diede San Servolo alle monache dei Santi Basso e Leone di Metamauco. L’etichetta marginale indica la zona approssimativa dell’abbazia, a ovest del terreno modellato. Restano incerti gli edifici, la pianta e la posizione esatta intorno al 1120.'), sources.lorenzoni)), citations: [sources.corner] }),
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
const rivoalto421Gaps = ['area', 'sensitivity', 'outlines'].map(key =>
  bi(copy.en.early.rivoalto421[key], copy.it.early.rivoalto421[key]))
const forti540 = earlyLandscapeSources.fortiOlivolo540
const forti540Citation = { ...forti540, title: bi(forti540.title, forti540.title) }
const rivoalto1000Limit = bi('Pietro Tribuno’s wall of 897 has never been located, and its east end is read either at the ducal castle, as here, or at Olivolo. Six of the 22 terrain cells, covering about 2.2 km², change class between the low and high modelled mean sea levels. The made ground, the extent of each hamlet and the number of houses are conjectural. The campanile’s height before 1148 is unknown.',
  'Il muro di Pietro Tribuno dell’897 non è mai stato individuato e il suo capo orientale si colloca presso il castello ducale, come qui, oppure a Olivolo. Sei delle 22 unità di terreno, per circa 2,2 km², cambiano classe tra lo scenario basso e quello alto del livello medio del mare nel modello. I terreni di riporto, l’estensione di ciascun abitato e il numero delle case sono ipotetici. L’altezza del campanile prima del 1148 è ignota.')
const rivoalto1100Limit = bi('Pietro Tribuno’s wall of 897 has never been located, and its east end is read either at the ducal castle, as here, or at Olivolo. Seven of the 22 terrain cells, covering about 7.4 km², change class between the low and high modelled mean sea levels: at the low level of the fit the open flats read as marsh. The made ground round the churches, the extent of each hamlet, the number of houses and the market’s stalls are conjectural. The campanile’s height before 1148 is unknown.',
  'Il muro di Pietro Tribuno dell’897 non è mai stato individuato e il suo capo orientale si colloca presso il castello ducale, come qui, oppure a Olivolo. Sette delle 22 unità di terreno, per circa 7,4 km², cambiano classe tra lo scenario basso e quello alto del livello medio del mare nel modello: al livello basso della curva le velme aperte appaiono come barena. I terreni di riporto attorno alle chiese, l’estensione di ciascun abitato, il numero delle case e le bancarelle del mercato sono ipotetici. L’altezza del campanile prima del 1148 è ignota.')
const rivoalto1120Limit = bi('Pietro Tribuno’s wall of 897 has never been located, and its east end is read either at the ducal castle, as here, or at Olivolo. Seven of the 22 terrain cells, covering about 7.4 km², change class between the low and high modelled mean sea levels: at the low level of the fit the open flats read as marsh. The made ground round the churches, the extent of each hamlet, the number of houses and the rows and number of the market’s stalls are conjectural. The fires of 1106 and 1117 are named by church, not by ground, so no burned area is drawn. The campanile’s height before 1148 is unknown.',
  'Il muro di Pietro Tribuno dell’897 non è mai stato individuato e il suo capo orientale si colloca presso il castello ducale, come qui, oppure a Olivolo. Sette delle 22 unità di terreno, per circa 7,4 km², cambiano classe tra lo scenario basso e quello alto del livello medio del mare nel modello: al livello basso della curva le velme aperte appaiono come barena. I terreni di riporto attorno alle chiese, l’estensione di ciascun abitato, il numero delle case e le file e il numero delle bancarelle del mercato sono ipotetici. Gli incendi del 1106 e del 1117 sono nominati per chiese, non per aree, perciò non è disegnata alcuna area bruciata. L’altezza del campanile prima del 1148 è ignota.')

const north421ReleaseNotes = [
  bi('The schematic preview contains 12 site markers and 23 terrain cells. At Altinum, eight records follow the registered aerial survey plan, the registered archaeological map and the excavation reports. At Torcello the occupation marker and its terrain cell represent sparse late Roman activity before the later port quarter. Ammiana marks the site of a possible villa. Timber tint marks the excavation evidence at Sparesera and the north-bank revetment site at San Francesco del Deserto.',
    'L’anteprima schematica comprende 12 indicatori di sito e 23 unità di terreno. Ad Altino otto elementi seguono la pianta del rilievo aereo georeferenziata, la carta archeologica georeferenziata e le relazioni di scavo. A Torcello il simbolo e la relativa unità di terreno indicano una frequentazione tardoromana sporadica, precedente al quartiere portuale. Ad Ammiana è indicato il sito di una possibile villa. Il colore del legno distingue le testimonianze di scavo a Sparesera e il sito delle opere spondali sulla riva nord di San Francesco del Deserto.'),
  bi('With the former Sparesera bank removed, the surrounding colours show regional water scenarios. Ten cells covering about 67.6 km² change class between the low and high modelled mean sea levels. The Altinum plans are registered with held-out errors of 10.4 m RMS for the aerial survey plan and 3.1 m RMS for the archaeological map. Surveyed archaeological check points and elevations remain open. At Sparesera, the strip’s registration to the excavated trench and independent evidence of the local shoreline remain open. Fifth-century shorelines, elevations and the extent of occupation remain uncertain.',
    'Rimossa la precedente sponda di Sparesera, i colori circostanti mostrano gli scenari idrici regionali. Dieci unità, per circa 67,6 km², cambiano classe tra lo scenario basso e quello alto del livello medio del mare nel modello. Le piante di Altino sono georeferenziate con errori sui punti di verifica di 10,4 m in media quadratica per il rilievo aereo e di 3,1 m per la carta archeologica. Restano da acquisire punti di verifica archeologici rilevati e quote. Restano da verificare la corrispondenza tra il simbolo di Sparesera e la trincea scavata e da reperire riscontri indipendenti sulla linea di riva locale. Le linee di riva del V secolo, le quote e l’estensione della frequentazione restano incerte.'),
]

// Sensitive cells change class between the low and high water scenarios.
const northPhaseGaps = {
  c540: bi('Altinum shows its Roman monuments traced from the registered plans, the episcopal hall at its reported size and the Ghiacciaia survey area. Torcello shows the quay and the warehouse with a possible sixth-century start. The earlier reading of the footings north of the basilica as timber houses can be selected. Markers locate the courtyard foundations at Sparesera, the reclamation at Ammiana and the revetment site at San Francesco del Deserto, whose survival around 540 is uncertain. Twelve of the 25 terrain cells, covering about 67.2 km², change class between the low and high modelled mean sea levels. Exact shorelines, ground levels and the condition of each site around 540 remain unresolved.',
    'Ad Altino sono rappresentati i monumenti romani tracciati dalle piante georeferenziate, l’aula episcopale con le dimensioni riportate e l’area della ricognizione della Ghiacciaia. A Torcello compaiono il molo e il magazzino con un possibile avvio nel VI secolo. Si può selezionare la precedente lettura delle fondazioni a nord della basilica come case lignee. Alcuni simboli localizzano le fondazioni del cortile a Sparesera, la bonifica ad Ammiana e il sito delle opere spondali a San Francesco del Deserto, la cui conservazione intorno al 540 è incerta. Dodici delle 25 unità di terreno, per circa 67,2 km², cambiano classe tra lo scenario basso e quello alto del livello medio del mare nel modello. Restano incerti le linee di riva, le quote del terreno e lo stato di ciascun sito intorno al 540.'),
  c700: bi('The Torcello markers locate evidence of successive phases. The warehouse-to-housing transition and the presence of the early church and baptistery around 700 remain uncertain. The Altinum marker locates the former episcopal hall and the Ammiana marker locates the islet with burials. Ten of the 24 terrain cells, covering about 67.3 km², change class between the low and high modelled mean sea levels.',
    'I simboli di Torcello localizzano testimonianze di fasi successive. Restano incerti il passaggio dal magazzino alle abitazioni e la presenza della prima chiesa e del battistero intorno al 700. Il simbolo di Altino localizza l’antica aula episcopale e quello di Ammiana l’isolotto con le sepolture. Dieci delle 24 unità di terreno, per circa 67,3 km², cambiano classe tra lo scenario basso e quello alto del livello medio del mare nel modello.'),
  c840: bi('Torcello shows the early church floor and baptistery site. Ammiana and Altinum are geographic references. Eleven of the 24 terrain cells, covering about 73.1 km², change class between the low and high modelled mean sea levels. Exact shorelines and ground levels remain unresolved.',
    'A Torcello sono rappresentati il pavimento della prima chiesa e il sito del battistero. Ammiana e Altino sono riferimenti geografici. Undici delle 24 unità di terreno, per circa 73,1 km², cambiano classe tra lo scenario basso e quello alto del livello medio del mare nel modello. Linee di riva e quote del terreno restano incerte.'),
  c1000: bi('Torcello is the bishop’s seat, before the cathedral rebuilding begun in 1008. Three salt-pan complexes lie against the Murano islands. Ammiana and Altinum are geographic references. Eleven of the 25 terrain cells, covering about 73.1 km², change class between the low and high modelled mean sea levels. Exact shorelines and ground levels remain unresolved.',
    'Torcello è sede vescovile, prima della ricostruzione della cattedrale avviata nel 1008. Tre complessi di saline sorgono sul margine delle isole di Murano. Ammiana e Altino sono riferimenti geografici. Undici delle 25 unità di terreno, per circa 73,1 km², cambiano classe tra lo scenario basso e quello alto del livello medio del mare nel modello. Linee di riva e quote del terreno restano incerte.'),
  c1100: bi('Torcello shows the Orseolo cathedral begun in 1008. Three salt-pan complexes lie against the Murano islands. Ammiana and Altinum are geographic references. Twelve of the 25 terrain cells, covering about 137.8 km², change class between the low and high modelled mean sea levels: at the low level of the fit the open lagoon reads as marsh. Exact shorelines and ground levels remain unresolved.',
    'A Torcello è rappresentata la cattedrale orseoliana avviata nel 1008. Tre complessi di saline sorgono sul margine delle isole di Murano. Ammiana e Altino sono riferimenti geografici. Dodici delle 25 unità di terreno, per circa 137,8 km², cambiano classe tra lo scenario basso e quello alto del livello medio del mare nel modello: al livello basso della curva la laguna aperta appare come barena. Linee di riva e quote del terreno restano incerte.'),
  c1120: bi('Torcello shows the Orseolo cathedral with its campanile and Santa Fosca. Three salt-pan complexes lie against the Murano islands, where the abbey of San Cipriano and the church of San Salvatore stand. Ammiana and Altinum are geographic references. Twelve of the 25 terrain cells, covering about 137.8 km², change class between the low and high modelled mean sea levels: at the low level of the fit the open lagoon reads as marsh. Exact shorelines and ground levels remain unresolved.',
    'A Torcello sono rappresentati la cattedrale orseoliana con il campanile e Santa Fosca. Tre complessi di saline sorgono sul margine delle isole di Murano, dove si trovano l’abbazia di San Cipriano e la chiesa di San Salvatore. Ammiana e Altino sono riferimenti geografici. Dodici delle 25 unità di terreno, per circa 137,8 km², cambiano classe tra lo scenario basso e quello alto del livello medio del mare nel modello: al livello basso della curva la laguna aperta appare come barena. Linee di riva e quote del terreno restano incerte.'),
}

const north840ReleaseNote = bi(
  'The Area 5000 phase matrix places stripping and abandonment of the timber house in the late eighth or early ninth century. The Torcello site record describes the excavated floor and hearth as evidence of the earlier dwelling.',
  'La matrice stratigrafica dell’Area 5000 colloca la spoliazione e l’abbandono dell’abitazione lignea tra la fine dell’VIII e l’inizio del IX secolo. La scheda di Torcello descrive il battuto e il focolare rinvenuti come testimonianze dell’abitazione precedente.',
)

// Sensitive cells change class between the low and high water scenarios.
const edgeLimits = {
  '421': bi(
    'The coast, inlets and western flats are schematic. Two of the 11 terrain cells, covering about 46.6 km², change class between the low and high modelled mean sea levels. The position of older Metamauco, named in the 840 pact, remains unresolved. The Fusina piles date to the eighth century. The Sant’Ilario chapel is first recorded in 819, and its earlier history is unresolved.',
    'La costa, le bocche lagunari e le piane di marea occidentali sono schematiche. Due delle 11 unità di terreno, per circa 46,6 km², cambiano classe tra lo scenario basso e quello alto del livello medio del mare nel modello. L’ubicazione dell’antica Metamauco, nominata nel patto dell’840, resta incerta. I pali di Fusina risalgono all’VIII secolo. La cappella di Sant’Ilario è attestata per la prima volta nell’819 e la sua storia precedente resta incerta.',
  ),
  c540: bi(
    'Eleven schematic terrain polygons represent the coast, marshes, tidal flats and lagoon inlets. Three of them, covering about 97.1 km², change class between the low and high modelled mean sea levels. Local archaeological evidence has yet to identify any dwellings here from around 540 or establish how they were built and finished. River mouths, inlet positions and the location of older Metamauco remain unresolved.',
    'Undici poligoni schematici rappresentano la costa, le aree paludose, le piane di marea e le bocche lagunari. Tre di essi, per circa 97,1 km², cambiano classe tra lo scenario basso e quello alto del livello medio del mare nel modello. I riscontri archeologici locali non permettono di individuare eventuali abitazioni risalenti al 540 circa né di stabilire come fossero costruite e rifinite. Restano incerte le foci fluviali, la posizione delle bocche lagunari e l’ubicazione dell’antica Metamauco.',
  ),
  c700: bi(
    'Eleven schematic terrain polygons represent the coast, marshes, tidal flats and lagoon inlets. Three of them, covering about 96.3 km², change class between the low and high modelled mean sea levels. Favero and Serandrei Barbero propose a brief, rapid fall in sea level that exposed lagoon floors in the seventh century; the low water scenario shows how the terrain responds to a lower level. No dated settlement, structure or route is shown here for c. 700. River mouths, inlet positions and the location of older Metamauco remain unresolved.',
    'Undici poligoni schematici rappresentano la costa, le aree paludose, le piane di marea e le bocche lagunari. Tre di essi, per circa 96,3 km², cambiano classe tra lo scenario basso e quello alto del livello medio del mare nel modello. Favero e Serandrei Barbero ipotizzano un breve e rapido abbassamento del livello del mare che nel VII secolo fece emergere i fondali lagunari; lo scenario basso mostra come il terreno risponde a un livello inferiore. Per il 700 circa qui non sono raffigurati insediamenti, strutture o percorsi datati. Restano incerte le foci fluviali, la posizione delle bocche lagunari e l’ubicazione dell’antica Metamauco.',
  ),
  c840: bi(
    'Eleven schematic terrain polygons represent the coast, marshes, tidal flats and lagoon inlets. Three of them, covering about 96.1 km², change class between the low and high modelled mean sea levels. Pins mark present-day Malamocco and the Fusina excavation locality. An edge label points to the area of the later Sant’Ilario abbey, west of the modelled terrain. None of them gives a surveyed position. Older Metamauco, named in the 840 pact, remains unlocated. River mouths and inlet positions remain unresolved.',
    'Undici poligoni schematici rappresentano la costa, le aree paludose, le piane di marea e le bocche lagunari. Tre di essi, per circa 96,1 km², cambiano classe tra lo scenario basso e quello alto del livello medio del mare nel modello. Due segnaposto indicano Malamocco attuale e la località degli scavi di Fusina. Un’etichetta marginale indica la zona della successiva abbazia di Sant’Ilario, a ovest del terreno modellato. Nessuno di essi fornisce una posizione rilevata. L’antica Metamauco, nominata nel patto dell’840, resta da localizzare. Restano incerte le foci fluviali e la posizione delle bocche lagunari.',
  ),
  c1000: bi(
    'Eleven schematic terrain polygons represent the coast, marshes, tidal flats and lagoon inlets. Three of them, covering about 95.8 km², change class between the low and high modelled mean sea levels. Pins mark present-day Malamocco and the Fusina excavation locality, and an edge label points to Sant’Ilario, west of the modelled terrain. Older Metamauco was still inhabited around 1000 but remains unlocated. The San Nicolò monastery on the Lido was founded only in 1053. River mouths and inlet positions remain unresolved.',
    'Undici poligoni schematici rappresentano la costa, le aree paludose, le piane di marea e le bocche lagunari. Tre di essi, per circa 95,8 km², cambiano classe tra lo scenario basso e quello alto del livello medio del mare nel modello. Due segnaposto indicano Malamocco attuale e la località degli scavi di Fusina, e un’etichetta marginale indica Sant’Ilario, a ovest del terreno modellato. L’antica Metamauco era ancora abitata intorno al Mille, ma resta da localizzare. Il monastero di San Nicolò al Lido fu fondato solo nel 1053. Restano incerte le foci fluviali e la posizione delle bocche lagunari.',
  ),
  c1100: bi(
    'Twelve schematic terrain polygons represent the coast, marshes, tidal flats, lagoon inlets and the Lido shore at San Nicolò. Four of them, covering about 160.4 km², change class between the low and high modelled mean sea levels: at the low level of the fit the open lagoon reads as marsh. The San Nicolò monastery, founded in 1053–1063, stands on the shore with its surveyed basilica. Pins mark present-day Malamocco and the Fusina excavation locality, and an edge label points to Sant’Ilario. Older Metamauco remains unlocated; it was lost in 1107–1116. River mouths and inlet positions remain unresolved.',
    'Dodici poligoni schematici rappresentano la costa, le aree paludose, le piane di marea, le bocche lagunari e la riva del Lido a San Nicolò. Quattro di essi, per circa 160,4 km², cambiano classe tra lo scenario basso e quello alto del livello medio del mare nel modello: al livello basso della curva la laguna aperta appare come barena. Il monastero di San Nicolò, fondato nel 1053–1063, sorge sulla riva con la sua basilica rilevata. Due segnaposto indicano Malamocco attuale e la località degli scavi di Fusina, e un’etichetta marginale indica Sant’Ilario. L’antica Metamauco resta da localizzare; andò perduta nel 1107–1116. Restano incerte le foci fluviali e la posizione delle bocche lagunari.',
  ),
  c1120: bi(
    'Twelve schematic terrain polygons represent the coast, marshes, tidal flats, lagoon inlets and the Lido shore at San Nicolò. Four of them, covering about 160.4 km², change class between the low and high modelled mean sea levels: at the low level of the fit the open lagoon reads as marsh. The San Nicolò monastery, founded in 1053–1063, stands on the shore with its surveyed basilica. Pins mark present-day Malamocco and the Fusina excavation locality, and an edge label points to Sant’Ilario. Older Metamauco remains unlocated: by April 1110 its cathedral had gone under the sea and its see had moved to Chioggia, so it is a label only, and no houses are drawn at the new village. River mouths and inlet positions remain unresolved.',
    'Dodici poligoni schematici rappresentano la costa, le aree paludose, le piane di marea, le bocche lagunari e la riva del Lido a San Nicolò. Quattro di essi, per circa 160,4 km², cambiano classe tra lo scenario basso e quello alto del livello medio del mare nel modello: al livello basso della curva la laguna aperta appare come barena. Il monastero di San Nicolò, fondato nel 1053–1063, sorge sulla riva con la sua basilica rilevata. Due segnaposto indicano Malamocco attuale e la località degli scavi di Fusina, e un’etichetta marginale indica Sant’Ilario. L’antica Metamauco resta da localizzare: entro l’aprile 1110 la sua cattedrale era finita sotto il mare e la sede era passata a Chioggia, perciò è solo un’etichetta, e nel nuovo borgo non sono disegnate case. Restano incerte le foci fluviali e la posizione delle bocche lagunari.',
  ),
}

const santaCroce1346Gaps = [
  bi('San Giacomo dall’Orio, San Stae and San Zan Degolà have selectable site markers. Their medieval building phases and forms remain uncertain. The Megio marker indicates the locality of inferred salt storage. The medieval canal mouth and bank remain unresolved.',
    'San Giacomo dall’Orio, San Stae e San Zan Degolà hanno indicatori selezionabili. Restano incerte le fasi e le forme degli edifici medievali. Il punto del Megio indica la zona dell’ipotizzato deposito del sale. Restano incerti lo sbocco e la sponda del rio medievale.'),
  bi('The parish area is translucent so the modeled marsh at high water remains visible. The two western housing examples appear in the low and working scenarios. The five volumes are illustrative, with one example of clay tiles and four placeholder tops. The western settlement margin and the routes of minor canals still need local evidence.',
    'L’area delle contrade è semitrasparente e lascia visibile la palude ricostruita nello scenario di livello alto. I due esempi abitativi occidentali compaiono negli scenari di livello basso e di riferimento. I cinque volumi sono indicativi, con un esempio di manto in coppi e quattro sommità schematiche. Il margine occidentale dell’abitato e i percorsi dei rii richiedono ancora riscontri locali.'),
]

const cannaregio1200Notes = [
  bi('The inferred Cannaregio Canal junction is drawn open near San Geremia. The exact banks and the northwest continuation toward the lagoon remain uncertain. Two fixed overlays indicate wetland localities. Four neutral volumes indicate settlement at district scale. Santi Apostoli is the only place pin in this row. Its 1201 restoration is reported and awaits verification in the original deed or a critical edition.',
    'La confluenza ipotizzata del canale di Cannaregio è rappresentata aperta presso San Geremia. Restano incerte le sponde precise e la prosecuzione verso la laguna a nord-ovest. Due aree fisse indicano zone umide. Quattro volumi neutri indicano l’abitato a scala di sestiere. Santi Apostoli è l’unico segnaposto di questa sezione. Il restauro del 1201 è riportato da una fonte secondaria e attende verifica nell’atto originale o in un’edizione critica.'),
  bi('For this Cannaregio reading, position C refers to regional orientation in both c1200-rivoalto-north cells and every c1200-rivoalto-flats cell. Their local extent, elevations, surface appearance and c. 1200 dates are uncertain (grade D). The northern cells stay classified as land. The flats lie below working water and show model sensitivity from marsh to tidal flat. The Grand Canal cell gives the broad route and inferred presence (C) with schematic banks and bed (D). No local c. 1200 surface, water or bed observation tied to ZMPS is available.',
    'Per questa lettura di Cannaregio il grado C della posizione riguarda l’orientamento regionale nelle due unità c1200-rivoalto-north e in ogni unità c1200-rivoalto-flats. Estensione locale, quote, aspetto e datazione al 1200 circa restano incerti (grado D). Le unità settentrionali restano classificate come emerse. Le piane stanno sotto il livello di riferimento e passano da barena a velma per effetto della sensibilità del modello. L’unità del Canal Grande indica il corso generale e la presenza ipotizzata (C), con sponde e fondo schematici (D). Manca un dato locale intorno al 1200 su suolo, acqua o fondo riferito allo ZMPS.'),
]

const giudeccaNotes = {
  c1200: bi('The marsh and tidal flats, including the western channel approach, cover about 1.072 km² that change class between low and high water. The shoreline and ground elevations are schematic.',
    'La barena e le velme, compreso l’accesso occidentale al canale, coprono circa 1,072 km² che cambiano classe tra il livello basso e quello alto. La linea di riva e le quote del terreno sono schematiche.'),
  c1346: bi('The remaining marsh and tidal flats, including the western channel approach, and the built northern front cover about 1.049 km² that change class between low and high water. The extent and elevation of the possible garden fill are schematic.',
    'La barena residua e le velme, compreso l’accesso occidentale al canale, e il fronte settentrionale edificato coprono circa 1,049 km² che cambiano classe tra il livello basso e quello alto. L’estensione e la quota della possibile bonifica a orto sono schematiche.'),
}

// The ground each row covers. The shared lagoon cells belong to both outer rows (scripts/early-coverage.mjs).
const shared = bi('It shares the lagoon basin, landward wetland margin, mainland rise and eastern barrier with the',
  'Condivide il bacino lagunare, il margine umido di gronda, il rialzo di terraferma e il cordone litoraneo orientale con')
const areaExtents = {
  rivoalto: bi('The Rivoalto islands and tidal flats of the later city, from the northern islands and the Dorsoduro shore to Olivolo, on both sides of the Rivoalto channel. Before c. 1200 this row holds the ground of all seven city areas, Giudecca included.',
    'Le isole e le piane di marea di Rivoalto, nucleo della città successiva, dalle isole settentrionali e dalla riva di Dorsoduro fino a Olivolo, sulle due sponde del canale di Rivoalto. Prima del 1200 circa questa sezione comprende il territorio di tutte e sette le aree della città, Giudecca compresa.'),
  [north]: bi(`The northern lagoon from Altinum and the Sile on the mainland edge to Torcello, Ammiana, Costanziaco, Lio Piccolo, Sant’Erasmo, San Francesco del Deserto and Murano. ${shared.en} Lido and mainland edge.`,
    `La laguna settentrionale, da Altino e dal Sile sul margine di terraferma fino a Torcello, Ammiana, Costanziaco, Lio Piccolo, Sant’Erasmo, San Francesco del Deserto e Murano. ${shared.it} il Lido e il margine di terraferma.`),
  [edge]: bi(`The Lido barrier with the San Nicolò and Malamocco inlets, the Adriatic, and the western tidal flats and mainland margin toward the Brenta. ${shared.en} northern lagoon.`,
    `Il cordone litoraneo del Lido con le bocche di San Nicolò e di Malamocco, l’Adriatico, le piane di marea occidentali e il margine di terraferma verso il Brenta. ${shared.it} la laguna settentrionale.`),
  cannaregio: bi('The northern islands from the Cannaregio Canal by San Geremia to Santi Apostoli, with the Misericordia, the northern marsh fringe and their stretch of the Grand Canal.',
    'Le isole settentrionali dal canale di Cannaregio presso San Geremia fino a Santi Apostoli, con la Misericordia, il margine palustre settentrionale e il relativo tratto di Canal Grande.'),
  castello: bi('Eastern Venice from the Santi Giovanni e Paolo ground to Olivolo, with the settled ground of Bragora and Santa Ternita, the Arsenale and the Olivolo channel.',
    'Venezia orientale dall’area dei Santi Giovanni e Paolo a Olivolo, con il suolo abitato di Bragora e Santa Ternita, l’Arsenale e il canale di Olivolo.'),
  dorsoduro: bi('The southern islands along the Dorsoduro shore to the Punta della Trinità, with their stretch of the Grand Canal.',
    'Le isole meridionali lungo la riva di Dorsoduro fino alla Punta della Trinità, con il relativo tratto di Canal Grande.'),
  'san-marco': bi('From the Rialto bank by San Bartolomeo to the Piazza and the basin, with the San Giorgio Maggiore abbey ground.',
    'Dalla riva di Rialto presso San Bartolomeo alla piazza e al bacino, con il terreno dell’abbazia di San Giorgio Maggiore.'),
  'san-polo': bi('The inner bend of the Grand Canal, from the Rialto market bank to San Silvestro and the Badoer ground by the Frari.',
    'L’ansa interna del Canal Grande, dalla riva del mercato di Rialto a San Silvestro e alla bassura Badoer presso i Frari.'),
  'santa-croce': bi('The western parishes from San Stae to San Giacomo dall’Orio, with the ground at Luprio and the western marsh margin.',
    'Le contrade occidentali da San Stae a San Giacomo dall’Orio, con il terreno di Luprio e il margine palustre occidentale.'),
  giudecca: bi('The Spinale island with the Sant’Eufemia ground, the western church and convent ground, the marsh behind Spinale, the tidal flats and the Giudecca channel.',
    'L’isola di Spinale con il terreno di Sant’Eufemia, il terreno della chiesa e del convento occidentali, la barena alle spalle di Spinale, le velme e il canale della Giudecca.'),
}

// How each row's geometry is made. The inventory derives the grades named in the last sentence.
const terrainGeometry = bi('Land, marsh and water are schematic terrain cells of the early lagoon model at the low, working and high water levels.',
  'Terre emerse, barene e acque sono unità di terreno schematiche del modello della laguna antica, nei livelli d’acqua basso, di riferimento e alto.')
const gradeRule = bi('For each attribute the row takes the weakest grade among its features. N means none of them has that attribute.',
  'Per ciascun attributo la sezione assume il grado più debole tra i suoi elementi. N indica che nessuno di essi possiede quell’attributo.')
const noSite = bi('No dated site is drawn in this row.', 'In questa sezione non è rappresentato alcun sito datato.')
const blockGeometry = bi('Houses and open plots are block groups carried back from the 1500 blocks and clipped to the dated edge of built ground, with wall and roof materials from the research shares for each setting. Canals follow the water of the 1808 cadastre and the courses of canals filled after this edition. Parish churches, campanili, palaces and dated sites have their own records.',
  'Case e lotti liberi sono gruppi di isolati desunti da quelli del 1500 e ritagliati sul limite datato del suolo edificato, con i materiali di muri e coperture assegnati secondo le quote della ricerca per ciascun ambito. I rii seguono le acque del catasto del 1808 e i tracciati dei rii interrati dopo questa edizione. Chiese parrocchiali, campanili, palazzi e siti datati hanno schede proprie.')
const northSites = bi('Altinum’s walls, forum, theatre, possible odeon, amphitheatre and canal are outlines traced from the registered 2007 aerial survey plan and archaeological map. Its harbour gate and episcopal church take their excavated or reported dimensions. The excavated features at Torcello, Sparesera, Ammiana and San Francesco del Deserto are outlines or markers at approximate positions. In c. 540 the Altinum episcopal hall and the Torcello warehouse are inferred volumes.',
  'Mura, foro, teatro, possibile odeon, anfiteatro e canale di Altino sono contorni ricalcati dalla pianta del rilievo aereo del 2007 e dalla carta archeologica, entrambe georeferenziate. La porta-approdo e la chiesa episcopale riprendono le misure di scavo o quelle riportate. Le strutture rinvenute negli scavi di Torcello, Sparesera, Ammiana e San Francesco del Deserto sono contorni o indicatori in posizione approssimativa. Nel 540 circa l’aula episcopale di Altino e il magazzino di Torcello sono volumi ipotetici.')
const northEvidence = bi('Outlines or markers at approximate positions show the excavated evidence at Torcello and, in c. 700, the former episcopal church site at Altinum and the burials at Ammiana.',
  'Contorni o indicatori in posizione approssimativa mostrano le testimonianze di scavo di Torcello e, nel 700 circa, il sito dell’antica chiesa episcopale di Altino e le sepolture di Ammiana.')
const northMedieval = bi('The Torcello cathedral, bell tower and Santa Fosca and the apse of Santi Maria e Donato at Murano are volumes based on the surviving buildings, approximate for the period. Locators, ground patches and settlement groups mark the Torcello baptistery, the Ammiana nunnery and the San Donato bank, and in c. 1346 the San Francesco del Deserto chapel and Murano’s glassmaking. Low settlement groups stand by Murano’s three dated parish churches and the San Cipriano abbey and along the Torcello canal, and in c. 1346 along both banks of Murano’s canal. Locators mark Murano’s churches and Santa Maria degli Angeli, the pievi of Burano and Mazzorbo, and in c. 1346 San Mattia and Santa Caterina of Mazzorbo. Burano and Mazzorbo have no dated ground in these editions, so they take no groups.',
  'La cattedrale di Torcello, il campanile e Santa Fosca e l’abside dei Santi Maria e Donato a Murano sono volumi basati sugli edifici superstiti, approssimativi per il periodo. Indicatori, lembi di terreno e gruppi abitativi segnano il battistero di Torcello, il monastero di Ammiana e la riva di San Donato e, nel 1346 circa, la cappella di San Francesco del Deserto e la lavorazione del vetro a Murano. Bassi gruppi di case sorgono presso le tre chiese parrocchiali datate di Murano e l’abbazia di San Cipriano e lungo il canale di Torcello e, nel 1346 circa, sulle due rive del canale di Murano. Indicatori segnano le chiese di Murano e Santa Maria degli Angeli, le pievi di Burano e Mazzorbo e, nel 1346 circa, San Mattia e Santa Caterina di Mazzorbo. Burano e Mazzorbo non hanno un suolo datato in queste edizioni, perciò non ricevono gruppi di case.')
const edgeMedieval = bi('The San Nicolò al Lido monastery ground and Romanesque basilica, the ground and village groups of New Malamocco and the Brenta course are drawn from their site records. In c. 1346 the Brenta turns south and the early Fusina embankment is added.',
  'Il terreno del monastero di San Nicolò al Lido e la basilica romanica, il terreno e i gruppi abitativi di Malamocco nuova e il corso del Brenta sono disegnati in base alle rispettive schede. Nel 1346 circa il Brenta è deviato verso sud e si aggiunge il primo argine di Fusina.')
const rivoalto1000Sites = bi('The houses, landings, boats, gardens and pens of the civitas strip and the church hamlets are conjectural massing at grade D on the firm and made ground. The churches of c. 1000, the ducal castle, San Marco and the campanile footprint follow their site records.',
  'Case, approdi, barche, orti e recinti della fascia della civitas e dei piccoli abitati attorno alle chiese sono volumi ipotetici di grado D sul suolo stabile e sui terreni di riporto. Le chiese del 1000 circa, il castello ducale, San Marco e l’impronta del campanile seguono le rispettive schede.')
const rivoalto1100Sites = bi('The houses, landings, boats, gardens and pens of the civitas and the church hamlets, a few of them two-level or masonry, and the timber stalls of the Rialto market are conjectural massing at grade D on the firm and made ground. The churches of c. 1100, the Contarini church of San Marco, the old castle, the campanile base, the market block and the San Silvestro vineyard follow their site records.',
  'Case, approdi, barche, orti e recinti della civitas e dei piccoli abitati attorno alle chiese, alcune su due livelli o in muratura, e le bancarelle lignee del mercato di Rialto sono volumi ipotetici di grado D sul suolo stabile e sui terreni di riporto. Le chiese del 1100 circa, la chiesa contariniana di San Marco, il vecchio castello, il basamento del campanile, l’isolato del mercato e la vigna di San Silvestro seguono le rispettive schede.')
const north1100Sites = bi('The Orseolo cathedral at Torcello follows its site record. The conjectural houses round the northern churches are grade D. Place pins locate Torcello, Murano, Ammiana and Altinum at approximate positions.',
  'La cattedrale orseoliana di Torcello segue la sua scheda. Le case ipotetiche attorno alle chiese settentrionali sono di grado D. I segnaposto localizzano Torcello, Murano, Ammiana e Altino in posizione approssimativa.')
const edge1100Sites = bi('The San Nicolò al Lido basilica of 1053–1063 and the ground joining it to the Lido shore are drawn from their site records.',
  'La basilica di San Nicolò al Lido del 1053–1063 e il terreno che la unisce alla riva del Lido sono disegnati in base alle rispettive schede.')
const rivoalto1120Sites = bi('The houses, landings, boats, gardens and pens of the civitas and the church hamlets, a few of them two-level or masonry, are conjectural massing at grade D on the firm and made ground. The timber stalls of the Rialto market take their size, height, roof and timber at grade C from the deeds; their rows and number are conjectural (D). The Gradenigo canal front of 1051 stands on the Grand Canal bank, drawn from its deed. The churches of c. 1120, among them those burned in 1106 and 1117, the Contarini church of San Marco with its west narthex, the old castle, the campanile base, the market block and the locators of the vineyard, the forum and the mint follow their site records.',
  'Case, approdi, barche, orti e recinti della civitas e dei piccoli abitati attorno alle chiese, alcune su due livelli o in muratura, sono volumi ipotetici di grado D sul suolo stabile e sui terreni di riporto. Le bancarelle lignee del mercato di Rialto prendono dagli atti misura, altezza, copertura e legno di grado C; le loro file e il loro numero sono ipotetici (D). Il fronte sul canale dei Gradenigo del 1051 sorge sulla riva del Canal Grande ed è disegnato dal suo atto. Le chiese del 1120 circa, tra cui quelle bruciate nel 1106 e nel 1117, la chiesa contariniana di San Marco con il nartece occidentale, il vecchio castello, il basamento del campanile, l’isolato del mercato e gli indicatori della vigna, del foro e della moneta seguono le rispettive schede.')
const north1120Sites = bi('The Orseolo cathedral, the campanile and Santa Fosca at Torcello, and the churches of San Cipriano and San Salvatore on Murano, follow their site records. The conjectural houses round the northern churches are grade D. Place pins locate Torcello, Murano, Ammiana and Altinum at approximate positions.',
  'La cattedrale orseoliana, il campanile e Santa Fosca a Torcello, e le chiese di San Cipriano e San Salvatore a Murano, seguono le rispettive schede. Le case ipotetiche attorno alle chiese settentrionali sono di grado D. I segnaposto localizzano Torcello, Murano, Ammiana e Altino in posizione approssimativa.')
const north1000Sites = bi('The conjectural houses round the northern churches are grade D. Place pins locate Torcello, Murano, Ammiana and Altinum at approximate positions.',
  'Le case ipotetiche attorno alle chiese settentrionali sono di grado D. I segnaposto localizzano Torcello, Murano, Ammiana e Altino in posizione approssimativa.')
const giudeccaMedieval = bi('The medieval block groups do not cover Giudecca. The Sant’Eufemia ground and settlement blocks, the Giudecca channel and the marsh behind Spinale are drawn from their site records and terrain cells. In c. 1346 part of that marsh is raised as possible garden ground, and the western monastic ground and the Santi Biagio e Cataldo convent ranges are added.',
  'I gruppi di isolati medievali non comprendono la Giudecca. Il terreno e i blocchi abitativi di Sant’Eufemia, il canale della Giudecca e la barena alle spalle di Spinale sono disegnati in base alle rispettive schede e unità di terreno. Nel 1346 circa una parte di quella barena è rialzata come possibile terreno a orti e si aggiungono il terreno monastico occidentale e i corpi del convento dei Santi Biagio e Cataldo.')
// The six sestieri of c. 1200 and c. 1346 take the block groups.
const siteGeometry = {
  rivoalto: {
    '421': noSite, c540: noSite,
    c700: bi('Ground and water patches locate the reclamation dated by excavation at Ca’ Foscari, Teatro Malibran, the former Cinema San Marco and San Lorenzo di Castello, and the canal being filled beneath San Marco.',
      'Lembi di terreno e d’acqua localizzano le colmate datate dagli scavi a Ca’ Foscari, al Teatro Malibran, all’ex Cinema San Marco e a San Lorenzo di Castello, e il canale in corso di interramento sotto San Marco.'),
    c840: bi('The excavated sites show their reclaimed ground, and a marker locates the timber house at Ca’ Vendramin Calergi. The churches of San Lorenzo, San Zaccaria and Olivolo, the ducal castrum and the alternative plans of the first San Marco are inferred volumes. Locators mark the Olivolo island and the San Lorenzo vineyards.',
      'I siti scavati mostrano il terreno bonificato e un indicatore localizza la casa lignea di Ca’ Vendramin Calergi. Le chiese di San Lorenzo, San Zaccaria e Olivolo, il castrum ducale e le piante alternative del primo San Marco sono volumi ipotetici. Due indicatori segnano l’isola di Olivolo e le vigne di San Lorenzo.'),
    c1000: rivoalto1000Sites,
    c1100: rivoalto1100Sites,
    c1120: rivoalto1120Sites,
  },
  [north]: { '421': northSites, c540: northSites, c700: northEvidence, c840: northEvidence, c1000: north1000Sites, c1100: north1100Sites,
    c1120: north1120Sites, c1200: northMedieval, c1346: northMedieval },
  [edge]: { '421': noSite, c540: noSite, c700: noSite, c840: noSite, c1000: noSite, c1100: edge1100Sites, c1120: edge1100Sites, c1200: edgeMedieval, c1346: edgeMedieval },
  giudecca: { c1200: giudeccaMedieval, c1346: giudeccaMedieval },
}
function geometryNote(areaId, eraId) {
  const parts = [terrainGeometry, siteGeometry[areaId]?.[eraId] ?? blockGeometry, gradeRule]
  return bi(parts.map(part => part.en).join(' '), parts.map(part => part.it).join(' '))
}

export const earlyCoverageRows = editionData.flatMap(({ id: eraId, year, citations, accuracy }) =>
  (year < 1200 ? earlyAreaIds : medievalAreaIds).map(areaId => ({
    areaId, eraId, name: areas[areaId],
    // The owner is the area that holds the row, as for the city rows.
    extent: areaExtents[areaId], owner: areas[areaId].en, geometry: geometryNote(areaId, eraId),
    gaps: eraId === '421' && areaId === 'rivoalto' ? [...rivoalto421Gaps, accuracy]
      : areaId === edge && edgeLimits[eraId] ? [edgeLimits[eraId], accuracy]
      : eraId === 'c1346' && areaId === 'santa-croce' ? [...santaCroce1346Gaps, accuracy]
      : [eraId === 'c540' && areaId === 'rivoalto' ? rivoalto540Limit
        : eraId === 'c1000' && areaId === 'rivoalto' ? rivoalto1000Limit
        : eraId === 'c1100' && areaId === 'rivoalto' ? rivoalto1100Limit
        : eraId === 'c1120' && areaId === 'rivoalto' ? rivoalto1120Limit
        : (areaId === north && northPhaseGaps[eraId]) || areaGaps[areaId], accuracy],
    citations: [...new Set([...(areaEvidence[areaId] ?? [sources.dorigo]), ...citations,
      ...(eraId === 'c540' && areaId === 'rivoalto' ? [forti540Citation] : []),
      ...(eraId === 'c700' && areaId === edge ? [sources.faveroEmergence] : []),
      ...(eraId === 'c840' && areaId === edge ? [sources.fusinaAiasub, sources.fusinaPark] : [])])],
    ...(eraId === '421' && areaId === north ? { releaseNotes: north421ReleaseNotes } : {}),
    ...(eraId === 'c840' && areaId === north ? { releaseNotes: [north840ReleaseNote] } : {}),
    ...(eraId === 'c1200' && areaId === 'cannaregio' ? { releaseNotes: cannaregio1200Notes } : {}),
    ...(areaId === 'giudecca' ? { releaseNotes: [giudeccaNotes[eraId]] } : {}),
    ...areaReview(areaId, eraId, undefined, true),
  })))
