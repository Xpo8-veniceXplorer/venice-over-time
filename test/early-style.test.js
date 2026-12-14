import assert from 'node:assert/strict'
import test from 'node:test'
import { Color, createExpression, createPropertyExpression, featureFilter, latest, validateStyleMin } from '@maplibre/maplibre-gl-style-spec'
import { editions, placeForEra } from '../src/catalog.js'
import { earlyEditionIds } from '../src/early-editions.js'
import { earlyFeatureCard, earlyLandscapeCard, earlyStory } from '../src/early-reader.js'
import { earlyLandscape } from '../src/early-landscape.js'
import { earlySiteFeatures, earlySiteRecord, santaCroceGround, santaCroceHousing, torcelloHouses } from '../src/early-sites.js'
import { earlyStyle, saltPanZones } from '../src/early-style.js'
import { cityStyle } from '../src/city-style.js'
import { earlyTextureSprite } from '../src/early-textures.js'
import { gradeColors } from '../src/grade-colors.js'
import { appearanceFor, periodMaterials } from '../src/period-materials.js'
import { torcelloHouseReading } from '../src/state.js'

globalThis.location ??= /** @type {any} */ (new URL('https://example.com'))

/** Build styles as a browser with the canvas APIs the textures need would. */
function withTextures(run) {
  const saved = [globalThis.OffscreenCanvas, globalThis.createImageBitmap]
  globalThis.OffscreenCanvas = class {}
  globalThis.createImageBitmap = async () => ({})
  try {
    return run()
  } finally {
    [globalThis.OffscreenCanvas, globalThis.createImageBitmap] = saved
  }
}

test('textures load as one version per zoom range, and only where the browser can draw them', () => {
  for (const id of earlyEditionIds) {
    const style = withTextures(() => earlyStyle(id))
    assert.deepEqual(style.sprite, earlyTextureSprite)
    const lagoon = (/** @type {any} */ layer) => String(layer.paint?.['fill-pattern'] ?? '').startsWith('lagoon:') ||
      JSON.stringify(layer.paint?.['fill-pattern'] ?? '').includes('lagoon:')
    const patterned = style.layers.filter(lagoon)
    assert.ok(patterned.length, id)
    for (const layer of patterned) {
      // A zoom-dependent pattern would pack the close and wide versions into the same tile,
      // and a constant one would be packed into every tile, so it must read the feature.
      const pattern = createPropertyExpression(layer.paint['fill-pattern'], latest.paint_fill['fill-pattern'])
      assert.equal(pattern.result, 'success', layer.id)
      assert.equal(pattern.value.kind, 'source', layer.id)
      const image = pattern.value.evaluate({ zoom: 14 }, { type: 3, properties: {} }).name
      assert.ok((layer.maxzoom === 15) !== (layer.minzoom === 15), layer.id)
      assert.equal(image.endsWith('-far'), layer.maxzoom === 15, layer.id)
    }
    const plain = earlyStyle(id)
    assert.equal(plain.sprite, undefined)
    assert.ok(!plain.layers.some(lagoon), id)
  }
})

test('the medieval city’s open ground reads at street scale, with planted ground where records name it', () => {
  const image = (layer, properties) => createPropertyExpression(layer.paint['fill-pattern'], latest.paint_fill['fill-pattern'])
    .value.evaluate({ zoom: 16 }, { type: 3, properties }).name
  const passes = (layer, properties) => featureFilter(layer.filter).filter({ zoom: 16 }, { type: 3, properties })
  for (const era of ['c1200', 'c1346']) {
    const style = withTextures(() => earlyStyle(era))
    const layer = id => style.layers.find(item => item.id === id)
    const site = id => style.sources['early-sites'].data.features.find(feature => feature.properties.id === id).properties
    assert.equal(image(layer('early-texture-ground'), {}), 'lagoon:ground', era)
    assert.equal(layer('early-texture-settled'), undefined, era)
    const garden = site('medieval-san-giorgio-monastic-ground')
    const market = site('medieval-rialto-market-open')
    assert.ok(passes(layer('early-site-texture-plot'), garden) && !passes(layer('early-site-texture-ground'), garden), era)
    assert.ok(passes(layer('early-site-texture-ground'), market) && !passes(layer('early-site-texture-plot'), market), era)
    assert.ok(passes(layer('early-block-texture-plot'), { kind: 'open-plot' }), era)
    assert.ok(!passes(layer('early-block-texture-plot'), { kind: 'roof-unit' }), era)
    // Over the plot tint and under the houses.
    const ids = style.layers.map(item => item.id)
    assert.ok(ids.indexOf('early-block-plots') < ids.indexOf('early-block-texture-plot-far'), era)
    assert.ok(ids.indexOf('early-block-texture-plot') < ids.indexOf('early-block-volume'), era)
  }
  for (const era of ['421', 'c540', 'c700', 'c840']) {
    const ids = withTextures(() => earlyStyle(era)).layers.map(layer => layer.id)
    assert.ok(ids.includes('early-texture-settled'), era)
    assert.ok(!ids.some(id => /texture-(ground|plot)/.test(id)), era)
  }
  // The 1500 terrain reference keeps the settled texture.
  const reference = withTextures(() => earlyStyle('c1346', { terrainReference: true })).layers.map(layer => layer.id)
  assert.ok(reference.includes('early-texture-settled') && !reference.some(id => /texture-(ground|plot)/.test(id)))
})

