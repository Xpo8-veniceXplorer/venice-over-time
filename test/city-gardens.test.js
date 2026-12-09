import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { validateStyleMin } from '@maplibre/maplibre-gl-style-spec'
import { cityStyle } from '../src/city-style.js'
import { cityGardenIds, cityGardenLayerId } from '../src/city-gardens.js'
import { evidenceEditionIds, evidenceSources, featureEvidence } from '../src/city-evidence.js'
import { featureCard } from '../src/review-reader.js'
import { gradeColors } from '../src/grade-colors.js'

globalThis.location ??= /** @type {any} */ (new URL('https://example.org'))

const gardenEras = ['1846', 'c1863', 'c1886', '1913']
const revisions = JSON.parse(readFileSync(new URL('../public/city/revisions.geojson', import.meta.url), 'utf8'))
const points = {
  'san-marco-giardinetti-reali': [[12.3383, 45.4330]],
  // The surviving garden, the filled line of the 1933 cut and a patch beyond it.
  'santa-croce-giardino-papadopoli': [[12.3207, 45.4385], [12.32005, 45.43765], [12.31955, 45.4380]],
}
// Inside the 1808 houses that 1846–1913 draw standing on and beside the line of the cut.
const houses = [[12.321308, 45.438209], [12.319477, 45.437832], [12.31947, 45.438345], [12.319742, 45.438292], [12.31985, 45.438283]]

function insideRing([x, y], ring) {
  let inside = false
  for (let i = 1; i < ring.length; i++) {
    const [ax, ay] = ring[i - 1]
    const [bx, by] = ring[i]
    if ((ay > y) !== (by > y) && x < ax + (y - ay) * (bx - ax) / (by - ay)) inside = !inside
  }
  return inside
}

test('the dated gardens draw from 1846 to 1913 in the modern map’s garden tone, and not where the modern cover shows them', () => {
  for (const era of evidenceEditionIds) {
    const style = cityStyle(era)
    assert.deepEqual(validateStyleMin(style), [], era)
    const layer = style.layers.find(item => item.id === cityGardenLayerId)
    assert.equal(Boolean(layer), gardenEras.includes(era), era)
    const present = style.layers.find(item => item.id === 'city-present-gardens')
    // 1997 and Today show the gardens through the modern garden cover instead.
    assert.equal(present.layout.visibility === 'visible', ['1997', 'today'].includes(era), era)
    if (!layer) continue
    assert.equal(layer.type, 'fill')
    assert.equal(layer.paint['fill-color'], present.paint['fill-color'])
    assert.equal(layer.paint['fill-opacity'], present.paint['fill-opacity'])
    const ids = style.layers.map(item => item.id)
    assert.ok(ids.indexOf(cityGardenLayerId) < ids.indexOf('lagoon-context'))
    assert.ok(ids.indexOf('city-raised-ground') < ids.indexOf(cityGardenLayerId))
    assert.ok(ids.indexOf(cityGardenLayerId) < ids.indexOf('city-streets'))
  }
  for (const options of [{ cadastre: true }, { tracings: true }]) {
    assert.equal(cityStyle('1846', options).sources[cityGardenLayerId], undefined)
  }
})

test('each garden covers its site and keeps off water dated to its editions', () => {
  const { features } = cityStyle('1846').sources[cityGardenLayerId].data
  assert.deepEqual(features.map(feature => feature.properties.id), cityGardenIds)
  for (const { geometry, properties } of features) {
    const [ring] = geometry.coordinates
    assert.deepEqual(ring[0], ring.at(-1))
    for (const point of points[properties.id]) assert.ok(insideRing(point, ring), `${properties.id} ${point}`)
    for (const point of houses) assert.ok(!insideRing(point, ring), `${properties.id} ${point}`)
  }
  // The 1933 cut is land in every garden edition, and the garden takes its line.
  const cut = revisions.features.find(feature => feature.properties.id === 'rio-novo-cut-before')
  assert.equal(cut.properties.kind, 'land')
  assert.ok(cut.properties.first <= 2 && cut.properties.last >= 5)
  const cutLand = point => cut.geometry.coordinates.some(([outer, ...holes]) =>
    insideRing(point, outer) && !holes.some(hole => insideRing(point, hole)))
  for (const inlet of [[12.31988, 45.43746], [12.31970, 45.43821]]) assert.ok(cutLand(inlet))
  for (const water1808 of [[12.31971, 45.43703], [12.32002, 45.43702]]) assert.ok(!cutLand(water1808))
  const basin = [12.3383, 45.4325]
  assert.ok(!features.some(({ geometry }) => insideRing(basin, geometry.coordinates[0])))
})

test('the inspector grades each garden in both languages, with no D, and only in its editions', () => {
  for (const era of evidenceEditionIds) {
    for (const id of cityGardenIds) {
      const evidence = featureEvidence(era, id)
      if (!gardenEras.includes(era)) {
        assert.equal(evidence, undefined, `${era} ${id}`)
        assert.equal(featureCard(era, id, 'en', { id }), '')
        continue
      }
      const grades = Object.fromEntries(Object.entries(evidence.attributes).map(([key, value]) => [key, value.grade]))
      assert.deepEqual(grades, { position: 'B', footprint: 'C', height: 'N', roof: 'N', appearance: 'C', date: 'B' })
      assert.ok(evidence.attributes.position.sourceIds.includes(era))
      for (const source of evidence.sourceIds) assert.ok(evidenceSources[source], source)
      for (const locale of ['en', 'it']) {
        const card = featureCard(era, id, locale, { id })
        assert.match(card, locale === 'en' ? /B · Depicted/ : /B · Raffigurato/)
        for (const source of evidence.sourceIds) assert.ok(card.includes(`href="${evidenceSources[source].url}"`), source)
      }
    }
  }
  const reali = id => featureEvidence(id, 'san-marco-giardinetti-reali').attributes.footprint.note.en
  assert.match(reali('1846'), /1857/)
  assert.match(reali('1846'), /leaves the avenue out/)
  assert.doesNotMatch(reali('1913'), /leaves the avenue out/)
  assert.match(featureEvidence('1846', 'san-marco-giardinetti-reali').attributes.position.note.en, /Palazzo e Giardin Regio in 1846/)
})

test('the inspection views colour the gardens by grade', () => {
  const layer = grade => cityStyle('1913', { grade }).layers.find(item => item.id === cityGardenLayerId)
  assert.equal(layer('position').paint['fill-color'], gradeColors.B)
  assert.equal(layer('footprint').paint['fill-color'], gradeColors.C)
  assert.equal(layer('roof').paint['fill-color'], '#dedcd4')
})
