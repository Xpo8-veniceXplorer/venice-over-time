import north from '../research/data/early-north.json' with { type: 'json' }
import rivoalto from '../research/data/early-rivoalto.json' with { type: 'json' }
import ducal from '../research/data/early-ducal.json' with { type: 'json' }
import medieval from '../research/data/early-medieval.json' with { type: 'json' }
import santaCroce from '../research/data/early-santa-croce.json' with { type: 'json' }
import castello from '../research/data/early-castello-c1346.json' with { type: 'json' }
import sites1050 from '../research/data/early-c1050-sites.json' with { type: 'json' }
import sites1100 from '../research/data/early-c1100-sites.json' with { type: 'json' }
import sites1120 from '../research/data/early-c1120-sites.json' with { type: 'json' }
import sites1160 from '../research/data/early-c1160-sites.json' with { type: 'json' }
import waterWorks from '../research/data/early-water-works.json' with { type: 'json' }
import { absorbedBlock } from './early-block-ids.js'
import { earlyPiazzaPacket } from './early-piazza.js'
import { palmieriNotes } from './early-palmieri-evidence.js'
import { sanNicoloPacket } from './early-san-nicolo.js'
import { arcadeFootprint, arcadeReading, arcadeRecord, arcadeSources, loredan, timberHouse } from './grand-canal-arcades.js'
import { donato1200Note, donatoId, donatoPacket } from './murano-donato.js'
import { defaultChurchReading, harbourReadings, inscriptionReading, torcelloInscription as torcello } from './state.js'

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
const packets = [north, waterWorks, rivoalto, ducal, sites1050, sites1100, sites1120, sites1160, medievalPacket, castelloPacket, earlyPiazzaPacket, donatoPacket, sanNicoloPacket, {
  sources: arcadeReferences,
  features: [{
    geometry: {
      type: 'Polygon',
      coordinates: [arcadeFootprint(arcadeRecord(timberHouse, 'c1200'))],
    },
    properties: timberRecord,
  }],
}]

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

// The state at c. 1000 of a site an earlier edition also draws: its own note, date and sources, and, in a detailed
// site, a plan on the ground without height, since no source gives one after 900 and grade D is not allowed then.
const c1000SiteEvidence = { ...north.c1000SiteEvidence, ...rivoalto.c1000SiteEvidence, ...ducal.c1000SiteEvidence }
// The records of other editions that c. 1100 and c. 1120 also draw, with their state in each: its note, grades and further
// sources, and for the ducal castle a plan clipped by the Contarini church (research/data/early-c1100-sites.json and
// early-c1120-sites.json). c. 1120 builds on c. 1100, and c. 1160 on c. 1120 (early-c1160-sites.json): a record they list
// takes the evidence of the latest over that of the editions before it. c. 1050 builds on c. 1000 (early-c1050-sites.json):
// a record it lists takes its own evidence over the c. 1000 evidence of the record, if any.
/** @type {Record<string, Record<string, any>>} */
const carriedEvidence = { c1050: sites1050.c1050SiteEvidence, c1100: sites1100.c1100SiteEvidence, c1120: sites1120.c1120SiteEvidence,
  c1160: sites1160.c1160SiteEvidence }
const carriedOn = /** @type {Record<string, string>} */ ({ c1120: 'c1100', c1160: 'c1120' })
/** @type {Record<string, Record<string, any>>} */
const carriedBase = { c1050: c1000SiteEvidence }
const carriedSources = { c1050: sites1050.sources, c1100: sites1100.sources, c1120: { ...sites1100.sources, ...sites1120.sources },
  c1160: { ...sites1100.sources, ...sites1120.sources, ...sites1160.sources } }
const carried = (/** @type {string} */ era, /** @type {string} */ id) => Object.hasOwn(carriedEvidence[era] ?? {}, id)
/** A record's evidence in an edition that carries it, over its evidence in the editions that one builds on. */
function carriedRecord(/** @type {string} */ era, /** @type {string} */ id) {
  const own = carriedEvidence[era][id]
  const earlier = carriedOn[era]
  const base = earlier && carriedEvidence[earlier][id] ? carriedRecord(earlier, id) : carriedBase[era]?.[id]
  return base ? { ...base, ...own, grades: { ...base.grades, ...own.grades },
    sourceIds: [...new Set([...base.sourceIds ?? [], ...own.sourceIds])] } : own
}

