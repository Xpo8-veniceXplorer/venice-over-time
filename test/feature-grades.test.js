// Release gap 9: every feature the atlas can show resolves a grade for each of the six attributes and at least
// one source, and every source it cites is in the registry the reader links it from.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import test from 'node:test'
import { featureFilter } from '@maplibre/maplibre-gl-style-spec'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { readPublishedTracings, traceAssets } from '../scripts/district-tracings.mjs'
import { bovolo } from '../src/bovolo.js'
import { evidenceAttributes, evidenceEditionIds, evidenceSources, featureEvidence, revisionIds } from '../src/city-evidence.js'
import { landmarkDefinitions } from '../src/city-landmarks.js'
import { cityPavingLayerId } from '../src/city-paving.js'
import { cityStyle } from '../src/city-style.js'
import { dieciSaviChimney } from '../src/dieci-savi-chimney.js'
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
import { bovoloCard, featureCard, santaCroce1913SampleCard, santaCroce1913SamplePath, traceCard } from '../src/review-reader.js'
import { carpaccioChimneys, roofFittingEvidence } from '../src/roof-fitting-evidence.js'
import { santaLucia1913LocatorLayer } from '../src/santa-lucia-frontage-evidence.js'
import {
  alternativeReading, boatBridgeReading, churchReadings, defaultChurchReading, settlementEditions, torcelloHouseReading,
  torcelloInscription, waterLevels,
} from '../src/state.js'
import { editionSlot } from '../src/evidence-editions.js'

globalThis.location ??= new URL('https://example.org')

const read = path => readFileSync(new URL('../' + path, import.meta.url))
const readJson = path => JSON.parse(read(path).toString())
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
const roofs = readJson('public/roofscape/index.json').chunks
  .flatMap(([id]) => gunzipJson(`public/roofscape/${id}.json.gz`))
  .flatMap(([first, last, , , , key, extra]) => ((Array.isArray(key) ? key : extra) ?? [])
    .map(([buildingId, , , , , profile, wallHeight, surface, tags]) => ({
      first, last,
      properties: { ...tags, building_id: buildingId, tier: 'roof', ordinary_review: profile, wall_height: wallHeight, ...surface },
    })))

// The clickable city layers drawn from GeoJSON, as src/geography.js lists them. Each opens the record of its feature's id.
const geojsonLayers = new Set(['city-redentore-locator', 'city-site-locator', 'city-fire-damaged-footprint', 'city-filled-streets',
  'city-giudecca-building', 'city-giudecca-square', 'city-giudecca-water', 'city-giudecca-land', 'city-giudecca-1846-ground',
  'city-giudecca-c1863-ground', cityPavingLayerId, 'city-raised-ground', 'city-raised-ground-1846', 'city-historic-ground',
  'city-streets', 'city-track-beds', 'city-track-beds-1846', santaLucia1913LocatorLayer])
const geometryTypes = { Point: 1, MultiPoint: 1, LineString: 2, MultiLineString: 2, Polygon: 3, MultiPolygon: 3 }
const collections = new Map()

/** The features each clickable GeoJSON layer draws in an edition. */
function layerFeatures(eraId) {
  const style = cityStyle(eraId)
  return style.layers.filter(({ id }) => geojsonLayers.has(id)).flatMap(layer => {
    const { data } = style.sources[layer.source]
    if (typeof data === 'string' && !collections.has(data)) collections.set(data, readJson('public' + new URL(data).pathname))
    const collection = typeof data === 'string' ? collections.get(data) : data
    const filter = featureFilter(layer.filter)
    return (collection.type === 'Feature' ? [collection] : collection.features)
      .filter(({ geometry, properties }) => filter.filter({ zoom: 17 }, { type: geometryTypes[geometry.type], properties }))
      .map(({ properties }) => ({ layer: layer.id, properties }))
  })
}

// The 1913 Castello inspector records. The reader opens the record of a water feature it names (featureCard).
const castello1913Inspector = readJson('research/data/district-work/castello-1913-inspector.json')

