import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { Color, createExpression, featureFilter } from '@maplibre/maplibre-gl-style-spec'
import { allPlaces, editions, placeForEra } from '../src/catalog.js'
import { earlyCoverageRows, earlyPlaces } from '../src/early-editions.js'
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'
import { earlyDorsoduroRoofs, earlyOrdinaryRoofs, earlySceneLandmarks } from '../src/early-reconstruction.js'
import { rooflessEarlyVolume } from '../src/early-roof-forms.js'
import { earlyFeatureCard, earlyReview, earlyStory } from '../src/early-reader.js'
import { Box3 } from 'three'
import { earlyStyle } from '../src/early-style.js'
import { finishLandmarkMesh } from '../src/engraving.js'
import { gradeColors } from '../src/grade-colors.js'
import { arcadeReading, loredan } from '../src/grand-canal-arcades.js'
import { periodMaterials } from '../src/period-materials.js'
import { alternativeReading, readState, stateURL } from '../src/state.js'

import medieval from '../research/data/early-medieval.json' with { type: 'json' }
import santaCroce from '../research/data/early-santa-croce.json' with { type: 'json' }

const features = [...medieval.features, ...santaCroce.features]
const sources = { ...medieval.sources, ...santaCroce.sources }
const { modernAnchors, c1200SiteEvidence, c1346SiteEvidence } = medieval
const byId = new Map(features.map(feature => [feature.properties.id, feature]))
const get = id => byId.get('medieval-' + id)
const appears = (id, era) => get(id).properties.eras.includes(era)
const types = ['building', 'block', 'land', 'water', 'marsh', 'locator']
const attributes = ['appearance', 'date', 'footprint', 'height', 'position', 'roof']
const inScene = ([lon, lat]) => lon > 12.24 && lon < 12.52 && lat > 45.33 && lat < 45.56
const polygons = ({ type, coordinates }) => type === 'Polygon' ? [coordinates] : coordinates

function area(ring) {
  const [x0, y0] = ring[0]
  return ring.slice(1).reduce((sum, [x, y], i) => {
    const [previousX, previousY] = ring[i]
    return sum + (previousX - x0) * (y - y0) - (previousY - y0) * (x - x0)
  }, 0) / 2
}

function includesPoint(ring, [x, y]) {
  let inside = false
  for (let i = 1; i < ring.length; i++) {
    const [x1, y1] = ring[i - 1]
    const [x2, y2] = ring[i]
    if ((y1 > y) !== (y2 > y) && x < x1 + (x2 - x1) * (y - y1) / (y2 - y1)) {
      inside = !inside
    }
  }
  return inside
}

function covers(id, point) {
  return polygons(get(id).geometry).some(([outer, ...holes]) =>
    includesPoint(outer, point) && holes.every(ring => !includesPoint(ring, point)))
}

test('medieval features have closed local geometry and bilingual evidence', () => {
  assert.equal(byId.size, features.length)
  const cited = new Set()
  const unresolvedShapes = new Set(['medieval-rialto-market-early', 'medieval-san-polo-early',
    'medieval-rialto-market-late', 'medieval-san-polo-late', 'medieval-santa-croce-early',
    'medieval-santa-croce-late', 'medieval-cannaregio-early', 'medieval-misericordia-marsh'])
  for (const { type, geometry, properties } of features) {
    const { id, site, eras, kind, height, base = 0, grades, sourceIds, label, note } = properties
    assert.equal(type, 'Feature')
    assert.ok((kind === 'locator' ? geometry.type === 'Point' : ['Polygon', 'MultiPolygon'].includes(geometry.type)), id)
    assert.match(id, /^medieval-[a-z0-9-]+$/)
    assert.match(site, /^medieval-[a-z0-9-]+$/)
    assert.ok(eras.length && eras.length === new Set(eras).size, id)
    assert.ok(eras.every(era => ['c1200', 'c1346'].includes(era)), id)
    assert.ok(types.includes(kind), id)
    assert.deepEqual(Object.keys(grades).sort(), attributes, id)
    const flatPlan = id === 'medieval-fusina-embankment' || id === 'medieval-brenta-south-course'
    assert.ok(Object.entries(grades).every(([attribute, grade]) =>
      /^[A-D]$/.test(grade) || (grade === 'N' && (kind === 'locator' ? !['position', 'date'].includes(attribute)
        : attribute === 'height' && flatPlan && height === 0 || attribute === 'roof' && (height === 0 || rooflessEarlyVolume(properties))))), id)
    assert.equal(grades.date, unresolvedShapes.has(id) ? 'D' : id === 'medieval-fusina-embankment' ? 'A' : 'C', id)
    if (unresolvedShapes.has(id)) assert.equal(grades.footprint, 'D', id)
    assert.ok(Number.isFinite(height) && height >= 0 && Number.isFinite(base) && base >= 0 && base <= height, id)
    if (['land', 'water', 'marsh'].includes(kind)) assert.equal(height, 0, id)
    assert.ok(label.en.trim() && label.it.trim() && note.en.trim() && note.it.trim(), id)
    assert.ok(sourceIds.length && sourceIds.length === new Set(sourceIds).size, id)
    for (const sourceId of new Set([...sourceIds, ...(c1200SiteEvidence[id]?.sourceIds ?? []), ...(c1346SiteEvidence[id]?.sourceIds ?? [])])) {
      const source = sources[sourceId]
      assert.ok(source?.title.trim(), sourceId)
      const { rights } = source
      assert.ok(typeof rights === 'string' ? rights.trim() : rights.en.trim() && rights.it.trim(), sourceId)
      assert.equal(new URL(source.url).protocol, 'https:', sourceId)
      cited.add(sourceId)
    }
    if (geometry.type === 'Point') {
      assert.ok(inScene(geometry.coordinates), id)
      // A point draws no form: its form attributes are either placeholders or, in a detailed site, not applicable.
      const form = grades.footprint
      assert.match(form, /^[DN]$/, id)
      assert.deepEqual(grades, { position: 'C', footprint: form, height: form, roof: form, appearance: form, date: 'C' })
      continue
    }
    const parts = polygons(geometry)
    assert.ok(parts.length, id)
    for (const part of parts) {
      assert.ok(part.length, id)
      for (const [index, ring] of part.entries()) {
        assert.ok(ring.length >= 4, id)
        assert.deepEqual(ring[0], ring.at(-1), id)
        assert.ok((index ? -1 : 1) * area(ring) > 0, id)
        for (const point of ring) assert.ok(inScene(point), id)
      }
    }
  }
  for (const id of Object.keys(c1200SiteEvidence)) assert.ok(byId.get(id)?.properties.eras.includes('c1200'), id)
  for (const id of Object.keys(c1346SiteEvidence)) assert.ok(byId.get(id)?.properties.eras.includes('c1346'), id)
  assert.deepEqual([...cited].sort(), Object.keys(sources).sort())
})

