// The minor islands' modelled landmarks. San Lazzaro degli Armeni is the area's detailed site
// (docs/islands-3d-plan.md#detailed-sites), after the register's Mekhitarist phases
// (research/notes/registers/islands-minor.md): Mekhitar's bell tower stands from 1846, and the church, whose outline
// includes the apse extended in 1899, joins it in 1913 and stands to Today. Before 1846 the register holds every
// footprint. The bell tower of San Vitale on Poveglia, which the register admits from c. 1729, is modelled too, because
// the stock's storey rule would draw it as a 6 m block. Dated photographs of 2013–2024 give the visible forms and
// materials. Measurements: research/notes/city/minor-islands-build.md.
import { addReference, bilingual as bi } from './evidence-sources.js'

export const sanLazzaroTowerId = 'san-lazzaro-campanile'
export const sanLazzaroChurchId = 'san-lazzaro-church'
export const sanLazzaroCloisterId = 'san-lazzaro-cloister'
/** The centre of the tower's OpenStreetMap outline (way 141987051 v3). @type {[number, number]} */
export const sanLazzaroAnchor = [12.3618467, 45.4125323]
// The outline's long sides run 8.1° north of east.
export const sanLazzaroBearing = -8.1
/** Each edition's state, as `landmarks['san-lazzaro-degli-armeni']` in research/data/islands/minor-islands.json. */
export const sanLazzaroStates = {
  '1500': 'held', c1600: 'held', c1729: 'held',
  '1846': 'bell-tower-and-cloister', c1863: 'bell-tower-and-cloister', c1886: 'bell-tower-and-cloister',
  '1913': 'bell-tower-church-and-cloister', '1997': 'bell-tower-and-church', today: 'bell-tower-and-church',
}
/** The editions that draw each part. In 1997 and Today the surveyed stock includes the cloister. */
const editionsWith = part => Object.keys(sanLazzaroStates).filter(era => sanLazzaroStates[era].includes(part))
export const sanLazzaroTowerEditions = editionsWith('bell-tower')
export const sanLazzaroChurchEditions = editionsWith('church')
export const sanLazzaroCloisterEditions = editionsWith('cloister')

// The 2 m surface model of February 2008 over the tower and the church: the tower's highest return, the island
// stock's eaves proxy over the nave and the highest return over the church.
export const towerTop = 34.2
export const churchEaves = 9.3
export const churchRidge = 11.8

export const povegliaTowerId = 'poveglia-campanile'
/** The centre of the tower's OpenStreetMap outline (way 146037529 v1). @type {[number, number]} */
export const povegliaAnchor = [12.3317981, 45.3810993]
// The outline's sides run 37° west of north and 53° east of north.
export const povegliaBearing = -37
/** The editions that draw it: the register holds Poveglia's buildings in 1500 and admits the tower from c. 1729. c. 1600
 * holds it too: its first view is Visentini's of 1735–1738 (research/data/period-city/c1600-build.json). */
export const povegliaTowerEditions = ['c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']
// The tower's highest return in the same survey.
export const povegliaTop = 35.5

const publicDomain = bi('Public domain', 'Pubblico dominio')
const account = addReference('san-lazzaro-1847', 'Venezia e le sue lagune (1847) · vol. II, part II, p. 497', 'Internet Archive',
  'https://archive.org/details/veneziaelesuelag22corr/page/497/mode/1up', {
    record: '1847 · p. 497', publication: bi('1847', '1847'), acquisition: 'inspected', rights: publicDomain,
    limits: bi('Mekhitar rebuilt church and convent and built the bell tower from scratch, “nella cui cima è un indizio del gusto orientale”. The text gives no dimensions.',
      'Mechitar rifece chiesa e convento ed eresse di pianta il campanile, “nella cui cima è un indizio del gusto orientale”. Il testo non dà misure.'),
  })
const plate = addReference('san-lazzaro-visentini', 'Antonio Visentini · Isola di San Lazzaro, Isolario Veneto, plate XI', 'ETH Library',
  'https://doi.org/10.16903/ethz-grs-2014.0373.15', {
    record: '2014.373.15', depiction: bi('1735–1738', '1735–1738'), acquisition: 'inspected', rights: bi('Public Domain Mark 1.0', 'Public Domain Mark 1.0'),
    limits: bi('A view from the water: a small church with a bell gable and long ranges behind a wall, and no tall tower yet. It gives no footprint.',
      'Una veduta dall’acqua: una piccola chiesa con campanile a vela e lunghi corpi dietro un muro, ancora senza torre alta. Non dà impronte.'),
  })
