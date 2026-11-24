import model from '../data/early-lagoon/geometry.json' with { type: 'json' }
import sources from '../data/early-lagoon/sources.json' with { type: 'json' }

export const earlyLandscapeBounds = model.bounds
const fortiOlivolo = {
  title: 'Forti · Olivolo · pp. 88–89',
  url: 'https://iris.unive.it/bitstream/10278/5108607/2/Tesi_Forti_pdfA.pdf',
}
export const earlyLandscapeSources = {
  ...sources,
  fortiOlivolo: {
    ...fortiOlivolo,
    note: {
      en: 'Forti reports a revised date from the mid-fifth to the mid-sixth century for the first phase at San Pietro di Castello. Ammerman et al. report a sixth-century or later date for the earliest levels. Both chronologies leave the presence of structures and the shape of the shore in 421 unresolved.',
      it: 'Forti riferisce una revisione che colloca la prima fase a San Pietro di Castello tra la metà del V e la metà del VI secolo. Ammerman et al. riportano per i livelli più antichi una datazione al VI secolo o successiva. Entrambe le cronologie lasciano incerti la presenza di strutture e l’andamento della riva nel 421.',
    },
  },
  fortiOlivolo540: {
    ...fortiOlivolo,
    note: {
      en: 'Forti reports a revised first phase between the mid-fifth and mid-sixth centuries at San Pietro di Castello, with possible masonry and timber structures. Ammerman et al. report a sixth-century or later start. The phase and shoreline at c. 540 remain uncertain.',
      it: 'Forti riferisce una revisione che colloca la prima fase a San Pietro di Castello tra la metà del V e la metà del VI secolo, con possibili strutture in muratura e legno. Ammerman et al. riportano un inizio nel VI secolo o più tardi. Restano incerte la fase e la linea di riva intorno al 540.',
    },
  },
  cassiodorus540: {
    ...sources.cassiodorus,
    note: {
      en: 'The letter of 537–538 describes dispersed dwellings and ground held by woven branches. It gives regional context without locating activity at Rivoalto or Olivolo.',
      it: 'La lettera del 537–538 descrive abitazioni sparse e terreni trattenuti da rami intrecciati. Offre un quadro regionale senza localizzare attività a Rivoalto o Olivolo.',
    },
  },
}

export const rivoalto540Limit = {
  en: 'The terrain shows schematic tidal ground. The water scenarios vary model classes. The drawn shores, channel courses and local elevations are unresolved. Excavation indicates possible early activity at Olivolo, with a contested date. The central scene shows no reconstructed settlement at this date.',
  it: 'Il terreno rappresenta in modo schematico un ambiente di marea. Gli scenari del livello del mare cambiano le classi del modello. Restano incerti il tracciato delle rive e dei canali e le quote locali. Gli scavi indicano una possibile frequentazione antica a Olivolo, di datazione discussa. Per questa data la scena del centro non ricostruisce insediamenti.',
}

const waterDatum = 'm relative to 1897 Punta della Salute tide-gauge zero (ZMPS)'
const waterSources = {
  '421': ['datum', 'central1999', 'north2025', 'north1983'],
  c540: ['datum', 'central1999', 'north2017', 'north2025', 'north1983'],
  c700: ['datum', 'central2017', 'north2017', 'north1983'],
  c840: ['datum', 'central2017', 'north2017', 'north1983'],
  c1200: ['datum', 'central1999', 'north1983'],
  c1346: ['datum', 'central1999', 'north1983', 'stairs'],
  '1500': ['datum', 'stairs'],
}
export const earlySeaLevels = Object.fromEntries(Object.entries(model.editions).map(([eraId, { levels }]) => [
  eraId,
  {
    ...levels,
    datum: waterDatum,
    sourceIds: waterSources[eraId],
  },
]))

const grades = {
  position: 'C',
  footprint: 'D',
  height: 'D',
  roof: 'D',
  appearance: 'D',
  date: 'C',
}

