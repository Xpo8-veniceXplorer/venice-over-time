import { caDaMosto, mostoModel, mostoSources } from './ca-da-mosto.js'

const bi = (en, it) => ({ en, it })
const romanFoot = 0.2968

export const farsetti = 'medieval-ca-farsetti'
export const loredan = 'medieval-ca-loredan'
export const timberHouse = 'medieval-riva-del-carbon-timber'
export const arcadeReading = 'possible-loredan'

export const arcadeView = {
  label: bi('Grand Canal arcades', 'Arcate sul Canal Grande'),
  camera: { center: [12.33386, 45.43648], zoom: 18, pitch: 57, bearing: 148 },
}

const dorigo = 'med-dorigo'
const moro = 'med-loredan-1866'
const malgarotto = 'med-farsetti-1930'
const photograph = 'med-farsetti-2018'

export const arcadeSources = {
  ...mostoSources,
  [photograph]: {
    title: 'Canale grande Venedig 2018-04-16 – 2 6, Wikimedia Commons',
    url: 'https://commons.wikimedia.org/wiki/File:Canale_grande_Venedig_2018-04-16_-_2_6.jpg',
    rights: bi(
      'Citation only. File licence and credit appear on the image record.',
      'Solo citazione. La scheda della fotografia riporta la licenza e i crediti.',
    ),
  },
  [moro]: {
    title: 'Gianjacopo Fontana (1865) and Marco Moro, plate published by Giuseppe Kier (1866), Ca’ Loredan',
    url: 'https://www.conoscerevenezia.it/?p=1077',
    rights: bi(
      'Citation only. Fontana’s 1865 description and Moro’s 1866 plate record a later phase.',
      'Solo citazione. La descrizione di Fontana del 1865 e la tavola di Moro del 1866 documentano una fase successiva.',
    ),
  },
  [malgarotto]: {
    title: 'Giovanni Malgarotto, Il Gazzettino, 6 April 1930, La famiglia e il palazzo Farsetti',
    url: 'https://www.conoscerevenezia.it/?p=51573',
    rights: bi(
      'Citation only. Modern transcription CC BY-NC-SA 4.0.',
      'Solo citazione. Trascrizione moderna con licenza CC BY-NC-SA 4.0.',
    ),
  },
}

