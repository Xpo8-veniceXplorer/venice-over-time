import north from '../data/early-north.json' with { type: 'json' }
import rivoalto from '../data/early-rivoalto.json' with { type: 'json' }
import ducal from '../data/early-ducal.json' with { type: 'json' }
import medieval from '../data/early-medieval.json' with { type: 'json' }
import { defaultChurchReading } from './state.js'

const packets = [north, rivoalto, ducal, medieval]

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
  const correction = era === '421' ? site421Grades[properties.id] : era === 'c540' ? site540Grades[properties.id] : null
  return correction ? { ...properties, grades: { ...properties.grades, ...correction } } : properties
}

function visible(properties, era, reading) {
  return properties.eras.includes(era) && (!properties.reading || properties.reading === reading)
}

export function earlySiteRecord(id, era, reading = defaultChurchReading) {
  for (const packet of packets) {
    const feature = packet.features.find(({ properties }) =>
      properties.id === id && visible(properties, era, reading))
    if (feature) return { properties: propertiesForEra(feature.properties, era), sources: packet.sources }
  }
}

/** @returns {GeoJSON.FeatureCollection} */
export function earlySiteFeatures(era, reading = defaultChurchReading) {
  const features = []
  for (const packet of packets) for (const { geometry, properties: stored } of packet.features) {
    if (!visible(stored, era, reading)) continue
    const properties = propertiesForEra(stored, era)
    const grades = Object.fromEntries(Object.entries(properties.grades)
      .map(([attribute, grade]) => [attribute + '_grade', grade]))
    features.push({ type: 'Feature', geometry, properties: { ...properties, ...grades } })
  }
  return { type: 'FeatureCollection', features }
}
