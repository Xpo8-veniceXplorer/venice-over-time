import assert from 'node:assert/strict'
import test from 'node:test'
import maplibregl from 'maplibre-gl'
import { Raycaster, Vector3 } from 'three'
import { earlyBlockRoofGroup } from '../src/early-block-roofs.js'

const origin = maplibregl.MercatorCoordinate.fromLngLat([12.335, 45.435])
const scale = origin.meterInMercatorCoordinateUnits()
// Metres from the water end towards the bank and across the landing.
const point = (s, t) => [0.8 * s - 0.6 * t, 0.6 * s + 0.8 * t]
const ring = [[0, 0], [4, 0], [4, 2.2], [0, 2.2], [0, 0]].map(([s, t]) => {
  const [x, y] = point(s, t)
  return new maplibregl.MercatorCoordinate(origin.x + x * scale, origin.y - y * scale, 0).toLngLat().toArray()
})
const landing = {
  properties: { id: 'landing', kind: 'landing', wall: 'timber', height: 0.4, conjectural: true, marsh_at_high: true },
  geometry: { type: 'Polygon', coordinates: [ring] },
}
const blocks = { edition: 'c840', parts: [landing] }

test('timber boards and recessed joints share one pickable deck where water meets a sloping bank', () => {
  const rise = (x, y) => Math.max(0, (0.8 * x + 0.6 * y - 4 / 3) * 0.25)
  const ground = lngLat => {
    const p = maplibregl.MercatorCoordinate.fromLngLat(lngLat)
    return rise((p.x - origin.x) / scale, (origin.y - p.y) / scale)
  }
  const group = earlyBlockRoofGroup(blocks, origin, scale, '', { ground })
  assert.equal(group.children.length, 3) // deck, sides and shadow
  const deck = group.children.find(child => child.material.name === 'early-block-roof-conjectural-timber')
  const { ids, faces } = deck.geometry.userData.faceRecords
  const positions = deck.geometry.getAttribute('position')
  const shades = deck.geometry.getAttribute('color')
  assert.equal(deck.material.vertexColors, true)
  assert.equal(shades.count, positions.count)
  assert.equal(faces.length, positions.count / 3)
  assert.equal(faces.length, 64) // one span on water and one up the bank
  let area = 0
  for (let i = 0; i < positions.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map(j => new Vector3().fromBufferAttribute(positions, i + j))
    for (const { x, y, z } of [a, b, c]) {
      const s = 0.8 * x + 0.6 * y, t = -0.6 * x + 0.8 * y
      assert.ok(s >= -1e-5 && s <= 4.00001 && t >= -1e-5 && t <= 2.20001)
      assert.ok(z - rise(x, y) >= 0.36 && z - rise(x, y) <= 0.40001)
    }
    const twice = b.sub(a).cross(c.sub(a)).z
    assert.ok(twice > 0)
    area += twice / 2
  }
  assert.ok(Math.abs(area - 4 * 2.2) < 1e-5)
  for (const s of [0.1, 2, 3.9]) {
    for (let i = 1; i < 12; i++) {
      const [x, y] = point(s, 2.2 * i / 12)
      const [hit] = new Raycaster(new Vector3(x, y, 3), new Vector3(0, 0, -1)).intersectObject(deck)
      assert.equal(ids[faces[hit.faceIndex]], landing.properties.id)
      const depth = rise(x, y) + 0.4 - hit.point.z
      assert.ok(i % 2 ? Math.abs(depth) < 1e-5 : depth > 0.02)
      // Both sides of every joint stay darker than the boards on either slope.
      for (const edge of [-0.01, 0.01]) {
        const [a, b] = point(s, 2.2 * i / 12 + edge)
        const [pick] = new Raycaster(new Vector3(a, b, 3), new Vector3(0, 0, -1)).intersectObject(deck)
        for (const vertex of [pick.face.a, pick.face.b, pick.face.c]) {
          const light = shades.getX(vertex)
          assert.ok(i % 2 ? light === 1 : light > 0 && light < 1)
          assert.equal(shades.getY(vertex), light)
          assert.equal(shades.getZ(vertex), light)
        }
      }
    }
  }
})

test('a level deck needs only one span across its full length', () => {
  const group = earlyBlockRoofGroup(blocks, origin, scale)
  const deck = group.children.find(child => child.material.name === 'early-block-roof-conjectural-timber')
  assert.equal(deck.geometry.userData.faceRecords.faces.length, 32)
})

test('the deck stays out of evidence views and disappears with its house at high water', () => {
  assert.equal(earlyBlockRoofGroup(blocks, origin, scale, 'position').children.length, 0)
  assert.equal(earlyBlockRoofGroup(blocks, origin, scale, '', { water: 'high' }).children.length, 0)
})
