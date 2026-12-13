import places from '../research/data/places.json' with { type: 'json' }
import { addReference, bilingual as bi, evidenceSources } from './evidence-sources.js'
import { eventSourceIds, eventStatus } from './event-citations.js'
import './landmark-references.js'

const civil = (area, forms, gap) => ({ area, forms, gap })
const form = (first, state, en, it, grades, extra = [], modeledForm = first) => ({ first, state, label: bi(en, it), grades, extra, modeledForm })

addReference('carpaccio-rialto', 'Miracolo della reliquia della Santa Croce al ponte di Rialto', 'Gallerie dell’Accademia di Venezia · cat. 566',
  'https://www.gallerieaccademia.it/miracolo-della-reliquia-della-croce-al-ponte-di-rialto', {
    depiction: bi('1496 · Vittore Carpaccio', '1496 · Vittore Carpaccio'),
    limits: bi('The boarded shop range and piles are visible in perspective. Stall depth, structural spacing and deck height are estimated.', 'La prospettiva mostra le botteghe rivestite di tavole e le palificate. Profondità delle botteghe, interassi e altezza del piano di calpestio sono stimati.'),
  })

addReference('scalzi-iron-photo', 'Ponte degli Scalzi · Neville’s bridge', 'Wikimedia Commons',
  'https://commons.wikimedia.org/wiki/File:Scalzi_Neville_1858.jpg', {
    acquisition: 'inspected', limits: bi('The photograph shows a flat lattice-sided span, masonry supports and stairs. The exposure date and structural dimensions are uncertain.', 'La fotografia mostra una campata rettilinea con fiancate a traliccio, sostegni in muratura e scale. Data dello scatto e dimensioni strutturali incerte.'),
  })
addReference('scalzi-both-bridges', 'I due ponti degli Scalzi', 'Wikimedia Commons',
  'https://commons.wikimedia.org/wiki/File:Scalzi_1934.jpg', {
    acquisition: 'inspected', depiction: bi('Both crossings in 1934', 'Entrambi gli attraversamenti nel 1934'),
    limits: bi('The iron bridge is on the station side of the stone replacement. The oblique view gives a relative position, with the exact offset and landing coordinates estimated.', 'Il ponte in ferro è sul lato della stazione rispetto al ponte in pietra. La veduta obliqua documenta la posizione relativa. Distanza esatta e coordinate degli approdi sono stimate.'),
  })
addReference('scalzi-stone-span', 'Arch bridges: Design, construction, perception', 'Università di Trento',
  'https://hdl.handle.net/11572/367845', {
    acquisition: 'inspected', record: 'Stefania Palaoro · p. 130, fig. 3.45c',
    limits: bi('The caption gives a 40 m span. The model estimates the arch rise, section and heights above the waterline.', 'La didascalia indica una luce di 40 m. Freccia, sezione e quote sopra il livello dell’acqua sono stimate nel modello.'),
  })
addReference('scalzi-stone-photo', 'Ponte degli Scalzi · balaustra e gradini', 'Wikimedia Commons',
  'https://commons.wikimedia.org/wiki/File:Ponte_degli_Scalzi_Venezia_07_2017_4297.jpg', {
    acquisition: 'inspected', depiction: bi('2017', '2017'),
    limits: bi('Shows the Istrian-stone arch, open balustrade and widened quay stairs. The model simplifies the masonry joints, balusters and lower steps.', 'Mostra l’arcata in pietra d’Istria, la balaustra traforata e le scale allargate in riva. Il modello semplifica giunti della pietra, balaustri e gradini inferiori.'),
  })

export const campanile1886Photo = addReference('campanile-hallwyl-107357',
  'Venezia. Piazza S. Marco · 107357', 'Hallwylska museet', 'https://commons.wikimedia.org/?curid=53761611', {
    acquisition: 'inspected', record: '107357', depiction: bi('Album dated 1883', 'Album datato 1883'),
    limits: bi('The view from the west end of the Piazza shows four openings on the broad belfry face, its cornices, a framed attic and the spire silhouette. The exact exposure date remains open.',
      'La veduta dall’estremità occidentale della Piazza mostra quattro aperture sulla faccia verso la Piazza della cella campanaria, i suoi cornicioni, l’attico incorniciato e il profilo della cuspide. Resta incerta la data esatta dello scatto.'),
  })

export const campanile1886Note = bi(
  'The Hallwyl album dated 1883 shows four belfry arches on the face toward the west end of the Piazza, above the brick shaft and below the framed attic and spire. The Procuratoria dates the replacement angel on the old tower to 1822, before the 1902 collapse. The model simplifies the attic relief and uses an illustrative lead shader. The other faces, exact shaft and spire dimensions, and period finishes remain unresolved.',
  'L’album Hallwyl datato 1883 mostra quattro archi della cella campanaria sul lato verso l’estremità occidentale della Piazza, sopra la canna in laterizio e sotto l’attico incorniciato e la cuspide. La Procuratoria data al 1822 la sostituzione dell’angelo sulla torre crollata nel 1902. Il modello semplifica il rilievo dell’attico e usa una resa grafica indicativa del piombo. Restano da verificare gli altri lati, le misure esatte della canna e della cuspide e le finiture dell’epoca.')

// Measured records and dated readings behind the detailed-site grades.
addReference('campanile-donghi-1913', 'La ricostruzione del Campanile di S. Marco a Venezia · fig. 15', 'Daniele Donghi · Giornale del Genio Civile',
  'https://elparondecasa.net/wp-content/uploads/2021/06/daniele-donghi-campanile-di-san-marco-el-paron-de-casa-venezia1600-download-pdf.pdf', {
    record: 'p. 340, fig. 15', publication: bi('30 June 1913', '30 giugno 1913'), acquisition: 'inspected',
    limits: bi('The dimensioned section of the rebuilt tower gives 1.35 m for the stepped base, 53.80 m for the brick shaft, 8.835 m for the belfry, 9.83 m for the attic, 20.65 m for the spire, 1.91 m for the finial and 3.685 m for the angel, 100.06 m in all.',
      'La sezione quotata del campanile ricostruito indica 1,35 m per la base a gradoni, 53,80 m per la canna in laterizio, 8,835 m per la cella campanaria, 9,83 m per il dado, 20,65 m per la cuspide, 1,91 m per l’acroterio e 3,685 m per l’angelo, 100,06 m in tutto.'),
  })
addReference('salute-diedo-full-section', 'Spaccato per lungo del Tempio di S. Maria della Salute · tav. 213', 'Diedo · Getty Research Institute',
  'https://archive.org/details/gri_33125014244046/page/n298/mode/1up', {
    publication: bi('1858', '1858'), acquisition: 'inspected',
    limits: bi('The longitudinal section marks 168 Venetian feet, about 58.4 m, from its base line to the top of the lantern cap. The model reaches that level at 58.0 m.',
      'La sezione longitudinale indica 168 piedi veneti, circa 58,4 m, dalla linea di base alla sommità del cupolino della lanterna. Il modello raggiunge quella quota a 58,0 m.'),
  })
addReference('salute-trinita-history', 'Chiesa e Monastero della Santissima Trinità', 'Conoscere Venezia',
  'https://www.conoscerevenezia.it/?p=24289', {
    limits: bi('Reproduces an eighteenth-century history. The Teutonic Knights held the church and monastery from the thirteenth century, and the church, monastery and adjoining scuola were demolished for the votive church in 1631. A photograph caption places the church on today’s Campo della Salute. No plan or dimensions are given.',
      'Riproduce una storia settecentesca. I Cavalieri Teutonici tennero la chiesa e il monastero dal XIII secolo; chiesa, monastero e scuola adiacente furono demoliti nel 1631 per la chiesa votiva. Una didascalia colloca la chiesa nell’odierno Campo della Salute. Non sono indicate piante né misure.'),
  })
addReference('salute-trinita-detail', 'Santissima Trinità de Barbari.jpg', 'Wikimedia Commons · National Gallery of Art impression',
  'https://commons.wikimedia.org/wiki/File:Santissima_Trinit%C3%A0_de_Barbari.jpg', {
    depiction: bi('1500 · Jacopo de’ Barbari', '1500 · Jacopo de’ Barbari'), acquisition: 'inspected',
    limits: bi('A detail of another impression captioned as the Santissima Trinità. It shows the same precinct beside the inscription. Which range is the church is not stated.',
      'Dettaglio di un altro esemplare con didascalia Santissima Trinità. Mostra lo stesso complesso accanto all’iscrizione. Non indica quale corpo sia la chiesa.'),
  })
addReference('san-stae-veneziamuseo', 'Chiesa di San Eustachio', 'Veneziamuseo',
  'https://www.veneziamuseo.it/terra/santa_croce/Stae/stae_cie_stae.htm', {
    acquisition: 'inspected',
    limits: bi('Reads the 1500 view: the façade faced the salizada, the apse the Rio de San Stae and the left flank the Grand Canal, with a crenellated tower without a roof right of the façade. Cites Franzoi and Di Stefano (1975) and Sammartini and Resini (2002). Dates the tower to the thirteenth century and its structural renewal to the late seventeenth or early eighteenth century, with MDCCII cut on the portal. It also says only an angel sculpture survives from the medieval tower, so how much of the shaft predates about 1700 is unresolved.',
      'Legge la veduta del 1500: la facciata dava sulla salizada, l’abside sul Rio de San Stae e il fianco sinistro sul Canal Grande, con una torre merlata senza tetto a destra della facciata. Cita Franzoi e Di Stefano (1975) e Sammartini e Resini (2002). Data la torre al XIII secolo e il suo rinnovo per esigenze statiche tra la fine del Seicento e l’inizio del Settecento, con la data MDCCII incisa sul portale. Afferma anche che della torre medievale resta solo la scultura di un angelo, perciò resta da chiarire quanto della canna sia anteriore al 1700 circa.'),
  })
addReference('san-stae-campanile-1808', 'San Stae · catasto napoleonico', 'EPFL · Venice 1808 land register',
  'https://doi.org/10.5281/zenodo.16761169', {
    record: 'way/21524 and way/22412 · parcel SM', publication: bi('Survey of 1808, released 2025', 'Rilievo del 1808, pubblicato nel 2025'),
    rights: bi('CC BY 4.0', 'CC BY 4.0'), acquisition: 'inspected',
    limits: bi('The church parcel includes a separate building about 6 by 7 m at the church’s rear west corner, against the chancel. Its centroid lies 2.2 m from the mapped bell tower. The church outline in the same parcel gives a chancel about 9.5 m wide. The dataset’s absolute alignment error at this site is unmeasured.',
      'La particella della chiesa comprende un edificio distinto di circa 6 per 7 m sull’angolo posteriore ovest della chiesa, addossato al presbiterio. Il suo baricentro dista 2,2 m dal campanile cartografato. La sagoma della chiesa nella stessa particella dà un presbiterio largo circa 9,5 m. L’errore assoluto di allineamento del dataset in questo punto non è misurato.'),
  })
addReference('san-stae-santa-croce-iii', 'Città di Venezia · 4. Santa Croce, foglio 3', 'Archivio di Stato di Venezia · Catasto austriaco',
  'https://asve.arianna4.cloud/patrimonio/32a7bf2b-82da-40b5-a223-45dcb1af7450', {
    acquisition: 'inspected',
    limits: bi('Letters a parcel M at the church’s rear west corner, beside the Calle del Campaniel o dei Preti. The catalogue record establishes neither the date of that marking nor M’s identity as the tower.',
      'Indica con la lettera M una particella sull’angolo posteriore ovest della chiesa, accanto alla Calle del Campaniel o dei Preti. La scheda di catalogo non stabilisce né la data di quel segno né che M sia la torre.'),
  })
addReference('san-stae-lovisa-1720', 'Veduta della facciata della chiesa di S. Eustachio sopra il Canal Grande', 'Domenico Lovisa · Library of Congress',
  'https://commons.wikimedia.org/wiki/File:Veduta_della_facciata_della_chiesa_di_S._Eustachio_spora_il_canal_grande_di_venetia_LCCN2003671463.jpg', {
    record: 'LCCN 2003671463', depiction: bi('About 1720', '1720 circa'), acquisition: 'inspected',
    limits: bi('The frontal view shows the Priuli house, not a tower, right of the façade. The bell tower behind the church is not shown.',
      'La veduta frontale mostra casa Priuli, e non una torre, a destra della facciata. Il campanile dietro la chiesa non compare.'),
  })
addReference('san-stae-orientation', 'Chiesa di San Stae', 'Wikipedia, citing Lino Moretti (1995), p. 553',
  'https://it.wikipedia.org/wiki/Chiesa_di_San_Stae', {
    limits: bi('The rebuilding turned the church from its traditional eastward orientation to face the Grand Canal.',
      'La ricostruzione abbandonò il tradizionale orientamento verso est e rivolse la chiesa al Canal Grande.'),
  })
addReference('san-stae-bell-tower-osm', 'Campanile di San Stae', 'OpenStreetMap', 'https://www.openstreetmap.org/way/1041600655', {
  acquisition: 'atlas', rights: bi('ODbL 1.0', 'ODbL 1.0'),
})

const towerSite = bi(
  'The bell tower stands against the chancel at the church’s rear west corner, on the mapped tower outline. The 1808 land register draws it as a separate building in the church parcel, 2.2 m from the mapped centre.',
  'Il campanile è addossato al presbiterio sull’angolo posteriore ovest della chiesa, sulla sagoma cartografata della torre. Il catasto del 1808 lo disegna come edificio distinto nella particella della chiesa, a 2,2 m dal centro cartografato.')
const towerBefore1808 = bi(
  'Veneziamuseo dates the tower to the thirteenth century and a structural renewal to about 1700. No move is recorded between that renewal and 1808, so the model infers the same site in c. 1729. Ughi’s plan shows the church without a tower, and Lovisa’s view of about 1720 shows none beside the façade. No source of this date locates the tower, so the position is C, carried back from the 1808 register, with the modern map as corroboration.',
  'Veneziamuseo data la torre al XIII secolo e un rinnovo statico al 1700 circa. Tra quel rinnovo e il 1808 non è documentato alcuno spostamento, perciò il modello deduce lo stesso sito nel 1729 circa. La pianta di Ughi mostra la chiesa senza torre e la veduta di Lovisa del 1720 circa non ne mostra alcuna accanto alla facciata. Nessuna fonte di questa data localizza la torre, perciò la posizione è C, ripresa a ritroso dal catasto del 1808, con la cartografia odierna a conferma.')
const towerAfter1808 = bi(
  'No source of this edition’s date locates the tower, so the position is C, carried forward from the 1808 register, with the modern map as corroboration.',
  'Nessuna fonte coeva a questa edizione localizza la torre, perciò la posizione è C, ripresa dal catasto del 1808, con la cartografia odierna a conferma.')
const austrianSheet = bi(
  'Austrian sheet Santa Croce III letters a parcel M at the same corner. Neither the date of that marking nor M’s identity as the tower is established, so the sheet does not raise the grade.',
  'Il foglio austriaco Santa Croce III indica con la lettera M una particella sullo stesso angolo. Non sono accertati né la data di quel segno né che M sia la torre, perciò il foglio non alza il grado.')
const towerToday = bi(
  'The bell tower stands against the chancel at the church’s rear west corner. The current map shows the church and tower outlines, so the position is B. The 1808 land register draws the tower in the same place, 2.2 m away. The 2020 CTRN records a unit 30.25 m high over the tower, but the atlas copy of its outline is too simplified to fix a position.',
  'Il campanile è addossato al presbiterio sull’angolo posteriore ovest della chiesa. La cartografia attuale mostra le sagome della chiesa e della torre, perciò la posizione è B. Il catasto del 1808 disegna la torre nello stesso punto, a 2,2 m di distanza. La CTRN del 2020 registra sulla torre un’unità alta 30,25 m, ma la copia della sua sagoma nell’atlante è troppo semplificata per fissare una posizione.')
