import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { setTimeout } from 'node:timers/promises'
import { VectorTile } from '@mapbox/vector-tile'
import maplibregl from 'maplibre-gl'
import Pbf from 'pbf'
import { Matrix4, OrthographicCamera, Vector3 } from 'three'
import { featureCard } from '../src/review-reader.js'
import { santElenaFrontage } from '../src/sant-elena-frontage.js'
import { installSceneDoubles } from './support/scene-entry.js'

const { edge: [start, end], id, proxyHeight, wallId, sources } = santElenaFrontage
const tile = { x: 35018, y: 23464, z: 16 }
const tilePath = new URL('../public/city/tiles/16/35018/23464.pbf', import.meta.url)
const buildings = new VectorTile(new Pbf(new Uint8Array(readFileSync(tilePath)))).layers.buildings
const features = Array.from({ length: buildings.length }, (_, index) => {
  const feature = buildings.feature(index)
  return { ...feature.toGeoJSON(tile.x, tile.y, tile.z), tile }
})
const matches = features.filter(({ properties }) =>
  properties.building_id === wallId && properties.tier === 'wall' && properties.first === 7 && properties.last === 7 &&
  properties.height === proxyHeight)
const [wall] = matches.filter(({ geometry: { coordinates: [ring] } }) =>
  ring.slice(1).some((point, i) => point.join() === start.join() && ring[i].join() === end.join()))
const roof = features.find(({ properties }) => properties.building_id === wallId && properties.tier === 'roof')

test('the Bainsizza source is scoped to the matched Today face in both languages', () => {
  assert.ok(wall && roof)
  // Today draws the whole outline, which CTRN survey walls no longer split into several polygons.
  assert.equal(matches.length, 1)
  const selected = { ...wall.properties, facade_id: id }
  for (const locale of ['en', 'it']) {
    const html = featureCard('today', 'ordinary-building', locale, selected)
    assert.match(html, /data-sant-elena-frontage/)
    assert.ok(html.includes(locale === 'en' ? 'Exact dimensions, materials and shades' : 'dimensioni esatte, materiali e tinte'))
    assert.match(html, /5389\.jpg/)
    assert.match(html, /13674832148/)
    for (const [era, properties] of [
      ['today', wall.properties],
      ['today', { ...roof.properties, facade_id: id }],
      ['today', { ...selected, building_id: 'another-wall' }],
      ['1997', selected],
    ]) {
      assert.doesNotMatch(featureCard(era, 'ordinary-building', locale, properties), /data-sant-elena-frontage|5389\.jpg/)
    }
  }
})

test('the Today app attaches the relief to its shipped edge and picks it from the street', async t => {
  const app = installSceneDoubles()
  t.after(() => app.hooks.deregister())
  await app.open('/?era=today&view=3d&cam=12.3604,45.427,18,55,0')
  for (let i = 0; i < 100 && !app.maps.at(-1)?.getLayer('period-scene'); i++) await setTimeout(10)
  const map = app.maps.at(-1)
  const layer = map.getLayer('period-scene')
  assert.ok(layer)
  const scene = app.draw().scene
  const relief = () => scene.children.find(mesh => mesh.userData.facadeId === id)
  assert.equal(relief(), undefined)
  map.querySourceFeatures = () => features.filter(feature => feature !== wall)
  map.fire('sourcedata', { sourceId: 'buildings', isSourceLoaded: true })
  assert.equal(relief(), undefined)
  map.fire('webglcontextlost')
  map.querySourceFeatures = () => features
  map.fire('webglcontextrestored')
  assert.ok(relief())

  const origin = maplibregl.MercatorCoordinate.fromLngLat([12.335, 45.435])
  const scale = origin.meterInMercatorCoordinateUnits()
  const toLocal = new Matrix4().makeScale(scale, -scale, scale).setPosition(origin.x, origin.y, 0).invert()
  const [a, b] = [start, end].map(point => {
    const m = maplibregl.MercatorCoordinate.fromLngLat(point)
    return new Vector3(m.x, m.y, 0).applyMatrix4(toLocal)
  })
  const along = b.clone().sub(a).normalize()
  const street = new Vector3(along.y, -along.x, 0)
  const pos = relief().geometry.getAttribute('position')
  for (let i = 0; i < pos.count; i++) {
    const v = new Vector3().fromBufferAttribute(pos, i).sub(a)
    assert.ok(v.dot(along) > 0 && v.dot(along) < 4.5)
    assert.ok(v.dot(street) > 0 && v.dot(street) < .18)
    assert.ok(v.z > 0 && v.z < proxyHeight)
  }

  map.foreground = [{ ...wall, layer: { id: 'city-buildings', type: 'fill-extrusion',
    paint: { 'fill-extrusion-base': 0, 'fill-extrusion-height': proxyHeight } } }]
  const gl = { isContextLost: () => false, drawingBufferWidth: 800, drawingBufferHeight: 600 }
  for (const [offset, distance, picks] of [[2.67, 20, true], [2.67, -20, false], [10, 20, false]]) {
    const focus = a.clone().addScaledVector(along, offset).setZ(4.8)
    const camera = new OrthographicCamera(-10, 10, 10, -10, 1, 100)
    camera.up.set(0, 0, 1)
    camera.position.copy(focus).addScaledVector(street, distance)
    camera.lookAt(focus)
    camera.updateMatrixWorld(true)
    const mainMatrix = camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse).multiply(toLocal)
    layer.render(gl, { projectionMatrix: camera.projectionMatrix.elements, defaultProjectionData: { mainMatrix: mainMatrix.elements } })
    map.fire('click', { point: app.click, lngLat: map.getCenter() })
    assert.equal(app.get('dialog-content').innerHTML.includes(sources[0].url.replace('&', '&amp;')), picks)
  }
  map.jumpTo({ zoom: 16 })
  map.fire('zoom')
  assert.equal(relief(), undefined)
})
