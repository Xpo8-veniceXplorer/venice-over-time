import { lagoonModel as model } from './early-lagoon-model.js'
import { rivoalto540Limit } from './early-landscape-sources.js'

export { earlyLandscapeSources, rivoalto540Limit } from './early-landscape-sources.js'
export const earlyLandscapeBounds = model.bounds

const waterDatum = 'm relative to 1897 Punta della Salute tide-gauge zero (ZMPS)'
const waterSources = {
  '421': ['datum', 'index2016', 'central1999', 'north2025', 'north1983'],
  c540: ['datum', 'index2016', 'central1999', 'north2017', 'north2025', 'north1983'],
  c700: ['datum', 'index2016', 'central2017', 'north2017', 'north1983'],
  c840: ['datum', 'index2016', 'central2017', 'north2017', 'north1983'],
  c1000: ['datum', 'index2016', 'central2017', 'north2017', 'north1983'],
  c1050: ['datum', 'index2016', 'central2017', 'north2017', 'north1983'],
  c1100: ['datum', 'index2016', 'central2017', 'north2017', 'north1983'],
  c1120: ['datum', 'index2016', 'central2017', 'north2017', 'north1983'],
  c1160: ['datum', 'index2016', 'central2017', 'north2017', 'north1983'],
  c1200: ['datum', 'index2016', 'central1999', 'north1983'],
  c1346: ['datum', 'index2016', 'central1999', 'north1983', 'stairs'],
  '1500': ['datum', 'stairs'],
}
export const earlySeaLevels = Object.fromEntries(Object.entries(model.editions).map(([eraId, { levels }]) => [
  eraId,
  {
    ...levels,
    datum: waterDatum,
    sourceIds: waterSources[eraId],
  },
]))

const grades = {
  position: 'C',
  footprint: 'D',
  height: 'D',
  // Terrain has no roof in any edition.
  roof: 'N',
  appearance: 'D',
  date: 'C',
}

// Record-level 421 corrections from the historical editor recheck.
const terrain421Grades = {
  '421-adriatic-1': { roof: 'N', date: 'D' },
  '421-altinum-1': { roof: 'N' },
  '421-ammiana-1': { roof: 'N', date: 'D' },
  '421-ammiana-motta-1': { roof: 'N' },
  '421-costanziaco-1': { roof: 'N', date: 'D' },
  '421-costanziaco-la-cura-1': { roof: 'N', date: 'D' },
  '421-east-barrier-1': { roof: 'N', date: 'D' },
  '421-lagoon-1': { roof: 'N', date: 'D' },
  '421-landward-marsh-1': { roof: 'N', date: 'D' },
  '421-lido-barrier-1': { roof: 'N', date: 'D' },
  '421-mainland-1': { roof: 'N', date: 'D' },
  '421-malamocco-inlet-1': { roof: 'N', position: 'D', date: 'D' },
  '421-murano-flats-1': { roof: 'N', date: 'D' },
  '421-northern-margin-1': { roof: 'N', date: 'D' },
  '421-san-francesco-bank-1': { roof: 'N' },
  '421-san-francesco-marsh-1': { roof: 'N', date: 'D' },
  '421-san-nicolo-inlet-1': { roof: 'N', position: 'D', date: 'D' },
  '421-sant-erasmo-1': { roof: 'N', date: 'D' },
  '421-sant-erasmo-inlet-1': { roof: 'N', position: 'D', date: 'D' },
  '421-sile-inflow-1': { roof: 'N', position: 'D', date: 'D' },
  '421-torcello-channel-1': { roof: 'N', position: 'D', date: 'D' },
  '421-torcello-delta-1': { roof: 'N', date: 'D' },
  '421-torcello-occupation-1': { roof: 'N' },
  '421-torcello-shore-1': { roof: 'N', date: 'D' },
  '421-treporti-flats-1': { roof: 'N', date: 'D' },
  '421-western-flats-1': { roof: 'N', date: 'D' },
}

// Individually reviewed c540 cells; no other edition changes.
const terrain540Grades = {
  "c540-ammiana-1": {
    "date": "D"
  },
  "c540-costanziaco-1": {
    "date": "D"
  },
  "c540-costanziaco-la-cura-1": {
    "date": "D"
  },
  "c540-east-barrier-1": {
    "date": "D"
  },
  "c540-lagoon-1": {
    "date": "D"
  },
  "c540-landward-marsh-1": {
    "date": "D"
  },
  "c540-mainland-1": {
    "date": "D"
  },
  "c540-murano-flats-1": {
    "date": "D"
  },
  "c540-northern-margin-1": {
    "date": "D"
  },
  "c540-san-francesco-marsh-1": {
    "date": "D"
  },
  "c540-sant-erasmo-1": {
    "date": "D"
  },
  "c540-sant-erasmo-inlet-1": {
    "position": "D",
    "date": "D"
  },
  "c540-sile-inflow-1": {
    "position": "D",
    "date": "D"
  },
  "c540-torcello-channel-1": {
    "position": "D",
    "date": "D"
  },
  "c540-torcello-delta-1": {
    "date": "D"
  },
  "c540-torcello-shore-1": {
    "date": "D"
  },
  "c540-treporti-flats-1": {
    "date": "D"
  }
}

// Exact-ID corrections from the independent Lido c540–c840 audit. Terrain has no roof.
const lidoTerrainGrades = {
  'c540-adriatic-1': { roof: 'N', date: 'D' },
  'c540-east-barrier-1': { roof: 'N', date: 'D' },
  'c540-lagoon-1': { roof: 'N', date: 'D' },
  'c540-landward-marsh-1': { roof: 'N', date: 'D' },
  'c540-lido-barrier-1': { roof: 'N', date: 'D' },
  'c540-mainland-1': { roof: 'N', date: 'D' },
  'c540-malamocco-inlet-1': { roof: 'N', position: 'D', date: 'D' },
  'c540-san-nicolo-inlet-1': { roof: 'N', position: 'D', date: 'D' },
  'c540-western-flats-1': { roof: 'N', date: 'D' },
  'c700-adriatic-1': { roof: 'N', date: 'D' },
  'c700-east-barrier-1': { roof: 'N', date: 'D' },
  'c700-lagoon-1': { roof: 'N', date: 'D' },
  'c700-landward-marsh-1': { roof: 'N', date: 'D' },
  'c700-lido-barrier-1': { roof: 'N', date: 'D' },
  'c700-mainland-1': { roof: 'N', date: 'D' },
  'c700-malamocco-inlet-1': { roof: 'N', position: 'D', date: 'D' },
  'c700-san-nicolo-inlet-1': { roof: 'N', position: 'D', date: 'D' },
  'c700-western-flats-1': { roof: 'N', date: 'D' },
  'c840-adriatic-1': { roof: 'N', date: 'D' },
  'c840-east-barrier-1': { roof: 'N', date: 'D' },
  'c840-lagoon-1': { roof: 'N', date: 'D' },
  'c840-landward-marsh-1': { roof: 'N', date: 'D' },
  'c840-lido-barrier-1': { roof: 'N', date: 'D' },
  'c840-mainland-1': { roof: 'N', date: 'D' },
  'c840-malamocco-inlet-1': { roof: 'N', position: 'D', date: 'D' },
  'c840-san-nicolo-inlet-1': { roof: 'N', position: 'D', date: 'D' },
  'c840-western-flats-1': { roof: 'N', date: 'D' },
}

// Terrain dates and local channel positions checked against the Rivoalto excavation record.
const rivoaltoTerrainGrades = {
  'c700-dorsoduro-flats-1': { date: 'D' },
  'c700-olivolo-1': { date: 'D' },
  'c700-olivolo-channel-1': { date: 'D', position: 'D' },
  'c700-rivoalto-channel-1': { date: 'D', position: 'D' },
  'c700-rivoalto-flats-1': { date: 'D' },
  'c700-rivoalto-north-1': { date: 'D' },
  'c700-rivoalto-south-1': { date: 'D' },
  'c700-rivoalto-creeks-1': { date: 'D', position: 'D' },
  'c700-rivoalto-marsh-islands-1': { date: 'D' },
  'c840-dorsoduro-flats-1': { date: 'D' },
  'c840-olivolo-1': { date: 'D' },
  'c840-olivolo-channel-1': { date: 'D', position: 'D' },
  'c840-rivoalto-channel-1': { date: 'D', position: 'D' },
  'c840-rivoalto-flats-1': { date: 'D' },
  'c840-rivoalto-north-1': { date: 'D' },
  'c840-rivoalto-south-1': { date: 'D' },
  'c840-rivoalto-creeks-1': { date: 'D', position: 'D' },
  'c840-rivoalto-marsh-islands-1': { date: 'D' },
  'c840-san-marco-settlement-ground-1': { date: 'D' },
  'c840-san-marco-tidal-basin-1': { date: 'D', position: 'D' },
  'c700-san-marco-settlement-ground-1': { date: 'D' },
  'c840-early-church-ground-1': { date: 'D' },
}

// Ground where dated finds or churches put people before 900 and the regional proxies had water
// (research/data/early-lagoon/landforms.py).
// Sources a ground cell adds in one edition only: the Torcello excavations of c. 700 and the San Moisè church of c. 840.
const groundSources = {
  'c700-torcello-shore-1': ['torcello-scavata-2', 'calaon-2021'],
  'c840-san-marco-settlement-ground-1': ['gelichi-ferri-moine-churches'],
}
const groundNotes = {
  'c840-priuli-manfrin-marsh-1': {
    en: 'Excavators found a brushwood surface at the south-east end of the courtyard of Palazzo Priuli Manfrin. It dates to 772–977, most probably 772–906. The small patch of marsh marks the find on wet ground. Its outline and height are conjectural. The reed mat and fence came later.',
    it: 'Gli scavi all’estremità sudorientale del cortile di Palazzo Priuli Manfrin hanno restituito un piano di ramaglie datato al 772–977, più probabilmente al 772–906. Il piccolo tratto di barena indica il ritrovamento su terreno umido. Perimetro e quota sono ipotetici. La stuoia di canne e lo steccato sono successivi.',
  },
  'c700-torcello-shore-1': {
    en: 'Timber houses on clay make-up of the early 8th century in Area 5000 and Area 6000, about 180 m apart, and a 7th-century quay traced for 200–300 m put people across the core of the low island at c. 700. The model therefore draws the island just above the land threshold at working water; at high water it reads as marsh. The houses stand on 2–4 ha of it. The place is inferred from the excavations (C). Outline, area and ground level are schematic (D).',
    it: 'Case lignee su riporti d’argilla dell’inizio dell’VIII secolo nell’Area 5000 e nell’Area 6000, a circa 180 m l’una dall’altra, e una banchina del VII secolo riconoscibile per 200–300 m collocano intorno al 700 una presenza umana in tutto il nucleo dell’isola bassa. Il modello rappresenta perciò l’isola appena sopra la soglia della terra emersa con l’acqua di riferimento; con l’acqua alta appare come barena. Le case ne occupano da 2 a 4 ha. La posizione è dedotta dagli scavi (C). Perimetro, superficie e quota sono schematici (D).',
  },
  'c700-san-marco-settlement-ground-1': {
    en: 'Two patches of ground where dated finds put people at c. 700, on what the cores show was water or mudflat. On the north side of the later Piazza, walls attributed to San Geminiano and about ten burials reported as 7th–8th century need a dry church and churchyard: the patch holds the 5–15 households of its burying community on about 1.4 ha. Near San Moisè, piles and bank works of the 7th century at the former Cinema San Marco make a patch of 0.15 ha. The places are inferred from the finds (C). Outlines, areas, ground level and date are schematic (D).',
    it: 'Due aree emerse dove reperti datati collocano una presenza umana intorno al 700, su terreni che i carotaggi indicano come acqua o velma. Sul lato nord della futura Piazza, muri attribuiti a San Geminiano e una decina di sepolture riferite al VII–VIII secolo richiedono una chiesa e un cimitero all’asciutto: l’area accoglie su circa 1,4 ha i 5–15 nuclei familiari della comunità che vi seppelliva. Presso San Moisè, pali e opere di sponda del VII secolo all’ex Cinema San Marco formano un’area di 0,15 ha. Le posizioni sono dedotte dai reperti (C). Perimetri, superfici, quota e data sono schematici (D).',
  },
  'c840-san-marco-settlement-ground-1': {
    en: 'Made ground round the ducal seat. The palace and the first San Marco stand on canals filled in 650–770, as the cores under the basilica show (about 2.2 ha). San Geminiano keeps its ground of c. 700 (about 1.4 ha), and at San Moisè the ground of the 7th-century bank works now holds the church (about 0.35 ha). Between them the rio Batario and the open Piazza stay water, since the sources date their fill to the late 12th century. The ground is therefore about 4 ha, at the low end of the 4–6 ha the research gives the ducal core. The places are inferred (C). Outlines, areas, ground level and date are schematic (D).',
    it: 'Terreno di riporto intorno alla sede ducale. Il palazzo e il primo San Marco sorgono su canali interrati nel 650–770, come mostrano i carotaggi sotto la basilica (circa 2,2 ha). San Geminiano conserva il terreno del 700 circa (circa 1,4 ha) e a San Moisè il terreno delle opere di sponda del VII secolo accoglie ora la chiesa (circa 0,35 ha). Tra le due aree il rio Batario e la Piazza aperta restano acqua, perché le fonti ne datano l’interramento alla fine del XII secolo. Il terreno misura quindi circa 4 ha, al limite inferiore dei 4–6 ha che la ricerca assegna al nucleo ducale. Le posizioni sono dedotte (C). Perimetri, superfici, quota e data sono schematici (D).',
  },
  'c840-early-church-ground-1': {
    en: 'Small patches of ground under three churches of c. 840 that the regional proxies leave in water: San Severo, where Justinian lodged before Leo V’s death in December 820; San Gregorio at the mouth of the Grand Canal, near which conspirators were hanged in the 820s; and San Servolo, whose monks lived in 819 “in a narrow place among the marshes”. A church stood on dry ground, so each patch holds a church of 13 × 18 m with its yard, about 0.1–0.25 ha. The places follow the churches (C). Outlines, areas, ground level and date are schematic (D).',
    it: 'Piccole aree emerse sotto tre chiese dell’840 circa che il modello regionale lascia in acqua: San Severo, dove Giustiniano alloggiò prima della morte di Leone V nel dicembre 820; San Gregorio alla foce del Canal Grande, presso cui negli anni Venti del IX secolo furono impiccati dei congiurati; e San Servolo, i cui monaci vivevano nell’819 “in un luogo stretto tra le barene”. Una chiesa sorgeva all’asciutto, perciò ogni area accoglie una chiesa di 13 × 18 m con il suo sagrato, circa 0,1–0,25 ha. Le posizioni seguono le chiese (C). Perimetri, superfici, quota e data sono schematici (D).',
  },
}

