import { bilingual as bi, evidenceSources } from './evidence-sources.js'

export const earlyPiazzaId = 'medieval-piazza-brick-paving'
export const earlyPiazzaPattern = 'medieval-piazza-herringbone'
const brickColour = '#a96953'

const sources = {
  'piazza-pavement-history': {
    title: bi('Piazza San Marco · Pavement history', 'Piazza San Marco · Storia della pavimentazione'),
    url: 'https://en.wikipedia.org/wiki/Piazza_San_Marco#Pavement',
    rights: bi('Secondary account cited for the early paving.', 'Fonte secondaria citata per la pavimentazione antica.'),
  },
  'venetian-campi-paving': {
    title: bi('Masegno · Paving of the Venetian campi', 'Masegno · Pavimentazione dei campi veneziani'),
    url: 'https://it.wikipedia.org/wiki/Masegno#Storia',
    rights: bi('Secondary account cited for comparison.', 'Fonte secondaria citata per confronto.'),
  },
  'san-marco-bellini-1496': evidenceSources['san-marco-bellini-1496'],
  'piazza-medieval-phases': {
    title: bi('Di Lenardo et al. (2025) · Saint Mark’s Square, fig. 1 and §§3.1, 3.3',
      'Di Lenardo et al. (2025) · Piazza San Marco, fig. 1 e §§3.1, 3.3'),
    url: 'https://doi.org/10.3390/heritage8020075',
    rights: bi('Cited for the placement of the sample.', 'Citato per la collocazione del campione.'),
  },
}

export const earlyPiazzaFindings = {
  material: {
    label: bi('Paving material', 'Materiale della pavimentazione'),
    grade: 'C',
    note: bi('Brick is inferred for c. 1346 from accounts of the medieval paving. Bellini depicts a reddish pavement in 1496.',
      'Il laterizio è inferito per il 1346 circa dalle descrizioni della pavimentazione medievale. Nel 1496 Bellini raffigura una pavimentazione rossastra.'),
  },
  pattern: {
    label: bi('Laying pattern', 'Schema di posa'),
    grade: 'C',
    note: bi('A secondary account describes herringbone in the Piazza. The 1264 reference concerns Venetian campi generally. Brick size, direction and the arrangement of courses and stone bands here remain uncertain.',
      'Una fonte secondaria descrive la posa a spina di pesce nella Piazza. La notizia del 1264 riguarda i campi veneziani in generale. Dimensioni e orientamento dei mattoni, disposizione dei corsi e fasce in pietra restano incerti.'),
  },
  colour: {
    label: bi('Colour', 'Colore'),
    grade: 'C',
    note: bi(`${brickColour} is a brick tone that follows the inferred material and the reddish pavement Bellini depicts in 1496. The exact shade in c. 1346 is unknown.`,
      `${brickColour} è una tinta del laterizio che segue il materiale ipotizzato e la pavimentazione rossastra raffigurata da Bellini nel 1496. La tonalità esatta intorno al 1346 è ignota.`),
  },
}

/** @type {GeoJSON.Polygon} */
const sample = {
  type: 'Polygon',
  // In the open area of fig. 1, west of the basilica, north of the Campanile
  // and east of the held Rio Batario transects. The four edges bound the sample.
  coordinates: [[
    [12.33891, 45.43421], [12.33918, 45.43430], [12.33916, 45.43447],
    [12.33889, 45.43438], [12.33891, 45.43421],
  ]],
}

export const earlyPiazzaPacket = {
  sources,
  features: [{
    geometry: sample,
    properties: {
      id: earlyPiazzaId,
      eras: ['c1346'],
      site: 'ducal-centre',
      kind: 'surface',
      height: 0,
      surfaceDetail: true,
      surfaceColour: brickColour,
      material_grade: earlyPiazzaFindings.material.grade,
      colour_grade: earlyPiazzaFindings.colour.grade,
      label: bi('Piazza San Marco · Medieval brick paving', 'Piazza San Marco · Pavimentazione medievale in laterizio'),
      note: bi('An illustrative patch in the medieval Piazza west of the basilica and north of the Campanile. Its position inside the open area of Di Lenardo et al. (2025), fig. 1, is C. The patch is a material sample, so its edges claim no paving extent and footprint does not apply. A pavement has no height or roof. The extent and level of the paving and its first installation date remain uncertain.',
        'Un campione indicativo nella piazza medievale, a ovest della basilica e a nord del campanile. La sua posizione nell’area libera della fig. 1 di Di Lenardo et al. (2025) è di grado C. Il campione illustra il materiale: i suoi margini non indicano l’estensione della pavimentazione e la pianta non è pertinente. Una pavimentazione non ha altezza né copertura. L’estensione, la quota e la data della prima posa restano incerte.'),
      grades: { position: 'C', footprint: 'N', height: 'N', roof: 'N', appearance: 'C', date: 'C' },
      sourceIds: Object.keys(sources),
    },
  }],
}

export function earlyPiazzaImage(id) {
  if (id !== earlyPiazzaPattern) return
  const size = 16
  const course = 4
  const data = new Uint8Array(size * size * 4)
  const [red, green, blue] = brickColour.slice(1).match(/../g).map(pair => Number.parseInt(pair, 16))
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // In the rotated grid, two horizontal cells alternate with two vertical cells.
      const u = x + y
      const v = x - y + size
      const phase = (Math.floor(u / course) - Math.floor(v / course) + size) % 4
      const horizontal = phase < 2
      const joint = horizontal
        ? v % course === 0 || (phase === 0 && u % course === 0)
        : u % course === 0 || (phase === 3 && v % course === 0)
      const tone = joint ? -14 : horizontal ? 0 : 6
      data.set([red + tone, green + tone, blue + tone, 255], (y * size + x) * 4)
    }
  }
  return { width: size, height: size, data }
}