test('the oath, the church and the village blocks enter the Malamocco cards at different dates', () => {
  const church = 'medieval-new-malamocco-santa-maria'
  const ground = 'medieval-new-malamocco-ground'
  const blocks = 'medieval-new-malamocco-blocks'
  const position = [12.33831, 45.37245]
  for (const locale of ['en', 'it']) {
    const eras = editions(locale)
    for (const year of [840, 1000, 1050, 1100, 1120, 1160, 1200, 1346]) {
      const era = eras.find(edition => edition.id === 'c' + year)
      const village = placeForEra(era, 'early-malamocco', locale)
      assert.equal(village.name, year < 1107
        ? locale === 'en' ? 'Present-day Malamocco' : 'Malamocco attuale'
        : locale === 'en' ? 'New Malamocco' : 'Malamocco nuova')
      const [entry] = village.observations
      assert.equal(entry.year, year)
      const state = readState('?era=' + era.id + '&place=early-malamocco', eras, allPlaces)
      const card = earlyStory(era, village, entry, state, locale, '/')
      for (const id of [church, ground, blocks]) {
        const included = year >= (id === church ? 1160 : 1200)
        assert.equal(card.includes('data-review-feature="' + id + '"'), included, id + era.id)
        assert.equal(Boolean(earlySiteRecord(id, era.id)), included, id + era.id)
      }
      if (year === 1120) assert.match(entry.text[locale], /1107.*Novo Metamauco.*1110.*Chioggia Maggiore/s)
      if (year < 1160) continue
      const coverage = earlyCoverageRows.find(row => row.areaId === 'lido-mainland-edge' && row.eraId === era.id)
      assert.match(coverage.geometry[locale], /Santa Maria/)
      if (year === 1160) assert.match(coverage.gaps[0][locale], /1159–60.*Santa Maria/)
      const record = earlySiteRecord(church, era.id)
      const feature = earlySiteFeatures(era.id).features.find(f => f.properties.id === church)
      assert.deepEqual(feature.geometry, { type: 'Point', coordinates: position })
      const { kind, height, grades, sourceIds, note } = record.properties
      assert.equal(kind, 'locator')
      assert.equal(height, 0)
      assert.deepEqual(grades, { position: 'C', footprint: 'N', height: 'N', roof: 'N', appearance: 'N', date: year === 1160 ? 'B' : 'C' })
      assert.ok(sourceIds.every(id => record.sources[id]?.url))
      assert.equal(sourceIds.includes('med-malamocco-parish'), year === 1346)
      const evidence = earlyFeatureCard(church, era.id, undefined, locale)
      for (const n of [74, 76, 77]) assert.ok(evidence.includes('bub_gb_jVY1AK4B_sgC/page/n' + n + '/'))
      if (year === 1160) {
        assert.match(note[locale], /Bartolomeo Signolo/)
        assert.match(note[locale], /1159.*1160.*Domenico Bugati.*Levi/s)
      }
      if (year === 1200) assert.match(entry.text[locale], /1107.*1159–60.*Santa Maria.*1191.*1200/s)
      if (year === 1346) assert.match(entry.text[locale], /1159–60.*1284.*1307.*1300.*1346/s)
      if (year !== 1346) assert.doesNotMatch(note[locale], /1300|1346/)
      if (year < 1200) continue
      for (const id of [ground, blocks]) {
        const site = earlySiteRecord(id, era.id).properties
        assert.ok(site.sourceIds.includes('med-malamocco-oath') && site.sourceIds.includes('med-malamocco-waters'))
        assert.equal(site.sourceIds.includes('med-malamocco-parish'), year === 1346)
      }
    }
  }
})