const before900 = new Set(['421', 'c540', 'c700', 'c840'])
// The editions on the natural Rivoalto archipelago: those before 900, c. 1000, c. 1100, c. 1120 and c. 1160
// (research/data/early-lagoon/build.py).
const after1000 = new Set(['c1000', 'c1050', 'c1100', 'c1120', 'c1160'])
const natural = new Set([...before900, ...after1000])
// c. 1000, c. 1100 and c. 1120 stand on the c. 840 terrain: their cells take the reviewed grades, notes and sources of the
// c. 840 cell of the same zone, unless terrain1000Notes, terrain1100Notes, terrain1120Notes and terrain1000Grades below
// give their own.
const reviewedId = (/** @type {string} */ eraId, /** @type {string} */ id) =>
  after1000.has(eraId) ? id.replace(/^c1(?:[01][02]|16|05)0-/, 'c840-') : id

// The channels and salt marshes of the 2002 survey, before 900 and from c. 1000 to c. 1160 (research/data/early-lagoon/bathymetry.py).
const bathymetryGrades = {
  'lagoon-channels': { position: 'D', date: 'D' },
  'lagoon-marshes': { position: 'D', date: 'D' },
}
const bathymetryNotes = {
  'lagoon-channels': {
    en: 'The 2002 survey shows where channels lay on the modern lagoon bed. The model omits the identified port basins and dredged corridors. Dated cores or excavations would be needed to locate individual channels in this edition. Their positions, outlines, beds and dates are schematic (D).',
    it: 'Il rilievo del 2002 documenta i tracciati dei canali sul fondale moderno. Il modello esclude i bacini portuali e i tratti dragati identificati. Per localizzare i singoli canali in questa edizione servirebbero carotaggi o scavi datati. Posizioni, perimetri, fondali e date sono schematici (D).',
  },
  'lagoon-marshes': {
    en: 'The salt marshes of the 2002 lagoon survey: ground above mean sea level. Between 1927 and 2002 the lagoon lost more than half its salt marsh, so these are a minimum. Position, outline, height and date are schematic for this edition (D).',
    it: 'Le barene del rilievo lagunare del 2002: terreni sopra il livello medio del mare. Tra il 1927 e il 2002 la laguna ha perso oltre metà delle barene, perciò queste sono un minimo. Posizione, perimetro, quota e data sono schematici per questa edizione (D).',
  },
  // Between the channels the open basin is shallow tidal flat.
  lagoon: {
    en: 'At the working level the model places the flats between the channels 0.25 m below the water surface. At other levels the same ground can change class. The lagoon has deepened since 1927, most of all south of Venice, so the 2002 depths of the basin are not used. Outline, depth and date are schematic (D).',
    it: 'Nello scenario di riferimento il modello colloca le velme tra i canali 0,25 m sotto il pelo dell’acqua. Con gli altri livelli lo stesso terreno può cambiare classe. La laguna si è approfondita dal 1927, soprattutto a sud di Venezia, perciò le profondità del bacino nel 2002 non sono usate. Perimetro, profondità e data sono schematici (D).',
  },
}
// From c. 1200 through 1500 build.py splits the open basin along the 2002 channels (BASIN_FLATS in landforms.py) and adds no
// salt marsh. The survey is an undated template there: the channels and both depths are assigned.
const medievalBasin = new Set(['c1200', 'c1346', '1500'])
const medievalBasinNotes = {
  'san-servolo-ground': {
    en: 'The grant to nuns from Metamauco, a gift to the convent in 1205 and the names of two abbesses in 1324 and 1341 support continued occupation. The model carries forward about a quarter of a hectare of dry ground from c. 1160. The size, shore and height of the island are estimates. No plan of the medieval convent is known.',
    it: 'La concessione alle monache di Metamauco, un dono al monastero nel 1205 e i nomi di due badesse nel 1324 e nel 1341 indicano una continuità di occupazione. Il modello conserva circa un quarto di ettaro di terra emersa dalla carta del 1160 circa. Dimensioni, riva e quota dell’isola sono stime. Non si conosce la pianta del monastero medievale.',
  },
  'lagoon-channels': {
    en: 'These channels are projected back from the 2002 survey of the lagoon bed. The model omits the identified port basins and dredged corridors. No dated evidence places any of these channels in this edition; dated cores or excavations would be needed to locate them. The model sets their beds 1.6 m below working water, a value that is not taken from the survey. Position, outline, depth and date are schematic (D).',
    it: 'Questi canali sono proiettati all’indietro dal rilievo del fondale lagunare del 2002. Il modello esclude i bacini portuali e i tratti dragati identificati. Nessuna testimonianza datata colloca questi canali in questa edizione; per localizzarli servirebbero carotaggi o scavi datati. Il modello ne pone il fondo 1,6 m sotto il livello dell’acqua di riferimento, un valore che non proviene dal rilievo. Posizione, perimetro, profondità e data sono schematici (D).',
  },
  lagoon: {
    en: 'The model sets the flats between the channels 0.25 m below working water, the depth it uses at c. 1160. At other water levels the same ground can change class. No dated sounding gives this depth. The lagoon has deepened since 1927, most of all south of Venice, so the 2002 depths of the basin are not used. The edges against the channels follow the 2002 survey. Outline, depth and date are schematic (D).',
    it: 'Il modello pone le velme tra i canali 0,25 m sotto il livello dell’acqua di riferimento, la profondità adottata per il 1160 circa. Con altri livelli dell’acqua lo stesso terreno può cambiare classe. Nessuno scandaglio datato attesta questa profondità. La laguna si è approfondita dal 1927, soprattutto a sud di Venezia, perciò le profondità del bacino nel 2002 non sono usate. I margini verso i canali seguono il rilievo del 2002. Perimetro, profondità e data sono schematici (D).',
  },
}
// A patch whose flats are too narrow to draw stays whole at the depth of the channels.
const medievalBasinWholeNote = {
  en: 'The flats in this part of the basin are too narrow to draw against the channels of the 2002 survey, so the model keeps it whole at the depth of the channels, 1.6 m below working water. No dated sounding gives this depth. Outline, depth and date are schematic (D).',
  it: 'In questa parte del bacino le velme sono troppo strette per essere distinte dai canali del rilievo del 2002: il modello la mantiene intera alla profondità dei canali, 1,6 m sotto il livello dell’acqua di riferimento. Nessuno scandaglio datato attesta questa profondità. Perimetro, profondità e data sono schematici (D).',
}
// The Rivoalto islands before 900, drawn on the pattern of Ammerman's island map (research/data/early-lagoon/archipelago.py).
const archipelagoNotes = {
  'rivoalto-marsh-islands': {
    en: 'Marsh round the firm ground of the early islands, and marsh islands where the research places marsh: Canaleclo, the ground between Luprio and Dorsoduro, the Frari ponds and Castello. The islands follow the pattern of Ammerman’s map of the early archipelago, which is not traced, and its area of marsh in each band of longitude, about 82–83 ha in all, most of it in the west and in Castello. No outline follows the canals of the later town. Their place is inferred (C). Outlines, areas, ground level and date are schematic (D).',
    it: 'Barene intorno al suolo stabile delle prime isole, e isole di barena dove la ricerca colloca la palude: Canaleclo, i terreni tra Luprio e Dorsoduro, gli stagni dei Frari e Castello. Le isole seguono il disegno della carta dell’arcipelago delle origini di Ammerman, senza ricalcarla, e la sua superficie di barena in ogni fascia di longitudine, circa 82–83 ha in tutto, per lo più a ovest e a Castello. Nessun perimetro segue i canali della città più tarda. La posizione è dedotta (C). Perimetri, superfici, quota e data sono schematici (D).',
  },
  'rivoalto-creeks': {
    en: 'Tidal channels 14–24 m wide run through the marsh halfway between neighbouring parishes, with four schematic ponds placed from later written records: the lacus Badovariorum (named in 1038), the lake of Luprio, the lago dei Frari (13th century) and the piscina of San Silvestro. Where they lay, and whether they existed in 421, c. 540, c. 700 or c. 840, is unresolved. None follows a canal of the later town. Courses, widths, beds and dates are schematic (D).',
    it: 'Canali di marea larghi 14–24 m attraversano le barene a metà strada tra parrocchie vicine, con quattro chiari schematici collocati in base a fonti scritte più tarde: il lacus Badovariorum (citato nel 1038), il lago di Luprio, il lago dei Frari (XIII secolo) e la piscina di San Silvestro. Dove si trovassero, e se esistessero già nel 421, intorno al 540, al 700 o all’840, resta da accertare. Nessuno segue un canale della città più tarda. Tracciati, larghezze, fondali e date sono schematici (D).',
  },
  'rivoalto-north': {
    en: 'The firm ground of the early islands, on rises round the parishes and excavations the research places on natural ground: the Grand Canal bend at San Polo and Sant’Agostin, the left bank from Rialto to San Zaccaria, the Gemine and smaller rises in the west. It follows the pattern of Ammerman’s map of the early archipelago, which is not traced, and its area of firm ground in each band of longitude, about 70 ha in all; the map’s firm ground on the later Giudecca stays tidal flat here. The model draws it as dry land from c. 700; in 421 and c. 540 it lies at marsh level. The place of the rises is inferred (C). Outlines, areas, ground level and date are schematic (D).',
    it: 'Il suolo stabile delle prime isole, sui dossi intorno alle parrocchie e agli scavi che la ricerca colloca su terreno naturale: l’ansa del Canal Grande a San Polo e Sant’Agostin, la riva sinistra da Rialto a San Zaccaria, le Gemine e dossi minori a ovest. Segue il disegno della carta dell’arcipelago delle origini di Ammerman, senza ricalcarla, e la sua superficie di suolo stabile in ogni fascia di longitudine, circa 70 ha in tutto; il suolo stabile che la carta pone sulla futura Giudecca resta qui velma. Il modello lo rappresenta come terra emersa dal 700 circa; nel 421 e intorno al 540 è al livello della barena. La posizione dei dossi è dedotta (C). Perimetri, superfici, quota e data sono schematici (D).',
  },
  olivolo: {
    en: 'The firm ground of Olivolo, the island of San Pietro di Castello: about 8 ha round the episcopal precinct, with marsh between it and the Gemine. The model draws it as dry land from c. 700; in 421 and c. 540 it lies at marsh level. The place is inferred (C). Outline, area, ground level and date are schematic (D).',
    it: 'Il suolo stabile di Olivolo, l’isola di San Pietro di Castello: circa 8 ha intorno al recinto episcopale, con barene tra l’isola e le Gemine. Il modello lo rappresenta come terra emersa dal 700 circa; nel 421 e intorno al 540 è al livello della barena. La posizione è dedotta (C). Perimetro, superficie, quota e data sono schematici (D).',
  },
}
archipelagoNotes['rivoalto-south'] = archipelagoNotes['rivoalto-north']
const archipelagoIslands = new Set(['rivoalto-north', 'rivoalto-south'])

