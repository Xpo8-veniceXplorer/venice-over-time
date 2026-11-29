// Release gap 9: every feature the atlas can show resolves a grade for each of the six attributes and at least
// one source, and every source it cites is in the registry the reader links it from.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { evidenceAttributes, evidenceEditionIds, evidenceSources, featureEvidence, revisionIds } from '../src/city-evidence.js'
import { landmarkDefinitions } from '../src/city-landmarks.js'
import { earlyBlockEditions, prepareEarlyBlocks } from '../src/early-block-groups.js'
import { earlyEditionIds } from '../src/early-editions.js'
import { earlyLandscape, earlyLandscapeSources } from '../src/early-landscape.js'
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'
import { evidenceCards } from '../src/evidence-cards/index.js'
import { sites } from '../src/evidence-landmarks.js'
import { arcadeReading } from '../src/grand-canal-arcades.js'
import { ordinaryReviewDownload, ordinaryReviewSource } from '../src/ordinary-review.js'
import { pipelineEvidence } from '../src/pipeline-evidence.js'
import { reviewWords } from '../src/review-common.js'
import { featureCard } from '../src/review-reader.js'
import { churchReadings, defaultChurchReading, torcelloHouseReading, torcelloInscription, waterLevels } from '../src/state.js'

globalThis.location ??= new URL('https://example.org')

const read = path => readFileSync(new URL('../' + path, import.meta.url))
const gunzipJson = path => JSON.parse(gunzipSync(read(path)).toString())
const byNumber = (a, b) => parseInt(a) - parseInt(b)

// Every building in the zoom-16 city tiles, in a fixed order. The lower zooms draw the same buildings.
const tileRoot = new URL('../public/city/tiles/16/', import.meta.url)
const buildings = readdirSync(tileRoot).sort(byNumber).flatMap(x => readdirSync(new URL(x + '/', tileRoot)).sort(byNumber)
  .flatMap(file => {
    // Pbf 4 reads doubles using a view starting at byte zero.
    const layer = new VectorTile(new Pbf(Uint8Array.from(readFileSync(new URL(`${x}/${file}`, tileRoot))))).layers.buildings
    return Array.from({ length: layer?.length ?? 0 }, (_, i) => layer.feature(i).properties)
  }))

// A roofscape roof opens the record of its wall with the tags the roof bake recorded (pickOrdinarySurface in src/engraving.js).
const roofs = JSON.parse(read('public/roofscape/index.json').toString()).chunks
  .flatMap(([id]) => gunzipJson(`public/roofscape/${id}.json.gz`))
  .flatMap(([first, last, , , , key, extra]) => ((Array.isArray(key) ? key : extra) ?? [])
    .map(([buildingId, , , , , profile, wallHeight, surface, tags]) => ({
      first, last,
      properties: { ...tags, building_id: buildingId, tier: 'roof', ordinary_review: profile, wall_height: wallHeight, ...surface },
    })))

/** The record the reader opens for a building (featureCard in src/review-reader.js). */
const tileRecord = (eraId, properties) =>
  pipelineEvidence(properties, featureEvidence(eraId, properties.building_id) || featureEvidence(eraId, 'ordinary-building'))

/** What a record lacks: a grade for an attribute, any source, or a source its registry knows. */
function gaps(grades, sourceIds, registered) {
  const missing = evidenceAttributes.filter(attribute => !/^[ABCDN]$/.test(String(grades?.[attribute])))
    .map(attribute => attribute + ' grade')
  if (!sourceIds?.length) missing.push('no source')
  const unknown = [...new Set(sourceIds ?? [])].filter(id => !registered(id))
  if (unknown.length) missing.push('unregistered ' + unknown.join(', '))
  return missing
}

/** A city record. The reader links an ordinary review's sources from its packet (sourceLinks in src/review-reader.js). */
function cityGaps(eraId, record) {
  if (!record) return ['no record']
  const packet = record.ordinaryReview && ordinaryReviewDownload(eraId, record.area)
  const registered = id => Boolean((packet && ordinaryReviewSource(eraId, id, record.area)) || Object.hasOwn(evidenceSources, id))
  const grades = Object.fromEntries(evidenceAttributes.map(attribute => [attribute, record.attributes[attribute]?.grade]))
  const sourceIds = [...record.sourceIds, ...evidenceAttributes.flatMap(attribute => record.attributes[attribute]?.sourceIds ?? [])]
  return gaps(grades, sourceIds, registered)
}

