import { addReference, bilingual as bi } from './evidence-sources.js'

export const balbiId = 'palazzo-balbi'
export const balbiWallId = 'osm-19269730-f84b955786ac1f67'

const earlyView = addReference('balbi-canaletto-c1722', 'Canaletto · The Grand Canal from Palazzo Balbi towards the Rialto',
  'Ca’ Rezzonico / Fondazione Musei Civici di Venezia', 'https://artsandculture.google.com/asset/_/EgEkBrPss0re6w', {
    title: bi('Canaletto · The Grand Canal from Palazzo Balbi towards the Rialto · c. 1722', 'Canaletto · Il Canal Grande da Ca’ Balbi verso Rialto · 1722 circa'),
    depiction: bi('c. 1722 (1721–1723 in the museum record)', '1722 circa (1721–1723 nella scheda del museo)'),
    acquisition: 'inspected',
    limits: bi('The Rialto end of the façade appears at the left of the canvas. The ground level is partly in shadow.',
      'Il settore del fronte verso Rialto compare sul margine sinistro della tela. Il piano terreno è in parte in ombra.'),
  })
const regatta = addReference('balbi-canaletto-ng938', 'Canaletto · Venice: A Regatta on the Grand Canal, NG938',
  'National Gallery', 'https://www.nationalgallery.org.uk/paintings/canaletto-venice-a-regatta-on-the-grand-canal', {
    title: bi('Canaletto · Venice: A Regatta on the Grand Canal, c. 1735 · NG938', 'Canaletto · Venezia, regata sul Canal Grande, 1735 circa · NG938'),
    depiction: bi('About 1735', '1735 circa'),
    acquisition: 'inspected',
    limits: bi('Regatta apparatus, spectators and cloth obscure parts of the lower façade.',
      'Apparati della regata, spettatori e drappi coprono parte dei livelli inferiori.'),
  })
const carlevarijs = addReference('balbi-carlevarijs-1711', 'Carlevarijs · Regatta on the Grand Canal, 86.PA.599',
  'J. Paul Getty Museum', 'https://www.getty.edu/art/collection/object/103RJ3', {
    title: bi('Carlevarijs · Regatta on the Grand Canal, 1711 · 86.PA.599', 'Carlevarijs · Regata sul Canal Grande, 1711 · 86.PA.599'),
    depiction: bi('1711', '1711'),
    rights: bi('Getty Open Content · CC0', 'Getty Open Content · CC0'),
    acquisition: 'inspected',
  })
const catastici = addReference('balbi-catastici-1740', '1740 Catastici · San Pantalon, Volta de Canal', 'EPFL',
  'https://github.com/epfl-timemachine/venice-1740-landregister/tree/6a01d71595738e168c9290b490c4b1bb408067a7', {
    title: bi('1740 Catastici · San Pantalon, Volta de Canal', 'Catastici del 1740 · San Pantalon, Volta de Canal'),
    rights: bi('Reference citation. Terms for reuse of the transcription are unconfirmed.',
      'Citazione della fonte. Termini di riuso della trascrizione da verificare.'),
    acquisition: 'inspected',
  })
const modernOutline = addReference('balbi-osm-way', 'Palazzo Balbi · OpenStreetMap way 138841411 v8', 'OpenStreetMap contributors',
  'https://www.openstreetmap.org/way/138841411/history/8', {
    title: bi('Palazzo Balbi · OpenStreetMap way 138841411 v8', 'Palazzo Balbi · elemento OpenStreetMap 138841411 v8'),
    rights: bi('ODbL 1.0', 'ODbL 1.0'),
  })
const modernPhoto = addReference('balbi-descouens-2013', 'Didier Descouens · Palazzo Balbi, 2013', 'Wikimedia Commons',
  'https://commons.wikimedia.org/wiki/File:Palazzo_Balbi_(Venice).jpg', {
    rights: bi('CC BY-SA 3.0', 'CC BY-SA 3.0'), acquisition: 'inspected',
  })

const paintings = [earlyView, regatta, carlevarijs]

