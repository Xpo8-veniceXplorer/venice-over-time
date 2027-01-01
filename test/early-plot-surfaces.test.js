import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { createExpression, createPropertyExpression, featureFilter, latest, validateStyleMin } from '@maplibre/maplibre-gl-style-spec'
import maplibregl from 'maplibre-gl'
import { editions } from '../src/catalog.js'
import { prepareEarlyBlocks } from '../src/early-block-groups.js'
import { earlyBlockCard } from '../src/early-reader.js'
import { earlyStyle } from '../src/early-style.js'
import { earlyTextureSprite } from '../src/early-textures.js'
import { hiddenSettlement, settlementEditions, zoomLimit } from '../src/state.js'

globalThis.location ??= /** @type {any} */ (new URL('https://example.com'))

const uses = ['garden', 'vineyard', 'pen']
const surface = /^early-block-texture-(garden|vineyard|pen|plot)(-far)?$/

/** A canvas that accepts every drawing call and keeps nothing. */
class BlankCanvas {
  getContext() {
    return new Proxy({}, {
      get: (_, name) => name === 'createImageData' ? (width, height) => ({ data: new Uint8ClampedArray(width * height * 4) }) : () => {},
      set: () => true,
    })
  }
}

/** Run as in a browser with the canvas APIs the textures need. */
function withTextures(run) {
  const saved = [globalThis.OffscreenCanvas, globalThis.createImageBitmap]
  globalThis.OffscreenCanvas = /** @type {any} */ (BlankCanvas)
  globalThis.createImageBitmap = /** @type {any} */ (async () => ({}))
  try {
    return run()
  } finally {
    [globalThis.OffscreenCanvas, globalThis.createImageBitmap] = saved
  }
}

const styled = (era, options = {}) => /** @type {any} */ (withTextures(() => earlyStyle(era, options)))
/** The textures drawn over a block feature at a zoom. */
const surfacesOver = (style, properties, zoom) => style.layers
  .filter(layer => surface.test(layer.id) && zoom >= (layer.minzoom ?? 0) && zoom < (layer.maxzoom ?? 24) &&
    featureFilter(layer.filter).filter({ zoom }, { type: 3, properties }))
  .map(layer => createPropertyExpression(layer.paint['fill-pattern'], latest.paint_fill['fill-pattern'])
    .value.evaluate({ zoom }, { type: 3, properties }).name)
const plotsOf = era => JSON.parse(readFileSync(new URL(`../research/data/early-settlement-${era}.geojson`, import.meta.url), 'utf8'))
  .features.map(feature => feature.properties).filter(({ kind }) => kind === 'open-plot')

test('each garden, vineyard and pen of c. 700 to c. 1160 carries the surface of its own use alone', () => {
  const drawn = new Set()
  for (const era of settlementEditions) {
    const style = styled(era)
    assert.deepEqual(validateStyleMin(style).filter(({ message }) => /early-block/.test(message)), [], era)
    const close = zoomLimit(era, '3d')
    assert.equal(style.sources['early-blocks'].maxzoom, close, era)
    const plots = new Map(plotsOf(era).map(plot => [plot.item + plot.use, plot]))
    assert.ok(plots.size, era)
    for (const plot of plots.values()) {
      drawn.add(plot.use)
      const properties = { ...plot, marsh_at_high: false }
      assert.deepEqual(surfacesOver(style, properties, close), ['lagoon:' + plot.use], `${era} ${plot.item}`)
      assert.deepEqual(surfacesOver(style, properties, 16), ['lagoon:' + plot.use], `${era} ${plot.item}`)
      assert.deepEqual(surfacesOver(style, properties, 14), [`lagoon:${plot.use}-far`], `${era} ${plot.item}`)
    }
    // A plot without a use keeps its plain tint, and nothing but a plot takes a surface.
    assert.deepEqual(surfacesOver(style, { kind: 'open-plot' }, 16), [], era)
    assert.deepEqual(surfacesOver(style, { kind: 'roof-unit', use: 'pen' }, 16), [], era)
  }
  assert.deepEqual([...drawn].sort(), [...uses].sort())
})

