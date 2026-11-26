import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import { createPropertyExpression, latest, validateStyleMin } from '@maplibre/maplibre-gl-style-spec'
import maplibregl from 'maplibre-gl'
import Pbf from 'pbf'
import { Raycaster, Scene, Vector3 } from 'three'
import { earlyDomesticGroups } from '../src/early-domestic-facades.js'
import { domesticFacadeFor, domesticIdsFor } from '../src/domestic-facades.js'
import { cityStyle } from '../src/city-style.js'
import { attachOrdinaryFacades } from '../src/ordinary-facades.js'
import { appearanceFor } from '../src/period-materials.js'
import { featureCard } from '../src/review-reader.js'

globalThis.location ??= new URL('https://example.org')
const colourProperty = latest['paint_fill-extrusion']['fill-extrusion-color']
const tileWall = {
  building_id: 'osm-20901570-46c4b63645867ef4',
  building_lon: 12.324998, building_lat: 45.444169,
  tier: 'wall', base: 0, height: 11, first: 0, last: 6,
  height_source: 'atlas-modern-massing',
}
const tile = { x: 35011, y: 23460, z: 16 }
const tileFile = new URL(`../public/city/tiles/${tile.z}/${tile.x}/${tile.y}.pbf`, import.meta.url)
const layer = new VectorTile(new Pbf(readFileSync(tileFile))).layers.buildings
const tileFeatures = Array.from({ length: layer.length }, (_, index) => ({
  ...layer.feature(index).toGeoJSON(tile.x, tile.y, tile.z), tile,
}))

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
  assert.equal(facade.appearance.roof, undefined)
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

test('Cannaregio pairs one upper bay on the 1500 canal edge in the normal façade mesh', () => {
  const { LngLatBounds, MercatorCoordinate } = maplibregl
  const origin = MercatorCoordinate.fromLngLat([tileWall.building_lon, tileWall.building_lat])
  const scale = origin.meterInMercatorCoordinateUnits()
  const bounds = new LngLatBounds([12.3246, 45.4437], [12.3256, 45.4446])
  const map = {
    getZoom: () => 18, getBounds: () => bounds, getSource: () => ({}),
    querySourceFeatures: () => tileFeatures, on() {}, off() {}, triggerRepaint() {},
  }
  const parts = tileFeatures.map(({ properties }) => properties).filter(p => p.building_id === tileWall.building_id)
  const wall = parts.find(p => p.tier === 'wall' && p.first === 0)
  const neighbor = tileFeatures.find(({ properties: p }) =>
    p.building_id === 'osm-20804300-e73ed44ea20169ab' && p.tier === 'wall' && p.first === 0).properties
  const pairEdge = [143407796, 96092696, 143407956, 96092820]
  assert.deepEqual(domesticFacadeFor('1500', wall).pairedWindows, pairEdge)
  const grid = (position, i) => [
    Math.round((origin.x + position.getX(i) * scale) * 2 ** 28),
    Math.round((origin.y - position.getY(i) * scale) * 2 ** 28),
  ]
  for (const edition of ['1500', 'c1729', 'today']) {
    const scene = new Scene()
    const dispose = attachOrdinaryFacades(map, scene, edition, origin, scale, appearanceFor)
    const paired = []
    for (const { geometry } of scene.children) {
      const { position, facadeLayout, facadeTrim, normal } = geometry.attributes
      for (let i = 0; i < position.count; i += 4) {
        if (facadeLayout.getW(i) !== 4) continue
        paired.push([...grid(position, i), ...grid(position, i + 1)])
        assert.equal(facadeLayout.getZ(i), 7)
        assert.equal(facadeTrim.getX(i), 0)
        assert.equal(position.getZ(i), 0)
        assert.equal(position.getZ(i + 2), wall.height)
        assert.ok(normal.getX(i) < 0 && normal.getY(i) < 0)
      }
    }
    assert.deepEqual(paired, edition === '1500' ? [pairEdge] : [])
    dispose()
  }
  const laterWall = parts.find(p => p.tier === 'wall' && p.first === 7)
  for (const [locale, label] of [['en', /one illustrative pair of pointed upper windows/], ['it', /coppia indicativa di finestre a sesto acuto/]]) {
    const card = featureCard('1500', 'ordinary-building', locale, wall)
    assert.match(card, label)
    assert.match(card, /al-ponte-di-san-lorenzo/)
    assert.match(card, /al-ponte-di-rialto/)
    for (const [edition, picked] of [
      ['1500', neighbor], ['c1729', wall], ['today', laterWall],
      ...parts.filter(p => p.tier !== 'wall').map(p => ['1500', p]),
    ]) {
      assert.doesNotMatch(featureCard(edition, 'ordinary-building', locale, picked), label)
      assert.equal(domesticFacadeFor(edition, picked)?.pairedWindows, undefined)
    }
  }
})

