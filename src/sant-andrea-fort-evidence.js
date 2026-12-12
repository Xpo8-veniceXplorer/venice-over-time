// The Sant'Andrea fort, the detailed site of the sant-erasmo island area (docs/islands-3d-plan.md). Its form in each
// edition is the state that research/data/islands/sant-erasmo.json records; Today draws the form as photographed.
// The evidence is research/notes/registers/islands-sant-erasmo.md.
import input from '../research/data/islands/sant-erasmo.json' with { type: 'json' }
import { addReference, bilingual as bi } from './evidence-sources.js'

export const santAndreaFortId = 'forte-sant-andrea'
/** The keep's centre, from its surveyed outline. @type {[number, number]} */
export const santAndreaFortAnchor = [12.381692, 45.434325]

/** The fort's state in an edition: visentini-view, sea-front or photographed, or undefined. 1500 marks the tower with a site locator. @param {string} eraId */
export function santAndreaFortState(eraId) {
  if (eraId === 'today') return 'photographed'
  // c. 1600 is built back from c. 1729: the fort was finished in 1570–71, and the model of Visentini's view does not draw the
  // lunette of 1646–50 (research/data/period-city/c1600-build.json).
  if (eraId === 'c1600') return santAndreaFortState('c1729')
  return /** @type {Record<string, { landmarks?: Record<string, string> }>} */ (input.editions)[eraId]?.landmarks?.[santAndreaFortId]
}

const fortWay = addReference('se-osm-fort', 'OpenStreetMap, Forte di Sant’Andrea, way 1206353099 v2', 'OpenStreetMap',
  'https://www.openstreetmap.org/way/1206353099/history/2', { rights: bi('ODbL 1.0', 'ODbL 1.0') })
const demanio = addReference('se-demanio-2024', 'Agenzia del Demanio, Forte Sant’Andrea (February 2024)', 'Agenzia del Demanio',
  'https://www.agenziademanio.it/export/sites/demanio/download/schedeapprofondimento/SCHEDA-VENEZIA_SANTANDREA_REVD.pdf')
// The sources the area's input cites, registered here under the ids it gives them (research/directory/sources).
/** @param {string} id */
const cited = id => {
  const source = Object.values(/** @type {Record<string, { sources: { id: string, title: string, url: string }[] }>} */ (input.editions))
    .flatMap(({ sources }) => sources).find(source => source.id === id)
  if (!source) throw new Error('The Sant’Erasmo input cites no source ' + id)
  return addReference(id, source.title, '', source.url, { title: bi(source.title, source.title) })
}
const [wiki, visentini, photo, denaix, molmenti] = ['se-wiki-forte', 'se-visentini-andrea', 'se-molmenti-47', 'se-denaix-29',
  'se-molmenti-49'].map(cited)
// The island stock's outline sources (src/evidence-sources.js).
const outlines = ['veneto-edifici-2010', 'osm-islands-2026-12-11']

const located = bi(
  'The fort stands on the islet at the south-east end of the Vignole, where OpenStreetMap maps it (way 1206353099, version 2, only a locator before Today). The keep and the two wings of the sea front follow the outlines of the regional building survey (2010) and OpenStreetMap: the keep is way 140952584, tagged as the gate, and the wings are ways 959080482 and 959080483, tagged as the left and right bastions.',
  'Il forte sorge sull’isolotto all’estremità sud-est delle Vignole, dove lo cartografa OpenStreetMap (elemento 1206353099, versione 2, solo un riferimento prima di Oggi). Il mastio e le due ali del fronte a mare seguono le sagome del rilievo regionale degli edifici (2010) e di OpenStreetMap: il mastio è l’elemento 140952584, segnato come porta, e le ali sono gli elementi 959080482 e 959080483, segnati come bastioni di sinistra e di destra.')
const carried = bi('Today’s outlines are carried back, so position and footprint are C.',
  'Le sagome odierne sono riportate indietro, perciò posizione e pianta sono C.')
