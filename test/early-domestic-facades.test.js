import assert from 'node:assert/strict'
import test from 'node:test'
import { createPropertyExpression, latest, validateStyleMin } from '@maplibre/maplibre-gl-style-spec'
import { earlyDomesticGroups } from '../src/early-domestic-facades.js'
import { domesticFacadeFor, domesticIdsFor } from '../src/domestic-facades.js'
import { cityStyle } from '../src/city-style.js'
import { featureCard } from '../src/review-reader.js'

globalThis.location ??= new URL('https://example.org')
const colourProperty = latest['paint_fill-extrusion']['fill-extrusion-color']
const tileWall = {
  building_id: 'osm-20901570-46c4b63645867ef4',
  building_lon: 12.324998, building_lat: 45.444169,
  tier: 'wall', base: 0, height: 11, first: 0, last: 6,
  height_source: 'atlas-modern-massing',
}

function wallColour(edition) {
  const style = cityStyle(edition)
  assert.deepEqual(validateStyleMin(style), [])
  const wallLayer = style.layers.find(layer => layer.id === 'city-buildings')
  const expression = createPropertyExpression(wallLayer.paint['fill-extrusion-color'], colourProperty)
  assert.equal(expression.result, 'success')
  return properties => expression.value.evaluate({ zoom: 16 }, { properties }).toString()
}

test('early cohort paint, façade and bilingual card share the selected stock identity', () => {
  const facade = domesticFacadeFor('1500', tileWall)
  assert.equal(facade.variant, 'block')
  assert.equal(facade.appearance.wall.grade, 'C')
  assert.equal(facade.appearance.colour.grade, 'C')
  assert.equal(facade.appearance.trim, undefined)
  assert.ok(domesticIdsFor('1500').includes(tileWall.building_id))
  assert.equal(wallColour('1500')(tileWall), 'rgba(185,134,119,1)')
  for (const [locale, grade, title] of [
    ['en', 'C · Inferred', 'Upstream bank of the Cannaregio canal'],
    ['it', 'C · Inferito', 'Sponda a monte del ponte di Cannaregio'],
  ]) {
    const card = featureCard('1500', 'ordinary-building', locale, tileWall)
    assert.ok(card.includes(title))
    assert.ok(card.includes(grade))
    assert.match(card, /clevelandart\.org\/art\/1949\.565/)
  }
})

test('early cohorts respect stock dates, later walls, review records and the Rialto pilot', () => {
  const color = wallColour('1500')
  const fallback = color({ ...tileWall, building_id: 'osm-unlisted' })
  for (const changes of [
    { first: 1 }, { first: 0.5 }, { last: -1 }, { last: 6.5 }, { tier: 'roof' },
    { base: 1 }, { height: 24.1 }, { height_source: 'regional-review' }, { ordinary_review: true },
    { building_lon: 12.336, building_lat: 45.438 },
  ]) {
    const properties = { ...tileWall, ...changes }
    assert.equal(domesticFacadeFor('1500', properties)?.appearance, undefined)
    assert.notEqual(color(properties), 'rgba(185,134,119,1)')
  }
  assert.equal(color({ ...tileWall, tier: 'roof' }), fallback)
  assert.equal(domesticFacadeFor('c1729', tileWall)?.appearance, undefined)
  assert.equal(wallColour('c1729')(tileWall), wallColour('c1729')({ ...tileWall, building_id: 'osm-unlisted' }))
  assert.ok(!earlyDomesticGroups.some(({ edition }) => edition === '1846'))
  assert.doesNotMatch(featureCard('1846', 'ordinary-building', 'en', tileWall), /Upstream bank of the Cannaregio canal/)
})
