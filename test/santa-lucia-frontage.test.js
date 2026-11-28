import assert from 'node:assert/strict'
import { test } from 'node:test'
import { evidenceSources, featureEvidence } from '../src/city-evidence.js'
import { cityStyle } from '../src/city-style.js'
import { gradeColors } from '../src/grade-colors.js'
import { featureCard } from '../src/review-reader.js'
import { santaLucia1913Locator, santaLucia1913LocatorLayer, santaLuciaFrontageEvidence, santaLuciaFrontageId } from '../src/santa-lucia-frontage-evidence.js'

const terminus = 'atlas-transport-2'
const singley = 'santa-lucia-singley-1896'
const postcard = 'santa-lucia-postcard-1909'
const photoplan = 'santa-lucia-photoplan-1911'
const bertoja = 'santa-lucia-bertoja-1866'
const railwayPlan = 'santa-lucia-goods-plan-1926'
const archive = 'santa-lucia-old-passenger-building-archive'

test('the modeled canal elevation has its own c. 1886 evidence card', () => {
  const record = featureEvidence('c1886', santaLuciaFrontageId)
  assert.equal(record.state, 'present')
  assert.deepEqual(Object.values(record.attributes).map(({ grade }) => grade), ['C', 'D', 'D', 'D', 'C', 'C'])
  assert.deepEqual(record.attributes.appearance.sourceIds, [bertoja, singley])
  assert.ok(record.attributes.position.sourceIds.includes('c1886'))
  for (const edition of ['1846', 'c1863', '1913', '1997', 'today']) {
    assert.equal(featureEvidence(edition, santaLuciaFrontageId), undefined)
  }
  const en = featureCard('c1886', santaLuciaFrontageId, 'en')
  const it = featureCard('c1886', santaLuciaFrontageId, 'it')
  assert.match(en, /Grand Canal frontage/)
  assert.match(en, /seven wide round-headed openings/)
  assert.match(it, /Fronte sul Canal Grande/)
  assert.match(it, /sette ampie aperture a tutto sesto/)
})

test('Santa Lucia uses independent source chains for the c. 1886 and 1913 inferences', () => {
  for (const [edition, photos] of [['c1886', [bertoja, singley]], ['1913', [singley, postcard]]]) {
    const record = featureEvidence(edition, terminus)
    assert.equal(record.state, 'present')
    const plans = edition === '1913' ? [edition, photoplan] : [edition]
    assert.deepEqual(record.attributes.appearance.sourceIds, photos)
    assert.deepEqual(record.attributes.date.sourceIds, [...plans, ...photos])
    assert.deepEqual(record.attributes.position.sourceIds, plans)
    assert.deepEqual(record.attributes.footprint.sourceIds, plans)
    assert.deepEqual(Object.values(record.attributes).map(({ grade }) => grade), ['C', 'D', 'D', 'D', 'D', 'C'])
  }
  assert.match(evidenceSources[singley].publication.en, /Copyright 1896/)
  assert.match(evidenceSources[singley].depiction.en, /day of exposure is unknown/)
  assert.match(evidenceSources[postcard].publication.en, /6 October 1909/)
  assert.match(evidenceSources[postcard].depiction.it, /termine ultimo/)
  assert.match(evidenceSources[photoplan].depiction.en, /1911/)
  assert.match(evidenceSources[photoplan].rights.it, /CC BY-NC-SA 4.0/)
})

test('the existing terminus feature card gives the local scope and roof limit in both languages', () => {
  for (const edition of ['c1886', '1913']) {
    const properties = { building_id: terminus, tier: 'wall', height_grade: 'D' }
    const en = featureCard(edition, terminus, 'en', properties)
    const it = featureCard(edition, terminus, 'it', properties)
    assert.match(en, /inland block/)
    assert.match(en, /shape of the central roof/)
    assert.match(en, /elevations and the quay level remain unmeasured/)
    assert.match(it, /volume interno/)
    assert.match(it, /forma della copertura centrale/)
    assert.match(it, /quote e quella della riva restano da misurare/)
    assert.match(en, /2020684170/)
    assert.match(it, /2020684170/)
    assert.equal(en.includes('2677200584'), edition === '1913')
    assert.equal(it.includes('2677200584'), edition === '1913')
    assert.equal(en.includes('about 100 m'), edition === '1913')
    assert.equal(it.includes('circa 100 m'), edition === '1913')
    assert.equal(en.includes('https://www.conoscerevenezia.it/?p=123301'), edition === '1913')
    assert.equal(it.includes('https://www.conoscerevenezia.it/?p=123301'), edition === '1913')
  }
})

