import assert from 'node:assert/strict'
import test from 'node:test'
import { Color, createExpression, featureFilter, validateStyleMin } from '@maplibre/maplibre-gl-style-spec'
import { earlyEditionIds } from '../src/early-editions.js'
import { earlyLandscape } from '../src/early-landscape.js'
import { earlySiteFeatures } from '../src/early-sites.js'
import { earlyStyle } from '../src/early-style.js'
import { gradeColors } from '../src/grade-colors.js'
import { appearanceFor, periodMaterials } from '../src/period-materials.js'

test('all early editions load only landscape and dated sites in both views', () => {
  for (const id of earlyEditionIds) {
    const scene = earlyStyle(id)
    const flat = earlyStyle(id, { flat: true })
    for (const style of [scene, flat]) {
      assert.deepEqual(validateStyleMin(style), [], id)
      assert.deepEqual(Object.keys(style.sources), ['early-landscape',
        ...(['c1200', 'c1346'].includes(id) ? ['early-waterway-banks'] : []), 'early-sites'])
      assert.equal(style.layers[0].id, 'early-water')
      assert.equal(style.sprite, undefined)
      assert.equal(style.glyphs, undefined)
      assert.deepEqual(style.sources['early-landscape'].data, earlyLandscape(id))
      const sites = style.sources['early-sites'].data.features
      const original = earlySiteFeatures(id, undefined, '').features
      assert.equal(sites.length, original.length)
      for (const [index, feature] of original.entries()) {
        assert.deepEqual(sites[index].geometry, feature.geometry)
        for (const [key, value] of Object.entries(feature.properties)) {
          assert.deepEqual(sites[index].properties[key], value, key)
        }
      }
    }
    assert.deepEqual(scene.layers.filter(layer => layer.type !== 'fill-extrusion'), flat.layers)
    assert.ok(scene.layers.some(layer => layer.type === 'fill-extrusion'))
  }
})

test('changing water level and church reading replaces the corresponding evidence only', () => {
  const working = earlyStyle('c840')
  const high = earlyStyle('c840', { water: 'high' })
  const forlati = earlyStyle('c840', { reading: 'forlati' })
  assert.notDeepEqual(working.sources['early-landscape'].data, high.sources['early-landscape'].data)
  assert.deepEqual(high.sources['early-landscape'].data, earlyLandscape('c840', 'high'))
  assert.deepEqual(working.sources['early-sites'], high.sources['early-sites'])
  assert.deepEqual(working.sources['early-landscape'], forlati.sources['early-landscape'])
  const ids = style => style.sources['early-sites'].data.features.map(feature => feature.properties.id)
  assert.ok(ids(working).includes('ducal-first-dorigo'))
  assert.ok(!ids(working).includes('ducal-first-forlati'))
  assert.ok(ids(forlati).includes('ducal-first-forlati'))
  assert.ok(!ids(forlati).includes('ducal-first-dorigo'))
  assert.ok(!ids(earlyStyle('c1200', { reading: 'dorigo' })).includes('ducal-first-dorigo'))
})

test('the Altinum hall uses its footprint in plan and its member mesh in 3D', () => {
  const style = earlyStyle('c540')
  const { features } = style.sources['early-sites'].data
  const hall = features.find(({ properties }) => properties.id === 'altinum-episcopal-church')
  const warehouse = features.find(({ properties }) => properties.id === 'torcello-port-warehouse')
  const filter = layer => featureFilter(style.layers.find(({ id }) => id === layer).filter).filter
  const polygon = feature => ({ type: 3, properties: feature.properties })
  assert.equal(hall.properties.wall_colour, '#8b8277')
  assert.ok(filter('early-site')({ zoom: 19 }, polygon(hall)))
  assert.ok(!filter('early-site-volume')({ zoom: 19 }, polygon(hall)))
  assert.ok(filter('early-site-volume')({ zoom: 19 }, polygon(warehouse)))
})

test('working water shows the class of sensitive terrain inside its dashed outline', () => {
  const style = earlyStyle('421', { water: 'working' })
  const landscape = style.layers.find(layer => layer.id === 'early-landscape')
  const outline = style.layers.find(layer => layer.id === 'early-landscape-uncertainty')
  const paint = createExpression(landscape.paint['fill-color']).value
  const dashed = featureFilter(outline.filter)
  const { features } = style.sources['early-landscape'].data
  const sensitive = features.filter(feature => feature.properties.uncertain)
  const evaluate = properties => paint.evaluate({ zoom: 15 }, { type: 3, properties })
  assert.ok(sensitive.length > 0)
  assert.ok(new Set(sensitive.map(({ properties }) => evaluate(properties))).size > 1)
  for (const { properties } of sensitive) {
    assert.equal(evaluate(properties), evaluate({ classification: properties.classification }))
    assert.ok(dashed.filter({ zoom: 15 }, { type: 3, properties }))
  }
})