test('Santa Croce pairs windows only on the registered c. 1729 south edge', () => {
  const { LngLatBounds, MercatorCoordinate } = maplibregl
  const origin = MercatorCoordinate.fromLngLat([12.32662, 45.44133])
  const scale = origin.meterInMercatorCoordinateUnits()
  const bounds = new LngLatBounds([12.324, 45.440], [12.328, 45.442])
  const map = {
    getZoom: () => 18, getBounds: () => bounds, getSource: () => ({}),
    querySourceFeatures: () => tileFeatures, on() {}, off() {}, triggerRepaint() {},
  }
  const id = 'osm-20804300-e914268fea54670d'
  const controlId = 'osm-20804400-2e3b1cd5c3a6febf'
  const { properties } = tileFeatures.find(({ properties }) =>
    properties.building_id === id && properties.tier === 'wall' && properties.first === 0)
  const toGrid = (position, i) => [
    Math.round((origin.x + position.getX(i) * scale) * 2 ** 28),
    Math.round((origin.y - position.getY(i) * scale) * 2 ** 28),
  ].join(',')
  for (const edition of ['c1729', '1500', '1846']) {
    const scene = new Scene()
    const dispose = attachOrdinaryFacades(map, scene, edition, origin, scale, appearanceFor)
    const strips = new Map()
    const paired = []
    for (const { geometry: { attributes: { position, facadeLayout } } } of scene.children) {
      for (let i = 0; i < position.count; i += 4) {
        strips.set(`${toGrid(position, i)}:${toGrid(position, i + 1)}`, [
          Number(facadeLayout.getX(i).toFixed(2)), facadeLayout.getZ(i), facadeLayout.getW(i),
        ])
      }
    }
    const south = '143409092,96095795:143409152,96095792'
    const east = '143409152,96095792:143409160,96095712'
    const control = '143408588,96095900:143408620,96095872'
    for (const { geometry } of scene.children) {
      const index = geometry.userData.pairedWindowFace
      if (index === undefined) continue
      const start = geometry.index.getX(index * 3)
      paired.push(`${toGrid(geometry.attributes.position, start)}:${toGrid(geometry.attributes.position, start + 1)}`)
    }
    assert.deepEqual(paired, edition === 'c1729' ? [south] : [])
    assert.deepEqual(strips.get(south), edition === 'c1729' ? [1.45, 2, 0] : undefined)
    assert.deepEqual(strips.get(east), edition === 'c1729' ? [2.81, 3, 1] : undefined)
    assert.deepEqual(strips.get(control), edition === '1846' ? undefined : [1.65, 1, 0])
    dispose()
  }
  const appearance = domesticFacadeFor('c1729', properties).appearance
  assert.deepEqual(
    [appearance.facade.grade, appearance.wall.grade, appearance.trim.grade, appearance.colour.grade],
    ['C', 'C', 'C', 'C'],
  )
  const selection = { ...properties, facade_id: 'santa-croce-c1729-south-frontage' }
  for (const [locale, paired] of [['en', /pairs upper windows on the south wall/], ['it', /raggruppa a coppie le finestre/]]) {
    const card = featureCard('c1729', 'ordinary-building', locale, selection)
    assert.match(card, paired)
    assert.match(card, /RCIN 407267/)
    for (const [edition, picked] of [
      ['1500', { ...properties, building_id: controlId }],
      ['1846', selection],
      ['c1729', properties],
      ['c1729', { ...selection, building_id: controlId }],
      ['c1729', { ...selection, tier: 'roof' }],
    ]) {
      assert.doesNotMatch(featureCard(edition, 'ordinary-building', locale, picked), /RCIN 407267/)
    }
  }
})

