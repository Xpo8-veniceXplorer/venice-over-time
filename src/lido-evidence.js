// The evidence of the Lido's dated land and water (research/data/islands/lido.json) and of San Nicolò al Lido from 1500
// to Today (src/lido-san-nicolo.js), graded by the Lido register (research/notes/registers/islands-lido.md). San Nicolò
// is a detailed site, so no attribute is D.
import { addReference, bilingual as bi } from './evidence-sources.js'

const inspected = { acquisition: 'inspected' }
const history = addReference('lido-san-nicolo-bernardello-merlo', 'Bernardello and Merlo, Nuovi metodi per l’analisi storica (2021), pp. 68–75',
  'Ateneo Veneto CCVIII', 'https://ateneoveneto.org/wp-content/uploads/2023/06/Ateneo_Veneto_3_CCVIII_20_2_Bernardello-Merlo.pdf', {
    ...inspected, limits: bi('Dates the medieval layout, the western dormitory block (1451–1496), the refectory begun in 1496, the cloister (1530), the raising of the dormitory (1584) and the church of the seventeenth century. Gives no dimensions of the blocks.',
      'Data l’impianto medievale, il corpo occidentale del dormitorio (1451–1496), il refettorio avviato nel 1496, il chiostro (1530), il sopralzo del dormitorio (1584) e la chiesa del Seicento. Non dà misure dei corpi.'),
  })
const survey = addReference('lido-san-nicolo-survey-2025', 'Lazzaretto et al., San Nicolò del Lido (2025), pp. 2990–2993', 'FrancoAngeli',
  'https://doi.org/10.3280/oa-1430-c910', {
    ...inspected, limits: bi('Registers the Romanesque basilica on the monastery’s north wall and reads its beam seats at about 6.77 m and 9 m, with an 11 m ridge.',
      'Colloca la basilica romanica sulla parete nord del monastero e legge gli appoggi delle travi a circa 6,77 m e 9 m, con un colmo di 11 m.'),
  })
const levi = addReference('lido-san-nicolo-levi-1890', 'Cesare Augusto Levi · I campanili di Venezia (1890), §141, p. 88', 'Internet Archive',
  'https://archive.org/details/icampanilidivene00levi', {
    ...inspected, record: '§141, p. 88', publication: bi('1890', '1890'),
    limits: bi('Levi has the church rebuilt from its foundations in 1626 to the design of its abbot Rafael of Verona, and the bell tower “about 38 metres high, with a good belfry”, in the style of the 1400s up to the belfry and of the seventeenth century above it.',
      'Levi dice la chiesa rinnovata dalle fondamenta nel 1626 su disegno dell’abate Rafael di Verona e il campanile «circa 38 metri elevato con buona cella», dello stile del 1400 fino alla cella e del secolo XVII sopra.'),
  })
const church = addReference('lido-san-nicolo-church-osm', 'San Nicolò al Lido, church outline', 'OpenStreetMap · way 140950703',
  'https://www.openstreetmap.org/way/140950703', { ...inspected, rights: bi('ODbL 1.0', 'ODbL 1.0') })
const monastery = addReference('lido-san-nicolo-monastery-osm', 'San Nicolò al Lido, monastery outline', 'OpenStreetMap · way 140950720',
  'https://www.openstreetmap.org/way/140950720', { ...inspected, rights: bi('ODbL 1.0', 'ODbL 1.0') })
const today = ['veneto-edifici-2010', 'mase-lidar-2008']
const orthophoto2012 = addReference('lido-san-nicolo-orthophoto-2012', 'AGEA 2012 orthophoto (national colour series)', 'MASE Geoportale Nazionale',
  'https://wms.pcn.minambiente.it/ogc?map=/ms_ogc/WMS_v1.3/raster/ortofoto_colore_12.map&service=WMS&request=GetCapabilities', {
    ...inspected, limits: bi('Shows a round pale cap about 5 m across on the north flank of the church, at the bell tower, and the church’s and monastery’s tiled pitched roofs. The acquisition day over the Lido is unverified, and relief displacement can shift the cap from the tower’s base by a few metres.',
      'Mostra una cuspide rotonda chiara di circa 5 m sul fianco nord della chiesa, al campanile, e i tetti a falde in coppi della chiesa e del monastero. Il giorno della ripresa sul Lido non è verificato, e lo spostamento prospettico può scostare la cuspide dalla base della torre di qualche metro.'),
  })