const rebuiltFootprint = bi(
  'The rebuilt church follows the mapped outline. Its 23 m nave ends at the bell tower’s front face, 0.3 m from the mapped rear wall. Its chancel is 9.9 m wide, between the 9.5 m of the 1808 register and the 10.2 m of the modern map, and meets the tower’s east face. The tower shaft is 4.7 m square, against about 6 to 7 m in both outlines. No plan of an edition’s date measures the church, so every edition from c. 1729 uses the same footprint at grade C.',
  'La chiesa ricostruita segue la sagoma cartografata. La navata, larga 23 m, termina sul fronte del campanile, a 0,3 m dal muro posteriore cartografato. Il presbiterio è largo 9,9 m, tra i 9,5 m del catasto del 1808 e i 10,2 m della cartografia odierna, e si appoggia al lato est della torre. La canna della torre misura 4,7 m di lato, contro circa 6–7 m in entrambe le sagome. Nessuna pianta coeva a un’edizione misura la chiesa, perciò dal 1729 circa ogni edizione usa la stessa pianta con grado C.')
const join = (...notes) => bi(notes.map(({ en }) => en).join(' '), notes.map(({ it }) => it).join(' '))

/** Position and footprint evidence for the rebuilt church and its campanile, from c. 1729. */
export function sanStaeRebuilt(eraId) {
  const mapped = ['san-stae-osm', 'san-stae-bell-tower-osm', 'san-stae-campanile-1808']
  const footprint = { sourceIds: [...mapped, eraId], note: rebuiltFootprint }
  if (eraId === 'today') return { position: { sourceIds: [...mapped, 'arpav-ctrn-edifici'], note: towerToday }, footprint }
  if (eraId === 'c1729') {
    return { footprint, position: { sourceIds: [...mapped, eraId, 'san-stae-veneziamuseo', 'san-stae-lovisa-1720'], note: join(towerSite, towerBefore1808) } }
  }
  const sheet = eraId === '1846' ? ['san-stae-santa-croce-iii'] : []
  const note = eraId === '1846' ? join(towerSite, austrianSheet, towerAfter1808) : join(towerSite, towerAfter1808)
  return { footprint, position: { sourceIds: [...mapped, eraId, ...sheet], note } }
}

const saluteMeasured = ['salute-diedo-section', 'salute-diedo-full-section']
// The plates' drawing date is unestablished, so the measured height corroborates
// the model without fixing any edition's date.
const saluteWithPlates = (first, eraId) => form(first, 'present', 'Votive church with principal and secondary domes', 'Chiesa votiva con cupola principale e cupola minore',
  'CCCCCC', [eraId, 'santa-maria-della-salute-osm', ...saluteMeasured], 1)
const rebuiltCampanile = (first, grades) => form(first, 'present', 'Rebuilt campanile inaugurated in 1912', 'Campanile ricostruito, inaugurato nel 1912',
  grades, ['campanile-cap', 'campanile-donghi-1913'], 1)

addReference('rialto-rondelet-1841', 'Saggio storico sul ponte di Rialto in Venezia', 'Antonio Rondelet · Internet Archive',
  'https://archive.org/details/bub_gb_BxgZGCNA6pcC/page/n39/mode/1up', {
    record: 'Mantova: fratelli Negretti, 1841 · p. 26, Tav. III and Tav. IV', publication: bi('1841 (French edition 1837)', '1841 (edizione francese 1837)'),
    acquisition: 'inspected', rights: bi('Public domain', 'Pubblico dominio'),
    limits: bi('Page 26 gives the arch’s chord as 83 Venetian feet (28.83 m), its rise as 18 ft 5 in (6.39 m) and its circle as 38.44 m across, the width between the balustrades as 66 ft (22.93 m), the central street as 6.45 m, each side lane as 3.22 m and each shop row as 5.01 m. Tav. IV (leaf n75) is the south elevation, drawn to a scale of 120 Venetian feet, showing the bridge in its original state with the mean water level according to Temanza. Beyond the end piers it draws flights with risers of about 0.13 m down to the fondamenta, 1.57 m above that water. Tav. III, fig. 1 (leaf n74), is a plan of the deck whose scale is too faint to read; its 3.25 m shop bays scale it. It draws a landing beyond each end pier, from which the street continues and the side lanes turn down to the rive. Rondelet does not describe how he measured.',
      'La p. 26 indica una corda dell’arco di 83 piedi veneti (28,83 m), una saetta di 18 piedi e 5 once (6,39 m) e un cerchio di 38,44 m di diametro, una larghezza tra le balaustre di 66 piedi (22,93 m), una strada di mezzo di 6,45 m, salite laterali di 3,22 m e file di botteghe di 5,01 m ciascuna. La tav. IV (carta n75) è il prospetto meridionale, in scala di 120 piedi veneti, che mostra il ponte nel suo stato originario con l’altezza media delle acque secondo Temanza. Oltre i piloni d’estremità disegna rampe di gradini con alzate di circa 0,13 m fino alla fondamenta, 1,57 m sopra quell’acqua. La tav. III, fig. 1 (carta n74), è una pianta dell’impalcato con una scala troppo sbiadita per essere letta; le sue campate di botteghe di 3,25 m la mettono in scala. Disegna un pianerottolo oltre ciascun pilone d’estremità, dal quale la strada prosegue e le salite laterali scendono verso le rive. Rondelet non descrive come abbia misurato.'),
  })
addReference('rialto-osm-steps', 'Ponte di Rialto · steps and landings', 'OpenStreetMap contributors', 'https://www.openstreetmap.org/way/450089474', {
  record: 'Ways 166489460 v10, 166489461 v10, 450089441 v10, 450089455 v8, 450089465 v7, 450089470 v7, 450089474 v11, 450089477 v10, 450089485 v7 and 450089493 v7, read 29 November 2026',
  acquisition: 'inspected', rights: bi('ODbL 1.0', 'ODbL 1.0'),
  limits: bi('A modern traced plan without heights. The steps along the bridge run within 1° of a 130° axis. Landing footways cross the bridge 25.5 m from the atlas’s bridge centre at San Polo and 24.3–24.8 m at San Marco. Steps continue along the axis to 36.7 m at San Polo and 32.5 m at San Marco; at San Polo a second flight beside the street serves the north lane and ends 32.8 m out. Steps turn down to the rive from the south lane at San Polo and from both lanes at San Marco.',
    'Una pianta moderna ricalcata, senza quote. I gradini lungo il ponte seguono entro 1° un asse a 130°. I percorsi dei pianerottoli attraversano il ponte a 25,5 m dal centro del ponte nell’atlante a San Polo e a 24,3–24,8 m a San Marco. I gradini proseguono lungo l’asse fino a 36,7 m a San Polo e a 32,5 m a San Marco; a San Polo una seconda rampa accanto alla strada serve la salita a nord e finisce a 32,8 m. I gradini scendono verso le rive dalla salita a sud a San Polo e da entrambe le salite a San Marco.'),
})
// The span readings disagree; Rondelet’s 1841 measured drawing (rialto-rondelet-1841) gives the chord as 28.83 m.
addReference('rialto-span-enwiki', 'Rialto Bridge · revision 1381445524', 'Wikipedia', 'https://en.wikipedia.org/w/index.php?title=Rialto_Bridge&oldid=1381445524', {
  acquisition: 'inspected',
  limits: bi('The infobox gives a longest span of 31.80 m with no reference on that value. Wikidata (Q52505) repeats 31.80 m without a reference. The page cites Structurae for the width, but the Structurae record refused access (HTTP 403) on 28 November 2026.',
    'Il riquadro indica una luce massima di 31,80 m senza riferimento per quel valore. Wikidata (Q52505) ripete 31,80 m senza riferimento. La pagina cita Structurae per la larghezza, ma la scheda di Structurae ha negato l’accesso (HTTP 403) il 28 novembre 2026.'),
})
addReference('rialto-span-itwiki', 'Ponte di Rialto · revisione 152410314', 'Wikipedia', 'https://it.wikipedia.org/w/index.php?title=Ponte_di_Rialto&oldid=152410314', {
  acquisition: 'inspected',
  limits: bi('Gives a single span with a 28 m opening at the base and a 7.5 m rise, without a reference for either figure.',
    'Indica un’unica campata con una luce di 28 m alla base e un’altezza di 7,5 m, senza riferimento per nessuna delle due misure.'),
})
export const rialtoToday = bi(
  'Rondelet’s survey (1841, p. 26 and plates III–IV) gives a chord of 28.83 m on a circle 38.44 m across. The model places the crown of the arch 7.5 m above the water used for the boats. The quay stands an illustrative 2 m above that water. This gives a drop of about 1.87 m from the landings to the quay in 14 risers, close to the 14–15 steps in the drawing. Each half of the main ramp has 52 treads. The 6.45 m street and two rows of 5.01 m shops follow the survey. The San Marco landing stops about 2 m short to clear the mapped buildings. The side flights there are narrower than drawn, and the model simplifies the street approaches. The link between the survey datum and present water levels remains uncertain.',
  'Il rilievo di Rondelet (1841, p. 26 e tavole III–IV) indica una corda di 28,83 m su un cerchio di 38,44 m di diametro. Il modello pone la chiave dell’arco 7,5 m sopra il livello dell’acqua usato per le barche. La fondamenta è posta convenzionalmente 2 m sopra l’acqua. Dai pianerottoli alla fondamenta si scende quindi di circa 1,87 m con 14 alzate, vicine ai 14–15 gradini del disegno. Ciascuna metà della rampa principale ha 52 pedate. La strada di 6,45 m e le due file di botteghe di 5,01 m seguono il rilievo. Il pianerottolo di San Marco termina circa 2 m prima per evitare gli edifici cartografati. Le rampe laterali sono qui più strette che nel disegno e il modello semplifica gli accessi stradali. Resta incerto il raccordo fra il riferimento del rilievo e i livelli attuali dell’acqua.')

const rialtoStone = bi(
  'Rondelet’s measured drawing (1841, p. 26 and Tav. IV) gives the arch a chord of 28.83 m and a rise of 6.39 m as a segment of a circle 38.44 m across, springing from abutments 27.6 m apart at the mean water, with the crown 7.5 m above that water. It gives 22.93 m between the balustrades, a 6.45 m central street, 3.22 m side lanes and 5.01 m shop rows. Its elevation puts the shop cornices about 5.4–5.5 m above the side lanes and the loggia’s apex 8.7 m above the deck. The model follows these figures. Its intrados is a segment of that circle with the crown 7.5 m above the atlas zero, which stands in for the mean water, and its abutment faces are 27.6 m apart there, the right one splayed as on Tav. IV. Its stepped deck runs 45.8 m between the end piers, as the shop rows do on Tav. IV, which gives 46.6 m at the ground, with 22.9 m between the balustrades. Six shop bays of 3.25 m run on each side of the loggia under a cornice 5.4 m above the side lane. The loggia’s opening rises 7.4 m and its apex 8.7 m above the deck. A reviewer who did not build the model re-checked these dimensions on it on 29 November 2026 and confirmed them. Between the end piers the footprint matches Tav. IV, the measured drawing nearest to 1846, and the other editions carry it from Rondelet, because the stone bridge of 1591 still stands. The end approaches depart from the plan, as stated below, so the footprint is C in every edition. On Tav. IV the side lanes fall 0.26 m per metre towards the end piers and round over the crown, so 21.24 m out they are 4.8–5.0 m below their level at the crown. The model’s lanes follow that line: 4.8–4.9 m below the crown there and 3.87 m above the atlas zero at the end piers, with the shop cornices 5.4 m above them. Their steps are coarser than on Tav. III, which draws about 52 on each half of a lane. The model has 28 treads there, 0.82 m deep, with risers of 0.21 m away from the crown and smaller over it, and its walking surface stays within 0.11 m of its line. Tav. III, fig. 1, draws a landing beyond each end pier. From it the street continues with a few broad breaks, a flight leaves beside the street for the north lane at San Polo, and the side lanes turn down to the rive in flights of 14–15 steps. The steps mapped in OpenStreetMap still follow this layout. The model’s landings reach 26.2 m from the centre at San Polo and 24.5 m at San Marco, 2.0 m short of the plan, because buildings stand from 24.55 m there in Today and from 24.73 m in 1846–1913. A parapet closes the landings’ open edges, as Tav. III shows at San Polo’s north corner. The model joins the San Polo street and the north lane’s flight in one flight, and gives every flight, the streets included, the risers of about 0.13 m and treads of about 0.32 m that the plates draw on the side flights. The flights run down to the scene’s quay at the atlas zero, 1.57 m below the plate’s fondamenta, so each has 30 risers where Tav. IV draws about 15. For the same reason each flight runs about 9.3 m, where Tav. III draws the side flights about 5–6 m long. The San Marco side flights are 1.6 m wide, where the plan draws about 3.7 m, because the landing there stops short. The bridge’s axis lies at 130°, as the CTRN shop-row outlines and OpenStreetMap give it. A reviewer who did not build them re-checked the ramp, the landings and the flights against Tav. III and Tav. IV on 29 November 2026. The lanes’ line lies within 0.07 m of the plate’s, read as its balustrade cap less the cap’s 0.87 m height, and the model’s rail stands 0.3–0.4 m taller than the drawn balustrade. The landings are 0.3–0.4 m above the top of the steps the plate draws, and the side flights’ risers match. But the flights descend 3.87 m to the scene’s quay, where the plate’s descend about 2.0 m to the fondamenta, because the scene draws the quay at the level of the water. So the height stays C in every edition until the scene’s quay is set above the water. The CTRN eaves (database date 2020-05-16) put the shop rows at 8.9–9.0 m at the ends and the central units at 15.6–15.7 m above the atlas zero. In the model the cornice is at 9.7 m 21.24 m from the centre, against 9.67 m above the mean water on Tav. IV, and the loggia’s pediment rises from 16.65 m. The tie between the survey datum and the atlas zero is open.',
  'Il disegno di rilievo di Rondelet (1841, p. 26 e tav. IV) indica per l’arco una corda di 28,83 m e una saetta di 6,39 m, come segmento di un cerchio di 38,44 m di diametro, impostato su spalle distanti 27,6 m all’altezza dell’acqua media, con la chiave a 7,5 m sopra quell’acqua. Indica 22,93 m tra le balaustre, una strada di mezzo di 6,45 m, salite laterali di 3,22 m e file di botteghe di 5,01 m. Il suo prospetto pone le cornici delle botteghe a circa 5,4–5,5 m sopra le salite laterali e il colmo della loggia a 8,7 m sopra l’impalcato. Il modello segue queste misure. L’intradosso è un segmento di quel cerchio con la chiave a 7,5 m sopra lo zero dell’atlante, che fa le veci dell’acqua media, e le facce delle spalle vi distano 27,6 m, quella destra svasata come nella tav. IV. L’impalcato a gradini corre per 45,8 m tra i piloni d’estremità, come le file di botteghe nella tav. IV, che dà 46,6 m al suolo, con 22,9 m tra le balaustre. Sei campate di botteghe di 3,25 m corrono su ciascun lato della loggia sotto una cornice a 5,4 m sopra la salita laterale. L’apertura della loggia sale a 7,4 m e il suo colmo a 8,7 m sopra l’impalcato. Un revisore che non ha costruito il modello vi ha ricontrollato queste misure il 29 novembre 2026 e le ha confermate. Tra i piloni d’estremità l’impronta corrisponde alla tav. IV, il disegno di rilievo più vicino al 1846, e le altre edizioni la riprendono da Rondelet, perché il ponte in pietra del 1591 è ancora in piedi. Gli approdi d’estremità si discostano dalla pianta, come indicato più avanti, perciò l’impronta ha grado C in tutte le edizioni. Nella tav. IV le salite laterali scendono di 0,26 m per metro verso i piloni d’estremità e si arrotondano in chiave, così a 21,24 m dal centro stanno 4,8–5,0 m sotto la loro quota in chiave. Le salite del modello seguono quella linea: lì 4,8–4,9 m sotto la chiave e 3,87 m sopra lo zero dell’atlante ai piloni d’estremità, con le cornici delle botteghe 5,4 m più in alto. I loro gradini sono più radi che nella tav. III, che ne disegna circa 52 per ciascuna metà di una salita. Il modello vi ha 28 pedate, profonde 0,82 m, con alzate di 0,21 m lontano dalla chiave e minori sopra di essa, e il suo piano di calpestio resta entro 0,11 m dalla sua linea. La tav. III, fig. 1, disegna un pianerottolo oltre ciascun pilone d’estremità. Da lì la strada prosegue con pochi ampi salti, a San Polo una rampa parte accanto alla strada per la salita a nord, e le salite laterali scendono verso le rive con rampe di 14–15 gradini. I gradini mappati in OpenStreetMap seguono ancora questa disposizione. I pianerottoli del modello arrivano a 26,2 m dal centro a San Polo e a 24,5 m a San Marco, 2,0 m prima di quanto disegna la pianta, perché lì gli edifici sorgono da 24,55 m oggi e da 24,73 m nel 1846–1913. Un parapetto chiude i lati aperti dei pianerottoli, come la tav. III mostra all’angolo nord di San Polo. Il modello unisce in una sola rampa la strada di San Polo e la rampa della salita a nord, e dà a ogni rampa, strade comprese, le alzate di circa 0,13 m e le pedate di circa 0,32 m che le tavole disegnano sulle rampe laterali. Le rampe scendono fino alla fondamenta della scena, allo zero dell’atlante, 1,57 m sotto la fondamenta della tavola, perciò ciascuna ha 30 alzate dove la tav. IV ne disegna circa 15. Per la stessa ragione ogni rampa è lunga circa 9,3 m, dove la tav. III disegna le rampe laterali lunghe circa 5–6 m. Le rampe laterali di San Marco sono larghe 1,6 m, dove la pianta ne disegna circa 3,7, perché lì il pianerottolo si ferma prima. L’asse del ponte è a 130°, come lo danno le sagome CTRN delle file di botteghe e OpenStreetMap. Un revisore che non li ha costruiti ha ricontrollato la rampa, i pianerottoli e le scale rispetto alle tav. III e IV il 29 novembre 2026. La linea delle salite sta entro 0,07 m da quella della tavola, letta come la copertina della balaustra meno i suoi 0,87 m di altezza, e il parapetto del modello è 0,3–0,4 m più alto della balaustra disegnata. I pianerottoli stanno 0,3–0,4 m sopra la sommità dei gradini disegnati nella tavola, e le alzate delle rampe laterali corrispondono. Ma le scale scendono di 3,87 m fino alla fondamenta della scena, dove quelle della tavola scendono di circa 2,0 m fino alla fondamenta, perché la scena disegna la fondamenta alla quota dell’acqua. Perciò l’altezza resta C in tutte le edizioni finché la fondamenta della scena non sarà posta sopra l’acqua. Le gronde della CTRN (data della banca dati 2020-05-16) pongono le file di botteghe a 8,9–9,0 m alle estremità e i corpi centrali a 15,6–15,7 m sopra lo zero dell’atlante. Nel modello la cornice è a 9,7 m a 21,24 m dal centro, contro 9,67 m sopra l’acqua media nella tav. IV, e il frontone della loggia parte da 16,65 m. Il raccordo tra il riferimento del rilievo e lo zero dell’atlante resta aperto.')