// Record-level 421 corrections from the historical editor recheck.
const terrain421Grades = {
  '421-adriatic-1': { date: 'D' },
  '421-ammiana-1': { date: 'D' },
  '421-costanziaco-1': { date: 'D' },
  '421-costanziaco-la-cura-1': { date: 'D' },
  '421-east-barrier-1': { date: 'D' },
  '421-lagoon-1': { date: 'D' },
  '421-lagoon-2': { date: 'D' },
  '421-lagoon-3': { date: 'D' },
  '421-lagoon-4': { date: 'D' },
  '421-lagoon-5': { date: 'D' },
  '421-landward-marsh-1': { date: 'D' },
  '421-landward-marsh-2': { date: 'D' },
  '421-landward-marsh-3': { date: 'D' },
  '421-lido-barrier-1': { date: 'D' },
  '421-lido-barrier-2': { date: 'D' },
  '421-mainland-1': { date: 'D' },
  '421-malamocco-inlet-1': { position: 'D', date: 'D' },
  '421-murano-flats-1': { date: 'D' },
  '421-northern-margin-1': { date: 'D' },
  '421-san-francesco-marsh-1': { date: 'D' },
  '421-san-nicolo-inlet-1': { position: 'D', date: 'D' },
  '421-sant-erasmo-1': { date: 'D' },
  '421-sant-erasmo-2': { date: 'D' },
  '421-sant-erasmo-inlet-1': { position: 'D', date: 'D' },
  '421-sant-erasmo-inlet-2': { position: 'D', date: 'D' },
  '421-sile-inflow-1': { position: 'D', date: 'D' },
  '421-torcello-channel-1': { position: 'D', date: 'D' },
  '421-torcello-delta-1': { date: 'D' },
  '421-torcello-delta-2': { date: 'D' },
  '421-torcello-shore-1': { date: 'D' },
  '421-treporti-flats-1': { date: 'D' },
  '421-western-flats-1': { date: 'D' },
  '421-western-flats-2': { date: 'D' },
  '421-western-flats-3': { date: 'D' },
  '421-western-flats-4': { date: 'D' },
  '421-western-flats-5': { date: 'D' },
  '421-western-flats-6': { date: 'D' },
}

// Individually reviewed c540 cells; no other edition changes.
const terrain540Grades = {
  "c540-ammiana-1": {
    "date": "D"
  },
  "c540-costanziaco-1": {
    "date": "D"
  },
  "c540-costanziaco-la-cura-1": {
    "date": "D"
  },
  "c540-east-barrier-1": {
    "date": "D"
  },
  "c540-lagoon-1": {
    "date": "D"
  },
  "c540-lagoon-2": {
    "date": "D"
  },
  "c540-lagoon-3": {
    "date": "D"
  },
  "c540-lagoon-4": {
    "date": "D"
  },
  "c540-lagoon-5": {
    "date": "D"
  },
  "c540-landward-marsh-1": {
    "date": "D"
  },
  "c540-landward-marsh-2": {
    "date": "D"
  },
  "c540-landward-marsh-3": {
    "date": "D"
  },
  "c540-landward-marsh-4": {
    "date": "D"
  },
  "c540-mainland-1": {
    "date": "D"
  },
  "c540-mainland-2": {
    "date": "D"
  },
  "c540-murano-flats-1": {
    "date": "D"
  },
  "c540-northern-margin-1": {
    "date": "D"
  },
  "c540-northern-margin-2": {
    "date": "D"
  },
  "c540-piave-vecchia-1": {
    "position": "D",
    "date": "D"
  },
  "c540-san-francesco-marsh-1": {
    "date": "D"
  },
  "c540-sant-erasmo-1": {
    "date": "D"
  },
  "c540-sant-erasmo-2": {
    "date": "D"
  },
  "c540-sant-erasmo-inlet-1": {
    "position": "D",
    "date": "D"
  },
  "c540-sant-erasmo-inlet-2": {
    "position": "D",
    "date": "D"
  },
  "c540-sile-inflow-1": {
    "position": "D",
    "date": "D"
  },
  "c540-torcello-channel-1": {
    "position": "D",
    "date": "D"
  },
  "c540-torcello-delta-1": {
    "date": "D"
  },
  "c540-torcello-delta-2": {
    "date": "D"
  },
  "c540-torcello-shore-1": {
    "date": "D"
  },
  "c540-treporti-flats-1": {
    "date": "D"
  }
}

