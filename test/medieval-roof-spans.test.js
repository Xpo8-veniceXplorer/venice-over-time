import assert from 'node:assert/strict'
import test from 'node:test'
import maplibregl from 'maplibre-gl'
import { earlyBlockRoofGroup, roofPitch } from '../src/early-block-roofs.js'

const origin = maplibregl.MercatorCoordinate.fromLngLat([12.35329, 45.43411])
const scale = origin.meterInMercatorCoordinateUnits()
const lngLat = ([x, y]) => new maplibregl.MercatorCoordinate(origin.x + x * scale, origin.y - y * scale).toLngLat().toArray()

test('wide ordinary medieval roofs hold their pitch across the full footprint and keep one pick record', () => {
  // The c. 1200 Castello unit 15800-way-3102 spans about 77 m across its ridge.
  // Exercise that width with a notch and a courtyard crossing several of the valleys.
  const rings = [
    [[0, 0], [77, 0], [77, 25], [60, 25], [60, 18], [49, 18], [49, 25], [0, 25], [0, 0]],
    [[5, 8], [5, 19], [34, 19], [34, 8], [5, 8]],
  ]
  const geometry = { type: 'Polygon', coordinates: rings.map(ring => ring.map(lngLat)) }
  for (const [roof, height] of [['straw-thatch', 3.1], ['shingle', 6.2], ['clay-roof-tile', 8.88]]) {
    const properties = { id: 'wide-house', kind: 'roof-unit', wall: 'timber', roof, height, ridge: 0 }
    const group = earlyBlockRoofGroup({ parts: [{ properties, geometry }] }, origin, scale)
    const surface = group.children.find(mesh => mesh.material.name === 'early-block-roof-' + roof)
    const points = surface.geometry.getAttribute('position').array
    const { ids, faces } = surface.geometry.userData.faceRecords
    assert.equal(faces.length, points.length / 9)
    assert.ok(faces.every(face => ids[face] === properties.id))
    let area = 0
    for (let i = 0; i < points.length; i += 9) {
      const [ax, ay, az, bx, by, bz, cx, cy, cz] = points.subarray(i, i + 9)
      const x = (ax + bx + cx) / 3, y = (ay + by + cy) / 3
      assert.ok(!(x > 5 && x < 34 && y > 8 && y < 19), 'open court')
      assert.ok(!(x > 49 && x < 60 && y > 18), 'open notch')
      area += ((bx - ax) * (cy - ay) - (by - ay) * (cx - ax)) / 2
      for (const [dx, dz] of [[bx - ax, bz - az], [cx - ax, cz - az]]) {
        assert.ok(Math.abs(Math.abs(dz) - Math.abs(dx) * Math.tan(roofPitch[roof] * Math.PI / 180)) < 1e-5, roof)
      }
      assert.ok(Math.max(az, bz, cz) <= height + Math.min(height, 4.5) + 1e-5)
    }
    assert.ok(Math.abs(area - (77 * 25 - 11 * 7 - 29 * 11)) < 0.001, roof)
    for (const mesh of group.children) {
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  }
})