const cityRecordIds = eraId =>
  new Set([...Object.keys(sites), ...landmarkDefinitions(eraId).map(({ id }) => id), ...revisionIds(eraId)])

test('every building in the city tiles and every roofscape roof resolves six grades and registered sources in each edition that draws it', () => {
  assert.ok(buildings.length && roofs.length)
  const features = [...buildings.map(properties => ({ first: properties.first, last: properties.last, properties })), ...roofs]
  const failures = []
  let checked = 0
  for (const [edition, eraId] of evidenceEditionIds.entries()) {
    for (const { first, last, properties } of features) {
      if (first > edition || last < edition) continue
      checked++
      for (const gap of cityGaps(eraId, tileRecord(eraId, properties))) {
        failures.push(`${eraId} ${properties.building_id} ${properties.tier}: ${gap}`)
      }
    }
  }
  assert.deepEqual(failures.slice(0, 20), [], `${failures.length} of ${checked} drawn features fail`)
})

test('every city landmark, detailed site, dated revision and base record resolves six grades and registered sources', () => {
  const failures = []
  for (const eraId of evidenceEditionIds) {
    for (const id of [...cityRecordIds(eraId), 'ordinary-building', 'modern-water']) {
      for (const gap of cityGaps(eraId, featureEvidence(eraId, id))) failures.push(`${eraId} ${id}: ${gap}`)
    }
  }
  assert.deepEqual(failures, [])
})

test('every early site, terrain cell and block record resolves six grades and registered sources', () => {
  const failures = []
  for (const eraId of earlyEditionIds) {
    // Each reading the reader can select: the c. 840 churches, the c. 540 Torcello houses, the c. 1200 Loredan
    // arcades and the Torcello inscription. The block groups replace the absorbed sites, which keep their records.
    const readings = eraId === 'c840' ? churchReadings : [defaultChurchReading]
    const alternatives = ['', ...(eraId === 'c540' ? [torcelloHouseReading] : eraId === 'c1200' ? [arcadeReading] : [])]
    for (const reading of readings) for (const alternative of alternatives) for (const absorbed of [false, true]) {
      for (const { properties: { id } } of earlySiteFeatures(eraId, reading, alternative, { absorbed }).features) {
        const inscriptions = id === torcelloInscription.featureId && torcelloInscription.eras.includes(eraId)
          ? Object.keys(torcelloInscription.readings) : [undefined]
        for (const inscription of inscriptions) {
          const record = earlySiteRecord(id, eraId, reading, alternative, inscription)
          const label = `${eraId} ${id} (${[reading, alternative, inscription].filter(Boolean).join(', ')})`
          const found = record ? gaps(record.properties.grades, record.properties.sourceIds, key => Boolean(record.sources[key])) : ['no record']
          for (const gap of found) failures.push(`${label}: ${gap}`)
        }
      }
    }
    for (const water of waterLevels) {
      for (const { properties } of earlyLandscape(eraId, water).features) {
        for (const gap of gaps(properties.grades, properties.sourceIds, key => Object.hasOwn(earlyLandscapeSources, key))) {
          failures.push(`${eraId} ${properties.id} (${water} water): ${gap}`)
        }
      }
    }
  }
  for (const eraId of earlyBlockEditions) {
    const blocks = prepareEarlyBlocks(gunzipJson(`data/period-city/blocks-${eraId}.geojson.gz`),
      gunzipJson(`data/period-city/canals-${eraId}.geojson.gz`))
    // The grades and sources each block card reads (src/early-reader.js). A block group's card combines those of its houses and plots.
    for (const { properties: f } of blocks.records.values()) {
      if (f.kind === 'block-group') continue
      const landmark = f.kind === 'landmark-part' ? blocks.landmarks[f.landmark] : undefined
      const profile = f.kind === 'canal' ? blocks.canals.profiles[f.reach] : blocks.profiles[f.setting]
      const grades = landmark?.grades ?? (f.kind === 'canal' ? f.grades : f.kind === 'open-plot' ? profile.plotGrades : profile.grades)
      const sourceIds = landmark ? Object.values(landmark.sources).flat()
        : f.kind === 'canal' ? profile.sources : Object.values(profile.sources).flat()
      for (const gap of gaps(grades, sourceIds, key => Object.hasOwn(blocks.sources, key))) failures.push(`${eraId} ${f.id}: ${gap}`)
    }
  }
  assert.deepEqual(failures.slice(0, 20), [], `${failures.length} early records fail`)
})