test('the medieval city meets the water at built banks while lagoon shores stay soft', () => {
  const passes = (layer, properties) => featureFilter(layer.filter).filter({ zoom: 16 }, { type: 3, properties })
  for (const era of ['c1200', 'c1346']) {
    const style = withTextures(() => earlyStyle(era))
    const layer = id => style.layers.find(item => item.id === id)
    const zone = name => style.sources['early-landscape'].data.features.find(({ properties }) => properties.zone === name).properties
    const city = [zone('rivoalto-south'), style.sources['early-landscape'].data.features
      .find(({ properties }) => properties.zone.startsWith('built-ground-') && properties.classification === 'land').properties]
    const torcello = zone('torcello-cathedral-ground')
    for (const properties of city) {
      assert.ok(passes(layer('early-quay-edge'), properties), `${era} ${properties.zone}`)
      for (const id of ['early-shallows-0', 'early-shallows-5', 'early-ground-fade', 'early-landscape-ink']) {
        assert.ok(!passes(layer(id), properties), `${era} ${id} ${properties.zone}`)
      }
      // The ground itself still draws.
      assert.ok(passes(layer('early-ground'), properties), `${era} ${properties.zone}`)
    }
    const lagoonMarsh = style.sources['early-landscape'].data.features.find(({ properties }) =>
      properties.classification === 'marsh' && !properties.zone.startsWith('built-ground-') && properties.zone !== 'rivoalto-flats').properties
    for (const properties of [torcello, lagoonMarsh]) {
      assert.ok(!passes(layer('early-quay-edge'), properties), `${era} ${properties.zone}`)
      assert.ok(passes(layer('early-shallows-0'), properties) && passes(layer('early-ground-fade'), properties), `${era} ${properties.zone}`)
    }
    // At working water the Rivoalto flats lie submerged beside the banks: they keep their shallows towards
    // open water but no longer fade over the built ground, and the bank shade shows over them.
    const flats = zone('rivoalto-flats')
    assert.equal(flats.classification, 'mudflat', era)
    assert.ok(passes(layer('early-shallows-0'), flats) && !passes(layer('early-ground-fade'), flats), era)
    assert.ok(!passes(layer('early-quay-mask'), flats), era)
    // The bank shade draws over the ground, and the dry ground over its landward half.
    for (const properties of [...city, torcello, lagoonMarsh]) assert.ok(passes(layer('early-quay-mask'), properties), properties.zone)
    const ids = style.layers.map(item => item.id)
    assert.ok(ids.indexOf('early-ground') < ids.indexOf('early-quay-edge'), era)
    assert.equal(ids.indexOf('early-quay-mask'), ids.indexOf('early-quay-edge') + 1, era)
    assert.ok(ids.indexOf('early-quay-mask') < ids.indexOf('early-texture-ground-far'), era)
    // Inspection views keep their ink on the city and draw no bank shade.
    const review = earlyStyle(era, { grade: 'position' })
    assert.ok(passes(review.layers.find(item => item.id === 'early-landscape-ink'), city[0]), era)
    assert.ok(!review.layers.some(item => item.id.startsWith('early-quay-')), era)
    // Faded out zoomed out, where its minimum width would exceed the ground it edges.
    const opacity = createExpression(layer('early-quay-edge').paint['line-opacity']).value
    assert.equal(opacity.evaluate({ zoom: 13 }), 0)
    assert.equal(opacity.evaluate({ zoom: 15 }), 1)
  }
  for (const era of ['421', 'c540', 'c700', 'c840']) {
    assert.ok(!withTextures(() => earlyStyle(era)).layers.some(layer => layer.id === 'early-quay-edge'), era)
  }
  assert.ok(!earlyStyle('c1346', { terrainReference: true }).layers.some(layer => layer.id === 'early-quay-edge'))
})

