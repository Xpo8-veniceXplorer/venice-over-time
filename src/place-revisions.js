// The two dated surfaces whose notes the 3D panel shows for its place (src/reconstruction-notes.js). They live here rather
// than in src/evidence-revisions.js, which adds them to its surfaces, so that the startup script leaves the dated
// surfaces and their event rows to the inspector (test/startup-bundle.test.js).
import { addReference, bilingual as bi } from './evidence-sources.js'

addReference('fenice-reconstruction-history', 'La Fenice · Storia', 'Fondazione Teatro La Fenice',
  'https://www.teatrolafenice.it/fondazione-teatro-la-fenice/storia/', {
    acquisition: 'inspected',
    limits: bi('Documents the 1996 fire, surviving masonry and the reconstruction chronology. The September 1997 wall heights and temporary cover remain uncertain.',
      'Documenta il rogo del 1996, le murature superstiti e la cronologia della ricostruzione. Restano incerte le altezze dei muri e le eventuali coperture provvisorie nel settembre 1997.'),
  })

const redentoreSources = [
  '1500', 'redentore-angeli', 'redentore-palladio-museum', 'c1729', 'redentore-osm-site',
]

export const placeRevisions = {
  'redentore-pre-church-site': {
    area: 'giudecca', first: 0, last: 0,
    label: bi('Giudecca waterfront before Il Redentore', 'Riva della Giudecca prima del Redentore'),
    sourceIds: redentoreSources, events: [],
    note: bi(
      'De’ Barbari’s 1500 woodcut shows low buildings along the wider Giudecca waterfront and gardens behind them. Santa Maria degli Angeli and its hermitage are documented in the 1530s and 1540s. Work on Palladio’s church began in 1577. It appears on Ughi’s plan around 1729. The dot locates the entrance of the later church. The exact bank line and earlier buildings at this point are uncertain.',
      'Nella xilografia del 1500 di de’ Barbari si vedono edifici bassi lungo la riva della Giudecca, con orti alle spalle. Santa Maria degli Angeli e il suo eremo sono documentati negli anni Trenta e Quaranta del Cinquecento. Nel 1577 iniziarono i lavori della chiesa di Palladio, raffigurata nella pianta di Ughi del 1729 circa. Il punto indica l’ingresso della chiesa palladiana. Qui restano incerti il tracciato della riva e gli edifici precedenti.'),
    // The dot draws no building at this detailed site, so the undrawn attributes do not apply.
    grades: { position: 'B', footprint: 'N', height: 'N', roof: 'N', appearance: 'N', date: 'B' },
    attributes: Object.fromEntries(['footprint', 'height', 'roof', 'appearance'].map(attribute => [attribute, {
      grade: 'N', sourceIds: redentoreSources, note: bi(
        'The dot locates the site and draws no building, so this attribute does not apply.',
        'Il punto localizza il sito e non disegna alcun edificio, quindi l’attributo non si applica.'),
    }])),
  },
  'fenice-fire-footprint': {
    area: 'san-marco', first: 6, last: 6,
    label: bi('La Fenice · Fire-damaged, awaiting reconstruction', 'La Fenice · Danneggiata dal rogo, in attesa di ricostruzione'),
    sourceIds: ['fenice-reconstruction-history', 'fenice-colour-orthophoto', 'today'], events: [],
    note: bi(
      'The fire of 29 January 1996 severely damaged La Fenice. On 17 September 1997 the auditorium and stage tower were still awaiting reconstruction. Part of the entrance range on Campo San Fantin survived, and the finished roof over the inner Apollinee range belongs to the later reconstruction. Approximate modern OpenStreetMap footprints locate these parts of the theatre. The 2000 aerial mosaic shows a possible construction cover. Its installation date and the extent and height of surviving masonry in September 1997 remain uncertain. The other entrance and wing roofs are schematic.',
      'Il rogo del 29 gennaio 1996 danneggiò gravemente la Fenice. Il 17 settembre 1997 la sala teatrale e la torre scenica erano ancora da ricostruire. Parte dell’avancorpo su campo San Fantin era rimasta in piedi. Il tetto definitivo del corpo più interno delle Sale Apollinee risale alla successiva ricostruzione. Le sagome attuali di OpenStreetMap localizzano approssimativamente queste parti del teatro. Nel mosaico aereo del 2000 si vede una possibile copertura di cantiere. Restano incerte la data di posa e l’estensione e l’altezza delle murature superstiti nel settembre 1997. Gli altri tetti dell’avancorpo e quelli delle ali sono schematici.'),
    grades: { position: 'B', footprint: 'C', height: 'D', roof: 'D', appearance: 'D', date: 'C' },
  },
}
