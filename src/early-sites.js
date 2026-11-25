import north from '../data/early-north.json' with { type: 'json' }
import rivoalto from '../data/early-rivoalto.json' with { type: 'json' }
import ducal from '../data/early-ducal.json' with { type: 'json' }
import medieval from '../data/early-medieval.json' with { type: 'json' }
import { earlyPiazzaPacket } from './early-piazza.js'
import { palmieriNotes } from './early-palmieri.js'
import { sanNicoloPacket } from './early-san-nicolo.js'
import { arcadeFootprint, arcadeReading, arcadeRecord, arcadeSources, loredan, timberHouse } from './grand-canal-arcades.js'
import { donato1200Note, donatoId, donatoPacket } from './murano-donato.js'
import { defaultChurchReading } from './state.js'

const arcadeReferences = { ...medieval.sources, ...arcadeSources }
const timberRecord = {
  id: timberHouse,
  eras: ['c1200'],
  kind: 'building',
  height: arcadeRecord(timberHouse, 'c1200').eaves,
  label: { en: 'Representative timber house', it: 'Casa tipo in legno' },
  note: arcadeRecord(timberHouse, 'c1200').summary,
  grades: { position: 'C', footprint: 'C', height: 'C', roof: 'C', appearance: 'C', date: 'C' },
  sourceIds: ['med-dorigo', 'med-modern-map'],
  site: 'medieval-san-marco-mercatoria',
  material: 'timber',
}
const packets = [north, rivoalto, ducal, medieval, earlyPiazzaPacket, donatoPacket, sanNicoloPacket, {
  sources: arcadeReferences,
  features: [{
    geometry: {
      type: 'Polygon',
      coordinates: [arcadeFootprint(arcadeRecord(timberHouse, 'c1200'))],
    },
    properties: timberRecord,
  }],
}]

// Scope these historical-editor corrections to 421; later editions retain their grades.
const site421Grades = {
  'altinum-city-wall': { roof: 'N', date: 'D' },
  'altinum-forum': { roof: 'N', date: 'D' },
  'altinum-theatre': { roof: 'N', date: 'D' },
  'altinum-odeon': { date: 'D' },
  'altinum-amphitheatre': { roof: 'N', date: 'D' },
  'altinum-canal-alignment': { roof: 'N', date: 'D' },
  'altinum-harbour-gate': { date: 'D' },
  'lio-piccolo-timber-building': { appearance: 'D' },
  'torcello-late-roman-occupation': { roof: 'N' },
  'san-francesco-north-bank-palisades': { roof: 'N' },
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
  const arcade = arcadeRecord(properties.id, era)
  if (arcade) return {
    ...properties,
    height: arcade.eaves,
    note: arcade.summary,
    grades: properties.id === timberHouse ? properties.grades : { ...properties.grades, roof: 'D' },
    sourceIds: [...properties.sourceIds, ...arcade.sourceIds],
  }
  if (era === 'c1346' && Object.hasOwn(palmieriNotes, properties.id)) return {
    ...properties, note: palmieriNotes[properties.id], grades: { ...properties.grades, roof: 'D' },
  }
  if (era === 'c1200' && properties.id === donatoId) return { ...properties, note: donato1200Note }
  const medievalEvidence = era === 'c1200' ? medieval.c1200SiteEvidence[properties.id]
    : era === 'c1346' ? medieval.c1346SiteEvidence[properties.id] : undefined
  if (medievalEvidence) return { ...properties, ...medievalEvidence }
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
      sources: arcadeRecord(id, era) ? arcadeReferences : packet.sources,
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
    const arcade = arcadeRecord(properties.id, era)
    const shape = arcade ? { type: 'Polygon', coordinates: [arcadeFootprint(arcade)] } : geometry
    features.push({ type: 'Feature', geometry: shape, properties: { ...properties, ...grades } })
  }
  return { type: 'FeatureCollection', features }
}

/** @returns {import('maplibre-gl').LngLatBoundsLike} */
export function northernLagoonSiteBounds() {
  let west = Infinity
  let south = Infinity
  let east = -Infinity
  let north = -Infinity
  for (const { geometry } of earlySiteFeatures('421').features) {
    if (geometry.type !== 'Polygon') continue
    for (const [lng, lat] of geometry.coordinates.flat()) {
      west = Math.min(west, lng)
      south = Math.min(south, lat)
      east = Math.max(east, lng)
      north = Math.max(north, lat)
    }
  }
  return [[west, south], [east, north]]
}
