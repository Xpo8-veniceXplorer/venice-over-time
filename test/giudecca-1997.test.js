import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { validateStyleMin } from '@maplibre/maplibre-gl-style-spec'
import approved from '../data/giudecca-1997.json' with { type: 'json' }
import { areaReview } from '../src/area-review.js'
import { coverageFor, evidenceGrade, evidenceSources, featureEvidence } from '../src/city-evidence.js'
import { cityStyle } from '../src/city-style.js'
import { giudeccaWaterURL } from '../src/giudecca-water.js'
import { featureCard } from '../src/review-reader.js'

globalThis.location ??= new URL('https://example.com')

test('all approved Giudecca forms keep exact geometry, one edition, and bilingual evidence', () => {
  const { features } = JSON.parse(readFileSync(new URL('../public/city/giudecca-1997.geojson', import.meta.url)))
  assert.equal(features.length, 118)
  assert.equal(new Set(features.map(item => item.properties.id)).size, 118)
  assert.deepEqual(features.map(item => item.properties.id), approved.features.map(item => item.id))
  for (const [index, { id, geometry, properties: p }] of approved.features.entries()) {
    const baked = features[index]
    assert.deepEqual(baked.geometry, geometry, id)
    assert.deepEqual(baked.properties, {
      id, first: 6, last: 6, kind: 'giudecca-' + p.kind,
      ...Object.fromEntries(Object.entries(p.grades).map(([attr, grade]) => ['grade_' + attr, grade])),
    })
    assert.equal(p.heightM, null, id)
    assert.equal(p.roof, null, id)
    const record = featureEvidence('1997', id)
    assert.equal(record.note.en, p.observation, id)
    assert.ok(record.note.it, id)
    assert.equal(featureEvidence('1913', id), undefined, id)
    assert.equal(featureEvidence('today', id), undefined, id)
    assert.deepEqual(Object.fromEntries(Object.entries(record.attributes).map(([attr, { grade }]) => [attr, grade])), p.grades, id)
    for (const sourceId of record.sourceIds) {
      assert.match(evidenceSources[sourceId].url, /^https:\/\//, id)
    }
    for (const locale of ['en', 'it']) {
      const card = featureCard('1997', id, locale)
      assert.ok(card.includes(id), id)
      assert.match(card, p.geometrySources.includes('ctrn') ? /CC BY 3\.0/ : /ODbL 1\.0/, id)
      if (p.kind !== 'building') assert.ok(card.includes(locale === 'it' ? 'N · Non applicabile' : 'N · Not applicable'), id)
    }
  }
  assert.equal(evidenceGrade('1997', 'giudecca-rio-morto'), 'C')
  const review = areaReview('giudecca', '1997')
  assert.equal(review.status, 'open')
  assert.equal(review.review.independent.status, 'corrections-required')
  assert.notEqual(areaReview('giudecca', 'today').review.independent.record, review.review.independent.record)
  const coverage = coverageFor('1997', 'giudecca')
  assert.ok(approved.features.every(({ id }) => coverage.featureIds.includes(id)))
  for (const { id } of approved.features) {
    for (const source of featureEvidence('1997', id).sourceIds) assert.ok(coverage.sourceIds.includes(source), source)
  }
  for (const locale of ['en', 'it']) {
    assert.ok(coverage.gaps.some(note => note[locale].includes('66') && note[locale].includes('376')))
  }
})

test('the normal scene and grade modes use dated Giudecca base tiles and flat forms', () => {
  for (const grade of ['', 'position', 'footprint', 'height', 'roof', 'appearance', 'date']) {
    const style = cityStyle('1997', { grade })
    assert.deepEqual(validateStyleMin(style), [], grade)
    const layers = style.layers.filter(layer => layer.source === 'giudecca-surfaces')
    assert.equal(layers.length, 4)
    assert.ok(layers.every(layer => layer.type === 'fill'))
    assert.equal(style.layers.find(layer => layer.id === 'city-water').source, 'giudecca-water')
  }
  for (const [era, options] of [['1913', {}], ['today', {}], ['1997', { tracings: true }], ['1997', { cadastre: true }]]) {
    const style = cityStyle(era, options)
    assert.equal(style.sources['giudecca-water'], undefined)
    assert.equal(style.sources['giudecca-surfaces'], undefined)
    assert.equal(style.layers.find(layer => layer.id === 'city-water').source, 'venice')
  }
  const prefix = 'giudecca-water://https://example.com/releases/v1997'
  const corrected = giudeccaWaterURL(prefix + '/modern/14/8753/5866.pbf')
  assert.equal(corrected, 'https://example.com/releases/v1997/city/giudecca-1997-water/14/8753/5866.pbf')
  assert.ok(existsSync(new URL('../public' + new URL(corrected).pathname.replace('/releases/v1997', ''), import.meta.url)))
  assert.equal(giudeccaWaterURL(prefix + '/modern/14/8753/5863.pbf'),
    'https://example.com/releases/v1997/modern/14/8753/5863.pbf')
})