// Exact-ID corrections from the independent Lido c540–c840 audit.
const lidoTerrainGrades = {
  'c540-adriatic-1': { date: 'D' },
  'c540-east-barrier-1': { date: 'D' },
  'c540-lagoon-1': { date: 'D' },
  'c540-lagoon-2': { date: 'D' },
  'c540-lagoon-3': { date: 'D' },
  'c540-lagoon-4': { date: 'D' },
  'c540-lagoon-5': { date: 'D' },
  'c540-landward-marsh-1': { date: 'D' },
  'c540-landward-marsh-2': { date: 'D' },
  'c540-landward-marsh-3': { date: 'D' },
  'c540-landward-marsh-4': { date: 'D' },
  'c540-lido-barrier-1': { date: 'D' },
  'c540-lido-barrier-2': { date: 'D' },
  'c540-mainland-1': { date: 'D' },
  'c540-mainland-2': { date: 'D' },
  'c540-malamocco-inlet-1': { position: 'D', date: 'D' },
  'c540-san-nicolo-inlet-1': { position: 'D', date: 'D' },
  'c540-western-flats-1': { date: 'D' },
  'c540-western-flats-2': { date: 'D' },
  'c540-western-flats-3': { date: 'D' },
  'c540-western-flats-4': { date: 'D' },
  'c540-western-flats-5': { date: 'D' },
  'c540-western-flats-6': { date: 'D' },
  'c700-adriatic-1': { date: 'D' },
  'c700-east-barrier-1': { date: 'D' },
  'c700-lagoon-1': { date: 'D' },
  'c700-lagoon-2': { date: 'D' },
  'c700-lagoon-3': { date: 'D' },
  'c700-lagoon-4': { date: 'D' },
  'c700-lagoon-5': { date: 'D' },
  'c700-landward-marsh-1': { date: 'D' },
  'c700-landward-marsh-2': { date: 'D' },
  'c700-landward-marsh-3': { date: 'D' },
  'c700-landward-marsh-4': { date: 'D' },
  'c700-lido-barrier-1': { date: 'D' },
  'c700-lido-barrier-2': { date: 'D' },
  'c700-mainland-1': { date: 'D' },
  'c700-mainland-2': { date: 'D' },
  'c700-malamocco-inlet-1': { position: 'D', date: 'D' },
  'c700-san-nicolo-inlet-1': { position: 'D', date: 'D' },
  'c700-western-flats-1': { date: 'D' },
  'c700-western-flats-2': { date: 'D' },
  'c700-western-flats-3': { date: 'D' },
  'c700-western-flats-4': { date: 'D' },
  'c700-western-flats-5': { date: 'D' },
  'c700-western-flats-6': { date: 'D' },
  'c840-adriatic-1': { date: 'D' },
  'c840-east-barrier-1': { date: 'D' },
  'c840-lagoon-1': { date: 'D' },
  'c840-lagoon-2': { date: 'D' },
  'c840-lagoon-3': { date: 'D' },
  'c840-lagoon-4': { date: 'D' },
  'c840-lagoon-5': { date: 'D' },
  'c840-landward-marsh-1': { date: 'D' },
  'c840-landward-marsh-2': { date: 'D' },
  'c840-landward-marsh-3': { date: 'D' },
  'c840-landward-marsh-4': { date: 'D' },
  'c840-lido-barrier-1': { date: 'D' },
  'c840-lido-barrier-2': { date: 'D' },
  'c840-mainland-1': { date: 'D' },
  'c840-mainland-2': { date: 'D' },
  'c840-malamocco-inlet-1': { position: 'D', date: 'D' },
  'c840-san-nicolo-inlet-1': { position: 'D', date: 'D' },
  'c840-western-flats-1': { date: 'D' },
  'c840-western-flats-2': { date: 'D' },
  'c840-western-flats-3': { date: 'D' },
  'c840-western-flats-4': { date: 'D' },
  'c840-western-flats-5': { date: 'D' },
}

// Terrain dates and local channel positions checked against the Rivoalto excavation record.
const rivoaltoTerrainGrades = {
  'c700-dorsoduro-flats-1': { date: 'D' },
  'c700-olivolo-1': { date: 'D' },
  'c700-olivolo-channel-1': { date: 'D', position: 'D' },
  'c700-rivoalto-channel-1': { date: 'D', position: 'D' },
  'c700-rivoalto-flats-1': { date: 'D' },
  'c700-rivoalto-flats-2': { date: 'D' },
  'c700-rivoalto-flats-3': { date: 'D' },
  'c700-rivoalto-flats-4': { date: 'D' },
  'c700-rivoalto-flats-5': { date: 'D' },
  'c700-rivoalto-flats-6': { date: 'D' },
  'c700-rivoalto-north-1': { date: 'D' },
  'c700-rivoalto-north-2': { date: 'D' },
  'c700-rivoalto-south-1': { date: 'D' },
  'c700-rivoalto-south-2': { date: 'D' },
  'c840-dorsoduro-flats-1': { date: 'D' },
  'c840-olivolo-1': { date: 'D' },
  'c840-olivolo-channel-1': { date: 'D', position: 'D' },
  'c840-rivoalto-channel-1': { date: 'D', position: 'D' },
  'c840-rivoalto-flats-1': { date: 'D' },
  'c840-rivoalto-flats-2': { date: 'D' },
  'c840-rivoalto-flats-3': { date: 'D' },
  'c840-rivoalto-flats-4': { date: 'D' },
  'c840-rivoalto-flats-5': { date: 'D' },
  'c840-rivoalto-flats-6': { date: 'D' },
  'c840-rivoalto-north-1': { date: 'D' },
  'c840-rivoalto-north-2': { date: 'D' },
  'c840-rivoalto-south-1': { date: 'D' },
  'c840-rivoalto-south-2': { date: 'D' },
  'c840-san-marco-settlement-ground-1': { date: 'D' },
  'c840-san-marco-tidal-basin-1': { date: 'D', position: 'D' },
  'c840-san-marco-tidal-basin-2': { date: 'D', position: 'D' },
}