const roofType = bi('The roofs are pitched and covered in curved clay tiles (coppi), as the woodcut of 1500 shows across the lagoon’s churches and houses. Pitch, eaves projection and the apse coverings are inferred, so the roof is C.',
  'I tetti sono a falde e coperti di coppi, come la xilografia del 1500 mostra per le chiese e le case della laguna. Pendenza, sporgenza di gronda e coperture delle absidi sono dedotte, perciò il tetto è C.')

export const lidoSanNicoloVolumes = {
  'lido-san-nicolo-1500': {
    area: 'lido', first: 0, last: 0, events: [],
    label: bi('San Nicolò al Lido · Romanesque church and monastery blocks', 'San Nicolò al Lido · chiesa romanica e corpi del monastero'),
    sourceIds: [survey, history, monastery, ...today],
    note: bi('Bernardello and Merlo find the medieval layout unchanged in plan from the eleventh century until the church of 1627–1628, so the Romanesque basilica of the c. 1346 model stands in 1500, without that model’s ground patch. Beside it stand the eastern block, whose fabric survives in the east wing, and the western block, extended as the dormitory between 1451 and 1496. The refectory begun in 1496, the cloister of 1530, the Council of Ten’s house, the walls and the bell tower first shown in 1559 are held, and so is the ground around the precinct.',
      'Bernardello e Merlo trovano l’impianto medievale invariato dall’XI secolo fino alla chiesa del 1627–1628, perciò nel 1500 sta la basilica romanica del modello del 1346 circa, senza la sua area di terreno. Accanto stanno il corpo orientale, la cui muratura sopravvive nell’ala est, e il corpo occidentale, ampliato come dormitorio tra il 1451 e il 1496. Il refettorio avviato nel 1496, il chiostro del 1530, la casa del Consiglio dei dieci, le mura e il campanile, mostrati per la prima volta nel 1559, sono sospesi, come il terreno attorno al recinto.'),
    grades: { position: 'C', footprint: 'C', height: 'C', roof: 'C', appearance: 'C', date: 'C' },
    attributes: {
      position: { grade: 'C', sourceIds: [survey, monastery], note: bi('The basilica keeps the c. 1346 model’s fit to the surviving south arcade. The two blocks follow the 2010 survey outline of the monastery’s east and west wings, where their fabric survives.',
        'La basilica mantiene la collocazione del modello del 1346 circa sull’arcata meridionale superstite. I due corpi seguono la sagoma del rilievo del 2010 delle ali est e ovest del monastero, dove sopravvive la loro muratura.') },
      footprint: { grade: 'C', sourceIds: [survey, history, monastery], note: bi('The basilica’s plan is the excavated and surveyed one of the c. 1346 model. The blocks take the surviving wings’ outlines; the eastern block stops at the cloister’s south side because its southern extension, the refectory of 1496, is held.',
        'La pianta della basilica è quella scavata e rilevata del modello del 1346 circa. I corpi prendono le sagome delle ali superstiti; il corpo orientale si ferma al lato sud del chiostro perché il suo prolungamento, il refettorio del 1496, è sospeso.') },
      height: { grade: 'C', sourceIds: [survey, history], note: bi('The basilica rises to the 2025 study’s beam seats, about 6.77 m and 9 m, with an 11 m ridge. The dormitory was raised under a contract of 1584, so before it the blocks were lower than today’s 12 m: two storeys, 8 m to the eaves, are inferred.',
        'La basilica sale agli appoggi delle travi dello studio del 2025, circa 6,77 m e 9 m, con colmo a 11 m. Il dormitorio fu sopraelevato con un contratto del 1584, perciò prima i corpi erano più bassi dei 12 m odierni: si deducono due piani, 8 m alla gronda.') },
      roof: { grade: 'C', sourceIds: [survey, '1500'], note: roofType },
      appearance: { grade: 'C', sourceIds: [survey], note: bi('The survey identifies reused Roman brick above the surviving arcade; the blocks’ brick and plaster and their window rows are inferred by type.',
        'Il rilievo identifica laterizi romani di reimpiego sopra l’arcata superstite; laterizio e intonaco dei corpi e le loro file di finestre sono dedotti dal tipo.') },
      date: { grade: 'C', sourceIds: [history], note: bi('Bernardello and Merlo date the western block’s extension after 1451 and before 1496.',
        'Bernardello e Merlo datano l’ampliamento del corpo occidentale dopo il 1451 e prima del 1496.') },
    },
  },
  'lido-san-nicolo': {
    area: 'lido', first: 1, last: 7, events: [],
    label: bi('San Nicolò al Lido · church of 1627–1628, bell tower and monastery', 'San Nicolò al Lido · chiesa del 1627–1628, campanile e monastero'),
    sourceIds: [history, levi, church, monastery, ...today],
    note: bi('The church rebuilt in 1626–1628 (Levi; the San Nicolò studies) stands west of the Romanesque basilica, whose south arcade survives in the monastery’s north wing. Round the cloister of 1530 stand the four ranges, with the west range raised as the dormitory in 1584. The bell tower, about 38 m high, has a fifteenth-century shaft and a seventeenth-century belfry (Levi, 1890); the bell tower is shown in 1559 and Denaix labels it in 1809–1811. The form is the same in every edition from c. 1729: the fort’s barracks, the Council of Ten’s house and the walls are held.',
      'La chiesa rifatta nel 1626–1628 (Levi; gli studi su San Nicolò) sta a ovest della basilica romanica, la cui arcata meridionale sopravvive nell’ala nord del monastero. Attorno al chiostro del 1530 stanno le quattro ali, con l’ala ovest sopraelevata come dormitorio nel 1584. Il campanile, alto circa 38 m, ha la canna del Quattrocento e la cella del Seicento (Levi, 1890); il campanile è mostrato nel 1559 e Denaix lo indica nel 1809–1811. La forma è la stessa in ogni edizione dal 1729 circa: la caserma del forte, la casa del Consiglio dei dieci e le mura sono sospese.'),
    grades: { position: 'C', footprint: 'C', height: 'C', roof: 'C', appearance: 'C', date: 'C' },
    attributes: {
      position: { grade: 'C', sourceIds: [church, monastery, orthophoto2012, ...today], note: bi('The church and monastery follow the 2010 survey outlines. The bell tower has no survey outline of its own; it stands at the round cap that the 2012 national orthophoto shows on the church’s north flank, which relief displacement may shift by a few metres.',
        'Chiesa e monastero seguono le sagome del rilievo del 2010. Il campanile non ha una sagoma di rilievo propria; sta presso la cuspide rotonda che l’ortofoto nazionale del 2012 mostra sul fianco nord della chiesa, che lo spostamento prospettico può scostare di qualche metro.') },
      footprint: { grade: 'C', sourceIds: [church, monastery, 'veneto-edifici-2010'], note: bi('The plans are the survey outlines simplified into the nave, chancel and apse and the four ranges round the cloister, carried back while the wings dated before 1729 persist.',
        'Le piante sono le sagome del rilievo semplificate in navata, presbiterio e abside e nelle quattro ali attorno al chiostro, riportate indietro finché persistono le ali datate prima del 1729.') },
      height: { grade: 'C', sourceIds: [levi, 'mase-lidar-2008'], note: bi('The church’s eaves, 12.47 m, and the monastery’s, 12.12 m, are the 2008 LiDAR eaves proxy of their survey outlines, carried to Today and back while the footprints persist. The bell tower takes Levi’s printed “about 38 metres”.',
        'Le gronde della chiesa, 12,47 m, e del monastero, 12,12 m, sono l’indicatore LiDAR di gronda del 2008 delle loro sagome di rilievo, riportato a oggi e indietro finché le impronte persistono. Il campanile prende i «circa 38 metri» stampati da Levi.') },
      roof: { grade: 'C', sourceIds: [church, monastery, orthophoto2012], note: bi(`${roofType.en} The 2012 orthophoto shows the church’s and monastery’s pitched tiled roofs and the tower’s round cap.`,
        `${roofType.it} L’ortofoto del 2012 mostra i tetti a falde in coppi della chiesa e del monastero e la cuspide rotonda del campanile.`) },
      appearance: { grade: 'C', sourceIds: [levi, church, orthophoto2012], note: bi('Brick walls with a stone front, pediment and portal, and the window rows, are inferred by type. The tower is drawn as a brick shaft 6.2 m square to 28 m, a belfry with an opening on each face to 33.8 m, and a round drum and conical cap to Levi’s 38 m. Its width and the proportions of belfry and cap are inferred from the cap about 5 m across that the orthophoto shows and from the lagoon’s bell towers of that height; Levi gives only the total.',
        'Muri in laterizio con facciata in pietra, frontone e portale, e le file di finestre, sono dedotti dal tipo. Il campanile è disegnato come una canna in laterizio di 6,2 m di lato fino a 28 m, una cella con un’apertura per lato fino a 33,8 m e un tamburo rotondo con cuspide conica fino ai 38 m di Levi. La larghezza e le proporzioni di cella e cuspide sono dedotte dalla cuspide di circa 5 m che mostra l’ortofoto e dai campanili lagunari di quell’altezza; Levi dà solo l’altezza totale.') },
      date: { grade: 'C', sourceIds: [levi, history], note: bi('Levi and the San Nicolò studies date the church to 1626–1628, Bernardello and Merlo the cloister to 1530 and the dormitory’s raising to 1584, from secondary summaries.',
        'Levi e gli studi su San Nicolò datano la chiesa al 1626–1628, Bernardello e Merlo il chiostro al 1530 e il sopralzo del dormitorio al 1584, da sintesi secondarie.') },
    },
  },
}

