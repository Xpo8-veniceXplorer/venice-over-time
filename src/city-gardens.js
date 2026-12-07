import { addReference, bilingual as bi } from './evidence-sources.js'
import { gradeColors } from './grade-colors.js'

// Gardens laid out in the nineteenth century that the period editions otherwise draw as bare ground.
// From 1997 the modern map's garden cover shows them (city-present-gardens in city-style.js).
export const cityGardenLayerId = 'city-dated-gardens'
const editions = ['1846', 'c1863', 'c1886', '1913']

const realiHistory = addReference('giardini-reali-history', 'Conoscere Venezia · I Giardini Ex Reali',
  'Conoscere Venezia', 'https://www.conoscerevenezia.it/?p=46060', {
    title: bi('Conoscere Venezia · The former Royal Gardens', 'Conoscere Venezia · I Giardini Ex Reali'),
    rights: bi('Secondary account cited for the chronology.', 'Fonte secondaria citata per la cronologia.'),
  })
const papadopoliHistory = addReference('giardini-papadopoli-history', 'Giardini Papadopoli',
  'Wikipedia · Giardini Papadopoli', 'https://en.wikipedia.org/wiki/Giardini_Papadopoli', {
    title: bi('Wikipedia · Giardini Papadopoli', 'Wikipedia · Giardini Papadopoli'),
    rights: bi('Secondary account cited for the chronology. Its history section cites no sources.',
      'Fonte secondaria citata per la cronologia. La sezione storica non cita fonti.'),
  })

const height = {
  grade: 'N',
  sourceIds: [],
  note: bi('The garden lies on the ground plane. Its trees, beds and pavilions are not modelled.',
    'Il giardino giace sul piano del suolo. Alberi, aiuole e padiglioni non sono modellati.'),
}
const roof = {
  grade: 'N',
  sourceIds: [],
  note: bi('The garden is open to the sky.', 'Il giardino è a cielo aperto.'),
}
const appearance = eraId => ({
  grade: 'C',
  sourceIds: [eraId],
  note: bi('The registered plans draw planted ground here. The model uses the modern map’s garden tone. The layout of paths, beds and trees is not drawn.',
    'Le piante registrate vi disegnano terreno coltivato. Il modello usa il tono dei giardini della mappa attuale. Il disegno di viali, aiuole e alberi non è riprodotto.'),
})

const gardens = {
  'san-marco-giardinetti-reali': {
    area: 'san-marco',
    label: bi('Giardinetti Reali', 'Giardini Reali'),
    // The modern garden outline (OpenStreetMap landcover in the atlas's basemap), clipped to land.
    outline: [
      [12.337936, 45.433150], [12.338837, 45.433353], [12.338896, 45.433259], [12.338977, 45.433169],
      [12.338977, 45.433124], [12.338945, 45.433108], [12.338990, 45.433025], [12.337904, 45.432706],
      [12.337834, 45.432819], [12.337636, 45.432785], [12.337598, 45.432834], [12.337566, 45.432837],
      [12.337550, 45.432879], [12.337443, 45.432868], [12.337437, 45.432905], [12.337459, 45.432980],
      [12.337528, 45.433056], [12.337872, 45.433135], [12.337883, 45.433127], [12.337942, 45.433139],
      [12.337936, 45.433150],
    ],
    position: bi('All four registered plans draw the garden between the Procuratie Nuove and the basin, labelled the Royal Gardens from c. 1863. The outline follows the modern map.',
      'Tutte e quattro le piante registrate disegnano il giardino tra le Procuratie Nuove e il bacino, indicato come Giardino Reale dal 1863 circa. Il perimetro segue la mappa attuale.'),
    footprint: eraId => eraId === '1846'
      ? bi('The outline is the modern garden. In 1846 the garden also took in the avenue along the water, which was separated and opened to the public in 1857. The outline leaves the avenue out.',
        'Il perimetro è quello del giardino attuale. Nel 1846 il giardino comprendeva anche il viale lungo la riva, separato e aperto al pubblico nel 1857. Il perimetro esclude il viale.')
      : bi('The outline is the modern garden. The account gives the 1857 separation of the waterfront avenue as the garden’s only change of extent.',
        'Il perimetro è quello del giardino attuale. La fonte indica la separazione del viale lungo la riva nel 1857 come unica modifica dell’estensione del giardino.'),
    date: bi('The old granaries were demolished in 1808 for the Napoleonic garden, and Lorenzo Santi completed it from 1815. The edition’s registered plan draws it.',
      'Gli antichi granai furono demoliti nel 1808 per il giardino napoleonico, completato da Lorenzo Santi dal 1815. La pianta registrata dell’edizione lo disegna.'),
    history: realiHistory,
  },
  'santa-croce-giardino-papadopoli': {
    area: 'santa-croce',
    label: bi('Giardino Papadopoli', 'Giardino Papadopoli'),
    // The surviving garden, the two patches beyond the Rio Novo and the line of the 1933 cut between them.
    outline: [
      [12.319424, 45.438220], [12.319622, 45.438262], [12.319627, 45.438107], [12.319749, 45.438111],
      [12.319725, 45.438262], [12.319794, 45.438266], [12.319736, 45.438620], [12.319956, 45.438719],
      [12.320001, 45.438381], [12.320089, 45.438484], [12.320073, 45.438717], [12.320652, 45.438996],
      [12.320684, 45.438958], [12.320738, 45.438981], [12.320920, 45.438875], [12.321103, 45.438676],
      [12.321183, 45.438702], [12.321392, 45.438243], [12.321001, 45.438134], [12.320926, 45.438062],
      [12.320722, 45.437991], [12.320448, 45.437934], [12.320336, 45.437931], [12.320271, 45.437976],
      [12.320196, 45.437979], [12.320175, 45.438021], [12.320070, 45.438021], [12.320220, 45.437509],
      [12.319963, 45.437509], [12.319862, 45.437882], [12.319673, 45.437854], [12.319762, 45.437626],
      [12.319756, 45.437509], [12.319424, 45.437539], [12.319470, 45.437825], [12.319445, 45.437821],
      [12.319424, 45.438220],
    ],
    position: bi('The registered plans draw a planted garden on the site of the demolished Santa Croce convent, named Giardino Papadopoli on the c. 1886 and 1913 plans. The outline follows the modern map.',
      'Le piante registrate disegnano un giardino sul sito del demolito convento di Santa Croce, indicato come Giardino Papadopoli nelle piante del 1886 circa e del 1913. Il perimetro segue la mappa attuale.'),
    footprint: () => bi('The outline joins the surviving garden, the two patches beyond the Rio Novo and the line of the 1933 cut between them, which took a third of the garden. The boundary before the cut and the extent of Marco Quignon’s 1863 enlargement remain unresolved.',
      'Il perimetro unisce il giardino superstite, i due lembi oltre il Rio Novo e il tracciato dello scavo del 1933 tra di essi, che sottrasse un terzo del giardino. Restano da definire il confine precedente allo scavo e l’estensione dell’ampliamento di Marco Quignon del 1863.'),
    date: bi('Francesco Bagnara laid out the garden in 1834. Marco Quignon enlarged it in 1863, and the Rio Novo cut it in 1933. The edition’s registered plan draws it.',
      'Francesco Bagnara realizzò il giardino nel 1834. Marco Quignon lo ampliò nel 1863 e il Rio Novo lo tagliò nel 1933. La pianta registrata dell’edizione lo disegna.'),
    history: papadopoliHistory,
  },
}