// What c. 1000 adds to the archipelago of c. 840 (research/data/early-lagoon/archipelago_c1000.py), and the cells it
// changes. Terrain has no roof.
const terrain1000Notes = {
  'olivolo-channel': {
    en: 'This tidal passage through the marshes between the Gemine and Olivolo leaves room for the salt works recorded in 1106 and the property at Santa Ternita recorded in 1130. The same channel is used from about 1000 to 1160. No source fixes its course, width or banks.',
    it: 'Il passaggio di marea tra le barene delle Gemine e di Olivolo lascia spazio alle saline attestate nel 1106 e al bene di Santa Ternita documentato nel 1130. Il modello mantiene lo stesso canale dal 1000 al 1160 circa. Nessuna fonte ne determina il tracciato, la larghezza o le rive.',
  },
  'rivoalto-made-ground': {
    en: 'Made ground of c. 1000, about 30 ha: Pietro Tribuno’s civitas strip from the ducal castle to Santa Maria Zobenigo, eastern Dorsoduro along the Giudecca canal, the reclamations towards Castello licensed in 864–887, the small Rialto island round San Giovanni Elemosinario, and fills round the parishes of the upper bend and Luprio that join San Marco to the Rialto rise. The Grand Canal’s banks advance onto it. The natural firm ground of c. 840 is unchanged, so with the ducal ground the Rialto group holds about 104 ha of firm and made ground. It stands 0.45 m above the water, close to the construction surface of about 1000 found at Sant’Agostin, probably laid when its church was built: dry at low and working water, wet at high water. The places follow the texts and the parishes (C). Outlines, areas and height are schematic (D).',
    it: 'Terreni di riporto del 1000 circa, circa 30 ha: la fascia della civitas di Pietro Tribuno dal castello ducale a Santa Maria Zobenigo, Dorsoduro orientale lungo il canale della Giudecca, le bonifiche verso Castello concesse tra l’864 e l’887, la piccola isola di Rialto intorno a San Giovanni Elemosinario e gli interramenti attorno alle parrocchie dell’ansa superiore e di Luprio, che uniscono San Marco al dosso di Rialto. Le rive del Canal Grande vi avanzano sopra. Il suolo stabile naturale dell’840 circa non cambia, perciò con il terreno ducale il gruppo di Rialto conta circa 104 ha di suolo stabile e di riporto. Il terreno sta 0,45 m sopra l’acqua, vicino al piano di cantiere del 1000 circa rinvenuto a Sant’Agostin, probabilmente legato alla costruzione della chiesa: asciutto con acqua bassa e di riferimento, bagnato con acqua alta. Le posizioni seguono i testi e le parrocchie (C). Perimetri, superfici e quota sono schematici (D).',
  },
  'rivoalto-lakes': {
    en: 'About 11 ha of lakes and ponds. The lakes of the written record grow to their size at c. 1000: the lacus Badovariorum, a mill lake by 1038, the lake of Luprio, and the lago dei Frari with the ponds at San Tomà, San Stin and San Pantalon. The piscina Poncianica lies north-west of San Giovanni Elemosinario, and the piscina di San Silvestro shrinks round its church. About twenty smaller ponds lie in the marsh; the later city had about sixty. The model keeps the same lakes and ponds from c. 1000 to c. 1160. The attested lakes’ places are inferred, the ponds’ are not, and every outline, area, depth and date is schematic (D).',
    it: 'Circa 11 ha di laghi e stagni. I laghi delle fonti scritte raggiungono l’estensione del 1000 circa: il lacus Badovariorum, lago da mulino nel 1038, il lago di Luprio e il lago dei Frari con gli stagni di San Tomà, San Stin e San Pantalon. La piscina Poncianica si trova a nord-ovest di San Giovanni Elemosinario, e la piscina di San Silvestro si restringe attorno alla sua chiesa. Una ventina di stagni minori si apre nelle barene; la città più tarda ne contava una sessantina. Il modello mantiene gli stessi laghi e stagni dal 1000 al 1160 circa. Le posizioni dei laghi attestati sono dedotte, quelle degli stagni no, e ogni perimetro, superficie, profondità e data è schematico (D).',
  },
  'san-gregorio-marsh': {
    en: 'The model leaves marsh south of San Gregorio towards the later Rio Terà dei Catecumeni. Records of filling from 1200 and references to the marsh in 1263–1292 suggest that wet ground persisted here. The church helps locate the area. Its earlier extent and level are uncertain.',
    it: 'Il modello conserva una palude a sud di San Gregorio verso il futuro Rio Terà dei Catecumeni. Gli interramenti documentati dal 1200 e le menzioni della palude tra il 1263 e il 1292 suggeriscono che qui persistessero terreni umidi. La chiesa aiuta a individuare la zona. L’estensione e la quota in epoca anteriore restano incerte.',
  },
  'rivoalto-salt-pans': {
    en: 'One salt-pan complex of about 12 ha: closed water behind dikes. Hocquet documents one complex in Venice in 1000–1050, and salt pans on the margins of the Luprio marsh until about 1107, in west Dorsoduro until 1081 and in Castello from before 1046. None is documented before 958. The Luprio margin is chosen, on the flats west of the marsh between Luprio and Dorsoduro. The outline is an approximate extent of the basins, drawn with a dike round it; the pans and channels inside are not drawn. The zones are documented (B); the choice, place, outline and area are schematic (D).',
    it: 'Un complesso di saline di circa 12 ha: acqua chiusa da argini. Hocquet documenta un complesso a Venezia nel 1000–1050, e saline ai margini della palude di Luprio fino al 1107 circa, a Dorsoduro occidentale fino al 1081 e a Castello da prima del 1046. Nessuna salina è documentata prima del 958. È scelto il margine di Luprio, sulle velme a ovest della palude tra Luprio e Dorsoduro. Il perimetro indica un’estensione approssimativa dei bacini, disegnata con un argine tutto intorno; le vasche e i canali interni non sono rappresentati. Le zone sono documentate (B); la scelta, la posizione, il perimetro e la superficie sono schematici (D).',
  },
  'murano-salt-pans': {
    en: 'Hocquet counts five salt works at Murano in 1000–1050. The map represents three, each about 10 ha of water enclosed by dikes. Their positions, outlines and areas are schematic (D). The March 958 grant places De Arcones between the Murano marsh and ducal land, beside the channels to Torcello and Barbarano. The name drops out of the record after 958. None of the three outlines can be identified with De Arcones.',
    it: 'Hocquet conta cinque complessi di saline a Murano nel 1000–1050. La carta ne rappresenta tre, ciascuno con circa 10 ettari di acqua racchiusa da argini. Posizioni, perimetri e superfici sono schematici (D). La concessione del marzo 958 situa De Arcones tra la palude di Murano e i terreni ducali, lungo i canali per Torcello e di Barbarano. Il nome scompare dalla documentazione dopo il 958. Nessuno dei tre perimetri si può identificare con De Arcones.',
  },
  'san-giorgio-ground': {
    en: 'The dry ground of San Giorgio Maggiore in 982: the church with its building and the vineyard beside it, about 1 ha at +0.6 m like the early churches. The place follows the church (C). Outline, area and height are schematic (D).',
    it: 'Il suolo asciutto di San Giorgio Maggiore nel 982: la chiesa con il suo edificio e la vigna accanto, circa 1 ha a +0,6 m come le prime chiese. La posizione segue la chiesa (C). Perimetro, superficie e quota sono schematici (D).',
  },
  'san-giorgio-marsh': {
    en: 'The marshes of San Giorgio in the 982 grant, round the church ground and the mill lake. The grant names no place on the island, so position, outline, area and height are schematic (D).',
    it: 'Le paludi di San Giorgio nella concessione del 982, intorno al suolo della chiesa e al lago del mulino. La concessione non indica luoghi sull’isola, perciò posizione, perimetro, superficie e quota sono schematici (D).',
  },
  'san-giorgio-mill-lake': {
    en: 'The lake where a ducal mill had stood, to be rebuilt in 982: about 1.5 ha of closed water. A tide-mill lake was 1–5 ha. Its place on the island, outline and depth are schematic (D).',
    it: 'Il lago dove era sorto un mulino ducale, da ricostruire nel 982: circa 1,5 ha di acqua chiusa. Un lago da mulino a marea misurava 1–5 ha. Posizione sull’isola, perimetro e profondità sono schematici (D).',
  },
  'rivoalto-marsh-islands': {
    en: 'Marsh round the firm ground of the islands, and marsh islands where the research places marsh: Canaleclo, the ground between Luprio and Dorsoduro, the Frari ponds and Castello. By c. 1000 lakes and ponds have taken about 7 ha of the marsh of c. 840, and made ground about 4 ha. The redrawn Olivolo channel leaves about 4 ha of new marsh, so about 74 ha remain, without houses. The pattern follows Ammerman’s map of the early archipelago, which is not traced. The place is inferred (C). Outlines, areas, ground level and date are schematic (D).',
    it: 'Barene intorno al suolo stabile delle isole, e isole di barena dove la ricerca colloca la palude: Canaleclo, i terreni tra Luprio e Dorsoduro, gli stagni dei Frari e Castello. Intorno al 1000 laghi e stagni hanno occupato circa 7 ha delle barene dell’840 circa e gli interramenti circa 4 ha. Il canale di Olivolo, ridisegnato, lascia circa 4 ha di nuova barena, perciò ne restano circa 74 ha, senza case. Il disegno segue la carta dell’arcipelago delle origini di Ammerman, senza ricalcarla. La posizione è dedotta (C). Perimetri, superfici, quota e data sono schematici (D).',
  },
  'rivoalto-creeks': {
    en: 'Tidal channels 14–24 m wide through the marsh, as at c. 840, less the stretches that the lakes, and in a few places the made ground, of c. 1000 now cover. The lakes and ponds are a cell of their own. Courses, widths, beds and dates are schematic (D).',
    it: 'Canali di marea larghi 14–24 m attraverso le barene, come intorno all’840, meno i tratti occupati dai laghi e, in pochi punti, dai terreni di riporto del 1000 circa. Laghi e stagni formano una cella a parte. Tracciati, larghezze, fondali e date sono schematici (D).',
  },
  'rivoalto-channel': {
    en: 'The Grand Canal at c. 1000 follows the course of c. 840 between banks advanced by fill: about 58–84 m wide north of Rialto and 116–122 m to the south, within the 50–90 m and 90–130 m the research gives, against 60–100 m and 130–150 m at c. 840. Its course, widths, banks and bed are schematic (D).',
    it: 'Intorno al 1000 il Canal Grande segue il corso dell’840 circa tra rive avanzate con interramenti: largo circa 58–84 m a nord di Rialto e 116–122 m più a sud, entro i 50–90 m e i 90–130 m indicati dalla ricerca, contro i 60–100 m e i 130–150 m dell’840 circa. Corso, larghezze, rive e fondale sono schematici (D).',
  },
  // Open from c. 1000 to c. 1160: the later editions inherit this note. The default grades hold (position and date C,
  // the rest D), and the landform's height is measured from working water.
  'rio-batario': {
    en: 'The Rio Batario crossed the site of the later Piazza. Across the Piazza the model follows the course in di Lenardo et al. (2025, fig. 1), a modern reconstruction and not a survey of the banks. North of it the model leads the rio into the Rio del Cappello, whose water is known from the 1808 land register. Carrying that later water back to this date, and joining the two, is an inference. The position is therefore inferred (C). The width of about 16 m is assigned, within the 8–20 m the atlas allows a secondary rio, and the bed is set 1.35 m below working water. In 1892 Berchet reported masonry banks 5.10 m apart along a 16.70 m stretch. Their date and exact alignment are unknown. The model’s width and bed level are schematic (D). When the rio first opened is unknown. Tradition has it filled under Doge Sebastiano Ziani, in the works of 1172–1178, and di Lenardo et al. (§3.1) write “probably buried in 1172”. The model therefore keeps it open here by default (date C).',
    it: 'Il rio Batario attraversava l’area della futura Piazza. Nella Piazza il modello segue il corso indicato da di Lenardo et al. (2025, fig. 1), una ricostruzione moderna e non un rilievo delle rive. Più a nord il modello conduce il rio nel Rio del Cappello, la cui acqua è nota dal catasto del 1808. Riportare a questa data quell’acqua più tarda, e unire i due tratti, è un’ipotesi. La posizione è quindi dedotta (C). La larghezza di circa 16 m è assegnata, entro gli 8–20 m che l’atlante ammette per un rio secondario, e il fondo è posto 1,35 m sotto il livello dell’acqua di riferimento. Nel 1892 Berchet segnalò rive in muratura distanti 5,10 m per un tratto di 16,70 m. Data e tracciato esatto sono ignoti. Larghezza e quota del fondo nel modello sono schematiche (D). Non si sa quando il rio si sia aperto. La tradizione lo dice interrato sotto il doge Sebastiano Ziani, nei lavori del 1172–1178, e di Lenardo et al. (§3.1) scrivono «probably buried in 1172». Il modello lo mantiene quindi aperto in questa edizione per impostazione predefinita (data C).',
  },
  'san-marco-settlement-ground': {
    en: 'Made ground round the ducal seat, as at c. 840: the palace and the first San Marco on canals filled in 650–770, San Geminiano and San Moisè. It covers about 3.7 ha, less than at c. 840 because the model now draws the rio Batario and the small square separately. By c. 1000 Pietro Tribuno’s civitas strip of made ground reaches it from Santa Maria Zobenigo as far as the rio Batario, which crossed the site of the later Piazza until, by historical accounts, it was filled when Ziani more than doubled the square in 1172–1178. In front of San Marco a smaller square already ended just west of the campanile. The reconstructed square leaves the Batario open. The places are inferred (C). Outlines, areas, ground level and date are schematic (D).',
    it: 'Terreno di riporto intorno alla sede ducale, come intorno all’840: il palazzo e il primo San Marco su canali interrati nel 650–770, San Geminiano e San Moisè. Misura circa 3,7 ha, meno che intorno all’840 perché il modello disegna ora a parte il rio Batario e la piccola piazza. Intorno al 1000 la fascia di riporto della civitas di Pietro Tribuno lo raggiunge da Santa Maria Zobenigo fino al rio Batario, che attraversava l’area della futura Piazza finché, secondo le fonti storiche, fu interrato quando Ziani più che raddoppiò la piazza nel 1172–1178. Davanti a San Marco una piazza più piccola finiva già appena a ovest del campanile. La piazza ricostruita lascia aperto il Batario. Le posizioni sono dedotte (C). Perimetri, superfici, quota e data sono schematici (D).',
  },
  'san-marco-campanile-ground': {
    en: 'The small square in front of the first San Marco, round the campanile base. Lorenzoni has it close “all’incirca subito ad occidente del campanile” until Ziani enlarged it, and di Lenardo et al. (§3.1) have the Rio Batario cross it about 60 m from the basilica, so the model draws about 0.38 ha from the church front to the bank of the rio, round the tower’s base of 912, 12 m square (Procuratoria) (position and footprint C). It lies level with the ducal ground, at 0.9 m in the model: the church repaired after 976 and the tower’s foundations of 912 stand on that ground, and the square between them is taken at their level (height C). It is trodden earth: no source dates paving in the square before Ziani’s works of 1172–1178 (appearance C). Its exact banks and level are unknown.',
    it: 'La piccola piazza davanti al primo San Marco, attorno al basamento del campanile. Per Lorenzoni essa “si chiudeva all’incirca subito ad occidente del campanile” fino all’ampliamento di Ziani, e per di Lenardo et al. (§3.1) il rio Batario la attraversava a circa 60 m dalla basilica, perciò il modello disegna circa 0,38 ha dalla fronte della chiesa alla riva del rio, attorno al basamento della torre del 912, di 12 m di lato (Procuratoria) (posizione e impronta C). Sta alla quota del terreno ducale, 0,9 m nel modello: la chiesa restaurata dopo il 976 e le fondazioni della torre del 912 poggiano su quel terreno, e la piazza fra di esse è presa alla loro quota (altezza C). È terra battuta: nessuna fonte data una pavimentazione della piazza prima dei lavori di Ziani del 1172–1178 (aspetto C). Rive e quota esatte restano ignote.',
  },
  'priuli-manfrin-bank': {
    en: 'A low bank of about 0.25 ha round the courtyard of Palazzo Priuli Manfrin on the Cannaregio canal. There Rossi et al. dated a reed surface to 893–1155 and a stake pen to 892–1152, and read the plot of c. 1000 as emerged ground used for gardens or stock, with no house. The bank stands 0.35 m above the water: dry at low and working water, marsh at high water. The pen is most plausible around 1000–1050. The fence could also date to 1100–1120. Keeping a pen here around 1160 assumes the use continued. The gardens are conjectural. The place follows the excavation (C). Outline, area and height are schematic (D).',
    it: 'Una riva bassa di circa 0,25 ha attorno al cortile di Palazzo Priuli Manfrin sul canale di Cannaregio. Qui Rossi et al. hanno datato un piano di canne all’893–1155 e un recinto di pali all’892–1152, e leggono il lotto del 1000 circa come terreno emerso usato per orti o per il bestiame, senza case. La riva sta 0,35 m sopra l’acqua: asciutta con acqua bassa e di riferimento, barena con acqua alta. Il recinto è più plausibile intorno al 1000–1050. Lo steccato potrebbe risalire anche al 1100–1120. Per il 1160 circa si ipotizza che l’uso sia proseguito. Gli orti sono congetturali. La posizione segue lo scavo (C). Perimetro, superficie e quota sono schematici (D).',
  },
}
// The ground of the Torcello cathedral, a detailed site, at c. 840, c. 1000, c. 1100, c. 1120 and c. 1160, cited as c. 1050
// cites it: each edition's cathedral phase and modelled level. c. 1050 keeps its own note below.
const torcelloGround = {
  c840: { year: 840, surface: 0.08, sourceIds: ['torcello-occupation', 'housleyFloors', 'torcelloChurchSequence', 'venturiTorcelloPhases', 'torcelloBaptistery'] },
  c1000: { year: 1000, surface: 0.15, sourceIds: ['torcello-occupation', 'housleyFloors', 'venturiTorcelloPhases', 'torcelloRenewal1008', 'torcelloBaptistery',
    'cornerSantaFosca1011'] },
  c1100: { year: 1100, surface: 0.19 },
  c1120: { year: 1120, surface: 0.20 },
  c1160: { year: 1160, surface: 0.22 },
}
const torcelloGroundLater = ['torcello-occupation', 'housleyFloors', 'torcelloRenewal1008', 'lorenzoniTorcello', 'torcelloBaptistery',
  'cornerSantaFosca1011', 'torcelloCampanileRecord']