test('c. 1346 Malamocco grades location and date at village scale in the map and both cards', () => {
  for (const [kind, grades, height, layerId, notes] of [
    ['ground', ['C', 'D', 'D', 'N', 'D', 'C'], 0, 'early-site', [/street layout, fill and paving remain unknown/, /il tracciato delle vie, i riporti e la pavimentazione/]],
    ['blocks', ['C', 'D', 'D', 'D', 'D', 'C'], 4, 'early-site-volume', [/flat tops of the blocks are schematic/, /sommità piana dei volumi sono schematici/]],
  ]) {
    const id = 'medieval-new-malamocco-' + kind
    const attrs = ['position', 'footprint', 'height', 'roof', 'appearance', 'date']
    for (const [i, attr] of attrs.entries()) {
      const style = earlyStyle('c1346', { grade: attr })
      const { geometry, properties } = style.sources['early-sites'].data.features.find(f => f.properties.id === id)
      assert.deepEqual(geometry, byId.get(id).geometry)
      assert.equal(properties.height, height)
      const { paint, type } = style.layers.find(layer => layer.id === layerId)
      const { value } = createExpression(paint[type + '-color'], { type: 'color' })
      assert.equal(value.evaluate({ zoom: 17 }, { properties }).toString(), Color.parse(gradeColors[grades[i]] ?? '#dedcd4').toString())
    }
    for (const [i, locale] of ['en', 'it'].entries()) {
      const card = earlyFeatureCard(id, 'c1346', undefined, locale)
      assert.match(card, notes[i])
      assert.deepEqual([...card.matchAll(/<dd>(.*?)<\/dd>/g)].map(match => match[1]),
        grades.map(grade => grade === 'N' ? ['Not applicable', 'Non applicabile'][i] : grade))
    }
    // The c. 1200 record grades the same schematic forms but keeps its own sources: the parish record of 1300 postdates it.
    assert.deepEqual(earlySiteRecord(id, 'c1200').properties.sourceIds, byId.get(id).properties.sourceIds)
  }
})

test('Campo della Chiesa documents village activity only in the c. 1346 Malamocco housing card', () => {
  const blocks = 'medieval-new-malamocco-blocks'
  const ground = 'medieval-new-malamocco-ground'
  const citations = ['https://www.mar-ve.it/?p=4550', 'https://www.openstreetmap.org/way/130205042/history/7']
  for (const [locale, finds, distance, limit] of [
    ['en', /pottery and maiolica.*thirteenth century.*medieval activity in the village/,
      /today’s square lies about 42 m from the nearest modeled block/,
      /no surveyed trench locations, secure dates of deposition, or domestic building fabric dated to around 1346/],
    ['it', /ceramiche e maioliche.*XIII secolo.*attività medievali nel borgo/,
      /piazza attuale dista circa 42 m dal volume più vicino nel modello/,
      /non fornisce un rilievo della posizione dei saggi, date certe di deposizione o strutture abitative datate intorno al 1346/],
  ]) {
    const card = earlyFeatureCard(blocks, 'c1346', undefined, locale)
    for (const url of citations) assert.ok(card.includes(`href="${url}"`), locale)
    assert.match(card, finds)
    assert.match(card, distance)
    assert.match(card, limit)
    for (const [id, era] of [[ground, 'c1346'], [blocks, 'c840'], [blocks, 'c1200'], [blocks, '1500']]) {
      const otherCard = earlyFeatureCard(id, era, undefined, locale)
      for (const url of citations) assert.ok(!otherCard.includes(`href="${url}"`), era + ' / ' + id)
      assert.doesNotMatch(otherCard, /Campo della Chiesa/)
    }
  }
})

test('every medieval site has a local anchor and carries the modern extract credit', () => {
  const { edition, dataset, credits, sourceId, coordinateOrder, sites } = modernAnchors
  assert.equal(edition, 'today')
  assert.equal(coordinateOrder, 'WGS84 longitude, latitude')
  const creditText = readFileSync(new URL('../' + credits, import.meta.url), 'utf8')
  const snapshot = creditText.match(/planet (\S+)/)[1]
  assert.ok(dataset.includes(snapshot))
  assert.ok(sources[sourceId].rights.includes(snapshot))
  assert.match(sources[sourceId].rights, /Open Database License 1\.0/)
  assert.deepEqual(Object.keys(sites).sort(), [...new Set(features.map(({ properties }) => properties.site))].sort())
  const places = JSON.parse(readFileSync(new URL('../research/data/places.json', import.meta.url)))
  const placeCoordinates = new Map([...places, ...earlyPlaces].map(({ id, coordinate }) => [id, coordinate]))
  for (const [site, anchors] of Object.entries(sites)) {
    assert.ok(Object.keys(anchors).length, site)
    for (const [name, point] of Object.entries(anchors)) {
      assert.ok(point.length === 2 && inScene(point), name)
      const placeId = name.match(/atlas place ([a-z-]+)$/)?.[1]
      if (placeId) assert.deepEqual(point, placeCoordinates.get(placeId), name)
    }
  }
  for (const { properties } of features) assert.ok(properties.sourceIds.includes(sourceId), properties.id)
})

test('dated records support inferred phases in the bilingual evidence notes', () => {
  const records = [
    ['san-daniele-lake', 'med-commemoriali', ['1220', '1200']],
    ['arsenale-nuovo', 'med-commemoriali', ['1325', '1326', '1346']],
    ['rialto-timber-decks', 'med-rialto', ['1255', '1310', '1346']],
    ['brenta-north-course', 'med-brenta', ['1143', '1191', '1200']],
    ['brenta-south-course', 'med-atlante-brenta', ['1324', '1327', '1346', '1438–39']],
    ['fusina-embankment', 'med-zendrini', ['1324', '1327', '1329', '1339', '1346']],
    ['zanipolo-gothic-works', 'med-zanipolo', ['1333', '1368', '1346']],
    ['frari-rio', 'med-frari', ['1250', '1346']],
    ['frari-older-church', 'med-frari', ['1250', '1346']],
    ['murano-furnace-workshops', 'med-occari', ['1291']],
  ]
  for (const [id, sourceId, years] of records) {
    const { sourceIds, note } = get(id).properties
    assert.ok(sourceIds.includes(sourceId), id)
    for (const year of years) {
      assert.ok(note.en.includes(year) && note.it.includes(year), id + ' ' + year)
    }
  }
})