addReference('san-giorgio-bon-1997', 'Venice (178278658)', 'Jerome Bon · Wikimedia Commons', 'https://commons.wikimedia.org/wiki/File:Venice_(178278658).jpg', {
  title: bi('Bon · San Giorgio Maggiore, August 1997', 'Bon · San Giorgio Maggiore, agosto 1997'),
  depiction: bi('August 1997', 'Agosto 1997'), rights: bi('CC BY 2.0', 'CC BY 2.0'), acquisition: 'inspected',
  limits: bi('Taken from the Piazzetta, the photograph shows the white façade, the dome, the brick bell tower with its green cladding and the monastery’s pitched roofs. It is unscaled.',
    'Scattata dalla Piazzetta, la fotografia mostra la facciata bianca, la cupola, il campanile in laterizio con il rivestimento verde e i tetti a falde del monastero. È priva di scala.'),
})
addReference('san-giorgio-photo-2023', 'Island of San Giorgio Maggiore in the Venetian Lagoon (2023)', 'Paul Colin Hennig · Wikimedia Commons',
  'https://commons.wikimedia.org/wiki/File:Island_of_San_Giorgio_Maggiore_in_the_Venetian_Lagoon_(2023).jpg', {
    depiction: bi('11 February 2023', '11 febbraio 2023'), rights: bi('CC BY-SA 4.0', 'CC BY-SA 4.0'), acquisition: 'inspected',
    limits: bi('Taken from above, the photograph shows the façade, dome, bell tower, monastery ranges and their tiled roofs. It is unscaled.',
      'Ripresa dall’alto, la fotografia mostra la facciata, la cupola, il campanile, i corpi del monastero e i loro tetti in coppi. È priva di scala.'),
  })
const giorgio1997 = bi(
  'In 1997 the island holds Palladio’s church, the monastery ranges and the bell tower completed in 1791. The walls follow the modern outlines, which match the August 1996 and 9 July 1998 aerial frames over the whole island. The church and monastery take pipeline heights. The bell tower follows Silvio Mazzoleni’s 1970 survey, with its apex about 69 m above the drawn church grade. Jerome Bon’s photograph of August 1997 shows the façade, dome, tower and monastery roofs.',
  'Nel 1997 l’isola comprende la chiesa di Palladio, i corpi del monastero e il campanile ultimato nel 1791. I muri seguono le sagome attuali, che corrispondono ai fotogrammi aerei dell’agosto 1996 e del 9 luglio 1998 sull’intera isola. Chiesa e monastero hanno altezze ricavate dalla pipeline. Il campanile segue il rilievo di Silvio Mazzoleni del 1970, con la punta a circa 69 m sopra il piano di campagna disegnato per la chiesa. La fotografia di Jerome Bon dell’agosto 1997 mostra facciata, cupola, campanile e tetti del monastero.')
const giorgioToday = bi(
  'Today the walls follow the current map. The church body takes its 22.1 m eaves from CTRN record 2813553, and the monastery ranges carry pipeline heights. The bell tower follows Silvio Mazzoleni’s 1970 survey, as in 1997, with its apex about 69 m above the drawn church grade. The photograph of 11 February 2023 shows the façade, dome, tower and roofs.',
  'Oggi i muri seguono la cartografia attuale. Il corpo della chiesa ha la gronda a 22,1 m dalla scheda CTRN 2813553 e i corpi del monastero hanno altezze ricavate dalla pipeline. Il campanile segue il rilievo di Silvio Mazzoleni del 1970, come nel 1997, con la punta a circa 69 m sopra il piano di campagna disegnato per la chiesa. La fotografia dell’11 febbraio 2023 mostra facciata, cupola, campanile e tetti.')
// c. 1729 to 1913 draw the modern outlines with their pipeline heights, not the 1500 proxy the shared note describes.
const giorgioEarlier = bi(
  'From c. 1729 to 1913 the island holds Palladio’s church, designed in 1565 with its façade of 1607–11, and the monastery. The walls are modern outlines carried back, with heights inferred from their type or kept from Today, so heights, roofs and appearance stay schematic. In 1913 the crossing dome has its own record. The bell tower is a placeholder block from the modern outline. Levi records that the earlier tower fell on 27 February 1774 and that the present one was completed on 24 December 1791. The harbor wall and the twentieth-century theatre have separate dated changes.',
  'Dal 1729 circa al 1913 l’isola comprende la chiesa di Palladio, progettata nel 1565 e con la facciata del 1607–11, e il monastero. I muri sono sagome moderne riportate indietro, con altezze dedotte dalla tipologia o mantenute da Oggi, perciò altezze, coperture e aspetto restano schematici. Nel 1913 la cupola della crociera ha una scheda propria. Il campanile è un volume segnaposto ricavato dalla sagoma moderna. Levi registra che il campanile precedente crollò il 27 febbraio 1774 e che quello attuale fu compiuto il 24 dicembre 1791. La diga foranea e il teatro novecentesco hanno modifiche datate distinte.')

