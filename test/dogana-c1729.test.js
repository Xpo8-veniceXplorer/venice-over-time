import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { setTimeout } from 'node:timers/promises'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import maplibregl from 'maplibre-gl'
import { Matrix4, OrthographicCamera, Raycaster, Vector3 } from 'three'
import { doganaC1729, doganaWarehouseHeight } from '../src/dogana-c1729.js'
import { grandCanalMouthView } from '../src/grand-canal-mouth.js'
import { featureCard } from '../src/review-reader.js'
import { installSceneDoubles } from './support/scene-entry.js'

const { MercatorCoordinate } = maplibregl
const tile = new URL('../public/city/tiles/16/35013/23463.pbf', import.meta.url)
const buildings = new VectorTile(new Pbf(readFileSync(tile))).layers.buildings
const warehouse = Array.from({ length: buildings.length }, (_, index) => buildings.feature(index))
  // The belvedere stands on the warehouse wall in c. 1729. In 1500 the traced predecessor and from 1846
  // the 1808 parcels replace the modern warehouse outline.
  .filter(({ properties: p }) => p.building_id === 'osm-19269730-6bfe1bc016e5b557' && p.first === 1 && p.last === 1)
const wall = warehouse.find(({ properties }) => properties.tier === 'wall').toGeoJSON(35013, 23463, 16)
const roof = warehouse.find(({ properties }) => properties.tier === 'roof')
const title = /Dogana da Mar · belvedere/

async function waitFor(predicate) {
  for (let i = 0; i < 100 && !predicate(); i++) await setTimeout(10)
  assert.ok(predicate())
}

function drawToward(layer, target, offset) {
  const origin = MercatorCoordinate.fromLngLat([12.335, 45.435])
  const scale = origin.meterInMercatorCoordinateUnits()
  const localToMercator = new Matrix4().makeScale(scale, -scale, scale).setPosition(origin.x, origin.y, 0)
  const camera = new OrthographicCamera(-60, 60, 45, -45, .1, 250)
  camera.position.copy(target).add(offset)
  camera.up.set(0, 0, 1)
  camera.lookAt(target)
  camera.updateMatrixWorld()
  const mainMatrix = camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse).multiply(localToMercator.invert())
  layer.render({ isContextLost: () => false, drawingBufferWidth: 800, drawingBufferHeight: 600 }, {
    defaultProjectionData: { mainMatrix: mainMatrix.elements }, projectionMatrix: camera.projectionMatrix.elements,
  })
}

test('Dogana evidence describes the belvedere and its limits in both languages', () => {
  for (const [locale, crown, limits] of [
    ['en', 'two bronze Atlantes', 'exact historical colours'],
    ['it', 'due atlanti bronzei', 'colori storici esatti'],
  ]) {
    const card = featureCard('c1729', doganaC1729.id, locale, { id: doganaC1729.id })
    assert.match(card, title)
    for (const phrase of [crown, limits, 'RCIN 400519', 'collection/400520', '15183', '1682', '31 m']) {
      assert.ok(card.includes(phrase), phrase)
    }
    for (const id of ['1500', '1846']) {
      assert.doesNotMatch(featureCard(id, doganaC1729.id, locale), title)
    }
    for (const feature of [wall, roof]) {
      assert.doesNotMatch(featureCard('c1729', 'ordinary-building', locale, feature.properties), title)
    }
  }
})

test('the saved canal-mouth scene picks the tower and crown above the ordinary warehouse', async t => {
  const app = installSceneDoubles()
  t.after(() => app.hooks.deregister())
  const camera = grandCanalMouthView.camera
  const saved = camera.center.concat(camera.zoom, camera.pitch, camera.bearing).join(',')
  const view = '&view=3d&place=santa-maria-della-salute&cam=' + saved
  const tower = scene => scene.children.find(object => object.name === 'Dogana da Mar belvedere')
  const roofChunks = scene => scene.children.flatMap(object => object.children)
    .filter(child => child.userData.ordinaryReviews)
  await app.open('/?era=c1729' + view)
  await waitFor(() => app.maps.at(-1)?.getLayer('period-scene'))
  const map = app.maps.at(-1)
  const layer = map.getLayer('period-scene')
  assert.equal(map.getPitch(), camera.pitch)
  assert.equal(map.getBearing(), camera.bearing)
  assert.deepEqual(map.getCenter().toArray(), camera.center)
  const scene = app.draw().scene
  const model = tower(scene)
  assert.ok(model)
  assert.ok(scene.children.some(object => object.name === 'Santa Maria della Salute'))

  // The top-down ray hits the sculpture first even when the warehouse
  // extrusion also covers this geographic point.
  map.foreground = [{ ...wall, layer: { id: 'city-buildings', type: 'fill-extrusion',
    paint: { 'fill-extrusion-height': wall.properties.height } } }]
  const cityPick = () => layer.pickCityLandmark(app.click, map)
  app.draw(doganaC1729.coordinate)
  assert.deepEqual(cityPick(), { layer: 'city-landmark', properties: { id: doganaC1729.id } })

  // View the dark arched opening from the basin side, then pick through
  // the normal click handler to check the owning evidence card.
  const lift = doganaWarehouseHeight - 5
  assert.equal(wall.properties.height, doganaWarehouseHeight)
  const opening = model.localToWorld(new Vector3(0, -2.92, 9.65 + lift))
  const basin = model.localToWorld(new Vector3(0, -100, 30 + lift)).sub(opening)
  drawToward(layer, opening, basin)
  assert.equal(cityPick()?.properties.id, doganaC1729.id)
  const click = () => map.fire('click', { point: app.click, lngLat: map.getCenter() })
  click()
  assert.match(app.get('dialog-content').innerHTML, title)

  // From the warehouse side a real pitched-roof triangle hides the low
  // back of the tower. The taller authored meshes remain independently pickable.
  const toe = model.localToWorld(new Vector3(0, 3.5, 5.02 + lift))
  const roofRay = new Raycaster(model.localToWorld(new Vector3(0, 12, 50 + lift)), new Vector3(0, 0, -1))
  await waitFor(() => {
    app.draw()
    return roofRay.intersectObjects(roofChunks(scene))[0]?.point.z > toe.z
  })
  const [roofHit] = roofRay.intersectObjects(roofChunks(scene))
  assert.ok(roofHit?.point.z > toe.z)
  drawToward(layer, toe, roofHit.point.clone().sub(toe).normalize().multiplyScalar(70))
  assert.equal(layer.pickLandmark(app.click, map.getCanvas()), doganaC1729.id)
  assert.equal(cityPick(), undefined)
  click()
  assert.match(app.get('dialog-content').innerHTML, /osm-19269730-6bfe1bc016e5b557/)
  assert.doesNotMatch(app.get('dialog-content').innerHTML, title)

  for (const era of ['1500', '1846']) {
    const loads = map.styleLoads
    await app.open('/?era=' + era + view)
    await waitFor(() => map.styleLoads > loads && map.getLayer('period-scene') !== layer)
    assert.equal(tower(app.draw(doganaC1729.coordinate).scene), undefined)
  }
})