test('dated waterways draw over ground and below structures, with translucent evidence markers', () => {
  const evaluate = (era, id, group, key) => {
    const style = earlyStyle(era, { flat: true })
    const { properties } = style.sources['early-sites'].data.features.find(feature => feature.properties.id === id)
    const layer = style.layers.find(layer => layer.id === 'early-site')
    return createExpression(layer[group][key]).value.evaluate({ zoom: 15 }, { type: 3, properties })
  }
  const order = id => evaluate('c1346', id, 'layout', 'fill-sort-key')
  assert.ok(order('medieval-rialto-west-bank') < order('medieval-grand-canal'))
  assert.ok(order('medieval-grand-canal') < order('medieval-rialto-timber-decks'))
  assert.notEqual(evaluate('c1346', 'medieval-grand-canal', 'paint', 'fill-outline-color'),
    evaluate('c1346', 'medieval-rialto-west-bank', 'paint', 'fill-outline-color'))
  const alpha = (era, id) => Color.parse(evaluate(era, id, 'paint', 'fill-color')).a
  assert.equal(alpha('c700', 'ca-foscari-reclamation'), 0.16)
  assert.equal(alpha('c700', 'ammiana-cemetery'), 0.16)
  assert.equal(alpha('c1346', 'medieval-rialto-west-bank'), 1)
  assert.equal(alpha('c1346', 'medieval-rialto-timber-decks'), 1)
})

test('medieval canal mouths share the basin color and use separate bank lines', () => {
  const passes = (layer, properties, type) => featureFilter(layer.filter)
    .filter({ zoom: 15 }, { type, properties })
  const paint = (layer, key, properties) => createExpression(layer.paint[key])
    .value.evaluate({ zoom: 15 }, { type: 3, properties })

  for (const era of ['c1200', 'c1346']) {
    for (const water of ['low', 'working', 'high']) {
      const style = earlyStyle(era, { water })
      const layer = id => style.layers.find(layer => layer.id === id)
      const landscape = style.sources['early-landscape'].data.features
      const sites = style.sources['early-sites'].data.features
      const basin = landscape.find(({ properties }) => properties.zone === 'san-marco-basin').properties
      const canal = landscape.find(({ properties }) => properties.zone === 'medieval-grand-canal').properties
      const bank = landscape.find(({ properties }) => properties.zone === 'rialto-east-bank').properties
      const color = paint(layer('early-landscape'), 'fill-color', basin)
      const ink = layer('early-landscape-ink')
      assert.ok(!passes(ink, basin, 3) && !passes(ink, canal, 3))
      assert.ok(passes(ink, bank, 3))
      for (const id of ['medieval-grand-canal', 'medieval-giudecca-channel']) {
        const { properties } = sites.find(feature => feature.properties.id === id)
        assert.ok(passes(layer('early-site'), properties, 3), id)
        assert.equal(paint(layer('early-site'), 'fill-color', properties), color, id)
        assert.equal(Color.parse(paint(layer('early-site'), 'fill-outline-color', properties)).a, 0, id)
      }
      for (const [id, kind] of [['early-landscape-waterway-banks', 'channel'], ['early-site-waterway-banks', 'water']]) {
        const { properties } = style.sources['early-waterway-banks'].data.features.find(feature =>
          feature.properties.kind === kind)
        assert.ok(passes(layer(id), properties, 2), id)
      }
    }
  }
})

test('site volumes use the supplied top and base and can show an attribute grade', () => {
  const volume = style => style.layers.find(layer => layer.type === 'fill-extrusion')
  const normal = volume(earlyStyle('c840'))
  const review = earlyStyle('c840', { grade: 'date' })
  assert.deepEqual(validateStyleMin(review), [])
  const grade = volume(review)
  const timber = { type: 3, properties: { height: 4, base: 1, date_grade: 'B' } }
  const masonry = { type: 3, properties: { height: 7, date_grade: 'C' } }
  const ground = { type: 3, properties: { kind: 'land', height: 0 } }
  const evaluate = (layer, key, feature) => createExpression(layer.paint['fill-extrusion-' + key])
    .value.evaluate({ zoom: 15 }, feature)
  const hasVolume = featureFilter(normal.filter)
  assert.ok(hasVolume.filter({ zoom: 15 }, timber))
  assert.ok(!hasVolume.filter({ zoom: 15 }, ground))
  assert.equal(evaluate(normal, 'height', timber), 4)
  assert.equal(evaluate(normal, 'base', timber), 1)
  assert.equal(evaluate(normal, 'base', masonry), 0)
  assert.equal(evaluate(grade, 'color', timber), gradeColors.B)
  assert.equal(evaluate(grade, 'color', masonry), gradeColors.C)
  assert.ok(review.sources['early-landscape'].data.features.every(({ properties }) =>
    properties.review_grade === properties.grades.date))
})

