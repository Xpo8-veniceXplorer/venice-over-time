// The evidence of the Burano–Torcello detailed sites from 1500 to Today: their states by edition, as the area's dated
// input records them (research/data/islands/burano-torcello.json, landmarks), and each site's six graded attributes and
// sources. The models are in src/burano-torcello-sites.js. Evidence: research/notes/registers/islands-burano-torcello.md.
import { addReference, bilingual as bi } from './evidence-sources.js'

export const torcelloCathedralId = 'torcello-cathedral'
export const torcelloBellTowerId = 'torcello-bell-tower'
export const santaFoscaId = 'santa-fosca'
export const sanMartinoId = 'san-martino-burano'
export const sanMartinoTowerId = 'san-martino-bell-tower'
export const santaCaterinaTowerId = 'santa-caterina-bell-tower'
const torcelloIds = [torcelloCathedralId, torcelloBellTowerId, santaFoscaId]

// The survey card in the 2023 Patriarchate report (p. 12): out of plumb 1.699 m to the south over 26.44 m and 0.027 m
// to the west over 26.22 m. The measurement is undated.
export const sanMartinoLean = { south: 1.699 / 26.44, west: 0.027 / 26.22 }
// The tower's height and base in the same report: 53 m on a base of about 6.20 m.
export const sanMartinoTower = { height: 53, base: 6.2 }
// Santa Caterina's tower at Mazzorbo: the centre and face bearing of its OpenStreetMap outline (way 176655086, about
// 3.9 × 4.5 m), drawn as a 4.2 m square. Its base is hidden by the church in the Tironi–Sandi view of about 1779, which
// shows it above the church's eaves: measured on the print, in widths of the tower's shaft (45 px), the bell chamber's
// cornice stands 2.33 widths above the eaves, the dome springs at 3.11, its top is at 3.96 and the cross ends at 4.73.
// They stand on the 7.5 m eaves of the church's wall.
const caterina = { side: 4.2, church: 7.5, widths: { cornice: 2.33, spring: 3.11, dome: 3.96, cross: 4.73 } }
const above = (/** @type {number} */ widths) => Math.round((caterina.church + widths * caterina.side) * 10) / 10
export const santaCaterinaTower = {
  centre: /** @type {[number, number]} */ ([12.406014, 45.483879]), bearing: 153.3, ...caterina,
  cornice: above(caterina.widths.cornice), spring: above(caterina.widths.spring), dome: above(caterina.widths.dome),
  cross: above(caterina.widths.cross),
}

// The `landmarks` of each edition of the dated input, kept here so the scene and the reader do not load the input's block
// geometry, as src/murano-evidence.js keeps Murano's. test/burano-torcello.test.js checks them against the input.
const torcello = { 'santa-fosca': 'present', 'torcello-bell-tower': 'present', 'torcello-cathedral': 'present' }
const states = /** @type {Record<string, Record<string, string>>} */ ({
  1500: { 'san-martino-bell-tower': 'earlier-tower', 'san-martino-burano': 'label', 'santa-caterina-bell-tower': 'pavilion', ...torcello },
  c1729: { 'san-martino-bell-tower': 'upright', 'san-martino-burano': 'rebuilt', 'santa-caterina-bell-tower': 'pavilion', ...torcello },
  1846: { 'san-martino-bell-tower': 'upright-angel', 'san-martino-burano': 'rebuilt', 'santa-caterina-bell-tower': 'dome', ...torcello },
  c1863: { 'san-martino-bell-tower': 'upright-angel', 'san-martino-burano': 'rebuilt', 'santa-caterina-bell-tower': 'dome', ...torcello },
  c1886: { 'san-martino-bell-tower': 'upright-cross', 'san-martino-burano': 'rebuilt', 'santa-caterina-bell-tower': 'dome', ...torcello },
  1913: { 'san-martino-bell-tower': 'leaning-cross', 'san-martino-burano': 'rebuilt', 'santa-caterina-bell-tower': 'dome', ...torcello },
  1997: { 'san-martino-bell-tower': 'leaning-cross', 'san-martino-burano': 'rebuilt', 'santa-caterina-bell-tower': 'dome', ...torcello },
})

/** The states of the sites in an edition, from the area's dated input. Today keeps the 1997 states. */
export function siteStates(eraId) {
  // c. 1600 is built back from c. 1729, but the standing bell tower dates from 1703–1714, so the earlier tower of 1500
  // stands (research/data/period-city/c1600-build.json, bt-burano-campanile-1703).
  if (eraId === 'c1600') return { ...siteStates('c1729'), [sanMartinoTowerId]: siteStates('1500')[sanMartinoTowerId] }
  return states[eraId === 'today' ? '1997' : eraId] ?? {}
}

// Sources, all registered in research/directory/sources/islands-burano-torcello.json or by the northern-lagoon work.
const osm = bi('© OpenStreetMap contributors, ODbL 1.0.', '© OpenStreetMap contributors, ODbL 1.0.')
const source = (id, name, archive, url, depiction, rights = undefined) =>
  addReference(id, name, archive, url, { title: bi(name, name), depiction, ...(rights && { rights }) })