/** @param {keyof typeof torcelloGround} eraId */
function torcelloGroundNote(eraId) {
  const { year, surface } = torcelloGround[eraId]
  const level = { en: surface.toFixed(2), it: surface.toFixed(2).replace('.', ',') }
  const phase = year === 840 ? {
    en: 'The episcopal church stands there: excavations found the cocciopesto floor of the first church and date it and the first baptistery to the late seventh or early eighth century (Calaon), and the mosaic floor raised over it under Bishop Deusdedit II belongs to 864–867, after this edition (Venturi), so the church and its ground were in use around 840 (date C).',
    it: 'Vi sorge la chiesa episcopale: gli scavi hanno trovato il pavimento in cocciopesto della prima chiesa e la datano, con il primo battistero, alla fine del VII o all’inizio dell’VIII secolo (Calaon), e il pavimento a mosaico rialzato sopra di esso sotto il vescovo Deusdedit II appartiene all’864–867, dopo questa edizione (Venturi), perciò la chiesa e il suo suolo erano in uso intorno all’840 (data C).',
  } : year === 1000 ? {
    en: 'The church is still that of the ninth century, its mosaic floor raised over the first church’s cocciopesto under Bishop Deusdedit II in 864–867 (Venturi): John the Deacon says that in 1008, when Orso Orseolo became bishop, his father the doge had the ageing church renewed, so the church and its ground were in use around 1000 (date C).',
    it: 'La chiesa è ancora quella del IX secolo, con il pavimento a mosaico rialzato sul cocciopesto della prima chiesa sotto il vescovo Deusdedit II nell’864–867 (Venturi): Giovanni Diacono ricorda che nel 1008, quando Orso Orseolo divenne vescovo, suo padre il doge fece rinnovare la chiesa ormai fatiscente, perciò la chiesa e il suo suolo erano in uso intorno al 1000 (data C).',
  } : {
    en: 'John the Deacon says that in 1008 Doge Pietro II had Santa Maria renewed when his son Orso became bishop. The map follows Lorenzoni in showing the raised cathedral. In the default reading the campanile and Santa Fosca stand beside it (date C).',
    it: 'Secondo Giovanni Diacono, nel 1008 il doge Pietro II fece rinnovare Santa Maria quando suo figlio Orso divenne vescovo. La carta segue Lorenzoni e mostra la cattedrale sopraelevata. Nella lettura predefinita le sorgono accanto il campanile e Santa Fosca (data C).',
  }
  const outline = year === 840 ? {
    en: 'The outline takes in the ground of the later complex: the cathedral, the excavated remains of the first baptistery in front of its façade (Calaon), and the sites of the later Santa Fosca and campanile, within about 15 m of a line drawn round them. The first church and its baptistery put church ground there by the early eighth century; the limits of the precinct around 840 are unrecorded (footprint C).',
    it: 'Il perimetro comprende il suolo del complesso successivo: la cattedrale, i resti scavati del primo battistero davanti alla facciata (Calaon) e i luoghi della futura Santa Fosca e del campanile, entro circa 15 m da una linea tracciata attorno a essi. La prima chiesa e il suo battistero vi pongono un suolo ecclesiastico entro l’inizio dell’VIII secolo; i limiti del recinto intorno all’840 non sono documentati (impronta C).',
  } : year === 1000 ? {
    en: 'The outline takes in the ground of the later complex: the cathedral, the excavated remains of the first baptistery in front of its façade (Calaon), and the sites of Santa Fosca, named in a deed of January 1011/12 that gives no location (Corner), and of the campanile, within about 15 m of a line drawn round them. The first church and its baptistery put church ground there before 1000; the limits of the precinct around 1000 are unrecorded (footprint C).',
    it: 'Il perimetro comprende il suolo del complesso successivo: la cattedrale, i resti scavati del primo battistero davanti alla facciata (Calaon) e i luoghi di Santa Fosca, nominata in un atto del gennaio 1011/12 che non ne indica la posizione (Corner), e del campanile, entro circa 15 m da una linea tracciata attorno a essi. La prima chiesa e il suo battistero vi pongono un suolo ecclesiastico prima del 1000; i limiti del recinto intorno al 1000 non sono documentati (impronta C).',
  } : {
    en: `The outline takes in the ground of the standing complex: the cathedral, the excavated remains of the first baptistery in front of its façade (Calaon), Santa Fosca, named but not located in the deed of January 1011/12 (Corner), and the campanile, which the regional record dates to the 11th century, within about 15 m of a line drawn round them; the limits of the precinct around ${year} are unrecorded (footprint C).`,
    it: `Il perimetro comprende il suolo del complesso conservato: la cattedrale, i resti scavati del primo battistero davanti alla facciata (Calaon), Santa Fosca, nominata ma non localizzata nell’atto del gennaio 1011/12 (Corner), e il campanile, che la scheda regionale data all’XI secolo, entro circa 15 m da una linea tracciata attorno a essi; i limiti del recinto intorno al ${year} non sono documentati (impronta C).`,
  }
  return {
    en: `The ground of the cathedral around ${year}. ${phase.en} Two fifth-century walls lie beneath the ${year === 840 ? 'later ' : ''}cathedral portico (Housley, Ammerman and McClennen) and late Roman finds beside it (Calaon et al.), so the place is long-raised occupation ground, drawn dry at every water level (position and appearance C). ${outline.en} Housley, Ammerman and McClennen give the rule that floors stood at least 1 m above the mean sea level of their time (pp. 142, 147–148). The model sets this ground at +${level.en} m ZMPS, 0.89 m above the working water of c. ${year}: a schematic setting of that raised ground, not a measured level, since no surveyed section ties the ground at the cathedral to a datum (height C).`,
    it: `Il suolo della cattedrale intorno ${year === 840 ? 'all’' : 'al '}${year}. ${phase.it} Due muri del V secolo si trovano sotto il portico della ${year === 840 ? 'futura ' : ''}cattedrale (Housley, Ammerman e McClennen) e reperti tardoromani accanto a essa (Calaon et al.), perciò il luogo è un suolo di frequentazione rialzato da lungo tempo, disegnato asciutto a ogni livello dell’acqua (posizione e aspetto C). ${outline.it} Housley, Ammerman e McClennen danno la regola per cui i pavimenti stavano almeno 1 m sopra il livello medio del mare del loro tempo (pp. 142, 147–148). Il modello pone questo suolo a +${level.it} m ZMPS, 0,89 m sopra l’acqua di riferimento ${year === 840 ? 'dell’' : 'del '}${year} circa: una resa schematica di quel suolo rialzato, non una quota misurata, perché nessuna sezione rilevata lega il suolo della cattedrale a un riferimento altimetrico (altezza C).`,
  }
}
// What c. 1050 changes in the c. 1000 ground (archipelago_c1000.py). Its other cells keep their c. 1000 notes.
const terrain1050Notes = {
  'rivoalto-made-ground': {
    en: 'Around 1050 the model shows about 32 ha of made ground. It adds about 2.2 ha to the ground of c. 1000 by filling marsh within 60 m of 22 churches. Only seven of them have marsh to fill that close. San Samuele is probable here. The first document to name it dates to 1064. The model keeps clear of firm ground, lakes, the Grand Canal and the San Gregorio marsh. The churches guide the positions (C). The outlines, areas and height of 0.45 m above working water are schematic (D).',
    it: 'Intorno al 1050 il modello mostra circa 32 ha di terreni di riporto. Alle terre del 1000 circa si aggiungono circa 2,2 ha di barene colmate entro 60 m da 22 chiese. Solo sette di esse hanno barene da colmare entro quella distanza. La presenza di San Samuele è probabile. Il primo documento che la nomina risale al 1064. Il modello lascia liberi il suolo stabile, i laghi, il Canal Grande e la palude di San Gregorio. Le posizioni seguono le chiese (C). Perimetri, superfici e quota di 0,45 m sopra l’acqua di riferimento sono schematici (D).',
  },
  'rivoalto-marsh-islands': {
    en: 'Around 1050 about 72 ha of marsh remain in the model of the Rivoalto islands after the estimated reclamation around the churches. The arrangement follows Ammerman’s reconstruction of the archipelago (position C). The outlines, area, height and date of reclamation are schematic (D).',
    it: 'Intorno al 1050 nel modello delle isole di Rivoalto restano circa 72 ha di barena dopo gli interramenti ipotizzati attorno alle chiese. La disposizione segue la ricostruzione dell’arcipelago di Ammerman (posizione C). Perimetri, superficie, quota e data degli interramenti sono schematici (D).',
  },
  'rivoalto-salt-pans': {
    en: 'The salt-pan complex of c. 1000 on the Luprio margin, about 12 ha of closed water behind dikes, stays at c. 1050: Hocquet has the Luprio pans give way only shortly after 1107. Hocquet also has salt pans at Castello before August 1046; they stand at c. 1050 (date C) but are not drawn, since he places them no more closely than Castello. The zones are documented (B); the choice, place, outline and area are schematic (D).',
    it: 'Il complesso di saline del 1000 circa sul margine di Luprio, circa 12 ha di acqua chiusa da argini, resta al 1050 circa: per Hocquet le saline di Luprio scompaiono solo poco dopo il 1107. Hocquet attesta anche saline a Castello prima dell’agosto 1046; esistono al 1050 circa (data C) ma non sono disegnate, perché non le colloca più precisamente che a Castello. Le zone sono documentate (B); la scelta, la posizione, il perimetro e la superficie sono schematici (D).',
  },
  'san-marco-campanile-ground': {
    en: 'The small square in front of the first San Marco, round the campanile base. Lorenzoni has it close “all’incirca subito ad occidente del campanile” until Ziani enlarged it, and di Lenardo et al. (§3.1) have the Rio Batario cross it about 60 m from the basilica, so the model draws about 0.38 ha from the church front to the bank of the rio, round the tower’s base of 912, 12 m square (Procuratoria) (position and footprint C). It lies level with the ducal ground, at 0.9 m in the model: the church repaired after 976 and the tower’s foundations of 912 stand on that ground, and the square between them is taken at their level (height C). It is trodden earth: no source dates paving in the square before Ziani’s works of 1172–1178 (appearance C). Its exact banks and level are unknown.',
    it: 'La piccola piazza davanti al primo San Marco, attorno al basamento del campanile. Per Lorenzoni essa “si chiudeva all’incirca subito ad occidente del campanile” fino all’ampliamento di Ziani, e per di Lenardo et al. (§3.1) il rio Batario la attraversava a circa 60 m dalla basilica, perciò il modello disegna circa 0,38 ha dalla fronte della chiesa alla riva del rio, attorno al basamento della torre del 912, di 12 m di lato (Procuratoria) (posizione e impronta C). Sta alla quota del terreno ducale, 0,9 m nel modello: la chiesa restaurata dopo il 976 e le fondazioni della torre del 912 poggiano su quel terreno, e la piazza fra di esse è presa alla loro quota (altezza C). È terra battuta: nessuna fonte data una pavimentazione della piazza prima dei lavori di Ziani del 1172–1178 (aspetto C). Rive e quota esatte restano ignote.',
  },
  'torcello-cathedral-ground': {
    en: 'The ground of the cathedral around 1050. Bishop Orso Orseolo began renewing the church of Santa Maria in 1008 (John the Deacon), and Lorenzoni reads the standing cathedral as that work, raised under Bishop Vitale, who held the see until about 1050, so the ground under it was in use then (date C). Two fifth-century walls lie beneath the cathedral portico (Housley, Ammerman and McClennen) and late Roman finds beside it (Calaon et al.), so the place is long-raised occupation ground, drawn dry at every water level (position and appearance C). The outline takes in the ground of the standing complex: the cathedral, the excavated remains of the first baptistery in front of its façade (Calaon), and the sites of Santa Fosca, named but not located in the deed of January 1011/12 (Corner), and of the campanile, within about 15 m of a line drawn round them. The cathedral and baptistery establish use of this ground before 1050. The limits of the precinct around 1050 are unrecorded (footprint C). Housley, Ammerman and McClennen give the rule that floors stood at least 1 m above the mean sea level of their time (pp. 142, 147–148). The model sets this ground at +0.17 m ZMPS, 0.89 m above the working water of c. 1050: a schematic setting of that raised ground, not a measured level, since no surveyed section ties the ground at the cathedral to a datum (height C).',
    it: 'Il suolo della cattedrale intorno al 1050. Il vescovo Orso Orseolo iniziò nel 1008 a rinnovare la chiesa di Santa Maria (Giovanni Diacono), e Lorenzoni legge la cattedrale conservata come quell’opera, sopraelevata sotto il vescovo Vitale, che resse la sede fino a circa il 1050, perciò il suolo sotto di essa era allora in uso (data C). Due muri del V secolo si trovano sotto il portico della cattedrale (Housley, Ammerman e McClennen) e reperti tardoromani accanto a essa (Calaon et al.), perciò il luogo è un suolo di frequentazione rialzato da lungo tempo, disegnato asciutto a ogni livello dell’acqua (posizione e aspetto C). Il perimetro comprende il suolo del complesso conservato: la cattedrale, i resti scavati del primo battistero davanti alla facciata (Calaon) e i luoghi di Santa Fosca, nominata ma non localizzata nell’atto del gennaio 1011/12 (Corner), e del campanile, entro circa 15 m da una linea tracciata attorno a essi. La cattedrale e il battistero documentano l’uso di questo suolo prima del 1050. I limiti del recinto intorno al 1050 non sono documentati (impronta C). Housley, Ammerman e McClennen danno la regola per cui i pavimenti stavano almeno 1 m sopra il livello medio del mare del loro tempo (pp. 142, 147–148). Il modello pone questo suolo a +0,17 m ZMPS, 0,89 m sopra l’acqua di riferimento del 1050 circa: una resa schematica di quel suolo rialzato, non una quota misurata, perché nessuna sezione rilevata lega il suolo della cattedrale a un riferimento altimetrico (altezza C).',
  },
}
// c. 1050 grades and cites the square round the campanile base from the records its note gives, as c. 1160 does, and
// the ground of the Torcello cathedral, which stands raised at c. 1050, from the records of the church on it.
const terrain1050Grades = {
  'san-marco-campanile-ground': { footprint: 'C', height: 'C', appearance: 'C' },
  'torcello-cathedral-ground': { position: 'C', footprint: 'C', height: 'C', appearance: 'C', date: 'C' },
}
const terrain1050Sources = {
  'san-marco-campanile-ground': ['san-marco-phases'],
  'torcello-cathedral-ground': ['torcello-occupation', 'housleyFloors', 'torcelloRenewal1008', 'lorenzoniTorcello', 'torcelloBaptistery',
    'cornerSantaFosca1011'],
}
// The square round the campanile base at c. 1100 and c. 1120, in front of the Contarini church of 1094, graded as c. 1160
// grades it (corrections B).
const square1094 = {
  en: 'The small square in front of San Marco, round the campanile base. Lorenzoni has it close “all’incirca subito ad occidente del campanile” until Ziani enlarged it, and di Lenardo et al. (§3.1) have the Rio Batario cross it about 60 m from the basilica, so the model draws about 0.38 ha from the church front to the bank of the rio, round the tower’s base of 912, 12 m square (Procuratoria) (position and footprint C). It lies level with the ducal ground, at 0.9 m in the model: the basilica of 1094 and the tower’s foundations of 912 stand on that ground, and the square between them is taken at their level (height C). It is trodden earth: no source dates paving in the square before Ziani’s works of 1172–1178 (appearance C). Its exact banks and level are unknown.',
  it: 'La piccola piazza davanti a San Marco, attorno al basamento del campanile. Per Lorenzoni essa “si chiudeva all’incirca subito ad occidente del campanile” fino all’ampliamento di Ziani, e per di Lenardo et al. (§3.1) il rio Batario la attraversava a circa 60 m dalla basilica, perciò il modello disegna circa 0,38 ha dalla fronte della chiesa alla riva del rio, attorno al basamento della torre del 912, di 12 m di lato (Procuratoria) (posizione e impronta C). Sta alla quota del terreno ducale, 0,9 m nel modello: la basilica del 1094 e le fondazioni della torre del 912 poggiano su quel terreno, e la piazza fra di esse è presa alla loro quota (altezza C). È terra battuta: nessuna fonte data una pavimentazione della piazza prima dei lavori di Ziani del 1172–1178 (aspetto C). Rive e quota esatte restano ignote.',
}
// What c. 1100 changes in the c. 1000 ground (archipelago_c1000.py). Its other cells keep their c. 1000 notes.
const terrain1100Notes = {
  'san-marco-campanile-ground': square1094,
  'rivoalto-made-ground': {
    en: 'Made ground of c. 1100 covers about 51 ha in the model, about 22 ha more than at c. 1000. About 7 ha of that is marsh filled within 80 m of 47 churches. They include San Samuele, named in 1064. Where there is no marsh, as at San Salvatore di Murano, the model adds no fill. On 5 April 1106 a fire burned churches and adjoining houses. We infer that people already lived around twelve of them around 1100: San Barnaba, San Basilio, Angelo Raffaele, San Nicolò dei Mendicoli, San Trovaso, San Vidal, San Maurizio, Sant’Angelo, San Paternian, San Provolo, San Basso and San Geminiano. The model adds about 15 ha there on the tidal flats and keeps the channels open. The ground at the Mendicoli is no evidence that its church stood by 1100. The neighbourhoods are inferred (C). The date of reclamation, outlines, areas and height of 0.45 m above working water are schematic (D).',
    it: 'Terreni di riporto del 1100 circa. Il modello ne mostra circa 51 ha, circa 22 ha in più rispetto al 1000 circa. Di questi, circa 7 ha sono barene colmate entro 80 m da 47 chiese, fra cui San Samuele, documentata nel 1064. Dove manca la barena, come a San Salvatore di Murano, il modello non aggiunge interramenti. Il 5 aprile 1106 un incendio bruciò chiese e case vicine. Si presume che intorno al 1100 fossero già abitate le zone di dodici di esse: San Barnaba, San Basilio, Angelo Raffaele, San Nicolò dei Mendicoli, San Trovaso, San Vidal, San Maurizio, Sant’Angelo, San Paternian, San Provolo, San Basso e San Geminiano. Qui il modello aggiunge circa 15 ha sulle velme e lascia aperti i canali. Il terreno ai Mendicoli non prova che la chiesa esistesse già nel 1100. Gli abitati sono dedotti (C). La data della bonifica, i perimetri, le superfici e la quota di 0,45 m sopra l’acqua di riferimento sono schematici (D).',
  },
  'rivoalto-marsh-islands': {
    en: 'Marsh round the firm ground of the islands, and marsh islands where the research places marsh: Canaleclo, the ground between Luprio and Dorsoduro, the Frari ponds and Castello. By c. 1100 the fill round the churches has taken about 7 ha of the marsh of c. 1000, leaving about 67 ha, without houses. The pattern follows Ammerman’s map of the early archipelago, which is not traced. The place is inferred (C). Outlines, areas, ground level and date are schematic (D).',
    it: 'Barene intorno al suolo stabile delle isole, e isole di barena dove la ricerca colloca la palude: Canaleclo, i terreni tra Luprio e Dorsoduro, gli stagni dei Frari e Castello. Intorno al 1100 gli interramenti attorno alle chiese hanno occupato circa 7 ha delle barene del 1000 circa, e ne restano circa 67 ha, senza case. Il disegno segue la carta dell’arcipelago delle origini di Ammerman, senza ricalcarla. La posizione è dedotta (C). Perimetri, superfici, quota e data sono schematici (D).',
  },
  'rivoalto-channel': {
    en: 'The Grand Canal at c. 1100 is drawn as at c. 1000: the course of c. 840 between banks advanced by fill, about 58–84 m wide north of Rialto and 116–122 m to the south. No source dates a change to its banks between 1000 and 1100. Its course, widths, banks and bed are schematic (D).',
    it: 'Intorno al 1100 il Canal Grande è disegnato come intorno al 1000: il corso dell’840 circa tra rive avanzate con interramenti, largo circa 58–84 m a nord di Rialto e 116–122 m più a sud. Nessuna fonte data un cambiamento delle sue rive tra il 1000 e il 1100. Corso, larghezze, rive e fondale sono schematici (D).',
  },
}
// What c. 1120 changes in the c. 1100 ground (archipelago_c1000.py). Its other cells keep their c. 1100 or c. 1000 notes.
const terrain1120Notes = {
  'san-marco-campanile-ground': square1094,
  'rivoalto-made-ground': {
    en: 'Made ground of c. 1120, about 56 ha. Most of it, about 51 ha, is carried over from c. 1100, including the neighbourhoods inferred there from the fire of 1106. Discs of 80 m surround 52 churches. Those of 25 churches can add ground here. Five are new at c. 1120. The other twenty already have a disc at c. 1100. The 25 discs fill the marsh and, inside the later town, the tidal flats, since several of those churches stand on the flats of the model; they keep off the firm ground, the lakes, the canal, the San Gregorio marsh, the places where no house stood at c. 1100 or c. 1120 and the 2002 survey’s channels. Together they add about 4 ha. About half lies round San Lio and Santa Croce di Luprio, both new here. The rest is tidal flat at the edges of ground already drawn at c. 1100, where the model now uses the full disc. That widening is a drawing rule and no record of new work. The model leaves the Batario open west of the small square. The made ground stands 0.45 m above the water, as at c. 1000: dry at low and working water, wet at high water. The places follow the churches (C). Outlines, areas and height are schematic (D).',
    it: 'Terreni di riporto del 1120 circa, circa 56 ha. La maggior parte, circa 51 ha, è ripresa dal 1100 circa, compresi gli abitati che lì si deducono dall’incendio del 1106. Delle 52 chiese con un disco di 80 m, 25 chiese possono aggiungere terreno in questa edizione. Cinque sono nuove intorno al 1120. Le altre venti hanno già un disco intorno al 1100. I 25 dischi colmano la barena e, entro la città più tarda, le velme, perché diverse di quelle chiese sorgono sulle velme del modello; evitano il suolo stabile, i laghi, il canale, la palude di San Gregorio, i luoghi dove non sorgevano case né al 1100 né al 1120 circa e i canali del rilievo del 2002. Insieme aggiungono circa 4 ha. Circa metà si trova attorno a San Lio e Santa Croce di Luprio, entrambe nuove in questa edizione. Il resto è velma ai margini di terreni già disegnati intorno al 1100, dove il modello usa ora il disco intero. Questo ampliamento è una regola di disegno e non attesta nuovi lavori. Il modello lascia aperto il rio Batario a ovest della piccola piazza. Il terreno sta 0,45 m sopra l’acqua, come intorno al 1000: asciutto con acqua bassa e di riferimento, bagnato con acqua alta. Le posizioni seguono le chiese (C). Perimetri, superfici e quota sono schematici (D).',
  },
  'rivoalto-marsh-islands': {
    en: 'Marsh round the firm ground of the islands, and marsh islands where the research places marsh: Canaleclo, the ground between Luprio and Dorsoduro, the Frari ponds and Castello. By c. 1120 the fill round the churches has taken about 1 ha more, while about 0.4 ha under the former Luprio salt pans is drawn as marsh again. The model leaves about 66 ha without houses. The pattern follows Ammerman’s map of the early archipelago, which is not traced. The place is inferred (C). Outlines, areas, ground level and date are schematic (D).',
    it: 'Barene intorno al suolo stabile delle isole, e isole di barena dove la ricerca colloca la palude: Canaleclo, i terreni tra Luprio e Dorsoduro, gli stagni dei Frari e Castello. Intorno al 1120 gli interramenti attorno alle chiese ne hanno occupato ancora circa 1 ha, mentre circa 0,4 ha sotto le ex saline di Luprio tornano a essere disegnati come barena. Ne restano circa 66 ha senza case. Il disegno segue la carta dell’arcipelago delle origini di Ammerman, senza ricalcarla. La posizione è dedotta (C). Perimetri, superfici, quota e data sono schematici (D).',
  },
  'rivoalto-channel': {
    en: 'The Grand Canal at c. 1120 is drawn as at c. 1000: the course of c. 840 between banks advanced by fill, about 58–84 m wide north of Rialto and 116–122 m to the south. No source dates a change to its banks between 1000 and 1120, and no bridge crosses it. Its course, widths, banks and bed are schematic (D).',
    it: 'Intorno al 1120 il Canal Grande è disegnato come intorno al 1000: il corso dell’840 circa tra rive avanzate con interramenti, largo circa 58–84 m a nord di Rialto e 116–122 m più a sud. Nessuna fonte data un cambiamento delle sue rive tra il 1000 e il 1120, e nessun ponte lo attraversa. Corso, larghezze, rive e fondale sono schematici (D).',
  },
  'castello-salt-pans': {
    en: 'Hocquet places a salt pan built in 1106 between the rio dell’Arsenal and the rio di Castello. It operated until November 1181 at the latest. We take the second rio to be the canal of San Pietro (C). About 7.3 ha of enclosed water fit on the flats clear of the two channels. The dike, area and depth are estimates (D). Other Castello pans recorded before 1046 remain unlocated.',
    it: 'Hocquet colloca una salina costruita nel 1106 tra il rio dell’Arsenal e il rio di Castello. Rimase in attività al più tardi fino al novembre 1181. Identifichiamo il secondo rio con il canale di San Pietro (C). Sulle velme fra i due corsi d’acqua trovano posto circa 7,3 ha di bacini arginati. Argine, superficie e profondità sono ipotetici (D). Le altre saline di Castello attestate prima del 1046 restano da localizzare.',
  },
}
// What c. 1160 changes in the c. 1120 ground. Its other cells keep their c. 1120, c. 1100 or c. 1000 notes.
const terrain1160Notes = {
  'san-gregorio-marsh': {
    en: 'In November 1140 the abbot of Sant’Ilario sold a plot of mud covered by water in the marsh of San Gregorio. It measured 100 by 150 feet. One end lay on the Canal Vigano, the other on a new channel 25 feet wide. The map leaves open marsh south of the church. The deed gives too little information to place the plot or trace the channels.',
    it: 'Nel novembre 1140 l’abate di Sant’Ilario vendette un terreno fangoso coperto d’acqua nella palude di San Gregorio. Misurava 100 per 150 piedi. Un capo dava sul Canal Vigano, l’altro su un rio nuovo largo 25 piedi. La carta conserva la palude a sud della chiesa. I dati dell’atto non bastano per localizzare il terreno o tracciare i canali.',
  },
  'rivoalto-made-ground': {
    en: 'Made ground of c. 1160, about 61 ha: the made ground of c. 1120, and about 5 ha more within 80 m of the nine churches first eligible at c. 1160, recorded or inferred by that date. They bring the churches with a disc to 61. The new discs fill about 2 ha of marsh and, inside the later town, about 3 ha of tidal flats, as the discs of c. 1120 do, clear of the lakes, the canal, the salt pans of 1106 and the zones without houses. The churches guide the position and date of the fill (C), but no source dates the reclamation itself. Its outlines, area and height are schematic (D).',
    it: 'Terreni di riporto del 1160 circa, circa 61 ha: i terreni di riporto del 1120 circa, e circa 5 ha in più entro 80 m dalle nove chiese ammesse per la prima volta intorno al 1160, attestate o ipotizzate entro quella data. Le chiese con un disco diventano così 61. I nuovi dischi colmano circa 2 ha di barena e, entro la città più tarda, circa 3 ha di velme, come i dischi del 1120 circa, lontano dai laghi, dal canale, dalle saline del 1106 e dalle zone senza case. Le chiese orientano la posizione e la data dell’interramento (C), ma nessuna fonte data la bonifica stessa. Perimetri, superficie e quota sono schematici (D).',
  },
  'rivoalto-marsh-islands': {
    en: 'By c. 1160 the model leaves about 64 ha of marsh on the Rivoalto islands, about 2 ha less than at c. 1120. The pattern follows Ammerman’s reconstruction (position C). The extent of later reclamation around the churches, its date and the height of the marsh are schematic (D).',
    it: 'Intorno al 1160 il modello conserva circa 64 ha di barena nelle isole di Rivoalto, circa 2 ha in meno rispetto al 1120 circa. La disposizione segue la ricostruzione di Ammerman (posizione C). L’estensione degli interramenti successivi attorno alle chiese, la loro data e la quota delle barene sono schematiche (D).',
  },
  'rivoalto-channel': {
    en: 'The Grand Canal at c. 1160 is drawn as at c. 1000: the course of c. 840 between banks advanced by fill, about 58–84 m wide north of Rialto and 116–122 m to the south. No source dates a change to its banks between 1000 and 1160. No bridge is recorded at Rialto by 1160. Its course, widths and depth are schematic (D).',
    it: 'Intorno al 1160 il Canal Grande è disegnato come intorno al 1000: il corso dell’840 circa tra rive avanzate con interramenti, largo circa 58–84 m a nord di Rialto e 116–122 m più a sud. Nessuna fonte data un cambiamento delle sue rive tra il 1000 e il 1160. Entro il 1160 non è attestato alcun ponte a Rialto. Corso, larghezze e profondità sono schematici (D).',
  },
  'brenta-sant-ilario': {
    en: 'Simonetti dates Padua’s diversion above Noventa to 1142. Bondesan and Furlanetto give 1143. The peace agreement already mentions damage from the cut. The band shows one possible inflow near Sant’Ilario, as around 1200. A separate outlet south of Fusina is omitted. The exact course, width and banks are uncertain.',
    it: 'Simonetti data al 1142 la deviazione padovana a monte di Noventa. Bondesan e Furlanetto indicano il 1143. Il patto di pace ricorda già i danni del taglio. La fascia indica una possibile immissione presso Sant’Ilario, come intorno al 1200. Si omette lo sbocco distinto a sud di Fusina. Il tracciato esatto, la larghezza e le sponde sono incerti.',
  },
  'san-marco-campanile-ground': {
    en: 'The small square in front of San Marco, round the campanile raised to its full height in 1148–1156. Lorenzoni has it close “all’incirca subito ad occidente del campanile”, and di Lenardo et al. (§3.1) have the Rio Batario cross it about 60 m from the basilica, so the model draws about 0.38 ha from the church front to the bank of the rio, round the tower’s base of 912, 12 m square (Procuratoria) (position and footprint C). It lies level with the ducal ground, at 0.9 m in the model: the basilica of 1094 and the tower’s foundations of 912 stand on that ground, and the square between them is taken at their level (height C). It is trodden earth: no source dates paving in the square before Ziani’s works of 1172–1178 (appearance C). Its exact banks and level are unknown.',
    it: 'La piccola piazza davanti a San Marco, attorno al campanile portato alla piena altezza nel 1148–1156. Per Lorenzoni essa “si chiudeva all’incirca subito ad occidente del campanile”, e per di Lenardo et al. (§3.1) il rio Batario la attraversava a circa 60 m dalla basilica, perciò il modello disegna circa 0,38 ha dalla fronte della chiesa alla riva del rio, attorno al basamento della torre del 912, di 12 m di lato (Procuratoria) (posizione e impronta C). Sta alla quota del terreno ducale, 0,9 m nel modello: la basilica del 1094 e le fondazioni della torre del 912 poggiano su quel terreno, e la piazza fra di esse è presa alla loro quota (altezza C). È terra battuta: nessuna fonte data una pavimentazione della piazza prima dei lavori di Ziani del 1172–1178 (aspetto C). Rive e quota esatte restano ignote.',
  },
}
// What c. 1160 grades and cites of its own: the square round the campanile, from the records its note gives, and the
// written date of the Brenta's cut.
const terrain1160Grades = { 'san-marco-campanile-ground': { footprint: 'C', height: 'C', appearance: 'C' } }
const terrain1160Sources = {
  'san-marco-campanile-ground': ['san-marco-phases'],
  'san-gregorio-marsh': ['gregorioSale'],
  'brenta-sant-ilario': ['moineBrenta', 'simonettiBrenta', 'pactBrenta'],
}
// From c. 1000 the square round the campanile base and the ground of the Torcello cathedral, both on detailed sites, take
// cited C grades and the sources of their notes.
const terrain1000Grades = {
  'olivolo-channel': { position: 'D', date: 'D' },
  'san-marco-campanile-ground': { footprint: 'C', height: 'C', appearance: 'C' },
  'torcello-cathedral-ground': { position: 'C', footprint: 'C', height: 'C', appearance: 'C', date: 'C' },
  'rivoalto-lakes': { position: 'D', date: 'D' },
  'rivoalto-salt-pans': { position: 'D' },
  'murano-salt-pans': { position: 'D' },
  'san-giorgio-marsh': { position: 'D' },
  'san-giorgio-mill-lake': { position: 'D' },
}

