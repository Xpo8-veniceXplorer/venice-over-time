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
  for (const era of editions) assert.match(cityStyle(era).sources.shore.tiles[0], new RegExp(`/city/shore/${era}/`))
})

test('the shore draws above the dated ground it was baked from', () => {
  for (const era of editions) {
    const ids = cityStyle(era).layers.map(layer => layer.id)
    const edges = ids.indexOf('city-water-depth')
    for (const ground of ['city-historic-ground', 'city-raised-ground', 'city-giudecca-c1863-ground', 'city-giudecca-water']) {
      if (ids.includes(ground)) assert.ok(ids.indexOf(ground) < edges, `${era} ${ground}`)
    }
    assert.deepEqual(ids.slice(edges, edges + 3), ['city-water-depth', 'city-water-line', 'city-kerbs'])
    assert.ok(edges < ids.indexOf('city-buildings'))
  }
  const today = cityStyle('today').layers.map(layer => layer.id)
  // Decks, canopies and bridges stand over the shore; the context mask covers it outside the city.
  assert.deepEqual(today.slice(today.indexOf('city-kerbs') + 1, today.indexOf('city-buildings')),
    ['city-overhangs', 'city-present-bridges', 'lagoon-context'])
  for (const era of editions) {
    const ids = cityStyle(era).layers.map(layer => layer.id)
    assert.ok(ids.indexOf('city-kerbs') < ids.indexOf('lagoon-context'), era)
    assert.equal(cityStyle(era, { cadastre: true }).layers.some(layer => layer.id === 'city-overhangs'), false)
  }
})

test('the inspection views keep the original water, land and shoreline', () => {
  for (const era of editions) {
    for (const options of modes.slice(1)) {
      const style = cityStyle(era, options)
      const layer = (/** @type {string} */ id) => /** @type {any} */ (style.layers.find(item => item.id === id))
      assert.equal(layer('city-paper').paint['background-color'], '#c6bcab')
      if (!options.grade) {
        assert.equal(layer('city-water').paint['fill-color'], '#709b98', `${era} ${JSON.stringify(options)}`)
        if (era !== '1997') assert.equal(layer('city-water').paint['fill-outline-color'], '#637a6d')
      }
      assert.notEqual(layer('city-quays').layout?.visibility, 'none')
    }
    assert.equal(/** @type {any} */ (cityStyle(era).layers.find(item => item.id === 'city-water')).paint['fill-color'], '#5d918d')
  }
})

test('the water bands along the quays are opaque, unblurred and a few metres wide', () => {
  // Translucent or blurred offset lines draw dark wedges at every corner of the quays.
  for (const era of editions) {
    for (const id of ['city-water-depth', 'city-water-line']) {
      const layer = /** @type {any} */ (cityStyle(era).layers.find(item => item.id === id))
      assert.equal(layer.paint['line-opacity'], undefined, `${era} ${id}`)
      assert.equal(layer.paint['line-blur'], undefined, `${era} ${id}`)
      const [, , , , , maxZoom, width] = layer.paint['line-width']
      assert.equal(maxZoom, 18)
      // At zoom 18 one metre is about 4.8 pixels.
      assert.ok(width <= 5 * 4.8, `${era} ${id} ${width}`)
    }
  }
})