function propertiesForEra(properties, era) {
  if (carried(era, properties.id)) {
    // The evidence's geometry replaces the feature's in earlySiteFeatures, not a property.
    const evidence = Object.fromEntries(Object.entries(carriedRecord(era, properties.id)).filter(([key]) => key !== 'geometry'))
    return {
      ...properties, ...evidence, eras: [...new Set([...properties.eras, era])], grades: { ...properties.grades, ...evidence.grades },
      sourceIds: [...new Set([...properties.sourceIds, ...evidence.sourceIds])],
    }
  }
  const evidence1000 = era === 'c1000' && c1000SiteEvidence[properties.id]
  if (evidence1000) return { ...properties, ...evidence1000, grades: { ...properties.grades, ...evidence1000.grades } }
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
  return properties
}

export const torcelloHouses = 'torcello-north-timber-houses'
export const torcelloWarehouse = 'torcello-port-warehouse'

// An omitted arcade reading includes all evidence records for the atlas inventories. The same argument
// carries the edition's other alternative readings, such as the c. 540 Torcello houses, and lists of sites to omit
// from c. 1050 through c. 1160 (state.js, alternativeReading).
// c. 1200 joins its two independent readings by commas: the possible Ca' Loredan and the Rialto boat bridge, whose record
// names 'boat-bridge' as its alternative, so the default ferry reading draws no crossing structure.
// c. 700 draws either the Torcello warehouse or, in the other reading, the timber house that replaced it on the same plan.
// Only c. 840 offers the four San Marco plans. c. 1000 draws the one plan whose records list it, Dorigo's, whatever
// reading the link carries, and its c. 1000 evidence clears the reading.
function visible(properties, era, reading, arcades) {
  return (properties.eras.includes(era) || carried(era, properties.id)) &&
    (!properties.reading || era === 'c1000' || era === 'c1050' || properties.reading === reading) &&
    (era !== 'c1200' || properties.id !== loredan || arcades === undefined || arcades.split(',').includes(arcadeReading)) &&
    (era !== 'c700' || properties.id !== torcelloWarehouse || arcades === undefined || !arcades.split(',').includes(harbourReadings.c700)) &&
    (arcades === undefined || !['c1050', 'c1100', 'c1120', 'c1160'].includes(era) || !arcades.split(',').includes(properties.id)) &&
    (!properties.alternative || arcades === undefined || arcades.split(',').includes(properties.alternative))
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
      sources: arcadeRecord(id, era) ? arcadeReferences : carried(era, id) ? { ...carriedSources[era], ...packet.sources } : packet.sources,
    }
  }
}

/** The block groups replace the absorbed representative groups unless `absorbed` asks for them.
 * With `water: 'high'`, groups whose edition record sets `marshAtHigh` are left out: the terrain is marsh under them.
 * Without `water`, every group is included, as the inventories and the block bake need.
 * @returns {GeoJSON.FeatureCollection} */
export function earlySiteFeatures(era, reading = defaultChurchReading, arcades = undefined, { absorbed = false, water = undefined } = {}) {
  const features = []
  for (const packet of packets) for (const { geometry, properties: stored } of packet.features) {
    if (!visible(stored, era, reading, arcades) || absorbedBlock(era, stored.id) !== absorbed) continue
    const properties = propertiesForEra(stored, era)
    if (water === 'high' && properties.marshAtHigh) continue
    const grades = Object.fromEntries(Object.entries(properties.grades)
      .map(([attribute, grade]) => [attribute + '_grade', grade]))
    const arcade = arcadeRecord(properties.id, era)
    const editionGeometry = era === 'c1200' ? medieval.c1200SiteGeometry[properties.id]
      : era === 'c1346' ? castello.overrides[properties.id]?.geometry
      : carried(era, properties.id) ? carriedRecord(era, properties.id).geometry : undefined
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