// These early northern cells have broad context but no dated shorelines.
const northScenarioZones = new Set([
  'altinum', 'ammiana', 'ammiana-motta', 'costanziaco', 'costanziaco-la-cura',
  'murano-flats', 'northern-margin', 'san-francesco-marsh',
  'sant-erasmo', 'sant-erasmo-inlet', 'sile-inflow', 'torcello-cathedral-ground',
  'torcello-channel', 'torcello-delta', 'torcello-port', 'torcello-shore', 'treporti-flats',
])
const northScenarioChannels = new Set([
  'sant-erasmo-inlet', 'sile-inflow', 'torcello-channel',
])
// Terrain has no roof. The c. 1200 and c. 1346 northern and Lido cells follow the cells before 900.
const medievalLagoonZones = new Set([
  'adriatic', 'altinum', 'ammiana', 'ammiana-motta', 'brenta-sant-ilario', 'brenta-southern', 'costanziaco', 'fusina-embankment',
  'costanziaco-la-cura', 'east-barrier', 'lagoon', 'lagoon-channels', 'landward-marsh', 'lido-barrier', 'mainland', 'malamocco-inlet',
  'murano-flats', 'northern-margin', 'san-francesco-marsh', 'san-francesco-monastery-ground', 'san-nicolo-inlet',
  'san-nicolo-shore', 'sant-erasmo', 'sant-erasmo-inlet', 'sant-erasmo-port', 'sile-inflow', 'torcello-cathedral-ground', 'torcello-channel',
  'torcello-delta', 'torcello-shore', 'treporti-flats', 'western-flats',
])
// The barrier's lagoon front at the San Nicolò monastery (research/data/early-lagoon/landforms.py).
const sanNicoloShoreNote = {
  en: 'The Lido barrier reaches the lagoon front of the San Nicolò monastery, founded in 1053–1063 beside the port mouth. Remains of its basilica survive in place, the crusaders of 1202 camped on the island of St Nicholas in the port, and Gallo’s view of 1559 shows the walled precinct on the water’s edge. Position and date are inferred from these records (C). The outline is schematic (D): it carries the inner shore out to the precinct and basilica with a margin of about 15 m, and the line of the medieval shore is unresolved. The cell takes the barrier’s schematic height, and the survey places the medieval nave below the present cloister, with its foundations under later fill, so the ground level is unresolved too (D).',
  it: 'Il cordone del Lido raggiunge il fronte lagunare del monastero di San Nicolò, fondato tra il 1053 e il 1063 accanto alla bocca di porto. Resti della sua basilica si conservano in situ, i crociati del 1202 si accamparono sull’isola di San Nicolò nel porto e la veduta di Gallo del 1559 mostra il recinto murato in riva all’acqua. Posizione e data sono dedotte da queste testimonianze (C). Il perimetro è schematico (D): porta la riva interna fino al recinto e alla basilica con un margine di circa 15 m, e il tracciato della riva medievale resta incerto. La cella assume la quota schematica del cordone, e il rilievo colloca la navata medievale sotto il piano del chiostro attuale, con le fondazioni coperte da interri successivi: anche la quota del suolo resta incerta (D).',
}
const northScenarioNote = {
  en: 'This cell is schematic. The exact boundary, ground level and date of the land or water class remain uncertain. The three water levels show how the model responds. The position of a named channel or inlet remains unresolved.',
  it: 'Questa cella è schematica. Restano incerti il confine, la quota del terreno e la datazione della classe di terra o acqua. I tre livelli del mare mostrano come varia il modello. Il tracciato dei canali o delle bocche citati resta incerto.',
}