test('the recorded embankment and inferred river path have separate dates and no modelled heights', () => {
  for (const [name, date] of [['fusina-embankment', 'A'], ['brenta-south-course', 'C']]) {
    const { id, grades, sourceIds } = get(name).properties
    assert.deepEqual(grades, { position: 'C', footprint: 'C', height: 'N', roof: 'N', appearance: 'C', date })
    assert.equal(earlySiteRecord(id, 'c1200'), undefined)
    assert.deepEqual(earlySiteRecord(id, 'c1346').properties.grades, grades)
    for (const locale of ['en', 'it']) {
      const card = earlyFeatureCard(id, 'c1346', undefined, locale)
      const none = locale === 'en' ? 'Not applicable' : 'Non applicabile'
      assert.deepEqual([...card.matchAll(/<dd>(.*?)<\/dd>/g)].map(m => m[1]), ['C', 'C', none, none, 'C', date])
      assert.doesNotMatch(card, /1330/)
      for (const key of ['med-zendrini', 'med-atlante-brenta']) {
        assert.ok(sourceIds.includes(key))
        assert.ok(card.includes(sources[key].url) && card.includes(sources[key].rights[locale]))
      }
      if (date === 'A') {
        assert.match(card, /Volpatico/)
        assert.match(card, locale === 'en' ? /called for a raise of two and a half feet/ : /chiesero il rialzo di due piedi e mezzo/)
      } else assert.match(card, /Volpego/)
    }
  }
})

test('Murano glassmaking appears as one translucent island locator in c. 1346', () => {
  const id = 'medieval-murano-furnace-workshops'
  const anchor = modernAnchors.sites['medieval-murano-glass']['Murano island locator, atlas place early-murano']
  assert.ok(!byId.has('medieval-murano-glass-workgrounds'))
  assert.equal(earlySiteRecord(id, 'c1200'), undefined)
  const { geometry, properties } = earlySiteFeatures('c1346').features.find(feature => feature.properties.id === id)
  assert.equal(geometry.type, 'Polygon')
  assert.ok(covers('murano-furnace-workshops', anchor))
  assert.deepEqual(properties.grades, { position: 'C', footprint: 'D', height: 'D', roof: 'D', appearance: 'D', date: 'C' })
  assert.equal(properties.height, 0)

  const layers = earlyStyle('c1346').layers
  const fill = layers.find(layer => layer.id === 'early-site')
  const extrusion = layers.find(layer => layer.id === 'early-site-volume')
  const feature = { type: 3, properties }
  const context = { zoom: 17 }
  assert.ok(featureFilter(fill.filter).filter(context, feature))
  assert.ok(!featureFilter(extrusion.filter).filter(context, feature))
  assert.ok(Color.parse(createExpression(fill.paint['fill-color']).value.evaluate(context, feature)).a < 1)
})

test('Zattere timber drying appears as a localized ground marker in c. 1346', () => {
  const id = 'medieval-zattere-timber-yard'
  const anchor = modernAnchors.sites['medieval-dorsoduro']['Zattere ai Gesuati']
  assert.ok(covers('zattere-timber-yard', anchor))
  for (const era of ['c1200', '1500', 'today']) assert.equal(earlySiteRecord(id, era), undefined)

  const style = earlyStyle('c1346')
  const { properties } = style.sources['early-sites'].data.features.find(feature => feature.properties.id === id)
  const fill = style.layers.find(layer => layer.id === 'early-site')
  const extrusion = style.layers.find(layer => layer.id === 'early-site-volume')
  const feature = { type: 3, properties }
  const context = { zoom: 16.4 }
  assert.ok(featureFilter(fill.filter).filter(context, feature))
  assert.ok(!featureFilter(extrusion.filter).filter(context, feature))
  assert.ok(Color.parse(createExpression(fill.paint['fill-color']).value.evaluate(context, feature)).a < 1)
  assert.deepEqual(properties.grades, { position: 'C', footprint: 'D', height: 'D', roof: 'D', appearance: 'D', date: 'C' })

  for (const [locale, date, shore] of [
    ['en', '12 December 1325', 'medieval shoreline'],
    ['it', '12 dicembre 1325', 'linea di riva medievale'],
  ]) {
    const card = earlyFeatureCard(id, 'c1346', undefined, locale)
    assert.ok(card.includes(date) && card.includes(shore))
    assert.ok(card.includes(sources['med-dorigo'].url))
  }
})

test('both medieval editions contribute representative groups to all nine areas', () => {
  const areas = [
    ['cannaregio-early', 'cannaregio-late'],
    ['castello-early', 'castello-late'],
    ['dorsoduro-early', 'dorsoduro-late'],
    ['san-marco-mercatoria-early', 'san-marco-mercatoria-late'],
    ['san-polo-early', 'san-polo-late'],
    ['santa-croce-early', 'santa-croce-late'],
    ['giudecca-early', 'giudecca-late'],
    ['murano-donato-blocks', 'murano-furnace-workshops'],
    ['new-malamocco-blocks', 'fusina-embankment'],
  ]
  for (const [early, late] of areas) {
    assert.ok(appears(early, 'c1200'), early)
    assert.ok(appears(late, 'c1346'), late)
    assert.notDeepEqual(get(early).geometry, get(late).geometry, late)
  }
})