const scaled = bi(
  'The photograph published in 1910 shows the curved front with seven gun ports at water level, each about a third of the wall’s height, and the keep rising about 9 m above the rampart, a little over a third of its mapped width of about 25 m. So the front is drawn 4.5 m high and the keep 13 m. They are estimates scaled from an unscaled photograph, C.',
  'La fotografia pubblicata nel 1910 mostra il fronte curvo con sette cannoniere a pelo d’acqua, ciascuna alta circa un terzo del muro, e il mastio che sale circa 9 m sopra il terrapieno, poco più di un terzo della sua larghezza cartografata di circa 25 m. Perciò il fronte è alto 4,5 m e il mastio 13 m. Sono stime ricavate da una fotografia senza scala, C.')
const join = (/** @type {{ en: string, it: string }[]} */ ...notes) =>
  bi(notes.map(({ en }) => en).filter(Boolean).join(' '), notes.map(({ it }) => it).filter(Boolean).join(' '))
/** @param {string} grade @param {string[]} sourceIds @param {{ en: string, it: string }} note */
const row = (grade, sourceIds, note) => ({ grade, sourceIds, note })

const records = {
  'visentini-view': {
    label: bi('Keep, gate front and south-west wall in Visentini’s view', 'Mastio, fronte della porta e muro di sud-ovest nella veduta di Visentini'),
    note: bi('Visentini’s plate of 1735–38 is the earliest dated view of the fort. It shows the keep, the gate front and one long run of wall, and the model draws only those.',
      'La lastra di Visentini del 1735–38 è la prima veduta datata del forte. Mostra il mastio, il fronte della porta e un lungo tratto di muro, e il modello disegna solo quelli.'),
    attributes: {
      position: row('C', [visentini, fortWay, ...outlines], join(bi(
        'Visentini’s plate II, read the right way round, shows the keep with its towers, the gate front with three arches on the water and a long low wall running to the left of the keep to small buildings at its far end, with a short run to the right ending at a corner turret. The arches face the water at the fort’s south-east apex, where the two wings of the sea front meet, so the view looks north-west from the channel. From there the south-west wing, which runs west and south-west from the keep, lies across the view and fills its left, while the north-east wing first runs north, away from the viewer, and is foreshortened. So the long run is read as the south-west wing, although that wing is the shorter of the two in plan, about 131 m against 197 m. The plate is unscaled and does not name the wing, so the position is C. The wall is drawn on the wing’s whole modern outline, to the island’s south-west end, where the plate’s small buildings stand at the run’s far end; how far the wall ran in 1735–38 is not measurable, so its extent is C. The north-east wing and the buildings inside are not in the view and are held.',
        'La lastra II di Visentini, letta nel verso giusto, mostra il mastio con le sue torri, il fronte della porta con tre arcate sull’acqua e un lungo muro basso che corre a sinistra del mastio fino a piccoli edifici all’estremità, con un breve tratto a destra che termina in una garitta d’angolo. Le arcate danno sull’acqua al vertice sud-est del forte, dove si incontrano le due ali del fronte a mare, perciò la veduta guarda verso nord-ovest dal canale. Da lì l’ala di sud-ovest, che corre a ovest e a sud-ovest dal mastio, attraversa la veduta e ne occupa la sinistra, mentre l’ala di nord-est corre dapprima verso nord, allontanandosi dall’osservatore, e appare scorciata. Perciò il lungo tratto è letto come l’ala di sud-ovest, benché in pianta sia la più corta delle due, circa 131 m contro 197 m. La lastra non ha scala e non nomina l’ala, perciò la posizione è C. Il muro è disegnato sull’intera sagoma odierna dell’ala, fino all’estremità sud-ovest dell’isola, dove alla fine del tratto stanno i piccoli edifici della lastra; quanto corresse il muro nel 1735–38 non è misurabile, perciò l’estensione è C. L’ala di nord-est e gli edifici interni non sono nella veduta e restano in sospeso.'), located)),
      footprint: row('C', [visentini, ...outlines], join(bi('The plate gives no plan.', 'La lastra non dà una pianta.'), carried)),
      height: row('C', [visentini, photo], join(bi(
        'The plate is unscaled. The wall and keep take the heights scaled from the photograph published in 1910. The taller block and round tower that the plate shows above the keep rise to 16 m and 18 m, in the plate’s proportions to the keep, and the flagstaff to 24 m.',
        'La lastra non ha scala. Il muro e il mastio prendono le altezze ricavate dalla fotografia pubblicata nel 1910. Il corpo più alto e la torre tonda che la lastra mostra sopra il mastio salgono a 16 m e 18 m, nelle proporzioni della lastra rispetto al mastio, e l’asta della bandiera a 24 m.'), scaled)),
      roof: row('C', [visentini], bi(
        'The plate shows the keep flat-topped behind its parapet, the round tower with a small cupola and a flagstaff: B at the plate’s date, C carried to c. 1729.',
        'La lastra mostra il mastio con la sommità piana dietro il parapetto, la torre tonda con una piccola cupola e l’asta della bandiera: B alla data della lastra, C riportato al 1729 circa.')),
      appearance: row('C', [visentini, photo], bi(
        'Three arches open on the water in the gate front, as the plate shows. Brick for the keep and stone for the sea wall follow the photograph published in 1910, since the plate shows no colour. C.',
        'Tre arcate si aprono sull’acqua nel fronte della porta, come mostra la lastra. Il laterizio del mastio e la pietra del muro a mare seguono la fotografia pubblicata nel 1910, perché la lastra non mostra colori. C.')),
      date: row('C', [visentini, wiki, molmenti], bi(
        'The fort was contracted in 1543 and finished in 1570–71 (Wikipedia; Molmenti and Mantovani give 1544 and 1571), later compilations, so C. The plate dates the forms it shows to 1735–38, B at that date and C carried to c. 1729. Bunkerarcheo dates a lunette on the gorge front to 1646–1650, which the model does not draw.',
        'Il forte fu appaltato nel 1543 e compiuto nel 1570–71 (Wikipedia; Molmenti e Mantovani danno 1544 e 1571), compilazioni successive, perciò C. La lastra data le forme che mostra al 1735–38, B a quella data e C riportate al 1729 circa. Bunkerarcheo data al 1646–1650 una lunetta sul fronte di gola, che il modello non disegna.')),
    },
  },
  'sea-front': {
    label: bi('Keep, gate front and the two wings of the sea front', 'Mastio, fronte della porta e le due ali del fronte a mare'),
    note: bi('The model draws the keep, the gate front and both wings of the sea front, the parts that Visentini’s view and Denaix’s survey show. The rest is held.',
      'Il modello disegna il mastio, il fronte della porta e le due ali del fronte a mare, le parti mostrate dalla veduta di Visentini e dal rilievo di Denaix. Il resto resta in sospeso.'),
    attributes: {
      position: row('C', [denaix, visentini, fortWay, ...outlines], join(bi(
        'Denaix’s sheet 29, surveyed in 1809–1811, draws the fort’s whole trace with its curved sea front, so both wings stood. Its reuse is open, so nothing is traced from it. The north-west wall towards the Vignole, the telegraph Denaix marks and the buildings inside are held.',
        'Il foglio 29 di Denaix, rilevato nel 1809–1811, disegna l’intero tracciato del forte con il fronte a mare curvo, perciò entrambe le ali esistevano. Il riuso resta aperto, perciò nulla vi è ricalcato. Il muro di nord-ovest verso le Vignole, il telegrafo segnato da Denaix e gli edifici interni restano in sospeso.'), located, carried)),
      footprint: row('C', [denaix, ...outlines], carried),
      height: row('C', [photo, visentini], join(scaled, bi(
        'Visentini shows towers above the keep in 1735–38 and the photograph shows none. When they were taken down is not recorded, so the keep is drawn without them, at the height both sources share.',
        'Visentini mostra torri sopra il mastio nel 1735–38 e la fotografia nessuna. Quando furono abbattute non è documentato, perciò il mastio è disegnato senza, all’altezza comune alle due fonti.'))),
      roof: row('C', [visentini, photo], bi(
        'The keep is flat-topped in both the view of 1735–38 and the photograph published in 1910. C.',
        'Il mastio ha la sommità piana sia nella veduta del 1735–38 sia nella fotografia pubblicata nel 1910. C.')),
      appearance: row('C', [visentini, photo], bi(
        'The gate front keeps Visentini’s three arches on the water. The gun ports that the photograph published in 1910 shows are not drawn before 1913, since no dated source of these editions shows the front’s face. Brick and stone follow the photograph. C.',
        'Il fronte della porta conserva le tre arcate sull’acqua di Visentini. Le cannoniere che mostra la fotografia pubblicata nel 1910 non sono disegnate prima del 1913, perché nessuna fonte datata di queste edizioni mostra la faccia del fronte. Laterizio e pietra seguono la fotografia. C.')),
      date: row('C', [denaix, wiki, molmenti], bi(
        'Denaix records the trace in 1809–1811, B at that date and C carried here. The construction dates come from later compilations, C.',
        'Denaix registra il tracciato nel 1809–1811, B a quella data e C riportato qui. Le date di costruzione vengono da compilazioni successive, C.')),
    },
  },
}