const castello1346Terrain = {
  'c1346-olivolo-east-flats-1': {
    en: 'The 1500 view shows open water beyond the far yard. The northern dry docks and the Piemonte expansion belong to much later phases. This sector shows how uncertain low ground could read as marsh, mudflat or open water in the three scenarios. Its limits and elevation are schematic. The medieval shore remains unlocated.',
    it: 'La veduta del 1500 mostra acque aperte oltre il cantiere. I bacini di carenaggio settentrionali e l’ampliamento del Piemonte appartengono a fasi molto successive. Quest’area mostra come un terreno basso incerto possa apparire come barena, velma o acqua aperta nei tre scenari. Limiti e quota sono schematici. La riva medievale resta da localizzare.',
  },
  'c1346-olivolo-1': {
    en: 'The core of the episcopal island gives this cell its broad location. The limits, elevation and extent of firm ground are schematic.',
    it: 'Il nucleo dell’isola episcopale indica la posizione generale di questa cella. Limiti, quota ed estensione del terreno stabile sono schematici.',
  },
  'c1346-olivolo-channel-1': {
    en: 'This regional cell gives a broad wet setting. The modeled alignment and date of its channel class are uncertain. The named Olivolo channel has separate evidence for the island’s relationship to Castello.',
    it: 'Questa cella regionale indica un contesto umido generale. Il tracciato modellato e la data della classificazione come canale sono incerti. La relazione fra l’isola e Castello ha riscontri distinti nella scheda del canale di Olivolo.',
  },
}

// The dated edges of built ground take precedence over the regional proxies (research/data/early-lagoon/build.py).
const builtGroundNote = {
  en: 'The dated research edge of built ground places houses here, where the regional proxy had channel water or tidal flat. The edge takes precedence, so this ground is dry at low and working water. Its schematic height keeps it dry at low and working water, so at high water it reads as marsh and the houses stand in the water. The outline follows the edge and the proxy cells it replaces. Outline and height are schematic (D).',
  it: 'Il limite datato del suolo edificato della ricerca pone qui delle case, dove il modello regionale aveva un canale o una piana di marea. Il limite prevale, perciò questo terreno è asciutto con acqua bassa e di riferimento. La quota schematica lo mantiene asciutto con acqua bassa e di riferimento: con acqua alta il terreno appare come barena e le case stanno nell’acqua. Il perimetro segue il limite e le unità del modello che sostituisce. Perimetro e quota sono schematici (D).',
}

const rivoaltoEarlyZones = new Set([
  'dorsoduro-flats', 'olivolo', 'olivolo-channel', 'rivoalto-channel',
  'rivoalto-flats', 'rivoalto-north', 'rivoalto-south', 'rivoalto-creeks', 'rivoalto-marsh-islands',
])
const barrierNotes = {
  'sant-erasmo': {
    en: 'Ridges of beach sand mark a former sea front on Sant’Erasmo. The geological reconstruction shows a ridge here in the early Middle Ages and another farther out in Roman times. The map uses the inner ridge throughout. The position in 421 is especially uncertain. No survey gives the banks for this date.',
    it: 'I cordoni di sabbia litorale segnano un antico fronte a mare a Sant’Erasmo. La ricostruzione geologica colloca qui un cordone altomedievale e più al largo quello di epoca romana. La carta segue sempre il cordone interno. La posizione nel 421 è particolarmente incerta. Nessun rilievo fissa le rive per questa data.',
  },
  'lido-barrier': {
    en: 'The belt of coastal sand gives the broad line of the Lido. Beaches grew at both ends beside the modern jetties. The model leaves that growth out. The width and the ends of the earlier barrier are estimates.',
    it: 'La fascia di sabbie litorali indica il tracciato di massima del Lido. Alle due estremità si sono ampliate le spiagge accanto alle dighe moderne. Il modello esclude questi accrescimenti. La larghezza e le estremità del cordone antico sono stime.',
  },
}
const malamoccoOpening = {
  en: 'In 1284 the Piovego judges wrote that the port had once been closer to Malamocco. They gave neither a distance nor a date. The earlier opening shown here is conjectural. The change between maps gives no date for the movement of the port.',
  it: 'Nel 1284 i giudici del Piovego scrissero che un tempo il porto era più vicino a Malamocco. Non precisarono né la distanza né la data. La bocca più antica qui disegnata è ipotetica. Il cambiamento fra le carte non data lo spostamento del porto.',
}
const northeastOpening = {
  en: 'The model leaves a break northeast of the Sant’Erasmo barrier. Its position, width, depth and date are conjectural. No dated evidence identifies a port here.',
  it: 'Il modello lascia un varco a nord-est del cordone di Sant’Erasmo. Posizione, larghezza, profondità e data sono ipotetiche. Nessuna testimonianza datata identifica qui un porto.',
}