// The published district tracings by area, as the reader loads them (src/district-tracings.js).
const tracings = new Map([...traceAssets(readPublishedTracings(readJson('research/data/tracing-publication.json'),
  file => read('research/data/district-work/' + file).toString()))]
  .filter(([name]) => /^[a-z-]+\.json$/.test(name) && !['index.json', 'coverage.json'].includes(name))
  .map(([name, text]) => [name.replace('.json', ''), JSON.parse(text)]))

/** The record the reader opens for a pick (featureCard in src/review-reader.js). */
const pickRecord = (eraId, featureId, properties) =>
  pipelineEvidence(properties, featureEvidence(eraId, properties.building_id) || featureEvidence(eraId, featureId))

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

const tracesIn = edition => [...tracings.values()].flatMap(({ records, sources }) => Object.values(records)
  .filter(({ first, last }) => first <= edition && edition <= last).map(trace => ({ trace, sources })))

test('every building in the city tiles and every roofscape roof resolves six grades and registered sources in each edition that draws it', () => {
  assert.ok(buildings.length && roofs.length)
  const features = [...buildings.map(properties => ({ first: properties.first, last: properties.last, properties })), ...roofs]
  const failures = []
  let checked = 0
  for (const [edition, eraId] of evidenceEditionIds.map(id => /** @type {[number, string]} */ ([editionSlot(id), id]))) {
    for (const { first, last, properties } of features) {
      if (first > edition || last < edition) continue
      checked++
      for (const gap of cityGaps(eraId, pickRecord(eraId, 'ordinary-building', properties))) {
        failures.push(`${eraId} ${properties.building_id} ${properties.tier}: ${gap}`)
      }
    }
  }
  assert.deepEqual(failures.slice(0, 20), [], `${failures.length} of ${checked} drawn features fail`)
})

test('every city landmark, detailed site, map-layer feature, tracing, roof fitting and base record resolves six grades and registered sources', () => {
  const failures = []
  for (const [edition, eraId] of evidenceEditionIds.map(id => /** @type {[number, string]} */ ([editionSlot(id), id]))) {
    for (const id of [...cityRecordIds(eraId), 'ordinary-building', 'modern-water']) {
      for (const gap of cityGaps(eraId, featureEvidence(eraId, id))) failures.push(`${eraId} ${id}: ${gap}`)
    }
    for (const { layer, properties } of layerFeatures(eraId)) {
      for (const gap of cityGaps(eraId, pickRecord(eraId, properties.id, properties))) failures.push(`${eraId} ${layer} ${properties.id}: ${gap}`)
    }
    for (const { trace, sources } of tracesIn(edition)) {
      for (const gap of gaps(trace.grades, trace.sourceIds, key => Object.hasOwn(sources, key))) failures.push(`${eraId} ${trace.id}: ${gap}`)
    }
  }
  for (const record of castello1913Inspector.records) {
    for (const gap of gaps(record.grades, record.sourceIds, key => Object.hasOwn(castello1913Inspector.sources, key))) {
      failures.push(`1913 ${record.id}: ${gap}`)
    }
  }
  // Chimneys and altane: each form in each edition, the chimneys Carpaccio depicts and the Dieci Savi chimney.
  const rules = readJson('research/data/roof-fitting-rules.json')
  const fittings = [
    ...Object.keys(rules.editions).flatMap(eraId => Object.keys(rules.forms).map(form =>
      [eraId, { featureId: 'roof-fitting', form, kind: form === 'timber-deck' ? 'altana' : 'chimney' }])),
    ...carpaccioChimneys.map(chimney => [chimney.editions[0], chimney]),
    ['today', { featureId: dieciSaviChimney.featureId, kind: 'chimney' }],
  ]
  for (const [eraId, placement] of fittings) {
    const { id, grades, sourceIds } = roofFittingEvidence(eraId, placement)
    for (const gap of gaps(grades, sourceIds, key => Object.hasOwn(rules.sources, key))) failures.push(`${eraId} roof fitting ${id}: ${gap}`)
  }
  assert.deepEqual(failures, [])
})

