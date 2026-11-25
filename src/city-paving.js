import { addReference, bilingual as bi } from './evidence-sources.js'
import { gradeColors } from './grade-colors.js'

const repaving = addReference('piazza-tirali-repaving', 'Canaletto · The Piazza San Marco in Venice',
  'Museo Nacional Thyssen-Bornemisza · 75 (1956.1)',
  'https://www.museothyssen.org/en/collection/artists/canaletto/piazza-san-marco-venice', {
    title: bi('Canaletto · The Piazza San Marco in Venice', 'Canaletto · Piazza San Marco a Venezia'),
    rights: bi('Catalogue cited for the chronology.', 'Scheda citata per la cronologia.'),
  })
const materials = addReference('piazza-paving-materials', 'Piazza San Marco · Pavement history',
  'Wikipedia · Piazza San Marco', 'https://en.wikipedia.org/wiki/Piazza_San_Marco#Pavement', {
    title: bi('Piazza San Marco · Pavement history', 'Piazza San Marco · Storia della pavimentazione'),
    rights: bi('Secondary account cited for the materials.', 'Fonte secondaria citata per i materiali.'),
  })
const placement = addReference('piazza-paving-mapped-square', 'OpenStreetMap · Piazza San Marco',
  'OpenStreetMap contributors · way 172349507', 'https://www.openstreetmap.org/way/172349507', {
    rights: bi('© OpenStreetMap contributors, ODbL 1.0.', '© Contributori di OpenStreetMap, ODbL 1.0.'),
  })

export const cityPavingId = 'san-marco-piazza-paving'
export const cityPavingLayerId = 'city-piazza-paving'
export const cityPavingLabel = bi('Piazza San Marco · paving', 'Piazza San Marco · pavimentazione')
const position = {
  grade: 'C',
  sourceIds: ['1500', '1846', placement],
  note: bi('The model shades an interior part of the square within the outlines from the 1500 view, the atlas’s 1846 tracing and the modern map. The full extent of the paving, the historic frontage lines and the layout of individual courses remain unresolved here.',
    'Il modello colora una porzione interna della piazza compresa nei perimetri della veduta del 1500, del tracciato del 1846 dell’atlante e della mappa attuale. Qui restano da definire l’estensione complessiva della pavimentazione, il tracciato dei fronti storici e la disposizione dei singoli corsi.'),
}
const height = {
  grade: 'D',
  sourceIds: [],
  note: bi('The pavement follows the map ground plane. The historical surface level remains unresolved.',
    'La pavimentazione segue il piano del suolo della mappa. La quota storica resta da accertare.'),
}
const roof = {
  grade: 'N',
  sourceIds: [],
  note: bi('The paving is open to the sky.', 'La pavimentazione è a cielo aperto.'),
}

// The north edge follows the shared overlap with the 1846 tracing, with clearance for tile simplification.
/** @type {GeoJSON.Polygon} */
const interior = {
  type: 'Polygon',
  coordinates: [[
    [12.33759, 45.434035], [12.33770, 45.433825], [12.33888, 45.434258],
    [12.33886574, 45.43447834], [12.33776769, 45.43410943], [12.33759, 45.434035],
  ]],
}
const brick = { image: 'piazza-brick-paving', color: '#a96953', rgb: [169, 105, 83], slab: 8, course: 4 }
const trachyte = { image: 'piazza-trachyte-paving', color: '#77766c', rgb: [119, 118, 108], slab: 16, course: 8 }
const chronology = bi('The Thyssen-Bornemisza catalogue dates Tirali’s repaving to 1723–1734. The phase of work in this interior area around 1729 remains uncertain.',
  'La scheda Thyssen-Bornemisza data il rifacimento di Tirali al 1723–1734. La fase dei lavori in questa porzione interna intorno al 1729 resta incerta.')
const brickPaving = {
  material: brick,
  appearance: {
    grade: 'B',
    sourceIds: ['san-marco-bellini-1496', materials],
    note: bi('Bellini’s 1496 view shows the reddish paving before Tirali’s replacement. The pavement history identifies brick. The model uses an illustrative brick tone and joints.',
      'La veduta del 1496 di Bellini mostra la pavimentazione rossastra prima del rifacimento di Tirali. La storia della piazza indica una pavimentazione in laterizio. Colore e giunti nel modello sono indicativi.'),
  },
  date: { grade: 'B', sourceIds: ['san-marco-bellini-1496', repaving], note: chronology },
}
const stonePaving = {
  material: trachyte,
  appearance: {
    grade: 'C',
    sourceIds: [materials, repaving],
    note: bi('Tirali’s replacement pavement used dark trachyte blocks (masegni). This edition carries that material into the square’s interior. The model uses an illustrative stone tone and joints. The design’s pale bands and the layout from individual renewals remain outside this rendering.',
      'La pavimentazione di Tirali impiegava masegni di trachite scura. L’edizione riprende il materiale nella parte interna della piazza. Colore e giunti nel modello sono indicativi. Le fasce chiare del disegno e la disposizione dei singoli rifacimenti restano fuori da questa resa.'),
  },
  date: { grade: 'C', sourceIds: [repaving, materials], note: chronology },
}

export function cityPavingFor(eraId) {
  if (eraId === '1500') return brickPaving
  if (['1846', 'c1863', 'c1886', '1913', '1997', 'today'].includes(eraId)) return stonePaving
  return undefined
}

export function cityPavingAttributes(record) {
  return { position, footprint: position, height, roof, appearance: record.appearance, date: record.date }
}

/** @param {import('maplibre-gl').StyleSpecification} style */
export function addCityPaving(style, eraId, grade) {
  const record = cityPavingFor(eraId)
  if (!record) return
  const source = cityPavingLayerId
  const gradeColor = grade === 'roof' ? '#dedcd4' : gradeColors[cityPavingAttributes(record)[grade]?.grade ?? 'D']
  style.sources[source] = {
    type: 'geojson',
    data: { type: 'Feature', geometry: interior, properties: { id: cityPavingId } },
  }
  const layers = /** @type {import('maplibre-gl').FillLayerSpecification[]} */ ([
    { id: cityPavingLayerId, type: 'fill', source, minzoom: 13,
      paint: { 'fill-color': grade ? gradeColor : record.material.color } },
    ...(!grade ? [{ id: cityPavingLayerId + '-pattern', type: 'fill', source, minzoom: 15,
      paint: { 'fill-pattern': record.material.image } }] : []),
  ])
  style.layers.splice(style.layers.findIndex(layer => layer.id === 'lagoon-context'), 0, ...layers)
}

export function cityPavingImage(id) {
  const material = [brick, trachyte].find(({ image }) => image === id)
  if (!material) return undefined
  const size = 32
  const data = new Uint8Array(size * size * 4)
  const [red, green, blue] = material.rgb
  for (let y = 0; y < size; y++) {
    const row = Math.floor(y / material.course)
    for (let x = 0; x < size; x++) {
      const staggered = x + (row % 2) * material.slab / 2
      const joint = y % material.course === 0 || staggered % material.slab === 0
      const tone = joint ? -16 : ((Math.floor(staggered / material.slab) + row * 3) % 2) * 10
      const index = (y * size + x) * 4
      data[index] = red + tone
      data[index + 1] = green + tone
      data[index + 2] = blue + tone
      data[index + 3] = 255
    }
  }
  return { width: size, height: size, data }
}
