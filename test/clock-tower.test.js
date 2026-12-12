import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { setTimeout } from 'node:timers/promises'
import { gunzipSync } from 'node:zlib'
import { VectorTile } from '@mapbox/vector-tile'
import maplibregl from 'maplibre-gl'
import Pbf from 'pbf'
import { Raycaster, Vector3 } from 'three'
import { evidenceAttributes, featureEvidence } from '../src/city-evidence.js'
import { clockTower1500 } from '../src/landmark-clock-tower.js'
import { editionSlot, evidenceEditionIds } from '../src/evidence-editions.js'
import { featureCard } from '../src/review-reader.js'
import { installSceneDoubles } from './support/scene-entry.js'

const stockId = 'osm-4310036220-0596725981fdf3ca'
const { MercatorCoordinate } = maplibregl

test('the 1500 landmark has an open passage in both detail modes', () => {
  for (const overview of [true, false]) {
    const tower = clockTower1500.build(overview)
    function across(x, z) {
      return new Raycaster(new Vector3(x, -8, z), new Vector3(0, 1, 0)).intersectObject(tower)
    }
    assert.equal(across(0, 3).length, 0)
    assert.ok(across(2.4, 3).length)
    assert.ok(across(0, 7.4).length)
    assert.equal(across(0, 11)[0].object.material.name, 'landmark-dial-blue')
  }
})

test('baked stock walls, roof tiles and pitched mesh start after the 1500 tower', () => {
  const focus = MercatorCoordinate.fromLngLat(clockTower1500.coordinate)
  for (let z = 12; z <= 16; z++) {
    const [x, y] = [focus.x, focus.y].map(value => Math.floor(value * 2 ** z))
    const tile = new VectorTile(new Pbf(readFileSync(new URL(`../public/city/tiles/${z}/${x}/${y}.pbf`, import.meta.url)))).layers.buildings
    const stock = Array.from({ length: tile.length }, (_, i) => tile.feature(i).properties)
      .filter(properties => properties.building_id === stockId)
    // The stock keeps its massing from c. 1600, built back from c. 1729, to 1913 and takes the pipeline evidence in 1997 and
    // Today. The wings of 1506 stood in 1600.
    assert.deepEqual(stock.filter(({ last }) => last === 5).map(({ tier, first }) => [tier, first]), [['wall', 0.5], ['roof', 0.5]])
    assert.deepEqual(stock.filter(({ last }) => last === 6).map(({ tier, first }) => [tier, first]), [['wall', 6], ['roof', 6]])
    assert.deepEqual(stock.filter(({ last }) => last === 7).map(({ tier, first }) => [tier, first]), [['wall', 7], ['roof', 7]])
    assert.ok(stock.every(({ first }) => first >= 0.5))
  }

  const { origin, quantization, chunks } = JSON.parse(readFileSync(new URL('../public/roofscape/index.json', import.meta.url)))
  const [chunk, chunkX, chunkY] = chunks.find(([id]) => id === '0_-540')
  const anchor = MercatorCoordinate.fromLngLat(origin)
  const scale = anchor.meterInMercatorCoordinateUnits()
  const x = (focus.x - anchor.x) / scale - chunkX
  const y = (anchor.y - focus.y) / scale - chunkY
  const batches = JSON.parse(gunzipSync(readFileSync(new URL(`../public/roofscape/${chunk}.json.gz`, import.meta.url))))
  const roofAtCore = batches.filter(([, , , vertices]) => {
    for (let i = 0; i < vertices.length; i += 9) {
      const [ax, ay, az, bx, by, bz, cx, cy, cz] = vertices.slice(i, i + 9).map(value => value / quantization)
      if (Math.max(az, bz, cz) > 24 && Math.hypot((ax + bx + cx) / 3 - x, (ay + by + cy) / 3 - y) < 3) return true
    }
    return false
  })
  assert.ok(roofAtCore.length && roofAtCore.every(([first]) => first >= 0.5))
  assert.deepEqual([...new Set(roofAtCore.flatMap(([first, last]) => evidenceEditionIds.map(editionSlot)
    .filter(slot => first <= slot && slot <= last)))].sort(), [0.5, 1, 2, 3, 4, 5, 6, 7])
})

test('a normal Piazza camera draws the dial and resolves the tower in both languages', async t => {
  const app = installSceneDoubles()
  t.after(() => app.hooks.deregister())
  await app.open('/?era=1500&view=3d&cam=12.33877,45.43467,18,43,12')
  for (let i = 0; i < 100 && !app.maps.at(-1)?.getLayer('period-scene'); i++) await setTimeout(10)
  const map = app.maps.at(-1)
  const towerName = 'Clock Tower, central body'
  const { scene, camera } = app.drawCamera()
  const model = scene.children.find(object => object.name === towerName)
  assert.ok(model)
  assert.ok(scene.children.some(object => object.name.startsWith('Medieval Procuratie')))
  assert.equal(model.children.find(mesh => mesh.material.name === 'landmark-dial-blue').material.color.getHexString(), '315473')

  const target = model.localToWorld(new Vector3(0, -4.71, 11)).project(camera)
  const canvas = map.getCanvas()
  const point = { x: (1 + target.x) * canvas.clientWidth / 2, y: (1 - target.y) * canvas.clientHeight / 2 }
  assert.ok(point.x > 0 && point.x < canvas.clientWidth && point.y > 0 && point.y < canvas.clientHeight)
  const pick = map.getLayer('period-scene').pickCityLandmark(point, map)
  assert.deepEqual(pick, { layer: 'city-landmark', properties: { id: clockTower1500.id } })
  map.fire('click', { point, lngLat: map.getCenter() })
  assert.match(app.get('dialog-content').innerHTML, /Clock Tower, central body/)

  const record = featureEvidence('1500', pick.properties.id)
  assert.deepEqual(evidenceAttributes.map(key => record.attributes[key].grade), ['C', 'C', 'C', 'C', 'B', 'B'])
  assert.ok(!record.sourceIds.includes('san-marco-bellini-1496'))
  assert.equal(featureEvidence('c1729', pick.properties.id), undefined)
  for (const [locale, name] of [['en', towerName], ['it', 'Torre dell’Orologio, corpo centrale']]) {
    const card = featureCard('1500', pick.properties.id, locale, pick.properties)
    assert.ok(card.includes(name))
    assert.ok(card.includes('torreorologio.visitmuve.it/en/il-museo/building-and-history/'))
    assert.ok(card.includes('clevelandart.org/art/1949.565'))
  }
})