const rivoaltoEarlyZones = new Set([
  'dorsoduro-flats', 'olivolo', 'olivolo-channel', 'rivoalto-channel',
  'rivoalto-flats', 'rivoalto-north', 'rivoalto-south',
])
const rivoaltoEarlyChannelLabels = {
  'rivoalto-channel': { en: 'Illustrative Rivoalto tidal channel', it: 'Canale di marea schematico di Rivoalto' },
  'olivolo-channel': { en: 'Illustrative Olivolo tidal channel', it: 'Canale di marea schematico di Olivolo' },
}

export const isRivoalto421Terrain = (eraId, zone) => eraId === '421' && rivoaltoEarlyZones.has(zone)
export const isRivoalto540Terrain = (eraId, zone) => eraId === 'c540' && rivoaltoEarlyZones.has(zone)

/**
 * @param {string} eraId
 * @param {'low' | 'working' | 'high'} [water]
 * @returns {import('geojson').FeatureCollection<import('geojson').Polygon, {
 *   id: string, zone: string, label: {en: string, it: string}, sourceIds: string[],
 *   surfaceM: number, kind: string, classification: string, uncertain: boolean,
 *   grades: typeof grades, basis: string, note?: {en: string, it: string}
 * }>}
 */
export function earlyLandscape(eraId, water = 'working') {
  const scenario = water === 'low' ? 0 : water === 'high' ? 2 : 1
  const edition = Object.hasOwn(model.editions, eraId) ? model.editions[eraId] : null
  return {
    type: 'FeatureCollection',
    features: (edition?.features ?? []).map(({ geometry, classes, ...properties }) => {
      const classification = classes[scenario]
      const uncertain = classes[0] !== classes[2]
      const rivoalto421 = isRivoalto421Terrain(eraId, properties.zone)
      const rivoalto540 = isRivoalto540Terrain(eraId, properties.zone)
      const rivoalto = rivoalto421 || rivoalto540
      const channelLabel = rivoalto && rivoaltoEarlyChannelLabels[properties.zone]
      const featureGrades = rivoalto ? { ...grades, position: channelLabel ? 'D' : 'C', roof: 'N', date: 'D' }
        : properties.sourceIds.includes('woodcut1500') ? { ...grades, date: 'B' } : { ...grades, ...(eraId === '421' ? terrain421Grades[properties.id] : eraId === 'c540' ? terrain540Grades[properties.id] : {}) }
      return {
        type: 'Feature',
        id: properties.id,
        geometry: { type: 'Polygon', coordinates: geometry.coordinates },
        properties: {
          ...properties,
          label: eraId === '421' && properties.id === '421-san-nicolo-inlet-1'
            ? { en: 'Schematic San Nicolò inlet', it: 'Bocca schematica di San Nicolò' }
            : channelLabel || properties.label,
          sourceIds: rivoalto && properties.zone === 'olivolo'
            ? [...properties.sourceIds, rivoalto540 ? 'fortiOlivolo540' : 'fortiOlivolo']
            : rivoalto540 ? properties.sourceIds.map(id => id === 'cassiodorus' ? 'cassiodorus540' : id)
            : properties.sourceIds,
          classification,
          kind: scenario === 1 && uncertain ? 'uncertain' : classification,
          uncertain,
          grades: { ...featureGrades, ...lidoTerrainGrades[properties.id], ...rivoaltoTerrainGrades[properties.id] },
          basis: 'schematic',
          ...(rivoalto540 ? { note: rivoalto540Limit } : {}),
          ...(lidoTerrainGrades[properties.id] ? { note: {
            en: 'Schematic research preview: the exact phase boundary, date and elevation are unresolved. Position C means broad regional orientation only; named inlet alignments remain D. Water scenarios describe model sensitivity, not dated flooding or abandonment.',
            it: 'Anteprima di ricerca schematica: il limite di fase, la data e la quota esatti restano incerti. La posizione C indica soltanto un orientamento regionale generale; i tracciati delle bocche nominate restano D. Gli scenari idrici descrivono la sensibilità del modello, non date accertate di allagamento o abbandono.',
          } } : {}),
        },
      }
    }),
  }
}