const phases = addReference('san-lazzaro-harutyunyan-2022', 'Harutyunyan and Samuelyan · the Mekhitarist monastery on San Lazzaro (2022)',
  'Athena Publishing', 'https://www.athena-publishing.com/series/atssh/ahti-22/articles/166/view', {
    record: 'AHTI 2022', publication: bi('2022', '2022'), acquisition: 'inspected', rights: bi('CC BY-NC 4.0', 'CC BY-NC 4.0'),
    limits: bi('Dates the monastery’s completion to 1740, the island’s fills and the church apse extended in 1899. Its plans and photographs belong to the Mekhitarist archive and are not reused.',
      'Data il completamento del monastero al 1740, le colmate dell’isola e l’abside della chiesa prolungata nel 1899. Piante e fotografie appartengono all’archivio mechitarista e non sono riutilizzate.'),
  })
const towerOutline = addReference('san-lazzaro-osm-tower', 'OpenStreetMap · Campanile di San Lazzaro (way 141987051)', 'OpenStreetMap',
  'https://www.openstreetmap.org/way/141987051', {
    record: '141987051 v3', rights: bi('ODbL 1.0', 'ODbL 1.0'),
    limits: bi('Maps the standing tower at 6.5 × 5.0 m. The regional survey’s footprint of the same tower is smaller, 18 m².',
      'Cartografa il campanile attuale a 6,5 × 5,0 m. L’impronta dello stesso campanile nel rilievo regionale è minore, 18 m².'),
  })
const churchOutline = addReference('san-lazzaro-osm-church', 'OpenStreetMap · San Lazzaro, church (way 326955044)', 'OpenStreetMap',
  'https://www.openstreetmap.org/way/326955044', {
    record: '326955044 v5', rights: bi('ODbL 1.0', 'ODbL 1.0'),
    limits: bi('Maps the standing church with the apse extended in 1899.', 'Cartografa la chiesa attuale con l’abside prolungata nel 1899.'),
  })
const lidar = 'mase-lidar-2008'
const commons = (id, title, url, date, author, licence, limits) => addReference(id, title, 'Wikimedia Commons', url, {
  record: title, depiction: bi(date, date), acquisition: 'inspected', rights: bi(`${licence}, ${author}`, `${licence}, ${author}`), limits })
const towerPhotos = [
  commons('san-lazzaro-tower-photo-2013', 'San lazzaro armeni.JPG', 'https://commons.wikimedia.org/wiki/File:San_lazzaro_armeni.JPG',
    '15 August 2013', 'Abxbay', 'CC BY-SA 3.0',
    bi('The tower from the lagoon to the north-west: the brick shaft, the belfry with three openings a face, the attic and the onion cap with its cross.',
      'Il campanile dalla laguna a nord-ovest: il fusto in mattoni, la cella con tre aperture per lato, l’attico e la cupola a cipolla con la croce.')),
  commons('san-lazzaro-tower-photo-2019', 'Venedig San Lazzaro-4868.jpg', 'https://commons.wikimedia.org/wiki/File:Venedig_San_Lazzaro-4868.jpg',
    '14 November 2019', 'GodeNehler', 'CC BY-SA 4.0',
    bi('The whole tower above the trees, used for the proportions of the belfry, attic, onion, lantern and cross.',
      'Il campanile intero sopra gli alberi, usato per le proporzioni di cella, attico, cipolla, lanterna e croce.')),
  commons('san-lazzaro-tower-photo-2021', 'San Lazzaro degli Armeni 14.jpg', 'https://commons.wikimedia.org/wiki/File:San_Lazzaro_degli_Armeni_14.jpg',
    '19 July 2021', 'Abxbay', 'CC BY-SA 4.0',
    bi('A close view: a brick shaft with pale stone strips and a clock, a pale stone belfry with three round-headed openings a face between pilasters, a square attic and a fluted grey metal onion with a smaller bulb.',
      'Una veduta ravvicinata: un fusto in mattoni con fasce di pietra chiara e un orologio, una cella in pietra chiara con tre aperture a tutto sesto per lato tra lesene, un attico quadrato e una cipolla scanalata in metallo grigio con un bulbo minore.')),
]
const churchPhoto = commons('san-lazzaro-church-photo-2021', 'Église San Lazzaro du monastère San Lazzaro degli Armeni.jpg',
  'https://commons.wikimedia.org/wiki/File:%C3%89glise_San_Lazzaro_du_monast%C3%A8re_San_Lazzaro_degli_Armeni.jpg', '19 July 2021',
  'Abxbay', 'CC BY-SA 4.0',
  bi('The church’s west front with the tower behind it: rendered walls, a pedimented gable with a relief, round-headed windows and a pitched pantile roof.',
    'La facciata ovest della chiesa con il campanile dietro: muri intonacati, un frontone con rilievo, finestre a tutto sesto e un tetto a falde in coppi.'))