test('rendered walls follow dated materials and site evidence in plan and volume', () => {
  const cases = [
    ['c540', 'torcello-north-timber-houses', 'timber'],
    ['c540', 'torcello-port-warehouse', 'reused-roman-brick'],
    ['c840', 'ducal-castrum', 'masonry', '#817a6c'],
    ['c1200', 'ducal-basilica-west', 'altinella-brick'],
    ['c1200', 'medieval-rialto-market-early', 'timber'],
    ['c1346', 'medieval-rialto-market-late', 'gothic-brick'],
    ['c1346', 'medieval-rialto-timber-decks', 'timber'],
  ]
  for (const [eraId, id, material, displayColour = periodMaterials[material].baseColor] of cases) {
    const style = earlyStyle(eraId)
    const { properties } = style.sources['early-sites'].data.features.find(feature => feature.properties.id === id)
    for (const layer of style.layers.filter(layer => ['early-site', 'early-site-volume'].includes(layer.id))) {
      const feature = { type: 3, properties }
      assert.ok(featureFilter(layer.filter).filter({ zoom: 17 }, feature), id)
      const { value } = createExpression(layer.paint[layer.type + '-color'])
      assert.equal(value.evaluate({ zoom: 17 }, feature), displayColour, id)
    }
  }
})

test('excavated material and inferred colour are independently inspectable', () => {
  const evaluate = (eraId, grade, id, layerId = 'early-site') => {
    const style = earlyStyle(eraId, { grade })
    assert.deepEqual(validateStyleMin(style), [])
    const { properties } = style.sources['early-sites'].data.features.find(feature => feature.properties.id === id)
    const layer = style.layers.find(layer => layer.id === layerId)
    return createExpression(layer.paint[layer.type + '-color']).value.evaluate({ zoom: 17 }, { type: 3, properties })
  }
  const excavatedWalls = 'lio-piccolo-brick-courtyard'
  assert.equal(evaluate('c540', 'material', excavatedWalls), gradeColors.D)
  assert.equal(evaluate('c540', 'colour', excavatedWalls), gradeColors.C)
  assert.equal(evaluate('c540', 'roof', excavatedWalls), '#dedcd4')
  assert.equal(evaluate('421', 'roof', 'lio-piccolo-timber-building'), gradeColors.D)
  const warehouse = 'torcello-port-warehouse'
  assert.equal(evaluate('c540', 'material', warehouse, 'early-site-volume'), gradeColors.C)
  assert.equal(evaluate('c540', 'colour', warehouse, 'early-site-volume'), gradeColors.C)

  const brickFront = 'ducal-basilica-west'
  const marbleFront = 'ducal-basilica-west-marble'
  assert.equal(evaluate('c1200', 'colour', brickFront), gradeColors.C)
  assert.equal(evaluate('c1346', 'colour', marbleFront), gradeColors.B)
  assert.equal(evaluate('c1346', '', marbleFront), appearanceFor('c1346', marbleFront).colour.value)

  const canal = 'medieval-grand-canal'
  assert.equal(evaluate('c1346', 'material', canal), evaluate('c1346', '', canal))
  assert.equal(evaluate('c1346', 'colour', canal), evaluate('c1346', '', canal))
})

test('Rivoalto terrain without a roof uses the ungraded fill in roof inspection', () => {
  const style = earlyStyle('421', { grade: 'roof' })
  const fields = style.sources['early-landscape'].data.features.find(f => f.properties.id === '421-olivolo-1').properties
  assert.equal(fields.review_grade, 'N')
  const fill = style.layers.find(layer => layer.id === 'early-landscape').paint['fill-color']
  const expr = createExpression(fill, { type: 'color' })
  assert.equal(expr.result, 'success')
  assert.equal(expr.value.evaluate({ zoom: 14 }, { properties: fields }).toString(), Color.parse('#dedcd4').toString())
})

test('the northern 421 roof map distinguishes inapplicable roof subjects from unresolved ones', () => {
  const style = earlyStyle('421', { grade: 'roof' })
  const cases = [
    ['early-landscape', '421-treporti-flats-1', 'review_grade', 'N'],
    ['early-sites', 'san-francesco-north-bank-palisades', 'roof_grade', 'N'],
    ['early-sites', 'lio-piccolo-timber-building', 'roof_grade', 'D'],
  ]
  for (const [source, id, key, grade] of cases) {
    const { properties } = style.sources[source].data.features.find(feature => feature.properties.id === id)
    const layer = style.layers.find(layer => layer.source === source && layer.type === 'fill')
    const expr = createExpression(layer.paint['fill-color'], { type: 'color' })
    assert.equal(expr.result, 'success')
    assert.equal(properties[key], grade)
    assert.equal(expr.value.evaluate({ zoom: 14 }, { properties }).toString(),
      Color.parse(grade === 'N' ? '#dedcd4' : gradeColors.D).toString())
  }
})
