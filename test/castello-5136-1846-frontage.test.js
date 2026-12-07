import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { setTimeout } from 'node:timers/promises'
import { VectorTile } from '@mapbox/vector-tile'
import maplibregl from 'maplibre-gl'
import Pbf from 'pbf'
import { Matrix4, OrthographicCamera, Vector3 } from 'three'
import { castello5136Frontage } from '../src/castello-5136-1846-frontage.js'
import { featureCard } from '../src/review-reader.js'
import { installSceneDoubles } from './support/scene-entry.js'
import { wallAt } from './support/tile-walls.js'

const { id, wallId, edge } = castello5136Frontage
const tile = { x: 35014, y: 23461, z: 16 }
const buildings = new VectorTile(new Pbf(readFileSync(new URL(
  '../public/city/tiles/16/35014/23461.pbf', import.meta.url,
)))).layers.buildings
const editions = Array.from({ length: buildings.length }, (_, i) => ({
  ...buildings.feature(i).toGeoJSON(tile.x, tile.y, tile.z), tile,
}))
const features = editions.filter(({ properties: p }) => p.first <= 2 && p.last >= 2)
// The stock walls kept only for listed edges that are retired in 1846 give way to the 1808 parcel at their anchor
// (research/data/domestic-facade-retirements.json).
const drawnAt = stockId => {
  const { properties } = editions.find(({ properties: p }) => p.building_id === stockId && p.tier === 'wall')
  const parcel = wallAt([properties.building_lon, properties.building_lat], 2).properties.building_id
  return features.find(({ properties: p }) => p.building_id === parcel && p.tier === 'wall')
}
const wall = features.find(({ properties: p }) => p.building_id === wallId && p.tier === 'wall')
const roof = features.find(({ properties: p }) => p.building_id === wallId && p.tier === 'roof')
const ridge = features.filter(({ properties: p }) => p.building_id === wallId && p.tier === 'ridge').at(-1)
const neighbour = drawnAt('osm-20223010-0fb0d360b3947015')
const house5002 = drawnAt('osm-19269730-20c9d67ae4972b2f')

const { MercatorCoordinate } = maplibregl
const origin = MercatorCoordinate.fromLngLat([12.335, 45.435])
const scale = origin.meterInMercatorCoordinateUnits()
const toLocal = new Matrix4().makeScale(scale, -scale, scale).setPosition(origin.x, origin.y, 0).invert()
const worldExtent = 2 ** 28
const [west, east] = edge.map(([x, y]) => new Vector3(x / worldExtent, y / worldExtent, 0).applyMatrix4(toLocal))
const along = east.clone().sub(west)
const out = new Vector3(along.y, -along.x, 0).normalize()

function at(fraction, z) { return west.clone().addScaledVector(along, fraction).setZ(z) }

function centre(feature, z) {
  const ring = feature.geometry.coordinates[0].slice(0, -1)
  return ring.reduce((sum, point) => {
    const m = MercatorCoordinate.fromLngLat(point)
    return sum.addScaledVector(new Vector3(m.x, m.y, z * scale).applyMatrix4(toLocal), 1 / ring.length)
  }, new Vector3())
}

function hit(feature) {
  const { base, height, tier } = feature.properties
  return { ...feature, layer: { id: { wall: 'city-buildings', roof: 'city-roofs', ridge: 'city-ridges' }[tier],
    type: 'fill-extrusion', paint: { 'fill-extrusion-base': base, 'fill-extrusion-height': height } } }
}

test('Castello 5136 grades the dated observation and the 1846 inference in both languages', () => {
  const selection = { ...wall.properties, facade_id: id }
  for (const [locale, grade, phrases] of [
    ['en', 'C · Inferred', ['two pointed arch profiles', '1849–50', 'brick blocking', 'foliate band', 'schematic', 'solid mass at the 12.4 m'] ],
    ['it', 'C · Inferito', ['archi a sesto acuto', '1849–50', 'tamponatura in mattoni', 'fascia a foglie', 'schematiche', 'volume pieno, alto 12,4 m'] ],
  ]) {
    const card = featureCard('1846', 'ordinary-building', locale, selection)
    for (const phrase of [grade, ...phrases, 'h2p36t.html', 'h2houseno75.html', '3840', '1621']) assert.ok(card.includes(phrase), phrase)
    for (const [era, props] of [ ['c1863', selection], ['1846', wall.properties],
      ['1846', { ...roof.properties, facade_id: id }], ['1846', { ...house5002.properties, facade_id: id }] ]) {
      assert.doesNotMatch(featureCard(era, 'ordinary-building', locale, props), /Castello 5136/)
    }
  }
})

