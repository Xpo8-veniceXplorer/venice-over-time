import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { setTimeout } from 'node:timers/promises'
import { VectorTile } from '@mapbox/vector-tile'
import maplibregl from 'maplibre-gl'
import Pbf from 'pbf'
import { Color, Matrix4, OrthographicCamera, Raycaster, Vector3 } from 'three'
import { fraternaFrontage } from '../src/fraterna-1913-frontage.js'
import { featureCard } from '../src/review-reader.js'
import { installSceneDoubles } from './support/scene-entry.js'
import { wallAt } from './support/tile-walls.js'

const { edge, id, wallId } = fraternaFrontage
const tile = { x: 35015, y: 23462, z: 16 }
const buildings = new VectorTile(new Pbf(readFileSync(new URL(
  '../public/city/tiles/16/35015/23462.pbf', import.meta.url,
)))).layers.buildings
const features = Array.from({ length: buildings.length }, (_, i) => ({
  ...buildings.feature(i).toGeoJSON(tile.x, tile.y, tile.z), tile,
}))
const active = index => features.filter(({ properties: p }) => p.first <= index && p.last >= index)
const at1913 = active(5)
const host = (tier, index = 5) => active(index).find(({ properties: p }) => p.building_id === wallId && p.tier === tier)
const [wall, roof, ridge] = ['wall', 'roof', 'ridge'].map(tier => host(tier))
// From 1846 the 1808 parcel epfl1808-9205 replaces the stock neighbour osm-20223010-1716eab5c61ac19d. The other
// neighbour, osm-19269990-181421c05162c7ab, was kept only for listed edges that are retired in 1913, so the
// parcel at its anchor stands there too (research/data/domestic-facade-retirements.json).
const retired = features.find(({ properties: p }) => p.building_id === 'osm-19269990-181421c05162c7ab' && p.tier === 'wall')
const neighbors = [wallAt([retired.properties.building_lon, retired.properties.building_lat], 5).properties.building_id,
  'epfl1808-9205'].map(id => at1913.find(({ properties: p }) => p.building_id === id && p.tier === 'wall'))
// Today draws the stock outline with CTRN 2853584's eaves.
const survey = active(7).find(({ properties: p }) => p.building_id === wallId && p.tier === 'wall')
const source = /IF56361/

test('Fraterna appearance and attribution belong to one October 1912 fragment in both languages', () => {
  assert.deepEqual([wall, roof, ridge].map(({ properties: p }) => [p.base, p.height, p.first, p.last]),
    [[0, 15, 5, 5], [15, 15.95, 5, 5], [15.95, 16.8, 5, 5]])
  assert.deepEqual(wall.geometry.coordinates[0].slice(1, 3), [...edge].reverse())
  const selected = { ...wall.properties, facade_id: id }
  for (const [locale, terms] of [
    ['en', ['B · Depicted', 'C · Inferred', 'D · Placeholder', 'October 1912', 'round-headed', 'rectangular',
      'muted blue', 'darker grey-green', 'alterations between October 1912 and 1913 are unknown']],
    ['it', ['B · Raffigurato', 'C · Inferito', 'D · Segnaposto', 'ottobre 1912', 'tutto sesto', 'rettangolari',
      'scuri azzurri', 'grigio-verdi', 'modifiche tra l’ottobre 1912 e il 1913 restano ignoti']],
  ]) {
    const html = featureCard('1913', 'ordinary-building', locale, selected)
    for (const term of [...terms, 'A 4 033 / IF56361', 'CC0 1.0', 'Auguste Léon', '617a7a43cf8b8968b337e737', '3347–3348']) {
      assert.ok(html.includes(term), term)
    }
    assert.doesNotMatch(featureCard('1913', 'ordinary-building', locale, wall.properties), source)
    // In c. 1886 the 1808 parcel at the wall anchor replaces the stock wall.
    const before = wallAt([wall.properties.building_lon, wall.properties.building_lat], 4)
    for (const feature of [roof, ridge, ...neighbors, before, host('wall', 6), survey]) {
      assert.doesNotMatch(featureCard('1913', 'ordinary-building', locale, { ...feature.properties, facade_id: id }), source)
    }
    for (const edition of ['c1886', '1997', 'today']) {
      assert.doesNotMatch(featureCard(edition, 'ordinary-building', locale, selected), source)
    }
  }
})