test('evidence markers glow on the open lagoon but stay faint dashed outlines inside the medieval city', () => {
  const passes = (layer, properties) => featureFilter(layer.filter).filter({ zoom: 16 }, { type: 3, properties })
  const outline = (layer, properties) => createExpression(layer.paint['fill-outline-color']).value
    .evaluate({ zoom: 16 }, { type: 3, properties })
  const style = withTextures(() => earlyStyle('c1346'))
  const layer = id => style.layers.find(item => item.id === id)
  const site = id => style.sources['early-sites'].data.features.find(feature => feature.properties.id === id).properties
  const city = site('medieval-zanipolo-gothic-works')
  for (const lagoon of [site('ammiana-benedictine-site'), site('medieval-murano-furnace-workshops'), site('medieval-sant-elena-site')]) {
    assert.ok(passes(layer('early-site-marker-halo'), lagoon) && passes(layer('early-site-marker-edge'), lagoon), lagoon.id)
    assert.ok(!passes(layer('early-site-marker-edge-city'), lagoon), lagoon.id)
    assert.ok(Color.parse(outline(layer('early-site'), lagoon)).a > 0, lagoon.id)
  }
  assert.ok(!passes(layer('early-site-marker-halo'), city) && !passes(layer('early-site-marker-edge'), city))
  assert.ok(passes(layer('early-site-marker-edge-city'), city))
  assert.deepEqual(layer('early-site-marker-edge-city').paint['line-dasharray'], [3, 2])
  // No solid fill outline under the dashes.
  assert.equal(Color.parse(outline(layer('early-site'), city)).a, 0)
  // Earlier editions and inspection views draw no dashed city edge, and inspection views keep the solid fill outline.
  for (const other of [withTextures(() => earlyStyle('c700')), earlyStyle('c1346', { grade: 'position' })]) {
    assert.ok(!other.layers.some(item => item.id === 'early-site-marker-edge-city'))
  }
  const review = earlyStyle('c1346', { grade: 'position' })
  assert.ok(Color.parse(outline(review.layers.find(item => item.id === 'early-site'), city)).a > 0)
})

test('zoomed out over the whole lagoon, shores stay soft and ground keeps its texture; close up they stay in metres', () => {
  const style = withTextures(() => earlyStyle('c1200'))
  const paint = (id, key) => createExpression(style.layers.find(layer => layer.id === id).paint[key]).value
  const at = (id, key, zoom, properties = {}) => paint(id, key).evaluate({ zoom }, { type: 3, properties })
  // About the zoom at which the lagoon fills a laptop screen.
  const far = 12
  assert.ok(at('early-shallows-0', 'line-width', far) >= 16)
  assert.ok(at('early-ground-fade', 'line-width', far) >= 10)
  assert.ok(at('early-ground-fade', 'line-blur', far) >= 10)
  assert.equal(at('early-landscape-ink', 'line-opacity', far, { kind: 'marsh' }), 0)
  assert.equal(at('early-texture-marsh-far', 'fill-opacity', far), 0.85)
  // Close up the widths are world-scaled: 120 m of shallows at working water and a 26 m ground fade.
  const pixels = (metres, zoom) => metres * 2 ** zoom / 54900
  for (const zoom of [15, 16]) {
    assert.ok(Math.abs(at('early-shallows-0', 'line-width', zoom) - pixels(120, zoom)) < 0.01, `${zoom}`)
    assert.ok(Math.abs(at('early-ground-fade', 'line-width', zoom) - pixels(26, zoom)) < 0.01, `${zoom}`)
  }
  assert.equal(at('early-landscape-ink', 'line-opacity', 16, { kind: 'marsh' }), 0.22)
})

test('all early editions load only landscape, dated sites and block groups in both views', () => {
  for (const id of earlyEditionIds) {
    const scene = withTextures(() => earlyStyle(id))
    const flat = withTextures(() => earlyStyle(id, { flat: true }))
    const medieval = ['c1200', 'c1346'].includes(id)
    // c. 700, c. 840, c. 1000, c. 1100 and c. 1120 load their conjectural houses into the block source.
    const blocks = medieval || ['c700', 'c840', 'c1000', 'c1050', 'c1100', 'c1120', 'c1160'].includes(id)
    for (const style of [scene, flat]) {
      assert.deepEqual(validateStyleMin(style), [], id)
      assert.deepEqual(Object.keys(style.sources), ['early-landscape',
        ...(medieval ? ['early-waterway-banks'] : []), 'early-sites', ...(blocks ? ['early-blocks'] : [])])
      // The block groups load after the style. See attachEarlyBlocks.
      if (blocks) assert.deepEqual(style.sources['early-blocks'].data, { type: 'FeatureCollection', features: [] })
      assert.equal(style.layers[0].id, 'early-water')
      // Only the locally generated texture sprite; no basemap sprite or glyphs load.
      assert.deepEqual(style.sprite, earlyTextureSprite)
      assert.equal(style.glyphs, undefined)
      assert.deepEqual(style.sources['early-landscape'].data, earlyLandscape(id))
      const sites = style.sources['early-sites'].data.features
      const original = earlySiteFeatures(id, undefined, '').features
      assert.equal(sites.length, original.length)
      for (const [index, feature] of original.entries()) {
        assert.deepEqual(sites[index].geometry, feature.geometry)
        for (const [key, value] of Object.entries(feature.properties)) {
          assert.deepEqual(sites[index].properties[key], value, key)
        }
      }
    }
    // From above, the flat view draws each house as its roof covering, a conjectural one with a dashed edge.
    assert.deepEqual(scene.layers.filter(layer => layer.type !== 'fill-extrusion'),
      flat.layers.filter(layer => !['early-block-footprint', 'early-block-conjectural-edge'].includes(layer.id)))
    assert.equal(flat.layers.some(layer => layer.id === 'early-block-footprint'), blocks)
    assert.equal(flat.layers.some(layer => layer.id === 'early-block-conjectural-edge'), blocks && !medieval)
    assert.equal(scene.layers.some(layer => layer.id === 'early-block-volume'), blocks)
    assert.ok(scene.layers.some(layer => layer.type === 'fill-extrusion'))
  }
})