// The dated land and water of research/data/islands/lido.json, as the bake names them in the surface revisions.
const reference = (/** @type {string} */ id, /** @type {string} */ title, /** @type {string} */ url) =>
  addReference(id, title, new URL(url).hostname, url, inspected)
const inlet1878 = reference('mose-1878', 'The Lido inlet in 1878, MOSE site', 'https://mosevenezia.eu/wp-content/uploads/2024/11/MOSE_bocca-lido-storia-1878.jpg')
const inlet1897 = reference('mose-1897', 'The Lido inlet in 1897–1901, MOSE site', 'https://mosevenezia.eu/wp-content/uploads/2024/11/MOSE_bocca-lido-storia-1897.jpg')
const dalpaos = reference('dalpaos-2010', 'D’Alpaos, L’evoluzione morfologica della laguna di Venezia (2010)',
  'https://www.comune.venezia.it/sites/default/files/publicCPSM2/pubblicazioni/D_Alpaos_ICPSM_L_evoluzione_morfologica_della_laguna_di_Venezia_2010.pdf')
const mose = reference('mose-chronology', 'MOSE, chronology of the works', 'https://mosevenezia.eu/cronologia/')
const orthophoto = reference('orthophoto-1994-1998', 'National black-and-white orthophoto 1994–1998 (Geoportale Nazionale), WMS',
  'https://wms.pcn.minambiente.it/ogc?map=%2Fms_ogc%2FWMS_v1.3%2Fraster%2Fortofoto_bn_94.map&service=WMS&request=GetCapabilities&version=1.3.0')