const sources = {
  caterinaTower: source('bt-osm-santa-caterina-tower', 'OpenStreetMap · Santa Caterina bell tower, Mazzorbo (way 176655086)', 'OpenStreetMap',
    'https://www.openstreetmap.org/way/176655086', bi('Standing outline', 'Sagoma attuale'), bi('© OpenStreetMap contributors, ODbL 1.0.', '© OpenStreetMap contributors, ODbL 1.0.')),
  caterinaHistory: source('bt-santa-caterina-wikipedia', 'Wikipedia · Chiesa dei Santi Pietro e Caterina (Venezia)', 'Wikipedia',
    'https://it.wikipedia.org/wiki/Chiesa_dei_Santi_Pietro_e_Caterina_(Venezia)',
    bi('The tower, of unknown date, restored in 1762; a bell of 1318', 'Il campanile, di data ignota, restaurato nel 1762; una campana del 1318'), bi('CC BY-SA 4.0', 'CC BY-SA 4.0')),
  tironiMazzorbo: source('bt-tironi-sandi-mazzorbo', 'Antonio Sandi after Francesco Tironi · Mazzorbo (about 1779)', 'Wikimedia Commons',
    'https://commons.wikimedia.org/wiki/File:Antonio_Sandi,_Mazzorbo,_incisione_tratta_da_disegno_di_Francesco_Tironi.jpg',
    bi('Engraving of about 1779: Santa Caterina’s tower with a domed belfry above the church and its walled garden', 'Incisione del 1779 circa: il campanile di Santa Caterina con la cella a cupola sopra la chiesa e il giardino murato'),
    bi('Public domain', 'Pubblico dominio')),
  woodcut: source('bt-woodcut-placements', 'de’ Barbari woodcut · label placements (VPC_Cartography)', 'Venice Project Center',
    'https://raw.githubusercontent.com/veniceprojectcenter/VPC_Cartography/319cba7b883454ee3f07c32db59cd1264f27d479/data/placements.csv',
    bi('1500 woodcut: the bell towers of Burano (VPC 1231) and a tower beside TORCELLO (VPC 1229)', 'Xilografia del 1500: i campanili di Burano (VPC 1231) e una torre accanto a TORCELLO (VPC 1229)')),
  cathedral: source('bt-osm-torcello-cathedral', 'OpenStreetMap · Santa Maria Assunta, Torcello (way 132937433)', 'OpenStreetMap',
    'https://www.openstreetmap.org/way/132937433', bi('Standing outline', 'Sagoma attuale'), osm),
  tower: source('bt-osm-torcello-campanile', 'OpenStreetMap · bell tower, Torcello (way 176657543)', 'OpenStreetMap',
    'https://www.openstreetmap.org/way/176657543', bi('Standing outline', 'Sagoma attuale'), osm),
  fosca: source('bt-osm-santa-fosca', 'OpenStreetMap · Santa Fosca, Torcello (way 175718783)', 'OpenStreetMap',
    'https://www.openstreetmap.org/way/175718783', bi('Standing outline', 'Sagoma attuale'), osm),
  cathedralRecord: source('bt-torcello-cathedral-iccd', 'Catalogo generale dei beni culturali · Santa Maria Assunta, Torcello (0500267157)',
    'Ministero della cultura', 'https://catalogo.beniculturali.it/detail/ArchitecturalOrLandscapeHeritage/0500267157',
    bi('Three-aisled basilica, raised central front, two-pitched roof of curved tiles', 'Basilica a tre navate, facciata centrale sopraelevata, tetto a due falde in coppi')),
  towerRecord: source('bt-torcello-campanile-iccd', 'Catalogo generale dei beni culturali · campanile, Torcello (CRV-A_0001706)',
    'Regione Veneto', 'https://catalogo.beniculturali.it/detail/Veneto/ArchitecturalOrLandscapeHeritage/CRV-A_0001706',
    bi('Eleventh-century tower with four-light openings and a pavilion roof of curved tiles', 'Torre dell’XI secolo con quadrifore e copertura a padiglione in coppi')),
  foscaRecord: source('bt-santa-fosca-iccd', 'Catalogo generale dei beni culturali · Santa Fosca, Torcello (0500267161)', 'Ministero della cultura',
    'https://catalogo.beniculturali.it/detail/ArchitecturalOrLandscapeHeritage/0500267161',
    bi('Greek-cross plan, pentagonal apse, portico on five sides, curved tiles', 'Pianta a croce greca, abside pentagonale, portico su cinque lati, coppi')),
  towerPhoto: source('bt-torcello-campanile-2016', 'José Luiz · Campanile, Santa Maria Assunta (Torcello), 14 September 2016', 'Wikimedia Commons',
    'https://commons.wikimedia.org/wiki/File:Campanile_-_Santa_Maria_Assunta_(Torcello)_-_Venice_2016.jpg',
    bi('Photograph, 14 September 2016: the low four-sided roof', 'Fotografia, 14 settembre 2016: il basso tetto a quattro falde'),
    bi('CC BY-SA 4.0', 'CC BY-SA 4.0')),
  foscaPhoto: source('bt-santa-fosca-monti-1977', 'Paolo Monti · Servizio fotografico (Venezia, 1977), BEIC 6358102', 'Wikimedia Commons',
    'https://commons.wikimedia.org/wiki/File:Paolo_Monti_-_Servizio_fotografico_(Venezia,_1977)_-_BEIC_6358102.jpg',
    bi('Photograph, 1977: the drum with its low conical roof', 'Fotografia, 1977: il tamburo con il basso tetto conico'), bi('CC BY-SA 4.0', 'CC BY-SA 4.0')),
  ruskin: source('bt-ruskin-torcello-1853', 'Ruskin · The Stones of Venice, vol. II (1853), ch. 2, p. 18', 'Lancaster University',
    'https://www.lancaster.ac.uk/fass/ruskin/eSoV/texts/vol10/vol10p18.html',
    bi('Written in Venice in 1851–1852: the cathedral’s long ridge and lateral slopes, Santa Fosca’s flat red roof', 'Scritto a Venezia nel 1851–1852: il lungo colmo e le falde laterali della cattedrale, il basso tetto rosso di Santa Fosca')),
  molmentiTorcello: source('bt-molmenti-torcello-1904', 'Molmenti and Mantovani · Le isole della laguna veneta (1904), Torcello', 'Internet Archive',
    'https://archive.org/details/leisoledellalagu08molmuoft/page/n132/mode/2up',
    bi('1904: the Archivio, the Consiglio, the cathedral and Santa Fosca on the one square', '1904: l’Archivio, il Consiglio, la cattedrale e Santa Fosca sull’unica piazza')),
  church: source('bt-osm-san-martino', 'OpenStreetMap · San Martino, Burano (way 176657474)', 'OpenStreetMap',
    'https://www.openstreetmap.org/way/176657474', bi('Standing outline', 'Sagoma attuale'), osm),
  churchHistory: source('bt-san-martino-wikipedia', 'Wikipedia · Chiesa di San Martino (Venezia, Burano)', 'Wikipedia',
    'https://it.wikipedia.org/wiki/Chiesa_di_San_Martino_(Venezia,_Burano)',
    bi('Rebuilt in the 16th century, reconsecrated 1645; the tower 1703–1714, by Andrea Tirali', 'Ricostruita nel XVI secolo, riconsacrata nel 1645; il campanile 1703–1714, di Andrea Tirali'),
    bi('CC BY-SA 4.0', 'CC BY-SA 4.0')),
  towerOutline: source('bt-osm-san-martino-tower', 'OpenStreetMap · San Martino bell tower, Burano (way 176657615)', 'OpenStreetMap',
    'https://www.openstreetmap.org/way/176657615', bi('Standing outline', 'Sagoma attuale'), osm),
  towerCatalogue: source('bt-san-martino-tower-iccd', 'Catalogo generale dei beni culturali · campanile di San Martino, Burano (0500242651)',
    'Ministero della cultura', 'https://w3id.org/arco/resource/ArchitecturalOrLandscapeHeritage/0500242651',
    bi('Construction about the first half of the 17th century, restoration 1703–1714 (after De Biasi 1994, p. 119)',
      'Costruzione nella prima metà circa del Seicento, restauro 1703–1714 (da De Biasi 1994, p. 119)')),
  report: source('bt-patriarcato-2023', 'Lionello and Romaro · San Martino bell tower, Burano, proposal card 249 (2023)', 'Patriarcato di Venezia',
    'https://www.patriarcatovenezia.it/ufficio-amministrativo/wp-content/uploads/sites/8/2023/08/scheda-di-proposta-progettuale-249.pdf',
    bi('Technical report with the survey card from Lionello’s study of the Venetian campanili (2011); the lean’s measurement is undated', 'Relazione tecnica con la scheda di rilievo dallo studio di Lionello sui campanili veneziani (2011); la misura dello strapiombo non è datata')),
  marra: source('bt-marra-1970', 'Marra · Il rafforzamento statico del Campanile di Burano (1970)', 'Associazione Geotecnica Italiana',
    'https://associazionegeotecnica.it/wp-content/uploads/2011/04/rig_1971_4_255.pdf',
    bi('Rivista Italiana di Geotecnica 1970, no. 4: a 16th-century tower about 53 m high; works of 1964–1965', 'Rivista Italiana di Geotecnica 1970, n. 4: torre del XVI secolo alta circa 53 m; lavori del 1964–1965')),
  photo1904: source('bt-burano-rio-1904', 'Burano · Rio di Mezzo, in Le isole della laguna veneta (1904)', 'Wikimedia Commons',
    'https://commons.wikimedia.org/wiki/File:Le_isole_della_laguna_veneta_(1904)_(14595969277).jpg',
    bi('Photograph published 1904: San Martino’s tower visibly leaning', 'Fotografia pubblicata nel 1904: il campanile di San Martino visibilmente pendente'),
    bi('No known copyright restrictions', 'Nessuna restrizione nota di copyright')),
}