export const sites = {
  'ponte-di-rialto': civil('san-polo', [
    form(0, 'present', 'Timber ramps and lifting leaves', 'Rampe e impalcato mobile in legno', 'CCCBBB', ['1500', 'carpaccio-rialto']),
    // c. 1600 forms (slot 0.5) state what stood in 1600, graded without the later depictions (research/data/period-city/c1600.json).
    { ...form(0.5, 'present', 'Stone arch with shops', 'Arcata in pietra con botteghe', 'CCCCCC', ['rialto-rondelet-1841', 'arpav-ctrn-edifici', 'rialto-osm-steps', 'rialto-size', 'rialto-span-enwiki', 'rialto-span-itwiki'], 1), note: rialtoStone },
    { ...form(1, 'present', 'Stone arch with shops', 'Arcata in pietra con botteghe', 'CCCCCC', ['rialto-rondelet-1841', 'arpav-ctrn-edifici', 'rialto-osm-steps', 'rialto-size', 'rialto-span-enwiki', 'rialto-span-itwiki']), note: rialtoStone },
  ], bi('The sources consulted give no measured dimension of the timber bridge. Its 46 m length follows the banks of the later stone bridge, and the 7 m deck, the ramps rising to 4.7 m and the raised leaves are estimated from Carpaccio’s and de’ Barbari’s unscaled views, as are the timber supports and the span’s clearances.',
    'Le fonti consultate non danno alcuna misura del ponte in legno. La lunghezza di 46 m segue le rive del successivo ponte in pietra, e l’impalcato di 7 m, le rampe che salgono a 4,7 m e le parti mobili sollevate sono stimati dalle vedute senza scala di Carpaccio e de’ Barbari, come i sostegni in legno e le luci libere.')),
  // An open bridge deck has no roof, and an open channel has no height or roof (grade N).
  'ponte-dell-accademia': civil('dorsoduro', [
    form(0, 'absent', 'Open channel before the first bridge', 'Canale aperto prima del primo ponte', 'CCNNBB'),
    form(0.5, 'absent', 'Open channel before the first bridge', 'Canale aperto prima del primo ponte', 'CCNNCC'),
    form(3, 'present', 'Neville’s iron crossing', 'Ponte in ferro di Neville', 'CCCNCC'),
    form(6, 'present', 'Wood-clad arch following Miozzi’s design', 'Arcata rivestita in legno secondo il progetto di Miozzi', 'CCCNCC'),
  ],bi('Historic landing positions follow the modern banks approximately. The 1986 works replaced the original timber load-bearing structure with wood-clad steel. The modeled deck and metalwork need dated drawings.', 'Gli approdi storici seguono approssimativamente le rive odierne. Nel 1986 la struttura portante lignea fu sostituita con acciaio rivestito in legno. Impalcato e opere metalliche del modello richiedono disegni datati.')),
  'campanile-di-san-marco': civil('san-marco', [
    form(0, 'present', 'Earlier tower with temporary timber cap', 'Campanile precedente con copertura provvisoria in legno', 'CCCBBC', ['1500', 'campanile-cap']),
    form(0.5, 'present', 'Earlier tower with spire', 'Campanile precedente con cuspide', 'CCCCCC', ['campanile-cap'], 1),
    form(1, 'present', 'Earlier tower with spire', 'Campanile precedente con cuspide', 'CCCCCC', ['campanile-cap']),
    rebuiltCampanile(5, 'CCACCC'), rebuiltCampanile(6, 'CCCCCC'),
  ], bi('The earlier and rebuilt towers have similar silhouettes. Donghi’s dimensioned section of June 1913 measures the rebuilt tower at 100.06 m from the foot of its stepped base, and the model follows it. The Procuratoria’s undated 98.6 m agrees with it above the steps. The measurement is of the 1913 edition’s date, so the height is graded A in 1913. Later editions carry it forward unchanged and stay C until a dated measurement supports A. Belfry details and the earlier tower’s dimensions remain approximate.', 'Il campanile precedente e quello ricostruito hanno profili simili. La sezione quotata di Donghi del giugno 1913 misura il campanile ricostruito in 100,06 m dal piede della base a gradoni e il modello la segue. I 98,6 m non datati indicati dalla Procuratoria vi corrispondono al di sopra dei gradoni. La misura è coeva all’edizione del 1913, perciò l’altezza ha grado A nel 1913. Le edizioni successive la riprendono invariata e restano C finché una misura datata non giustifichi il grado A. Restano approssimativi i dettagli della cella campanaria e le dimensioni del campanile precedente.')),
  'santa-maria-della-salute': civil('dorsoduro', [
    form(0, 'inferred', 'Santissima Trinità precinct before the votive church', 'Complesso della Santissima Trinità prima della chiesa votiva', 'CCCCCC',
      ['1500', 'salute-trinita-history', 'salute-trinita-detail']),
    // In 1600 the precinct still stood: it was cleared for the votive church in 1631 (trinita-cleared-for-salute).
    { ...form(0.5, 'inferred', 'Santissima Trinità precinct before the votive church', 'Complesso della Santissima Trinità prima della chiesa votiva', 'CCCCCC',
      ['1500', 'salute-trinita-history', 'salute-trinita-detail'], 0), note: bi(
      'In 1600 the Santissima Trinità precinct still stood on the future site of the Salute: Corner’s eighteenth-century history dates the clearance of its church, monastery and scuola for the votive church to 1631 (event trinita-cleared-for-salute). Its church, convent ranges, cloister and corner tower are the woodcut’s reading of 1500, carried forward, so every attribute is C, the date included. Which range was the church, and the precinct’s wall lines and heights, are estimated.',
      'Nel 1600 il complesso della Santissima Trinità sorgeva ancora sul futuro sito della Salute: la storia settecentesca di Corner data al 1631 la demolizione della chiesa, del monastero e della scuola per la chiesa votiva (evento trinita-cleared-for-salute). Chiesa, corpi del convento, chiostro e torre d’angolo sono la lettura della xilografia del 1500, riportata in avanti, perciò ogni attributo, data compresa, è C. Quale corpo fosse la chiesa, e i fili dei muri e le altezze del complesso, sono stimati.') },
    form(1, 'present', 'Votive church with principal and secondary domes', 'Chiesa votiva con cupola principale e cupola minore', 'CCBCCC',
      ['c1729', 'santa-maria-della-salute-osm', 'salute-canaletto-400519', ...saluteMeasured]),
    saluteWithPlates(2, '1846'), saluteWithPlates(3, 'c1863'), saluteWithPlates(4, 'c1886'), saluteWithPlates(5, '1913'),
    saluteWithPlates(6, '1997'), saluteWithPlates(7, 'today'),
  ], bi('In 1500 the woodcut labels the Santissima Trinità precinct on the future site. Its church, convent ranges, cloister and corner tower are read from the print and fitted to the open site. The dated woodcut grades the date B. Every other attribute is grade C. Which range was the church, and the precinct’s wall lines and heights, are estimated. For the votive church, Diedo’s plates 213 and 214 measure 168 Venetian feet (about 58.4 m) from the base line to the top of the lantern cap, against 58.0 m in the model. The plates were published in 1858 and the date of the measurement is unestablished, so no edition has a survey of its own date. The height is graded B in c. 1729, where Canaletto’s view shows the domes, and C in later editions, with the plates cited as corroboration. The octagon, secondary dome and towers follow the modern massing and plan.', 'Nel 1500 la xilografia indica il complesso della Santissima Trinità sul futuro sito. Chiesa, corpi del convento, chiostro e torre d’angolo sono letti dalla stampa e adattati all’area libera. La xilografia datata dà alla data il grado B. Ogni altro attributo ha grado C. Restano stimati quale corpo fosse la chiesa, il tracciato dei muri e le altezze. Per la chiesa votiva, le tavole 213 e 214 di Diedo misurano 168 piedi veneti (circa 58,4 m) dalla linea di base alla sommità del cupolino della lanterna, contro 58,0 m nel modello. Le tavole furono pubblicate nel 1858 e la data della misura resta da stabilire, perciò nessuna edizione dispone di un rilievo coevo. L’altezza ha grado B nel 1729 circa, dove la veduta di Canaletto mostra le cupole, e C nelle edizioni successive, con le tavole citate a conferma. Ottagono, cupola minore e campanili seguono volumi e pianta odierni.')),
  'san-stae': civil('santa-croce', [
    form(0, 'inferred', 'Earlier church with its nave parallel to the canal', 'Chiesa precedente con la navata parallela al canale', 'CCCCCB',
      ['1500', 'san-stae-veneziamuseo', 'san-stae-orientation', 'san-stae-bell-tower-osm']),
    // In 1600 the earlier church stood; the woodcut dates 1500, so the date is inferred from the rebuilding of 1678.
    form(0.5, 'inferred', 'Earlier church with its nave parallel to the canal', 'Chiesa precedente con la navata parallela al canale', 'CCCCCC',
      ['san-stae-veneziamuseo', 'san-stae-orientation', 'san-stae-bell-tower-osm'], 0),
    form(1, 'present', 'Rossi façade facing the Grand Canal', 'Facciata di Rossi sul Canal Grande', 'CCCCCC'),
    form(7, 'present', 'Rossi façade facing the Grand Canal', 'Facciata di Rossi sul Canal Grande', 'BCCCCC', [], 1),
  ], bi('The 1500 woodcut labels S. Stai beside a crenellated tower without a roof. Veneziamuseo reads the print as showing the old church with its façade on the salizada, its apse on the Rio de San Stae and its flank to the canal, and the rebuilding begun in 1678 turned it to face the canal. The 1500 model follows that reading and places the tower on the mapped bell-tower site. The five aisles are documented. Their widths, the heights, the roofs and the finishes are estimated, so those attributes stay C. From c. 1729 the model places the tower on that site, behind the rebuilt church against its chancel. The 1808 land register first locates it there, and the modern map agrees.', 'La xilografia del 1500 indica S. Stai accanto a una torre merlata senza tetto. Veneziamuseo legge nella stampa la chiesa antica con la facciata sulla salizada, l’abside sul Rio de San Stae e il fianco sul canale; la ricostruzione avviata nel 1678 la rivolse al canale. Il modello del 1500 segue questa lettura e colloca la torre sul sito cartografato del campanile. Le cinque navate sono documentate. Larghezze, altezze, coperture e finiture sono stimate, perciò questi attributi restano C. Dal 1729 circa il modello colloca la torre su quel sito, dietro la chiesa ricostruita e addossata al presbiterio. Il catasto del 1808 è la prima fonte che la localizza lì, e la cartografia odierna concorda.')),
  'ponte-delle-guglie': civil('cannaregio', [
    form(0, 'inferred', 'Earlier timber crossing', 'Ponte precedente in legno', 'CCCNCC', ['guglie-earlier', 'guglie-accessibilita', '1500']),
    form(0.5, 'present', 'Arch before the pinnacles', 'Arcata prima delle guglie', 'CCCNCC', ['guglie-earlier'], 1),
    form(1, 'present', 'Arch before the pinnacles', 'Arcata prima delle guglie', 'CCCNCC', ['guglie-earlier']),
    form(2, 'present', 'Stone and brick arch with four pinnacles', 'Arcata in pietra e laterizio con quattro guglie', 'CCCNCC'),
    form(6, 'present', 'Bridge after the 1987 intervention', 'Ponte dopo l’intervento del 1987', 'CCCNCC', ['guglie-accessibilita'], 2),
  ], bi('The timber geometry is inferred. The model simplifies the approaches and the two ramps with assisted steps added in 1987.', 'La geometria del ponte ligneo è ipotetica. Il modello semplifica gli accessi e le due rampe a gradino agevolato aggiunte nel 1987.')),
  arsenale: civil('castello', [
    form(0, 'present', 'Porta Magna and the two water-gate towers', 'Porta Magna e le due torri dell’ingresso d’acqua', 'CCCCBB', ['1500', 'arsenale-gates']),
    form(0.5, 'present', 'Porta Magna with the Lepanto monuments and the water-gate towers', 'Porta Magna con i monumenti di Lepanto e le torri dell’ingresso d’acqua', 'CCCCCC', ['arsenale-gates']),
    form(1, 'present', 'Land portal with later monuments and water-gate towers', 'Portale di terra con i monumenti successivi e torri dell’ingresso d’acqua', 'CCCCCC', ['arsenale-gates']),
  ], bi('The print identifies both entrances. Verify tower rooflines, crenellations, monuments and their exact dates against drawings and works records.', 'La stampa identifica entrambi gli ingressi. Verificare profili delle coperture, merlature, monumenti e date precise su disegni e documenti di cantiere.')),
  'il-redentore': civil('giudecca', [
    form(0, 'absent', 'Giudecca waterfront before the church', 'Riva della Giudecca prima della chiesa', 'CCCCBC', ['1500']),
    form(0.5, 'present', 'Palladian church with dome and twin towers', 'Chiesa palladiana con cupola e campanili gemelli', 'CCCCCC', [], 1),
    form(1, 'present', 'Palladian church with dome and twin towers', 'Chiesa palladiana con cupola e campanili gemelli', 'CCCCCC'),
  ], bi('The contemporary footprint informs the later church. On CISA’s 1:100 survey plan of July 1961 the nave and side chapels measure about 28.4–29.5 m across and about 71–73 m from the apse to the façade wall, against 28.8 m and 71.3 m in the model. Those two dimensions corroborate the model. The plan’s rectangular rooms beside the apse differ from the modeled round tower bases, and no survey matches an edition’s date, so the footprint stays C. Verify historical roof details and the 1500 shoreline locally.', 'La pianta odierna guida la chiesa successiva. Nella pianta di rilievo CISA in scala 1:100 del luglio 1961 il corpo della navata con le cappelle laterali misura circa 28,4–29,5 m di larghezza e circa 71–73 m dall’abside al muro di facciata, contro 28,8 m e 71,3 m nel modello. Le due misure confermano il modello. Gli ambienti rettangolari della pianta ai lati dell’abside differiscono dalle basi circolari delle torri nel modello e nessun rilievo coincide con la data di un’edizione, perciò la pianta resta C. Verificare i dettagli storici delle coperture e la linea di riva del 1500.')),
  'fondaco-dei-tedeschi': civil('san-marco', [
    form(0, 'inferred', 'Earlier depot', 'Fondaco precedente', 'CCCCCC'),
    form(0.5, 'present', 'Rebuilt depot with courtyard', 'Fondaco ricostruito con cortile', 'CCCCCC'),
    form(1, 'present', 'Rebuilt depot with courtyard', 'Fondaco ricostruito con cortile', 'CCCCBC', ['fondaco-canaletto', 'c1729']),
    form(2, 'present', 'Rebuilt depot with courtyard', 'Fondaco ricostruito con cortile', 'CCCCCC', [], 1),
    form(6, 'present', 'Depot with inferred courtyard roof', 'Fondaco con copertura del cortile ipotizzata', 'CCCCCC', ['mase-orthophoto-1994-1998']),
    form(7, 'present', 'Depot after conversion', 'Fondaco dopo il riuso', 'CCCCBB', ['fondaco-oma']),
  ], bi('The earlier depot is conjectural. Canaletto’s view supports the c. 1729 canal-front chimney caps. The courtyard is modeled open through c. 1886, with a schematic iron-and-glass cover in 1913. The 1997 roof is inferred from the August 1996 aerial image. Its first installation date and exact profile remain uncertain. Today’s edition shows the post-conversion roof terrace.', 'Il fondaco precedente è ipotetico. La veduta di Canaletto documenta i comignoli del prospetto sul canale per il 1729 circa. Il cortile è rappresentato scoperto fino al 1886 circa e con una copertura schematica in ferro e vetro nel 1913. La copertura del 1997 è dedotta dalla ripresa aerea dell’agosto 1996. Restano incerti la data della prima posa e il profilo esatto. L’edizione odierna mostra la terrazza sul tetto realizzata con la riconversione.')),
  'san-giorgio-maggiore': civil('san-marco', [
    form(0, 'proxy', 'Modern proxy for the earlier complex', 'Sagome moderne per il complesso precedente', 'CDDDDC', ['1500', 'giorgio-palladio-church']),
    { ...form(0.5, 'proxy', 'Schematic church and monastery massing', 'Volumi schematici della chiesa e del monastero', 'CCDDDC', [], 1), note: bi(
      'In 1600 Palladio’s church of 1565 stands without its façade of 1607–11, which a site locator marks. Church and monastery are modern outlines carried back from c. 1729, and the tower stands in for the earlier one, which fell in 1774 (Levi).',
      'Nel 1600 la chiesa di Palladio del 1565 sta senza la facciata del 1607–11, segnata da un localizzatore di sito. Chiesa e monastero sono sagome moderne riportate dal 1729 circa, e il campanile sostituisce quello precedente, crollato nel 1774 (Levi).') },
    { ...form(1, 'proxy', 'Schematic church and monastery massing', 'Volumi schematici della chiesa e del monastero', 'CCDDDC'), note: giorgioEarlier },
    { ...form(6, 'present', 'Palladian church, monastery and bell tower', 'Chiesa palladiana, monastero e campanile', 'CCCCCC',
      ['1997', 'san-giorgio-bon-1997', 'mase-orthophoto-1994-1998']), note: giorgio1997 },
    { ...form(7, 'present', 'Palladian church, monastery and bell tower', 'Chiesa palladiana, monastero e campanile', 'CCCCCC',
      ['today', 'arpav-ctrn-edifici', 'san-giorgio-photo-2023']), note: giorgioToday },
  ],bi('The 1500 woodcut shows the earlier church, tower and monastery. Their footprints and heights are unresolved. The ordinary modern outlines still stand in for the earlier complex in the 1500 scene. The later harbor wall and the twentieth-century theatre have separate dated changes.', 'La xilografia del 1500 raffigura la chiesa precedente, il campanile e il monastero. Le loro sagome e altezze restano incerte. Nella scena del 1500 il complesso precedente è ancora rappresentato da sagome edilizie moderne generiche. La diga foranea successiva e il teatro novecentesco hanno modifiche datate distinte.')),
  'ponte-della-costituzione': civil('santa-croce', [
    form(0, 'absent', 'Open channel before the fourth crossing', 'Canale aperto prima del quarto ponte', 'CCNNCC'),
    form(7, 'present', 'Fourth Grand Canal crossing', 'Quarto ponte sul Canal Grande', 'CCCNCC'),
  ], bi('The modern deck width and surface treatment are simplified.', 'La larghezza dell’impalcato e il trattamento delle superfici moderne sono semplificati.')),
  'ponte-degli-scalzi': civil('cannaregio', [
    form(0, 'absent', 'Open canal before the first crossing', 'Canale aperto prima del primo attraversamento', 'CCNNBB', ['1846']),
    form(3, 'present', 'Neville’s low iron lattice bridge', 'Ponte ribassato in ferro a traliccio di Neville', 'CCCNBB', ['scalzi-iron-photo', 'scalzi-both-bridges', 'c1886', '1913']),
    form(6, 'present', 'Miozzi’s single Istrian-stone arch', 'Arcata unica in pietra d’Istria di Miozzi', 'BBCNBB', ['scalzi-stone-span', 'scalzi-both-bridges', 'scalzi-stone-photo']),
  ], bi('The 1858 opening supports the c. 1863 edition. The crossing mark in Ettling is unclear. The 1934 photograph places Neville’s bridge closer to the station. Its offset, deck width, supports and stair details are estimated. Miozzi’s 40 m span and mapped plan guide the stone model. Its arch rise, quay levels, steps and ornament are approximate.', 'L’apertura del 1858 attesta la presenza nell’edizione del 1863 circa. Il segno del passaggio nella pianta di Ettling è ambiguo. La foto del 1934 colloca il ponte di Neville più vicino alla stazione. Distanza tra gli assi, larghezza dell’impalcato, sostegni e dettagli delle scale sono stimati. La luce di 40 m del ponte di Miozzi e la pianta cartografata guidano il modello in pietra. Freccia, quote delle rive, gradini e ornamenti sono approssimativi.')),
}

export const detailedSiteIds = Object.keys(sites).slice(0, 8)

const rialtoBbox = 'bbox=12.33540%2C45.43770%2C12.33650%2C45.43845&width=860&height=820&format=image%2Fpng&styles=&request=GetMap'
const orthophotoRights = bi('WMS visual comparison. Frame redistribution terms remain unconfirmed.',
  'Confronto visivo tramite WMS. Le condizioni per la ridistribuzione dei fotogrammi restano da verificare.')
addReference('rialto-orthophoto-1998', 'Ponte di Rialto · colour orthophoto, sheet 128130', 'MASE Geoportale Nazionale',
  `http://wms.pcn.minambiente.it/ogc?map=%2Fms_ogc%2FWMS_v1.3%2Fraster%2Fortofoto_colore_00.map&service=WMS&version=1.1.1&srs=EPSG%3A4326&${rialtoBbox}&layers=OI.ORTOIMMAGINI.2000.32`, {
    title: bi('Ponte di Rialto · colour orthophoto, sheet 128130', 'Ponte di Rialto · ortofoto a colori, foglio 128130'),
    record: 'OI.ORTOIMMAGINI.2000.32 · 128130', depiction: bi('9 July 1998, from the OI.DATEVOLO.2000 index', '9 luglio 1998, dall’indice OI.DATEVOLO.2000'),
    acquisition: 'inspected', rights: orthophotoRights,
    limits: bi('Shows in plan the two pale shop-row roofs either side of the central passage and the central roof across them. Pitches, levels and coverings are not legible at the frame’s resolution.',
      'Mostra in pianta le due coperture chiare delle file di botteghe ai lati del passaggio centrale e la copertura centrale che le attraversa. Pendenze, quote e manti non sono leggibili alla risoluzione del fotogramma.'),
  })
addReference('rialto-orthophoto-1996', 'Ponte di Rialto · AIMA frame 128130w', 'AIMA · MASE Geoportale Nazionale',
  `http://wms.pcn.minambiente.it/ogc?map=%2Fms_ogc%2FWMS_v1.3%2Fraster%2Fortofoto_bn_94.map&service=WMS&version=1.1.1&srs=EPSG%3A4326&${rialtoBbox}&layers=OI.ORTOIMMAGINI.1994.32`, {
    title: bi('Ponte di Rialto · AIMA frame 128130w', 'Ponte di Rialto · fotogramma AIMA 128130w'),
    record: 'OI.ORTOIMMAGINI.1994.32 · 128130w', depiction: bi('August 1996, from the OI.DATEVOLO.1994 index', 'Agosto 1996, dall’indice OI.DATEVOLO.1994'),
    acquisition: 'inspected', rights: orthophotoRights,
    limits: bi('The monochrome frame shows the same two roof bands across the canal. Roof detail is not legible.',
      'Il fotogramma in bianco e nero mostra le stesse due fasce di copertura sul canale. I dettagli dei tetti non sono leggibili.'),
  })
addReference('rialto-roof-photo-2024', 'Rialto Bridge from roof terrace, Venice', 'Gerda Arendt · Wikimedia Commons',
  'https://commons.wikimedia.org/wiki/File:Rialto_Bridge_from_roof_terrace,_Venice.jpg', {
    depiction: bi('20 September 2024', '20 settembre 2024'), rights: bi('CC0 1.0', 'CC0 1.0'), acquisition: 'inspected',
    limits: bi('Taken from the Fondaco dei Tedeschi terrace, the photograph shows the north shop row’s grey-covered roof stepping with the ramps and the gabled roof over the central arch. It is unscaled.',
      'Scattata dalla terrazza del Fondaco dei Tedeschi, la fotografia mostra la copertura grigia della fila di botteghe a nord, che scende a gradoni con le rampe, e il tetto a capanna sopra l’arco centrale. È priva di scala.'),
  })
