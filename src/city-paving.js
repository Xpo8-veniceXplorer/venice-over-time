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

const orthophoto = addReference('piazza-agea-2012', 'AGEA 2012 · Piazza San Marco', 'MASE Geoportale Nazionale',
  'https://wms.pcn.minambiente.it/ogc?map=/ms_ogc/WMS_v1.3/raster/ortofoto_colore_12.map&service=WMS&version=1.1.1&request=GetMap&srs=EPSG:4326&bbox=12.33625,45.43320,12.33966,45.43505&width=1200&height=920&format=image/png&layers=OI.ORTOIMMAGINI.2012.32&styles=', {
    record: '128130w', depiction: bi('30 May 2012', '30 maggio 2012'),
    limits: bi('Visual comparison for the two patterned zones and the central strip. The model does not trace the photograph.',
      'Confronto visivo per le due zone decorate e la fascia centrale. Il modello non ricalca la fotografia.'),
  })
const flight = addReference('piazza-agea-flight', 'AGEA · Piazza San Marco flight date', 'MASE Geoportale Nazionale',
  'https://wms.pcn.minambiente.it/ogc?map=/ms_ogc/WMS_v1.3/raster/ortofoto_colore_12.map&service=WMS&version=1.1.1&request=GetFeatureInfo&srs=EPSG:4326&bbox=12.33625,45.43320,12.33966,45.43505&width=1200&height=920&format=image/png&layers=OI.DATEVOLO.2012&styles=&query_layers=OI.DATEVOLO.2012&info_format=text/plain&x=600&y=400', {
    title: bi('AGEA · Piazza San Marco flight date', 'AGEA · Data del volo su Piazza San Marco'),
    record: '980 · 128130w', depiction: bi('30 May 2012', '30 maggio 2012'),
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
// An inset of the present square, clear of the Campanile and the arcades.
/** @type {GeoJSON.Polygon} */
const presentInterior = {
  type: 'Polygon',
  coordinates: [[
    [12.33723535, 45.43391993], [12.33875258, 45.43457503], [12.33895648, 45.43391329],
    [12.33746195, 45.43348976], [12.33723535, 45.43391993],
  ]],
}

// Carry the two longitudinal zones seen in 2012 into the modern trapezoid.
// The regular divisions are illustrative. Leave the middle strip unmarked.
function presentBands() {
  const [nw, ne, se, sw] = presentInterior.coordinates[0]
  const along = (a, b, t) => a.map((value, i) => value + t * (b[i] - value))
  const point = (u, v) => along(along(nw, ne, u), along(sw, se, u), v)
  const lines = []
  for (const [near, far] of [[0.08, 0.38], [0.62, 0.92]]) {
    for (const v of [near, far]) lines.push([point(0.04, v), point(0.96, v)])
    for (let i = 0; i <= 8; i++) {
      const u = 0.04 + 0.92 * i / 8
      lines.push([point(u, near), point(u, far)])
    }
  }
  return lines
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

const presentPaving = {
  material: trachyte,
  position: {
    grade: 'C',
    sourceIds: [placement, orthophoto],
    note: bi('The model shows an inset of the mapped Piazza between the arcades and the Campanile. The 2012 orthophoto distinguishes two patterned zones and a central strip.',
      'Il modello mostra una parte interna della Piazza cartografata tra i portici e il Campanile. L’ortofoto del 2012 distingue due zone decorate e una fascia centrale.'),
  },
  height: {
    grade: 'N', sourceIds: [],
    note: bi('The paving is a ground surface. The model gives it no separate height.',
      'La pavimentazione è una superficie del suolo. Il modello non le assegna un’altezza distinta.'),
  },
  appearance: {
    grade: 'C',
    sourceIds: [materials, orthophoto],
    note: bi('Pale bands divide the dark trachyte on either side of the central strip. Their spacing and width are illustrative. The model omits the finer stonework.',
      'Fasce chiare suddividono la trachite scura ai lati della fascia centrale. Interassi e larghezza sono indicativi. Il modello omette i dettagli più minuti del disegno in pietra.'),
  },
  date: {
    grade: 'C', sourceIds: [orthophoto, flight],
    note: bi('The model carries the general layout visible on 30 May 2012 into Today. Individual repairs since that flight remain unverified.',
      'Il modello riprende per Oggi lo schema generale visibile il 30 maggio 2012. Restano da verificare i singoli interventi successivi al volo.'),
  },
}

export function cityPavingFor(eraId) {
  if (eraId === 'today') return presentPaving
  if (eraId === '1500') return brickPaving
  if (['1846', 'c1863', 'c1886', '1913', '1997'].includes(eraId)) return stonePaving
  return undefined
}

export function cityPavingAttributes(record) {
  const location = record.position ?? position
  return { position: location, footprint: location, height: record.height ?? height, roof, appearance: record.appearance, date: record.date }
}

/** @param {import('maplibre-gl').StyleSpecification} style */
export function addCityPaving(style, eraId, grade) {
  const record = cityPavingFor(eraId)
  if (!record) return
  const source = cityPavingLayerId
  const rating = cityPavingAttributes(record)[grade]?.grade ?? 'D'
  const gradeColor = rating === 'N' ? '#dedcd4' : gradeColors[rating]
  style.sources[source] = {
    type: 'geojson',
    data: { type: 'Feature', geometry: eraId === 'today' ? presentInterior : interior, properties: { id: cityPavingId } },
  }
  const layers = /** @type {import('maplibre-gl').LayerSpecification[]} */ ([
    { id: cityPavingLayerId, type: 'fill', source, minzoom: 13,
      paint: { 'fill-color': grade ? gradeColor : record.material.color } },
    ...(!grade ? [{ id: cityPavingLayerId + '-pattern', type: 'fill', source, minzoom: 15,
      paint: { 'fill-pattern': record.material.image } }] : []),
  ])
  if (eraId === 'today' && !grade) {
    const id = cityPavingLayerId + '-bands'
    style.sources[id] = {
      type: 'geojson',
      data: { type: 'Feature', geometry: { type: 'MultiLineString', coordinates: presentBands() }, properties: { id: cityPavingId } },
    }
    // The detailed ground pass inserts itself immediately above the pattern.
    // At Venice's latitude 0.5 m spans about 2.4 pixels at zoom 18.
    layers.push({ id, type: 'line', source: id, minzoom: 15, paint: {
      'line-color': '#e5ddc9', 'line-width': ['interpolate', ['exponential', 2], ['zoom'], 15, 0.6, 21, 19.2],
    } })
  }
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