/** @param {string} grades six letters in the order position, footprint, height, roof, appearance, date */
function record(id, form, grades, notes, sourceIds) {
  const attributes = Object.fromEntries(['position', 'footprint', 'height', 'roof', 'appearance', 'date'].map((attribute, index) =>
    [attribute, { grade: grades[index], sourceIds: sourceIds[attribute], note: notes[attribute] }]))
  return { id, area: 'burano-torcello', state: 'present', form, note: notes.date, attributes,
    sourceIds: [...new Set(Object.values(sourceIds).flat())], events: [] }
}

const carried = (en, it) => bi(`${en} The c. 1346 model carries forward unchanged: no dated source records a change of its form.`,
  `${it} Il modello del 1346 circa è riportato invariato: nessuna fonte datata registra un cambiamento della sua forma.`)

/** The evidence record of a Burano–Torcello detailed site in an edition, or undefined where the edition draws none. */
export function buranoTorcelloEvidence(eraId, id) {
  const states = siteStates(eraId)
  const state = states[id]
  if (!state || state === 'label') return undefined
  const today = eraId === 'today'
  const year = { '1500': 1500, c1600: 1600, c1729: 1729, '1846': 1846, c1863: 1863, c1886: 1886, '1913': 1913, '1997': 1997, today: 2026 }[eraId]
  if (torcelloIds.includes(id)) {
    const own = { [torcelloCathedralId]: [sources.cathedral, sources.cathedralRecord], [torcelloBellTowerId]: [sources.tower, sources.towerRecord, sources.towerPhoto],
      [santaFoscaId]: [sources.fosca, sources.foscaRecord, sources.foscaPhoto] }[id]
    const outline = own[0]
    const form = { [torcelloCathedralId]: bi('Torcello · Santa Maria Assunta', 'Torcello · Santa Maria Assunta'),
      [torcelloBellTowerId]: bi('Torcello · Cathedral bell tower', 'Torcello · Campanile della cattedrale'),
      [santaFoscaId]: bi('Torcello · Santa Fosca', 'Torcello · Santa Fosca') }[id]
    const shape = {
      [torcelloCathedralId]: carried('Nave and aisles on the standing outline: walls to 14 m eaves under a 22° gable, the aisles lean-to roofs from 10.5 m. The heritage record describes a three-aisled basilica with a raised central front and a two-pitched roof of curved tiles. Pitches and heights are inferred, not measured.',
        'Navata e navatelle sulla sagoma attuale: muri fino alla gronda di 14 m sotto un tetto a due falde di 22°, le navatelle a una falda dalla gronda di 10,5 m. La scheda descrive una basilica a tre navate con facciata centrale sopraelevata e tetto a due falde in coppi. Pendenze e altezze sono dedotte, non misurate.'),
      [torcelloBellTowerId]: carried('A square brick shaft to 55 m eaves under a four-sided roof at 22°. No measured height of the tower is registered, so the 55 m of the c. 1346 model is approximate. The regional record describes a bell chamber with four-light openings on each side and a pavilion roof of curved tiles, which the 2016 photograph shows.',
        'Una canna quadrata in mattoni fino alla gronda di 55 m sotto un tetto a quattro falde di 22°. Non è registrata alcuna misura dell’altezza della torre, perciò i 55 m del modello del 1346 circa sono indicativi. La scheda regionale descrive una cella campanaria a quadrifore su ogni lato e una copertura a padiglione in coppi, che la fotografia del 2016 mostra.'),
      [santaFoscaId]: carried('The standing outline under one 22° gable from 9 m eaves, with a drum about a fifth of the plan’s width rising 2 m above the ridge under a cone at the same pitch. The heritage record gives the Greek-cross plan and the portico; Paolo Monti’s 1977 photograph shows the drum and its low conical roof. The separate roofs of the arms and the portico are not modelled, and the proportions are schematic.',
        'La sagoma attuale sotto un unico tetto a due falde di 22° dalla gronda di 9 m, con un tamburo di circa un quinto della larghezza della pianta che sale 2 m sopra il colmo sotto un cono della stessa pendenza. La scheda dà la pianta a croce greca e il portico; la fotografia di Paolo Monti del 1977 mostra il tamburo e il suo basso tetto conico. I tetti distinti dei bracci e del portico non sono modellati e le proporzioni sono schematiche.'),
    }[id]
    const roofs = eraId === '1846' || eraId === 'c1863'
      ? bi(' Ruskin, in Venice in 1851–1852, saw the cathedral’s long central ridge with lateral slopes and Santa Fosca’s flat red roof with rayed tiling: a written description, C.',
        ' Ruskin, a Venezia nel 1851–1852, vide il lungo colmo centrale della cattedrale con le falde laterali e il basso tetto rosso di Santa Fosca a coppi raggiati: una descrizione scritta, C.')
      : bi('', '')
    const woodcutTower = eraId === '1500' && id === torcelloBellTowerId
    const roofPhoto = today && id === torcelloBellTowerId
    const notes = {
      position: bi('The standing outline from OpenStreetMap, carried back as the c. 1346 model does.', 'La sagoma attuale da OpenStreetMap, riportata indietro come nel modello del 1346 circa.'),
      footprint: today ? bi('The standing outline from OpenStreetMap, mapped, not surveyed.', 'La sagoma attuale da OpenStreetMap, cartografata, non rilevata.')
        : bi('The standing outline carried back: no dated plan of the group is registered.', 'La sagoma attuale riportata indietro: non è registrata alcuna pianta datata del complesso.'),
      height: shape,
      roof: bi(shape.en + roofs.en + (roofPhoto ? ' The 2016 photograph shows the standing roof.' : ''), shape.it + roofs.it + (roofPhoto ? ' La fotografia del 2016 mostra il tetto attuale.' : '')),
      appearance: bi('Brick walls under curved tiles. The 2016 photograph of the bell tower and Paolo Monti’s 1977 photograph of Santa Fosca show the brick fabric of the standing group, and the cathedral’s is inferred from them; the heritage records give the curved tiles (C).',
        'Muri in mattoni sotto coppi. La fotografia del campanile del 2016 e quella di Santa Fosca di Paolo Monti del 1977 mostrano la muratura in mattoni del complesso conservato, e quella della cattedrale ne è dedotta; le schede dei beni danno i coppi (C).'),
      date: woodcutTower
        ? bi('The woodcut draws a tower beside its TORCELLO inscription (VPC 1229): the depicted tower’s presence in 1500 is B. That it is the cathedral’s bell tower is inferred, so the modelled tower’s date is C.',
          'La xilografia disegna una torre accanto alla scritta TORCELLO (VPC 1229): la presenza della torre raffigurata nel 1500 vale B. Che sia il campanile della cattedrale è dedotto, perciò la data della torre modellata vale C.')
        : bi(`The building stands from its medieval rebuilding to Today; no source registered here depicts it at ${year === 2026 ? 'the present date' : `the date of this edition, ${year}`}, so its state is carried (C).`,
          `L’edificio sta in piedi dalla ricostruzione medievale a oggi; nessuna fonte registrata qui lo raffigura ${year === 2026 ? 'alla data attuale' : `alla data di questa edizione, ${year}`}, perciò il suo stato è riportato (C).`),
    }
    const dated = eraId === '1846' || eraId === 'c1863' ? [sources.ruskin] : eraId === '1913' ? [sources.molmentiTorcello] : []
    return record(id, form, `C${today ? 'B' : 'C'}C${roofPhoto ? 'B' : 'C'}CC`, notes, {
      position: [outline], footprint: [outline], height: own, roof: [...own, ...dated],
      appearance: [...own.slice(1), sources.towerPhoto, sources.foscaPhoto],
      date: woodcutTower ? [sources.woodcut] : [...own, ...dated],
    })
  }
  if (id === sanMartinoId) {
    const footprint = today ? 'B' : 'C'
    const notes = {
      position: bi('The church’s surveyed footprint (Edifici del Veneto), which OpenStreetMap way 176657474 matches.', 'L’impronta rilevata della chiesa (Edifici del Veneto), cui corrisponde l’elemento OpenStreetMap 176657474.'),
      footprint: today ? bi('The surveyed footprint, updated 2010.', 'L’impronta rilevata, aggiornata al 2010.')
        : bi('The standing church is the one rebuilt in the late 16th century and reconsecrated in 1645, so its surveyed footprint is carried back to this edition.', 'La chiesa attuale è quella ricostruita alla fine del XVI secolo e riconsacrata nel 1645, perciò la sua impronta rilevata è riportata a questa edizione.'),
      height: bi('Latin cross with three naves and a transept under an unfinished gabled front with a higher centre. The model takes the middle half of the plan as the nave, with walls to 14 m eaves and a 22° gable, and lean-to aisles from 10.5 m, as on the Torcello cathedral model of a plan of similar size. No measured height is registered: inferred (C).',
        'Croce latina a tre navate con transetto, dietro una facciata a capanna incompiuta con la parte centrale più alta. Il modello assegna alla navata centrale la metà mediana della pianta, con muri fino alla gronda di 14 m e un tetto a due falde di 22°, e navatelle a una falda dalla gronda di 10,5 m, come nel modello della cattedrale di Torcello, di pianta simile. Non è registrata alcuna altezza misurata: dedotta (C).'),
      roof: bi('A tiled gable over the nave and lean-to roofs over the aisles, at the atlas pitch of 22°: the higher centre of the front implies a raised nave (C).', 'Un tetto a due falde in coppi sulla navata e tetti a una falda sulle navatelle, alla pendenza di 22° dell’atlante: la parte centrale più alta della facciata indica una navata rialzata (C).'),
      appearance: bi('Brick walls under curved tiles, inferred: the church’s gabled front is recorded as unfinished and the tower beside it is brick (2023 report); the fabric is not observed (C).',
        'Muri in mattoni sotto coppi, per deduzione: la facciata a capanna della chiesa è registrata come incompiuta e il campanile accanto è in mattoni (relazione del 2023); la tessitura non è osservata (C).'),
      date: bi('Rebuilt in the 16th century and reconsecrated in 1645 (Wikipedia); the 2023 report calls the standing church late 16th-century. The edition follows the rebuilding.',
        'Ricostruita nel XVI secolo e riconsacrata nel 1645 (Wikipedia); la relazione del 2023 dice la chiesa attuale della fine del Cinquecento. L’edizione segue la ricostruzione.'),
    }
    return record(id, bi('Burano · San Martino', 'Burano · San Martino'), `C${footprint}CCCC`, notes, {
      position: ['veneto-edifici-2010', sources.church], footprint: ['veneto-edifici-2010', sources.church], height: [sources.churchHistory, sources.report],
      roof: [sources.churchHistory, sources.report], appearance: [sources.report], date: [sources.churchHistory, sources.report],
    })
  }
  if (id === santaCaterinaTowerId) return santaCaterinaRecord(eraId, state, today)
  if (id !== sanMartinoTowerId) return undefined
  const earlier = state === 'earlier-tower'
  const leaning = state.startsWith('leaning')
  const finial = state.endsWith('-angel') ? 'angel' : state.endsWith('-cross') ? 'cross' : ''
  const readings = bi('The heritage catalogue (ICCD 0500242651) dates the standing tower’s construction to about the first half of the 17th century and its restoration to 1703–1714, the years Wikipedia gives with an attribution to Andrea Tirali; the 2023 report calls the tower 18th-century and Marra (1970) 16th-century.',
    'Il catalogo dei beni culturali (ICCD 0500242651) data la costruzione del campanile attuale alla prima metà circa del Seicento e il restauro al 1703–1714, gli anni che Wikipedia indica attribuendolo ad Andrea Tirali; la relazione del 2023 lo dice settecentesco e Marra (1970) cinquecentesco.')
  const lean = leaning
    ? bi(`The tower leans as the survey card measures it: 1.699 m to the south over 26.44 m (tangent 0.0643) and 0.027 m to the west over 26.22 m, carried over its full height, so its top stands about ${(sanMartinoTower.height * sanMartinoLean.south).toFixed(1)} m south of its foot. The measurement is undated and Marra records no movement after the works of 1964–1965, so it serves 1997 and Today at C.${eraId === '1913' ? ' The photograph published in 1904 shows the lean (B for 1904); the lean worsened from the early 20th century, so carrying the later measurement to 1913 may overstate it (C).' : ''}`,
      `Il campanile pende come misura la scheda di rilievo: 1,699 m verso sud su 26,44 m (tangente 0,0643) e 0,027 m verso ovest su 26,22 m, applicati a tutta l’altezza, perciò la cima sta circa ${(sanMartinoTower.height * sanMartinoLean.south).toFixed(1).replace('.', ',')} m a sud del piede. La misura non è datata e Marra non registra movimenti dopo i lavori del 1964–1965, perciò vale per il 1997 e per oggi con grado C.${eraId === '1913' ? ' La fotografia pubblicata nel 1904 mostra la pendenza (B per il 1904); la pendenza peggiorò dall’inizio del Novecento, perciò riportare la misura successiva al 1913 può esagerarla (C).' : ''}`)
    : bi('Marra (1970) records settlement from the time of building, an axis kinked by attempts to straighten it and no worsening until the early 20th century. The lean before 1904 is unmeasured, so the model stands the tower plumb (C).',
      'Marra (1970) registra cedimenti fin dalla costruzione, un asse spezzato dai tentativi di raddrizzarlo e nessun peggioramento fino all’inizio del Novecento. La pendenza prima del 1904 non è misurata, perciò il modello disegna la torre a piombo (C).')
  const finialNote = finial === 'angel'
    ? bi(' A bronze angel crowned the spire until the storm of 25 September 1867 (2023 report).', ' Un angelo di bronzo coronava la cuspide fino all’uragano del 25 settembre 1867 (relazione del 2023).')
    : finial === 'cross'
      ? bi(' The iron cross replaced the angel after the storm of 25 September 1867 (2023 report).', ' La croce di ferro sostituì l’angelo dopo l’uragano del 25 settembre 1867 (relazione del 2023).')
      : bi(' When the angel was set on the spire is not recorded, so no finial is drawn before 1846.', ' Non è registrato quando l’angelo fu posto sulla cuspide, perciò prima del 1846 non si disegna alcun coronamento.')
  const notes = earlier ? {
    position: bi('The earlier tower’s site is not known; the model stands it on the present tower’s site (C).', 'Il sito della torre precedente non è noto; il modello la pone sul sito della torre attuale (C).'),
    footprint: bi('The present tower’s 6.2 m base, assumed for its predecessor (C).', 'La base di 6,2 m della torre attuale, ipotizzata per la precedente (C).'),
    height: bi('The woodcut draws the tower at the horizon, where it cannot be measured. The model gives it the proportion of the atlas’s medieval lagoon tower, the Torcello campanile model of 55 m on 8.5 m, on the 6.2 m base: 40 m to the eaves (C).',
      'La xilografia disegna la torre all’orizzonte, dove non si può misurare. Il modello le dà la proporzione del campanile medievale lagunare dell’atlante, il modello del campanile di Torcello di 55 m su 8,5 m, sulla base di 6,2 m: 40 m alla gronda (C).'),
    roof: bi('A tiled pavilion roof at 22°, the form the regional record gives the Torcello campanile, the lagoon’s surviving medieval tower (C).', 'Un tetto a padiglione in coppi di 22°, la forma che la scheda regionale dà al campanile di Torcello, la torre medievale superstite della laguna (C).'),
    appearance: bi('Brick, as the lagoon’s medieval towers (C).', 'Mattoni, come le torri medievali della laguna (C).'),
    date: eraId === 'c1600'
      ? bi(`The woodcut shows a bell tower at Burano on the horizon in 1500 (VPC 1231), carried forward to c. 1600 (C). ${readings.en} On the catalogue’s dates the standing tower may postdate 1600; if Marra is right, it stood by then.`,
        `La xilografia mostra un campanile a Burano all’orizzonte nel 1500 (VPC 1231), riportato al 1600 circa (C). ${readings.it} Secondo le date del catalogo il campanile attuale può essere posteriore al 1600; se Marra ha ragione, esisteva già.`)
      : bi(`The woodcut shows a bell tower at Burano on the horizon (VPC 1231): its presence in 1500 is depicted (B). It is the predecessor of the present tower. ${readings.en}`,
        `La xilografia mostra un campanile a Burano all’orizzonte (VPC 1231): la presenza nel 1500 è raffigurata (B). È il predecessore della torre attuale. ${readings.it}`),
  } : {
    position: bi('The centre of OpenStreetMap way 176657615 joined with the regional survey footprint it overlaps; the 2023 report finds its coordinates match the OpenStreetMap tower.', 'Il centro dell’elemento OpenStreetMap 176657615 unito all’impronta del rilievo regionale che sovrappone; la relazione del 2023 trova che le sue coordinate coincidono con la torre di OpenStreetMap.'),
    footprint: bi('A square of the report’s 6.20 m base on the faces of the mapped outline, with the rusticated base 0.2 m proud.', 'Un quadrato della base di 6,20 m della relazione sui lati della sagoma cartografata, con il basamento bugnato sporgente di 0,2 m.'),
    height: bi(`53 m in all, from the 2023 report and Marra (1970); not checked against a surface model, which does not cover Burano (C). ${lean.en}`,
      `53 m in tutto, dalla relazione del 2023 e da Marra (1970); non verificati su un modello delle superfici, che non copre Burano (C). ${lean.it}`),
    roof: bi(`A rusticated base about 3 m high, a shaft with pilasters, a bell chamber with two round-arched openings on each side under Istrian stone pediments and a brick spire (2023 report). The spire’s eight sides and the proportions of each stage are inferred (C).${finialNote.en}`,
      `Un basamento bugnato alto circa 3 m, una canna con lesene, una cella campanaria con due aperture a tutto sesto per lato sotto timpani in pietra d’Istria e una cuspide in mattoni (relazione del 2023). Gli otto lati della cuspide e le proporzioni di ogni ordine sono dedotti (C).${finialNote.it}`),
    appearance: bi('Brick with Istrian stone trim, as the 2023 report describes the tower.', 'Mattoni con finiture in pietra d’Istria, come la relazione del 2023 descrive la torre.'),
    date: bi(`${readings.en} On the catalogue’s dates it stood by c. 1729 (C).`, `${readings.it} Secondo le date del catalogo esisteva entro il 1729 circa (C).`),
  }
  const dated = eraId === '1913' ? [sources.photo1904] : []
  return record(id, bi('Burano · San Martino bell tower', 'Burano · Campanile di San Martino'), `CCCCC${earlier && eraId === '1500' ? 'B' : 'C'}`, notes, earlier ? {
    position: [sources.towerOutline], footprint: [sources.report], height: [sources.woodcut], roof: [sources.towerRecord], appearance: [sources.woodcut],
    date: [sources.woodcut, sources.towerCatalogue, sources.churchHistory, sources.report, sources.marra],
  } : {
    position: [sources.towerOutline, 'veneto-edifici-2010', sources.report], footprint: [sources.report, sources.towerOutline],
    height: [sources.report, sources.marra, ...dated], roof: [sources.report], appearance: [sources.report],
    date: [sources.towerCatalogue, sources.churchHistory, sources.report, sources.marra],
  })
}

