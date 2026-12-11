import maplibregl from 'maplibre-gl'

export const sanNicoloId = 'medieval-lido-san-nicolo-church'
export const sanNicoloGroundId = 'medieval-lido-san-nicolo-church-ground'
export const sanNicoloEras = ['c1100', 'c1200', 'c1346']
// Centre of the west front, fitted to the surviving south arcade. Local +y runs toward the apses.
export const sanNicoloFront = /** @type {[number, number]} */ ([12.381530, 45.427920])
export const sanNicoloBearing = 86
export const sanNicoloLength = 17.5
export const sanNicoloAisles = [
  { centre: 5.25, radius: 1.75 },
  { centre: 0, radius: 3.5 },
  { centre: -5.25, radius: 1.75 },
]

export function sanNicoloApse(centre, radius) {
  return Array.from({ length: 17 }, (_, step) => {
    const angle = Math.PI * step / 16
    return [centre + radius * Math.cos(angle), sanNicoloLength + radius * Math.sin(angle)]
  })
}

const front = maplibregl.MercatorCoordinate.fromLngLat(sanNicoloFront)
const bearing = sanNicoloBearing * Math.PI / 180
const metres = front.meterInMercatorCoordinateUnits()
const mapPoint = ([x, y]) => new maplibregl.MercatorCoordinate(
  front.x + metres * (x * Math.cos(bearing) + y * Math.sin(bearing)),
  front.y + metres * (x * Math.sin(bearing) - y * Math.cos(bearing)),
).toLngLat().toArray()
const outline = [[-7, 0], [7, 0], ...sanNicoloAisles.flatMap(({ centre, radius }, index) =>
  sanNicoloApse(centre, radius).slice(index === 0 ? 0 : 1)), [-7, 0]]

export const sanNicoloSurvey = {
  title: {
    en: 'Lazzaretto et al., San Nicolò del Lido (2025), pp. 2990–2993, figs. 3–6',
    it: 'Lazzaretto et al., San Nicolò del Lido (2025), pp. 2990–2993, figg. 3–6',
  },
  kind: 'study',
  url: 'https://doi.org/10.3280/oa-1430-c910',
  note: {
    en: 'Compares the 1982 excavation plan with the 2024 laser survey of surviving wall fabric.',
    it: 'Confronta la pianta dello scavo del 1982 con il rilievo laser del 2024 delle murature superstiti.',
  },
  rights: 'Citation and reported measurements only. The published figures and model retain their original rights.',
}

/** @type {Partial<import('./period-materials.js').Appearance>} */
export const sanNicoloAppearance = {
  wall: { value: 'reused-roman-brick', grade: 'C', sourceIds: ['san-nicolo-survey'], note: {
    en: 'The survey identifies reused Roman brick above the surviving arcade. Its use and colour across the exterior are inferred.',
    it: 'Il rilievo identifica laterizi romani di reimpiego sopra l’arcata superstite. La loro estensione e la tinta dei prospetti sono ipotetiche.',
  } },
  roof: { value: 'unspecified', grade: 'D', sourceIds: ['san-nicolo-survey'], note: {
    en: 'Beam seats support a higher central roof. Pitch, finish and apse coverings are illustrative.',
    it: 'Gli appoggi delle travi indicano una copertura centrale più alta. Pendenze, finiture e coperture delle absidi sono indicative.',
  } },
}

export const sanNicoloPacket = {
  sources: {
    'san-nicolo-survey': sanNicoloSurvey,
    'san-nicolo-history': {
      title: 'Bernardello and Merlo, Nuovi metodi per l’analisi storica (2021), pp. 69–72',
      url: 'https://ateneoveneto.org/wp-content/uploads/2023/06/Ateneo_Veneto_3_CCVIII_20_2_Bernardello-Merlo.pdf',
      rights: 'Citation only. Text and images retain their original rights.',
    },
    'san-nicolo-registration': {
      title: '© OpenStreetMap contributors · Monastery outline, way 140950720',
      url: 'https://www.openstreetmap.org/way/140950720',
      rights: 'Open Database License 1.0. Modern reference for the approximate position and bearing.',
    },
  },
  features: [{
    // The east end extends past the schematic precinct. Supply only the local building ground.
    geometry: { type: 'Polygon', coordinates: [[[-9, -2], [9, -2], [9, 23], [-9, 23], [-9, -2]].map(mapPoint)] },
    properties: {
      id: sanNicoloGroundId,
      eras: sanNicoloEras,
      site: 'medieval-lido-mainland',
      kind: 'land',
      height: 0,
      label: { en: 'Ground beneath the Romanesque basilica', it: 'Terreno della basilica romanica' },
      note: {
        en: 'A narrow ground patch joins the surveyed basilica site to the schematic monastery ground. The historical ground level and the shape of the shore are unresolved.',
        it: 'Una stretta area di appoggio collega il sito rilevato della basilica al terreno schematico del monastero. La quota storica del suolo e il profilo della riva restano incerti.',
      },
      grades: { position: 'C', footprint: 'D', height: 'D', roof: 'N', appearance: 'D', date: 'C' },
      sourceIds: ['san-nicolo-survey', 'san-nicolo-registration'],
    },
  }, {
    geometry: { type: 'Polygon', coordinates: [outline.map(mapPoint)] },
    properties: {
      id: sanNicoloId,
      eras: sanNicoloEras,
      site: 'medieval-lido-mainland',
      kind: 'building',
      height: 11,
      label: { en: 'San Nicolò al Lido · Romanesque basilica', it: 'San Nicolò al Lido · basilica romanica' },
      note: {
        en: 'The 1982 excavation and 2024 survey locate the 11th-century basilica by its surviving south arcade, built into the north wall of the later monastery. Parts of the south and central apse foundations survive. The north apse completes the inferred plan. The same simplified form serves c. 1200 and c. 1346. The portico and the rest of the monastery are omitted. The present church was built separately in 1627–1628.',
        it: 'Lo scavo del 1982 e il rilievo del 2024 localizzano la basilica dell’XI secolo grazie all’arcata meridionale superstite, inglobata nella parete nord del monastero successivo. Si conservano parti delle fondazioni dell’abside sud e di quella centrale. L’abside nord completa la pianta ipotetica. La stessa forma semplificata è proposta per il 1200 e il 1346 circa. Il portico e il resto del monastero sono omessi. La chiesa attuale sorse in un’altra posizione nel 1627–1628.',
      },
      grades: { position: 'C', footprint: 'C', height: 'C', roof: 'C', appearance: 'C', date: 'C' },
      sourceIds: ['san-nicolo-survey', 'san-nicolo-history', 'san-nicolo-registration'],
    },
  }],
}