test('Rialto changes from a bank-to-bank boat crossing to an open movable centre', () => {
  const center = modernAnchors.sites['medieval-rialto']['Rialto crossing centre used by the model']
  const westLanding = [12.335739, 45.438191]
  const eastLanding = [12.336141, 45.437909]
  assert.ok(appears('rialto-boats', 'c1200') && !appears('rialto-boats', 'c1346'))
  assert.ok(covers('rialto-boats', center))
  assert.ok(covers('grand-canal', center))
  for (const [bank, point] of [['rialto-west-bank', westLanding], ['rialto-east-bank', eastLanding]]) {
    assert.ok(covers(bank, point), bank)
    assert.ok(covers('rialto-boats', point), bank)
    assert.ok(covers('rialto-timber-decks', point), bank)
  }
  const piles = get('rialto-timber-piles').properties
  const deck = get('rialto-timber-decks').properties
  const leaves = get('rialto-timber-leaves').properties
  assert.equal(piles.height, deck.base)
  assert.ok(deck.height > get('rialto-boats').properties.height)
  assert.ok(leaves.height > deck.height)
  for (const span of ['rialto-timber-piles', 'rialto-timber-decks', 'rialto-timber-leaves']) {
    assert.ok(!appears(span, 'c1200') && appears(span, 'c1346'), span)
    assert.ok(!covers(span, center), span)
  }
})

// The c. 1200 readings: Ca' Loredan (arcades) and the Rialto boat bridge (crossing), each on or off.
const boats = 'medieval-rialto-boats'
const boatBridge = 'boat-bridge'
const crossingCases = [
  { arcades: '', crossing: '', query: '' },
  { arcades: arcadeReading, crossing: '', query: '&arcades=' + arcadeReading },
  { arcades: '', crossing: boatBridge, query: '&crossing=' + boatBridge },
  { arcades: arcadeReading, crossing: boatBridge, query: `&arcades=${arcadeReading}&crossing=${boatBridge}` },
]
const optional = collection => collection.map(({ id, properties }) => properties?.id ?? id)
  .filter(id => id === loredan || id === boats).sort()

test('the c. 1200 boat bridge and Ca’ Loredan switch independently in the records, both map views and the meshes', () => {
  assert.equal(get('rialto-boats').properties.alternative, boatBridge)
  const all = optional(earlySiteFeatures('c1200').features)
  assert.deepEqual(all, [loredan, boats].sort())
  const rest = collection => collection.map(({ properties }) => properties.id).filter(id => !all.includes(id))
  const inventory = rest(earlySiteFeatures('c1200').features)
  for (const { arcades, crossing } of crossingCases) {
    const readings = [arcades, crossing].filter(Boolean)
    const expected = [arcades && loredan, crossing && boats].filter(Boolean).sort()
    for (const reading of new Set([readings.join(','), readings.toReversed().join(',')])) {
      const { features } = earlySiteFeatures('c1200', undefined, reading)
      assert.deepEqual(optional(features), expected, reading)
      assert.deepEqual(rest(features), inventory, reading)
      for (const id of all) {
        assert.equal(Boolean(earlySiteRecord(id, 'c1200', undefined, reading)), expected.includes(id), `${id} ${reading}`)
      }
      // The boats are an extruded site and never a mesh, so only Ca' Loredan may appear among the landmarks.
      assert.deepEqual(optional(earlySceneLandmarks('c1200', features, undefined, reading)), arcades ? [loredan] : [], reading)
      for (const flat of [false, true]) {
        const style = earlyStyle('c1200', { flat, arcades: reading })
        assert.deepEqual(optional(style.sources['early-sites'].data.features), expected, `${reading} flat ${flat}`)
        // No other source or layer may keep a bridge that the reading leaves out.
        if (!crossing) assert.ok(!Object.values(style.sources).some(({ data }) =>
          data?.features?.some(({ properties }) => properties?.id === boats)), `${reading} flat ${flat}`)
      }
    }
  }
  for (const id of all) assert.ok(earlySiteRecord(id, 'c1200'), id)
})

test('links carry the c. 1200 crossing and arcade readings separately and default to the ferry', () => {
  for (const locale of ['en', 'it']) {
    const eras = editions(locale)
    for (const { arcades, crossing, query } of crossingCases) {
      const state = readState('?era=c1200&view=3d' + query, eras, allPlaces)
      assert.deepEqual([state.arcades, state.crossing], [arcades, crossing], query)
      const readings = alternativeReading('c1200', state).split(',').filter(Boolean).sort()
      assert.deepEqual(readings, [arcades, crossing].filter(Boolean).sort(), query)
      const url = stateURL(state, 'https://example.org/')
      assert.equal(url.searchParams.get('arcades'), arcades || null, query)
      assert.equal(url.searchParams.get('crossing'), crossing || null, query)
      const reopened = readState(url.search, eras, allPlaces)
      assert.deepEqual([reopened.arcades, reopened.crossing], [arcades, crossing], query)
    }
    for (const value of ['ferry', 'unknown', '']) {
      assert.equal(readState('?era=c1200&view=3d&crossing=' + value, eras, allPlaces).crossing, '', value)
    }
    for (const era of ['c1160', 'c1346']) {
      const state = readState(`?era=${era}&view=3d&crossing=${boatBridge}`, eras, allPlaces)
      assert.equal(state.crossing, '', era)
      assert.equal(stateURL(state, 'https://example.org/').searchParams.get('crossing'), null, era)
    }
  }
})

test('the c. 1200 readings leave the c. 1346 timber bridge unchanged', () => {
  const inventory = earlySiteFeatures('c1346')
  const spans = ['medieval-rialto-timber-decks', 'medieval-rialto-timber-leaves', 'medieval-rialto-timber-piles']
  for (const reading of ['', arcadeReading, boatBridge, `${arcadeReading},${boatBridge}`]) {
    const sites = earlySiteFeatures('c1346', undefined, reading)
    assert.deepEqual(sites, inventory, reading)
    const ids = sites.features.map(({ properties }) => properties.id)
    assert.ok(spans.every(id => ids.includes(id)) && !ids.includes(boats), reading)
    assert.equal(earlySiteRecord(boats, 'c1346', undefined, reading), undefined, reading)
  }
})

