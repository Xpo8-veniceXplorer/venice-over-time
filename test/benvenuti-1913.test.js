import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import maplibregl from 'maplibre-gl'
import Pbf from 'pbf'
import { Color, Raycaster, Scene, Vector3 } from 'three'
import { benvenuti1913 } from '../src/benvenuti-1913.js'
import { attachBenvenutiFrontage } from '../src/benvenuti-frontage.js'
import { evidenceEditionIds } from '../src/city-evidence.js'
import { editionSlot } from '../src/evidence-editions.js'

const tile = new URL('../public/city/tiles/16/35013/23461.pbf', import.meta.url)
const buildings = new VectorTile(new Pbf(readFileSync(tile))).layers.buildings
const edition = editionSlot(benvenuti1913.edition)
const { MercatorCoordinate } = maplibregl
const [start, end] = benvenuti1913.edge
const origin = MercatorCoordinate.fromLngLat(start)
const scale = origin.meterInMercatorCoordinateUnits()

function local(point, z = 0) {
  const { x, y } = MercatorCoordinate.fromLngLat(point)
  return new Vector3((x - origin.x) / scale, (origin.y - y) / scale, z)
}

const edge = local(end)
const outward = new Vector3(edge.y, -edge.x, 0).normalize()
const walls = Array.from({ length: buildings.length }, (_, index) => buildings.feature(index))
  .filter(({ properties: p }) => p.tier === 'wall' && p.base === 0 && p.first <= edition && p.last >= edition)
  .map(feature => feature.toGeoJSON(35013, 23461, 16))

test('the portico is registered to a canal-facing edge visible from the two approximate photograph stations', () => {
  const target = walls.find(({ properties }) => properties.building_id === benvenuti1913.wallId)
  assert.equal(target.properties.height, 15.5)
  assert.equal(target.properties.height_grade, 'C')
  const ring = target.geometry.coordinates[0]
  const index = ring.findIndex(([lng, lat]) => lng === end[0] && lat === end[1])
  assert.deepEqual(ring.slice(index, index + 2), [end, start])
  assert.ok(outward.x < 0)

  // A 4 012 is near water level north of Rialto. Fortepan 6842 looks from the bridge.
  for (const [point, height] of [[[12.33611, 45.43868], 2], [[12.33612, 45.43852], 7]]) {
    const camera = local(point, height)
    for (const u of [.20, .40, .60, .80]) {
      const portico = edge.clone().multiplyScalar(u).setZ(2)
      const sightline = portico.clone().sub(camera)
      assert.ok(sightline.dot(outward) < 0)
      const { ray } = new Raycaster(camera, sightline.clone().normalize())
      const intersection = new Vector3()
      for (const { properties, geometry } of walls) {
        const polygons = geometry.type === 'MultiPolygon' ? geometry.coordinates : [geometry.coordinates]
        for (const polygon of polygons) {
          for (const ring of polygon) {
            for (let i = 1; i < ring.length; i++) {
              const a = local(ring[i - 1]), b = local(ring[i])
              const topA = a.clone().setZ(properties.height), topB = b.clone().setZ(properties.height)
              const hit = ray.intersectTriangle(a, b, topA, false, intersection) ||
                ray.intersectTriangle(b, topB, topA, false, intersection)
              assert.ok(!hit || camera.distanceTo(hit) >= sightline.length() - .001, properties.building_id)
            }
          }
        }
      }
    }
  }
})

test('only the 1913 canal-facing strip has frontal geometry inside the wall height', () => {
  const scene = new Scene()
  const listeners = new Set()
  let zoom = 15.9
  const map = {
    getZoom: () => zoom,
    on: (name, update) => { assert.equal(name, 'zoom'); listeners.add(update) },
    off: (name, update) => { assert.equal(name, 'zoom'); assert.ok(listeners.delete(update)) },
  }
  for (const era of evidenceEditionIds.filter(id => id !== benvenuti1913.edition)) {
    assert.equal(attachBenvenutiFrontage(map, scene, era, origin, scale), undefined)
  }
  assert.equal(scene.children.length, 0)
  const remove = attachBenvenutiFrontage(map, scene, benvenuti1913.edition, origin, scale)
  const [mesh] = scene.children
  assert.equal(mesh.visible, false)
  zoom = 18
  for (const update of listeners) update()
  assert.equal(mesh.visible, true)
  assert.equal(mesh.userData.benvenutiFrontage, true)

  function lightness(u, z, side = 1) {
    const from = edge.clone().multiplyScalar(u).addScaledVector(outward, side * 2).setZ(z)
    const [hit] = new Raycaster(from, outward.clone().multiplyScalar(-side)).intersectObject(mesh)
    return hit && new Color().fromBufferAttribute(mesh.geometry.attributes.color, hit.face.a).r
  }
  const shadow = lightness(.30, 2)
  const pier = lightness(.20, 2)
  assert.ok(pier > lightness(.15, 2) && lightness(.15, 2) > shadow)
  for (const centre of [.30, .50, .70]) assert.equal(lightness(centre, 2), shadow)
  for (const centre of [.20, .40, .60, .80]) assert.equal(lightness(centre, 2), pier)
  for (const centre of [.27, .36, .46, .55, .65, .74]) {
    assert.equal(lightness(centre, 9), shadow)
    assert.equal(lightness(centre, 12.6), shadow)
    assert.ok(lightness(centre, 11.2) > shadow)
    assert.ok(lightness(centre + .035, 12.6) > shadow)
  }
  for (const [u, z, side] of [[.08, 2], [.92, 2], [.40, 0], [.40, 15], [.40, 2, -1]]) {
    assert.equal(lightness(u, z, side), undefined)
  }
  remove()
  assert.equal(listeners.size, 0)
  assert.equal(scene.children.length, 0)
})
