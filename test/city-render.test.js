import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createPropertyExpression, latest, validateStyleMin } from '@maplibre/maplibre-gl-style-spec'
import { cityStyle } from '../src/city-style.js'
import { earlyTextureSprite } from '../src/early-textures.js'
import { cityModelBounds, contextFade } from '../src/lagoon-coverage.js'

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
    ['city-overhangs', 'city-present-bridges', 'lagoon-context', 'lagoon-context-fade'])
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

/** Build styles as a browser with the canvas APIs the textures need would. */
function withTextures(run) {
  const saved = [globalThis.OffscreenCanvas, globalThis.createImageBitmap]
  globalThis.OffscreenCanvas = /** @type {any} */ (class {})
  globalThis.createImageBitmap = async () => /** @type {any} */ ({})
  try {
    return run()
  } finally {
    [globalThis.OffscreenCanvas, globalThis.createImageBitmap] = saved
  }
}

test('the water and open ground carry the lagoon textures in the normal render only', () => {
  const textured = (/** @type {any} */ layer) => JSON.stringify(layer.paint?.['fill-pattern'] ?? '').includes('lagoon:water')
  const ground = (/** @type {any} */ layer) => String(layer.paint?.['background-pattern'] ?? '').startsWith('lagoon:')
  for (const era of editions) {
    const style = withTextures(() => cityStyle(era))
    assert.deepEqual(validateStyleMin(style), [], era)
    assert.deepEqual(style.sprite, earlyTextureSprite)
    const ids = style.layers.map(layer => layer.id)
    for (const water of ['city-water', 'city-historic-ground', 'city-giudecca-water', 'city-giudecca-c1863-ground']) {
      if (!ids.includes(water)) continue
      // Each water fill is followed by its wide and close versions of the texture.
      assert.deepEqual(ids.slice(ids.indexOf(water) + 1, ids.indexOf(water) + 3), [water + '-texture-far', water + '-texture'], era)
    }
    // The ground grain lies over the bare ground and the paved areas, under all water.
    assert.deepEqual(style.layers.filter(ground).map(layer => layer.id), ['city-ground-texture'], era)
    assert.equal(ids.indexOf('city-ground-texture'), ids.indexOf('city-paving') + 1, era)
    assert.ok(ids.indexOf('city-ground-texture') < ids.indexOf('city-water'), era)
    const patterned = style.layers.filter(textured)
    assert.ok(patterned.length >= 4, era)
    for (const layer of /** @type {any[]} */ (patterned)) {
      const pattern = createPropertyExpression(layer.paint['fill-pattern'], latest.paint_fill['fill-pattern'])
      assert.equal(pattern.result, 'success', layer.id)
      // Read per feature, so a tile packs the texture only where it draws water.
      assert.equal(/** @type {any} */ (pattern).value.kind, 'source', layer.id)
      const image = /** @type {any} */ (pattern).value.evaluate({ zoom: 14 }, { type: 3, properties: {} }).name
      assert.equal(image.endsWith('-far'), layer.maxzoom === 15, layer.id)
      assert.ok(ids.indexOf(layer.id) < ids.indexOf('lagoon-context'), layer.id)
    }
    for (const options of modes.slice(1)) {
      const inspection = withTextures(() => cityStyle(era, options))
      assert.equal(inspection.sprite, undefined, `${era} ${JSON.stringify(options)}`)
      assert.ok(!inspection.layers.some(layer => textured(layer) || ground(layer)), `${era} ${JSON.stringify(options)}`)
    }
    assert.ok(!cityStyle(era).layers.some(layer => textured(layer) || ground(layer)), era)
  }
})

test('the city model fades into the present-day context through frames inside its edge', () => {
  const [west, south, east, north] = cityModelBounds
  const { features } = contextFade()
  const outer = features[0].geometry.coordinates[0]
  assert.deepEqual(new Set(outer.map(String)), new Set([[west, south], [west, north], [east, south], [east, north]].map(String)))
  for (const [index, { geometry, properties }] of features.entries()) {
    for (const [lng, lat] of geometry.coordinates.flat()) {
      assert.ok(lng >= west && lng <= east && lat >= south && lat <= north)
    }
    // Each frame's hole is the next frame's outline, so the frames neither overlap nor leave a gap.
    if (index + 1 < features.length) {
      assert.deepEqual([...geometry.coordinates[1]].reverse(), features[index + 1].geometry.coordinates[0])
      assert.ok(properties.opacity > features[index + 1].properties.opacity)
    }
  }
  assert.ok(features[0].properties.opacity > 0.95)
  assert.ok(features.at(-1).properties.opacity < 0.05)
  for (const era of editions) {
    const ids = cityStyle(era).layers.map(layer => layer.id)
    assert.equal(ids.indexOf('lagoon-context-fade'), ids.indexOf('lagoon-context') + 1, era)
    for (const options of modes.slice(1)) {
      const style = cityStyle(era, options)
      assert.equal(style.sources['lagoon-context-fade'], undefined, `${era} ${JSON.stringify(options)}`)
      assert.ok(!style.layers.some(layer => layer.id === 'lagoon-context-fade'), `${era} ${JSON.stringify(options)}`)
    }
  }
})
