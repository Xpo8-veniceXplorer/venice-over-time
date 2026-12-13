// The evidence of San Nicolò al Lido from 1500 to Today (src/lido-san-nicolo.js), graded by the Lido register
// (research/notes/registers/islands-lido.md). San Nicolò is a detailed site, so no attribute is D. The Lido's dated land
// and water carry their own labels, notes and grades in research/data/islands/lido.json.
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

const records = {
  'lido-san-nicolo-1500': {
    editions: ['1500'],
    label: bi('San Nicolò al Lido · Romanesque church and monastery blocks', 'San Nicolò al Lido · chiesa romanica e corpi del monastero'),
    sourceIds: [survey, history, monastery, ...today],
    note: bi('Bernardello and Merlo find the medieval layout unchanged in plan from the eleventh century until the church of 1627–1628, so the Romanesque basilica of the c. 1346 model stands in 1500, without that model’s ground patch. Beside it stand the eastern block, whose fabric survives in the east wing, and the western block, extended as the dormitory between 1451 and 1496. Not drawn are the medieval northern block that linked the two, which Bernardello and Merlo deduce from Gallo’s drawing of 1559, and the medieval cloister at the centre, whose form is unknown; the refectory begun in 1496, the cloister of 1530, the Council of Ten’s house and the walls; and the ground around the precinct. Nor is the bell tower: Levi dates its shaft to the fifteenth century, so it probably stood in 1500, but no source shows it before Gallo’s drawing of 1559, and it is drawn from c. 1600.',
      'Bernardello e Merlo trovano l’impianto medievale invariato dall’XI secolo fino alla chiesa del 1627–1628, perciò nel 1500 sta la basilica romanica del modello del 1346 circa, senza la sua area di terreno. Accanto stanno il corpo orientale, la cui muratura sopravvive nell’ala est, e il corpo occidentale, ampliato come dormitorio tra il 1451 e il 1496. Non sono disegnati il corpo settentrionale medievale che univa i due, che Bernardello e Merlo deducono dal disegno di Gallo del 1559, e il chiostro medievale al centro, di forma ignota; il refettorio avviato nel 1496, il chiostro del 1530, la casa del Consiglio dei dieci e le mura; e il terreno attorno al recinto. Né lo è il campanile: Levi ne data la canna al Quattrocento, perciò probabilmente esisteva nel 1500, ma nessuna fonte lo mostra prima del disegno di Gallo del 1559, ed è disegnato dal 1600 circa.'),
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
  'lido-san-nicolo-1600': {
    editions: ['c1600'],
    label: bi('San Nicolò al Lido · Romanesque church, bell tower and monastery', 'San Nicolò al Lido · chiesa romanica, campanile e monastero'),
    sourceIds: [survey, history, levi, monastery, church, orthophoto2012, ...today],
    note: bi('The Romanesque basilica stands until the church of 1627–1628 replaced it (Bernardello and Merlo), so c. 1600 draws it, as 1500 does, with the bell tower beside it that Gallo’s drawing of 1559 shows. The east, south and west ranges round the cloister of 1530 stand as c. 1729 draws them, with the west range raised as the dormitory under the contract of 1584, but stop clear of the basilica’s south aisle as the blocks of 1500 do. The north range’s present form dates from about 1620, when the old church’s side aisle was walled in; in 1600 a portico with the loggia of the 1584 contract stood there, whose form is not recorded, so it is held. The church of 1627 is not drawn.',
      'La basilica romanica resta fino a quando la sostituì la chiesa del 1627–1628 (Bernardello e Merlo), perciò il 1600 circa la disegna, come il 1500, con accanto il campanile che il disegno di Gallo del 1559 mostra. Le ali est, sud e ovest attorno al chiostro del 1530 stanno come le disegna il 1729 circa, con l’ala ovest sopraelevata come dormitorio secondo il contratto del 1584, ma si fermano prima della navata sud della basilica, come i corpi del 1500. La forma attuale dell’ala nord risale a verso il 1620, quando fu tamponata la navata laterale della chiesa antica; nel 1600 vi stava un portico con la loggia del contratto del 1584, la cui forma non è documentata, perciò è tenuto in sospeso. La chiesa del 1627 non è disegnata.'),
    attributes: {
      position: { grade: 'C', sourceIds: [survey, monastery, orthophoto2012], note: bi('The basilica keeps the c. 1346 model’s fit to the surviving south arcade. The ranges follow the 2010 survey outlines of the monastery. The bell tower stands at the round cap that the 2012 national orthophoto shows on the later church’s north flank, as in c. 1729: Levi dates its shaft to the fifteenth century, so it is the tower of 1600.',
        'La basilica mantiene la collocazione del modello del 1346 circa sull’arcata meridionale superstite. Le ali seguono le sagome del rilievo del 2010 del monastero. Il campanile sta presso la cuspide rotonda che l’ortofoto nazionale del 2012 mostra sul fianco nord della chiesa posteriore, come nel 1729 circa: Levi data la sua canna al Quattrocento, perciò è il campanile del 1600.') },
      footprint: { grade: 'C', sourceIds: [survey, history, monastery], note: bi('The basilica’s plan is the excavated and surveyed one of the c. 1346 model. The east, south and west ranges are the survey outlines round the cloister, carried back to c. 1600 because Bernardello and Merlo date the cloister to 1530, and the east range starts 7.2 m from the basilica’s axis, clear of its south aisle, as the 1500 block does. The north range is held, and the tower’s 6.2 m square is the c. 1729 model’s.',
        'La pianta della basilica è quella scavata e rilevata del modello del 1346 circa. Le ali est, sud e ovest sono le sagome del rilievo attorno al chiostro, riportate al 1600 circa perché Bernardello e Merlo datano il chiostro al 1530, e l’ala est parte a 7,2 m dall’asse della basilica, libera dalla sua navata sud, come il corpo del 1500. L’ala nord è tenuta in sospeso, e il quadrato di 6,2 m del campanile è quello del modello del 1729 circa.') },
      height: { grade: 'C', sourceIds: [survey, history, levi, 'mase-lidar-2008'], note: bi('The basilica rises to the 2025 study’s beam seats, about 6.77 m and 9 m, with an 11 m ridge. The ranges take the 2008 LiDAR eaves of the monastery’s outline, 12.12 m, as the dormitory had been raised under the contract of 1584; that its raising reached today’s eaves is inferred. The tower’s shaft rises to the 28 m belfry of the c. 1729 model, the part Levi dates to the fifteenth century; the belfry and top of 1600 are not recorded, so a plain cap stands for them.',
        'La basilica sale agli appoggi delle travi dello studio del 2025, circa 6,77 m e 9 m, con colmo a 11 m. Le ali prendono la gronda LiDAR del 2008 della sagoma del monastero, 12,12 m, poiché il dormitorio era stato sopraelevato secondo il contratto del 1584; che il sopralzo giungesse alla gronda odierna è dedotto. La canna del campanile sale fino alla cella di 28 m del modello del 1729 circa, la parte che Levi data al Quattrocento; la cella e la sommità del 1600 non sono documentate, perciò le sostituisce una copertura semplice.') },
      roof: { grade: 'C', sourceIds: [survey, '1500'], note: bi(`${roofType.en} The tower’s low pyramid cap stands for a top that no source of 1600 records.`,
        `${roofType.it} La bassa copertura a piramide del campanile sostituisce una sommità che nessuna fonte del 1600 documenta.`) },
      appearance: { grade: 'C', sourceIds: [survey, levi], note: bi('The survey identifies reused Roman brick above the surviving arcade; the ranges’ brick and plaster and their window rows are inferred by type, and the tower is plain brick.',
        'Il rilievo identifica laterizi romani di reimpiego sopra l’arcata superstite; laterizio e intonaco delle ali e le loro file di finestre sono dedotti dal tipo, e il campanile è in semplice laterizio.') },
      date: { grade: 'C', sourceIds: [history, levi], note: bi('Bernardello and Merlo date the cloister to 1530, the dormitory’s raising to 1584, the north range’s present form to about 1620 and the new church to 1627–1628, and read Gallo’s drawing of 1559 as showing the medieval church with its bell tower beside it. Levi dates the tower’s shaft to the fifteenth century and its belfry to the seventeenth. These are secondary summaries.',
        'Bernardello e Merlo datano il chiostro al 1530, il sopralzo del dormitorio al 1584, la forma attuale dell’ala nord a verso il 1620 e la nuova chiesa al 1627–1628, e leggono nel disegno di Gallo del 1559 la chiesa medievale con accanto il campanile. Levi data la canna del campanile al Quattrocento e la cella al Seicento. Sono sintesi secondarie.') },
    },
  },
  'lido-san-nicolo': {
    editions: ['c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today'],
    label: bi('San Nicolò al Lido · church of 1627–1628, bell tower and monastery', 'San Nicolò al Lido · chiesa del 1627–1628, campanile e monastero'),
    sourceIds: [history, levi, church, monastery, ...today],
    note: bi('The church rebuilt in 1626–1628 (Levi; the San Nicolò studies) stands west of the Romanesque basilica, whose south arcade survives in the monastery’s north wing. Round the cloister of 1530 stand the four ranges, with the west range raised as the dormitory in 1584. The bell tower, about 38 m high, has a fifteenth-century shaft and a seventeenth-century belfry (Levi, 1890); the bell tower is shown in 1559 and Denaix labels it in 1809–1811. The form is the same in every edition from c. 1729: the fort’s barracks, the Council of Ten’s house and the walls are held.',
      'La chiesa rifatta nel 1626–1628 (Levi; gli studi su San Nicolò) sta a ovest della basilica romanica, la cui arcata meridionale sopravvive nell’ala nord del monastero. Attorno al chiostro del 1530 stanno le quattro ali, con l’ala ovest sopraelevata come dormitorio nel 1584. Il campanile, alto circa 38 m, ha la canna del Quattrocento e la cella del Seicento (Levi, 1890); il campanile è mostrato nel 1559 e Denaix lo indica nel 1809–1811. La forma è la stessa in ogni edizione dal 1729 circa: la caserma del forte, la casa del Consiglio dei dieci e le mura sono sospese.'),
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


/** San Nicolò's evidence record in an edition that draws the form, as the island landmarks' are. @param {string} eraId @param {string} id */
export function lidoEvidence(eraId, id) {
  const record = Object.hasOwn(records, id) ? records[/** @type {keyof typeof records} */ (id)] : undefined
  if (!record || !record.editions.includes(eraId)) return undefined
  const { label, note, attributes } = record
  const sourceIds = [...new Set(Object.values(attributes).flatMap(attribute => attribute.sourceIds))]
  return { id, area: 'lido', state: 'present', form: label, note, attributes, sourceIds, events: [] }
}

/** The modelled landmarks drawn in an edition. @param {string} eraId */
export const lidoFeatureIds = (/** @type {string} */ eraId) =>
  Object.entries(records).filter(([, { editions }]) => editions.includes(eraId)).map(([id]) => id)