const giudeccaDraw = draw => `Giudecca 1913 audit draw ${draw}, stock geometry under review. The disposition card ` +
  '(src/giudecca-1913-audit.js) shows the audit note and sources but no grade per attribute. Giudecca waits on the last bake (release gap 1).'

// Reader cards that replace the graded record with findings of their own. Each record still resolves six grades
// through featureEvidence above, but the card the reader opens does not show them. Remove an entry once its card does.
const cardGaps = Object.freeze({
  '1500 ponte-san-lorenzo-1500': 'The Ponte San Lorenzo card (src/evidence-cards/castello.js) shows three findings on form, ' +
    'placement and materials in place of the six grades featureEvidence gives it (CCCNCB).',
  '1846 osm-20223010-417ed9328ff73093': 'The card for the canal front of Castello 5744 (paradisoHouse in src/evidence-cards/castello.js) ' +
    'grades Ruskin’s openings B, C and D in prose and shows no grade per attribute. Its roof and ridge open the ordinary record.',
  '1913 osm-7917867142-19c04422da87f907': giudeccaDraw(4),
  '1913 osm-1388413220-d1b4dc2e316ea2c8': giudeccaDraw(5),
  '1913 osm-1388413220-c15482248d960440': giudeccaDraw(19),
  '1913 osm-1388412270-f17c4cb851aa0d92': giudeccaDraw(25),
  '1913 osm-1388412270-223da441a639b4ab': giudeccaDraw(29),
  '1913 osm-23827960-070a460089f3ab14': giudeccaDraw(30),
})

/** A deterministic sequence in [0, 1) (mulberry32). */
function seeded(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Buildings that a fixed-sample audit or an evidence card names. The reader may open a card of their own for them.
const auditRoot = new URL('../public/reviews/district-audits/', import.meta.url)
const namedBuildings = new Set([
  ...readdirSync(auditRoot).filter(name => name.endsWith('.json'))
    .flatMap(name => [...readFileSync(new URL(name, auditRoot), 'utf8').matchAll(/"([^"\\]+)"/g)].map(([, text]) => text)),
  ...evidenceCards.flatMap(({ match }) => [match.building ?? [], match.sample ?? []].flat()),
])

test('reader cards show six grades and a source link, apart from the frozen card gaps', () => {
  const rows = reviewWords('en').attrs.map(label =>
    new RegExp(`<dt>${label}</dt><dd>(?:<details><summary>)?(?:<b>|<strong>)?[ABCDN](?=[\\s<·])`))
  const failing = new Set()
  const check = (eraId, featureId, properties) => {
    const card = featureCard(eraId, featureId, 'en', properties)
    if (!rows.every(row => row.test(card)) || !/<a href="https?:\/\//.test(card)) failing.add(`${eraId} ${properties.building_id ?? featureId}`)
  }
  for (const [edition, eraId] of evidenceEditionIds.entries()) {
    const drawn = buildings.filter(({ first, last }) => first <= edition && edition <= last)
    const random = seeded(edition + 1)
    // A fixed sample of the edition's buildings, each tier of every named building and every roofscape roof.
    const sample = Array.from({ length: 1000 }, () => drawn[Math.floor(random() * drawn.length)])
    const named = new Map(drawn.filter(({ building_id }) => namedBuildings.has(building_id))
      .map(properties => [`${properties.building_id} ${properties.tier}`, properties]))
    const roofed = roofs.filter(({ first, last }) => first <= edition && edition <= last).map(({ properties }) => properties)
    for (const properties of [...sample, ...named.values(), ...roofed]) check(eraId, 'ordinary-building', properties)
    for (const id of cityRecordIds(eraId)) check(eraId, id, { id })
    check(eraId, 'modern-water', {})
  }
  assert.deepEqual([...failing].sort(), Object.keys(cardGaps).sort())
})