test('every early site, terrain cell and block record resolves six grades and registered sources', () => {
  const failures = []
  for (const eraId of earlyEditionIds) {
    // Each reading the reader can select: the c. 840 churches, the c. 540 Torcello houses, the c. 1200 Loredan
    // arcades and Rialto boat bridge, alone and together, and the Torcello inscription. The block groups replace the
    // absorbed sites, which keep their records.
    const readings = eraId === 'c840' ? churchReadings : [defaultChurchReading]
    const alternatives = ['', ...(eraId === 'c540' ? [torcelloHouseReading] : eraId === 'c1200' ? [arcadeReading, boatBridgeReading,
      alternativeReading(eraId, { arcades: arcadeReading, crossing: boatBridgeReading })] : [])]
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
  }
  // The 1500 terrain reference shows its own cells under the city (earlyLandscapeCard in src/early-reader.js).
  for (const eraId of [...earlyEditionIds, '1500']) {
    for (const water of waterLevels) {
      for (const { properties } of earlyLandscape(eraId, water).features) {
        for (const gap of gaps(properties.grades, properties.sourceIds, key => Object.hasOwn(earlyLandscapeSources, key))) {
          failures.push(`${eraId} ${properties.id} (${water} water): ${gap}`)
        }
      }
    }
  }
  for (const eraId of earlyBlockEditions) {
    // c. 700 and c. 840 hold the conjectural houses of scripts/early-settlement.mjs, with no canals.
    const blocks = settlementEditions.includes(eraId) ? prepareEarlyBlocks(readJson(`research/data/early-settlement-${eraId}.geojson`))
      : prepareEarlyBlocks(gunzipJson(`research/data/period-city/blocks-${eraId}.geojson.gz`),
        gunzipJson(`research/data/period-city/canals-${eraId}.geojson.gz`))
    // The grades and sources each block card reads (src/early-reader.js). A block group's card combines those of its houses and plots.
    for (const { properties: f } of blocks.records.values()) {
      if (f.kind === 'block-group') continue
      const landmark = f.kind === 'landmark-part' ? blocks.landmarks[f.landmark] : undefined
      // The conjectural boats, fences, gardens and pens share the grades and sources of their kind.
      const item = f.item ? blocks.waterYards[f.item] : undefined
      const profile = f.kind === 'canal' ? blocks.canals.profiles[f.reach] : blocks.profiles[f.setting]
      const grades = item?.grades ?? landmark?.grades ?? (f.kind === 'canal' ? f.grades : f.kind === 'open-plot' ? profile.plotGrades
        : f.kind === 'landing' ? profile.landingGrades : profile.grades)
      const sourceIds = item ? item.sources : landmark ? Object.values(landmark.sources).flat()
        : f.kind === 'canal' ? profile.sources : Object.values(profile.sources).flat()
      for (const gap of gaps(grades, sourceIds, key => Object.hasOwn(blocks.sources, key))) failures.push(`${eraId} ${f.id}: ${gap}`)
    }
  }
  assert.deepEqual(failures.slice(0, 20), [], `${failures.length} early records fail`)
})

const giudeccaDraw = (draw, id, tiers) => tiers.map(tier => [`1913 ${id} ${tier}`, `Giudecca 1913 audit draw ${draw}, ` +
  'stock geometry under review. The disposition card (src/giudecca-1913-audit.js) shows the audit note and sources but no ' +
  'grade per attribute. Giudecca waits on the last bake (release gap 1).'])

// Reader cards that replace the graded record with findings of their own, keyed by edition, record and clicked tier.
// Each record still resolves six grades above, but the card the reader opens does not show them. Remove an entry once its card does.
const cardGaps = Object.freeze(Object.fromEntries([
  ['1500 ponte-san-lorenzo-1500', 'The Ponte San Lorenzo card (src/evidence-cards/castello.js) shows three findings on form, ' +
    'placement and materials in place of the six grades featureEvidence gives it (CCCNCB).'],
  [`${bovolo.edition} bovolo-courtyard`, 'The Bovolo courtyard surface (bovoloCard in src/review-reader.js) grades only its finish ' +
    'and colour. The wall behind it opens the ordinary record.'],
  ['1846 osm-20223010-417ed9328ff73093 wall', 'The card for the canal front of Castello 5744 (paradisoHouse in ' +
    'src/evidence-cards/castello.js) grades Ruskin’s openings B, C and D in prose and shows no grade per attribute. ' +
    'Its roof and ridge open the ordinary record.'],
  ['1846 osm-19269850-2ae5f2658f045afe', 'The 1846 Dorsoduro locator for the Spirito Santo court on Calle del Zuccaro ' +
    '(dorsoduro1846Disposition in src/review-reader.js) shows the audit note and sources but no grade per attribute.'],
  // The Giudecca period mask retires draws 4, 5, 19 and 30 in 1913 (research/data/period-city/giudecca-period-mask.json).
  ...giudeccaDraw(25, 'osm-1388412270-f17c4cb851aa0d92', ['wall', 'roof', 'ridge']),
  ...giudeccaDraw(29, 'osm-1388412270-223da441a639b4ab', ['wall', 'roof', 'ridge']),
]))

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
const santaCroce1913Audit = readJson('public/reviews/district-audits/santa-croce-1913.json')