const photographed = (/** @type {string} */ eraId) => {
  const today = eraId === 'today'
  const later = eraId === '1997' ? bi(
    'The photograph published in 1910 and the Demanio’s sheet of February 2024 both show the keep and the sea front, so they stood in 1997 by persistence. The IUAV frames of 1994 and 1999 are not read at building scale.',
    'La fotografia pubblicata nel 1910 e la scheda del Demanio del febbraio 2024 mostrano entrambe il mastio e il fronte a mare, perciò esistevano nel 1997 per persistenza. I fotogrammi IUAV del 1994 e del 1999 non sono letti alla scala degli edifici.') : bi('', '')
  const both = eraId === '1913' ? [photo] : [photo, demanio]
  return {
    label: bi('Keep and sea front as photographed', 'Mastio e fronte a mare come fotografati'),
    note: today ? bi('Today the model draws the keep and both wings of the sea front in place of their survey outlines; the other buildings inside the fort are the island stock’s.',
      'Oggi il modello disegna il mastio e le due ali del fronte a mare al posto delle loro sagome del rilievo; gli altri edifici interni al forte sono quelli dello stock insulare.')
      : join(bi('The model draws the keep, the gate front and both wings of the sea front, as photographed by 1910. The rest is held.',
        'Il modello disegna il mastio, il fronte della porta e le due ali del fronte a mare, come fotografati entro il 1910. Il resto resta in sospeso.'), later),
    attributes: {
      position: row('C', [fortWay, ...outlines], today ? join(located, bi(
        'The model draws them in place of the survey outlines, which the island stock would otherwise draw as houses. Position C, as for the islands’ Today outlines.',
        'Il modello li disegna al posto delle sagome del rilievo, che lo stock insulare disegnerebbe altrimenti come case. Posizione C, come per le sagome odierne delle isole.')) : join(located, carried)),
      footprint: today ? row('B', [...outlines, demanio], bi(
        'Surveyed and mapped outlines, B as for the islands’ Today outlines. The wings’ seaward faces run about 300 m, as the Demanio’s sheet of 2024 gives for the rusticated water front.',
        'Sagome rilevate e cartografate, B come per le sagome odierne delle isole. Le facce verso mare delle ali corrono per circa 300 m, quanto la scheda del Demanio del 2024 indica per il fronte d’acqua bugnato.'))
        : row('C', outlines, carried),
      height: row('C', both, today ? join(bi(
        'No survey or LiDAR return measures the fort. The Demanio’s photographs of 2024 show the keep as a two-storey brick block, as the photograph published in 1910 does.',
        'Nessun rilievo o ritorno LiDAR misura il forte. Le fotografie del Demanio del 2024 mostrano il mastio come un blocco in laterizio di due piani, come la fotografia pubblicata nel 1910.'), scaled) : scaled),
      roof: row('C', both, bi('Flat top, as photographed: B at the photograph’s date, C in this edition.',
        'Sommità piana, come fotografata: B alla data della fotografia, C in questa edizione.')),
      appearance: today ? row('B', [demanio, photo], bi(
        'The Demanio’s sheet of February 2024 describes about 300 m of rusticated water front with gun ports at water level and its photographs show the keep as a two-storey brick block, B. It does not give the ports’ number or spacing, so the model keeps the seven the photograph published in 1910 shows along the curve and the windows on the face it shows. The gate front keeps the arches of Visentini’s view.',
        'La scheda del Demanio del febbraio 2024 descrive circa 300 m di fronte d’acqua bugnato con cannoniere a pelo d’acqua e le sue fotografie mostrano il mastio come un blocco in laterizio di due piani, B. Non dà il numero né la spaziatura delle cannoniere, perciò il modello conserva le sette che la fotografia pubblicata nel 1910 mostra lungo la curva e le finestre sul lato che essa mostra. Il fronte della porta conserva le arcate della veduta di Visentini.'))
        : row('C', [photo, visentini, ...(eraId === '1997' ? [demanio] : [])], bi(
          'The photograph published by 1910 shows the curved front in rusticated stone with seven gun ports at water level, and a brick keep of two storeys with small windows on the face towards it; the model draws those seven ports along the curve and keeps the two rows of small windows on that face. It omits the larger openings of the adjacent face and the other faces, which the photograph does not resolve. The gate front keeps the arches of 1735–38. B at the photograph’s undated moment, C in this edition.',
          'La fotografia pubblicata entro il 1910 mostra il fronte curvo in pietra bugnata con sette cannoniere a pelo d’acqua e un mastio in laterizio di due piani con piccole finestre sul lato rivolto verso di esso; il modello disegna quelle sette cannoniere lungo la curva e conserva le due file di piccole finestre su quel lato. Omette le aperture più grandi del lato adiacente e gli altri lati, che la fotografia non rende leggibili. Il fronte della porta conserva le arcate del 1735–38. B al momento non datato della fotografia, C in questa edizione.')),
      date: today ? row('B', [demanio], bi(
        'The Demanio’s sheet of February 2024 records the fort standing, with its keep, its water front and 17 buildings: a contemporary record two years before the edition, B.',
        'La scheda del Demanio del febbraio 2024 registra il forte in piedi, con il mastio, il fronte d’acqua e 17 edifici: un documento coevo di due anni prima dell’edizione, B.'))
        : row('C', [photo, wiki, ...(eraId === '1997' ? [demanio] : [])], join(bi(
          'The photograph is published in 1910 and its own date is not given, so 1910 is its latest bound.',
          'La fotografia è pubblicata nel 1910 e la sua data non è indicata, perciò il 1910 è il suo limite più recente.'), later)),
    },
  }
}