const orthophoto = addReference('san-lazzaro-orthophoto-1994', 'MASE · national orthophoto, layer OI.ORTOIMMAGINI.1994.32', 'MASE',
  'https://wms.pcn.minambiente.it/ogc?map=/ms_ogc/WMS_v1.3/raster/ortofoto_bn_94.map&service=WMS&request=GetCapabilities&version=1.3.0', {
    acquisition: 'inspected',
    limits: bi('Shows the church’s roof among the monastery’s; the layer’s capture date over the island is unconfirmed.',
      'Mostra il tetto della chiesa tra quelli del monastero; la data di ripresa dello strato sull’isola non è confermata.'),
  })
const povegliaPhoto = commons('poveglia-tower-photo-2024', 'Bell tower and ruined hospital of Poveglia seen from the lagoon (2024).jpg',
  'https://commons.wikimedia.org/wiki/File:Bell_tower_and_ruined_hospital_of_Poveglia_seen_from_the_lagoon_(2024).jpg', '22 September 2024',
  'Paul Colin Hennig', 'CC BY-SA 4.0',
  bi('The tower from the lagoon: a brick shaft, a pale belfry with one large round-headed opening a face, a brick ring and a tall octagonal brick spire with a cross.',
    'Il campanile dalla laguna: un fusto in mattoni, una cella chiara con una grande apertura a tutto sesto per lato, un anello in mattoni e un’alta cuspide ottagonale in mattoni con la croce.'))
const ministry = addReference('poveglia-ministry', 'Ministero della Cultura · Isola di Poveglia e Ottagono', 'Ministero della Cultura',
  'https://beniabbandonati.cultura.gov.it/beni/isola-di-poveglia-e-ottagono/', {
    acquisition: 'inspected',
    limits: bi('Of the old pieve of San Vitale only the bell tower remains, spared because it served as a lighthouse, with a clock of 1745. It gives no dimensions.',
      'Dell’antica pieve di San Vitale resta solo il campanile, risparmiato perché adibito a faro, con un orologio del 1745. Non dà misure.'),
  })
const povegliaPlate = addReference('poveglia-visentini', 'Antonio Visentini · Isola di Poveglia, Isolario Veneto, plate XVI', 'ETH Library',
  'https://doi.org/10.16903/ethz-grs-2014.0373.20', {
    record: '2014.373.20', depiction: bi('1735–1738', '1735–1738'), acquisition: 'inspected', rights: bi('Public Domain Mark 1.0', 'Public Domain Mark 1.0'),
    limits: bi('A view from the water: San Vitale’s church with a pyramid-roofed bell tower, a three-storey house and a walled quay. It gives no footprint and, as a photographed copper plate, is mirrored.',
      'Una veduta dall’acqua: la chiesa di San Vitale con il campanile a cuspide piramidale, una casa di tre piani e una riva murata. Non dà impronte e, come lastra di rame fotografata, è speculare.'),
  })
const povegliaOutline = addReference('poveglia-osm-tower', 'OpenStreetMap · Poveglia, bell tower (way 146037529)', 'OpenStreetMap',
  'https://www.openstreetmap.org/way/146037529', {
    record: '146037529 v1', rights: bi('ODbL 1.0', 'ODbL 1.0'),
    limits: bi('Maps the standing tower at 6.1 × 5.7 m. The regional survey’s footprint of it is 29 m².',
      'Cartografa il campanile attuale a 6,1 × 5,7 m. La sua impronta nel rilievo regionale è di 29 m².'),
  })

