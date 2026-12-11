import assert from 'node:assert/strict'
import test from 'node:test'
import { featureFilter, validateStyleMin } from '@maplibre/maplibre-gl-style-spec'
import { cityStyle } from '../src/city-style.js'
import { cityCemeteryEvidence, cityCemeteryId, cityCemeteryLayerId } from '../src/city-cemetery.js'
import { evidenceEditionIds, evidenceSources, featureEvidence } from '../src/city-evidence.js'
import { featureCard } from '../src/review-reader.js'
import { gradeColors } from '../src/grade-colors.js'

globalThis.location ??= /** @type {any} */ (new URL('https://example.org'))

test('1997 and Today colour the modern map’s cemetery land, under its lawns and gardens', () => {
  for (const era of evidenceEditionIds) {
    const style = cityStyle(era)
    assert.deepEqual(validateStyleMin(style), [], era)
    const layer = style.layers.find(item => item.id === 'city-present-cemetery')
    assert.equal(layer.source, 'venice')
    assert.equal(layer['source-layer'], 'landuse')
    assert.equal(layer.layout.visibility === 'visible', ['1997', 'today'].includes(era), era)
    const ids = style.layers.map(item => item.id)
    assert.ok(ids.indexOf('city-water') < ids.indexOf('city-present-cemetery'), era)
    assert.ok(ids.indexOf('city-present-cemetery') < ids.indexOf('city-present-gardens'), era)
  }
  const { filter } = cityStyle('today').layers.find(item => item.id === 'city-present-cemetery')
  const draws = featureFilter(filter)
  assert.equal(draws.filter({ zoom: 16 }, { type: 3, properties: { class: 'cemetery' } }), true)
  for (const other of ['residential', 'grass', 'park']) {
    assert.equal(draws.filter({ zoom: 16 }, { type: 3, properties: { class: other } }), false, other)
  }
})

const cemeteryEras = ['1846', 'c1863', 'c1886', '1913']

function insideRing([x, y], ring) {
  let inside = false
  for (let i = 1; i < ring.length; i++) {
    const [ax, ay] = ring[i - 1]
    const [bx, by] = ring[i]
    if ((ay > y) !== (by > y) && x < ax + (y - ay) * (bx - ax) / (by - ay)) inside = !inside
  }
  return inside
}

test('the dated cemetery draws from 1846 to 1913 in the modern cemetery tone, between the dated ground and the streets', () => {
  for (const era of evidenceEditionIds) {
    const style = cityStyle(era)
    assert.deepEqual(validateStyleMin(style), [], era)
    const layer = style.layers.find(item => item.id === cityCemeteryLayerId)
    assert.equal(Boolean(layer), cemeteryEras.includes(era), era)
    if (!layer) continue
    const present = style.layers.find(item => item.id === 'city-present-cemetery')
    assert.equal(layer.paint['fill-color'], present.paint['fill-color'])
    const ids = style.layers.map(item => item.id)
    assert.ok(ids.indexOf('city-raised-ground') < ids.indexOf(cityCemeteryLayerId), era)
    assert.ok(ids.indexOf(cityCemeteryLayerId) < ids.indexOf('city-streets'), era)
    assert.ok(ids.indexOf(cityCemeteryLayerId) < ids.indexOf('lagoon-context'), era)
  }
  for (const options of [{ cadastre: true }, { tracings: true }]) {
    assert.equal(cityStyle('1913', options).sources[cityCemeteryLayerId], undefined)
  }
})

test('the cemetery covers the 1913 fields and leaves out the monastery, the later strip and the lagoon', () => {
  const { geometry, properties } = cityStyle('1846').sources[cityCemeteryLayerId].data
  assert.equal(properties.id, cityCemeteryId)
  const [ring] = geometry.coordinates
  assert.deepEqual(ring[0], ring.at(-1))
  // Fields on either side of the central semicircular path, and in the south-east annex.
  for (const field of [[12.3458, 45.4468], [12.3472, 45.4462], [12.3474, 45.4455]]) assert.ok(insideRing(field, ring), String(field))
  // The church of San Michele, the cloister, the reclaimed south-west strip, and the lagoon toward the Fondamente Nove.
  for (const outside of [[12.347029, 45.449101], [12.347107, 45.448845], [12.3441, 45.4458], [12.3440, 45.4470]]) {
    assert.ok(!insideRing(outside, ring), String(outside))
  }
})

test('the inspector grades the cemetery in both languages, with no D, and only in its editions', () => {
  for (const era of evidenceEditionIds) {
    const evidence = featureEvidence(era, cityCemeteryId)
    if (!cemeteryEras.includes(era)) {
      assert.equal(evidence, undefined, era)
      assert.equal(featureCard(era, cityCemeteryId, 'en', { id: cityCemeteryId }), '')
      continue
    }
    const grades = Object.fromEntries(Object.entries(evidence.attributes).map(([key, value]) => [key, value.grade]))
    // Only the 1913 plan reaches the island, so only 1913 places and dates the cemetery from its own edition's plan.
    const plan = era === '1913' ? 'B' : 'C'
    assert.deepEqual(grades, { position: plan, footprint: 'C', height: 'N', roof: 'N', appearance: 'C', date: plan }, era)
    assert.ok(evidence.attributes.position.sourceIds.includes('1913'), era)
    for (const source of evidence.sourceIds) assert.ok(evidenceSources[source], source)
    for (const locale of ['en', 'it']) {
      const card = featureCard(era, cityCemeteryId, locale, { id: cityCemeteryId })
      assert.match(card, /Cimitero di San Michele/)
      for (const source of evidence.sourceIds) assert.ok(card.includes(`href="${evidenceSources[source].url}"`), source)
    }
  }
  assert.match(featureEvidence('c1886', cityCemeteryId).attributes.position.note.en, /c\. 1886 sheet draws open lagoon/)
  assert.match(featureEvidence('1846', cityCemeteryId).attributes.date.note.en, /1835 and 1839/)
  // A lookup without the cemetery's id never falls through to its card.
  for (const era of cemeteryEras) assert.equal(cityCemeteryEvidence(era, undefined), undefined, era)
})

test('the inspection views colour the cemetery by grade', () => {
  const layer = (era, grade) => cityStyle(era, { grade }).layers.find(item => item.id === cityCemeteryLayerId)
  assert.equal(layer('1913', 'position').paint['fill-color'], gradeColors.B)
  assert.equal(layer('1846', 'position').paint['fill-color'], gradeColors.C)
  assert.equal(layer('1913', 'roof').paint['fill-color'], '#dedcd4')
})