const inletTerrain = {
  'c1346-malamocco-inlet-1': {
    en: 'The port had once been closer to Malamocco, according to the Piovego judges in 1284. The map places it south of Alberoni by analogy with later records. Its position in 1346 and the date of any movement are unknown.',
    it: 'Secondo i giudici del Piovego nel 1284 il porto un tempo era più vicino a Malamocco. La carta lo colloca a sud degli Alberoni per analogia con testimonianze successive. Non si conoscono la posizione nel 1346 né la data dello spostamento.',
  },
  '1500-malamocco-inlet-1': {
    en: 'In 1493 the admiral reported thirteen Venetian feet of water in the approach channel, about 4.5 m. He gave no tide level. Records of 1535–36 place the mouth between Malamocco and San Pietro in Volta. The map shows the broad opening only. Its schematic depth does not reproduce the sounding.',
    it: 'Nel 1493 l’ammiraglio riferì che nella fuosa vi erano tredici piedi veneti d’acqua, circa 4,5 m. Non indicò la marea. I documenti del 1535–36 collocano la bocca tra Malamocco e San Pietro in Volta. La carta indica solo il varco di massima. La profondità schematica non riproduce lo scandaglio.',
  },
  'c1346-sant-erasmo-port-1': {
    en: 'In 1349 Venice considered closing the inlet between the Vignole marshes and Sant’Erasmo. This is the first record Zendrini found, three years after this map. His reconstruction for 1350 shows the channel meeting the approach to San Nicolò. The inlet is inferred here. Its banks and depth are unknown. Work on the closure was underway in 1351.',
    it: 'Nel 1349 Venezia valutò di chiudere la bocca fra le paludi delle Vignole e Sant’Erasmo. È la prima notizia trovata da Zendrini, tre anni dopo la data della carta. Nella sua ricostruzione del 1350 il canale incontra l’accesso a San Nicolò. Qui la presenza della bocca è dedotta. Sponde e profondità sono ignote. Nel 1351 i lavori di chiusura erano in corso.',
  },
  'c1346-san-nicolo-inlet-1': {
    en: 'Zendrini reconstructs the approach to Venice around 1350 with the outer channel, the Fuosa, running east. He suggests that the outgoing currents from Sant’Erasmo and San Nicolò met at nearly a right angle. The 1349 record reports silting at the Punta de Cadelle. The angle, banks and depth around 1346 remain uncertain.',
    it: 'Nella ricostruzione di Zendrini per il 1350 il canale esterno di accesso a Venezia, la Fuosa, corre verso levante. Secondo una sua ipotesi le correnti di riflusso di Sant’Erasmo e San Nicolò si incontravano quasi ad angolo retto. Il documento del 1349 riferisce di interramenti alla punta de Cadelle. Angolo, sponde e profondità intorno al 1346 restano incerti.',
  },
  '1500-sant-erasmo-port-1': {
    en: 'In 1360 Venice ordered a gap of forty paces in the barrier across the inlet. Inspectors saw the completed opening in July 1362. The Garzina piling was intended to keep the currents apart. The model shows separate approaches around 1500. The forty paces apply to the earlier works. The width and depth in 1500 remain unknown.',
    it: 'Nel 1360 Venezia ordinò di aprire un varco di quaranta passi nello sbarramento della bocca. Nel luglio 1362 gli ispettori videro l’apertura ultimata. La palificata della Garzina doveva separare le correnti. Il modello mostra gli accessi distinti intorno al 1500. I quaranta passi si riferiscono ai lavori precedenti. Larghezza e profondità nel 1500 restano ignote.',
  },
  '1500-san-nicolo-southern-bend-1': {
    en: 'Zendrini describes the outer channel, the Fuosa, turning gradually from east to south as it shoaled. He links this change to the growing use of Malamocco by loaded ships. The bend shown here is approximate. Its course and depth in 1500 are unknown.',
    it: 'Zendrini descrive il canale esterno, la Fuosa, che col progressivo interramento piegò da levante a mezzogiorno. Collega questo mutamento al crescente uso di Malamocco da parte delle navi cariche. La curva qui indicata è approssimativa. Tracciato e profondità nel 1500 sono ignoti.',
  },
}

const brentaTerrain = {
  'c1200-brenta-sant-ilario-1': {
    en: 'The diversion of 1142 or 1143 brought Brenta water towards Sant’Ilario. Bondesan and Furlanetto suggest that an older mouth north of Punta dei Lovi was the one closed in 1191 near Santa Marta. The band shows the general direction of flow near Fusina. Individual mouths, width and depth around 1200 remain uncertain.',
    it: 'La deviazione del 1142 o 1143 portò acque del Brenta verso Sant’Ilario. Bondesan e Furlanetto ipotizzano che la foce più antica a nord di Punta dei Lovi fosse quella chiusa nel 1191 presso Santa Marta. La fascia mostra la direzione generale del deflusso presso Fusina. Restano incerte le singole foci, la larghezza e la profondità intorno al 1200.',
  },
  'c1346-brenta-southern-1': {
    en: 'The cut ordered in 1324 ran west of the bank towards Volpego. The provincial atlas dates the diversion’s completion to 1327. The band ends at the tidal flats opposite San Marco in Boccalama. Its width and bed level are model assumptions. The changing flats give no date for the closure of a mouth.',
    it: 'Lo scavo ordinato nel 1324 correva a ovest dell’argine verso Volpego. L’atlante provinciale data al 1327 il completamento della deviazione. La fascia termina nelle piane di marea di fronte a San Marco in Boccalama. La larghezza e la quota del fondo sono ipotesi del modello. Il variare delle piane non data la chiusura di una foce.',
  },
  'c1346-fusina-embankment-1': {
    en: 'In 1339 councillors inspected the bank ordered in 1324 and proposed raising it by two and a half feet. This is a change in height. The model uses the same dry ground level as at Rialto to keep the bank above all three mean water levels. Its exact line, width and crest elevation are unknown.',
    it: 'Nel 1339 i consiglieri ispezionarono l’argine ordinato nel 1324 e proposero di rialzarlo di due piedi e mezzo. La misura indica un dislivello. Il modello usa la stessa quota di terreno asciutto di Rialto per tenere l’argine sopra i tre livelli medi dell’acqua. Restano ignoti il tracciato preciso, la larghezza e la quota di sommità.',
  },
}

const cannaregio1200Terrain = {
  'medieval-grand-canal': {
    en: 'Position and date grade C refer to the broad course and presence of the Grand Canal. The bank lines, widths, bed level and lining are schematic or unknown.',
    it: 'Il grado C per posizione e data riguarda il corso generale e la presenza del Canal Grande. Linee di sponda, larghezze, quota del fondo e rivestimenti sono schematici o ignoti.',
  },
  'rivoalto-north': {
    en: 'The regional model assigns this cell a schematic surface of +0.40 m ZMPS and a land class in all three scenarios. Date grade C refers to the assignment of this cell to the c. 1200 edition. The local date of emergence or consolidation is grade D. Boundaries, elevations and wet pockets remain uncertain.',
    it: 'Il modello regionale assegna a questa unità una quota schematica di +0,40 m ZMPS e la classifica come emersa nei tre scenari. Il grado C per la data riguarda l’attribuzione della cella all’edizione del 1200 circa. La data locale di emersione o consolidamento è di grado D. Restano incerti i limiti, le quote e le zone umide locali.',
  },
  'rivoalto-flats': {
    en: 'The regional model sets this shared Rivoalto cell at −0.85 m ZMPS, below working water. The dated built ground carries the houses, and the flats around it change from marsh at low water to tidal flat at working and high water. The change shows model sensitivity. Date grade C refers to the assignment of this cell to the c. 1200 edition. The local date of emergence or reclamation is grade D. The cell boundary and local ground level remain uncertain.',
    it: 'Il modello regionale assegna a questa unità condivisa di Rivoalto una quota di −0,85 m ZMPS, sotto il livello di riferimento. Il suolo edificato datato porta le case, e le piane intorno passano da barena nello scenario basso a velma negli scenari di riferimento e alto. Il passaggio indica la sensibilità del modello. Il grado C per la data riguarda l’attribuzione della cella all’edizione del 1200 circa. La data locale di emersione o bonifica è di grado D. Restano incerti il limite dell’unità e la quota locale.',
  },
}

const rivoaltoEarlyChannelLabels = {
  'rivoalto-channel': { en: 'Illustrative Rivoalto tidal channel', it: 'Canale di marea schematico di Rivoalto' },
  'olivolo-channel': { en: 'Illustrative Olivolo tidal channel', it: 'Canale di marea schematico di Olivolo' },
  'rivoalto-creeks': { en: 'Illustrative tidal channels and ponds of the Rivoalto islands', it: 'Canali di marea e chiari schematici delle isole di Rivoalto' },
}

export const isRivoalto421Terrain = (eraId, zone) => eraId === '421' && rivoaltoEarlyZones.has(zone)
export const isRivoalto540Terrain = (eraId, zone) => eraId === 'c540' && rivoaltoEarlyZones.has(zone)

const medievalRivoaltoGround = {
  en: 'This cell is part of the shared Rivoalto terrain model. Grade C locates the broad zone. The exact extent, ground level and date of the surface are unresolved (D). The three water scenarios show model sensitivity.',
  it: 'Questa cella fa parte del modello di terreno condiviso di Rivoalto. Il grado C indica la zona in senso ampio. Restano incerti il perimetro, la quota e la data della superficie (D). I tre scenari del livello dell’acqua mostrano la sensibilità del modello.',
}
const medievalGrandCanal = {
  en: 'The broad course and its connections are supported (C). The bank lines, width and bed section are schematic (D). The position of the medieval Megio mouth remains unresolved.',
  it: 'Il percorso generale e le sue connessioni sono attestati (C). I margini, la larghezza e la sezione del canale sono schematici (D). Resta incerta la posizione dello sbocco medievale del Megio.',
}

const giudeccaTerrain = {
  'giudecca-channel': {
    en: 'The rivus vicanus separated Spinale from Dorsoduro. The dated overlay supplies an approximate course. The bank lines, width and bed level are schematic.',
    it: 'Il rivus vicanus separava Spinale da Dorsoduro. La geometria medievale indica il tracciato approssimativo. Sponde, larghezza e quota del fondo sono schematiche.',
  },
  'giudecca-settled-core': {
    en: 'Sant’Eufemia locates the occupied waterfront on Spinale. The dated overlay gives a schematic extent. The surface elevation is inferred from the need for dry ground.',
    it: 'Sant’Eufemia localizza la riva abitata di Spinale. La geometria medievale ne indica l’estensione schematica. La quota del suolo è dedotta dalla necessità di terreno asciutto.',
  },
  'giudecca-west-church': {
    en: 'The western church was consecrated in 1188. A small dry cell locates its vicinity. Its medieval outline and ground level are unresolved.',
    it: 'La chiesa occidentale fu consacrata nel 1188. Una piccola unità di terreno emerso indica la zona. Restano incerti il perimetro medievale e la quota del suolo.',
  },
  'giudecca-west-convent': {
    en: 'The monastery founded in 1222 occupied the western site. The dated overlay supplies the illustrative extent of its dry ground. The medieval shoreline and ground level remain uncertain.',
    it: 'Il monastero fondato nel 1222 occupava il sito occidentale. La geometria medievale indica l’estensione ipotetica del terreno emerso. Restano incerte la linea di riva medievale e la quota del suolo.',
  },
  'giudecca-back-marsh': {
    en: 'A low patch behind the settled ridge illustrates a possible marsh margin. Its boundary, elevation and age are schematic. The water scenarios show how this patch changes class.',
    it: 'Una zona bassa dietro il dosso abitato rappresenta un possibile margine di barena. Perimetro, quota e datazione sono schematici. Gli scenari idrici mostrano come cambia la classe di quest’area.',
  },
  'giudecca-back-fill': {
    en: 'This dry patch illustrates possible reclamation for gardens by c. 1346. The 1500 view shows later cultivation. The date, extent and elevation of this fill remain unresolved.',
    it: 'Quest’area emersa illustra una possibile bonifica a orto entro il 1346 circa. La veduta del 1500 mostra coltivazioni più tarde. Restano incerte datazione, estensione e quota della bonifica.',
  },
  'giudecca-shoals': {
    en: 'This low-lying cell surrounds the island and the west end of the canal. Its extent, elevation and date are unresolved. Its class changes with the modelled water level.',
    it: 'Questa unità a bassa quota circonda l’isola e l’imboccatura occidentale del canale. Restano incerte estensione, quota e datazione. La sua classe cambia con il livello idrico del modello.',
  },
}

/**
 * @param {string} eraId
 * @param {'low' | 'working' | 'high'} [water]
 * @returns {import('geojson').FeatureCollection<import('geojson').Polygon | import('geojson').MultiPolygon, {
 *   id: string, zone: string, label: {en: string, it: string}, sourceIds: string[],
 *   surfaceM: number, kind: string, classification: string, uncertain: boolean,
 *   grades: typeof grades, basis: string, note?: {en: string, it: string}
 * }>}
 */
