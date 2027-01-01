import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createPropertyExpression, latest, validateStyleMin } from '@maplibre/maplibre-gl-style-spec'
import { cityStyle } from '../src/city-style.js'
import maplibregl from 'maplibre-gl'
import { earlyEditionIds } from '../src/early-editions.js'
import { earlyStyle } from '../src/early-style.js'
import { cityTextureSprite } from '../src/early-textures.js'
import { readFileSync } from 'node:fs'
import { cityBounds, cityModelBounds, contextLand, contextWater } from '../src/lagoon-coverage.js'
import { insideFootprint } from '../src/state.js'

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
  const decorative = ['city-ground-far', 'city-ground', 'city-water-depth', 'city-water-line', 'city-kerbs', 'city-contact-shade']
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
    assert.equal(/** @type {any} */ (cityStyle(era).layers.find(item => item.id === 'city-water')).paint['fill-color'], '#36706c')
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

test('each sprite holds the textures its editions draw, and the city paints no others', async () => {
  const held = async (/** @type {any} */ style, /** @type {string} */ suffix) => {
    // As MapLibre builds the request (load_sprite.ts): it turns `early-texture://city` into `early-texture://city/.json`.
    const url = new URL(style.sprite[0].url)
    url.pathname += suffix
    const { data } = await maplibregl.config.REGISTERED_PROTOCOLS['early-texture'](/** @type {any} */ ({ url: url.toString() }), new AbortController())
    return /** @type {Record<string, {x: number, y: number, width: number, height: number}>} */ (data)
  }
  const drawn = (/** @type {any} */ style) =>
    [...new Set([...JSON.stringify(style.layers).matchAll(/"lagoon:([a-z-]+)"/g)].map(([, name]) => name))].sort()
  for (const suffix of ['.json', '@2x.json']) {
    const shared = await held(withTextures(() => earlyStyle('421')), suffix)
    for (const era of [...editions, 'c1600']) {
      const style = withTextures(() => cityStyle(era))
      const index = await held(style, suffix)
      assert.deepEqual(Object.keys(index).sort(), drawn(style), era)
      // The city's sprite is cut from the top of the shared sheet, so each texture lies in the same place in both.
      for (const [name, place] of Object.entries(index)) assert.deepEqual(place, shared[name], `${era} ${name}`)
    }
    const early = new Set()
    for (const era of earlyEditionIds) {
      const style = withTextures(() => earlyStyle(era))
      const names = drawn(style)
      assert.ok(names.length, era)
      for (const name of names) {
        assert.ok(shared[name], `${era} ${name}`)
        early.add(name)
      }
    }
    // Every texture on the sheet is drawn by an early edition, and none lies over another.
    assert.deepEqual(Object.keys(shared).sort(), [...early].sort())
    const places = Object.entries(shared)
    for (const [i, [name, a]] of places.entries()) for (const [other, b] of places.slice(i + 1)) {
      assert.ok(a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y, `${name} ${other}`)
    }
  }
})

test('the water carries the lagoon textures in the normal render only', () => {
  const textured = (/** @type {any} */ layer) => JSON.stringify(layer.paint?.['fill-pattern'] ?? '').includes('lagoon:water')
  const ground = (/** @type {any} */ layer) => String(layer.paint?.['background-pattern'] ?? '').startsWith('lagoon:')
  for (const era of editions) {
    const style = withTextures(() => cityStyle(era))
    assert.deepEqual(validateStyleMin(style), [], era)
    assert.deepEqual(style.sprite, cityTextureSprite)
    const ids = style.layers.map(layer => layer.id)
    for (const water of ['city-water', 'city-historic-ground', 'city-giudecca-water', 'city-giudecca-c1863-ground']) {
      if (!ids.includes(water)) continue
      // Each water fill is followed by its wide and close versions of the texture.
      assert.deepEqual(ids.slice(ids.indexOf(water) + 1, ids.indexOf(water) + 3), [water + '-texture-far', water + '-texture'], era)
    }
    // The faint grain lies on the bare ground under the city's paving (test/city-ground.test.js), which the island
    // areas around the city rectangle keep.
    assert.deepEqual(style.layers.filter(ground).map(layer => layer.id), ['city-ground-texture'], era)
    assert.equal(ids.indexOf('city-ground-texture'), ids.indexOf('city-paper') + 1, era)
    assert.ok(ids.indexOf('city-ground-texture') < ids.indexOf('city-ground-far'), era)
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
      // A texture never draws at a zoom where its water is hidden.
      const water = /** @type {any} */ (style.layers.find(item => item.id === layer.id.replace(/-texture(-far)?$/, '')))
      assert.ok((layer.minzoom ?? 0) >= (water.minzoom ?? 0), layer.id)
    }
    for (const options of modes.slice(1)) {
      const inspection = withTextures(() => cityStyle(era, options))
      assert.equal(inspection.sprite, undefined, `${era} ${JSON.stringify(options)}`)
      assert.ok(!inspection.layers.some(layer => textured(layer) || ground(layer)), `${era} ${JSON.stringify(options)}`)
    }
    assert.ok(!cityStyle(era).layers.some(layer => textured(layer) || ground(layer)), era)
  }
})

test('the city model fades into the present-day context through frames over the water inside its edge', () => {
  const [west, south, east, north] = cityModelBounds
  const { data } = /** @type {any} */ (cityStyle('1500').sources['lagoon-context-fade'])
  const { features } = JSON.parse(readFileSync(new URL('../public' + data, import.meta.url), 'utf8'))
  assert.equal(features.length, 32)
  const covers = (/** @type {any} */ feature, /** @type {number[]} */ point) => feature.geometry.coordinates.some(
    (/** @type {number[][][]} */ [shell, ...holes]) => insideFootprint(point, shell) && !holes.some(hole => insideFootprint(point, hole)))
  for (const kind of ['water', 'land']) {
    const frames = features.filter((/** @type {any} */ feature) => feature.properties.kind === kind)
    assert.equal(frames.length, 16, kind)
    for (const [index, { geometry, properties }] of frames.entries()) {
      for (const [lng, lat] of geometry.coordinates.flat(2)) assert.ok(lng >= west && lng <= east && lat >= south && lat <= north)
      if (index + 1 < frames.length) assert.ok(properties.opacity > frames[index + 1].properties.opacity)
    }
    assert.ok(frames[0].properties.opacity > 0.95)
    assert.ok(frames.at(-1).properties.opacity < 0.05)
  }
  // Each point at the edge fades towards the context across it: open water at the city rectangle's west edge to
  // the muted water, Tronchetto, which that edge crosses, to the muted land. Where an island area joins the
  // rectangle, as the Vignole do at its east edge, the model goes on and nothing fades.
  const under = (/** @type {number[]} */ point) => features.filter((/** @type {any} */ feature) => covers(feature, point))
    .map((/** @type {any} */ feature) => feature.properties.kind)
  const [cityWest] = cityBounds
  assert.deepEqual(under([cityWest + 0.00002, 45.425]), ['water'])
  assert.deepEqual(under([cityWest + 0.00002, 45.4405]), ['land'])
  assert.deepEqual(under([12.37397, 45.440419]), [])
  const fade = /** @type {any} */ (cityStyle('1500').layers.find(layer => layer.id === 'lagoon-context-fade'))
  assert.deepEqual(fade.paint['fill-color'], ['match', ['get', 'kind'], 'land', contextLand, contextWater])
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
