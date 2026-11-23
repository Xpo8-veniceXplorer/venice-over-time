import assert from 'node:assert/strict'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { districtTracingPlugin, readPublishedTracings, traceAssets } from '../scripts/district-tracings.mjs'
import { cityStyle } from '../src/city-style.js'
import { addDistrictTraces } from '../src/district-tracings.js'
import { validateStyleMin } from '@maplibre/maplibre-gl-style-spec'

test('tracings publish searchable date ranges, local polygons and clickable source records', () => {
  const lng = 12.33, lat = 45.44
  const shape = { type:'Feature', properties:{
    id:'san-polo-test',first:1,last:1,kind:'block',height:0,label:{en:'Sample',it:'Esempio'},
    note:{en:'Fixture',it:'Campione'}, grades:{position:'C',footprint:'B',height:'D',roof:'D',appearance:'D',date:'B'},
    sourceIds:['test'],
  }, geometry: { type:'Polygon', coordinates:[[[lng,lat],[lng+.001,lat],[lng+.001,lat+.001],[lng,lat]]]} }
  const sample = { area:'san-polo', sources:{test:{title:'Fixture',url:'https://example.org',rights:'Test'}}, features:[shape] }
  const assets = traceAssets([sample])
  const index = JSON.parse(assets.get('index.json'))
  const catalog = JSON.parse(assets.get('san-polo.json'))
  assert.deepEqual(index[0].bounds, [lng,lat,lng+.001,lat+.001])
  assert.equal(catalog.records[index[0].id].note.it, 'Campione')
  const download = JSON.parse(assets.get('san-polo.geojson'))
  assert.deepEqual(download.features[0], shape)
  assert.deepEqual(download.sources.test, sample.sources.test)
  assert.equal(JSON.parse(assets.get('coverage.json')).rows.find(row => row.areaId === 'san-polo' && row.eraId === 'c1729').traceGeometry, 'san-polo.geojson')
  const tiles = [...assets].filter(([file]) => file.startsWith('tiles/15/'))
  assert.ok(tiles.some(([,bytes]) => new VectorTile(new Pbf(bytes)).layers.traces?.feature(0).properties.id === shape.properties.id))
  assert.throws(() => traceAssets([sample,sample]), /Invalid district trace/)
  const unmeasured = structuredClone(sample)
  unmeasured.features[0].properties.height = 7.66
  assert.throws(() => traceAssets([unmeasured]), /Unsupported tracing height/)
  globalThis.location ??= new URL('https://example.org')
  assert.deepEqual(validateStyleMin(addDistrictTraces(cityStyle('c1729'), 1)), [])
})

test('only registered, byte-checked tracing packets with geometry reuse terms can be published', () => {
  const file = 'rialto-san-polo.json'
  const bytes = readFileSync(new URL('../data/district-work/' + file, import.meta.url), 'utf8')
  const publication = {[file]:{sha256:createHash('sha256').update(bytes).digest('hex'),geometrySources:{'rialto-ughi':'No known restrictions'}}}
  assert.deepEqual(readPublishedTracings({}, () => assert.fail('Draft read')), [])
  assert.equal(readPublishedTracings(publication, () => bytes)[0].sources['rialto-ughi'].geometryLicense, 'No known restrictions')
  assert.throws(() => readPublishedTracings(publication, () => bytes + ' '), /changed/)
  publication[file].geometrySources['rialto-ughi'] = 'Reference citation only'
  assert.throws(() => readPublishedTracings(publication, () => bytes), /reuse terms/)
  const draft = JSON.parse(bytes)
  draft.sources.uncleared = { title:'Draft geometry', url:'https://example.org', rights:'Reference only' }
  draft.features[0].properties.sourceIds.unshift('uncleared')
  const changed = JSON.stringify(draft)
  const mixed = {[file]:{sha256:createHash('sha256').update(changed).digest('hex'), geometrySources:{'rialto-ughi':'No known restrictions'}}}
  assert.throws(() => readPublishedTracings(mixed, () => changed), /cited geometry source/)
  publication[file].geometrySources = {}
  assert.throws(() => readPublishedTracings(publication, () => bytes), /cited geometry source/)
})

test('the measured areas use the same boundaries and district exports as the viewer', () => {
  const read = path => readFileSync(new URL(path, import.meta.url))
  const digest = bytes => createHash('sha256').update(bytes).digest('hex')
  const report = JSON.parse(read('../public/reviews/traced-extents.json'))
  assert.equal(digest(read('../data/production-areas.geojson')), report.productionAreasSHA256)
  const actual = {}, kinds = new Map()
  let coverage
  districtTracingPlugin().generateBundle.call({emitFile({fileName, source}) {
    if (fileName.endsWith('.geojson')) {
      actual[fileName.split('/').at(-1)] = digest(source)
      for (const {properties} of JSON.parse(source).features) kinds.set(properties.id, properties.kind)
    }
    if (fileName.endsWith('/coverage.json')) coverage = JSON.parse(source).rows
  }})
  assert.deepEqual(actual, report.geometrySHA256)
  assert.deepEqual(report.rows.map(row => [row.area, row.edition, row.candidates]),
    coverage.map(row => [row.areaId, row.eraId, row.tracedFeatures.length]))
  assert.deepEqual(report.rows.map(row => [row.buildingCandidates, row.blockCandidates]),
    coverage.map(row => ['building', 'block'].map(kind => row.tracedFeatures.filter(id => kinds.get(id) === kind).length)))
})