// The two Library of Congress photochroms bracket c. 1886 and 1913. Their colours were added in printing.
// No. 1185 shares Canaletto's viewpoint from the south, with Palazzo Dolfin-Manin's portico in front and the
// crenellated Fondaco beyond. No. 1101 is taken from a quay on the other bank; its side is not asserted.
const rialtoPrintViews = {
  1185: bi('Taken from the south, as Canaletto’s view is, with the portico of Palazzo Dolfin-Manin in front and the crenellated Fondaco dei Tedeschi beyond, the print shows the pitched roof of the southern shop row stepping with the ramps and the gabled roof over the central arch.',
    'Ripresa da sud, come la veduta di Canaletto, con il portico di Palazzo Dolfin-Manin in primo piano e il Fondaco dei Tedeschi merlato sullo sfondo, la stampa mostra il tetto a falde della fila di botteghe a sud, che scende a gradoni con le rampe, e il tetto a capanna sopra l’arco centrale.'),
  1101: bi('Taken from a quay on the opposite bank to no. 1185, the print shows the pitched roof of the shop row facing the camera stepping with the ramps and the gabled roof over the central arch.',
    'Ripresa da una riva sulla sponda opposta rispetto al n. 1185, la stampa mostra il tetto a falde della fila di botteghe rivolta all’obiettivo, che scende a gradoni con le rampe, e il tetto a capanna sopra l’arco centrale.'),
}
for (const [id, print, lccn] of [['rialto-photochrom-1185', '1185', '2001701016'], ['rialto-photochrom-1101', '1101', '2001701017']]) {
  addReference(id, `The Rialto Bridge, Venice, Italy · photochrom print no. ${print}`, 'Photochrom Print Collection, Library of Congress · Wikimedia Commons',
    `https://commons.wikimedia.org/wiki/File:The_Rialto_Bridge,_Venice,_Italy-LCCN${lccn}.jpg`, {
      title: bi(`The Rialto Bridge, Venice · photochrom no. ${print}`, `Il ponte di Rialto, Venezia · fotocromo n. ${print}`),
      record: `LCCN ${lccn}`, depiction: bi('Between 1890 and 1900', 'Tra il 1890 e il 1900'),
      rights: bi('Public domain', 'Pubblico dominio'), acquisition: 'inspected',
      limits: bi(`${rialtoPrintViews[print].en} It is unscaled, and its colours were added in printing, so it supports the roof form but not its colour.`,
        `${rialtoPrintViews[print].it} È priva di scala e i colori furono aggiunti in stampa, perciò documenta la forma della copertura ma non il suo colore.`),
    })
}
const rialtoPrintRoof = bi(
  'Each of the two photochroms of about 1890–1900 shows the pitched roof of the shop row facing it, stepping with the ramps, and the gabled roof over the central arch; no. 1185 shows the southern row. The central gable and the general layout follow them, and the row a print does not show is inferred from the symmetric plan. The model gives each shop its own gable, so the shop roofs are schematic and the roof stays C. Pitches, levels and covering are estimated.',
  'Ciascuno dei due fotocromi del 1890–1900 circa mostra il tetto a falde della fila di botteghe rivolta all’obiettivo, che scende a gradoni con le rampe, e il tetto a capanna sopra l’arco centrale; il n. 1185 mostra la fila a sud. Il tetto centrale e la disposizione generale li seguono, e la fila non visibile in una stampa è dedotta dalla pianta simmetrica. Il modello assegna a ogni bottega un proprio tetto a capanna, perciò le coperture delle botteghe sono schematiche e il tetto resta C. Pendenze, quote e manto sono stimati.')
const rialtoCarriedRoof = bi(
  'Canaletto’s view of the 1740s, taken from the south, and the photochrom no. 1185 from the same side show the pitched roof of the southern shop row and the gabled roof over the central arch; photochrom no. 1101 shows the row facing its camera on the other bank. That roof form is carried between the dated views through this edition, and a row not shown is inferred from the symmetric plan. The model gives each shop its own gable, so the shop roofs are schematic and the roof stays C. Pitches, levels and covering are estimated.',
  'La veduta di Canaletto degli anni 1740, ripresa da sud, e il fotocromo n. 1185 dallo stesso lato mostrano il tetto a falde della fila di botteghe a sud e il tetto a capanna sopra l’arco centrale; il fotocromo n. 1101 mostra la fila rivolta al suo obiettivo sull’altra sponda. Quella forma di copertura è riportata a questa edizione tra le vedute datate, e una fila non mostrata è dedotta dalla pianta simmetrica. Il modello assegna a ogni bottega un proprio tetto a capanna, perciò le coperture delle botteghe sono schematiche e il tetto resta C. Pendenze, quote e manto sono stimati.')
const rialtoPrints = ['rialto-photochrom-1185', 'rialto-photochrom-1101']

/** Edition-specific attribute evidence that replaces a site form's defaults. */
export const siteEvidence = {
  'ponte-di-rialto': {
    c1600: {
      roof: { grade: 'C', sourceIds: ['c1600-arzenti'], note: bi(
        'Arzenti’s view of 1620–1630 shows the stone arch with its two arcaded shop rows under low roofs and the pedimented central arch. The bridge and its shops were finished in 1591, so their roofs stood in 1600, but the view is 20–30 years later and schematic, and the model gives each shop its own gable, so the roof stays C. Pitches, levels and covering are estimated.',
        'La veduta di Arzenti del 1620–1630 mostra l’arcata in pietra con le due file di botteghe porticate sotto tetti bassi e l’arco centrale con il timpano. Il ponte e le botteghe furono finiti nel 1591, perciò i loro tetti esistevano nel 1600, ma la veduta è più tarda di 20–30 anni e schematica, e il modello dà a ogni bottega un proprio timpano, perciò il tetto resta C. Pendenze, quote e manto sono stimati.') },
    },
    c1729: {
      roof: { grade: 'C', sourceIds: ['rialto-canaletto'], note: bi(
        'Canaletto’s view of the 1740s, taken from the south, shows the pitched roof of the southern shop row and the gabled roof over the central arch. The central gable and the general layout follow it, and the northern row is inferred from the symmetric plan. The painted perspective is pictorial and the model gives each shop its own gable, so the shop roofs are schematic and the roof stays C. Pitches, levels and covering are estimated.',
        'La veduta di Canaletto degli anni 1740, ripresa da sud, mostra il tetto a falde della fila di botteghe a sud e il tetto a capanna sopra l’arco centrale. Il tetto centrale e la disposizione generale la seguono, e la fila a nord è dedotta dalla pianta simmetrica. La prospettiva dipinta è pittorica e il modello assegna a ogni bottega un proprio tetto a capanna, perciò le coperture delle botteghe sono schematiche e il tetto resta C. Pendenze, quote e manto sono stimati.') },
    },
    1846: {
      footprint: { grade: 'C', sourceIds: ['rialto-rondelet-1841'], note: bi(
        'Rondelet’s measured drawing (1837 in French, 1841 in Italian: p. 26 and Tav. IV) is the survey nearest to this edition. A re-check of the built model on 29 November 2026 found its footprint dimensions between the end piers within the audit’s tolerances. The intrados is a segment of his 38.44 m circle, 28.2 m wide 6.39 m below the crown against his 28.83 m chord. The abutment faces stand 27.6 m apart at the atlas zero, which provisionally stands in for the mean water. The model has 22.9 m between the balustrades, a 6.45 m street, 3.2 m side lanes and 5.01 m shop rows. Six 3.25 m shop bays run on each side of a loggia 6.83 m wide with a 4.46 m opening. The stepped deck runs 45.8 m between the end piers, as the plate’s shop rows do, against 46.6 m at the ground. The end landings and flights added after that re-check follow the layout of Tav. III, fig. 1, as a second re-check on the same day confirmed, but not all of its dimensions. The San Marco landing stops 2.0 m short of the plan, before the buildings, so its side flights are 1.6 m wide where the plan draws about 3.7 m. Every flight runs about 9.3 m to reach the scene’s quay, where the plan’s side flights run about 5–6 m. Those approaches miss the plan by more than the audit’s tolerance, so the footprint is C, although the bridge between the end piers matches the drawing.',
        'Il disegno di rilievo di Rondelet (1837 in francese, 1841 in italiano: p. 26 e tav. IV) è il rilievo più vicino a questa edizione. Un ricontrollo del modello costruito, il 29 novembre 2026, ha trovato le misure della sua impronta tra i piloni d’estremità entro le tolleranze della verifica. L’intradosso è un segmento del suo cerchio di 38,44 m, largo 28,2 m a 6,39 m sotto la chiave contro la sua corda di 28,83 m. Le facce delle spalle distano 27,6 m allo zero dell’atlante, che fa provvisoriamente le veci dell’acqua media. Il modello ha 22,9 m tra le balaustre, una strada di 6,45 m, salite laterali di 3,2 m e file di botteghe di 5,01 m. Sei campate di botteghe di 3,25 m corrono su ciascun lato di una loggia larga 6,83 m con un’apertura di 4,46 m. L’impalcato a gradini corre per 45,8 m tra i piloni d’estremità, come le file di botteghe della tavola, contro 46,6 m al suolo. I pianerottoli e le scale d’estremità aggiunti dopo quel ricontrollo seguono la disposizione della tav. III, fig. 1, come ha confermato un secondo ricontrollo lo stesso giorno, ma non tutte le sue misure. Il pianerottolo di San Marco si ferma 2,0 m prima della pianta, davanti agli edifici, perciò le sue rampe laterali sono larghe 1,6 m dove la pianta ne disegna circa 3,7. Ogni rampa corre per circa 9,3 m fino alla fondamenta della scena, dove le rampe laterali della pianta corrono per circa 5–6 m. Questi approdi mancano la pianta oltre la tolleranza della verifica, perciò l’impronta ha grado C, benché il ponte tra i piloni d’estremità corrisponda al disegno.') },
      height: { grade: 'C', sourceIds: ['rialto-rondelet-1841'], note: bi(
        'Rondelet’s measured drawing (1841, Tav. IV) is the survey nearest to this edition. Re-checks of the built model on 29 November 2026 found most of its heights within the audit’s 1 m target. The arch rises 6.5 m to a crown 7.5 m above the atlas zero, which provisionally stands in for the mean water, against Rondelet’s 6.39 m and the plate’s 7.47 m, and the deck’s crown is 1.7 m above the intrados. The lanes’ line follows the plate’s within 0.07 m, read as the balustrade cap less its 0.87 m height, falling 4.8–4.9 m from the crown to 21.24 m out, and the shop cornices stand 5.4 m above it. The loggia’s opening rises 7.42 m and its apex 8.73 m above the deck. The end landings stand 0.3–0.4 m above the top of the steps the plate draws, and the side flights have its risers of about 0.13 m. But the flights descend 3.87 m to the scene’s quay at the atlas zero, with 30 risers, where the plate’s descend about 2.0 m to the fondamenta, with 15–16. That relative height misses the plate by 1.9 m, because the scene draws the quay at the level of the water, so the height stays C.',
        'Il disegno di rilievo di Rondelet (1841, tav. IV) è il rilievo più vicino a questa edizione. I ricontrolli del modello costruito, il 29 novembre 2026, hanno trovato la maggior parte delle sue quote entro l’obiettivo di 1 m della verifica. L’arco sale di 6,5 m fino a una chiave a 7,5 m sopra lo zero dell’atlante, che fa provvisoriamente le veci dell’acqua media, contro i 6,39 m di Rondelet e i 7,47 m della tavola, e la chiave dell’impalcato sta 1,7 m sopra l’intradosso. La linea delle salite segue quella della tavola entro 0,07 m, letta come la copertina della balaustra meno i suoi 0,87 m di altezza, scendendo di 4,8–4,9 m dalla chiave a 21,24 m dal centro, e le cornici delle botteghe stanno 5,4 m più in alto. L’apertura della loggia sale a 7,42 m e il suo colmo a 8,73 m sopra l’impalcato. I pianerottoli d’estremità stanno 0,3–0,4 m sopra la sommità dei gradini disegnati nella tavola, e le rampe laterali ne hanno le alzate di circa 0,13 m. Ma le scale scendono di 3,87 m fino alla fondamenta della scena, allo zero dell’atlante, con 30 alzate, dove quelle della tavola scendono di circa 2,0 m fino alla fondamenta, con 15–16. Questa quota relativa manca la tavola di 1,9 m, perché la scena disegna la fondamenta alla quota dell’acqua, perciò l’altezza resta C.') },
      roof: { grade: 'C', sourceIds: ['rialto-canaletto', ...rialtoPrints], note: rialtoCarriedRoof },
    },
    c1863: { roof: { grade: 'C', sourceIds: ['rialto-canaletto', ...rialtoPrints], note: rialtoCarriedRoof } },
    c1886: { roof: { grade: 'C', sourceIds: rialtoPrints, note: rialtoPrintRoof } },
    1913: { roof: { grade: 'C', sourceIds: rialtoPrints, note: rialtoPrintRoof } },
    1997: {
      roof: { grade: 'C', sourceIds: ['rialto-orthophoto-1996', 'rialto-orthophoto-1998', 'rialto-roof-photo-2024'], note: bi(
        'The August 1996 and 9 July 1998 frames bracket the edition and show the two shop-row roofs and the central roof in plan. Their profile is not legible there. The central gable follows the 2024 photograph, which shows continuous roofs stepping down the ramps; the model’s separate gable over each shop is schematic.',
        'I fotogrammi dell’agosto 1996 e del 9 luglio 1998 precedono e seguono l’edizione e mostrano in pianta le coperture delle due file di botteghe e quella centrale. Il loro profilo non vi è leggibile. Il tetto a capanna centrale segue la fotografia del 2024, che mostra coperture continue a gradoni lungo le rampe; il tetto a capanna distinto per ogni bottega nel modello è schematico.') },
    },
    today: {
      roof: { grade: 'C', sourceIds: ['rialto-roof-photo-2024'], note: bi(
        'The photograph of 20 September 2024 shows the gabled roof over the central arch and the shop-row roofs as continuous slopes stepping down the ramps under a grey covering. The model runs the ridges along the rows and steps the roofs at the shop divisions. The opposite row, pitches and levels are inferred.',
        'La fotografia del 20 settembre 2024 mostra il tetto a capanna sopra l’arco centrale e le coperture delle botteghe come falde continue che scendono a gradoni lungo le rampe sotto un manto grigio. Il modello dispone i colmi lungo le file e fa scendere le falde a gradoni fra una bottega e l’altra. La fila opposta, le pendenze e le quote sono dedotte.') },
    },
  },
  'san-giorgio-maggiore': {
    1997: {
      height: { grade: 'C', sourceIds: ['san-giorgio-mazzoleni-south', 'san-giorgio-mazzoleni-transverse', '1997'], note: bi(
        'The church and monastery take pipeline heights inferred from their type. The bell tower follows Mazzoleni’s 1970 survey, which puts the roof seat at about 56–57 m and the apex at about 69–70.5 m above the drawn church grade. The tower’s threshold and its tie to ZMPS are unknown, so the tower’s own wall card keeps a placeholder grade for that datum.',
        'Chiesa e monastero hanno altezze dedotte dalla tipologia tramite la pipeline. Il campanile segue il rilievo di Mazzoleni del 1970, che colloca l’imposta della copertura a circa 56–57 m e la punta a circa 69–70,5 m sopra il piano di campagna disegnato per la chiesa. La soglia del campanile e il raccordo allo ZMPS restano ignoti, perciò la scheda del muro del campanile mantiene un grado segnaposto per quel riferimento.') },
      roof: { grade: 'C', sourceIds: ['san-giorgio-bon-1997', 'mase-orthophoto-1994-1998'], note: bi(
        'Bon’s photograph shows the dome, the tower’s green cladding and the monastery’s pitched roofs, and the August 1996 frame shows the roofs in plan. Pitches and coverings are inferred.',
        'La fotografia di Bon mostra la cupola, il rivestimento verde del campanile e i tetti a falde del monastero; il fotogramma dell’agosto 1996 mostra i tetti in pianta. Pendenze e manti sono dedotti.') },
      appearance: { grade: 'C', sourceIds: ['san-giorgio-bon-1997'], note: bi(
        'Bon’s photograph depicts the white façade, the dome and the brick tower with its green cladding. The drawn walls use generic finishes, so the appearance stays C.',
        'La fotografia di Bon raffigura la facciata bianca, la cupola e il campanile in laterizio con il rivestimento verde. I muri disegnati hanno finiture generiche, perciò l’aspetto resta C.') },
    },
    today: {
      height: { grade: 'C', sourceIds: ['arpav-ctrn-edifici', 'san-giorgio-mazzoleni-south', 'san-giorgio-mazzoleni-transverse'], note: bi(
        'The church body takes its CTRN eaves and the monastery ranges take pipeline heights inferred from their type. The bell tower follows Mazzoleni’s 1970 survey, as in 1997, which puts the roof seat at about 56–57 m and the apex at about 69–70.5 m above the drawn church grade. The tower’s threshold and its tie to ZMPS remain unknown.',
        'Il corpo della chiesa ha la gronda CTRN e i corpi del monastero hanno altezze dedotte dalla tipologia tramite la pipeline. Il campanile segue il rilievo di Mazzoleni del 1970, come nel 1997, che colloca l’imposta della copertura a circa 56–57 m e la punta a circa 69–70,5 m sopra il piano di campagna disegnato per la chiesa. Restano ignoti la soglia del campanile e il raccordo allo ZMPS.') },
      roof: { grade: 'C', sourceIds: ['san-giorgio-photo-2023'], note: bi(
        'The 2023 photograph shows the dome, the tower’s green cladding and the monastery’s pitched tiled roofs. Pitches and coverings are inferred.',
        'La fotografia del 2023 mostra la cupola, il rivestimento verde del campanile e i tetti a falde in coppi del monastero. Pendenze e manti sono dedotti.') },
      appearance: { grade: 'C', sourceIds: ['san-giorgio-photo-2023'], note: bi(
        'The 2023 photograph depicts the white façade, the dome and the brick tower with its green cladding. The drawn walls use generic finishes, so the appearance stays C.',
        'La fotografia del 2023 raffigura la facciata bianca, la cupola e il campanile in laterizio con il rivestimento verde. I muri disegnati hanno finiture generiche, perciò l’aspetto resta C.') },
    },
  },
  // The plans, views and photographs the forms cite cannot measure height; the CTRN survey of the standing building can.
  // 1913 takes the same reading in src/fondaco-1913-evidence.js.
  'fondaco-dei-tedeschi': Object.fromEntries(['c1729', '1846', 'c1863', 'c1886', '1997', 'today'].map((eraId) => [eraId, {
    height: { grade: 'C', sourceIds: ['arpav-ctrn-edifici', 'fondaco-dei-tedeschi-osm'], note: bi(
      'The walls keep the model’s 21.8 m eaves in every edition from c. 1729. CTRN record 2848228, wholly within the mapped outline, and record 2848960, about 87% within it, measure the standing building at 21.06 m and 20.08 m from foot to eaves. The building rebuilt after the 1505 fire still stands, so the height is carried to this edition at C. Window levels and arch heights are schematic.',
      'I muri mantengono la gronda del modello a 21,8 m in tutte le edizioni dal 1729 circa. La scheda CTRN 2848228, interamente compresa nella sagoma cartografata, e la scheda 2848960, compresa per circa l’87%, misurano l’edificio esistente a 21,06 m e 20,08 m dal piede alla gronda. L’edificio ricostruito dopo l’incendio del 1505 è ancora in piedi, perciò l’altezza è riportata a questa edizione con grado C. Le quote delle finestre e delle arcate sono schematiche.') },
  }])),
}

