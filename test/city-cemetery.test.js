import assert from 'node:assert/strict'
import test from 'node:test'
import { featureFilter, validateStyleMin } from '@maplibre/maplibre-gl-style-spec'
import { cityStyle } from '../src/city-style.js'
import { evidenceEditionIds } from '../src/city-evidence.js'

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
