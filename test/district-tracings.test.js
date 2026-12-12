import assert from 'node:assert/strict'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { districtTracingPlugin, readPublishedTracings, traceAssets } from '../scripts/district-tracings.mjs'
import tracingRightsIt from '../research/data/tracing-rights-it.json' with { type: 'json' }
import { evidenceEditionIds } from '../src/city-evidence.js'
import { cityStyle } from '../src/city-style.js'
import { addDistrictTraces, findEditionTrace, loadTraceRecord, traceFromHits } from '../src/district-tracings.js'
import { featureCard, traceCard } from '../src/review-reader.js'
import { escape as h } from '../src/template.js'
import { validateStyleMin } from '@maplibre/maplibre-gl-style-spec'
import { editionSlot } from '../src/evidence-editions.js'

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
  const bytes = readFileSync(new URL('../research/data/district-work/' + file, import.meta.url), 'utf8')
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
    const links = html => [...html.split('</ul>', 1)[0]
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

test('the tobacco works comparison belongs to the original c. 1863 Sant’Andrea canal card', async t => {
  mockPublishedTraceFetch(t)
  const id = 'santa-croce-rio-sant-andrea-west-c1863'
  const edition = 'c1863'
  const { records, sources } = await loadTraceRecord('santa-croce')
  const trace = records[id]
  assert.equal((await findEditionTrace(id, editionSlot(edition))).id, id)
  assert.equal(trace.kind, 'water')
  assert.equal(trace.height, 0)
  const comparison = /ASVE_MA_003264/
  for (const [locale, bank, limits] of [
    ['en', /south bank of the western reach/, /exact c\. 1863 wall line.*setback and end returns.*finishes, eaves and roof form and covering/],
    ['it', /sponda sud del tratto occidentale/, /linea esatta del muro.*arretramento e i risvolti.*finiture, gronde, forma e manto della copertura/],
  ]) {
    const card = traceCard(edition, trace, sources, locale)
    assert.match(card, comparison)
    assert.match(card, bank)
    assert.match(card, /12507.*way\/17412|way\/17412.*12507/)
    assert.match(card, limits)
    assert.match(card, /7550,4625,2400,2250\/1100/)
    assert.match(card, /1060,1640,920,940\/920/)
    assert.match(card, /k643h212m/)
    assert.match(card, /(?:Coordinate source|Fonte delle coordinate) ·/)
    for (const otherEdition of evidenceEditionIds.filter(era => era !== edition)) {
      assert.doesNotMatch(traceCard(otherEdition, trace, sources, locale), comparison)
    }
    assert.doesNotMatch(traceCard(edition, records['santa-croce-santa-chiara-island-c1863'], sources, locale), comparison)
    const fondaco = featureCard(edition, 'fondaco-dei-turchi', locale)
    assert.match(fondaco, /Tavola I/)
    assert.doesNotMatch(fondaco, comparison)
  }
})

test('the San Zan Degolà woodcut note belongs to the flat 1500 church tracing', async t => {
  mockPublishedTraceFetch(t)
  const { records, sources } = await loadTraceRecord('santa-croce')
  const id = 'santa-croce-san-zan-degola-core-1500'
  const trace = records[id]
  assert.equal((await findEditionTrace(id, 0)).id, id)
  assert.equal(await findEditionTrace(id, 1), undefined)
  assert.equal(trace.height, 0)
  assert.deepEqual(trace.grades, { position: 'C', footprint: 'C', height: 'D', roof: 'D', appearance: 'D', date: 'C' })
  assert.deepEqual(trace.geometrySourceIds, ['sc-epfl-1808'])

  const marker = /data-historical-note/
  for (const [locale, depicted, limits] of [
    ['en', /inscription and tall campanile.*B, depicted/, /four 1808 cadastral vertices.*miss the corresponding corners.*openings.*pitched roofs.*unassigned/],
    ['it', /iscrizione e l’alto campanile.*B, raffigurato/, /quattro vertici catastali del 1808.*non coincidono.*aperture.*tetti a falde.*resta incerta/],
  ]) {
    const card = traceCard('1500', trace, sources, locale)
    assert.match(card, marker)
    assert.match(card, depicted)
    assert.match(card, limits)
    assert.match(card, /href="https:\/\/www\.clevelandart\.org\/art\/1949\.565"/)
    assert.doesNotMatch(traceCard('c1729', trace, sources, locale), marker)
    assert.doesNotMatch(traceCard('1500', records['santa-croce-giacomo-apsidal-tips-1500'], sources, locale), marker)
  }
})

test('only the c. 1886 Stucky group shows bilingual first-phase evidence', async t => {
  mockPublishedTraceFetch(t)
  const { records, sources } = await loadTraceRecord('giudecca')
  const id = 'giudecca-molini-stucky-block-c1886'
  const trace = records[id]
  assert.equal((await findEditionTrace(id, 4)).id, id)
  assert.equal(await findEditionTrace(id, 3), undefined)
  assert.equal(await findEditionTrace(id, 5), undefined)
  assert.equal(trace.height, 0)
  assert.deepEqual(trace.grades, { position:'C', footprint:'B', height:'D', roof:'D', appearance:'D', date:'B' })

  const en = traceCard('c1886', trace, sources, 'en')
  assert.match(en, /Evidence for the first Stucky mill/)
  assert.match(en, /consumption-duty rules.*approval of the remaining items together/)
  assert.match(en, /different hatch.*19 m and 33 m.*0 m as a display convention/)
  assert.match(en, /cube-like brick building \(C\).*2007 photograph.*modern wall proxies.*179\.64 m² and 1,072\.05 m².*remain unknown \(D\)/)

  const it = traceCard('c1886', trace, sources, 'it')
  assert.match(it, /Fonti sul primo mulino Stucky/)
  assert.match(it, /dazio di consumo.*approvazione in blocco/)
  assert.match(it, /tratteggio diverso.*19 m e 33 m.*0 m per convenzione grafica/)
  assert.match(it, /forma quasi cubica \(C\).*fotografia del 2007.*sagome murarie moderne.*179,64 m² e 1\.072,05 m².*della prima fase \(D\)/)

  assert.match(en, /perimeter and roof remain Grade D.*542.*547.*734.*516/)
  assert.match(en, /3,005\.8 m².*6,606\.2 m².*240\.3 m²/)
  assert.match(en, /1911 photoplan.*44\.85–45\.31 m.*72\.91–73\.65 m.*11\.3–19\.2 m/)
  assert.match(en, /no historical perimeter or height change/)
  assert.match(it, /perimetro murario e il tetto.*grado D.*542.*547.*734.*516/)
  assert.match(it, /3\.005,8 m².*6\.606,2 m².*240,3 m²/)
  assert.match(it, /fotopiano del 1911.*44,85–45,31 m.*72,91–73,65 m.*11,3–19,2 m/)
  assert.match(it, /non documenta variazioni storiche di perimetro o altezza/)

  const phaseNote = /Evidence for the first Stucky mill|Fonti sul primo mulino Stucky/
  for (const locale of ['en', 'it']) {
    const card = traceCard('c1886', trace, sources, locale)
    assert.match(card, /GV1884-08\/page\/n9/)
    assert.match(card, /GV1884-08\/page\/n13/)
    assert.match(card, /italy01karl\/page\/n343/)
    assert.doesNotMatch(traceCard('c1886', records['giudecca-san-biagio-quay-c1886'], sources, locale), phaseNote)
    assert.doesNotMatch(traceCard('1913', trace, sources, locale), phaseNote)
  }
})

test('the Giudecca woodcut details belong only to their published 1500 group selections', async t => {
  mockPublishedTraceFetch(t)
  const { records, sources } = await loadTraceRecord('giudecca')
  const cases = [
    ['giudecca-san-biagio-east-frontage-block-1500', /pitched roof silhouettes.*arcade facing a paved courtyard/, /profili di tetti a falde.*portico affacciato su una corte lastricata/],
    ['giudecca-sant-eufemia-west-frontage-block-1500', /canal-facing wall.*22\.08 m from the traced group.*footprint comes within 13\.75 m/s,
      /muro chiaro sul rio.*dista 22,08 m dal gruppo tracciato.*sagoma del relativo edificio arriva a 13,75 m/s],
  ]
  const marker = /data-giudecca-1500-group-evidence/
  for (const [id, enDetail, itDetail] of cases) {
    const trace = records[id]
    assert.equal((await findEditionTrace(id, 0)).id, id)
    assert.equal(trace.kind, 'block', id)
    assert.equal(trace.height, 0, id)
    assert.deepEqual(trace.grades, { position: 'C', footprint: 'C', height: 'D', roof: 'D', appearance: 'B', date: 'B' }, id)
    const path = `/prints/1500-v1/details/${id}.png`
    assert.ok(readFileSync(new URL('../public' + path, import.meta.url)).length > 0)
    for (const [locale, detail, grade, limits] of [
      ['en', enDetail, 'B · Depicted', /positions of individual walls.*building heights/],
      ['it', itDetail, 'B · Raffigurato', /posizione dei singoli muri.*altezze degli edifici/],
    ]) {
      const card = traceCard('1500', trace, sources, locale)
      assert.match(card, marker)
      assert.match(card, detail)
      assert.match(card, limits)
      assert.ok(card.includes(`<strong>${grade}</strong>`))
      assert.ok(card.includes(`href="${path}"`))
      for (const era of evidenceEditionIds.slice(1)) {
        assert.equal(await findEditionTrace(id, editionSlot(era)), undefined)
        assert.doesNotMatch(traceCard(era, trace, sources, locale), marker)
      }
    }
  }
  for (const id of ['giudecca-calle-del-mortorio-block-c1729', 'giudecca-corte-grande-block-c1729']) {
    for (const locale of ['en', 'it']) assert.doesNotMatch(traceCard('c1729', records[id], sources, locale), marker)
  }
  for (const buildingId of ['osm-1388412270-311173ca3e88306d', 'osm-1388412270-e41d0b0cb6aeb89e', 'osm-20804210-428b9e5b07123364']) {
    for (const locale of ['en', 'it']) {
      const card = featureCard('1500', 'ordinary-building', locale, { building_id: buildingId, tier: 'wall', first: 0, base: 0 })
      assert.ok(card.includes(`1500 / ${buildingId}`))
      assert.doesNotMatch(card, marker)
    }
  }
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

  const edition = editionSlot('1997')
  assert.equal(await findEditionTrace(church.properties.id, edition), index.find(f => f.id === church.properties.id))
  assert.equal(await findEditionTrace(church.properties.id, edition - 1), undefined)
  assert.equal(await findEditionTrace(church.properties.id, edition + 1), undefined)
  assert.equal(await findEditionTrace('removed-id', edition), undefined)
})

test('the measured areas use the same boundaries and district exports as the viewer', () => {
  const read = path => readFileSync(new URL(path, import.meta.url))
  const digest = bytes => createHash('sha256').update(bytes).digest('hex')
  const report = JSON.parse(read('../public/reviews/traced-extents.json'))
  assert.equal(digest(read('../research/data/production-areas.geojson')), report.productionAreasSHA256)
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