export const cityGardenIds = Object.keys(gardens)

/** The evidence attributes of a dated garden in an edition, or undefined where it is not drawn. */
export function cityGardenAttributes(eraId, id) {
  const garden = gardens[id]
  if (!garden || !editions.includes(eraId)) return undefined
  return {
    position: { grade: 'B', sourceIds: [eraId, 'today'], note: garden.position },
    footprint: { grade: 'C', sourceIds: ['today', garden.history], note: garden.footprint(eraId) },
    height,
    roof,
    appearance: appearance(eraId),
    date: { grade: 'B', sourceIds: [eraId, garden.history], note: garden.date },
  }
}

/** The inspector record of a dated garden in an edition. */
export function cityGardenEvidence(eraId, id) {
  const attributes = cityGardenAttributes(eraId, id)
  if (!attributes) return undefined
  const { area, label } = gardens[id]
  const sourceIds = [...new Set(Object.values(attributes).flatMap(attribute => attribute.sourceIds))]
  return { id, area, state: 'present', form: label, note: attributes.position.note, attributes, sourceIds, events: [] }
}

/**
 * Draw the edition's dated gardens in the modern map's garden tone, or in a grade colour when inspecting.
 * @param {import('maplibre-gl').StyleSpecification} style
 * @param {string} eraId
 * @param {string} grade
 * @param {string} colour
 */
export function addCityGardens(style, eraId, grade, colour) {
  if (!editions.includes(eraId)) return
  const features = cityGardenIds.map(id => ({
    type: /** @type {const} */ ('Feature'),
    geometry: { type: /** @type {const} */ ('Polygon'), coordinates: [gardens[id].outline] },
    properties: { id },
  }))
  style.sources[cityGardenLayerId] = { type: 'geojson', data: { type: 'FeatureCollection', features } }
  // Both gardens carry the same grades.
  const inspected = grade && cityGardenAttributes(eraId, cityGardenIds[0])[grade]?.grade
  /** @type {import('maplibre-gl').FillLayerSpecification} */
  const layer = {
    id: cityGardenLayerId, type: 'fill', source: cityGardenLayerId, minzoom: 13,
    paint: grade
      ? { 'fill-color': inspected === 'N' ? '#dedcd4' : gradeColors[inspected ?? 'D'] }
      : { 'fill-color': colour, 'fill-opacity': 0.55 },
  }
  style.layers.splice(style.layers.findIndex(item => item.id === 'lagoon-context'), 0, layer)
}