test('nearby transport proxies and adjacent editions keep their evidence records', () => {
  for (const edition of ['1846', 'c1863', '1997', 'today']) {
    assert.equal(santaLuciaFrontageEvidence(edition, terminus), undefined)
    const record = featureEvidence(edition, terminus)
    assert.equal(record.state, 'outside-edition')
    assert.equal(record.sourceIds.includes(singley), false)
  }
  for (const edition of ['c1886', '1913']) {
    assert.equal(santaLuciaFrontageEvidence(edition, 'atlas-transport-3'), undefined)
    assert.equal(featureEvidence(edition, 'atlas-transport-3').sourceIds.includes(singley), false)
  }
})

test('the registered upper trace is a line locator in the 1913 city view', () => {
  globalThis.location ??= new URL('https://example.org/')
  const style = cityStyle('1913')
  const layer = style.layers.find(({ id }) => id === santaLucia1913LocatorLayer)
  assert.equal(layer.type, 'line')
  assert.deepEqual(style.sources[layer.source].data, {
    type: 'Feature',
    properties: { id: 'santa-lucia-1913-upper-frontage' },
    geometry: { type: 'LineString', coordinates: [[12.32123349, 45.440521403], [12.321998196, 45.441232975]] },
  })
  assert.ok(layer.paint['line-dasharray'].length > 0)
  for (const [grade, expected] of [['position', 'C'], ['footprint', 'D'], ['height', 'D'], ['roof', 'D'], ['appearance', 'C'], ['date', 'C']]) {
    const graded = cityStyle('1913', { grade }).layers.find(({ id }) => id === layer.id)
    assert.equal(graded.paint['line-color'], gradeColors[expected])
  }
  const id = santaLucia1913Locator.properties.id
  for (const edition of ['c1863', 'c1886', '1997', 'today']) {
    assert.equal(cityStyle(edition).sources[layer.source], undefined)
    assert.equal(featureEvidence(edition, id), undefined)
  }
  assert.equal(cityStyle('1913', { cadastre: true }).sources[layer.source], undefined)
  assert.equal(cityStyle('1913', { tracings: true }).sources[layer.source], undefined)
})

test('the upper trace card scopes near-period observations and ground and height holds in both languages', () => {
  const id = santaLucia1913Locator.properties.id
  const record = featureEvidence('1913', id)
  assert.equal(record.state, 'present')
  assert.deepEqual(Object.values(record.attributes).map(({ grade }) => grade), ['C', 'D', 'D', 'D', 'C', 'C'])
  assert.deepEqual(record.attributes.position.sourceIds, [photoplan, railwayPlan, '1913'])
  assert.deepEqual(record.attributes.appearance.sourceIds, [postcard])
  assert.ok(record.attributes.footprint.sourceIds.includes(archive))
  assert.ok(record.attributes.height.sourceIds.includes(archive))
  assert.equal(evidenceSources[railwayPlan].record, '07_02_0015_00_0017.tif')
  assert.equal(evidenceSources[archive].record, '07_01_2425')
  for (const [locale, span, gap, rms, southwest, northeast, miss, arches, ground, level] of [
    ['en', '99.17 m', '104.62 m', '3.82 m', '4.75 m', '7.26 m', '15.97 m', 'seven large round-headed openings', 'dated, dimensioned survey', 'quay level'],
    ['it', '99,17 m', '104,62 m', '3,82 m', '4,75 m', '7,26 m', '15,97 m', 'sette grandi aperture a tutto sesto', 'rilievo quotato e datato', 'riferimento altimetrico della riva'],
  ]) {
    const card = featureCard('1913', id, locale)
    for (const fragment of [id, span, gap, rms, southwest, northeast, miss, arches, ground, level, '1926', evidenceSources[railwayPlan].url, evidenceSources[archive].url]) {
      assert.ok(card.includes(fragment), fragment)
    }
  }
})
