import assert from 'node:assert/strict'
import test from 'node:test'
import { createExpression, featureFilter, validateStyleMin } from '@maplibre/maplibre-gl-style-spec'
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
      assert.deepEqual(Object.keys(style.sources), ['early-landscape', 'early-sites'])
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