test('changing water level and church reading replaces the corresponding evidence only', () => {
  const working = earlyStyle('c840')
  const high = earlyStyle('c840', { water: 'high' })
  const forlati = earlyStyle('c840', { reading: 'forlati' })
  assert.notDeepEqual(working.sources['early-landscape'].data, high.sources['early-landscape'].data)
  assert.deepEqual(high.sources['early-landscape'].data, earlyLandscape('c840', 'high'))
  assert.deepEqual(working.sources['early-sites'], high.sources['early-sites'])
  assert.deepEqual(working.sources['early-landscape'], forlati.sources['early-landscape'])
  const ids = style => style.sources['early-sites'].data.features.map(feature => feature.properties.id)
  assert.ok(ids(working).includes('ducal-first-dorigo'))
  assert.ok(!ids(working).includes('ducal-first-forlati'))
  assert.ok(ids(forlati).includes('ducal-first-forlati'))
  assert.ok(!ids(forlati).includes('ducal-first-dorigo'))
  assert.ok(!ids(earlyStyle('c1200', { reading: 'dorigo' })).includes('ducal-first-dorigo'))
})

test('the Altinum hall uses its footprint in plan and its member mesh in 3D', () => {
  const style = earlyStyle('c540')
  const { features } = style.sources['early-sites'].data
  const hall = features.find(({ properties }) => properties.id === 'altinum-episcopal-church')
  const warehouse = features.find(({ properties }) => properties.id === 'torcello-port-warehouse')
  const filter = layer => featureFilter(style.layers.find(({ id }) => id === layer).filter).filter
  const polygon = feature => ({ type: 3, properties: feature.properties })
  assert.equal(hall.properties.wall_colour, '#8b8277')
  assert.ok(filter('early-site')({ zoom: 19 }, polygon(hall)))
  assert.ok(!filter('early-site-volume')({ zoom: 19 }, polygon(hall)))
  assert.ok(filter('early-site-volume')({ zoom: 19 }, polygon(warehouse)))
})

test('working water shows the class of sensitive terrain, and the inspection views outline it with dashes', () => {
  const style = earlyStyle('421', { water: 'working' })
  const landscape = style.layers.find(layer => layer.id === 'early-landscape')
  const paint = createExpression(landscape.paint['fill-color']).value
  const { features } = style.sources['early-landscape'].data
  const sensitive = features.filter(feature => feature.properties.uncertain)
  const evaluate = properties => paint.evaluate({ zoom: 15 }, { type: 3, properties })
  assert.ok(sensitive.length > 0)
  assert.ok(new Set(sensitive.map(({ properties }) => evaluate(properties))).size > 1)
  for (const { properties } of sensitive) {
    assert.equal(evaluate(properties), evaluate({ classification: properties.classification }))
  }
  // The ordinary scene draws no dashes. The inspection views and the terrain reference do.
  const outline = style => style.layers.find(layer => layer.id === 'early-landscape-uncertainty')
  for (const id of earlyEditionIds) assert.equal(outline(earlyStyle(id)), undefined, id)
  for (const dashedStyle of [earlyStyle('421', { grade: 'position' }), earlyStyle('c1200', { terrainReference: true })]) {
    const dashed = featureFilter(outline(dashedStyle).filter)
    const cells = dashedStyle.sources['early-landscape'].data.features
    for (const { properties } of cells) {
      assert.equal(dashed.filter({ zoom: 15 }, { type: 3, properties }), properties.uncertain === true, properties.id)
    }
  }
})

test('dated waterways draw over ground and below structures, with translucent evidence markers', () => {
  const evaluate = (era, id, group, key) => {
    const style = earlyStyle(era, { flat: true })
    const { properties } = style.sources['early-sites'].data.features.find(feature => feature.properties.id === id)
    const layer = style.layers.find(layer => layer.id === 'early-site')
    return createExpression(layer[group][key]).value.evaluate({ zoom: 15 }, { type: 3, properties })
  }
  const order = id => evaluate('c1346', id, 'layout', 'fill-sort-key')
  assert.ok(order('medieval-rialto-west-bank') < order('medieval-grand-canal'))
  assert.ok(order('medieval-grand-canal') < order('medieval-rialto-timber-decks'))
  assert.notEqual(evaluate('c1346', 'medieval-grand-canal', 'paint', 'fill-outline-color'),
    evaluate('c1346', 'medieval-rialto-west-bank', 'paint', 'fill-outline-color'))
  const alpha = (era, id) => Color.parse(evaluate(era, id, 'paint', 'fill-color')).a
  assert.equal(alpha('c700', 'ca-foscari-reclamation'), 0.16)
  assert.equal(alpha('c700', 'ammiana-cemetery'), 0.16)
  assert.equal(alpha('c1346', 'medieval-rialto-west-bank'), 1)
  assert.equal(alpha('c1346', 'medieval-rialto-timber-decks'), 1)
})

