import maplibregl from 'maplibre-gl'

export const sanNicoloId = 'medieval-lido-san-nicolo-church'
export const sanNicoloGroundId = 'medieval-lido-san-nicolo-church-ground'
export const sanNicoloEras = ['c1100', 'c1120', 'c1160', 'c1200', 'c1346']
// The editions whose Lido shore holds the whole basilica, so that no support patch is drawn.
const shoreEras = ['c1100', 'c1120', 'c1160']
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
const sanNicoloAppearance = {
  wall: { value: 'reused-roman-brick', grade: 'C', sourceIds: ['san-nicolo-survey'], note: {
    en: 'The survey identifies reused Roman brick above the surviving arcade. Its use and colour across the exterior are inferred.',
    it: 'Il rilievo identifica laterizi romani di reimpiego sopra l’arcata superstite. La loro estensione e la tinta dei prospetti sono ipotetiche.',
  } },
}

// The roof's covering in each edition. The beam seats of the survey support a higher central roof; its covering is inferred
// from the lagoon's other churches of the date: reused Roman flanged tiles before the kilns of 1197, curved clay tiles after.
/** @type {import('./period-materials.js').Appearance['roof']} */
const flangedRoof = { value: 'roman-flanged-roof-tile', grade: 'C', sourceIds: ['san-nicolo-survey', 'altinum-late-church'], note: {
  en: 'Beam seats support a higher central roof. The survey finds reused Roman brick above the arcade, and the atlas dates the curved tiles of the lagoon’s kilns from 1197, so the roof of 1053–1063 is drawn in reused Roman flanged tiles, as at Altinum’s late hall and Torcello at c. 1100. The pitch and the apse coverings are illustrative.',
  it: 'Gli appoggi delle travi indicano una copertura centrale più alta. Il rilievo trova laterizi romani di reimpiego sopra l’arcata, e l’atlante data i coppi delle fornaci lagunari dal 1197, perciò il tetto del 1053–1063 è reso con tegole romane ad alette di reimpiego, come nell’aula tarda di Altino e a Torcello intorno al 1100. Pendenza e coperture delle absidi sono indicative.',
} }
/** @type {Record<string, import('./period-materials.js').Appearance['roof']>} */
const sanNicoloRoofs = {
  c1100: flangedRoof,
  c1120: flangedRoof,
  c1160: flangedRoof,
  ...Object.fromEntries(['c1200', 'c1346'].map(eraId => [eraId, { value: 'clay-roof-tile', grade: 'C',
    sourceIds: ['san-nicolo-survey', 'torcello-cathedral-iccd'], note: {
      en: 'Beam seats support a higher central roof. From 1197 the lagoon’s kilns make curved clay tiles, which the surviving medieval churches of the lagoon carry, as the heritage catalogue records at Torcello, so the roof is drawn in them. The pitch and the apse coverings are illustrative.',
      it: 'Gli appoggi delle travi indicano una copertura centrale più alta. Dal 1197 le fornaci lagunari producono coppi, che portano le chiese medievali superstiti della laguna, come il catalogo dei beni culturali registra a Torcello, perciò il tetto è reso in coppi. Pendenza e coperture delle absidi sono indicative.',
    } }])),
}

/** The basilica's appearance in an edition. @param {string} eraId @returns {Partial<import('./period-materials.js').Appearance>} */
export const sanNicoloAppearanceFor = eraId => ({ ...sanNicoloAppearance, roof: sanNicoloRoofs[eraId] })

export const sanNicoloPacket = {
  sources: {
    'san-nicolo-survey': sanNicoloSurvey,
    'san-nicolo-history': {
      title: 'Bernardello and Merlo, Nuovi metodi per l’analisi storica (2021), pp. 69–75',
      url: 'https://ateneoveneto.org/wp-content/uploads/2023/06/Ateneo_Veneto_3_CCVIII_20_2_Bernardello-Merlo.pdf',
      note: {
        en: 'South of the basilica’s apses, an east wing probably stood. It may have housed the kitchens and refectory. The refectory extension began only in 1496. The authors describe access to the garden from the north but give no plot outline for c. 1120. The map omits both the wing and the garden.',
        it: 'A sud delle absidi è probabile che sorgesse un’ala orientale. Forse ospitava le cucine e il refettorio. L’ampliamento del refettorio iniziò solo nel 1496. Le autrici descrivono l’accesso all’orto da nord ma non ne indicano i confini per il 1120 circa. La mappa omette sia l’ala sia l’orto.',
      },
      rights: 'Citation only. Text and images retain their original rights.',
    },
    'san-nicolo-registration': {
      title: '© OpenStreetMap contributors · Monastery outline, way 140950720',
      url: 'https://www.openstreetmap.org/way/140950720',
      rights: 'Open Database License 1.0. Modern reference for the approximate position and bearing.',
    },
  },
  features: [{
    // The east end extends past the schematic precinct. Supply only the local building ground. At c. 1100, c. 1120 and c. 1160 the
    // terrain's San Nicolò shore holds the whole basilica, so the patch is drawn only with the precinct of c. 1200 and c. 1346.
    geometry: { type: 'Polygon', coordinates: [[[-9, -2], [9, -2], [9, 23], [-9, 23], [-9, -2]].map(mapPoint)] },
    properties: {
      id: sanNicoloGroundId,
      eras: sanNicoloEras.filter(eraId => !shoreEras.includes(eraId)),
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
