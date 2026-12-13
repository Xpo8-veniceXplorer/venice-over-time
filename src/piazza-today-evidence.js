import { addReference, bilingual as bi } from './evidence-sources.js'
import { clockTowerTodayId, procuratieTodayId } from './piazza-today.js'

const restoration = addReference('procuratie-vecchie-restoration', 'Procuratie · History and Restoration', 'Generali',
  'https://www.generali.com/procuratie/Procuratie-History-Restoration', {
    title: bi('Procuratie · History and Restoration', 'Procuratie · Storia e restauro'),
    limits: bi('The history dates the rebuilding by Bon and Sansovino to 1538. It gives no survey of the modelled openings.',
      'La storia data al 1538 il completamento della ricostruzione di Bon e Sansovino. Non fornisce un rilievo delle aperture modellate.'),
  })
const history = 'san-marco-muve-clock-phases'
const faces = 'san-marco-muve-clock-faces'
const strikers = 'san-marco-muve-clock-strikers'
const core = 'san-marco-clock-core-osm'
const clockPosition = bi('The mapped central body and the fronts of the two wings locate the opening towards the Mercerie. The depth of the wings and the width of the passage are approximate.',
  'Il corpo centrale e i fronti delle due ali sulla mappa localizzano il passaggio verso le Mercerie. La profondità delle ali e la larghezza del passaggio sono indicative.')
const northPosition = bi('The model follows the two mapped wall segments between the Ala Napoleonica and the west wing of the Clock Tower. It shows a shallow relief in front of the walls.',
  'Il modello segue i due tratti di muro cartografati tra l’Ala Napoleonica e l’ala ovest della Torre dell’Orologio. Un basso rilievo precede i muri.')

const inferred = (sourceIds, note) => ({ grade: 'C', sourceIds, note })

const clock = {
  form: bi('Clock Tower · Piazza front', 'Torre dell’Orologio · fronte sulla Piazza'),
  note: bi('The passage below the astronomical dial leads from the Piazza into the Mercerie. The strikers stand above the terrace on a raised support.',
    'Il passaggio sotto il quadrante astronomico conduce dalla Piazza alle Mercerie. I Mori si trovano su un sostegno rialzato sopra la terrazza.'),
  attributes: {
    position: inferred([core, 'today'], clockPosition),
    footprint: inferred([core, 'today'], clockPosition),
    height: inferred(['today', strikers], bi('The 24 m map height guides the central body and figures. The model adds an estimated 1.8 m lift for the bell and figures. The tier levels and overall height are approximate.',
      'La quota cartografica di 24 m orienta il corpo centrale e le figure. Il modello aggiunge un rialzo stimato di 1,8 m per la campana e le figure. Le quote degli ordini e l’altezza complessiva sono indicative.')),
    roof: inferred([history, strikers], bi('MUVE describes the terrace, the bell and the two bronze strikers. The parapet and the raised support are schematic.',
      'MUVE descrive la terrazza, la campana e i due battitori in bronzo. Il parapetto e il sostegno rialzato sono schematici.')),
    appearance: inferred([history, faces], bi('The open arch and enamelled dial follow the museum account. The colours and wing openings are approximate. The dial omits the moving indications and the model omits sculptural detail.',
      'L’arco passante e il quadrante smaltato seguono la descrizione del museo. Colori e aperture delle ali sono indicativi. Il modello omette le indicazioni mobili del quadrante e i dettagli scultorei.')),
    date: inferred([history, strikers], bi('The central tower opened in 1499. The side wings followed, and the bell and strikers were raised in the nineteenth century.',
      'Il corpo centrale fu inaugurato nel 1499. Le ali furono aggiunte in seguito e la campana e i Mori furono rialzati nell’Ottocento.')),
  },
}

const north = {
  form: bi('Procuratie Vecchie · north arcade', 'Procuratie Vecchie · portico nord'),
  note: bi('The Procuratie Vecchie line the north side of the Piazza. The relief represents only the façade facing the square.',
    'Le Procuratie Vecchie delimitano il lato nord della Piazza. Il rilievo rappresenta solo il prospetto verso la piazza.'),
  attributes: {
    position: inferred(['today'], northPosition),
    footprint: inferred(['today'], northPosition),
    height: inferred(['today'], bi('The façade fits below the mapped 18.2 m and 20 m eaves. The heights of the arcade and the two upper floors are estimated.',
      'La facciata resta sotto le gronde cartografate a 18,2 e 20 m. Le altezze del portico e dei due piani superiori sono stimate.')),
    roof: inferred(['today'], bi('The roof retains the approximate massing of the two mapped buildings. The relief ends at the cornice.',
      'La copertura conserva il volume approssimativo dei due edifici cartografati. Il rilievo termina al cornicione.')),
    appearance: inferred([restoration, 'ala-napoleonica-hallwyl-103009'], bi('The north arcade frames the Piazza in the 1880–81 album. The model repeats round arches and paired upper windows across the present frontage. Spacing, depth and colours are schematic.',
      'Il portico nord inquadra la Piazza nell’album del 1880–81. Il modello ripete archi a tutto sesto e finestre accoppiate ai piani superiori lungo il prospetto odierno. Interassi, profondità e colori sono schematici.')),
    date: inferred([restoration, 'today'], bi('Generali dates the completion of the rebuilt Procuratie to 1538 and documents the restoration of the surviving building.',
      'Generali data al 1538 il completamento della ricostruzione delle Procuratie e documenta il restauro dell’edificio superstite.')),
  },
}

export const piazzaTodayIds = [clockTowerTodayId, procuratieTodayId]

export function piazzaTodayEvidence(id) {
  const record = id === clockTowerTodayId ? clock : north
  const sourceIds = [...new Set(Object.values(record.attributes).flatMap(attribute => attribute.sourceIds))]
  return { id, area: 'san-marco', state: 'present', events: [], ...record, sourceIds }
}
