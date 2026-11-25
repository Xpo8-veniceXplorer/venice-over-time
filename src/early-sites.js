import north from '../data/early-north.json' with { type: 'json' }
import rivoalto from '../data/early-rivoalto.json' with { type: 'json' }
import ducal from '../data/early-ducal.json' with { type: 'json' }
import medieval from '../data/early-medieval.json' with { type: 'json' }
import { earlyPiazzaPacket } from './early-piazza.js'
import { arcadeFootprint, arcadeReading, arcadeRecord, arcadeSources, loredan, timberHouse } from './grand-canal-arcades.js'
import { donatoPacket } from './murano-donato.js'
import { defaultChurchReading } from './state.js'

const arcadeReferences = { ...medieval.sources, ...arcadeSources }
const timberRecord = {
  id: timberHouse,
  eras: ['c1200'],
  kind: 'building',
  height: arcadeRecord(timberHouse).eaves,
  label: { en: 'Representative timber house', it: 'Casa tipo in legno' },
  note: arcadeRecord(timberHouse).summary,
  grades: { position: 'C', footprint: 'C', height: 'C', roof: 'C', appearance: 'C', date: 'C' },
  sourceIds: ['med-dorigo', 'med-modern-map'],
  site: 'medieval-san-marco-mercatoria',
  material: 'timber',
}
const packets = [north, rivoalto, ducal, medieval, earlyPiazzaPacket, donatoPacket, {
  sources: arcadeReferences,
  features: [{
    geometry: {
      type: 'Polygon',
      coordinates: [arcadeFootprint(arcadeRecord(timberHouse))],
    },
    properties: timberRecord,
  }],
}]

// Scope these historical-editor corrections to 421; later editions retain their grades.
const site421Grades = {
  'altinum-city-wall': { date: 'D' },
  'altinum-forum': { date: 'D' },
  'altinum-theatre': { date: 'D' },
  'altinum-odeon': { date: 'D' },
  'altinum-amphitheatre': { date: 'D' },
  'altinum-canal-alignment': { date: 'D' },
  'altinum-harbour-gate': { date: 'D' },
  'lio-piccolo-timber-building': { appearance: 'D' },
}

// Roman identification does not establish monument survival in c540.
const site540Grades = {
  "altinum-city-wall": {
    "date": "D"
  },
  "altinum-forum": {
    "date": "D"
  },
  "altinum-theatre": {
    "date": "D"
  },
  "altinum-odeon": {
    "date": "D"
  },
  "altinum-amphitheatre": {
    "date": "D"
  },
  "altinum-canal-alignment": {
    "date": "D"
  },
  "altinum-harbour-gate": {
    "date": "D"
  }
}

function propertiesForEra(properties, era) {
  const arcade = era === 'c1200' && arcadeRecord(properties.id)
  if (arcade) return {
    ...properties,
    height: arcade.eaves,
    note: arcade.summary,
    grades: properties.id === timberHouse ? properties.grades : { ...properties.grades, roof: 'D' },
    sourceIds: [...properties.sourceIds, ...arcade.sourceIds],
  }
  const correction = era === '421' ? site421Grades[properties.id] : era === 'c540' ? site540Grades[properties.id] : null
  return correction ? { ...properties, grades: { ...properties.grades, ...correction } } : properties
}

// An omitted arcade reading includes all evidence records for the atlas inventories.
function visible(properties, era, reading, arcades) {
  return properties.eras.includes(era) && (!properties.reading || properties.reading === reading) &&
    (era !== 'c1200' || properties.id !== loredan || arcades === undefined || arcades === arcadeReading)
}

export function earlySiteRecord(id, era, reading = defaultChurchReading, arcades = undefined) {
  for (const packet of packets) {
    const feature = packet.features.find(({ properties }) =>
      properties.id === id && visible(properties, era, reading, arcades))
    if (feature) return {
      properties: propertiesForEra(feature.properties, era),
      sources: era === 'c1200' && arcadeRecord(id) ? arcadeReferences : packet.sources,
    }
  }
}

/** @returns {GeoJSON.FeatureCollection} */
export function earlySiteFeatures(era, reading = defaultChurchReading, arcades = undefined) {
  const features = []
  for (const packet of packets) for (const { geometry, properties: stored } of packet.features) {
    if (!visible(stored, era, reading, arcades)) continue
    const properties = propertiesForEra(stored, era)
    const grades = Object.fromEntries(Object.entries(properties.grades)
      .map(([attribute, grade]) => [attribute + '_grade', grade]))
    const arcade = era === 'c1200' && arcadeRecord(properties.id)
    const shape = arcade ? { type: 'Polygon', coordinates: [arcadeFootprint(arcade)] } : geometry
    features.push({ type: 'Feature', geometry: shape, properties: { ...properties, ...grades } })
  }
  return { type: 'FeatureCollection', features }
}
