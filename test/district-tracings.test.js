import assert from 'node:assert/strict'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { districtTracingPlugin, readPublishedTracings, traceAssets } from '../scripts/district-tracings.mjs'
import tracingRightsIt from '../data/tracing-rights-it.json' with { type: 'json' }
import { evidenceEditionIds } from '../src/city-evidence.js'
import { cityStyle } from '../src/city-style.js'
import { addDistrictTraces, findEditionTrace, loadTraceRecord, traceFromHits } from '../src/district-tracings.js'
import { traceCard } from '../src/review-reader.js'
import { escape as h } from '../src/template.js'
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

function mockPublishedTraceFetch(t) {
  const assets = new Map()
  districtTracingPlugin().generateBundle.call({emitFile({fileName, source}) {
    if (fileName.endsWith('.json')) assets.set('/' + fileName, source)
  }})
  t.mock.method(globalThis, 'fetch', async path => {
    assert.ok(assets.has(path), path)
    return new Response(assets.get(path))
  })
}

test('production visitor cards preserve English citations and show Italian rights and source roles', async t => {
  mockPublishedTraceFetch(t)
  const cards = new Map()
  const useStatusIt = new Map([
    ['No known restrictions', 'Nessuna restrizione nota'],
    ['Public domain', 'Pubblico dominio'],
  ])
  for (const { area, id, first } of await loadTraceRecord()) {
    const { records, sources } = await loadTraceRecord(area)
    for (const source of Object.values(sources))
      assert.ok(source.rightsIt?.trim() || tracingRightsIt[source.rights]?.trim(), source.rights)
    const trace = records[id]
    const en = traceCard(evidenceEditionIds[first], trace, sources, 'en')
    const it = traceCard(evidenceEditionIds[first], trace, sources, 'it')
    const links = html => [...html.split('<details data-appearance-evidence>', 1)[0]
      .matchAll(/<li>(.*?)<\/li>/gs)].map(match => match[1])
    const enLinks = links(en)
    const itLinks = links(it)
    assert.ok(en.includes('<h2>' + h(trace.label.en) + '</h2>'), id)
    assert.ok(it.includes('<h2>' + h(trace.label.it) + '</h2>'), id)
    assert.equal(enLinks.length, trace.sourceIds.length, id)
    assert.equal(itLinks.length, trace.sourceIds.length, id)
    trace.sourceIds.forEach((key, index) => {
      const source = sources[key]
      const link = `<a href="${h(source.url)}">${h(source.title)}</a>`
      const coordinate = trace.geometrySourceIds.includes(key)
      const license = ' · ' + h(source.geometryLicense)
      const useStatus = ' · ' + h(useStatusIt.get(source.geometryLicense) ?? source.geometryLicense)
      assert.ok(enLinks[index].startsWith(link), key)
      assert.ok(itLinks[index].startsWith(link), key)
      assert.equal(enLinks[index].split('<br>')[1], h(source.rights), key)
      assert.equal(itLinks[index].split('<br>')[1], h(source.rightsIt || tracingRightsIt[source.rights]), key)
      assert.equal(enLinks[index].includes('Coordinate source' + license), coordinate, key)
      assert.equal(itLinks[index].includes('Fonte delle coordinate' + useStatus + '</span>'), coordinate, key)
      assert.equal(itLinks[index].includes('Fonte di riscontro'), !coordinate, key)
    })
    cards.set(id, it)
  }
  for (const side of ['west', 'east']) {
    const accademia = cards.get(`san-marco-accademia-upstream-${side}-1997`)
    assert.match(accademia, /Fonte delle coordinate · ODbL 1\.0/)
    assert.match(accademia, /© OpenStreetMap contributors, ODbL 1\.0/)
    assert.match(accademia, /Fonte di riscontro<\/span><br>WMS consultabile pubblicamente per confronto\. Restano da confermare i diritti di redistribuzione delle immagini e quelli sulle geometrie derivate dalle immagini\./)
  }
  const marcuola = cards.get('cannaregio-marcuola-west-grand-canal-frontage-1500')
  assert.match(marcuola, /Fonte delle coordinate · CC0 1\.0/)
  assert.match(marcuola, /Fonte di riscontro<\/span><br>Nessuna restrizione nota all’uso o al riuso\. La pianta permette di riscontrare i toponimi e la successione dei canali\./)
  const santAndrea = cards.get('santa-croce-rio-sant-andrea-west-c1863')
  assert.match(santAndrea, /Fonte delle coordinate · Nessuna restrizione nota<\/span>/)
  assert.match(santAndrea, /Le sponde sono tracciate dal dettaglio IIIF alla risoluzione nativa\./)
  assert.match(cards.get('giudecca-san-biagio-quay-1913'), /Fonte delle coordinate · Pubblico dominio<\/span>/)
  assert.match(cards.get('giudecca-san-biagio-quay-1846'), /ASVE_MA_001971<\/a>\s*<span> · Fonte di riscontro<\/span><br>Collegamento per confronto visivo\. Il manifest non indica una licenza di riuso\. Per pubblicare le riproduzioni in esenzione dal canone, anche in accesso aperto, occorre presentare domanda e ottenere il nulla osta scritto dell’Archivio di Stato di Venezia\./)
})

test('unknown tracing rights fall back to the escaped original text', () => {
  const trace = {
    id: 'sample', label: { it: 'Esempio' }, note: { it: 'Nota' },
    grades: {}, sourceIds: ['unknown'], geometrySourceIds: [],
  }
  const source = { title: 'Example', url: 'https://example.org', rights: 'Source credit <A & B>', rightsIt: ' ' }
  assert.match(traceCard('1500', trace, { unknown: source }, 'it'), /<br>Source credit &lt;A &amp; B&gt;<\/li>/)
  source.rights = 'toString'
  assert.match(traceCard('1500', trace, { unknown: source }, 'it'), /<br>toString<\/li>/)
})

test('map hits prefer nested plans and shorelines while preserving unrelated layer order', async t => {
  mockPublishedTraceFetch(t)
  const hits = (layer, id) => ({ layer: { id: layer }, properties: { id, area: 'san-marco' } })
  const church = hits('district-surfaces', 'san-marco-giorgio-church-1997')
  const island = hits('district-surfaces', 'san-marco-giorgio-island-landsat')
  const shoreline = hits('district-shorelines', 'san-marco-giorgio-shoreline')
  const unrelated = hits('district-volumes', 'san-marco-accademia-upstream-west-1997')
  const volume = hits('district-volumes', island.properties.id)
  const index = await loadTraceRecord()
  assert.equal(await traceFromHits([island, church]), church.properties)
  assert.equal(await traceFromHits([church, island]), church.properties)
  assert.equal(await traceFromHits([volume, island, church]), church.properties)
  assert.equal(await traceFromHits([shoreline, island, church]), shoreline.properties)
  assert.equal(await traceFromHits([unrelated, island, church]), unrelated.properties)
  assert.equal(await traceFromHits([island, island]), island.properties)

  const edition = evidenceEditionIds.indexOf('1997')
  assert.equal(await findEditionTrace(church.properties.id, edition), index.find(f => f.id === church.properties.id))
  assert.equal(await findEditionTrace(church.properties.id, edition - 1), undefined)
  assert.equal(await findEditionTrace(church.properties.id, edition + 1), undefined)
  assert.equal(await findEditionTrace('removed-id', edition), undefined)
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
