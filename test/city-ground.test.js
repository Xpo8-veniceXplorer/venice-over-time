import assert from 'node:assert/strict'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { createPropertyExpression, featureFilter, latest } from '@maplibre/maplibre-gl-style-spec'
import { cityGroundImage, cityGroundMaterial, cityGroundPattern } from '../src/city-ground.js'
import { cityStyle } from '../src/city-style.js'
import { cityBounds } from '../src/lagoon-coverage.js'
import { islandAreas } from '../src/island-evidence.js'
import { islandGround } from '../scripts/city-ground-islands.mjs'
import cityGroundIslands from '../src/city-ground-islands.json' with { type: 'json' }
import { readFileSync } from 'node:fs'

globalThis.location ??= /** @type {any} */ (new URL('https://atlas.test/'))
const editions = ['1500', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']

test('the campi keep brick until the trachyte repaving reaches them after c. 1729', () => {
  assert.deepEqual(editions.map(cityGroundMaterial),
    ['brick', 'brick', 'trachyte', 'trachyte', 'trachyte', 'trachyte', 'trachyte', 'trachyte'])
  // The material follows the year, so an edition between them takes the right one.
  assert.equal(cityGroundMaterial('c1600'), 'brick')
})

test('every edition’s near and far paving patterns are drawable, opaque squares', () => {
  for (const eraId of editions) {
    for (const far of [false, true]) {
      const image = cityGroundImage(cityGroundPattern(eraId, far))
      assert.ok(image, `${eraId} ${far ? 'far' : 'near'}`)
      assert.equal(image.width, image.height)
      assert.equal(image.data.length, image.width * image.height * 4)
      for (let i = 3; i < image.data.length; i += 4) assert.equal(image.data[i], 255)
    }
  }
  for (const id of ['city-ground-earth', 'city-ground-earth-far']) {
    const image = cityGroundImage(id)
    assert.equal(image.data.length, image.width * image.height * 4, id)
    for (let i = 3; i < image.data.length; i += 4) assert.equal(image.data[i], 255)
  }
  assert.deepEqual([...cityGroundImage('city-solid-#829264').data.slice(0, 4)], [0x82, 0x92, 0x64, 255])
  assert.equal(cityGroundImage('lagoon:water'), undefined)
  assert.equal(cityGroundImage('city-solid-red'), undefined)
})

test('brick campi sit in pale Istrian stone frames', () => {
  const { width, data } = cityGroundImage('city-ground-brick')
  const at = (x, y) => [...data.slice((y * width + x) * 4, (y * width + x) * 4 + 3)]
  const [r, g, b] = at(1, 30)
  assert.ok(r > 200 && g > 200 && b > 190, 'the frame band')
  const [br, bg, bb] = at(20, 21)
  assert.ok(br > bg && bg > bb, 'a red brick inside the frame')
})

test('the normal render paves all open ground under the water, and the inspection modes do not', () => {
  for (const eraId of editions) {
    const style = cityStyle(eraId)
    const ids = style.layers.map(layer => layer.id)
    const base = style.layers.filter(layer => ['city-ground-far', 'city-ground'].includes(layer.id))
    assert.deepEqual(base.map(layer => layer.id), ['city-ground-far', 'city-ground'], eraId)
    // A fill, not a background: MapLibre asks for a missing pattern image only for fills.
    assert.deepEqual(base.map(layer => [layer.type, layer.source]), [['fill', 'city-ground'], ['fill', 'city-ground']], eraId)
    // The city rectangle; the island areas around it draw their own ground.
    assert.deepEqual(style.sources['city-ground'].data.coordinates[0][2], [cityBounds[2], cityBounds[3]], eraId)
    // Where an island area reaches into the rectangle, bare ground lies over the paving and under the water.
    assert.equal(ids.indexOf('city-ground-islands'), ids.indexOf('city-ground') + 1, eraId)
    assert.equal(style.sources['city-ground-islands'].data, cityGroundIslands, eraId)
    // Between them the two cover every zoom.
    assert.equal(base[0].maxzoom, base[1].minzoom, eraId)
    assert.equal(base[0].minzoom, undefined, eraId)
    assert.equal(base[1].maxzoom, undefined, eraId)
    for (const layer of base) {
      assert.equal(layer.paint['fill-pattern'], cityGroundPattern(eraId, layer.id.endsWith('-far')), eraId)
      assert.ok(ids.indexOf(layer.id) < ids.indexOf('city-water'), eraId)
    }
    for (const options of [{ grade: 'appearance' }, { cadastre: true }, { tracings: true }]) {
      const inspected = cityStyle(eraId, options)
      assert.ok(!inspected.layers.some(layer => JSON.stringify(layer.paint ?? {}).includes('city-ground')), eraId)
    }
  }
})

// One feature for each kind a fill's colour names, and one for its fallback.
function sampleFeatures(colour) {
  const kinds = Array.isArray(colour) && colour[0] === 'match' ? colour.filter((_, i) => i >= 2 && i % 2 === 0 && i < colour.length - 1).flat() : []
  // A match may read the feature's kind or, as for the map's own bridges and piers, its class.
  return [...kinds, 'unnamed-kind'].map(kind => ({ type: 3, properties: { kind, class: kind, first: 0, last: 9 } }))
}

test('no fill in any edition paints open ground in a flat colour', () => {
  // The normal render's open-ground colours: bare ground, paving, the Giudecca squares and reclamations.
  const groundColours = ['#c4baa9', '#d3ccbf', '#d1c7b7', '#d8c89a']
  for (const eraId of editions) {
    const style = cityStyle(eraId)
    const ids = style.layers.map(layer => layer.id)
    const groundLayers = []
    for (const layer of style.layers) {
      // The context mask lies outside the city model.
      if (layer.type !== 'fill' || layer.id.startsWith('lagoon-context')) continue
      // The island areas' ground inside the rectangle, left bare for the island builds.
      if (layer.id === 'city-ground-islands') continue
      // Bare ground under a translucent garden or plan, which then covers it.
      if (layer.id.endsWith('-underfill')) {
        const over = style.layers[ids.indexOf(layer.id) + 1]
        assert.equal(over.id + '-underfill', layer.id, eraId)
        assert.ok(over.paint['fill-opacity'] < 1, `${eraId} ${over.id}`)
        assert.deepEqual(over.filter, layer.filter, `${eraId} ${over.id}`)
        continue
      }
      if (ids.indexOf(layer.id) > ids.indexOf('city-buildings')) continue
      const colour = layer.paint?.['fill-color']
      const colourExpression = createPropertyExpression(colour ?? '#000', latest.paint_fill['fill-color'])
      assert.equal(colourExpression.result, 'success', layer.id)
      const drawn = featureFilter(layer.filter)
      for (const feature of sampleFeatures(colour)) {
        // Only kinds the layer draws.
        if (!drawn.filter({ zoom: 16 }, /** @type {any} */ (feature))) continue
        const { r, g, b } = colourExpression.value.evaluate({ zoom: 16 }, feature)
        const hex = '#' + [r, g, b].map(channel => Math.round(channel * 255).toString(16).padStart(2, '0')).join('')
        if (!groundColours.includes(hex)) continue
        groundLayers.push(layer.id)
        const pattern = layer.paint?.['fill-pattern']
        assert.ok(pattern, `${eraId} ${layer.id} paints ${feature.properties.kind} flat`)
        const expression = createPropertyExpression(pattern, latest.paint_fill['fill-pattern'])
        assert.equal(expression.result, 'success', layer.id)
        for (const zoom of [13, 17]) {
          const image = expression.value.evaluate({ zoom }, feature).name
          assert.match(image, hex === '#d8c89a' ? /^city-ground-earth/ : new RegExp('^' + cityGroundPattern(eraId)), `${eraId} ${layer.id}`)
          assert.equal(image.endsWith('-far'), zoom < 16.5, `${eraId} ${layer.id} ${zoom}`)
        }
      }
    }
    // Every edition before 1997 has dated ground of its own; 1997 has the Giudecca's.
    if (eraId !== 'today') assert.ok(groundLayers.length, eraId)
    // The filled canals are already the map's land, so their lines do not stripe the paving.
    assert.equal(style.layers.find(layer => layer.id === 'city-streets').layout?.visibility, 'none', eraId)
  }
})

test('other kinds in a ground layer keep their colour, so later features still cover earlier ones', () => {
  const layer = cityStyle('1913').layers.find(item => item.id === 'city-raised-ground')
  const expression = createPropertyExpression(layer.paint['fill-pattern'], latest.paint_fill['fill-pattern'])
  const image = kind => expression.value.evaluate({ zoom: 17 }, { type: 3, properties: { kind } }).name
  assert.equal(image('garden'), 'city-solid-#829264')
  assert.equal(image('land'), 'city-ground-trachyte')
  assert.equal(image('reclaimed'), 'city-ground-earth')
})

test('the island ground left bare inside the city rectangle is the island areas’ own, up to date', () => {
  const areas = JSON.parse(readFileSync(new URL('../research/data/production-areas.geojson', import.meta.url), 'utf8')).features
  assert.deepEqual(cityGroundIslands, JSON.parse(JSON.stringify(islandGround(areas, cityBounds))))
  const [west, south, east, north] = cityBounds
  // La Certosa, the Vignole and San Secondo reach into the rectangle.
  assert.ok(cityGroundIslands.features.length >= 3)
  for (const { properties, geometry } of cityGroundIslands.features) {
    assert.ok(Object.hasOwn(islandAreas, properties.areaId), properties.areaId)
    for (const [lng, lat] of geometry.coordinates.flat()) assert.ok(lng >= west && lng <= east && lat >= south && lat <= north)
  }
})

test('Today shows the Lido road network, fields, salt marsh and sand under paving and water', () => {
  const { layers } = cityStyle('today')
  const ids = layers.map(layer => layer.id)
  const cover = 'city-present-landcover'
  const roads = 'city-present-roads'
  const order = ['city-ground-islands', cover, roads, 'city-island-paving', 'city-water', 'city-buildings']
  for (const [i, id] of order.entries()) assert.ok(ids.indexOf(id) > (i ? ids.indexOf(order[i - 1]) : -1), id)
  for (const [era, options] of [['1997', {}], ['today', { grade: 'appearance' }], ['today', { tracings: true }]]) {
    assert.ok(!cityStyle(era, options).layers.some(layer => [cover, roads].includes(layer.id)))
  }
  const accepts = id => {
    const filter = featureFilter(layers.find(layer => layer.id === id).filter)
    return feature => filter.filter({ zoom: 16 }, feature)
  }
  const road = accepts(roads)
  for (const brunnel of ['bridge', 'tunnel']) assert.ok(!road({ type: 2, properties: { class: 'minor', brunnel } }))
  for (const [tile, kinds, streets] of [['8755/5866', ['sand'], ['tertiary', 'minor']], ['8756/5864', ['farmland', 'wetland'], ['track']]]) {
    const url = new URL(`../public/modern/14/${tile}.pbf`, import.meta.url)
    const { landcover, transportation } = new VectorTile(new Pbf(Uint8Array.from(readFileSync(url)))).layers
    const drawn = (layer, filter) => Array.from({ length: layer.length }, (_, i) => layer.feature(i))
      .filter(filter).map(f => f.properties.class)
    const classes = drawn(transportation, road)
    for (const kind of streets) assert.ok(classes.includes(kind), kind)
    for (const kind of ['ferry', 'pier', 'path']) assert.ok(!classes.includes(kind))
    for (const kind of kinds) assert.ok(drawn(landcover, accepts(cover)).includes(kind), kind)
  }
})

test('Today keeps the islands’ modern paved campi; earlier editions pave an island only from its dated paved ground', () => {
  for (const eraId of editions) {
    const style = cityStyle(eraId)
    const island = style.layers.find(layer => layer.id === 'city-island-paving')
    assert.equal(Boolean(island), eraId === 'today', eraId)
    if (island) {
      assert.deepEqual(island.filter, ['all', ['==', ['geometry-type'], 'Polygon'], ['==', ['get', 'class'], 'path']])
      // Over the bare island ground and under the water.
      const ids = style.layers.map(layer => layer.id)
      assert.ok(ids.indexOf('city-ground-islands') < ids.indexOf(island.id) && ids.indexOf(island.id) < ids.indexOf('city-water'))
    }
    // A dated island surface of kind `paved` takes the edition's paving, wherever it lies.
    const raised = style.layers.find(layer => layer.id === 'city-raised-ground')
    const paved = { type: 3, properties: { kind: 'paved', area: 'burano-torcello', first: 0, last: 9 } }
    assert.ok(featureFilter(raised.filter).filter({ zoom: 16 }, /** @type {any} */ (paved)), eraId)
    const pattern = createPropertyExpression(raised.paint['fill-pattern'], latest.paint_fill['fill-pattern'])
    assert.equal(pattern.value.evaluate({ zoom: 17 }, paved).name, cityGroundPattern(eraId), eraId)
  }
})

test('an island area’s dated land and reclamations stay bare in every edition; only its paved ground paves it', () => {
  const island = kind => ({ type: 3, properties: { kind, area: 'sant-erasmo', first: 0, last: 9 } })
  const city = kind => ({ type: 3, properties: { kind, first: 0, last: 9 } })
  for (const eraId of editions) {
    const style = cityStyle(eraId)
    const ids = style.layers.map(layer => layer.id)
    const bare = style.layers.find(layer => layer.id === 'city-island-ground')
    const raised = style.layers.find(layer => layer.id === 'city-raised-ground')
    // Bare ground in the plain colour, right under the dated ground, so an island's paved and garden surfaces draw over it.
    assert.equal(ids.indexOf(bare.id) + 1, ids.indexOf(raised.id), eraId)
    assert.equal(bare.paint['fill-pattern'], undefined, eraId)
    assert.equal(bare.paint['fill-color'], '#c4baa9', eraId)
    for (const kind of ['land', 'reclaimed']) {
      assert.ok(featureFilter(bare.filter).filter({ zoom: 16 }, /** @type {any} */ (island(kind))), `${eraId} ${kind}`)
      assert.ok(!featureFilter(raised.filter).filter({ zoom: 16 }, /** @type {any} */ (island(kind))), `${eraId} ${kind}`)
      // The city's own land and reclamations keep their paving and earth.
      assert.ok(!featureFilter(bare.filter).filter({ zoom: 16 }, /** @type {any} */ (city(kind))), `${eraId} ${kind}`)
      assert.ok(featureFilter(raised.filter).filter({ zoom: 16 }, /** @type {any} */ (city(kind))), `${eraId} ${kind}`)
    }
    for (const kind of ['paved', 'garden']) {
      assert.ok(featureFilter(raised.filter).filter({ zoom: 16 }, /** @type {any} */ (island(kind))), `${eraId} ${kind}`)
    }
    // The inspection modes grade island land with the rest of the dated ground.
    const graded = cityStyle(eraId, { grade: 'appearance' })
    assert.equal(graded.layers.some(layer => layer.id === 'city-island-ground'), false, eraId)
    const gradedRaised = graded.layers.find(layer => layer.id === 'city-raised-ground')
    assert.ok(featureFilter(gradedRaised.filter).filter({ zoom: 16 }, /** @type {any} */ (island('land'))), eraId)
  }
})