test('the 1913 3D scene draws and selects only the registered west fragment', async t => {
  const app = installSceneDoubles()
  t.after(() => app.hooks.deregister())
  async function open(era) {
    await app.open(`/?era=${era}&view=3d&cam=12.34512,45.43581,18.2,62,50`)
    for (let i = 0; i < 100 && !app.maps.at(-1)?.getLayer('period-scene'); i++) await setTimeout(10)
    const map = app.maps.at(-1)
    assert.ok(map.getLayer('period-scene'))
    return map
  }
  const map = await open('1913')
  const scene = app.draw().scene
  const fragment = () => scene.children.find(mesh => mesh.userData.facadeId === id)
  const load = (map, data) => {
    map.querySourceFeatures = () => data
    map.fire('sourcedata', { sourceId: 'buildings', isSourceLoaded: true })
  }
  assert.equal(fragment(), undefined)
  load(map, [{ ...wall, geometry: neighbors[0].geometry }])
  assert.equal(fragment(), undefined)
  map.fire('webglcontextlost')
  load(map, at1913)
  map.fire('webglcontextrestored')
  const mesh = fragment()
  assert.ok(mesh)
  assert.equal(mesh.material.depthWrite, true)

  const origin = maplibregl.MercatorCoordinate.fromLngLat([12.335, 45.435])
  const scale = origin.meterInMercatorCoordinateUnits()
  const toLocal = new Matrix4().makeScale(scale, -scale, scale).setPosition(origin.x, origin.y, 0).invert()
  function local(point) {
    const m = maplibregl.MercatorCoordinate.fromLngLat(point)
    return new Vector3(m.x, m.y, 0).applyMatrix4(toLocal)
  }
  const [a, b] = edge.map(local)
  const along = b.clone().sub(a)
  const west = new Vector3(along.y, -along.x, 0).normalize()
  const at = (u, z) => a.clone().addScaledVector(along, u).setZ(z)
  const fromWest = focus => focus.clone().addScaledVector(west, 7)
  function tint(u, z) {
    const ray = new Raycaster(fromWest(at(u, z)), west.clone().negate())
    const hit = ray.intersectObject(mesh)[0]
    if (hit) return new Color().fromBufferAttribute(mesh.geometry.getAttribute('color'), hit.face.a).getHexString()
  }
  for (const u of [.14, .42]) {
    assert.equal(tint(u, 5.42), '3c3836', 'round head centre')
    assert.equal(tint(u + .039, 5.42), 'bdb4aa', 'arched head narrows upwards')
    assert.equal(tint(u + .055, 4.4), '596b88', 'muted blue shutter')
    assert.equal(tint(u + .055, 8.72), '4f564a', 'rectangular row shutter')
  }
  assert.equal(tint(.585, 5.42), '3c3836', 'cropped third arch')
  assert.equal(tint(.60, 4.4), undefined, 'unphotographed part of third bay')
  assert.equal(tint(.21, 10.3), undefined, 'unphotographed upper wall')

  function click(from, focus, visible) {
    map.foreground = visible.map(feature => {
      const { base, height, tier } = feature.properties
      return { ...feature, layer: { id: { wall: 'city-buildings', roof: 'city-roofs', ridge: 'city-ridges' }[tier],
        type: 'fill-extrusion', paint: { 'fill-extrusion-base': base, 'fill-extrusion-height': height } } }
    })
    const camera = new OrthographicCamera(-10, 10, 10, -10, .1, 100)
    camera.up.set(0, 0, 1)
    camera.position.copy(from)
    camera.lookAt(focus)
    camera.updateMatrixWorld(true)
    const mainMatrix = camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse).multiply(toLocal)
    map.renderLayers(mainMatrix, camera.projectionMatrix)
    app.get('dialog-content').innerHTML = ''
    map.fire('click', { point: app.click, lngLat: map.getCenter() })
    return app.get('dialog-content').innerHTML
  }
  for (const [u, z] of [[.14, 4.4], [.42, 8.5], [.585, 5.42]]) {
    const focus = at(u, z)
    assert.match(click(fromWest(focus), focus, [wall]), source)
  }
  function centre(feature, z) {
    const points = feature.geometry.coordinates[0].slice(0, -1)
    return points.reduce((sum, point) => sum.addScaledVector(local(point), 1 / points.length), new Vector3()).setZ(z)
  }
  const onFace = at(.4, 6)
  const overRoof = centre(ridge, 16.8)
  const controls = [
    [fromWest(at(.75, 4)), at(.75, 4), [wall]],
    [fromWest(at(.4, 12)), at(.4, 12), [wall]],
    [onFace.clone().addScaledVector(west, -27), onFace, [wall]],
    [overRoof.clone().add(new Vector3(0, .01, 25)), overRoof, [ridge, roof, wall]],
    ...neighbors.map(feature => {
      const focus = centre(feature, 4)
      return [fromWest(focus), focus, [feature]]
    }),
  ]
  for (const [from, focus, visible] of controls) {
    const html = click(from, focus, visible)
    assert.ok(html)
    assert.doesNotMatch(html, source)
  }

  map.jumpTo({ zoom: 16 })
  map.fire('zoom')
  assert.equal(fragment(), undefined)
  for (const [era, index] of [['c1886', 4], ['1997', 6], ['today', 7]]) {
    const other = await open(era)
    load(other, active(index))
    assert.ok(!app.draw().scene.children.some(mesh => mesh.userData.facadeId === id), era)
  }
})