test('reclamation, construction and storage features use the correct edition', () => {
  const earlyOnly = ['badoer-low-ground', 'misericordia-marsh', 'zanipolo-marsh', 'san-daniele-lake', 'brenta-north-course']
  const lateOnly = [
    'badoer-remnant', 'misericordia-land', 'frari-older-church', 'frari-gothic-works', 'zanipolo-gothic-works',
    'arsenale-nuovo', 'fondaco-tedeschi', 'santa-croce-public-store', 'punta-trinita-warehouses',
    'giudecca-west-convent', 'murano-furnace-workshops', 'brenta-south-course', 'fusina-embankment',
  ]
  for (const id of earlyOnly) assert.deepEqual(get(id).properties.eras, ['c1200'], id)
  for (const id of lateOnly) assert.deepEqual(get(id).properties.eras, ['c1346'], id)

  const persistent = ['arsenale-vecchio', 'grand-canal', 'cannaregio-channel', 'giudecca-channel', 'murano-donato-channel']
  for (const id of persistent) assert.deepEqual(get(id).properties.eras, ['c1200', 'c1346'], id)

  const sanDaniele = modernAnchors.sites['medieval-arsenale']['San Daniele basin, model reference']
  // The mouth of the canal lies in the new basin, outside the earlier lake.
  const connectingCut = [12.351413, 45.435254]
  assert.ok(covers('san-daniele-lake', sanDaniele) && covers('arsenale-nuovo', sanDaniele))
  assert.ok(!covers('arsenale-vecchio', sanDaniele))
  assert.ok(!covers('san-daniele-lake', connectingCut) && covers('arsenale-nuovo', connectingCut))
  assert.ok(get('frari-gothic-works').properties.height > get('frari-older-church').properties.height)
  assert.equal(get('misericordia-marsh').properties.kind, 'marsh')
  assert.equal(get('misericordia-land').properties.kind, 'land')
})

test('San Marco ground and water features in c. 1200 and c. 1346 grade the roof not applicable', () => {
  const roofless = ['medieval-rialto-east-bank', 'medieval-grand-canal', 'medieval-san-giorgio-monastic-ground']
  for (const eraId of ['c1200', 'c1346']) {
    for (const id of roofless) {
      const { kind, grades } = earlySiteRecord(id, eraId).properties
      assert.ok(['land', 'water'].includes(kind), `${eraId} ${id}`)
      assert.equal(grades.roof, 'N', `${eraId} ${id}`)
    }
  }
})

test('c. 1346 Arsenale water records share an uninked edge and keep their external banks', () => {
  const basinIds = ['medieval-arsenale-vecchio', 'medieval-arsenale-nuovo']
  const zoom = { zoom: 17 }
  // A line across the canal, two points in each basin either side of the shared edge.
  const alongCut = [[12.351345, 45.435281], [12.351369, 45.435274], [12.351442, 45.435256], [12.351466, 45.43525]]
  for (const water of ['low', 'working', 'high']) {
    const style = earlyStyle('c1346', { water })
    const siteLayer = style.layers.find(layer => layer.id === 'early-site')
    const basins = basinIds.map(id => style.sources['early-sites'].data.features.find(f => f.properties.id === id))
    const rings = basins.map(({ geometry }) => geometry.coordinates[0])
    assert.deepEqual(rings[0].slice(0, 2), rings[1].slice(0, 2).reverse())
    assert.ok(alongCut.every(point => rings.some(ring => includesPoint(ring, point))))
    const lines = style.sources['early-waterway-banks'].data.features
    for (const [i, { properties }] of basins.entries()) {
      assert.equal(properties.footprint_grade, 'C')
      const feature = { type: 3, properties }
      assert.ok(featureFilter(siteLayer.filter).filter(zoom, feature))
      assert.equal(Color.parse(createExpression(siteLayer.paint['fill-outline-color']).value.evaluate(zoom, feature)).a, 0)
      const bank = lines.find(line => line.properties.id === properties.id)
      assert.deepEqual(bank.geometry.coordinates, rings[i].slice(1))
      assert.ok(featureFilter(style.layers.find(layer => layer.id === 'early-site-waterway-banks').filter)
        .filter(zoom, { type: 2, properties: bank.properties }))
    }

    const earlier = earlyStyle('c1200', { water })
    const earlierSites = earlier.sources['early-sites'].data.features
    const oldBasin = earlierSites.find(f => f.properties.id === basinIds[0])
    assert.deepEqual(oldBasin.geometry, get('arsenale-vecchio').geometry)
    assert.ok(!earlierSites.some(f => f.properties.id === basinIds[1]))
    assert.ok(earlierSites.some(f => f.properties.id === 'medieval-san-daniele-lake'))
    assert.ok(!earlier.sources['early-waterway-banks'].data.features.some(f => basinIds.includes(f.properties.id)))
    assert.ok(![oldBasin.geometry, get('san-daniele-lake').geometry].some(({ coordinates }) =>
      includesPoint(coordinates[0], alongCut.at(-1))))
  }
})