export const positionSources = Object.fromEntries(places.filter(({ id }) => sites[id]).map((place) => [
  place.id,
  addReference(`${place.id}-osm`, place.name, 'OpenStreetMap', place.coordinateSource, {
    acquisition: 'atlas', rights: bi('ODbL 1.0', 'ODbL 1.0'),
    limits: bi('Modern reference location. Earlier positions inferred from period context.', 'Riferimento per la posizione attuale. Posizioni precedenti dedotte dal contesto storico.'),
  }),
]))
const placesWithEvidence = new Set([...Object.keys(sites), 'santa-lucia', 'via-garibaldi', 'sacca-fisola', 'giardini-della-biennale'])
const atlasPrimary = new Map([
  ['https://www.clevelandart.org/art/1949.565', '1500'],
  ['https://commons.wikimedia.org/wiki/File:Venice_center_1913_map.jpg', '1913'],
])
export const placeEvents = Object.fromEntries(places.filter(({ id }) => placesWithEvidence.has(id)).map((place) => [
  place.id,
  place.observations.map((observation) => {
    const base = observation.url.includes('ct001653') ? 'c1729' : observation.url.includes('ct000630') ? 'c1886' : atlasPrimary.get(observation.url)
    const id = `${place.id}-${observation.year}`
    const sourceId = base && !atlasPrimary.has(observation.url)
      ? addReference(id, observation.source, observation.source, observation.url, {
        acquisition: 'atlas', rights: bi('No known reuse restrictions', 'Nessuna restrizione nota al riuso'),
        depiction: base === 'c1729' ? bi('Ughi plan, c. 1729', 'Pianta di Ughi, 1729 circa') : bi('Survey date unknown', 'Data del rilievo ignota'),
        publication: bi(`Published c. ${observation.year}`, `Pubblicata nel ${observation.year} circa`),
      })
      : base ?? addReference(id, observation.source, observation.source, observation.url)
    return {
      id, earliest: observation.year, latest: observation.year, title: observation.title,
      note: observation.text, sourceIds: [sourceId], status: base ? 'period-depiction' : 'record-needed',
    }
  }),
]))
// Place observations that date a change in the dated event list cite every linked source of that event and carry the
// basis of its date (research/data/period-city/events.json; test/place-event-sources.test.js).
const catalogueEvents = {
  "rialto-stone-bridge": { basis: "primary", sources: [
    ["Andrea Morosini, Historia Veneta, year 1591, in Degl’istorici delle cose veneziane, vol. VII (Venice: Lovisa, 1720), pp. 144–145 · Internet Archive",
      "https://archive.org/details/bub_gb_ZjPtKFLZmKcC/page/n147/mode/1up"],
    ["Italia.it, Ponte di Rialto",
      "https://www.italia.it/it/veneto/venezia/ponte-di-rialto"],
    ["Conoscere Venezia, Ponte di Rialto (Malgarotto)",
      "https://www.conoscerevenezia.it/?p=22584"],
    ["Giovanni Stringa (ed.), Francesco Sansovino, Venetia città nobilissima et singolare (Venice: Salicato, 1604), book VIII, f. 254r–v · Internet Archive",
      "https://archive.org/details/bub_gb_quW_I_UcAEQC/page/n610/mode/1up"],
    ["Inscription dated 1591 on the Rialto bridge · Wikimedia Commons",
      "https://commons.wikimedia.org/wiki/File:Inscription_Ponte_Rialto.jpg"],
  ] },
  "redentore-built": { basis: "primary", sources: [
    ["Flaminio Corner, Notizie storiche delle chiese e monasteri di Venezia (1763), on the consecration of 27 September 1592",
      "https://www.conoscerevenezia.it/?p=24543"],
    ["Venice Tourism, Redentore",
      "https://www.venice-tourism.com/en/luoghi/dorsoduro-district/redentores-church"],
  ] },
  "accademia-iron-bridge": { basis: "primary", sources: [
    ["Gazzetta uffiziale di Venezia, no. 263, 18 November 1854, non-official part",
      "https://archive.org/details/GUV1854-11/page/n98/mode/1up"],
    ["Rosaria Revellini, Ponte dell’Accademia, pp. 284–289",
      "https://air.iuav.it/handle/11578/275735"],
    ["Venice Tourism, Accademia bridge",
      "https://www.venice-tourism.com/en/places/san-marco-district/accademia-bridge"],
    ["Giuseppe Tassini, Curiosità veneziane, 2nd edition (Venezia, 1872), archive.org scan, passage on the Campo della Carità",
      "https://archive.org/details/bub_gb_O6jAykzH6-sC"],
    ["Gazzetta uffiziale di Venezia, May 1852, Notizie recentissime, Venezia 10 maggio",
      "https://archive.org/details/GUV1852-05/page/n47/mode/1up"],
  ] },
  "scalzi-iron-bridge": { basis: "primary", sources: [
    ["Gazzetta uffiziale di Venezia, no. 97, 30 April 1858, p. 1, non-official part",
      "https://archive.org/details/GUV1858-04/page/n117/mode/1up"],
    ["Alessia Rosada and Carlos Travaini, Canal Grande di Venezia, Ponte degli Scalzi",
      "https://www.canalgrandevenezia.it/palazzi-canal-grande/lato-destro/103-ponti-degli-scalzi"],
  ] },
  "scalzi-stone-bridge": { basis: "primary", sources: [
    ["Gazzetta di Venezia, 29 October 1934, p. V, L’inaugurazione del Ponte agli Scalzi",
      "https://archive.org/details/GV1934-10/page/n211/mode/1up"],
    ["Alessia Rosada and Carlos Travaini, Canal Grande di Venezia, Ponte degli Scalzi",
      "https://www.canalgrandevenezia.it/palazzi-canal-grande/lato-destro/103-ponti-degli-scalzi"],
    ["Treccani, Venezia",
      "https://www.treccani.it/enciclopedia/venezia/"],
  ] },
  "salute-built": { basis: "independent", sources: [
    ["Venice Tourism, Santa Maria della Salute",
      "https://www.venice-tourism.com/en/places/dorsoduro-district/church-salute"],
    ["Flaminio Corner, Notizie storiche delle chiese e monasteri di Venezia, e di Torcello (Padova, 1758), pp. 455–456",
      "https://archive.org/details/notiziestoriched00corn/page/n528/mode/1up"],
    ["Basilica di Santa Maria della Salute, La Basilica",
      "https://basilicasalutevenezia.it/la-basilica/"],
  ] },
  "biennale-first-pavilions": { basis: "independent", sources: [
    ["La Biennale di Venezia, History of the Biennale Arte",
      "https://www.labiennale.org/en/history-biennale-arte"],
    ["Académie royale de Belgique, motion on the Belgian pavilion at the Venice Biennale, Bulletin de la Classe des Beaux-Arts, 4 (1993), p. 201 (Persée)",
      "https://www.persee.fr/doc/barb_0378-0716_1993_num_4_7_20168"],
    ["Institut français, The French Pavilion at the Venice Biennale",
      "https://www.institutfrancais.com/en/french-pavilion-venice-biennale"],
  ] },
  "campanile-collapse": { basis: "primary", sources: [
    ["The Washington Times, 15 July 1902, p. 3, “Historic tower of St. Marks falls” (Library of Congress, Chronicling America)",
      "https://www.loc.gov/resource/sn87062245/1902-07-15/ed-1/?sp=3"],
    ["Procuratoria di San Marco, Il campanile",
      "https://www.basilicasanmarco.it/basilica/campanile-2/"],
  ] },
  "campanile-rebuilt": { basis: "primary", sources: [
    ["The Richmond Palladium and Sun-Telegram, 25 April 1912, p. 8, “A new campanile dedicated today” (Library of Congress, Chronicling America)",
      "https://www.loc.gov/resource/sn86058226/1912-04-25/ed-1/?sp=8"],
    ["Procuratoria di San Marco, Il campanile",
      "https://www.basilicasanmarco.it/basilica/campanile-2/"],
  ] },
  "ponte-della-costituzione": { basis: "independent", sources: [
    ["Venice Tourism, Constitution Bridge",
      "https://www.venice-tourism.com/en/places/santa-croce-district/constitution-bridge-aka-calatrava-bridge"],
    ["Il Post, Tutti i guai del ponte di Calatrava a Venezia, 27 October 2018",
      "https://www.ilpost.it/2018/10/27/ponte-calatrava-venezia-difetti/"],
    ["Margherita Toffolon, Il ponte di Calatrava a Venezia: una storia (in)finita?, Il Giornale dell’Architettura, 21 February 2022",
      "https://ilgiornaledellarchitettura.com/2022/02/21/il-ponte-di-calatrava-a-venezia-una-storia-infinita/"],
  ] },
}
const placeObservationEvents = {
  "ponte-di-rialto-1588": "rialto-stone-bridge",
  "il-redentore-1577": "redentore-built",
  "il-redentore-1592": "redentore-built",
  "ponte-dell-accademia-1854": "accademia-iron-bridge",
  "ponte-degli-scalzi-1858": "scalzi-iron-bridge",
  "ponte-degli-scalzi-1934": "scalzi-stone-bridge",
  "santa-maria-della-salute-1687": "salute-built",
  "giardini-della-biennale-1907": "biennale-first-pavilions",
  "ponte-di-rialto-1592": "rialto-stone-bridge",
  "campanile-di-san-marco-1902": "campanile-collapse",
  "campanile-di-san-marco-1912": "campanile-rebuilt",
  "ponte-della-costituzione-2008": "ponte-della-costituzione",
}

addReference('rialto-size', 'Ponte di Rialto', 'Italia.it', 'https://www.italia.it/it/veneto/venezia/ponte-di-rialto')
addReference('rialto-inscription-1591', 'Inscription Ponte Rialto', 'Abxbay · Wikimedia Commons', 'https://commons.wikimedia.org/wiki/File:Inscription_Ponte_Rialto.jpg', {
  depiction: bi('Photographed 3 June 2011', 'Fotografata il 3 giugno 2011'), rights: bi('CC BY-SA 3.0', 'CC BY-SA 3.0'), acquisition: 'inspected',
  limits: bi('The photograph shows a dedication slab on the bridge reading “Paschale Ciconia Venetiar. Duce anno Christi MDXCI urbis conditae MCLXX”, followed by the three procurators in charge. It dates the bridge to 1591 but not the opening to pedestrians or the completion of the shops.',
    'La fotografia mostra una lapide dedicatoria sul ponte con la scritta «Paschale Ciconia Venetiar. Duce anno Christi MDXCI urbis conditae MCLXX», seguita dai nomi dei tre procuratori incaricati. Data il ponte al 1591, ma non l’apertura ai pedoni né il completamento delle botteghe.'),
})
// Petrecca and, separately, Malgarotto's chronicle date the closed arch to 1590; the August crossing rests on Malgarotto alone.
// Morosini's history and Stringa's eyewitness description date the completed bridge and shops to 1591; the inscription dates the bridge.
const rialtoArch = placeEvents['ponte-di-rialto'].find(({ earliest }) => earliest === 1590)
rialtoArch.sourceIds.push('rialto-dbi-da-ponte')
rialtoArch.status = 'corroborated'
const rialtoCompleted = placeEvents['ponte-di-rialto'].find(({ earliest }) => earliest === 1591)
// The San Polo review records and building draws list this event as ponte-di-rialto-1592, its earlier date.
rialtoCompleted.id = 'ponte-di-rialto-1592'
rialtoCompleted.sourceIds.push('rialto-stringa-1604', 'rialto-inscription-1591', 'rialto-malgarotto-1592')
rialtoCompleted.status = 'contemporary-record'
addReference('rialto-dbi-da-ponte', 'Da Ponte, Antonio', 'Mauro Petrecca · Dizionario Biografico degli Italiani, vol. 32 (1986)',
  'https://www.treccani.it/enciclopedia/antonio-da-ponte_(Dizionario-Biografico)/', {
    publication: bi('1986', '1986'), acquisition: 'inspected',
    limits: bi('States that the vault of the bridge was completed in the course of 1590 and that the shops were then begun on Da Ponte’s design. It gives neither the month nor the date pedestrians first crossed, nor the completion of the shops.',
      'Afferma che nel corso del 1590 fu completata la volta del ponte e che si iniziarono quindi le botteghe su progetto di Da Ponte. Non indica il mese, né la data del primo passaggio dei pedoni, né il completamento delle botteghe.'),
  })
Object.assign(evidenceSources['ponte-di-rialto-1591'], {
  archive: 'Internet Archive', record: 'Degl’istorici delle cose veneziane, vol. VII (Venice: Lovisa, 1720), pp. 144–145',
  publication: bi('This edition 1720', 'Edizione del 1720'), acquisition: 'inspected', rights: bi('Public domain', 'Pubblico dominio'),
  limits: bi('Under 1591, Morosini records that the building of the Rialto bridge was brought to completion, in stone after the Senate’s decision of 1587, with one arch, three streets and two rows of shops. He gives no month.',
    'Sotto il 1591 Morosini registra che la costruzione del ponte di Rialto fu portata a termine, in pietra dopo la decisione del Senato del 1587, con un solo arco, tre vie e due file di botteghe. Non indica il mese.'),
})
addReference('rialto-stringa-1604', 'Venetia città nobilissima et singolare, ed. Giovanni Stringa · Ponte nuovo di Rialto', 'Internet Archive',
  'https://archive.org/details/bub_gb_quW_I_UcAEQC/page/n610/mode/1up', {
    record: 'Venice: Salicato, 1604 · book VIII, f. 254r–v', publication: bi('1604', '1604'), acquisition: 'inspected',
    rights: bi('Public domain', 'Pubblico dominio'),
    limits: bi('Stringa, who saw the foundations himself, gives the first stone as 9 June 1588 and the work as finished a little under three years later. He describes the twenty-four shops and transcribes the 1591 inscription. He gives no month for the completion.',
      'Stringa, che vide di persona le fondamenta, data la prima pietra al 9 giugno 1588 e il compimento dell’opera a poco meno di tre anni dopo. Descrive le ventiquattro botteghe e trascrive l’iscrizione del 1591. Non indica il mese del compimento.'),
  })