const convent = addReference('san-lazzaro-convent', 'Convento dei Padri Mechitaristi di San Lazzaro', 'Regione del Veneto',
  'https://beniculturali.regione.veneto.it/xway-front/application/crv/engine/crv.jsp?query=%28%5Bser_gen%5D%3D%22CRV-A_0001379%22%29&verbo=queryplain&view=%40completa', {
    record: 'CRV-A_0001379', acquisition: 'inspected',
    limits: bi('Describes the cloister, levels and hipped pantile roofs. It gives no measured nineteenth-century plan.',
      'Descrive il chiostro, i piani e le coperture a padiglione in coppi. Non dà una pianta quotata ottocentesca.'),
  })

const cloisterEvidence = {
  label: bi('San Lazzaro degli Armeni · monastery cloister', 'San Lazzaro degli Armeni · chiostro del monastero'),
  note: bi('The model follows the surviving court to suggest the monastery completed in 1740. Later wings and the library rotunda are omitted. The historical dimensions are inferred.',
    'Il modello segue il cortile superstite per suggerire il monastero ultimato nel 1740. Omette le ali successive e la rotonda della biblioteca. Le misure storiche sono dedotte.'),
  attributes: {
    position: { grade: 'C', sourceIds: ['veneto-edifici-2010', convent, account],
      note: bi('The square cloister in the catalogue identifies the large court in the regional survey. Its centre and orientation are assumed to persist from the convent described in 1847.',
        'Il chiostro quadrato del catalogo identifica il grande cortile nel rilievo regionale. Si ipotizza che centro e orientamento risalgano al convento descritto nel 1847.') },
    footprint: { grade: 'C', sourceIds: ['veneto-edifici-2010', convent],
      note: bi('The surveyed opening of about 28 × 24.5 m and the north and south wall lines suggest four wings about 8.75 m deep. The model squares the corners and omits projections.',
        'Il vano rilevato di circa 28 × 24,5 m e i muri a nord e a sud suggeriscono quattro ali profonde circa 8,75 m. Il modello regolarizza gli angoli e omette le sporgenze.') },
    height: { grade: 'C', sourceIds: [lidar, convent],
      note: bi('The two main levels take the monastery’s 2008 eaves estimate of 7.83 m from 567 paired cells. The third level at the south corner has no secure date and is omitted.',
        'I due piani principali riprendono la quota di gronda del monastero stimata nel 2008 in 7,83 m da 567 celle appaiate. Il terzo piano all’angolo sud non ha data certa ed è omesso.') },
    roof: { grade: 'C', sourceIds: [convent, lidar],
      note: bi('The hipped roofs follow the catalogue. Their pitch is inferred from the rise over the adjacent church nave in the 2008 survey.',
        'Le coperture a padiglione seguono il catalogo. La pendenza è dedotta dal dislivello sul tetto della vicina navata nel rilievo del 2008.') },
    appearance: { grade: 'C', sourceIds: [convent, plate],
      note: bi('Visentini shows long ranges and the catalogue records pantiles. Only the silhouette is shown in neutral tones because the finishes and openings are undated.',
        'Visentini mostra corpi allungati e il catalogo segnala i coppi. Si mostra solo il profilo in tinte neutre perché finiture e aperture non sono datate.') },
    date: { grade: 'C', sourceIds: [phases, account],
      note: bi('Work after the grant of 1717 ended in 1740. The account of 1847 describes the rebuilt convent. Its court is assumed to survive later additions.',
        'I lavori successivi alla concessione del 1717 terminarono nel 1740. Il resoconto del 1847 descrive il convento ricostruito. Si presume che il cortile sia sopravvissuto agli ampliamenti.') },
  },
}

const towerLabel = bi('San Lazzaro degli Armeni · bell tower', 'San Lazzaro degli Armeni · campanile')
const churchLabel = bi('San Lazzaro degli Armeni · church', 'San Lazzaro degli Armeni · chiesa')
/** How a present-day observation reaches an edition: at Today it is carried a few years forward, earlier it is carried back.
 * Italian writes an approximate edition as “1729 circa”. */
const carried = (/** @type {string} */ eraId) => eraId === 'today'
  ? bi('carried forward to Today', 'riportato a oggi')
  : bi(`carried back to ${eraId.replace(/^c/, 'c. ')}`, `riportato al ${eraId.startsWith('c') ? `${eraId.slice(1)} circa` : eraId}`)