test('Castello localities have scoped grades and block groups replace the illustrative tile roof', () => {
  const id = 'medieval-castello-late'
  const markerIds = ['zanipolo-gothic-works', 'san-biagio-granary', 'sant-elena-site']
  const sites = earlySiteFeatures('c1346').features
  for (const name of markerIds) {
    const feature = sites.find(f => f.properties.id === 'medieval-' + name)
    assert.equal(feature.properties.kind, 'block', name)
    assert.equal(feature.properties.height, 0, name)
    assert.equal(feature.properties.grades.footprint, 'D', name)
  }
  // The canal to the new basin divides the east row of slips in c. 1346.
  const earlierSheds = earlySiteFeatures('c1200').features.find(f => f.properties.id === 'medieval-arsenale-old-sheds')
  const laterSheds = sites.find(f => f.properties.id === earlierSheds.properties.id)
  assert.deepEqual([earlierSheds, laterSheds].map(f => [f.properties.kind, f.properties.height]), [['building', 6.4], ['building', 6.4]])
  assert.equal(earlierSheds.geometry.coordinates.length, 2)
  assert.equal(laterSheds.geometry.coordinates.length, 3)
  // The record stays readable. The c. 1346 block groups draw the houses instead.
  const houses = earlySiteRecord(id, 'c1346')
  assert.equal(houses.properties.height, 6.5)
  assert.deepEqual(houses.properties.grades, { position: 'C', footprint: 'D', height: 'D', roof: 'D', appearance: 'D', date: 'C' })
  assert.ok(!sites.some(f => f.properties.id === id))
  for (const water of ['low', 'working', 'high']) {
    assert.ok(!earlyOrdinaryRoofs('c1346', sites, water).some(roof => roof.id === id))
  }
  for (const [locale, store, types] of [
    ['en', 'Public stores near San Biagio', 'wall and roof shades are illustrative'],
    ['it', 'Depositi pubblici presso San Biagio', 'tinte di pareti e tetti sono indicative'],
  ]) {
    assert.ok(earlyFeatureCard('medieval-san-biagio-granary', 'c1346', undefined, locale).includes(store))
    assert.ok(earlyFeatureCard(id, 'c1346', undefined, locale).includes(types))
  }
})

test('the two representative San Gregorio houses render plain timber walls and tiled gables in c. 1346', () => {
  const heights = new Map([
    ['medieval-san-gregorio-canal-house', [5.2, 6.9]],
    ['medieval-san-gregorio-low-house', [3.3, 4.8]],
  ])
  assert.equal(earlyDorsoduroRoofs(earlySiteFeatures('c1200').features).length, 0)
  const roofs = earlyDorsoduroRoofs(earlySiteFeatures('c1346').features)
  const style = earlyStyle('c1346')
  const walls = style.layers.find(layer => layer.id === 'early-site-volume')
  const wallFilter = featureFilter(walls.filter)
  const wallColour = createExpression(walls.paint['fill-extrusion-color']).value
  assert.deepEqual(new Set(roofs.map(roof => roof.id)), new Set(heights.keys()))
  for (const roof of roofs) {
    const [eaves, ridge] = heights.get(roof.id)
    const { properties } = style.sources['early-sites'].data.features.find(feature => feature.properties.id === roof.id)
    const feature = { type: 3, properties }
    const context = { zoom: 17 }
    assert.ok(roof.pickable)
    assert.ok(wallFilter.filter(context, feature))
    assert.equal(wallColour.evaluate(context, feature), periodMaterials.timber.baseColor)
    assert.equal(properties.height, eaves)
    for (const overview of [false, true]) {
      const mesh = roof.build(overview)
      const bounds = new Box3().setFromObject(mesh)
      assert.ok(Math.abs(bounds.min.z - eaves) < 0.001)
      assert.ok(Math.abs(bounds.max.z - ridge) < 0.001)
      assert.deepEqual(mesh.children.map(part => part.material.name).sort(), ['landmark-roof', 'landmark-wood'])
      for (const part of mesh.children) {
        finishLandmarkMesh(part, 'c1346', roof.id)
        const material = part.material.name === 'landmark-wood' ? 'timber' : 'clay-roof-tile'
        assert.equal(part.material.color.getHexString(), periodMaterials[material].baseColor.slice(1))
        assert.equal(part.geometry.getAttribute('position').count, 12)
        part.geometry.dispose()
        part.material.dispose()
      }
    }
  }
})

test('the San Gregorio cards distinguish parish records and the Saloni portico from each schematic house', () => {
  for (const locale of ['en', 'it']) {
    const eras = editions(locale)
    const state = readState('?era=c1346&view=3d', eras, allPlaces)
    const era = eras.find(era => era.id === state.era)
    assert.equal(state.inspection, '')
    for (const [house, distance] of [['canal-house', 146], ['low-house', 148]]) {
      const id = 'medieval-san-gregorio-' + house
      const card = earlyFeatureCard(id, era.id, state.reading, locale)
      assert.ok(earlyReview(era, state, locale, id).includes(card))
      assert.match(card, /Canal Vigano/)
      assert.match(card, locale === 'en' ? /ferry route.*passage.*windows and balconies/ : /via per il traghetto.*passaggio.*finestre e balconi/)
      assert.match(card, /Palazzetto Costantini.*Rio Terà ai Saloni/)
      assert.ok(card.includes(locale === 'en'
        ? `The gap from this model footprint to the modern building outline is about ${distance} m.`
        : `La distanza tra la sagoma in pianta del modello e il perimetro attuale del palazzetto è di circa ${distance} m.`))
      assert.match(card, locale === 'en'
        ? /1808 cadastre maps the covered passage as a separate parcel \(15138\)/
        : /catasto del 1808 rappresenta il sottoportico come mappale distinto \(15138\)/)
      assert.match(card, locale === 'en' ? /unclear whether the colonnade stood there around 1346/ : /incerto se il colonnato esistesse intorno al 1346/)
      assert.match(card, locale === 'en' ? /plain timber walls and a tiled gable/ : /pareti lisce in legno e un tetto a due falde in coppi/)
      assert.match(card, locale === 'en' ? /actual wall fabric and roof covering are unknown/ : /ignoti .*materiali effettivi delle pareti e il manto del tetto/)
      assert.match(card, locale === 'en'
        ? /façade lines, doors, windows, balconies, thresholds, stairs and any portico remain undocumented/
        : /linee di facciata, porte, finestre, balconi, soglie, scale ed eventuali portici.*privi di riscontri/)
      assert.ok(card.includes('href="https://iris.unive.it/handle/10579/5624"'))
      assert.ok(card.includes('href="https://doi.org/10.5281/zenodo.16761169"'))
    }
  }
})