addReference('rialto-malgarotto-1592', 'Giovanni Malgarotto · Il ponte di Rialto', 'Conoscere Venezia', 'https://www.conoscerevenezia.it/?p=22584', {
  publication: bi('Il Gazzettino, 25 September 1925 and 20 April 1931', 'Il Gazzettino, 25 settembre 1925 e 20 aprile 1931'), acquisition: 'inspected',
  limits: bi('Malgarotto writes that the twenty-four shops were not finished until 1592. He cites no record for that year.',
    'Malgarotto scrive che le ventiquattro botteghe furono finite soltanto nel 1592. Non cita alcun documento per quell’anno.'),
})
addReference('campanile-cap', 'Campanile', 'Procuratoria di San Marco', 'https://www.basilicasanmarco.it/basilica/campanile-2/')
addReference('guglie-earlier', 'Ponte di Cannaregio', 'Giuseppe Tassini / Conoscere Venezia', 'https://www.conoscerevenezia.it/?p=37190')
addReference('guglie-accessibilita', 'Ponte delle Guglie · scheda 10', 'Valeria Tatano · Università Iuav di Venezia', 'https://hdl.handle.net/11578/274793', {
  limits: bi('The profile identifies a movable timber form in the 1500 woodcut and documents two ramps on opposite sides of the bridge in 1987.', 'La scheda identifica un ponte mobile in legno nella xilografia del 1500 e documenta due rampe sui lati opposti del ponte nel 1987.'),
})
addReference('arsenale-gates', 'Porta monumentale dell’Arsenale', 'Giuseppe Tassini / Conoscere Venezia', 'https://www.conoscerevenezia.it/?p=36418', {
  limits: bi('Dates additions around the land portal. The water-gate towers need separate works records.', 'Data le aggiunte attorno al portale di terra. Per le torri della porta d’acqua servono documenti di cantiere specifici.'),
})
addReference('arsenale-lions', 'Arsenale', 'Enciclopedia Italiana', 'https://www.treccani.it/enciclopedia/arsenale_(Enciclopedia-Italiana)/')
evidenceSources['arsenale-carlevarijs'].url = 'https://www.metmuseum.org/art/collection/search/397540'
addReference('arsenale-carlevarijs-bridge', 'Luca Carlevarijs · Le porte dell’Arsenale', 'Getty Research Institute',
  'https://archive.org/details/gri_33125008240109/page/n130/mode/1up', {
    record: 'Plate 62', publication: bi('1703', '1703'), acquisition: 'inspected',
    limits: bi('The frontal view shows the ramps and railings of the outer timber bridge. The diagonal bracing between the towers belongs to the water gate.', 'La veduta frontale mostra le rampe e i parapetti del ponte esterno in legno. Le controventature diagonali tra le torri appartengono alla porta d’acqua.'),
  })
addReference('arsenale-canaletto-painting', 'Canaletto · View of the entrance to the Arsenal', 'Wikimedia Commons',
  'https://commons.wikimedia.org/wiki/File:View_of_the_entrance_to_the_Arsenal_by_Canaletto,_1732.jpg', {
    depiction: bi('c. 1730–33', '1730–33 circa'), acquisition: 'inspected',
  })
addReference('arsenale-paoletti', 'Ermolao Paoletti · Il Fiore di Venezia, vol. II (1839), p. 193', 'Getty Research Institute',
  'https://archive.org/download/ilfioredivenezia02paol_0/page/n276.jpg', {
    record: 'p. 193', publication: bi('1839', '1839'),
    limits: bi('The account places the marble bridge with statues at the land portal.', 'Il testo colloca il ponte marmoreo con statue presso il portale di terra.'),
  })
addReference('arsenale-ponti', 'Carlo Ponti · Portale dell’Arsenale', 'Wikimedia Commons',
  'https://commons.wikimedia.org/wiki/File:Ponti,_Carlo_(ca._1823-1893)_-_Venezia_-_Portale_dell%27Arsenale.jpg', {
    depiction: bi('c. 1860–70', '1860–70 circa'), acquisition: 'inspected',
  })
addReference('arsenale-naya', 'Carlo Naya · Venezia, Arsenale', 'Wikimedia Commons',
  'https://commons.wikimedia.org/wiki/File:Naya,_Carlo_(1816-1882)_-_n._10_-_Venezia_-_Arsenale.jpg', {
    record: 'No. 10', depiction: bi('By 1882', 'Entro il 1882'), acquisition: 'inspected',
  })
addReference('arsenale-photochrom', 'The entrance to the Arsenal, Venice, Italy', 'Library of Congress',
  'https://www.loc.gov/pictures/item/2001701052/', {
    record: '2001701052', depiction: bi('c. 1890–1900', '1890–1900 circa'), acquisition: 'inspected',
  })
addReference('arsenale-cotterill', 'H. B. Cotterill · Italy from Dante to Tasso', 'Internet Archive',
  'https://archive.org/details/italyfromdanteto1919cott/page/n407/mode/1up', {
    publication: bi('1919', '1919'), acquisition: 'inspected',
    limits: bi('The foreground iron bridge is outside the towers. The photograph’s exposure date and the bridge’s installation date are unknown.', 'Il ponte in ferro in primo piano è all’esterno delle torri. La data dello scatto e quella di posa del ponte sono ignote.'),
  })
addReference('arsenale-baedeker', 'Venezia · Baedeker’s Northern Italy', 'University of Texas Libraries',
  'https://maps.lib.utexas.edu/maps/historical/venezia_italy_1913.jpg', {
    publication: bi('1913', '1913'), acquisition: 'inspected',
    limits: bi('The guidebook linework is too coarse to date either bridge.', 'Il disegno della guida è troppo schematico per datare i due ponti.'),
  })
addReference('arsenale-outer-osm', 'Ponte de l’Arsenal / del Paradiso', 'OpenStreetMap',
  'https://www.openstreetmap.org/way/555838876', { acquisition: 'atlas', rights: bi('ODbL 1.0', 'ODbL 1.0') })
addReference('arsenale-inner-osm', 'Ponte del Piazzale del Porto', 'OpenStreetMap',
  'https://www.openstreetmap.org/way/555839483', { acquisition: 'atlas', rights: bi('ODbL 1.0', 'ODbL 1.0') })
addReference('arsenale-outer-photo', 'Ponte de l’Arsenal / del Paradiso', 'Wikimedia Commons',
  'https://commons.wikimedia.org/wiki/File:Arsenale_4154.JPG', { acquisition: 'inspected' })
addReference('arsenale-inner-photo', 'Ponte del Piazzale del Porto', 'Wikimedia Commons',
  'https://commons.wikimedia.org/wiki/File:Arsenale_IMG_4157.JPG', { acquisition: 'inspected' })
addReference('arsenale-inner-gate-photo', 'Ponte del Piazzale del Porto', 'Wikimedia Commons',
  'https://commons.wikimedia.org/wiki/File:Venice_servitiu_91.jpg', { acquisition: 'inspected' })
addReference('arsenale-miozzi', 'Ponte de l’Arsenal o del Paradiso', 'Conoscere Venezia',
  'https://www.conoscerevenezia.it/?p=36411', {
    limits: bi('Attributes the present outer design to Eugenio Miozzi in the 1930s.', 'Attribuisce il progetto attuale del ponte esterno a Eugenio Miozzi negli anni Trenta.'),
  })
addReference('fondaco-canaletto', 'Veduta di Rialto · dettaglio del Fondaco', 'Giovanni Antonio Canal, dettaglio riprodotto da OMA',
  'https://cdn.sanity.io/images/5azy6oei/production/1dc1c8ca86ae373bb5d8e0ea80b5b9a2d31a3b5b-1024x771.jpg', {
    depiction: bi('c. 1727, dated by the OMA dossier', '1727 circa, secondo il dossier OMA'), acquisition: 'inspected',
    limits: bi('The cropped view shows the flared chimney caps above the canal front. The courtyard is outside the view.', 'Il dettaglio mostra i comignoli svasati sopra il prospetto sul canale. Il cortile è fuori campo.'),
  })
addReference('fondaco-oma', 'Il Fondaco dei Tedeschi', 'OMA', 'https://www.oma.com/projects/il-fondaco-dei-tedeschi', {
  depiction: bi('2016 conversion', 'Riuso del 2016'),
  limits: bi('Documents the converted building and roof terrace. The date of the earlier glazing is unresolved.', 'Documenta l’edificio dopo il riuso e la terrazza in copertura. La data della vetrata precedente resta incerta.'),
})

export function datedEvent(id, earliest, latest, en, it, note, sourceIds, status = 'record-needed') {
  return { id, earliest, latest, title: bi(en, it), note, sourceIds, status }
}

addReference('campanile-sanudo-1513', 'I diarii di Marino Sanuto, vol. XVI (1886), col. 140', 'Getty Research Institute · Internet Archive',
  'https://archive.org/details/idiariidimarinos16sanu/page/n81/mode/1up', {
    record: 'col. 140, April 1513', publication: bi('1886', '1886'), acquisition: 'inspected',
    limits: bi('Sanudo’s diary for April 1513 records a young patrician killed falling from the scaffolding of the San Marco campanile, “che si lavora la zima”, whose top was then being built. It does not date the 1489 lightning strike or the placing of the angel.',
      'Il diario di Sanudo dell’aprile 1513 registra la morte di un giovane patrizio caduto dalle impalcature del campanile di San Marco, «che si lavora la zima», la cui sommità era allora in costruzione. Non data il fulmine del 1489 né la collocazione dell’angelo.'),
  })
placeEvents['campanile-di-san-marco'].unshift(datedEvent('campanile-cap-replacement', 1489, 1513, 'Timber cap and subsequent spire', 'Copertura lignea e cuspide successiva',
  bi('Lightning tore off the spire in 1489. A plank roof covered the tower until restoration after the 1511 earthquake. The angel was placed on the new spire on 6 July 1513. Sanudo’s diary records work on the top of the tower in April 1513, which supports the end of the interval. The 1489 lightning strike and the day of the angel rest on the Procuratoria alone.',
    'Un fulmine divelse la cuspide nel 1489. Un tetto di tavole coprì il campanile fino al restauro seguito al terremoto del 1511. L’angelo fu collocato sulla nuova cuspide il 6 luglio 1513. Il diario di Sanudo registra lavori alla sommità della torre nell’aprile 1513, il che conferma la fine dell’intervallo. Il fulmine del 1489 e il giorno dell’angelo si basano solo sulla Procuratoria.'),
  ['1500', 'campanile-cap', 'campanile-sanudo-1513']))
placeEvents['ponte-delle-guglie'].unshift(datedEvent('guglie-stone-replacement', 1580, 1580, 'Stone and brick crossing', 'Ponte in pietra e laterizio',
  bi('The stone crossing replaced the documented timber predecessor. Confirm the original works record.', 'Il ponte in pietra sostituì il precedente in legno documentato. Verificare il documento originale di cantiere.'), ['guglie-earlier', 'ponte-delle-guglie-1823']))
export const arsenaleCrossings = {
  '1500': datedEvent('arsenale-early-gateway', 1500, 1500, 'Gateway ensemble depicted', 'Complesso degli ingressi raffigurato',
    bi('The woodcut shows the land portal and the twin water-gate towers. Rigging partly hides the outer canal, and structures between the towers are unclear. The model estimates the gates’ proportions and ornament and omits both crossings.',
      'La xilografia mostra il portale di terra e le due torri della porta d’acqua. Il sartiame nasconde in parte il canale esterno e le strutture tra le torri restano indistinte. Il modello stima le proporzioni e le decorazioni degli ingressi e omette entrambi i ponti.'),
    ['1500'], 'period-depiction'),
  c1600: datedEvent('arsenale-crossings-c1600', 1600, 1600, 'Crossings unresolved for c. 1600', 'Attraversamenti incerti per il 1600 circa',
    bi('No dated plan or view of about 1600 that shows the water gate has been read. Scolari’s plan, dated 1603–1655, draws the Arsenale at too small a scale to show a crossing between the towers, so the model omits both crossings.',
      'Non è stata letta alcuna pianta o veduta datata intorno al 1600 che mostri la porta d’acqua. La pianta di Scolari, datata 1603–1655, disegna l’Arsenale a una scala troppo piccola per mostrare un passaggio tra le torri, perciò il modello omette entrambi gli attraversamenti.'),
    ['c1600']),
  c1729: datedEvent('arsenale-outer-timber', 1703, 1733, 'Outer timber bridge in the engravings and views', 'Ponte esterno in legno nelle incisioni e nelle vedute',
    bi('For c. 1729, Carlevarijs’s 1703 plate 62 and Canaletto’s c. 1730–33 views support the peaked timber predecessor of Ponte de l’Arsenal. The bracing between the towers belongs to the water gate. The model omits an inner crossing. Plate 63 chiefly shows the land portal and towers, whose sculpture and details are simplified.',
      'Per il 1729 circa, la tavola 62 di Carlevarijs del 1703 e le vedute di Canaletto del 1730–33 circa documentano il predecessore in legno del ponte de l’Arsenal, con le rampe che salgono verso il centro. Le controventature tra le torri appartengono alla porta d’acqua. Il modello omette il ponte interno. La tavola 63 mostra soprattutto il portale di terra e le torri, di cui il modello semplifica sculture e dettagli.'),
    ['arsenale-carlevarijs-bridge', 'arsenale-canaletto', 'arsenale-canaletto-painting', 'arsenale-carlevarijs'], 'period-depiction'),
  '1846': datedEvent('arsenale-crossings-unresolved', 1846, 1846, 'Crossings unresolved on the plan', 'Attraversamenti incerti nella pianta',
    bi('The 1846 plan and available views leave both water-gate crossings unresolved, so the model omits them. Paoletti’s 1839 account places the marble bridge with statues at the land portal.',
      'La pianta del 1846 e le vedute disponibili lasciano incerti entrambi gli attraversamenti presso la porta d’acqua, perciò il modello li omette. Paoletti nel 1839 colloca il ponte marmoreo con statue presso il portale di terra.'),
    ['1846', 'arsenale-paoletti']),
  c1863: datedEvent('arsenale-inner-iron-ponti', 1860, 1870, 'Inner iron bridge in Ponti’s photograph', 'Ponte interno in ferro nella fotografia di Ponti',
    bi('Ponti’s photograph from c. 1860–70 shows open water outside the towers and a low iron span with railings just inside them. The c. 1863 model shows the inner crossing and leaves the outer site open.',
      'La fotografia di Ponti del 1860–70 circa mostra il canale libero davanti alle torri e un ponte ribassato in ferro con parapetti subito al loro interno. Il modello del 1863 circa mostra il ponte interno e lascia libero il tratto esterno.'),
    ['arsenale-ponti'], 'period-depiction'),
  c1886: datedEvent('arsenale-inner-iron-photochrom', 1890, 1900, 'Inner iron bridge in the later photochrom', 'Ponte interno in ferro nella fotocromia successiva',
    bi('Naya’s photograph, taken by 1882, and the c. 1890–1900 photochrom bracket the c. 1886 edition. They show open water outside the towers and support the position and arched ironwork of the low inner bridge.',
      'La fotografia di Naya, scattata entro il 1882, e la fotocromia del 1890–1900 circa precedono e seguono rispettivamente l’edizione del 1886 circa. Mostrano il canale libero davanti alle torri e documentano la posizione e la struttura ad arco del ponte ribassato interno in ferro.'),
    ['arsenale-photochrom', 'arsenale-naya'], 'period-depiction'),
  '1913': datedEvent('arsenale-outer-iron-publication', 1919, 1919, 'Photograph of the outer iron bridge published', 'Pubblicazione della fotografia del ponte esterno in ferro',
    bi('The 1913 model carries forward the inner iron crossing. The finial beside the east tower appears in the c. 1890–1900 photochrom and in a photograph published in 1919 that shows a low outer iron bridge. Its exposure and installation dates are unknown, and the 1913 guidebook is too coarse to date either bridge. The model omits the outer crossing.',
      'Il modello del 1913 mantiene il ponte interno in ferro. Il pinnacolo accanto alla torre orientale compare nella fotocromia del 1890–1900 circa e in una fotografia pubblicata nel 1919 che mostra un ponte esterno ribassato in ferro. La data dello scatto e quella di posa restano ignote, e la guida del 1913 è troppo schematica per datare i due ponti. Il modello omette il ponte esterno.'),
    ['arsenale-cotterill', 'arsenale-photochrom', 'arsenale-baedeker']),
  '1997': datedEvent('arsenale-both-crossings-aerial', 1996, 1996, 'Both crossings visible in the AIMA orthophoto', 'Entrambi i ponti visibili nell’ortofoto AIMA',
    bi('The August 1996 AIMA orthophoto (frame 128130w) shows the position and approximate extent of both crossings. The 1997 model approximates their profiles from modern photographs, with a peaked outer timber deck and a level inner timber deck with short ramps.',
      'L’ortofoto AIMA dell’agosto 1996 (fotogramma 128130w) mostra la posizione e l’estensione approssimativa dei due ponti. Il modello del 1997 ne approssima i profili sulla base di fotografie recenti, con un impalcato esterno in legno rialzato al centro e un impalcato interno in legno con tratto piano e brevi rampe.'),
    ['mase-orthophoto-1994-1998', 'arsenale-outer-photo', 'arsenale-inner-photo'], 'period-depiction'),
  today: datedEvent('arsenale-standing-crossings', 2026, 2026, 'Both standing crossings in the atlas map extract', 'Entrambi i ponti attuali nell’estratto cartografico dell’atlante',
    bi('OpenStreetMap fixes the approximate alignments of Ponte de l’Arsenal (del Paradiso) outside the towers and Ponte del Piazzale del Porto inside. Photographs show the peaked outer timber deck on stone abutments and the level inner timber deck with short ramps. Conoscere Venezia attributes the outer design to Eugenio Miozzi in the 1930s. The inner bridge’s installation date is unknown.',
      'OpenStreetMap documenta gli allineamenti approssimativi del ponte de l’Arsenal (del Paradiso), all’esterno delle torri, e del ponte del Piazzale del Porto, all’interno. Le fotografie mostrano l’impalcato esterno in legno rialzato al centro su spalle in pietra e l’impalcato interno in legno con tratto piano e brevi rampe. Conoscere Venezia attribuisce il progetto del ponte esterno a Eugenio Miozzi negli anni Trenta. La data di posa del ponte interno resta ignota.'),
    ['arsenale-outer-osm', 'arsenale-inner-osm', 'arsenale-outer-photo', 'arsenale-inner-photo', 'arsenale-inner-gate-photo', 'arsenale-miozzi'], 'contemporary-record'),
}