/** The tower's evidence in an edition that draws it. @param {string} eraId */
function towerEvidence(eraId) {
  const { en, it } = carried(eraId)
  const today = eraId === 'today'
  return {
    label: towerLabel,
    note: bi('Mekhitar built the bell tower from scratch after he received the island in 1717; Visentini’s plate of 1735–1738 does not yet show it, and the 1847 description does, with its “hint of oriental taste” at the top. The model follows the tower that photographs of 2013–2021 show, on today’s mapped outline and to the top the 2008 surface model measures.',
      'Mechitar eresse di pianta il campanile dopo aver ricevuto l’isola nel 1717; la tavola di Visentini del 1735–1738 non lo mostra ancora, la descrizione del 1847 sì, con l’“indizio del gusto orientale” in cima. Il modello segue il campanile mostrato dalle fotografie del 2013–2021, sulla sagoma cartografata attuale e fino alla sommità misurata dal modello di superficie del 2008.'),
    attributes: {
      position: { grade: 'C', sourceIds: [towerOutline, account],
        note: bi('The mapped outline of the standing tower places it beside the church’s north side; the 1847 account confirms the tower stood then.',
          'La sagoma cartografata del campanile attuale lo colloca accanto al lato nord della chiesa; il testo del 1847 conferma che il campanile esisteva.') },
      footprint: { grade: 'C', sourceIds: [towerOutline, ...towerPhotos],
        note: bi('The photographs show a square shaft, so the model takes the mapped outline’s 5.0 m side for every face, centred on the 6.5 × 5.0 m outline. The regional survey draws the tower at 18 m², so the true plan is unresolved.',
          'Le fotografie mostrano un fusto quadrato, perciò il modello assume per ogni lato i 5,0 m della sagoma cartografata, centrato sulla sagoma di 6,5 × 5,0 m. Il rilievo regionale disegna il campanile a 18 m², perciò la pianta reale resta da accertare.') },
      height: { grade: 'C', sourceIds: [lidar, ...towerPhotos, account],
        note: bi(`The top, ${towerTop.toFixed(1)} m above the ground, is the highest return of the February 2008 surface model over the outline, less the terrain model, ${en}; 2 m cells can miss the cross. Returns of 18–23 m over the belfry agree with the levels, which are proportioned from the photographs to that top and are not measured.`,
          `La sommità, a ${towerTop.toFixed(1).replace('.', ',')} m dal suolo, è il ritorno più alto del modello di superficie del febbraio 2008 sulla sagoma, meno il modello del terreno, ${it}; le celle di 2 m possono mancare la croce. I ritorni di 18–23 m sulla cella concordano con le quote, proporzionate dalle fotografie a quella sommità e non misurate.`) },
      roof: today
        ? { grade: 'C', sourceIds: [...towerPhotos, account],
          note: bi('The photographs of 2013–2021 show a fluted onion with a lantern, a smaller bulb and a cross, the “hint of oriental taste” of the 1847 account, carried forward to Today. The profile is proportioned from the photographs; its flutes are not modelled.',
            'Le fotografie del 2013–2021 mostrano una cipolla scanalata con lanterna, un bulbo minore e la croce, l’“indizio del gusto orientale” del testo del 1847, riportate a oggi. Il profilo è proporzionato dalle fotografie; le scanalature non sono modellate.') }
        : { grade: 'C', sourceIds: [account, ...towerPhotos],
          note: bi(`The 1847 account gives the top a “hint of oriental taste”, which the onion cap of today’s photographs matches, so the model draws an onion cap and a lantern as the tower’s silhouette, ${en}. Its covering, flutes and cross in this edition are unresolved.`,
            `Il testo del 1847 attribuisce alla cima un “indizio del gusto orientale”, cui corrisponde la cupola a cipolla delle fotografie attuali, perciò il modello disegna cupola e lanterna come profilo del campanile, ${it}. Manto, scanalature e croce in questa edizione restano da accertare.`) },
      appearance: today
        ? { grade: 'C', sourceIds: towerPhotos,
          note: bi('The photographs show a brick shaft with pale stone strips, a pale stone belfry with three round-headed openings a face, a brick attic and a grey metal onion; the model keeps those materials and openings, carried forward to Today, and leaves out the clock, the pilasters and the attic panels.',
            'Le fotografie mostrano un fusto in mattoni con fasce di pietra chiara, una cella in pietra chiara con tre aperture a tutto sesto per lato, un attico in mattoni e una cipolla in metallo grigio; il modello mantiene questi materiali e aperture, riportati a oggi, e tralascia l’orologio, le lesene e le specchiature dell’attico.') }
        : { grade: 'C', sourceIds: [account, ...towerPhotos],
          note: bi(`The model shows only the silhouette the 1847 account supports, a square shaft, an attic and an onion cap, in neutral tones. No dated source shows the tower’s materials, belfry openings or finishes ${en.replace('carried back to', 'in')}: the photographs show today’s, and they are not carried back.`,
            `Il modello mostra solo il profilo sostenuto dal testo del 1847, un fusto quadrato, un attico e una cupola a cipolla, in tinte neutre. Nessuna fonte datata mostra materiali, aperture della cella o finiture del campanile ${it.replace('riportato al', 'nel')}: le fotografie mostrano quelli attuali e non sono riportate indietro.`) },
      date: { grade: 'C', sourceIds: [account, plate, phases],
        note: bi('Absent from Visentini’s plate of 1735–1738 and present in the 1847 account; Mekhitar died in 1749 and the monastery was finished in 1740.',
          'Assente nella tavola di Visentini del 1735–1738 e presente nel testo del 1847; Mechitar morì nel 1749 e il monastero fu terminato nel 1740.') },
    },
  }
}

