import { addReference, bilingual as bi } from './evidence-sources.js'

export const carminiEdition = '1846'
export const carminiPlaceId = 'santa-maria-dei-carmini'
export const carminiTowerId = 'santa-maria-dei-carmini-campanile'
export const carminiDrawId = 'osm-8180401322-029202a202400220'
/** @type {[number, number]} */
export const carminiTowerCoordinate = [12.3222072, 45.4330421]

const rights = bi('Public domain', 'Pubblico dominio')
const account = addReference('carmini-1847-description', 'Venezia e le sue lagune (1847) · Santa Maria del Carmine, p. 144',
  'Internet Archive', 'https://archive.org/details/veneziaelesuelag22corr/page/n155/mode/1up', {
    record: '1847 · vol. II, part II, § VI, p. 144', publication: bi('1847', '1847'), acquisition: 'inspected', rights,
    limits: bi('The account describes the church’s tower and quotes the date of Sardi’s intervention from its inscription.',
      'Il testo descrive il campanile della chiesa e riporta dall’iscrizione la data dell’intervento di Sardi.'),
  })
const cadastre = addReference('carmini-austrian-cadastre-v', 'Catasto austriaco · Dorsoduro, foglio V (ASVE_MA_003279)',
  'Archivio di Stato di Venezia', 'https://asve.arianna4.cloud/patrimonio/06f972de-bfb7-47d7-ac91-a7b391bbd35f', {
    record: 'ASVE_MA_003279', depiction: bi('1838–46 cadastral series', 'Serie catastale 1838–46'), acquisition: 'inspected',
    limits: bi('The church, bridge and convent court locate the likely tower base. The outlines lack independent local registration.',
      'La chiesa, il ponte e la corte del convento individuano la probabile base del campanile. Manca una registrazione locale indipendente delle sagome.'),
  })
const plate = addReference('carmini-levi-1890-plate', 'Cesare Augusto Levi · I campanili di Venezia (1890), tav. II, M',
  'Internet Archive', 'https://archive.org/details/icampanilidivene00levi/page/n120/mode/1up', {
    record: '1890 · tav. II, M', publication: bi('1890', '1890'), acquisition: 'inspected', rights,
    limits: bi('Figure M shows the upper profile 44 years after the modeled edition.',
      'La figura M mostra il profilo superiore 44 anni dopo l’edizione ricostruita.'),
  })
const leviText = addReference('carmini-levi-1890-text', 'Cesare Augusto Levi · I Carmini',
  'Internet Archive', 'https://archive.org/details/icampanilidivene00levi/page/n24/mode/1up', {
    record: '1890 · § 26, p. 23', publication: bi('1890', '1890'), acquisition: 'inspected', rights,
    limits: bi('Levi reports 66 m in 1890. The text gives no survey datum or heights for individual stages.',
      'Levi indica 66 m nel 1890. Il testo non indica un riferimento altimetrico o quote per i singoli livelli.'),
  })
const shaft = addReference('carmini-osm-shaft', 'OpenStreetMap · Carmini shaft',
  'OpenStreetMap', 'https://www.openstreetmap.org/way/818040131/history/1', {
    record: '818040131 v1', depiction: bi('2020 mapping', 'Cartografia del 2020'), rights: bi('ODbL 1.0', 'ODbL 1.0'),
    limits: bi('Modern shaft outline used to approximate the model axis, width and bearing.',
      'Sagoma attuale del fusto usata per approssimare asse, larghezza e orientamento del modello.'),
  })
const cap = addReference('carmini-osm-cap', 'OpenStreetMap · Carmini turret',
  'OpenStreetMap', 'https://www.openstreetmap.org/way/818040132/history/1', {
    record: '818040132 v1', depiction: bi('2020 mapping', 'Cartografia del 2020'), rights: bi('ODbL 1.0', 'ODbL 1.0'),
    limits: bi('Modern upper-part outline and tags for height and metal covering.',
      'Sagoma attuale della parte superiore e attributi relativi all’altezza e al manto metallico.'),
  })