test('medieval canal mouths share the basin color and use separate bank lines', () => {
  const passes = (layer, properties, type) => featureFilter(layer.filter)
    .filter({ zoom: 15 }, { type, properties })
  const paint = (layer, key, properties) => createExpression(layer.paint[key])
    .value.evaluate({ zoom: 15 }, { type: 3, properties })

  for (const era of ['c1200', 'c1346']) {
    for (const water of ['low', 'working', 'high']) {
      const style = withTextures(() => earlyStyle(era, { water }))
      const layer = id => style.layers.find(layer => layer.id === id)
      const landscape = style.sources['early-landscape'].data.features
      const sites = style.sources['early-sites'].data.features
      const basin = landscape.find(({ properties }) => properties.zone === 'san-marco-basin').properties
      const canal = landscape.find(({ properties }) => properties.zone === 'medieval-grand-canal').properties
      const giudecca = landscape.find(({ properties }) => properties.zone === 'giudecca-channel').properties
      const bank = landscape.find(({ properties }) => properties.zone === 'rialto-east-bank').properties
      const color = paint(layer('early-landscape'), 'fill-color', basin)
      const ink = layer('early-landscape-ink')
      assert.ok(!passes(ink, basin, 3) && !passes(ink, canal, 3) && !passes(ink, giudecca, 3))
      assert.equal(paint(layer('early-landscape'), 'fill-color', giudecca), color)
      // The city's own banks take the quay edge instead of ink.
      assert.ok(passes(layer('early-quay-edge'), bank, 3) && !passes(ink, bank, 3))
      const waterways = ['medieval-grand-canal']
      if (era === 'c1200') waterways.push('medieval-cannaregio-channel')
      for (const id of waterways) {
        const { properties } = sites.find(feature => feature.properties.id === id)
        assert.ok(passes(layer('early-site'), properties, 3), id)
        assert.equal(paint(layer('early-site'), 'fill-color', properties), color, id)
        assert.equal(Color.parse(paint(layer('early-site'), 'fill-outline-color', properties)).a, 0, id)
      }
      for (const [id, kind] of [['early-landscape-waterway-banks', 'channel'], ['early-site-waterway-banks', 'water']]) {
        const { properties } = style.sources['early-waterway-banks'].data.features.find(feature =>
          feature.properties.kind === kind)
        assert.ok(passes(layer(id), properties, 2), id)
      }
      const overlays = sites.filter(({ properties }) => properties.site === 'medieval-giudecca' && properties.height === 0)
      assert.equal(overlays.length, era === 'c1200' ? 3 : 4)
      assert.ok(overlays.every(({ properties }) => !passes(layer('early-site'), properties, 3)))
      // Nor do the texture and water passes redraw them.
      const passesOnSites = style.layers.filter(({ id, source }) => source === 'early-sites' &&
        /^early-site-(texture|water$)/.test(id))
      assert.ok(passesOnSites.length >= 7)
      for (const pass of passesOnSites) {
        assert.ok(overlays.every(({ properties }) => !passes(pass, properties, 3)), pass.id)
      }
      const buildings = sites.filter(({ properties }) => properties.site === 'medieval-giudecca' && properties.height > 0)
      assert.ok(buildings.length && buildings.every(({ properties }) => passes(layer('early-site-volume'), properties, 3)))
    }
  }
})

test('site volumes use the supplied top and base and can show an attribute grade', () => {
  const volume = style => style.layers.find(layer => layer.id === 'early-site-volume')
  const normal = volume(earlyStyle('c840'))
  const review = earlyStyle('c840', { grade: 'date' })
  assert.deepEqual(validateStyleMin(review), [])
  const grade = volume(review)
  const timber = { type: 3, properties: { height: 4, base: 1, date_grade: 'B' } }
  const masonry = { type: 3, properties: { height: 7, date_grade: 'C' } }
  const ground = { type: 3, properties: { kind: 'land', height: 0 } }
  const evaluate = (layer, key, feature) => createExpression(layer.paint['fill-extrusion-' + key])
    .value.evaluate({ zoom: 15 }, feature)
  const hasVolume = featureFilter(normal.filter)
  assert.ok(hasVolume.filter({ zoom: 15 }, timber))
  assert.ok(!hasVolume.filter({ zoom: 15 }, ground))
  assert.equal(evaluate(normal, 'height', timber), 4)
  assert.equal(evaluate(normal, 'base', timber), 1)
  assert.equal(evaluate(normal, 'base', masonry), 0)
  assert.equal(evaluate(grade, 'color', timber), gradeColors.B)
  assert.equal(evaluate(grade, 'color', masonry), gradeColors.C)
  assert.ok(review.sources['early-landscape'].data.features.every(({ properties }) =>
    properties.review_grade === properties.grades.date))
})