/** The card the app opens for a pick on a city layer (onInspect and showFeatureRecord in src/app.js). */
function pickCard(eraId, layer, properties) {
  const recordId = properties.building_id || properties.id
  const traced = ['c1886', '1913'].includes(eraId) && String(recordId).startsWith('san-polo-pescaria-') ? 'san-polo'
    : layer === 'city-buildings' && recordId === 'castello-arsenale-corderie-c1886' ? 'castello' : undefined
  if (traced) {
    const { records, sources } = tracings.get(traced)
    const trace = records[recordId]
    const edition = editionSlot(eraId)
    return trace && trace.first <= edition && edition <= trace.last ? traceCard(eraId, trace, sources, 'en') : ''
  }
  const featureId = layer === 'city-buildings' ? 'ordinary-building' : layer === 'city-water' ? 'modern-water' : properties.id
  const id = properties.building_id ?? featureId
  return santaCroce1913SamplePath(eraId, id) ? santaCroce1913SampleCard(santaCroce1913Audit, id, 'en') ?? ''
    : featureCard(eraId, featureId, 'en', properties)
}

test('reader cards show six grades and a source link, apart from the frozen card gaps', () => {
  const rows = reviewWords('en').attrs.map(label =>
    new RegExp(`<dt>${label}</dt><dd>(?:<details><summary>)?(?:<b>|<strong>)?[ABCDN](?=[\\s<·])`))
  const failing = new Set()
  const check = (key, card) => {
    if (!rows.every(row => row.test(card)) || !/<a href="https?:\/\//.test(card)) failing.add(key)
  }
  const pick = (eraId, layer, properties) => check([eraId, properties.building_id || properties.id, properties.tier]
    .filter(Boolean).join(' '), pickCard(eraId, layer, properties))
  for (const [edition, eraId] of evidenceEditionIds.map(id => /** @type {[number, string]} */ ([editionSlot(id), id]))) {
    const drawn = buildings.filter(({ first, last }) => first <= edition && edition <= last)
    const random = seeded(edition + 1)
    // A fixed sample of the edition's buildings, each tier of every named building and every roofscape roof.
    const sample = Array.from({ length: 1000 }, () => drawn[Math.floor(random() * drawn.length)])
    const named = new Map(drawn.filter(({ building_id }) => namedBuildings.has(building_id))
      .map(properties => [`${properties.building_id} ${properties.tier}`, properties]))
    const roofed = roofs.filter(({ first, last }) => first <= edition && edition <= last).map(({ properties }) => properties)
    for (const properties of [...sample, ...named.values(), ...roofed]) pick(eraId, 'city-buildings', properties)
    for (const { layer, properties } of layerFeatures(eraId)) pick(eraId, layer, properties)
    for (const id of cityRecordIds(eraId)) pick(eraId, 'city-landmark', { id })
    pick(eraId, 'city-water', { id: 'modern-water' })
    if (eraId === '1913') {
      for (const { modernWaterId } of castello1913Inspector.records.filter(record => record.modernWaterId)) {
        pick(eraId, 'city-water', { id: modernWaterId })
      }
    }
    for (const { trace, sources } of tracesIn(edition)) check(`${eraId} ${trace.id}`, traceCard(eraId, trace, sources, 'en'))
  }
  check(`${bovolo.edition} bovolo-courtyard`, bovoloCard('en'))
  assert.deepEqual([...failing].sort(), Object.keys(cardGaps).sort())
})