test('the normal atlas attaches Castello relief and its card only to the 1846 south-wall band', async t => {
  const app = installSceneDoubles()
  t.after(() => app.hooks.deregister())
  async function open(era) {
    await app.open(`/?era=${era}&view=3d&cam=12.3426,45.4372,18.5,62,0`)
    for (let i = 0; i < 100 && !app.maps.at(-1)?.getLayer('period-scene'); i++) await setTimeout(10)
    const map = app.maps.at(-1)
    assert.ok(map.getLayer('period-scene'))
    return map
  }
  const map = await open('1846')
  const scene = app.draw().scene
  const relief = () => scene.getObjectByName(id)
  const load = values => {
    map.querySourceFeatures = () => values
    map.fire('sourcedata', { sourceId: 'buildings', isSourceLoaded: true })
  }
  load([{ ...wall, geometry: neighbour.geometry }])
  assert.equal(relief(), undefined, 'same ID, different ring')
  map.fire('webglcontextlost')
  load(features)
  map.fire('webglcontextrestored')
  const mesh = relief()
  assert.ok(mesh)
  mesh.updateMatrixWorld(true)
  const positions = mesh.geometry.getAttribute('position')
  for (let i = 0; i < positions.count; i++) {
    const position = new Vector3().fromBufferAttribute(positions, i).applyMatrix4(mesh.matrixWorld).sub(west)
    const fraction = position.dot(along) / along.lengthSq()
    assert.ok(fraction > 0 && fraction < .253)
    assert.ok(position.z > 4.6 && position.z < 8.9)
  }
  assert.deepEqual([wall.properties.base, wall.properties.height], [0, castello5136Frontage.proxyHeight])

  function click(focus, cameraOffset, foreground) {
    map.foreground = foreground.map(hit)
    const camera = new OrthographicCamera(-10, 10, 10, -10, .1, 130)
    camera.up.set(0, 0, 1)
    camera.position.copy(focus).add(cameraOffset)
    camera.lookAt(focus)
    camera.updateMatrixWorld(true)
    const main = camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse).multiply(toLocal)
    map.renderLayers(main, camera.projectionMatrix)
    app.get('dialog-content').innerHTML = ''
    map.fire('click', { point: app.click, lngLat: map.getCenter() })
    return app.get('dialog-content').innerHTML
  }
  const fromCalle = out.clone().multiplyScalar(6)
  const overhead = new Vector3(0, .01, 24)
  for (const [fraction, z] of [[.002, 6], [.082, 8.6], [.107, 5.5], [.130, 8.6], [.155, 5.5],
    [.180, 8.6], [.250, 6], [.12, 4.61], [.12, 8.89]]) {
    assert.match(click(at(fraction, z), fromCalle, [wall]), /Castello 5136/, `${fraction} / ${z}`)
  }
  for (const [name, focus, offset, foreground] of [
    ['east of band on same wall', at(.256, 6), fromCalle, [wall]],
    ['below band', at(.12, 4.58), fromCalle, [wall]],
    ['above band', at(.12, 8.92), fromCalle, [wall]],
    ['canal face beyond the west end', west.clone().lerp(centre(wall, 0), .1).setZ(6), new Vector3(-12, 0, 0), [wall]],
    ['roof', centre(roof, castello5136Frontage.proxyHeight + .95), overhead, [roof, wall]],
    ['ridge', centre(ridge, castello5136Frontage.proxyHeight + 1.8), overhead, [ridge, roof, wall]],
    ['neighbour', centre(neighbour, 8), fromCalle, [neighbour]],
    ['5002', centre(house5002, 3), new Vector3(-12, 0, 0), [house5002]],
    ['occluded from the south', at(.23, 6), fromCalle.clone().multiplyScalar(3).add(new Vector3(9, 0, 0)), [neighbour, wall]],
  ]) {
    const card = click(focus, offset, foreground)
    assert.ok(card, name)
    assert.doesNotMatch(card, /Castello 5136/, name)
  }
  map.jumpTo({ zoom: 16 })
  map.fire('zoom')
  assert.equal(relief(), undefined)
  const laterMap = await open('c1863')
  laterMap.querySourceFeatures = () => [wall]
  laterMap.fire('sourcedata', { sourceId: 'buildings', isSourceLoaded: true })
  assert.equal(app.draw().scene.getObjectByName(id), undefined)
})
