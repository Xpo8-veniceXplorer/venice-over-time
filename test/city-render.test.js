import assert from 'node:assert/strict'
import { test } from 'node:test'
import { validateStyleMin } from '@maplibre/maplibre-gl-style-spec'
import { cityStyle } from '../src/city-style.js'

globalThis.location ??= new URL('https://example.com')

const editions = ['1500', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']
const modes = [{}, { grade: 'appearance' }, { cadastre: true }, { tracings: true }]

test('no layer on the buildings source widens the extrusion query radius', () => {
  // A translated layer raises the source's query padding, and MapLibre then
  // returns extrusions that are not under the pointer (the 1913 Ca’ da Mosto pick).
  for (const era of editions) {
    for (const options of modes) {
      const style = cityStyle(era, options)
      assert.deepEqual(validateStyleMin(style), [])
      for (const layer of style.layers) {
        if (!('source' in layer) || layer.source !== 'buildings') continue
        const paint = /** @type {Record<string, unknown>} */ (layer.paint ?? {})
        assert.deepEqual(Object.keys(paint).filter(key => key.endsWith('-translate')), [], `${era} ${layer.id}`)
      }
    }
  }
})

test('the shore, kerbs and ground shade appear only in the normal render', () => {
  const decorative = ['city-paving', 'city-water-depth', 'city-water-line', 'city-kerbs', 'city-contact-shade']
  for (const era of editions) {
    const ids = cityStyle(era).layers.map(layer => layer.id)
    for (const id of decorative) assert.ok(ids.includes(id), `${era} ${id}`)
    assert.equal(cityStyle(era).layers.find(layer => layer.id === 'city-quays').layout?.visibility, 'none')
    for (const options of modes.slice(1)) {
      const style = cityStyle(era, options)
      assert.deepEqual(style.layers.filter(layer => decorative.includes(layer.id)), [], `${era} ${JSON.stringify(options)}`)
      assert.equal(style.sources.shore, undefined)
    }
  }
  assert.match(cityStyle('1997').sources.shore.tiles[0], /\/city\/shore-1997\//)
  assert.match(cityStyle('today').sources.shore.tiles[0], /\/city\/shore\//)
})