/** The church's evidence in an edition that draws it, 1913, 1997 or Today. @param {string} eraId */
function churchEvidence(eraId) {
  const { en, it } = carried(eraId)
  const later = eraId !== '1913'
  const today = eraId === 'today'
  return {
    label: churchLabel,
    note: later
      ? bi('The church stands on today’s mapped outline, with the apse extended in 1899, as in 1913. The national orthophotos of the layers labelled 1994 and 2000 show its roof; the rest of the monastery is the island stock.',
        'La chiesa poggia sulla sagoma cartografata attuale, con l’abside prolungata nel 1899, come nel 1913. Le ortofoto nazionali degli strati intitolati 1994 e 2000 ne mostrano il tetto; il resto del monastero è lo stock insulare.')
      : bi('Today’s church outline includes the apse extended in 1899, so the register admits it from 1913. The walls rise to the eaves the 2008 surface model measures over the nave and carry a pitched roof; the adjoining cloister has its own record.',
        'La sagoma attuale della chiesa comprende l’abside prolungata nel 1899, perciò il registro la ammette dal 1913. I muri salgono alla gronda misurata dal modello di superficie del 2008 sulla navata e portano un tetto a falde; il chiostro adiacente ha una scheda propria.'),
    attributes: {
      position: { grade: 'C', sourceIds: [churchOutline, phases, ...(later ? [orthophoto] : [])],
        note: bi(`The mapped outline of the standing church, ${en}.`, `La sagoma cartografata della chiesa attuale, ${it}.`) },
      footprint: { grade: 'C', sourceIds: [churchOutline, phases],
        note: bi('Today’s outline, with the apse extended in 1899. Changes after 1913 are unrecorded.',
          'La sagoma attuale, con l’abside prolungata nel 1899. Le modifiche successive al 1913 non sono registrate.') },
      height: { grade: 'C', sourceIds: [lidar],
        note: bi(`The eaves, ${churchEaves.toFixed(1)} m, are the 2008 surface model’s proxy over the nave, and the ridge, ${churchRidge.toFixed(1)} m, its highest return there, ${en}.`,
          `La gronda, ${churchEaves.toFixed(1).replace('.', ',')} m, è l’indicatore del modello di superficie del 2008 sulla navata, e il colmo, ${churchRidge.toFixed(1).replace('.', ',')} m, il suo ritorno più alto, ${it}.`) },
      roof: today
        ? { grade: 'C', sourceIds: [churchPhoto, lidar],
          note: bi('The 2021 photograph shows a pitched pantile roof behind the pedimented front, carried forward to Today; the low caps over the apse and the north range are schematic.',
            'La fotografia del 2021 mostra un tetto a falde in coppi dietro la facciata a frontone, riportata a oggi; le coperture basse sull’abside e sul corpo nord sono schematiche.') }
        : { grade: 'C', sourceIds: [lidar],
          note: bi(`A pitched roof along the nave, to the ridge the 2008 surface model measures, ${en}; the low caps over the apse and the north range are schematic. Its covering in this edition is unresolved.`,
            `Un tetto a falde lungo la navata, fino al colmo misurato dal modello di superficie del 2008, ${it}; le coperture basse sull’abside e sul corpo nord sono schematiche. Il manto in questa edizione resta da accertare.`) },
      appearance: today
        ? { grade: 'C', sourceIds: [churchPhoto],
          note: bi('The 2021 photograph shows rendered walls and a pedimented west front, carried forward to Today; the model keeps the render and the gable and leaves out the relief and the windows.',
            'La fotografia del 2021 mostra muri intonacati e una facciata ovest a frontone, riportata a oggi; il modello mantiene l’intonaco e il frontone e tralascia il rilievo e le finestre.') }
        : { grade: 'C', sourceIds: [churchOutline, lidar],
          note: bi(`The model shows only the walls and pitched roof that the outline and the 2008 surface model give, in neutral tones. No dated source shows the church’s front, render or covering ${en.replace('carried back to', 'in')}: the 2021 photograph shows today’s, and it is not carried back.`,
            `Il modello mostra solo i muri e il tetto a falde dati dalla sagoma e dal modello di superficie del 2008, in tinte neutre. Nessuna fonte datata mostra facciata, intonaco o manto della chiesa ${it.replace('riportato al', 'nel')}: la fotografia del 2021 mostra quelli attuali e non è riportata indietro.`) },
      date: { grade: 'C', sourceIds: [phases],
        note: bi('The apse was extended in 1899 (Harutyunyan and Samuelyan); the rest of the church is Mekhitar’s, finished by 1740.',
          'L’abside fu prolungata nel 1899 (Harutyunyan e Samuelyan); il resto della chiesa è di Mechitar, terminato entro il 1740.') },
    },
  }
}

