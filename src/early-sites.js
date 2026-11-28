import north from '../data/early-north.json' with { type: 'json' }
import rivoalto from '../data/early-rivoalto.json' with { type: 'json' }
import ducal from '../data/early-ducal.json' with { type: 'json' }
import medieval from '../data/early-medieval.json' with { type: 'json' }
import santaCroce from '../data/early-santa-croce.json' with { type: 'json' }
import castello from '../data/early-castello-c1346.json' with { type: 'json' }
import { earlyPiazzaPacket } from './early-piazza.js'
import { palmieriNotes } from './early-palmieri-evidence.js'
import { sanNicoloPacket } from './early-san-nicolo.js'
import { arcadeFootprint, arcadeReading, arcadeRecord, arcadeSources, loredan, timberHouse } from './grand-canal-arcades.js'
import { donato1200Note, donatoId, donatoPacket } from './murano-donato.js'
import { defaultChurchReading, inscriptionReading, torcelloInscription as torcello } from './state.js'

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
const medievalPacket = {
  features: [...medieval.features, ...santaCroce.features],
  sources: { ...medieval.sources, ...santaCroce.sources },
}
const castelloPacket = { sources: { ...medieval.sources, ...castello.sources }, features: castello.features }
const packets = [north, rivoalto, ducal, medievalPacket, castelloPacket, earlyPiazzaPacket, donatoPacket, sanNicoloPacket, {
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
// The Altinum monuments keep their stored date grade in 421: each note gives the evidence
// that dates the monument's presence then.
const site421Grades = {
  'altinum-city-wall': { roof: 'N' },
  'altinum-forum': { roof: 'N' },
  'altinum-theatre': { roof: 'N' },
  'altinum-amphitheatre': { roof: 'N' },
  'altinum-canal-alignment': { roof: 'N' },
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

export const santaCroceGround = 'medieval-santa-croce-parish-ground'
export const santaCroceHousing = 'medieval-santa-croce-late'

const site1346Corrections = {
  [santaCroceGround]: {
    grades: { footprint: 'D', date: 'D' },
    note: {
      en: 'Paolino and Dorigo place settlement near the Grand Canal and wet ground near Luprio. The shaded envelope indicates the area of the parish groups. Its edge, reclamation date and level are uncertain. The terrain shows dry ground under the western margin in the low and working scenarios and marsh in the high scenario.',
      it: 'Paolino e Dorigo collocano l’abitato presso il Canal Grande e le bassure umide presso Luprio. L’area semitrasparente indica la zona delle contrade. Restano incerti il suo limite, la data della bonifica e la quota. Sotto il margine occidentale il modello mostra terreno asciutto negli scenari di livello basso e di riferimento e una palude nello scenario di livello alto.',
    },
  },
  'medieval-grand-canal': {
    grades: { footprint: 'D' },
    note: {
      en: 'The broad bends connect the Rialto banks, the Cannaregio mouth and the south entrance (C). The two schematic bank lines, channel width and bed section are unresolved (D). The medieval mouth and bank of the Megio branch are also uncertain.',
      it: 'Le anse principali collegano le rive di Rialto, lo sbocco di Cannaregio e l’imbocco meridionale (C). I due tratti di riva sono schematici. Restano incerti i margini, la larghezza e la sezione del canale (D), come pure lo sbocco e la sponda del rio medievale del Megio.',
    },
  },
}

const torcelloSources = { ...north.sources, ...torcello.sources }

function propertiesForEra(properties, era) {
  const castelloEvidence = era === 'c1346' && castello.overrides[properties.id]?.properties
  if (castelloEvidence) return { ...properties, ...castelloEvidence }
  const arcade = arcadeRecord(properties.id, era)
  if (arcade) return {
    ...properties,
    height: arcade.eaves,
    note: arcade.summary,
    grades: properties.id === timberHouse ? properties.grades : { ...properties.grades, roof: 'D' },
    sourceIds: [...properties.sourceIds, ...arcade.sourceIds],
  }
  if (era === 'c1346' && Object.hasOwn(palmieriNotes, properties.id)) return {
    ...properties, note: palmieriNotes[properties.id],
    grades: { ...properties.grades, footprint: 'D', height: 'D', roof: 'D' },
  }
  const medievalCorrection = era === 'c1346' && site1346Corrections[properties.id]
  if (medievalCorrection) return {
    ...properties, ...medievalCorrection, grades: { ...properties.grades, ...medievalCorrection.grades },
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

export function earlySiteRecord(id, era, reading = defaultChurchReading, arcades = undefined, inscription = undefined) {
  for (const packet of packets) {
    const feature = packet.features.find(({ properties }) =>
      properties.id === id && visible(properties, era, reading, arcades))
    if (!feature) continue
    const properties = propertiesForEra(feature.properties, era)
    // The reader supplies a selection. Inventories use the stored field evidence.
    if (inscription !== undefined && id === torcello.featureId && torcello.eras.includes(era)) {
      const { date, dateGrade, note, sourceIds } = torcello.readings[inscriptionReading(inscription)]
      return {
        properties: {
          ...properties, date, dateGrade,
          // The selectable notes replace the aggregate church note in early-north.json.
          note: { en: `${note.en} ${torcello.churchNote.en}`, it: `${note.it} ${torcello.churchNote.it}` },
          sourceIds: [...new Set([
            ...sourceIds, ...properties.sourceIds.filter(id => id !== 'torcello-inscription-readings' && id !== 'gelichi-2010'),
          ])],
        },
        sources: torcelloSources,
      }
    }
    return {
      properties,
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
    const editionGeometry = era === 'c1200' ? medieval.c1200SiteGeometry[properties.id]
      : era === 'c1346' ? castello.overrides[properties.id]?.geometry : undefined
    const shape = arcade ? { type: 'Polygon', coordinates: [arcadeFootprint(arcade)] } : editionGeometry ?? geometry
    features.push({ type: 'Feature', geometry: shape, properties: { ...properties, ...grades } })
  }
  return { type: 'FeatureCollection', features }
}

// The two rings list their shared edge first. The rest of each ring is an exterior bank.
export const castelloArsenaleBanks = ['medieval-arsenale-vecchio', 'medieval-arsenale-nuovo'].map(id =>
  /** @type {GeoJSON.Feature<GeoJSON.LineString>} */ ({
    type: 'Feature',
    geometry: { type: 'LineString', coordinates: castello.overrides[id].geometry.coordinates[0].slice(1) },
    properties: { kind: 'water', id },
  }))

/** @returns {import('maplibre-gl').LngLatBoundsLike} */
export function northernLagoonSiteBounds() {
  let west = Infinity
  let south = Infinity
  let east = -Infinity
  let north = -Infinity
  for (const { geometry } of earlySiteFeatures('421').features) {
    const rings = geometry.type === 'Polygon' ? geometry.coordinates
      : geometry.type === 'MultiPolygon' ? geometry.coordinates.flat() : []
    for (const [lng, lat] of rings.flat()) {
      west = Math.min(west, lng)
      south = Math.min(south, lat)
      east = Math.max(east, lng)
      north = Math.max(north, lat)
    }
  }
  return [[west, south], [east, north]]
}