// The c. 1600 record belongs to that edition's card alone, so the signed draws of the other editions keep their events.
export const editionPlaceEvents = {
  arsenale: { c1600: [arsenaleCrossings.c1600] },
  // c. 1600 draws the Trinità precinct, which its clearance of 1631 ends (research/data/period-city/events.json).
  'santa-maria-della-salute': { c1600: [datedEvent('trinita-cleared-for-salute', 1631, 1631, 'Santissima Trinità cleared for the Salute',
    'Demolizione della Santissima Trinità per la Salute', bi('Corner’s eighteenth-century history, reproduced by Conoscere Venezia, dates the clearance of the church, monastery and scuola of the Santissima Trinità for the votive church to 1631.',
      'La storia settecentesca di Corner, riprodotta da Conoscere Venezia, data al 1631 la demolizione della chiesa, del monastero e della scuola della Santissima Trinità per la chiesa votiva.'), ['salute-trinita-history'], 'primary-record')] },
}
placeEvents.arsenale.push(...Object.entries(arsenaleCrossings).filter(([eraId]) => eraId !== 'c1600').map(([, event]) => event),
  datedEvent('arsenale-later-monuments', 1571, 1688, 'Later portal decoration', 'Decorazione successiva del portale',
    bi('Tassini distinguishes the existing Saint Mark emblem from the memorial additions after Lepanto and records a forecourt enclosure in 1682 and trophies in 1688. The Enciclopedia Italiana records several arrivals of the stone lions, especially after Morosini’s 1687 campaign.', 'Tassini distingue l’insegna di San Marco già presente dalle aggiunte celebrative successive a Lepanto e registra la barriera del 1682 e i trofei del 1688. L’Enciclopedia Italiana attesta più arrivi dei leoni in pietra, soprattutto dopo la campagna di Morosini del 1687.'), ['arsenale-gates', 'arsenale-lions']))
placeEvents.arsenale.sort((a, b) => a.earliest - b.earliest)

positionSources['fondaco-dei-tedeschi'] = addReference('fondaco-dei-tedeschi-osm', 'Fondaco dei Tedeschi', 'OpenStreetMap', 'https://www.openstreetmap.org/way/138803475', {
  acquisition: 'atlas', rights: bi('ODbL 1.0', 'ODbL 1.0'),
})
addReference('fondaco-fire', 'Fondaco dei Tedeschi', 'Venice Tourism', 'https://www.venice-tourism.com/en/places/san-marco-district/fondaco-dei-tedeschi')
addReference('fondaco-sanudo-1505', 'I diarii di Marino Sanuto, vol. VI (1881), col. 126', 'Getty Research Institute · Internet Archive',
  'https://archive.org/details/idiariidimarinos06sanu/page/n70/mode/1up', {
    record: 'col. 126, January 1505', publication: bi('1881', '1881'), acquisition: 'inspected',
    limits: bi('Sanudo records that on the night before 28 January fire broke out “a Rialto nel fontego di todeschi” and burned it entirely. The page is headed January 1505 (1504 in the Venetian calendar). It gives no plan of the depot.',
      'Sanudo registra che nella notte precedente il 28 gennaio scoppiò un incendio «a Rialto nel fontego di todeschi», che bruciò interamente. La pagina reca l’intestazione gennaio 1505 (1504 secondo il calendario veneziano). Non fornisce una pianta del fondaco.'),
  })
placeEvents['fondaco-dei-tedeschi'] = [
  datedEvent('fondaco-1505-fire', 1505, 1505, 'Fire destroys earlier depot', 'L’incendio distrugge il fondaco precedente',
    bi('Marin Sanudo’s diary records the fire on the night of 27–28 January 1505. The exact geometry of the earlier depot is unresolved.',
      'Il diario di Marin Sanudo registra l’incendio nella notte tra il 27 e il 28 gennaio 1505. La geometria esatta del fondaco precedente resta incerta.'),
    ['fondaco-fire', 'fondaco-sanudo-1505'], 'contemporary-record'),
  datedEvent('fondaco-2016-intervention', 2016, 2016, 'Conversion and roof terrace', 'Riuso e terrazza in copertura',
    bi('The conservation dossier shows the terrace and renovated Grand Canal façade.', 'La documentazione del restauro mostra terrazza e facciata rinnovata sul Canal Grande.'), ['fondaco-oma']),
]

// Each Santa Croce dated change below first rested on one guide page. The plan's date rule asks for
// a primary record or two independent sources, so each takes a second, independent account.
addReference('costituzione-archiportale-2007', 'Venezia: le due sponde del Canal Grande unite dal quarto ponte', 'Archiportale, 29 August 2007',
  'https://www.archiproducts.com/it/notizie/venezia-le-due-sponde-del-canal-grande-unite-dal-quarto-ponte_10329', {
    title: bi('Venice: the two banks of the Grand Canal joined by the fourth bridge', 'Venezia: le due sponde del Canal Grande unite dal quarto ponte'),
    publication: bi('29 August 2007', '29 agosto 2007'), acquisition: 'inspected',
    limits: bi('Reports that the two side sections were brought on the night of 27–28 July 2007 and the central section along the Grand Canal on the night of 7–8 August.',
      'Riferisce che i due conci laterali furono trasportati nella notte tra il 27 e il 28 luglio 2007 e il concio centrale lungo il Canal Grande nella notte tra il 7 e l’8 agosto.'),
  })
addReference('costituzione-conoscerevenezia', 'Ponte della Costituzione o Calatrava, sul Canal Grande', 'Conoscere Venezia', 'https://www.conoscerevenezia.it/?p=37888', {
  acquisition: 'inspected',
  limits: bi('States that the bridge opened to pedestrians on the night of 11 September 2008.', 'Indica che il ponte fu aperto al transito pedonale la notte dell’11 settembre 2008.'),
})
addReference('campanile-donghi-1913-statistics', 'La ricostruzione del Campanile di S. Marco a Venezia · Dati statistici', 'Daniele Donghi · Giornale del Genio Civile',
  'https://elparondecasa.net/wp-content/uploads/2021/06/daniele-donghi-campanile-di-san-marco-el-paron-de-casa-venezia1600-download-pdf.pdf#page=43', {
    record: 'p. 362', publication: bi('30 June 1913', '30 giugno 1913'), acquisition: 'inspected',
    limits: bi('The report’s statistics list “Caduta del campanile, 14 luglio 1902” and “Inaugurazione del nuovo Campanile, 25 aprile 1912”.',
      'I dati statistici della relazione riportano «Caduta del campanile, 14 luglio 1902» e «Inaugurazione del nuovo Campanile, 25 aprile 1912».'),
  })
addReference('san-giorgio-levi-1890', 'Cesare Augusto Levi · I campanili di Venezia (1890), §67, p. 42', 'Internet Archive',
  'https://archive.org/details/icampanilidivene00levi/page/n43/mode/1up', {
    record: '§67, p. 42', publication: bi('1890', '1890'), acquisition: 'inspected',
    limits: bi('Levi records that the earlier bell tower fell on 27 February 1774 and that the present one, about 63 m high, to a design by Benedetto Buratti, was completed on 24 December 1791. He cites Zanotto and Gallicciolli.',
      'Levi registra che il campanile precedente crollò il 27 febbraio 1774 e che quello attuale, alto circa 63 m, su disegno di Benedetto Buratti, fu compiuto il 24 dicembre 1791. Cita Zanotto e Gallicciolli.'),
  })
addReference('giorgio-cini-census', 'Teatro Verde · Censimento delle architetture italiane dal 1945 ad oggi', 'Ministero della cultura · DGCC',
  'https://censimentoarchitetturecontemporanee.cultura.gov.it/scheda-opera?id=4627', {
    acquisition: 'inspected',
    limits: bi('States that Vittorio Cini established the Fondazione Giorgio Cini in 1951, that work on the Teatro Verde began in September 1952 and that the theatre was inaugurated on 11 July 1954.',
      'Riferisce che Vittorio Cini istituì la Fondazione Giorgio Cini nel 1951, che i lavori del Teatro Verde iniziarono nel settembre 1952 e che il teatro fu inaugurato l’11 luglio 1954.'),
  })
addReference('santa-lucia-vallot-jury-1935', 'Virgilio Vallot · Progetti per Venezia', 'Università Iuav di Venezia · Archivio Progetti',
  'https://web.archive.org/web/20240712155337/https://www5.iuav.it/homepage/webgraphics/IUAV-PAGINE.INTERNE/IUAV-MOSTREONLINE/VALLOT/vallot.htm', {
    title: bi('Virgilio Vallot · Progetti per Venezia (Iuav online exhibition, archived 12 July 2024)', 'Virgilio Vallot · Progetti per Venezia (mostra online Iuav, copia del 12 luglio 2024)'),
    record: 'Relazione [1. stesura], 6 luglio 1935', acquisition: 'inspected',
    limits: bi('The Archivio Progetti exhibition, curated by Sabina Carboni, quotes the jury’s report of 6 July 1935 on the competition for the new Santa Lucia passenger building: after sessions on 5 and 6 July the jury gave first place to Vallot’s project by four votes to three. It also shows his competition drawings, Solutions A and B, dated 1934.',
      'La mostra dell’Archivio Progetti, a cura di Sabina Carboni, cita la relazione della commissione del 6 luglio 1935 sul concorso per il nuovo fabbricato viaggiatori di Santa Lucia: dopo le sedute del 5 e 6 luglio la commissione assegnò il primo posto al progetto di Vallot con quattro voti contro tre. Mostra anche i disegni di concorso, Soluzioni A e B, datati 1934.'),
  })
addReference('santa-lucia-santuario', 'Il Santuario', 'Santuario di Santa Lucia, San Geremia', 'https://www.santuariodilucia.it/en/project/sanctuary/', {
  acquisition: 'inspected',
  limits: bi('States that the church and convent were demolished in 1861–63 for the railway station, after the relics were moved to San Geremia on 11 July 1860.',
    'Indica che chiesa e convento furono demoliti nel 1861–63 per la stazione ferroviaria, dopo la traslazione delle reliquie a San Geremia l’11 luglio 1860.'),
})
addReference('santa-lucia-tassini-1863', 'Curiosità veneziane, “S. Lucia”', 'Giuseppe Tassini · Venezia: Cecchini, 1863, pp. 332–333', 'https://archive.org/details/bub_gb_xDDJWqHXBpEC', {
  publication: bi('1863', '1863'), acquisition: 'inspected',
  limits: bi('Written while the station was being built: the church was destroyed in 1860, after the saint’s body was laid in the parish church.',
    'Scritto mentre si costruiva la stazione: la chiesa fu distrutta nel 1860, dopo la deposizione del corpo della santa nella parrocchiale.'),
})
for (const [place, event, sourceId, status = 'corroborated'] of [
  ['san-stae', 'san-stae-1127', 'san-stae-veneziamuseo'],
  ['san-stae', 'san-stae-1709', 'san-stae-veneziamuseo'],
  ['ponte-della-costituzione', 'ponte-della-costituzione-2007', 'costituzione-archiportale-2007'],
  ['ponte-della-costituzione', 'ponte-della-costituzione-2008', 'costituzione-conoscerevenezia'],
  ['campanile-di-san-marco', 'campanile-di-san-marco-1902', 'campanile-donghi-1913-statistics', 'contemporary-record'],
  ['campanile-di-san-marco', 'campanile-di-san-marco-1912', 'campanile-donghi-1913-statistics', 'contemporary-record'],
  ['san-giorgio-maggiore', 'san-giorgio-maggiore-1791', 'san-giorgio-levi-1890'],
  ['san-giorgio-maggiore', 'san-giorgio-maggiore-1951', 'giorgio-cini-census'],
  // Registered with the early rail yard in evidence-revisions.js.
  ['santa-lucia', 'santa-lucia-1861', 'santa-lucia-tassini'],
  ['santa-lucia', 'santa-lucia-1861', 'santa-lucia-santuario'],
  ['santa-lucia', 'santa-lucia-1861', 'santa-lucia-tassini-1863'],
  ['santa-lucia', 'santa-lucia-1934', 'santa-lucia-vallot-jury-1935', 'contemporary-record'],
]) {
  const dated = placeEvents[place].find(({ id }) => id === event)
  if (!dated) throw new Error('Missing dated event ' + event)
  dated.sourceIds.push(sourceId)
  dated.status = status
}
// The 1934 competition was decided by the jury on 6 July 1935.
placeEvents['santa-lucia'].find(({ id }) => id === 'santa-lucia-1934').latest = 1935
// Tassini (1863) dates the church's destruction to 1860 and the sanctuary to 1861–63.
Object.assign(placeEvents['santa-lucia'].find(({ id }) => id === 'santa-lucia-1861'), { earliest: 1860, latest: 1863 })

placeEvents['ponte-dell-accademia'].push(
  datedEvent('accademia-1986-structure', 1986, 1986, 'Wood-clad steel replaces the timber structure', 'L’acciaio rivestito in legno sostituisce la struttura lignea',
    bi('The works retained the earlier profile. The 1997 edition presents the wood-clad successor.', 'I lavori conservarono il profilo precedente. L’edizione 1997 mostra il ponte successivo rivestito in legno.'), ['accademia-revellini']),
  datedEvent('accademia-2017-2018-restoration', 2017, 2018, 'Recent restoration', 'Restauro recente',
    bi('The recorded restoration began in October 2017 and ended in September 2018.', 'Il restauro documentato iniziò nell’ottobre 2017 e terminò nel settembre 2018.'), ['accademia-revellini']),
)

// Applied last, after the edits above give these observations their final IDs and sources.
for (const observations of Object.values(placeEvents)) {
  for (const observation of observations) {
    const id = placeObservationEvents[/** @type {keyof typeof placeObservationEvents} */ (observation.id)]
    if (!id) continue
    const { basis, sources } = catalogueEvents[id]
    // The card keeps its own references and adds each of the event's links it does not already cite.
    // The event's reference IDs follow its own source order, so two observations of one event share them.
    const cited = new Set(observation.sourceIds.map(sourceId => evidenceSources[sourceId]?.url))
    const eventIds = eventSourceIds(id, sources.map(([title, url]) => ({ title, url })))
    observation.sourceIds = [...observation.sourceIds, ...eventIds.filter(sourceId => !cited.has(evidenceSources[sourceId].url))]
    // A contemporary written record that a reviewer read keeps its more specific label.
    if (observation.status !== 'contemporary-record') observation.status = eventStatus(basis)
  }
}
