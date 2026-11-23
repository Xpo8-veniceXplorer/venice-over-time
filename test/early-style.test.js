import assert from 'node:assert/strict'
import test from 'node:test'
import { Color, createExpression, featureFilter, validateStyleMin } from '@maplibre/maplibre-gl-style-spec'
import { earlyEditionIds } from '../src/early-editions.js'
import { earlyLandscape } from '../src/early-landscape.js'
import { earlySiteFeatures } from '../src/early-sites.js'
import { earlyStyle } from '../src/early-style.js'
import { gradeColors } from '../src/review-style.js'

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
      assert.deepEqual(style.sources['early-sites'].data, earlySiteFeatures(id, 'forlati'))
    }
    assert.deepEqual(scene.layers.filter(layer => layer.type !== 'fill-extrusion'), flat.layers)
    assert.ok(scene.layers.some(layer => layer.type === 'fill-extrusion'))
  }
})

test('changing water level and church reading replaces the corresponding evidence only', () => {
  const working = earlyStyle('c840')
  const high = earlyStyle('c840', { water: 'high' })
  const dorigo = earlyStyle('c840', { reading: 'dorigo' })
  assert.notDeepEqual(working.sources['early-landscape'].data, high.sources['early-landscape'].data)
  assert.deepEqual(high.sources['early-landscape'].data, earlyLandscape('c840', 'high'))
  assert.deepEqual(working.sources['early-sites'], high.sources['early-sites'])
  assert.deepEqual(working.sources['early-landscape'], dorigo.sources['early-landscape'])
  const ids = style => style.sources['early-sites'].data.features.map(feature => feature.properties.id)
  assert.ok(ids(working).includes('ducal-first-forlati'))
  assert.ok(!ids(working).includes('ducal-first-dorigo'))
  assert.ok(ids(dorigo).includes('ducal-first-dorigo'))
  assert.ok(!ids(dorigo).includes('ducal-first-forlati'))
  assert.ok(!ids(earlyStyle('c1200', { reading: 'dorigo' })).includes('ducal-first-dorigo'))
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
  const timber = { type: 3, properties: { height: 4, base: 1, material: 'timber', date_grade: 'B' } }
  const masonry = { type: 3, properties: { height: 7, material: 'masonry', date_grade: 'C' } }
  const ground = { type: 3, properties: { kind: 'land', height: 0 } }
  const evaluate = (layer, key, feature) => createExpression(layer.paint['fill-extrusion-' + key])
    .value.evaluate({ zoom: 15 }, feature)
  const hasVolume = featureFilter(normal.filter)
  assert.ok(hasVolume.filter({ zoom: 15 }, timber))
  assert.ok(!hasVolume.filter({ zoom: 15 }, ground))
  assert.equal(evaluate(normal, 'height', timber), 4)
  assert.equal(evaluate(normal, 'base', timber), 1)
  assert.equal(evaluate(normal, 'base', masonry), 0)
  assert.notEqual(evaluate(normal, 'color', timber), evaluate(normal, 'color', masonry))
  assert.equal(evaluate(grade, 'color', timber), gradeColors.B)
  assert.equal(evaluate(grade, 'color', masonry), gradeColors.C)
  assert.ok(review.sources['early-landscape'].data.features.every(({ properties }) =>
    properties.review_grade === properties.grades.date))
})