test('rendered walls follow dated materials and site evidence in plan and volume', () => {
  const cases = [
    ['c540', 'torcello-north-timber-houses', 'timber'],
    ['c540', 'torcello-port-warehouse', 'reused-roman-brick'],
    ['c840', 'ducal-castrum', 'masonry', '#817a6c'],
    ['c1200', 'ducal-basilica-west', 'altinella-brick'],
    ['c1200', 'medieval-giudecca-early', 'timber'],
    ['c1346', 'medieval-giudecca-late', 'gothic-brick'],
    ['c1346', 'medieval-rialto-timber-decks', 'timber'],
  ]
  for (const [eraId, id, material, displayColour = periodMaterials[material].baseColor] of cases) {
    // The c. 540 timber houses are the selectable earlier reading.
    const style = earlyStyle(eraId, { arcades: id === torcelloHouses ? torcelloHouseReading : '' })
    const { properties } = style.sources['early-sites'].data.features.find(feature => feature.properties.id === id)
    for (const layer of style.layers.filter(layer => ['early-site', 'early-site-volume'].includes(layer.id))) {
      const feature = { type: 3, properties }
      assert.ok(featureFilter(layer.filter).filter({ zoom: 17 }, feature), id)
      const { value } = createExpression(layer.paint[layer.type + '-color'])
      assert.equal(value.evaluate({ zoom: 17 }, feature), displayColour, id)
    }
  }
})

test('excavated material and inferred colour are independently inspectable', () => {
  const evaluate = (eraId, grade, id, layerId = 'early-site') => {
    const style = earlyStyle(eraId, { grade })
    assert.deepEqual(validateStyleMin(style), [])
    const { properties } = style.sources['early-sites'].data.features.find(feature => feature.properties.id === id)
    const layer = style.layers.find(layer => layer.id === layerId)
    return createExpression(layer.paint[layer.type + '-color']).value.evaluate({ zoom: 17 }, { type: 3, properties })
  }
  const excavatedWalls = 'lio-piccolo-brick-courtyard'
  assert.equal(evaluate('c540', 'material', excavatedWalls), gradeColors.D)
  assert.equal(evaluate('c540', 'colour', excavatedWalls), gradeColors.C)
  assert.equal(evaluate('c540', 'roof', excavatedWalls), '#dedcd4')
  assert.equal(evaluate('421', 'roof', 'lio-piccolo-timber-building'), gradeColors.D)
  const warehouse = 'torcello-port-warehouse'
  assert.equal(evaluate('c540', 'material', warehouse, 'early-site-volume'), gradeColors.C)
  assert.equal(evaluate('c540', 'colour', warehouse, 'early-site-volume'), gradeColors.C)

  const brickFront = 'ducal-basilica-west'
  const marbleFront = 'ducal-basilica-west-marble'
  assert.equal(evaluate('c1200', 'colour', brickFront), gradeColors.C)
  assert.equal(evaluate('c1346', 'colour', marbleFront), gradeColors.B)
  assert.equal(evaluate('c1346', '', marbleFront), appearanceFor('c1346', marbleFront).colour.value)

  const canal = 'medieval-grand-canal'
  assert.equal(evaluate('c1346', 'material', canal), evaluate('c1346', '', canal))
  assert.equal(evaluate('c1346', 'colour', canal), evaluate('c1346', '', canal))
})

test('Rivoalto terrain without a roof uses the ungraded fill in roof inspection', () => {
  const style = earlyStyle('421', { grade: 'roof' })
  const fields = style.sources['early-landscape'].data.features.find(f => f.properties.id === '421-olivolo-1').properties
  assert.equal(fields.review_grade, 'N')
  const fill = style.layers.find(layer => layer.id === 'early-landscape').paint['fill-color']
  const expr = createExpression(fill, { type: 'color' })
  assert.equal(expr.result, 'success')
  assert.equal(expr.value.evaluate({ zoom: 14 }, { properties: fields }).toString(), Color.parse('#dedcd4').toString())
})

test('the northern 421 roof map distinguishes inapplicable roof subjects from unresolved ones', () => {
  const style = earlyStyle('421', { grade: 'roof' })
  const cases = [
    ['early-landscape', '421-treporti-flats-1', 'review_grade', 'N'],
    ['early-sites', 'san-francesco-north-bank-palisades', 'roof_grade', 'N'],
    ['early-sites', 'lio-piccolo-timber-building', 'roof_grade', 'D'],
  ]
  for (const [source, id, key, grade] of cases) {
    const { properties } = style.sources[source].data.features.find(feature => feature.properties.id === id)
    const layer = style.layers.find(layer => layer.source === source && layer.type === 'fill')
    const expr = createExpression(layer.paint['fill-color'], { type: 'color' })
    assert.equal(expr.result, 'success')
    assert.equal(properties[key], grade)
    assert.equal(expr.value.evaluate({ zoom: 14 }, { properties }).toString(),
      Color.parse(grade === 'N' ? '#dedcd4' : gradeColors.D).toString())
  }
})