test('the records explain what can be inferred from the rows, worn ground and planks in both languages', () => {
  const data = JSON.parse(readFileSync(new URL('../research/data/early-settlement-c840.geojson', import.meta.url), 'utf8'))
  prepareEarlyBlocks(data)
  for (const locale of ['en', 'it']) {
    const era = editions(locale).find(era => era.id === 'c840')
    for (const [kind, en, it] of [
      ['garden', /beds.*spacing and direction are unknown/, /aiuole.*orientamento sono ignoti/],
      ['vineyard', /rows.*spacing and direction are unknown/, /filari.*orientamento sono ignoti/],
      ['pen', /worn ground.*no count of animals/, /terreno calpestato.*Non indica il numero di animali/],
      ['landing', /number and width of the planks are illustrative/, /numero e la larghezza delle tavole sono indicativi/],
    ]) {
      const feature = data.features.find(({ properties: f }) => f.kind === kind || (f.kind === 'open-plot' && f.use === kind))
      assert.match(earlyBlockCard(feature.properties.id, era, locale), locale === 'en' ? en : it)
    }
  }
})

test('the surfaces lie over the plot tints, under the conjectural edges and houses', () => {
  for (const flat of [true, false]) {
    const ids = styled('c840', { flat }).layers.map(layer => layer.id)
    const plots = ids.indexOf('early-block-plots')
    assert.deepEqual(ids.slice(plots + 1, plots + 7), uses.flatMap(use => ['-far', ''].map(end => 'early-block-texture-' + use + end)))
    assert.equal(ids[plots + 7], flat ? 'early-block-footprint' : 'early-block-volume')
  }
})

test('high water leaves out the surface of every plot whose tint it leaves out', () => {
  for (const era of settlementEditions) {
    const plots = plotsOf(era)
    const wet = plots.find(plot => plot.marsh_at_high)
    const dry = plots.find(plot => !plot.marsh_at_high)
    assert.ok(wet && dry, era)
    for (const water of ['low', 'working', 'high']) {
      const style = styled(era, { water })
      const tint = featureFilter(style.layers.find(layer => layer.id === 'early-block-plots').filter)
      for (const plot of [wet, dry]) {
        const shown = tint.filter({ zoom: 16 }, { type: 3, properties: plot })
        assert.equal(shown, !(water === 'high' && plot === wet), `${era} ${water}`)
        assert.equal(surfacesOver(style, plot, 16).length, shown ? 1 : 0, `${era} ${water} ${plot.id}`)
      }
    }
  }
})

test('grade views, the hidden settlement, the terrain reference and browsers without canvas draw no surface', () => {
  for (const era of settlementEditions) {
    for (const options of [{ grade: 'position' }, { grade: 'appearance' }, { grade: 'material' }, { grade: 'colour' },
      { settlement: hiddenSettlement }, { terrainReference: true }]) {
      assert.ok(!styled(era, options).layers.some(layer => surface.test(layer.id)), `${era} ${JSON.stringify(options)}`)
    }
    const plain = earlyStyle(era)
    assert.ok(!plain.layers.some(layer => surface.test(layer.id)), era)
    // The tints alone still tell the three uses apart.
    const tint = createExpression(/** @type {any} */ (plain.layers.find(layer => layer.id === 'early-block-plots')).paint['fill-color']).value
    assert.equal(new Set(uses.map(use => String(tint.evaluate({ zoom: 16 }, { type: 3, properties: { use } })))).size, 3, era)
  }
})

test('the untyped plots of c. 1200 and c. 1346 keep the shared plot texture', () => {
  for (const era of ['c1200', 'c1346']) {
    const style = styled(era)
    assert.deepEqual(surfacesOver(style, { kind: 'open-plot', setting: 'outskirts' }, 16), ['lagoon:plot'], era)
    assert.deepEqual(style.layers.map(layer => layer.id).filter(id => surface.test(id)),
      ['early-block-texture-plot-far', 'early-block-texture-plot'], era)
  }
})

test('the sprite holds an image for every surface the styles name', async () => {
  const load = /** @type {any} */ (maplibregl).config.REGISTERED_PROTOCOLS['early-texture']
  const { data: index } = await withTextures(() => load({ url: earlyTextureSprite[0].url + '.json' }))
  for (const era of [...settlementEditions, 'c1200', 'c1346']) {
    for (const layer of styled(era).layers.filter(({ id }) => surface.test(id))) {
      const { name } = createPropertyExpression(layer.paint['fill-pattern'], latest.paint_fill['fill-pattern'])
        .value.evaluate({ zoom: 16 }, { type: 3, properties: {} })
      assert.ok(index[name.replace('lagoon:', '')], `${era} ${name}`)
    }
  }
})