/** Poveglia's bell tower in an edition that draws it. @param {string} eraId */
function povegliaEvidence(eraId) {
  const { en, it } = carried(eraId)
  const today = eraId === 'today'
  const plateGrade = eraId === 'c1729' ? 'persists to c. 1729 from the plate of 1735–1738' : 'is carried forward from the plate of 1735–1738'
  const plateGradeIt = eraId === 'c1729' ? 'è riportata al 1729 circa dalla tavola del 1735–1738' : 'è riportata in avanti dalla tavola del 1735–1738'
  return {
    label: bi('Poveglia · bell tower of San Vitale', 'Poveglia · campanile di San Vitale'),
    note: bi('Of the old pieve of San Vitale only the bell tower survives, kept as a lighthouse. Visentini’s plate of 1735–1738 shows it with a pyramid roof, and a photograph of 2024 a tall octagonal brick spire. The model stands on today’s mapped outline and rises to the top the 2008 surface model measures.',
      'Dell’antica pieve di San Vitale sopravvive solo il campanile, conservato come faro. La tavola di Visentini del 1735–1738 lo mostra con cuspide piramidale, e una fotografia del 2024 con un’alta cuspide ottagonale in mattoni. Il modello poggia sulla sagoma cartografata attuale e sale alla sommità misurata dal modello di superficie del 2008.'),
    attributes: {
      position: { grade: 'C', sourceIds: [povegliaOutline, ministry],
        note: bi('The mapped outline of the standing tower, which the Ministry’s record names as the old pieve’s.', 'La sagoma cartografata del campanile attuale, che la scheda del Ministero indica come quello dell’antica pieve.') },
      footprint: { grade: 'C', sourceIds: [povegliaOutline, povegliaPhoto],
        note: bi('The photograph shows a square shaft, so the model takes the 6.1 × 5.7 m outline’s mean side, 5.9 m; the regional survey draws 29 m². The true plan is unresolved.',
          'La fotografia mostra un fusto quadrato, perciò il modello assume il lato medio della sagoma di 6,1 × 5,7 m, 5,9 m; il rilievo regionale disegna 29 m². La pianta reale resta da accertare.') },
      height: { grade: 'C', sourceIds: [lidar, ministry, povegliaPhoto],
        note: bi(`The top, ${povegliaTop.toFixed(1)} m above the ground, is the highest return of the February 2008 surface model over the outline, less the terrain model, ${en} because the tower survived the church. Returns of 26–32 m over the spire agree with the levels, which are proportioned from the 2024 photograph and are not measured.`,
          `La sommità, a ${povegliaTop.toFixed(1).replace('.', ',')} m dal suolo, è il ritorno più alto del modello di superficie del febbraio 2008 sulla sagoma, meno il modello del terreno, ${it} perché il campanile sopravvisse alla chiesa. I ritorni di 26–32 m sulla cuspide concordano con le quote, proporzionate dalla fotografia del 2024 e non misurate.`) },
      roof: today
        ? { grade: 'C', sourceIds: [povegliaPhoto, povegliaPlate],
          note: bi('The 2024 photograph shows a tall octagonal brick spire with a cross, which the model follows: the pyramid roof of Visentini’s plate. Its pitch is proportioned, not measured.',
            'La fotografia del 2024 mostra un’alta cuspide ottagonale in mattoni con la croce, che il modello segue: la cuspide piramidale della tavola di Visentini. La pendenza è proporzionata, non misurata.') }
        : { grade: 'C', sourceIds: [povegliaPlate],
          note: bi(`The pyramid roof of the plate ${plateGrade}, drawn as a pyramid spire on a short ring to the measured top. Its pitch and covering are unresolved.`,
            `La cuspide piramidale della tavola ${plateGradeIt}, disegnata come guglia piramidale su un breve anello fino alla sommità misurata. Pendenza e manto restano da accertare.`) },
      appearance: today
        ? { grade: 'C', sourceIds: [povegliaPhoto],
          note: bi('The 2024 photograph shows a brick shaft, a pale belfry with one large round-headed opening a face and a brick spire; the model keeps those materials and openings, carried forward to Today.',
            'La fotografia del 2024 mostra un fusto in mattoni, una cella chiara con una grande apertura a tutto sesto per lato e una cuspide in mattoni; il modello mantiene questi materiali e aperture, riportati a oggi.') }
        : { grade: 'C', sourceIds: [povegliaPlate],
          note: bi(`The model shows only the silhouette of Visentini’s plate, a square shaft under a pyramid spire, in neutral tones. The plate gives form, not colour, and no dated source shows the tower’s materials or belfry openings ${en.replace('carried back to', 'in')}: the 2024 photograph shows today’s, and it is not carried back.`,
            `Il modello mostra solo il profilo della tavola di Visentini, un fusto quadrato sotto una guglia piramidale, in tinte neutre. La tavola dà la forma, non il colore, e nessuna fonte datata mostra materiali o aperture della cella del campanile ${it.replace('riportato al', 'nel')}: la fotografia del 2024 mostra quelli attuali e non è riportata indietro.`) },
      date: { grade: 'C', sourceIds: [ministry, povegliaPlate],
        note: bi('Standing in Visentini’s plate of 1735–1738, with a clock of 1745 in the Ministry’s record; its building date is not given.',
          'Presente nella tavola di Visentini del 1735–1738, con un orologio del 1745 secondo la scheda del Ministero; la data di costruzione non è indicata.') },
    },
  }
}