const rocchetta = reference('rocchetta', 'fortificazioni.net, Batteria Rocchetta', 'https://www.fortificazioni.net/batterie/Rocchetta.htm')
const outline = 'osm-islands-2026-12-11'
const open = { position: 'C', footprint: 'C', height: 'C', roof: 'N', appearance: 'C', date: 'C' }
const surface = (/** @type {number} */ first, /** @type {number} */ last, /** @type {string} */ en, /** @type {string} */ it,
  /** @type {string[]} */ sourceIds, /** @type {{en: string, it: string}} */ note) =>
  ({ area: 'lido', first, last, label: bi(en, it), sourceIds, events: [], note, grades: open })

export const lidoSurfaces = {
  'lido-san-nicolo-jetty-before-1878': surface(0, 4, 'Lido inlet before the San Nicolò jetty', 'Bocca di Lido prima del molo di San Nicolò',
    [inlet1878, inlet1897, dalpaos, outline], bi(
      'The map of 1878 shows the Lido inlet without jetties, and the map of 1897–1901 shows the San Nicolò jetty running out from the north end of the Lido; D’Alpaos gives the jetties as finished in 1892. The jetty’s registered outline east of where it leaves the beach is water until then, and in c. 1886, when the arm’s extent is unknown, it is held and not drawn. The shore of the north tip, which grew after the jetty, is not dated, so today’s beach stands.',
      'La carta del 1878 mostra la bocca di Lido senza moli, e quella del 1897–1901 mostra il molo di San Nicolò che parte dall’estremità nord del Lido; D’Alpaos dà i moli come finiti nel 1892. La sagoma registrata del molo, a est del punto in cui lascia la spiaggia, è acqua fino ad allora, e nel 1886 circa, quando l’estensione del braccio non è nota, è sospesa e non disegnata. La riva della punta nord, cresciuta dopo il molo, non è datata, perciò resta la spiaggia di oggi.')),
  'lido-san-nicolo-jetty-mose-widening': surface(5, 6, 'MOSE widening of the San Nicolò jetty', 'Allargamento del MOSE del molo di San Nicolò',
    [mose, orthophoto, inlet1897, outline], bi(
      'The MOSE works, begun on 14 May 2003, widened the existing San Nicolò jetty. Before them the jetty is the narrow arm of the 1994–1998 national orthophoto, a 14 m band about the centreline read on it, so the rest of today’s jetty root is water in 1913 and 1997.',
      'I lavori del MOSE, iniziati il 14 maggio 2003, allargarono il molo di San Nicolò esistente. Prima il molo è il braccio stretto dell’ortofoto nazionale 1994–1998, una fascia di 14 m attorno all’asse letto su di essa, perciò il resto della radice odierna del molo è acqua nel 1913 e nel 1997.')),
  'lido-alberoni-jetty-before-1839': surface(0, 1, 'Malamocco inlet before the Alberoni jetty', 'Bocca di Malamocco prima del molo degli Alberoni',
    [dalpaos, outline], bi(
      'D’Alpaos shows the project map of 1839 and gives the north jetty of the Malamocco inlet as finished in 1845, so its registered outline is water in 1500 and c. 1729. The Alberoni’s shore, which grew after the jetty, is not dated, so today’s shore stands.',
      'D’Alpaos mostra la carta di progetto del 1839 e dà il molo nord della bocca di Malamocco come finito nel 1845, perciò la sua sagoma registrata è acqua nel 1500 e nel 1729 circa. La riva degli Alberoni, cresciuta dopo il molo, non è datata, perciò resta quella di oggi.')),
  'lido-modern-swimming-pools': surface(0, 6, 'Ground under the modern swimming pools', 'Terreno sotto le piscine moderne',
    [outline], bi(
      'The model’s water is today’s, which on the Lido includes the swimming pools of the hotels and villas that OpenStreetMap maps. No source dates a pool before 1913, so the pools are ground from 1500 to 1913. In 1997 the hotels and villas they belong to are held, so their pools are not drawn as water either.',
      'L’acqua del modello è quella di oggi, che al Lido comprende le piscine degli alberghi e delle ville cartografate da OpenStreetMap. Nessuna fonte data una piscina prima del 1913, perciò le piscine sono terreno dal 1500 al 1913. Nel 1997 gli alberghi e le ville cui appartengono sono sospesi, perciò nemmeno le loro piscine sono disegnate come acqua.')),
  'lido-north-tip-beach-after-1878': surface(0, 4, 'Sea off the north tip before the jetty', 'Mare davanti alla punta nord prima del molo',
    [inlet1878, outline], bi(
      'The map of 1878 shows the Lido’s seaward shore south of the inlet well inland of today’s beach, which grew after the San Nicolò jetty was built. Fitted on today’s jetty, whose head and root its dashed outline marks, at about 6 m a pixel, it places the 1878 shore about 150–250 m inland. Today’s ground more than 40 m beyond that shore is water until c. 1886, the edition nearest the map. Before 1878 the shore is not dated, so the map’s shore stands in for it. The map’s holder and reuse terms are unverified, and the drawn edge is the fit’s, not a traced line.',
      'La carta del 1878 mostra la riva a mare del Lido a sud della bocca ben più all’interno della spiaggia di oggi, cresciuta dopo la costruzione del molo di San Nicolò. Adattata sul molo di oggi, di cui il suo contorno tratteggiato segna la testata e la radice, a circa 6 m per pixel, colloca la riva del 1878 circa 150–250 m all’interno. Il terreno di oggi oltre 40 m da quella riva è acqua fino al 1886 circa, l’edizione più vicina alla carta. Prima del 1878 la riva non è datata, perciò quella della carta ne fa le veci. Detentore e condizioni di riuso della carta non sono verificati, e il bordo disegnato è quello dell’adattamento, non una linea ricalcata.')),
  'lido-rocchetta-moat-before-1849': surface(0, 2, 'Ground before the Batteria Rocchetta’s moat', 'Terreno prima del fossato della Batteria Rocchetta',
    [rocchetta, outline], bi(
      'The Batteria Rocchetta, an open battery with a moat 10–14 m wide, was built by the Austrians in 1849–1850. Its moat, OpenStreetMap water polygon 146174757, is ground before then.',
      'La Batteria Rocchetta, una batteria aperta con un fossato largo 10–14 m, fu costruita dagli Austriaci nel 1849–1850. Il suo fossato, il poligono d’acqua 146174757 di OpenStreetMap, è terreno prima di allora.')),
}