test('Santa Croce presence markers open bilingual records and carry no building shape', () => {
  const locators = [
    ['medieval-santa-croce-public-store', '', [/1321.*medieval branch/, /1321.*rio medievale/]],
    ['medieval-san-giacomo-dallorio', 'san-giacomo-dallorio', [/rebuilding to 1225/, /1225 l’inizio della ricostruzione/]],
    ['medieval-san-stae', 'san-stae', [/1127.*1331.*1709/, /1127.*1331.*1709/]],
    ['medieval-san-zan-degola', 'san-giovanni-decollato', [/1007.*twelfth.*thirteenth/, /1007.*XII.*XIII/]],
  ]
  for (const flat of [false, true]) {
    const style = earlyStyle('c1346', { flat })
    const features = style.sources['early-sites'].data.features
    const marker = featureFilter(style.layers.find(layer => layer.id === 'early-site-locator').filter)
    for (const [id, placeId, expected] of locators) {
      const { geometry, properties } = features.find(feature => feature.properties.id === id)
      assert.equal(geometry.type, 'Point')
      assert.equal(properties.height, 0)
      assert.ok(marker.filter({ zoom: 18 }, { type: 1, properties }))
      assert.equal(Boolean(earlySiteRecord(id, 'c1200')), id === 'medieval-san-stae')
      assert.equal(earlySiteRecord(id, '1500'), undefined)
      for (const [index, locale] of ['en', 'it'].entries()) {
        const card = earlyFeatureCard(id, 'c1346', undefined, locale)
        assert.match(card, expected[index])
        assert.doesNotMatch(card, /data-appearance-evidence/)
        if (!placeId) continue
        const place = placeForEra('c1346', placeId, locale)
        assert.deepEqual(place.coordinate, geometry.coordinates)
        const [observation] = place.observations
        const era = editions(locale).find(({ id }) => id === 'c1346')
        const story = earlyStory(era, place, observation, { water: 'working' }, locale, '#terrain')
        assert.match(story, expected[index])
        assert.ok(story.includes('data-review-feature="' + id + '"'))
      }
    }
  }
})

test('Santa Croce shows high-water marsh through the parish envelope, and block groups replace its examples', () => {
  const ground = (style, id) => style.sources['early-landscape'].data.features.find(feature => feature.id === id)
  const site = (style, id) => style.sources['early-sites'].data.features.find(feature => feature.properties.id === id)
  const working = earlyStyle('c1346')
  for (const water of ['low', 'working', 'high']) {
    const style = earlyStyle('c1346', { water })
    const layer = style.layers.find(({ id }) => id === 'early-site')
    const opacity = createExpression(layer.paint['fill-opacity']).value
    const parish = site(style, santaCroceGround)
    assert.equal(site(style, santaCroceHousing), undefined)
    assert.equal(parish.properties.terrainOverlay, true)
    assert.ok(opacity.evaluate({ zoom: 18 }, { type: 3, properties: parish.properties }) < 1)
    assert.deepEqual([parish.properties.footprint_grade, parish.properties.date_grade], ['D', 'D'])
    // The built ground of the dated edge under the parish envelope floods to marsh at high water.
    const built = ground(style, 'c1346-built-ground-santa-croce-1').properties
    assert.equal(built.classification, water === 'high' ? 'marsh' : 'land')
    assert.deepEqual([built.grades.position, built.grades.footprint, built.grades.date], ['C', 'D', 'C'])
    // The tidal flats around the town lie below working water.
    assert.equal(ground(style, 'c1346-rivoalto-flats-1').properties.classification, water === 'low' ? 'marsh' : 'mudflat')
    const canal = 'medieval-grand-canal'
    const bed = ground(style, 'c1346-medieval-grand-canal-1').properties
    assert.equal(site(style, canal).properties.footprint_grade, bed.grades.footprint)
    assert.equal(bed.grades.footprint, 'D')
  }
  assert.equal(working.sources['early-sites'].data.features.length, earlySiteFeatures('c1346').features.length)
  assert.deepEqual(earlySiteRecord(santaCroceHousing, 'c1346').properties.grades,
    { position: 'C', footprint: 'D', height: 'C', roof: 'C', appearance: 'C', date: 'D' })
  const c1200 = site(earlyStyle('c1200', { water: 'high' }), santaCroceGround).properties
  assert.equal(c1200.terrainOverlay, undefined)
  assert.deepEqual([c1200.footprint_grade, c1200.date_grade], ['C', 'C'])
  for (const locale of ['en', 'it']) {
    const era = editions(locale).find(({ id }) => id === 'c1346')
    assert.match(earlyFeatureCard(santaCroceGround, 'c1346', undefined, locale),
      locale === 'en' ? /western margin.*marsh/ : /margine occidentale.*palude/)
    assert.match(earlyFeatureCard(santaCroceHousing, 'c1346', undefined, locale),
      locale === 'en' ? /6[.]5 m.*clay tiles.*four flat tops/ : /6,5 m.*coppi.*quattro sommità/)
    assert.match(earlyLandscapeCard('c1346-rivoalto-flats-1', era, { water: 'high' }, locale),
      locale === 'en' ? /across the lagoon/ : /tutta la laguna/)
  }
})