export function earlyLandscape(eraId, water = 'working') {
  const scenario = water === 'low' ? 0 : water === 'high' ? 2 : 1
  const edition = Object.hasOwn(model.editions, eraId) ? model.editions[eraId] : null
  // Only a basin already split carries the notes, sources and grades of the split.
  const splitBasin = medievalBasin.has(eraId) && edition?.features.some(({ zone }) => zone === 'lagoon-channels')
  return {
    type: 'FeatureCollection',
    features: (edition?.features ?? []).map(({ geometry, classes, ...properties }) => {
      // The built ground splits the regional Olivolo channel; every remaining piece keeps its note.
      const castelloNote = castello1346Terrain[eraId === 'c1346' && properties.zone === 'olivolo-channel'
        ? 'c1346-olivolo-channel-1' : properties.id]
      const builtGround = properties.zone.startsWith('built-ground-')
      const sanNicoloShore = properties.zone === 'san-nicolo-shore'
      const classification = classes[scenario]
      const uncertain = classes[0] !== classes[2]
      const rivoalto421 = isRivoalto421Terrain(eraId, properties.zone)
      const rivoalto540 = isRivoalto540Terrain(eraId, properties.zone)
      const rivoalto = rivoalto421 || rivoalto540
      const channelLabel = rivoalto && rivoaltoEarlyChannelLabels[properties.zone]
      const medievalGround = eraId === 'c1346' && ['rivoalto-flats', 'rivoalto-north'].includes(properties.zone)
      const medievalCanal = eraId === 'c1346' && properties.zone === 'medieval-grand-canal'
      // At c. 1050 the cathedral ground has its own dated note and grades.
      const cathedralGround = properties.zone === 'torcello-cathedral-ground' && Object.hasOwn(torcelloGround, eraId)
      const northScenario = ['c700', 'c840', 'c1000', 'c1050', 'c1100', 'c1120', 'c1160'].includes(eraId) && northScenarioZones.has(properties.zone) &&
        !(eraId === 'c1050' && terrain1050Notes[properties.zone]) && !cathedralGround
      const reviewed = reviewedId(eraId, properties.id)
      const own1000 = cathedralGround ? torcelloGroundNote(/** @type {keyof typeof torcelloGround} */ (eraId))
        : eraId === 'c1000' ? terrain1000Notes[properties.zone]
        : eraId === 'c1050' ? terrain1050Notes[properties.zone] ?? terrain1000Notes[properties.zone]
        : eraId === 'c1100' ? terrain1100Notes[properties.zone] ?? terrain1000Notes[properties.zone]
        : eraId === 'c1120' ? terrain1120Notes[properties.zone] ?? terrain1000Notes[properties.zone]
        : eraId === 'c1160' ? terrain1160Notes[properties.zone] ?? terrain1120Notes[properties.zone] ?? terrain1000Notes[properties.zone] : undefined
      const northeast = properties.zone === 'sant-erasmo-inlet'
      const malamocco = properties.zone === 'malamocco-inlet'
      const barrier = barrierNotes[properties.zone]
      const medievalNote = inletTerrain[properties.id] ?? brentaTerrain[properties.id] ?? (eraId === 'c1200' && cannaregio1200Terrain[properties.zone])
      const giudeccaNote = giudeccaTerrain[properties.zone]
      const basinNote = !splitBasin ? undefined
        : properties.zone === 'lagoon' && classes[0] === 'channel' ? medievalBasinWholeNote
        : medievalBasinNotes[properties.zone]
      // On the natural archipelago the 2002 survey and the archipelago explain their own cells; a row's general note follows.
      const ownNote = natural.has(eraId)
        ? own1000 ?? bathymetryNotes[properties.zone] ?? archipelagoNotes[properties.zone] ?? groundNotes[reviewed] : undefined
      /** @param {{en: string, it: string}} note */
      const withOwn = note => ownNote ? { en: `${ownNote.en} ${note.en}`, it: `${ownNote.it} ${note.it}` } : note
      const featureGrades = rivoalto ? { ...grades, position: channelLabel ? 'D' : 'C', roof: 'N', date: 'D' }
        : properties.sourceIds.includes('woodcut1500') ? { ...grades, date: 'B' } : { ...grades, ...(eraId === '421' ? terrain421Grades[properties.id] : eraId === 'c540' ? terrain540Grades[properties.id] : {}) }
      return {
        type: 'Feature',
        id: properties.id,
        // Before 900 each zone is one record, drawn as a multipolygon.
        geometry: geometry.type === 'MultiPolygon'
          ? { type: 'MultiPolygon', coordinates: geometry.coordinates }
          : { type: 'Polygon', coordinates: geometry.coordinates },
        properties: {
          ...properties,
          label: properties.zone === 'san-nicolo-inlet' && (eraId === '421' || lidoTerrainGrades[reviewed])
            ? { en: 'Schematic San Nicolò inlet', it: 'Bocca schematica di San Nicolò' }
            : channelLabel || properties.label,
          sourceIds: (natural.has(eraId) || basinNote) && properties.zone === 'lagoon' ? [...properties.sourceIds, 'bathymetry2002']
            : properties.id === 'c1200-brenta-sant-ilario-1' ? [...properties.sourceIds, 'simonettiBrenta']
            : properties.id === 'c1346-san-nicolo-inlet-1' ? ['zendrini-ports', ...properties.sourceIds]
            : eraId === 'c1050' && properties.zone === 'rivoalto-made-ground' ? [...properties.sourceIds, 'besta-torcello', 'kehr-torcello']
            : eraId === 'c1100' && properties.zone === 'rivoalto-made-ground' ? [...properties.sourceIds, 'besta-torcello', 'kehr-torcello', 'annales-venetici-breves']
            // On the natural archipelago the drawn islands and Olivolo keep only the archipelago's firm ground.
            : natural.has(eraId) && archipelagoIslands.has(properties.zone)
            ? [...properties.sourceIds, 'island-map', 'medieval-edges']
            : rivoalto && properties.zone === 'olivolo'
            ? [...properties.sourceIds, 'island-map', rivoalto540 ? 'fortiOlivolo540' : 'fortiOlivolo', 'gliozzoOlivolo']
            : natural.has(eraId) && properties.zone === 'olivolo' ? [...properties.sourceIds, 'island-map']
            : rivoalto540 ? properties.sourceIds.map(id => id === 'cassiodorus' ? 'cassiodorus540' : id)
            : groundSources[reviewed] ? [...properties.sourceIds, ...groundSources[reviewed]]
            : eraId === 'c1160' && terrain1160Sources[properties.zone] ? [...properties.sourceIds, ...terrain1160Sources[properties.zone]]
            : eraId === 'c1050' && terrain1050Sources[properties.zone] ? [...properties.sourceIds, ...terrain1050Sources[properties.zone]]
            : after1000.has(eraId) && properties.zone === 'olivolo-channel' ? [...properties.sourceIds, 'med-dorigo']
            : after1000.has(eraId) && properties.zone === 'san-marco-campanile-ground' ? [...properties.sourceIds, 'san-marco-phases']
            : cathedralGround ? [...properties.sourceIds, ...(torcelloGround[eraId].sourceIds ?? torcelloGroundLater)]
            : properties.sourceIds,
          classification,
          kind: scenario === 1 && uncertain ? 'uncertain' : classification,
          uncertain,
          grades: {
            ...featureGrades, ...lidoTerrainGrades[reviewed],
            // Terrain has no roof. Every Rivoalto, northern and Lido cell on the natural archipelago carries N.
            ...(natural.has(eraId) ||
              ((eraId === 'c1200' || eraId === 'c1346') && medievalLagoonZones.has(properties.zone)) ? { roof: 'N' } : {}),
            // Terrain has no roof, as in the 421 and c540 Rivoalto cells.
            ...(rivoaltoTerrainGrades[reviewed] ? { roof: 'N', ...rivoaltoTerrainGrades[reviewed] } : {}),
            ...(medievalGround ? { date: 'D' } : {}),
            ...(medievalNote ? { roof: 'N' } : {}),
            ...(giudeccaNote ? { roof: 'N',
              ...(properties.sourceIds.includes('giudecca-settlement') ? { position: 'D', date: 'D' } : {}),
            } : {}),
            ...(castelloNote ? { roof: 'N', date: 'D',
              ...(properties.zone === 'olivolo-channel' ? { position: 'D' } : {}),
            } : {}),
            ...(builtGround ? { roof: 'N' } : {}),
            ...(northScenario ? { date: 'D', ...(northScenarioChannels.has(properties.zone) ? { position: 'D' } : {}) } : {}),
            ...(northeast || (malamocco && eraId !== '1500') ? { position: 'D', date: 'D' } : {}),
            ...(barrier || properties.zone === 'ammiana' ? { date: 'D' } : {}),
            ...(properties.zone === 'dossa-channel' ? { position: 'D', footprint: 'D', height: 'D', roof: 'N', date: 'D' } : {}),
            ...(natural.has(eraId) || basinNote ? bathymetryGrades[properties.zone] : {}),
            ...(basinNote ? { date: 'D' } : {}),
            ...(properties.zone === 'lio-maggiore-inlet-reference' ? { position: 'D' } : {}),
            ...(properties.zone === 'san-pietro-canal' ? { position: 'D', date: eraId === 'c1160' ? 'C' : 'D' } : {}),
            ...(after1000.has(eraId) ? terrain1000Grades[properties.zone] : {}),
            ...(eraId === 'c1160' ? terrain1160Grades[properties.zone] : {}),
            ...(eraId === 'c1050' ? terrain1050Grades[properties.zone] : {}),
            // The cathedral ground at c. 840 too, a detailed site whose footprint, appearance and date take cited grades before 900.
            ...(cathedralGround ? terrain1000Grades['torcello-cathedral-ground'] : {}),
          },
          basis: 'schematic',
          ...(castelloNote ? { note: castelloNote } : {}),
          ...(builtGround ? { note: builtGroundNote } : {}),
          ...(sanNicoloShore ? { note: sanNicoloShoreNote } : {}),
          ...(medievalNote ? { note: medievalNote } : {}),
          ...(giudeccaNote ? { note: giudeccaNote } : {}),
          ...(basinNote ? { note: basinNote } : {}),
          ...(ownNote ? { note: ownNote } : {}),
          ...(rivoalto540 ? { note: withOwn(rivoalto540Limit) } : northScenario ? { note: withOwn(northScenarioNote) } : {}),
          ...(northeast ? { note: northeastOpening } : {}),
          ...(medievalGround ? { note: medievalRivoaltoGround } : medievalCanal ? { note: medievalGrandCanal } : {}),
          ...(lidoTerrainGrades[reviewed] ? { note: withOwn({
            en: 'Schematic research preview: the exact phase boundary, date and elevation are unresolved. Position C means broad regional orientation only; named inlet alignments remain D. Water scenarios describe model sensitivity, not dated flooding or abandonment.',
            it: 'Anteprima di ricerca schematica: il limite di fase, la data e la quota esatti restano incerti. La posizione C indica soltanto un orientamento regionale generale; i tracciati delle bocche nominate restano D. Gli scenari idrici descrivono la sensibilità del modello, non date accertate di allagamento o abbandono.',
          }) } : {}),
          ...(barrier ? { note: barrier } : {}),
          ...(properties.zone === 'dossa-channel' ? { note: {
            en: 'Piles on the bank of the Dolce, also called Dossa, suggest a watercourse between Sant’Ariano and La Cura (C). The line follows the 2002 survey. Its 45 m width, depth and continuity through the centuries are conjectural (D). Whether the Sile once flowed here is disputed.',
            it: 'I pali sulla sponda della Dolce, detta anche Dossa, suggeriscono un corso d’acqua fra Sant’Ariano e La Cura (C). Il tracciato segue il rilievo del 2002. La larghezza di 45 m, la profondità e la continuità attraverso i secoli sono ipotetiche (D). È discusso se qui scorresse il Sile.',
          } } : {}),
          ...(properties.zone === 'ammiana' ? { note: {
            en: 'The outline follows the present islands of Santa Cristina and Motta dei Cunicci. The shore and ground levels at this date are unknown. The water scenarios show how sensitive this low ground is to sea level.',
            it: 'Il perimetro segue le isole odierne di Santa Cristina e della Motta dei Cunicci. La riva e le quote del terreno a questa data sono ignote. Gli scenari mostrano quanto questi terreni bassi risentano del livello del mare.',
          } } : {}),
          ...(properties.zone === 'ammiana-gardens' ? { note: {
            en: 'A boundary of May 1152 names the gardens of Ammiana near the San Lorenzo bridge. The gardens gave the island now called Santa Cristina an earlier name. We infer dry ground facing San Lorenzo (C). The quarter hectare and its height are estimates (D). No bridge or plot is traced.',
            it: 'Un confine del maggio 1152 nomina gli orti di Ammiana presso il ponte di San Lorenzo. Gli orti dettero il nome all’isola oggi detta Santa Cristina. Si ipotizza un terreno emerso di fronte a San Lorenzo (C). Il quarto di ettaro e la quota sono stime (D). Il ponte e i singoli appezzamenti restano da localizzare.',
          } } : {}),
          ...(properties.zone === 'lio-maggiore-inlet-reference' ? { note: {
            en: 'The north-eastern lagoon drained to the sea through the port of Lio Maggiore until the sixteenth century. The course through the barrier, width and depth are conjectural (D).',
            it: 'Fino al Cinquecento la laguna nordorientale comunicava con il mare attraverso il porto di Lio Maggiore. Il tracciato attraverso il cordone, la larghezza e la profondità sono ipotetici (D).',
          } } : {}),
          ...(properties.zone === 'san-pietro-canal' ? { note: {
            en: 'A grant of June 1138 places San Daniele on the opposite bank from the bishopric of Olivolo. This suggests a canal around 1160 (C). Its presence around 1120 is conjectural (D). The model borrows the central reach and the 30 m width from the map of c. 1200. No measurement survives.',
            it: 'Una concessione del giugno 1138 situa San Daniele sulla riva opposta al vescovado di Olivolo. Si deduce la presenza di un canale intorno al 1160 (C). La sua esistenza intorno al 1120 è ipotetica (D). Il modello riprende il tratto centrale e la larghezza di 30 m dalla carta del 1200 circa. Non si conservano misure.',
          } } : {}),
          ...(malamocco ? { note: medievalNote || malamoccoOpening } : {}),
        },
      }
    }),
  }
}