test('c. 1200 Cannaregio keeps regional position evidence while block groups replace its settlement forms', () => {
  const era = 'c1200'
  const group = 'medieval-cannaregio-early'
  const { properties: massing } = earlySiteRecord(group, era)
  assert.deepEqual(massing.grades, {
    position: 'C', footprint: 'D', height: 'D', roof: 'D', appearance: 'D', date: 'D',
  })
  const absorbed = earlySiteFeatures(era, undefined, undefined, { absorbed: true }).features
  assert.equal(absorbed.find(feature => feature.properties.id === group).geometry.coordinates.length, 4)
  for (const water of ['low', 'working', 'high']) {
    const sites = earlySiteFeatures(era).features
    assert.ok(!sites.some(feature => feature.properties.id === group))
    assert.ok(!earlyOrdinaryRoofs(era, sites, water).some(roof => roof.id === group))
    const style = earlyStyle(era, { water })
    assert.ok(!style.sources['early-sites'].data.features.some(feature => feature.properties.id === group))
  }
  assert.ok(!earlyOrdinaryRoofs('c1346', earlySiteFeatures('c1346').features).some(roof => roof.id === 'medieval-cannaregio-late'))
  for (const locale of ['en', 'it']) {
    const featureCard = earlyFeatureCard(group, era, undefined, locale)
    assert.match(featureCard, /4 m/)
    assert.match(featureCard, locale === 'en' ? /Neutral render tint/ : /Tinta neutra del modello/)
    assert.doesNotMatch(featureCard, /straw|paglia|Rialto/i)
  }
})

test('San Silvestro selection scopes the 1182 rooms to the c. 1200 palace', () => {
  const id = 'medieval-san-silvestro-palace'
  for (const era of ['c840', '1500', 'today']) assert.equal(earlySiteRecord(id, era), undefined)
  const early = earlySiteRecord(id, 'c1200').properties
  const late = earlySiteRecord(id, 'c1346').properties
  assert.deepEqual(late.note, get('san-silvestro-palace').properties.note)
  assert.deepEqual(earlySiteFeatures('c1200').features.find(f => f.properties.id === id).geometry,
    earlySiteFeatures('c1346').features.find(f => f.properties.id === id).geometry)
  assert.equal(early.height, 11)
  for (const locale of ['en', 'it']) {
    const card = earlyFeatureCard(id, 'c1200', undefined, locale)
    for (const date of ['1164', '1182', '1496', '1500']) assert.ok(card.includes(date))
    for (const source of ['corner', 'dorigo', 'gloria']) {
      assert.ok(card.includes(sources['med-san-silvestro-' + source].url.replaceAll('&', '&amp;')))
    }
    assert.ok(!earlyFeatureCard('medieval-rialto-market-open', 'c1200', undefined, locale).includes('Minotto'))
  }
  assert.ok(early.note.en.includes('church portico'))
  assert.ok(early.note.it.includes('portico della chiesa'))
  assert.ok(early.note.en.includes('shared vertical datum'))
  assert.ok(early.note.it.includes('riferimento altimetrico comune'))
})

test('the Castello ground, marsh and channel patches of c. 1200 have no roof', () => {
  // Castello c. 1200 final review: open ground and water take roof N, as they already do in c. 1346.
  for (const id of ['castello-parish-ground', 'castello-olivolo-approach', 'castello-olivolo-channel', 'olivolo-precinct', 'zanipolo-marsh']) {
    for (const era of get(id).properties.eras) {
      assert.equal(earlySiteRecord('medieval-' + id, era).properties.grades.roof, 'N', `${era} ${id}`)
    }
  }
})

test('the Santa Croce ground has no roof and its c. 1346 locators draw no form', () => {
  // Santa Croce final review: open ground takes roof N, and a label draws no footprint, height, roof or appearance.
  for (const era of ['c1200', 'c1346']) {
    assert.equal(earlySiteRecord('medieval-santa-croce-parish-ground', era).properties.grades.roof, 'N', era)
  }
  for (const id of ['medieval-santa-croce-public-store', 'medieval-san-giacomo-dallorio', 'medieval-san-zan-degola']) {
    const { kind, grades, note } = earlySiteRecord(id, 'c1346').properties
    assert.equal(kind, 'locator', id)
    assert.deepEqual(['footprint', 'height', 'roof', 'appearance'].map(attribute => grades[attribute]), ['N', 'N', 'N', 'N'], id)
    assert.match(note.en, /draws no building/, id)
    assert.match(note.it, /non disegna alcun edificio/, id)
  }
})

test('the Giudecca ground, marsh and channel patches of c. 1200 and c. 1346 have no roof', () => {
  // Giudecca c. 1200 and c. 1346 final review: open ground, marsh and water take roof N.
  for (const id of ['giudecca-channel', 'spinale-settled-core', 'giudecca-back-marsh', 'giudecca-back-fill', 'giudecca-west-convent-ground']) {
    for (const era of get(id).properties.eras) {
      assert.equal(earlySiteRecord('medieval-' + id, era).properties.grades.roof, 'N', `${era} ${id}`)
    }
  }
})