export const balbiSurfaces = [
  { label: bi('Principal wall faces', 'Superfici murarie principali'), grade: 'B', sourceIds: paintings,
    note: bi('The paintings show a warm pale stone appearance. The stone type, surface finish and exact render colours are inferred.',
      'Le tele mostrano superfici dall’aspetto lapideo di tono chiaro e caldo. La litologia, la finitura e le tinte esatte del modello sono inferite.') },
  { label: bi('Cornices and surrounds', 'Cornici e contorni delle aperture'), grade: 'B', sourceIds: paintings,
    note: bi('The depicted profiles project from the wall and catch the light. The trim material and the amount of projection are inferred.',
      'I profili raffigurati sporgono dal muro e riflettono la luce. Il materiale e l’aggetto delle cornici sono inferiti.') },
  { label: bi('Openings', 'Aperture'), grade: 'B', sourceIds: paintings,
    note: bi('Pairs of windows flank a round-headed triplet on each of the two principal floors. Canaletto’s regatta shows six oval attic lights. The earlier Canaletto shows ovals on the visible end, and Carlevarijs renders the attic openings as horizontal slits. The model follows Canaletto for that detail. The dimensions are inferred. The dark faces indicate shadow, and the joinery finish is unresolved.',
      'Ai due piani nobili, coppie di finestre affiancano una trifora a tutto sesto. Nella regata di Canaletto si vedono sei oculi ovali nel sottotetto. La veduta precedente dello stesso pittore mostra oculi ovali nel settore visibile, mentre Carlevarijs raffigura aperture orizzontali. Per questo dettaglio il modello segue Canaletto. Le dimensioni sono inferite. Le superfici scure indicano l’ombra e la finitura dei serramenti resta incerta.') },
  { label: bi('Base and water portals', 'Basamento e portali d’acqua'), grade: 'B', sourceIds: [earlyView, regatta],
    note: bi('Canaletto shows the jointed base, the main portal and a smaller one toward Rialto. Shadow, boats and regatta fittings obscure parts of the base. The model simplifies the two visible portals. The tone and dimensions are illustrative. The joint pattern and partly obscured openings are omitted.',
      'Canaletto mostra i giunti del basamento, il portale principale e uno minore verso Rialto. Ombra, barche e apparati della regata coprono parte del basamento. Il modello semplifica i due portali visibili. Tinta e misure sono indicative. Il disegno dei giunti e le aperture in parte coperte sono omessi.') },
  { label: bi('Visible roof slopes', 'Falde visibili'), grade: 'B', sourceIds: [carlevarijs, regatta],
    note: bi('Visible roof areas are red-brown. Clay tile is an inference from the depicted appearance. The exact colour, pitch and ridge are inferred.',
      'Le superfici visibili della copertura hanno un tono bruno-rossastro. L’aspetto raffigurato suggerisce i coppi. La tinta esatta, la pendenza e il colmo sono inferiti.') },
  { label: bi('Roof obelisks', 'Obelischi sul tetto'), grade: 'B', sourceIds: paintings,
    note: bi('The regatta views show two pale tapered obelisks. The earlier Canaletto shows one at the edge of the frame. Their stone type, height and placement on the slope are inferred.',
      'Le vedute di regata mostrano due obelischi chiari e affusolati. Nella veduta precedente di Canaletto se ne vede uno al margine dell’inquadratura. Il tipo di pietra, l’altezza e la posizione sulla falda sono inferiti.') },
  { label: bi('Returns and hidden roof', 'Fianchi e falde nascoste'), grade: 'C', sourceIds: [carlevarijs, modernOutline],
    note: bi('A short return is visible in the 1711 painting. The plain returns and hidden slopes complete the model schematically. The rear courts and their finishes remain unresolved.',
      'Il dipinto del 1711 mostra un breve tratto del fianco. I fianchi senza dettagli e le falde nascoste completano il modello in forma schematica. Le corti posteriori e le loro finiture restano da verificare.') },
]

/** @param {string} eraId @param {string} id */
export function balbiEvidenceFor(eraId, id) {
  if (eraId !== 'c1729' || (id !== balbiId && id !== balbiWallId)) return
  const note = bi('The dated views bracket c. 1729. The 1740 tax register records a Balbi residence at the bend. The reconstructed front follows the atlas wall beside the Rio di Ca’ Foscari. The base map retains schematic massing behind it.',
    'Le vedute datate precedono e seguono il 1729 circa. Il registro fiscale del 1740 documenta una residenza Balbi alla volta del Canal Grande. Il fronte ricostruito segue il muro dell’atlante presso il rio di Ca’ Foscari. Dietro il fronte restano i volumi schematici della carta di base.')
  return {
    id: balbiId,
    area: 'dorsoduro',
    state: 'present',
    form: bi('Palazzo Balbi · Grand Canal frontage', 'Palazzo Balbi · fronte sul Canal Grande'),
    note,
    sourceIds: [...paintings, 'c1729', catastici, 'cadastre-1808', modernOutline, modernPhoto],
    events: [],
    attributes: {
      position: { grade: 'B', sourceIds: ['c1729', earlyView, catastici],
        note: bi('Ughi places the bend and the canal mouth. Held-out shoreline points differ by about 12.5 m RMS. The exact frontage within the bend is inferred from later mapping.',
          'Ughi colloca la volta e lo sbocco del rio. I controlli indipendenti lungo le rive hanno uno scarto quadratico medio di circa 12,5 m. La posizione precisa sulla curva è inferita dalle carte successive.') },
      footprint: { grade: 'C', sourceIds: ['cadastre-1808', catastici, modernOutline],
        note: bi('The 26.47 m front follows the existing tile edge, compared against the 1808 parcel 11922 and the modern outline. The front range closes schematically within the mapped footprint.',
          'Il fronte di 26,47 m segue il lato della sagoma nel tassello, confrontato con la particella 11922 del 1808 e con la sagoma odierna. Il corpo sul canale si chiude schematicamente entro la sagoma in mappa.') },
      height: { grade: 'C', sourceIds: [...paintings, modernPhoto],
        note: bi('Eaves at 22 m and the 26.05 m ridge are estimates from relative proportions.',
          'La gronda a 22 m e il colmo a 26,05 m sono stime basate sulle proporzioni.') },
      roof: { grade: 'B', sourceIds: [regatta, carlevarijs],
        note: bi('The paintings show a pitched covering, a continuous front eave and two obelisks. The exact roof geometry is inferred.',
          'I dipinti raffigurano una copertura a falde, la gronda continua sul fronte e due obelischi. La geometria esatta è inferita.') },
      appearance: { grade: 'B', sourceIds: paintings,
        note: bi('The façade and roof notes identify the depicted surfaces. All sRGB values used in the model are illustrative.',
          'Le note sul fronte e sul tetto indicano le superfici raffigurate. I valori sRGB del modello sono indicativi.') },
      date: { grade: 'B', sourceIds: [...paintings, catastici], note },
    },
  }
}
