// The minor islands' modelled landmarks. San Lazzaro degli Armeni is the area's detailed site
// (docs/islands-3d-plan.md#detailed-sites), after the register's Mekhitarist phases
// (research/notes/registers/islands-minor.md): Mekhitar's bell tower stands from 1846, and the church, whose outline
// includes the apse extended in 1899, joins it in 1913. In 1997 and Today the church is the island stock's survey
// footprint, so only the tower is modelled. Before 1846 the register holds every footprint. The bell tower of San
// Vitale on Poveglia, which the register admits from c. 1729, is modelled too, because the stock's storey rule would
// draw it as a 6 m block. Measurements: research/notes/city/minor-islands-build.md.
import { addReference, bilingual as bi } from './evidence-sources.js'

export const sanLazzaroTowerId = 'san-lazzaro-campanile'
export const sanLazzaroChurchId = 'san-lazzaro-church'
/** The centre of the tower's OpenStreetMap outline (way 141987051 v3). @type {[number, number]} */
export const sanLazzaroAnchor = [12.3618467, 45.4125323]
// The outline's long sides run 8.1° north of east.
export const sanLazzaroBearing = -8.1
/** Each edition's state, as `landmarks['san-lazzaro-degli-armeni']` in research/data/islands/minor-islands.json. */
export const sanLazzaroStates = {
  '1500': 'held', c1729: 'held', '1846': 'bell-tower', c1863: 'bell-tower', c1886: 'bell-tower',
  '1913': 'bell-tower-and-church', '1997': 'bell-tower', today: 'bell-tower',
}
/** The editions that draw each part. */
export const sanLazzaroTowerEditions = Object.keys(sanLazzaroStates).filter(era => sanLazzaroStates[era].startsWith('bell-tower'))
export const sanLazzaroChurchEditions = Object.keys(sanLazzaroStates).filter(era => sanLazzaroStates[era] === 'bell-tower-and-church')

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
/** The editions that draw it: the register holds Poveglia's buildings in 1500 and admits the tower from c. 1729. */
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
const record = addReference('san-lazzaro-crv', 'Regione del Veneto · Convento dei Padri Mechitaristi (CRV-A_0001379)', 'Regione del Veneto',
  'https://beniculturali.regione.veneto.it/xway-front/application/crv/engine/crv.jsp?query=%28%5Bser_gen%5D%3D%22CRV-A_0001379%22%29&verbo=queryplain&view=%40completa', {
    record: 'CRV-A_0001379', acquisition: 'inspected',
    limits: bi('Describes the present convent: a plan around a square cloister, two levels, hipped roofs of clay pantiles. It does not describe the church roof or the tower.',
      'Descrive il convento attuale: pianta attorno a un chiostro quadrato, due livelli, tetti a padiglione in coppi. Non descrive il tetto della chiesa né il campanile.'),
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

const towerLabel = bi('San Lazzaro degli Armeni · bell tower', 'San Lazzaro degli Armeni · campanile')
const churchLabel = bi('San Lazzaro degli Armeni · church', 'San Lazzaro degli Armeni · chiesa')

/** The tower's evidence in an edition that draws it. @param {string} eraId */
function towerEvidence(eraId) {
  const persisted = eraId === 'today' ? '' : ' carried back on the 1847 account that the tower is Mekhitar’s,'
  const persistedIt = eraId === 'today' ? '' : ' riportata indietro sulla base del testo del 1847, che attribuisce il campanile a Mechitar,'
  return {
    label: towerLabel,
    note: bi(`Mekhitar built the bell tower from scratch after he received the island in 1717; Visentini’s plate of 1735–1738 does not yet show it, and the 1847 description does. The model stands on today’s mapped outline, rises to the top that the 2008 surface model measures and ends in a bulbous cap after the description’s “hint of oriental taste”.`,
      `Mechitar eresse di pianta il campanile dopo aver ricevuto l’isola nel 1717; la tavola di Visentini del 1735–1738 non lo mostra ancora, la descrizione del 1847 sì. Il modello poggia sulla sagoma cartografata attuale, sale alla sommità misurata dal modello di superficie del 2008 e termina con una cupola a bulbo secondo l’“indizio del gusto orientale” della descrizione.`),
    attributes: {
      position: { grade: 'C', sourceIds: [towerOutline, account],
        note: bi('The mapped outline of the standing tower places it beside the church’s north side; the 1847 account confirms the tower stood then.',
          'La sagoma cartografata del campanile attuale lo colloca accanto al lato nord della chiesa; il testo del 1847 conferma che il campanile esisteva.') },
      footprint: { grade: 'C', sourceIds: [towerOutline],
        note: bi('The shaft follows OpenStreetMap’s 6.5 × 5.0 m outline. The regional survey draws the same tower at 18 m², so the true plan is unresolved.',
          'Il fusto segue la sagoma OpenStreetMap di 6,5 × 5,0 m. Il rilievo regionale disegna lo stesso campanile a 18 m², perciò la pianta reale resta da accertare.') },
      height: { grade: 'C', sourceIds: [lidar, account],
        note: bi(`The top, ${towerTop.toFixed(1)} m above the ground, is the highest return of the February 2008 surface model over the outline, less the terrain model,${persisted} measured in 2 m cells that can miss a slender finial. The belfry and cap levels are proportioned to it and unmeasured.`,
          `La sommità, a ${towerTop.toFixed(1).replace('.', ',')} m dal suolo, è il ritorno più alto del modello di superficie del febbraio 2008 sulla sagoma, meno il modello del terreno,${persistedIt} misurato in celle di 2 m che possono mancare un pinnacolo sottile. Le quote della cella e della cupola vi sono proporzionate e non misurate.`) },
      roof: { grade: 'C', sourceIds: [account],
        note: bi('The 1847 account gives the top a “hint of oriental taste”; the model reads it as a bulbous cap on an octagonal drum. Its profile and covering are unresolved.',
          'Il testo del 1847 attribuisce alla cima un “indizio del gusto orientale”; il modello lo legge come una cupola a bulbo su un tamburo ottagonale. Profilo e manto restano da accertare.') },
      appearance: { grade: 'C', sourceIds: [account, plate],
        note: bi('Paired round-headed belfry openings and cornices are schematic. The tones are illustrative: no source read here gives the tower’s material or colour.',
          'Le bifore a tutto sesto della cella e le cornici sono schematiche. Le tinte sono indicative: nessuna fonte letta indica materiale o colore del campanile.') },
      date: { grade: 'C', sourceIds: [account, plate, phases],
        note: bi('Absent from Visentini’s plate of 1735–1738 and present in the 1847 account; Mekhitar died in 1749 and the monastery was finished in 1740.',
          'Assente nella tavola di Visentini del 1735–1738 e presente nel testo del 1847; Mechitar morì nel 1749 e il monastero fu terminato nel 1740.') },
    },
  }
}

const churchEvidence = {
  label: churchLabel,
  note: bi('Today’s church outline includes the apse extended in 1899, so the register admits it from 1913. The walls rise to the eaves the 2008 surface model measures over the nave and carry a pitched roof; the rest of the monastery has no dated outline in 1913 and is held.',
    'La sagoma attuale della chiesa comprende l’abside prolungata nel 1899, perciò il registro la ammette dal 1913. I muri salgono alla gronda misurata dal modello di superficie del 2008 sulla navata e portano un tetto a falde; il resto del monastero non ha sagoma datata nel 1913 e resta sospeso.'),
  attributes: {
    position: { grade: 'C', sourceIds: [churchOutline, phases],
      note: bi('The mapped outline of the standing church, carried back to 1913.', 'La sagoma cartografata della chiesa attuale, riportata al 1913.') },
    footprint: { grade: 'C', sourceIds: [churchOutline, phases],
      note: bi('Today’s outline, with the apse extended in 1899. Changes between 1913 and today are unrecorded.',
        'La sagoma attuale, con l’abside prolungata nel 1899. Le modifiche tra il 1913 e oggi non sono registrate.') },
    height: { grade: 'C', sourceIds: [lidar],
      note: bi(`The eaves, ${churchEaves.toFixed(1)} m, are the 2008 surface model’s proxy over the nave, and the ridge, ${churchRidge.toFixed(1)} m, its highest return there, both carried back to 1913.`,
        `La gronda, ${churchEaves.toFixed(1).replace('.', ',')} m, è l’indicatore del modello di superficie del 2008 sulla navata, e il colmo, ${churchRidge.toFixed(1).replace('.', ',')} m, il suo ritorno più alto, entrambi riportati al 1913.`) },
    roof: { grade: 'C', sourceIds: [record, lidar],
      note: bi('A pitched roof along the nave and low caps over the apse and the north range. The regional record gives the convent pitched pantile roofs; the church’s own covering is unresolved.',
        'Un tetto a falde lungo la navata e coperture basse sull’abside e sul corpo nord. La scheda regionale dà al convento tetti a falde in coppi; il manto della chiesa resta da accertare.') },
    appearance: { grade: 'C', sourceIds: [record],
      note: bi('The tones are illustrative; no source read here describes the church’s front or materials in 1913.',
        'Le tinte sono indicative; nessuna fonte letta descrive la facciata o i materiali della chiesa nel 1913.') },
    date: { grade: 'C', sourceIds: [phases],
      note: bi('The apse was extended in 1899 (Harutyunyan and Samuelyan); the rest of the church is Mekhitar’s, finished by 1740.',
        'L’abside fu prolungata nel 1899 (Harutyunyan e Samuelyan); il resto della chiesa è di Mechitar, terminato entro il 1740.') },
  },
}

/** Poveglia's bell tower in an edition that draws it. @param {string} eraId */
function povegliaEvidence(eraId) {
  const plateGrade = eraId === 'c1729' ? 'persists to c. 1729 from the plate of 1735–1738' : 'is carried forward from the plate of 1735–1738'
  const plateGradeIt = eraId === 'c1729' ? 'è riportata al 1729 circa dalla tavola del 1735–1738' : 'è riportata in avanti dalla tavola del 1735–1738'
  return {
    label: bi('Poveglia · bell tower of San Vitale', 'Poveglia · campanile di San Vitale'),
    note: bi('Of the old pieve of San Vitale only the bell tower survives, kept as a lighthouse. Visentini’s plate of 1735–1738 shows it with a pyramid roof. The model stands on today’s mapped outline and rises to the top the 2008 surface model measures.',
      'Dell’antica pieve di San Vitale sopravvive solo il campanile, conservato come faro. La tavola di Visentini del 1735–1738 lo mostra con cuspide piramidale. Il modello poggia sulla sagoma cartografata attuale e sale alla sommità misurata dal modello di superficie del 2008.'),
    attributes: {
      position: { grade: 'C', sourceIds: [povegliaOutline, ministry],
        note: bi('The mapped outline of the standing tower, which the Ministry’s record names as the old pieve’s.', 'La sagoma cartografata del campanile attuale, che la scheda del Ministero indica come quello dell’antica pieve.') },
      footprint: { grade: 'C', sourceIds: [povegliaOutline],
        note: bi('The shaft follows OpenStreetMap’s 6.1 × 5.7 m outline; the regional survey draws 29 m². The true plan is unresolved.',
          'Il fusto segue la sagoma OpenStreetMap di 6,1 × 5,7 m; il rilievo regionale disegna 29 m². La pianta reale resta da accertare.') },
      height: { grade: 'C', sourceIds: [lidar, ministry],
        note: bi(`The top, ${povegliaTop.toFixed(1)} m above the ground, is the highest return of the February 2008 surface model over the outline, less the terrain model, measured in 2 m cells; it is carried back because the tower survived the church. The shaft and belfry levels are proportioned to it and unmeasured.`,
          `La sommità, a ${povegliaTop.toFixed(1).replace('.', ',')} m dal suolo, è il ritorno più alto del modello di superficie del febbraio 2008 sulla sagoma, meno il modello del terreno, misurato in celle di 2 m; è riportata indietro perché il campanile sopravvisse alla chiesa. Le quote del fusto e della cella vi sono proporzionate e non misurate.`) },
      roof: { grade: 'C', sourceIds: [povegliaPlate],
        note: bi(`The pyramid roof ${plateGrade}. Its pitch and covering are unresolved.`, `La cuspide piramidale ${plateGradeIt}. Pendenza e manto restano da accertare.`) },
      appearance: { grade: 'C', sourceIds: [povegliaPlate],
        note: bi('Paired belfry openings and cornices are schematic. The tones are illustrative: the plate gives form, not colour.',
          'Le bifore della cella e le cornici sono schematiche. Le tinte sono indicative: la tavola dà la forma, non il colore.') },
      date: { grade: 'C', sourceIds: [ministry, povegliaPlate],
        note: bi('Standing in Visentini’s plate of 1735–1738, with a clock of 1745 in the Ministry’s record; its building date is not given.',
          'Presente nella tavola di Visentini del 1735–1738, con un orologio del 1745 secondo la scheda del Ministero; la data di costruzione non è indicata.') },
    },
  }
}

/** A landmark record of the minor islands, or undefined where the edition does not draw that part. */
export function minorIslandsEvidence(eraId, id) {
  const evidence = id === sanLazzaroTowerId && sanLazzaroTowerEditions.includes(eraId) ? towerEvidence(eraId)
    : id === sanLazzaroChurchId && sanLazzaroChurchEditions.includes(eraId) ? churchEvidence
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
  ...(povegliaTowerEditions.includes(eraId) ? [povegliaTowerId] : []),
]