// Frontage midpoints and orientation use the local OpenFreeMap building outlines.
// Width and depth are Dorigo's Roman-foot dimensions. Elevations are in metres.
const c1200Models = {
  [farsetti]: {
    front: [12.333798, 45.436482], bearing: 149,
    width: 79 * romanFoot, depth: 100 * romanFoot,
    eaves: 9.6, ridgeRise: 2.8,
    sections: [22, 35, 22], portico: [2, 5, 2], loggia: [4, 8, 4],
    sourceIds: [malgarotto, photograph],
    summary: bi(
      'Dorigo places the rebuilding after the 1147 demolition and publishes a plan of 79 × 100 Roman feet (23.45 × 29.68 m). The canal front follows his early reconstruction. Malgarotto reports a different chronology. Height and roof profile are schematic.',
      'Dorigo colloca la ricostruzione dopo la demolizione del 1147 e pubblica una pianta di 79 × 100 piedi romani (23,45 × 29,68 m). Il fronte sul canale segue la sua ipotesi sulla fase più antica. Malgarotto riferisce una cronologia diversa. Altezza e profilo del tetto sono schematici.',
    ),
    evidence: [
      {
        grade: 'C', sourceId: dorigo, label: bi('Plan proportions used for the model', 'Proporzioni di pianta usate nel modello'),
        note: bi('Dorigo’s published dimensions describe the surviving building envelope. The atlas carries those dimensions back to c. 1200 as an inferred position and outline (C).',
          'Le misure pubblicate da Dorigo descrivono l’ingombro dell’edificio conservato. Posizione e sagoma riferite al 1200 circa sono inferenze (C).'),
      },
      {
        grade: 'B', sourceId: dorigo, label: bi('Surviving fabric, late 1200s or later', 'Parti conservate, fine Duecento o oltre'),
        note: bi('Dorigo associates the wider central openings and waterleaf capitals with a partial late-13th-century renewal. The ground portico has been heavily altered. He cautions that both palaces were enlarged and interpreted in 19th-century restorations.',
          'Dorigo associa le aperture centrali più larghe e i capitelli a foglie d’acqua a un rifacimento parziale di fine Duecento. Il portico è stato molto rimaneggiato. Dorigo avverte che entrambi i palazzi furono ampliati e reinterpretati nei restauri ottocenteschi.'),
      },
      {
        grade: 'C', sourceId: dorigo, label: bi('Reconstructed bays and stonework', 'Arcate e elementi lapidei ricostruiti'),
        note: bi('Note 151 proposes 2 + 5 + 2 portico openings and 4 + 8 + 4 loggia openings over 22 + 35 + 22 Roman feet. The loggia uses paired shafts and rounded arches. The plain supports use marble as a material analogy. Dorigo tentatively links the reused Corinthian bases to the 1204 spoils. The model omits them and uses a schematic common base level.',
          'La nota 151 propone 2 + 5 + 2 fornici al portico e 4 + 8 + 4 alla loggia su 22 + 35 + 22 piedi romani. La loggia ha colonnine binate e archi a tutto sesto. Il marmo dei sostegni semplificati è proposto per analogia. Dorigo collega con riserva le basi corinzie di reimpiego al bottino del 1204. La scena le omette e adotta una quota di base comune e indicativa.'),
      },
      {
        grade: 'B', sourceId: photograph, label: bi('Restored frontage in 2018', 'Fronte restaurato nel 2018'),
        note: bi('The photograph shows later floors, a balustrade and the altered lower portico. The photograph records the restored frontage in 2018.',
          'La fotografia mostra i piani aggiunti, la balaustra e il portico inferiore rimaneggiato. La foto documenta il fronte restaurato nel 2018.'),
      },
      {
        grade: 'C', sourceId: malgarotto, label: bi('Alternative building history', 'Cronologia alternativa'),
        note: bi('Malgarotto reports a tradition of an earlier principal front toward San Luca and a late-15th-century rebuilding facing the canal. The display follows Dorigo’s reading of the canal-front masonry and plan. Its detailed bay placement remains provisional.',
          'Malgarotto riferisce una tradizione di un fronte principale verso San Luca e di una ricostruzione sul canale a fine Quattrocento. La scena segue la lettura di murature e pianta di Dorigo per il fronte sul canale. La posizione delle singole arcate resta ipotetica.'),
      },
    ],
  },
  [loredan]: {
    front: [12.334071, 45.436600], bearing: 152,
    width: 70 * romanFoot, depth: 100 * romanFoot,
    eaves: 9.3, ridgeRise: 2.8,
    sections: [18, 33, 18], portico: [0, 5, 0], loggia: [3, 7, 3],
    sourceIds: [moro],
    summary: bi(
      'Dorigo dates the portico and first-floor loggia to the late twelfth or early thirteenth century. The arcade may postdate the c. 1200 view. The optional reconstruction uses his 70 × 100 Roman-foot plan (20.78 × 29.68 m).',
      'Dorigo data il portico e la loggia del primo piano alla fine del XII o all’inizio del XIII secolo. Le arcate potrebbero essere posteriori al 1200 circa. La ricostruzione facoltativa adotta la sua pianta di 70 × 100 piedi romani (20,78 × 29,68 m).',
    ),
    evidence: [
      {
        grade: 'C', sourceId: dorigo, label: bi('Plan proportions used for the model', 'Proporzioni di pianta usate nel modello'),
        note: bi('Dorigo’s published dimensions describe the surviving building envelope. The atlas carries those dimensions back to c. 1200 as an inferred position and outline (C).',
          'Le misure pubblicate da Dorigo descrivono l’ingombro dell’edificio conservato. Posizione e sagoma riferite al 1200 circa sono inferenze (C).'),
      },
      {
        grade: 'B', sourceId: dorigo, label: bi('Surviving lower façade', 'Facciata inferiore conservata'),
        note: bi('Dorigo identifies Greek-marble shafts with entasis (a slight swelling), acanthus-palmette portico capitals and paired basket capitals after the third and before the third-from-last loggia opening. He records a portico column footing 50 cm below the level at which he observed it and lower than Farsetti’s. The carving above the loggia is 14th-century. Both buildings were interpreted in 19th-century restorations.',
          'Dorigo riconosce fusti di marmo greco con entasi (un lieve rigonfiamento), capitelli ad acanto-palmetta al portico e capitelli binati a paniere dopo il terzo e prima del terzultimo fornice della loggia. Indica una quota di posa delle colonne del portico interrata di 50 cm e più bassa di quella di Ca’ Farsetti. Le sculture sopra la loggia sono trecentesche. Entrambi gli edifici furono reinterpretati nei restauri ottocenteschi.'),
      },
      {
        grade: 'B', sourceId: moro, label: bi('1865 description and 1866 plate', 'Descrizione del 1865 e veduta del 1866'),
        note: bi('The description records five lower arches, thirteen upper arches and Greek-marble shafts, alongside balconies and added floors. These are Fontana’s 1865 counts. Moro’s plate shows the later frontage in 1866. The ground floor already included later alterations. The same account’s proposed early-eleventh-century date differs from Dorigo’s.',
          'La descrizione registra cinque arcate inferiori, tredici superiori e fusti di marmo greco, insieme a balconi e piani aggiunti. Il conteggio è di Fontana, 1865. La veduta di Moro mostra il fronte nel 1866. Il piano terra comprendeva già rimaneggiamenti. La datazione all’inizio dell’XI secolo proposta dallo stesso testo differisce da quella di Dorigo.'),
      },
      {
        grade: 'C', sourceId: dorigo, label: bi('Optional c. 1200 reconstruction', 'Ricostruzione facoltativa del 1200 circa'),
        note: bi('The display proportions five portico and thirteen loggia openings to Dorigo’s 18 + 33 + 18 Roman-foot sections, scaled to the 70-foot overall width. Opening widths, wall finish, base level, height and roof profile are schematic. Later carving, balconies and floors are omitted.',
          'La scena distribuisce cinque fornici del portico e tredici della loggia nelle sezioni di 18 + 33 + 18 piedi romani indicate da Dorigo, proporzionate ai 70 piedi complessivi. Larghezze dei fornici, finitura muraria, quota di base, altezza e profilo del tetto sono indicativi. Sono esclusi sculture, balconi e piani successivi.'),
      },
    ],
  },
  [timberHouse]: {
    front: [12.333609, 45.436408], bearing: 149,
    width: 7.6, depth: 10.8, eaves: 4.3, ridgeRise: 2,
    sourceIds: [],
    summary: bi('A representative timber house, 7.6 × 10.8 m, with a shingle roof. Dorigo documents timber buildings and wood shingles in twelfth-century Venice. This example illustrates the type at an inferred site and does not identify a historical parcel.',
      'Casa tipo in legno di 7,6 × 10,8 m con tetto di scandole. Dorigo documenta edifici lignei e coperture in scandole nella Venezia del XII secolo. L’ubicazione dell’esempio è ipotetica e il lotto storico resta ignoto.'),
    evidence: [],
  },
}

const modelsByEra = { c1200: c1200Models, c1346: { [caDaMosto]: mostoModel } }
const noArcadeModels = {}

export function arcadeModelsFor(eraId) {
  return Object.hasOwn(modelsByEra, eraId) ? modelsByEra[eraId] : noArcadeModels
}

export function arcadeRecord(id, eraId) {
  const models = arcadeModelsFor(eraId)
  return Object.hasOwn(models, id) ? models[id] : undefined
}

export function arcadeFootprint(model) {
  const radians = model.bearing * Math.PI / 180
  const [lng, lat] = model.front
  const northScale = 2 * Math.PI * 6371008.8 / 360
  const eastScale = northScale * Math.cos(lat * Math.PI / 180)
  const point = (x, y) => [
    lng + (x * Math.cos(radians) + y * Math.sin(radians)) / eastScale,
    lat + (y * Math.cos(radians) - x * Math.sin(radians)) / northScale,
  ]
  const half = model.width / 2
  return [point(-half, 0), point(half, 0), point(half, model.depth), point(-half, model.depth), point(-half, 0)]
}