/** Santa Caterina's bell tower at Mazzorbo, which the woodcut draws in 1500 (VPC 1228). */
function santaCaterinaRecord(eraId, state, today) {
  const dome = state === 'dome'
  const woodcut = eraId === '1500'
  const { side, church, widths: w } = santaCaterinaTower
  const t = santaCaterinaTower
  const it = (/** @type {number} */ value) => String(value).replace('.', ',')
  const notes = {
    position: bi('The OpenStreetMap outline of the standing tower, carried back: the woodcut and the 1779 view place it beside the church, as it stands.',
      'La sagoma OpenStreetMap della torre attuale, riportata indietro: la xilografia e la veduta del 1779 la collocano accanto alla chiesa, come oggi.'),
    footprint: bi('The mapped outline, about 3.9 × 4.5 m, drawn as a 4.2 m square on its faces. The church’s surveyed footprint takes in the tower, which is cut from it.',
      'La sagoma cartografata, di circa 3,9 × 4,5 m, disegnata come un quadrato di 4,2 m sui suoi lati. L’impronta rilevata della chiesa comprende la torre, che ne è tolta.'),
    height: bi(`No measured height is registered. The Tironi–Sandi view of about 1779 hides the tower’s base behind the church and shows it above the church’s eaves, measured in widths of the shaft: the bell chamber’s cornice ${w.cornice} widths above the eaves, the dome’s top ${w.dome} and the cross’s top ${w.cross}. On the ${side} m side and the church wall’s ${church} m eaves that gives ${church} + ${w.cornice} × ${side} = ${t.cornice} m to the cornice${dome ? `, ${t.dome} m to the dome’s top and ${t.cross} m to the cross` : ''}. Inferred (C).`,
      `Non è registrata alcuna altezza misurata. La veduta Tironi–Sandi del 1779 circa nasconde la base della torre dietro la chiesa e la mostra sopra la gronda della chiesa, misurata in larghezze della canna: la cornice della cella ${it(w.cornice)} larghezze sopra la gronda, la sommità della cupola ${it(w.dome)} e quella della croce ${it(w.cross)}. Sul lato di ${it(side)} m e sulla gronda di ${it(church)} m del muro della chiesa ciò dà ${it(church)} + ${it(w.cornice)} × ${it(side)} = ${it(t.cornice)} m alla cornice${dome ? `, ${it(t.dome)} m alla sommità della cupola e ${it(t.cross)} m alla croce` : ''}. Dedotta (C).`),
    roof: dome
      ? bi('The domed belfry of the c. 1779 view, carried forward to this edition (C): a cornice with small pediments, an eight-sided drum, a ribbed dome, a lantern and a cross. The woodcut gives the tower a pyramid top in 1500, so the change came between the two depictions, at a date not known; Wikipedia’s restoration of 1762 does not date it. The covering is not recorded.',
        'La cella a cupola della veduta del 1779 circa, riportata a questa edizione (C): una cornice con piccoli timpani, un tamburo a otto lati, una cupola costolonata, una lanterna e una croce. La xilografia dà alla torre una cima a piramide nel 1500, perciò il cambiamento avvenne fra le due raffigurazioni, in una data ignota; il restauro del 1762 citato da Wikipedia non la data. Il manto non è documentato.')
      : bi('The pyramid top the woodcut gives the tower in 1500, drawn as the tiled pavilion roof of the lagoon’s medieval towers, the form the regional record gives the Torcello campanile (C). The domed belfry of the c. 1779 view replaced it at a date not known, so this edition keeps the earlier top.',
        'La cima a piramide che la xilografia dà alla torre nel 1500, disegnata con il tetto a padiglione in coppi delle torri medievali della laguna, la forma che la scheda regionale dà al campanile di Torcello (C). La cella a cupola della veduta del 1779 circa la sostituì in una data ignota, perciò questa edizione mantiene la cima precedente.'),
    appearance: bi('Brick with stone trim, as the lagoon’s medieval towers; the 1779 view shows the fabric only in line (C).', 'Mattoni con finiture in pietra, come le torri medievali della laguna; la veduta del 1779 mostra la muratura solo a tratto (C).'),
    date: woodcut
      ? bi('The woodcut draws the bell tower of Santa Caterina at Mazzorbo on the horizon, which the label register names (VPC 1228): its presence in 1500 is depicted (B). A bell dated 1318 hangs in it.',
        'La xilografia disegna all’orizzonte il campanile di Santa Caterina a Mazzorbo, che il registro delle etichette nomina (VPC 1228): la presenza nel 1500 è raffigurata (B). Vi è appesa una campana datata 1318.')
      : bi(`The tower, of unknown date, stood beside the church rebuilt in 1283–1291 and was restored in 1762 (Wikipedia); it stands today. Its state at this edition is carried from ${dome ? 'the c. 1779 view' : 'the woodcut of 1500'} (C).`,
        `La torre, di data ignota, stava accanto alla chiesa ricostruita nel 1283–1291 e fu restaurata nel 1762 (Wikipedia); è tuttora in piedi. Il suo stato in questa edizione è riportato ${dome ? 'dalla veduta del 1779 circa' : 'dalla xilografia del 1500'} (C).`),
  }
  return record(santaCaterinaTowerId, bi('Mazzorbo · Santa Caterina bell tower', 'Mazzorbo · Campanile di Santa Caterina'),
    `C${today ? 'B' : 'C'}CCC${woodcut ? 'B' : 'C'}`, notes, {
      position: [sources.caterinaTower, ...(woodcut ? [sources.woodcut] : [sources.tironiMazzorbo])], footprint: [sources.caterinaTower],
      height: [sources.tironiMazzorbo, sources.caterinaTower], roof: dome ? [sources.tironiMazzorbo, sources.caterinaHistory] : [sources.woodcut, sources.towerRecord],
      appearance: [sources.tironiMazzorbo], date: woodcut ? [sources.woodcut, sources.caterinaHistory] : [sources.caterinaHistory],
    })
}