const replacement = addReference('carmini-modern-statue', 'Venice Tourism · Santa Maria dei Carmini',
  'Venice Tourism', 'https://www.venice-tourism.com/en/luoghi/dorsoduro-district/santa-maria-dei-carmini-church', {
    record: '1982 statue',
    limits: bi('Dates Romano Vio’s replacement statue to 1982.',
      'Data al 1982 la statua sostitutiva di Romano Vio.'),
  })

export const carminiEvidence = {
  label: bi('Santa Maria dei Carmini · bell tower', 'Santa Maria dei Carmini · campanile'),
  note: bi('The 1847 account confirms the tower beside the church. Levi’s 1890 study guides the inferred upper silhouette for 1846.',
    'Il testo del 1847 conferma la presenza del campanile accanto alla chiesa. Lo studio di Levi del 1890 guida la ricostruzione ipotetica del profilo superiore nel 1846.'),
  attributes: {
    position: {
      grade: 'C', sourceIds: [cadastre, '1846', shaft],
      note: bi('The Austrian sheet places the likely tower base southwest of the apse near Ponte de le Pazienze. The modern shaft supplies the approximate axis.',
        'Il foglio austriaco colloca la probabile base del campanile a sud-ovest dell’abside presso il Ponte de le Pazienze. Il fusto attuale fornisce l’asse approssimativo.'),
    },
    footprint: {
      grade: 'C', sourceIds: [cadastre, 'cadastre-1808', shaft, cap, plate],
      note: bi('The historic plans locate built ground in the church and convent complex. The modern footprint and Levi’s drawing guide the square shaft and narrower turret. The exact 1846 outline is unresolved.',
        'Le piante storiche attestano il suolo edificato nel complesso della chiesa e del convento. La sagoma attuale e il disegno di Levi guidano il fusto quadrato e il lanternino più stretto. Il perimetro esatto del 1846 resta da verificare.'),
    },
    height: {
      grade: 'D', sourceIds: [leviText, shaft, cap],
      note: bi('Levi’s 66 m figure and the modern OSM heights belong to later records. All modeled heights are schematic, including the shaft cornice, belfry deck, roof and statue. The model’s crown stands at about 46 m, the OSM figure, 20 m below Levi’s, so carrying either record back to 1846 cannot raise the grade until a measured height settles the difference.',
        'I 66 m indicati da Levi e le quote moderne di OSM provengono da fonti successive. Tutte le altezze del modello sono schematiche, comprese quelle di cornice del fusto, piano della cella, copertura e statua. La copertura del modello è a circa 46 m, la quota di OSM, 20 m sotto quella di Levi: riportare al 1846 l’una o l’altra fonte non basta ad alzare il grado finché una misura non chiarisce la differenza.'),
    },
    roof: {
      grade: 'C', sourceIds: [plate, cap],
      note: bi('The 1890 plate shows a shallow faceted cap and a pedestal. The 1846 pitch and covering remain unresolved (D). The model uses a neutral tone.',
        'La tavola del 1890 mostra una copertura bassa a falde e un piedistallo. Pendenza e manto del 1846 restano da verificare (D). Il modello usa una tinta neutra.'),
    },
    appearance: {
      grade: 'C', sourceIds: [plate, replacement],
      note: bi('Levi shows a mostly blind shaft, projecting cornices, round-headed belfry openings and a figure at the summit. The openings on hidden faces and the pose are schematic. Brick tones, pale trim and the other finishes are illustrative (D). Romano Vio’s statue is a 1982 replacement.',
        'Levi mostra un fusto in gran parte cieco, cornici aggettanti, aperture a tutto sesto nella cella campanaria e una figura in sommità. Le aperture dei lati nascosti e la posa sono schematiche. Le tinte del laterizio, le fasce chiare e le altre finiture sono indicative (D). La statua di Romano Vio è una sostituzione del 1982.'),
    },
    date: {
      grade: 'B', sourceIds: [account, plate],
      note: bi('The 1847 description names Giuseppe Sardi’s 1688 straightening. The date and scope of later work on the upper stages remain open. The 1890 silhouette is a later comparison for the 1846 phase.',
        'La descrizione del 1847 ricorda il raddrizzamento di Giuseppe Sardi nel 1688. Restano da verificare data ed entità dei lavori successivi sulle parti alte. Il profilo del 1890 è un confronto posteriore per la fase del 1846.'),
    },
  },
}