/** A landmark record of the minor islands, or undefined where the edition does not draw that part. */
export function minorIslandsEvidence(eraId, id) {
  const evidence = id === sanLazzaroTowerId && sanLazzaroTowerEditions.includes(eraId) ? towerEvidence(eraId)
    : id === sanLazzaroChurchId && sanLazzaroChurchEditions.includes(eraId) ? churchEvidence(eraId)
      : id === sanLazzaroCloisterId && sanLazzaroCloisterEditions.includes(eraId) ? cloisterEvidence
        : id === povegliaTowerId && povegliaTowerEditions.includes(eraId) ? povegliaEvidence(eraId) : undefined
  if (!evidence) return undefined
  const { label, note, attributes } = evidence
  const sourceIds = [...new Set(Object.values(attributes).flatMap(attribute => attribute.sourceIds))]
  return { id, area: 'minor-islands', state: 'present', form: label, note, attributes, sourceIds, events: [] }
}

/** The modelled landmarks drawn in an edition. @param {string} eraId */
export const minorIslandsFeatureIds = eraId => [
  ...(sanLazzaroTowerEditions.includes(eraId) ? [sanLazzaroTowerId] : []),
  ...(sanLazzaroChurchEditions.includes(eraId) ? [sanLazzaroChurchId] : []),
  ...(sanLazzaroCloisterEditions.includes(eraId) ? [sanLazzaroCloisterId] : []),
  ...(povegliaTowerEditions.includes(eraId) ? [povegliaTowerId] : []),
]