test('dated canals feather into the flats beside them, and the medieval rii carry the lagoon ripples', () => {
  const passes = (layer, properties) => featureFilter(layer.filter).filter({ zoom: 15 }, { type: 3, properties })
  for (const era of ['c1200', 'c1346']) {
    for (const water of ['low', 'working', 'high']) {
      const style = withTextures(() => earlyStyle(era, { water }))
      const ids = style.layers.map(layer => layer.id)
      const layer = id => style.layers.find(layer => layer.id === id)
      const sites = style.sources['early-sites'].data.features
      const fade = layer('early-site-water-fade')
      // Drawn below the dated sites, whose banks cover it on their side of the water.
      assert.equal(ids.indexOf('early-site-water-fade') + 1, ids.indexOf('early-site'), `${era} ${water}`)
      assert.equal(fade.paint['line-color'], layer('early-site-water').paint['fill-color'])
      assert.equal(fade.paint['line-opacity'], undefined)
      // A solid core on the bank line, so the canal has no hard edge. MapLibre adds a pixel to the blur and
      // multiplies it by the perspective foreshortening, up to about 3 at the 60° maximum pitch, but not the width.
      const at = (key, zoom) => createExpression(fade.paint[key]).value.evaluate({ zoom })
      for (const zoom of [15, 16, 17.75, 18]) {
        assert.ok(at('line-width', zoom) / 2 >= 3 * (at('line-blur', zoom) + 1), `${era} ${zoom}`)
      }
      const canal = sites.find(({ properties }) => properties.id === 'medieval-grand-canal').properties
      assert.ok(passes(fade, canal))
      const overlays = sites.filter(({ properties }) => properties.site === 'medieval-giudecca' && properties.height === 0)
      assert.ok(overlays.length && overlays.every(({ properties }) => !passes(fade, properties)))
      const canals = ids.indexOf('early-block-canals')
      assert.deepEqual(ids.slice(canals + 1, canals + 3), ['early-block-texture-water-far', 'early-block-texture-water'])
      assert.ok(passes(layer('early-block-texture-water'), { kind: 'canal' }))
      assert.ok(!passes(layer('early-block-texture-water'), { kind: 'roof-unit' }))
    }
    for (const style of [withTextures(() => earlyStyle(era, { grade: 'appearance' })), earlyStyle(era)]) {
      const ids = style.layers.map(layer => layer.id)
      assert.ok(!ids.some(id => id.startsWith('early-block-texture')), era)
    }
    assert.ok(!withTextures(() => earlyStyle(era, { grade: 'appearance' })).layers.some(layer => layer.id === 'early-site-water-fade'))
  }
})

test('from c. 1200 the built city stands on the 1500 to Today ground; earlier settlements keep their own', () => {
  const cityGround = cityStyle('1500').layers.find(layer => layer.id === 'city-paper').paint['background-color']
  const colour = (style, layerId, source, id) => {
    const { properties } = style.sources[source].data.features.find(feature => feature.properties.id === id)
    const layer = style.layers.find(layer => layer.id === layerId)
    return createExpression(layer.paint['fill-color']).value.evaluate({ zoom: 16 }, { type: 3, properties })
  }
  for (const era of ['c1200', 'c1346']) {
    for (const water of ['low', 'working', 'high']) {
      const style = earlyStyle(era, { water })
      assert.equal(colour(style, 'early-ground', 'early-landscape', `${era}-rivoalto-north-1`), cityGround, `${era} ${water}`)
      assert.equal(colour(style, 'early-site', 'early-sites', 'medieval-rialto-market-open'), cityGround, `${era} ${water}`)
    }
  }
  const settlement = colour(earlyStyle('c840'), 'early-ground', 'early-landscape', 'c840-san-marco-settlement-ground-1')
  assert.notEqual(settlement, cityGround)
})

test('each salt-pan basin of c. 1000 has a dike round it at every water level, flat and in 3D', () => {
  const drawn = (layer, properties) => featureFilter(layer.filter).filter({ zoom: 15 }, { type: 3, properties })
  for (const water of ['low', 'working', 'high']) {
    for (const flat of [false, true]) {
      for (const grade of ['', 'position']) {
        const style = earlyStyle('c1000', { water, flat, grade })
        const at = id => style.layers.findIndex(layer => layer.id === id)
        const dikes = style.layers[at('early-salt-pan-dikes')]
        const label = `${water} ${flat ? 'flat' : '3D'} ${grade}`
        assert.equal(dikes?.type, 'line', label)
        assert.ok(at('early-salt-pan-dikes') > at('early-landscape') && at('early-salt-pan-dikes') > at('early-landscape-ink'), label)
        const zones = style.sources['early-landscape'].data.features.filter(({ properties }) => drawn(dikes, properties))
          .map(({ properties }) => properties.zone)
        assert.deepEqual(zones.toSorted(), [...saltPanZones].toSorted(), label)
      }
    }
  }
  // Before c. 1000 no basin is drawn, so the dike draws nothing.
  const c840 = earlyStyle('c840')
  const dikes = c840.layers.find(layer => layer.id === 'early-salt-pan-dikes')
  assert.ok(!c840.sources['early-landscape'].data.features.some(({ properties }) => drawn(dikes, properties)))
  for (const zone of saltPanZones) {
    const { note } = earlyLandscape('c1000').features.find(({ properties }) => properties.zone === zone).properties
    assert.match(note.en, /approximate extent of the basins, drawn with a dike round it/, zone)
    assert.match(note.it, /estensione approssimativa dei bacini, disegnata con un argine tutto intorno/, zone)
  }
})
