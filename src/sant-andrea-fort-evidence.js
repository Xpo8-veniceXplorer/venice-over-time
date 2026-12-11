// The Sant'Andrea fort, the detailed site of the sant-erasmo island area (docs/islands-3d-plan.md). Its form in each
// edition is the state that research/data/islands/sant-erasmo.json records; Today draws the form as photographed.
// The evidence is research/notes/registers/islands-sant-erasmo.md.
import input from '../research/data/islands/sant-erasmo.json' with { type: 'json' }
import { addReference, bilingual as bi } from './evidence-sources.js'

export const santAndreaFortId = 'forte-sant-andrea'
/** The keep's centre, from its surveyed outline. @type {[number, number]} */
export const santAndreaFortAnchor = [12.381692, 45.434325]

/** The fort's state in an edition: castle-tower, visentini-view, sea-front or photographed, or undefined. @param {string} eraId */
export function santAndreaFortState(eraId) {
  if (eraId === 'today') return 'photographed'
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
const [wiki, visentini, photo, denaix, molmenti, woodcut] = ['se-wiki-forte', 'se-visentini-andrea', 'se-molmenti-47', 'se-denaix-29',
  'se-molmenti-49', 'se-barbari-1500'].map(cited)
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
  bi(notes.map(({ en }) => en).join(' '), notes.map(({ it }) => it).join(' '))
/** @param {string} grade @param {string[]} sourceIds @param {{ en: string, it: string }} note */
const row = (grade, sourceIds, note) => ({ grade, sourceIds, note })

const records = {
  'castle-tower': {
    label: bi('Fifteenth-century castle tower', 'Torrione del Quattrocento'),
    note: bi('In 1500 only the fifteenth-century castle tower stood at Sant’Andrea: Sanmicheli’s fort was contracted in 1543. No view or plan of 1500 shows the islet, so the tower is placed and sized from the keep that contains it today.',
      'Nel 1500 a Sant’Andrea sorgeva solo il torrione del Quattrocento: il forte di Sanmicheli fu appaltato nel 1543. Nessuna veduta o pianta del 1500 mostra l’isolotto, perciò il torrione è collocato e dimensionato sul mastio che oggi lo contiene.'),
    attributes: {
      position: row('C', [wiki, fortWay, ...outlines], join(bi(
        'Sanmicheli’s fort was raised on an earlier castle tower of the fifteenth century, which survives in its central body (Wikipedia, after Davies and Hemsoll). The tower stands at the centre of that body, the keep the survey maps today, so its position is C.',
        'Il forte di Sanmicheli fu innalzato su un precedente torrione del Quattrocento, che sopravvive nel corpo centrale (Wikipedia, da Davies e Hemsoll). Il torrione sta al centro di quel corpo, il mastio che il rilievo cartografa oggi, perciò la posizione è C.'), located)),
      footprint: row('C', [wiki, ...outlines], bi(
        'No source gives the tower’s size. It is drawn 10 m square inside the keep’s mapped outline, which is about 25 m across, so the footprint is an estimate, C.',
        'Nessuna fonte indica le dimensioni del torrione. È disegnato di 10 m di lato dentro la sagoma cartografata del mastio, larga circa 25 m, perciò la pianta è una stima, C.')),
      height: row('C', [wiki, visentini], bi(
        'No source gives the tower’s height. It is drawn 15 m high, a little above the 13 m keep, since in Visentini’s view of 1735–38, the earliest dated view, the old tower’s body is still the tallest part of the fort. An estimate, C.',
        'Nessuna fonte indica l’altezza del torrione. È alto 15 m, poco più del mastio di 13 m, perché nella veduta di Visentini del 1735–38, la prima veduta datata, il corpo del vecchio torrione è ancora la parte più alta del forte. Una stima, C.')),
      roof: row('C', [visentini], bi(
        'Drawn flat behind a parapet, as Visentini’s view shows the keep’s top in 1735–38. The fifteenth-century roof is not recorded, so C.',
        'Disegnato piano dietro un parapetto, come la veduta di Visentini mostra la sommità del mastio nel 1735–38. La copertura quattrocentesca non è documentata, perciò C.')),
      appearance: row('C', [wiki, photo], bi(
        'Brick, as the keep built on the tower shows in the photograph published in 1910. The tower’s own finish is not recorded, so C.',
        'In laterizio, come il mastio costruito sul torrione appare nella fotografia pubblicata nel 1910. La finitura propria del torrione non è documentata, perciò C.')),
      date: row('C', [wiki, woodcut], bi(
        'Wikipedia dates the tower to the fifteenth century, a later compilation, so C. De’ Barbari’s woodcut of 1500 ends at Sant’Elena and does not show the islet.',
        'Wikipedia data il torrione al Quattrocento, una compilazione successiva, perciò C. La xilografia di de’ Barbari del 1500 termina a Sant’Elena e non mostra l’isolotto.')),
    },
  },
  'visentini-view': {
    label: bi('Keep, gate front and south-west wall in Visentini’s view', 'Mastio, fronte della porta e muro di sud-ovest nella veduta di Visentini'),
    note: bi('Visentini’s plate of 1735–38 is the earliest dated view of the fort. It shows the keep, the gate front and one long run of wall, and the model draws only those.',
      'La lastra di Visentini del 1735–38 è la prima veduta datata del forte. Mostra il mastio, il fronte della porta e un lungo tratto di muro, e il modello disegna solo quelli.'),
    attributes: {
      position: row('C', [visentini, fortWay, ...outlines], join(bi(
        'Visentini’s plate II, read the right way round, shows the keep with its towers, the gate front with three arches on the water and a long low wall running from it to small buildings at its far end. They are drawn on today’s outlines of the keep and of the south-west wing, the longer flank of the sea front, which matches the long run of wall the plate shows. The plate does not say which wing it shows, so the position is C. The curved north-east wing and the buildings inside are not in the view and are held.',
        'La lastra II di Visentini, letta nel verso giusto, mostra il mastio con le sue torri, il fronte della porta con tre arcate sull’acqua e un lungo muro basso che ne parte fino a piccoli edifici all’estremità. Sono disegnati sulle sagome odierne del mastio e dell’ala di sud-ovest, il fianco più lungo del fronte a mare, che corrisponde al lungo tratto di muro della lastra. La lastra non dice quale ala mostri, perciò la posizione è C. L’ala curva di nord-est e gli edifici interni non sono nella veduta e restano in sospeso.'), located)),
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
        'The fort was contracted in 1543 and finished in 1570–71 (Wikipedia; Molmenti and Mantovani give 1544 and 1571), later compilations, so C. The plate dates the forms it shows to 1735–38, B at that date and C carried to c. 1729.',
        'Il forte fu appaltato nel 1543 e compiuto nel 1570–71 (Wikipedia; Molmenti e Mantovani danno 1544 e 1571), compilazioni successive, perciò C. La lastra data le forme che mostra al 1735–38, B a quella data e C riportate al 1729 circa.')),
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
    ' The photograph published in 1910 and the Demanio’s sheet of February 2024 both show the keep and the sea front, so they stood in 1997 by persistence. The IUAV frames of 1994 and 1999 are not read at building scale.',
    ' La fotografia pubblicata nel 1910 e la scheda del Demanio del febbraio 2024 mostrano entrambe il mastio e il fronte a mare, perciò esistevano nel 1997 per persistenza. I fotogrammi IUAV del 1994 e del 1999 non sono letti alla scala degli edifici.') : bi('', '')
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
        'The Demanio’s sheet of February 2024 describes the rusticated water front with gun ports at water level and its photographs show the keep as a two-storey brick block, B. The gate front keeps the arches of Visentini’s view.',
        'La scheda del Demanio del febbraio 2024 descrive il fronte d’acqua bugnato con cannoniere a pelo d’acqua e le sue fotografie mostrano il mastio come un blocco in laterizio di due piani, B. Il fronte della porta conserva le arcate della veduta di Visentini.'))
        : row('C', [photo, visentini, ...(eraId === '1997' ? [demanio] : [])], bi(
          'A rusticated stone front with gun ports at water level and a brick keep of two storeys with small windows, as photographed by 1910. The gate front keeps the arches of 1735–38. B at the photograph’s undated moment, C in this edition.',
          'Un fronte in pietra bugnata con cannoniere a pelo d’acqua e un mastio in laterizio di due piani con piccole finestre, come fotografati entro il 1910. Il fronte della porta conserva le arcate del 1735–38. B al momento non datato della fotografia, C in questa edizione.')),
      date: today ? row('B', [demanio], bi(
        'The Demanio’s sheet of February 2024 records the fort standing, with its keep, its water front and 17 buildings: a contemporary record two years before the edition, B.',
        'La scheda del Demanio del febbraio 2024 registra il forte in piedi, con il mastio, il fronte d’acqua e 17 edifici: un documento coevo di due anni prima dell’edizione, B.'))
        : row('C', [photo, wiki, ...(eraId === '1997' ? [demanio] : [])], join(bi(
          'The photograph is published in 1910 and its own date is not given, so 1910 is its latest bound.',
          'La fotografia è pubblicata nel 1910 e la sua data non è indicata, perciò il 1910 è il suo limite più recente.'), later)),
    },
  }
}

/**
 * The fort's evidence record in an edition that draws it, in the shape of featureEvidence (src/city-evidence.js).
 * @param {string} eraId @param {string} id
 */
export function santAndreaFortEvidence(eraId, id) {
  const state = id === santAndreaFortId ? santAndreaFortState(eraId) : undefined
  if (!state) return undefined
  const { label, note, attributes } = state === 'photographed' ? photographed(eraId) : records[/** @type {keyof typeof records} */ (state)]
  const sourceIds = [...new Set(Object.values(attributes).flatMap(attribute => attribute.sourceIds))]
  return { id, area: 'sant-erasmo', state: 'present', form: label, note, attributes, sourceIds, events: [] }
}
