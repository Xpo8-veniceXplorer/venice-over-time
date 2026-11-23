import assert from 'node:assert/strict'
import { test } from 'node:test'
import maplibregl from 'maplibre-gl'
import { Raycaster, Vector3 } from 'three'
import { landmarkDefinitions } from '../src/city-landmarks.js'

// Center and bank-side approach points inside the mapped OSM bridge polygons.
const outer = [[12.3501657, 45.4345869], [12.350012, 45.434602], [12.350318, 45.434570]]
const inner = [[12.35021, 45.4348683], [12.350074, 45.434878], [12.350339, 45.434858]]
const editions = [
  ['1500', null, null],
  ['c1729', 'wood', null],
  ['1846', null, null],
  ['c1863', null, 'iron'],
  ['c1886', null, 'iron'],
  ['1913', null, 'iron'],
  ['1997', 'wood', 'wood'],
  ['today', 'wood', 'wood'],
]

test('the Arsenale depicts each documented crossing at its mapped banks in both detail levels', () => {
  for (const [era, outerTone, innerTone] of editions) {
    const { coordinate, bearing, build } = landmarkDefinitions(era).find(site => site.id === 'arsenale')
    const anchor = maplibregl.MercatorCoordinate.fromLngLat(coordinate)
    const scale = anchor.meterInMercatorCoordinateUnits()
    const up = new Vector3(0, 0, 1)
    const down = new Vector3(0, 0, -1)
    for (const overview of [false, true]) {
      const mesh = build(overview)
      const local = point => {
        const position = maplibregl.MercatorCoordinate.fromLngLat(point)
        return new Vector3((position.x - anchor.x) / scale, (anchor.y - position.y) / scale, 10)
          .applyAxisAngle(up, bearing * Math.PI / 180)
      }
      const surface = point => new Raycaster(local(point), down).intersectObject(mesh)[0]

      for (const [crossing, tone] of [[outer, outerTone], [inner, innerTone]]) {
        const [center, ...approaches] = crossing
        const atCrown = surface(center)
        if (!tone) {
          assert.equal(atCrown, undefined, era)
          continue
        }
        assert.equal(atCrown?.object.material.name, 'landmark-' + tone, era)
        assert.ok(atCrown.point.z > 1.5, era)
        const vertices = atCrown.object.geometry.getAttribute('position')
        for (const point of approaches) {
          const atBank = surface(point)
          assert.ok(atBank && atBank.point.z >= 0 && atBank.point.z < 0.2, era)
          const { x, y } = local(point)
          let grounded = false
          for (let i = 0; i < vertices.count; i++) {
            if (Math.abs(vertices.getZ(i)) < 1e-6 && Math.hypot(vertices.getX(i) - x, vertices.getY(i) - y) < 1.8) {
              grounded = true
              break
            }
          }
          assert.ok(grounded, era)
        }
      }

      const channel = new Raycaster(new Vector3(0, -35, 0.6), new Vector3(0, 1, 0))
      assert.deepEqual(channel.intersectObject(mesh), [], era)
    }
  }
})