test('San Cancian draws and picks the Corte Contarina treatment on one c. 1729 face', () => {
  const id = 'osm-20223010-9e8cff7b725e71bf'
  const tile = { x: 35014, y: 23460, z: 16 }
  const file = new URL('../public/city/tiles/16/35014/23460.pbf', import.meta.url)
  const layer = new VectorTile(new Pbf(readFileSync(file))).layers.buildings
  const features = Array.from({ length: layer.length }, (_, i) => ({
    ...layer.feature(i).toGeoJSON(tile.x, tile.y, tile.z), tile,
  }))
  const wall = features.find(({ properties: p }) => p.building_id === id && p.tier === 'wall' && p.first === 0).properties
  const neighbour = features.find(({ properties: p }) =>
    p.building_id === 'osm-19269990-44f85b8f93e1def0' && p.tier === 'wall' && p.first === 0).properties
  const { LngLatBounds, MercatorCoordinate } = maplibregl
  const origin = MercatorCoordinate.fromLngLat([wall.building_lon, wall.building_lat])
  const scale = origin.meterInMercatorCoordinateUnits()
  const bounds = new LngLatBounds([12.3390, 45.4413], [12.3399, 45.4420])
  const map = {
    getZoom: () => 18, getBounds: () => bounds, getSource: () => ({}),
    querySourceFeatures: () => features, on() {}, off() {}, triggerRepaint() {},
  }
  const gridPoint = (position, i) => [
    Math.round((origin.x + position.getX(i) * scale) * 2 ** 28),
    Math.round((origin.y - position.getY(i) * scale) * 2 ** 28),
  ]
  assert.equal(wallColour('c1729')(wall), 'rgba(216,205,183,1)')
  for (const edition of ['1500', 'c1729', '1846', '1913', '1997', 'today']) {
    const scene = new Scene()
    const dispose = attachOrdinaryFacades(map, scene, edition, origin, scale, appearanceFor)
    const styled = []
    for (const mesh of scene.children) {
      const { position, facadeTrim, facadeLayout, normal } = mesh.geometry.attributes
      if (!facadeTrim) continue
      for (let i = 0; i < position.count; i += 4) {
        if (facadeTrim.getX(i) !== 4) continue
        styled.push([gridPoint(position, i), gridPoint(position, i + 1)])
        assert.equal(facadeLayout.getW(i), 0)
        assert.equal(position.getZ(i + 2), wall.height)
        const outward = new Vector3().fromBufferAttribute(normal, i)
        assert.ok(outward.y > 0.95)
        const point = new Vector3().fromBufferAttribute(position, i)
          .lerp(new Vector3().fromBufferAttribute(position, i + 1), 0.42)
        point.z = 4.8
        const ray = new Raycaster(point.clone().addScaledVector(outward, 4), outward.clone().negate())
        const hit = ray.intersectObjects(scene.children)[0]
        assert.equal(hit.object, mesh)
        assert.equal(mesh.geometry.userData.frontageFaces[hit.faceIndex], id)
      }
    }
    assert.deepEqual(styled, edition === 'c1729' ? [[[143418604, 96095396], [143418744, 96095428]]] : [])
    dispose()
  }
  const selection = { ...wall, facade_id: id }
  for (const [locale, note, grade] of [
    ['en', /rectangular windows, pale sills and dark open shutters/, /C · Inferred/],
    ['it', /finestre rettangolari, i davanzali chiari e gli scuri aperti/, /C · Inferito/],
  ]) {
    const card = featureCard('c1729', 'ordinary-building', locale, selection)
    assert.match(card, /Corte Contarina/)
    assert.match(card, note)
    assert.match(card, grade)
    assert.match(card, /wga\.hu\/html\/c\/canalett\/1\/canal101\.html/)
    for (const [edition, picked] of [
      ['1500', selection], ['1846', selection], ['c1729', wall],
      ['c1729', { ...neighbour, facade_id: id }], ['c1729', { ...selection, tier: 'roof' }],
    ]) {
      assert.doesNotMatch(featureCard(edition, 'ordinary-building', locale, picked), /Corte Contarina|canal101\.html/)
    }
  }
})