/** Visentini's view carried back to c. 1600, rather than to c. 1729. */
const carriedToC1600 = () => ({
  roof: row('C', [visentini], bi(
    'The plate shows the keep flat-topped behind its parapet, the round tower with a small cupola and a flagstaff: B at the plate’s date, C carried back to c. 1600.',
    'La lastra mostra il mastio con la sommità piana dietro il parapetto, la torre tonda con una piccola cupola e l’asta della bandiera: B alla data della lastra, C riportato al 1600 circa.')),
  date: row('C', [visentini, wiki, molmenti], bi(
    'The fort was contracted in 1543 and finished in 1570–71 (Wikipedia; Molmenti and Mantovani give 1544 and 1571), later compilations, so C. The plate dates the forms it shows to 1735–38, B at that date and C carried back to c. 1600. Bunkerarcheo dates a lunette on the gorge front to 1646–1650, which the model does not draw.',
    'Il forte fu appaltato nel 1543 e compiuto nel 1570–71 (Wikipedia; Molmenti e Mantovani danno 1544 e 1571), compilazioni successive, perciò C. La lastra data le forme che mostra al 1735–38, B a quella data e C riportate al 1600 circa. Bunkerarcheo data al 1646–1650 una lunetta sul fronte di gola, che il modello non disegna.')),
})

/**
 * The fort's evidence record in an edition that draws it, in the shape of featureEvidence (src/city-evidence.js).
 * @param {string} eraId @param {string} id
 */
export function santAndreaFortEvidence(eraId, id) {
  const state = id === santAndreaFortId ? santAndreaFortState(eraId) : undefined
  if (!state) return undefined
  const record = state === 'photographed' ? photographed(eraId) : records[/** @type {keyof typeof records} */ (state)]
  const { label, note, attributes } = eraId === 'c1600' ? { ...record, attributes: { ...record.attributes, ...carriedToC1600() } } : record
  const sourceIds = [...new Set(Object.values(attributes).flatMap(attribute => attribute.sourceIds))]
  return { id, area: 'sant-erasmo', state: 'present', form: label, note, attributes, sourceIds, events: [] }
}
