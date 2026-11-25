import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import maplibregl from 'maplibre-gl'
import Pbf from 'pbf'
import { Raycaster, Scene, Vector3 } from 'three'
import { attachGhettoNuovoFrontage, ghettoNuovoFrontage } from '../src/ghetto-nuovo-frontage.js'

test('the Ghetto Nuovo frontage uses the same inventory edge in Today and 1997', () => {
  const tile = new URL('../public/city/tiles/16/35011/23459.pbf', import.meta.url)
  const { buildings } = new VectorTile(new Pbf(readFileSync(tile))).layers
  const { edge: [south, north], wallId, wallHeight } = ghettoNuovoFrontage
  for (const edition of [6, 7]) {
    const feature = Array.from({ length: buildings.length }, (_, i) => buildings.feature(i)).find(({ properties }) =>
      properties.building_id === wallId && properties.tier === 'wall' &&
      properties.first <= edition && properties.last >= edition)
    assert.ok(feature)
    assert.equal(feature.properties.height, wallHeight)
    const [ring] = feature.toGeoJSON(35011, 23459, 16).geometry.coordinates
    const index = ring.findIndex(([lng, lat]) => lng === north[0] && lat === north[1])
    assert.deepEqual(ring.slice(index, index + 2), [north, south])
  }
})

test('only Today draws the two upper window rows and both evidence picks face the campo', () => {
  const scene = new Scene()
  const map = { getZoom: () => 18, on() {}, off() {} }
  const [south, north] = ghettoNuovoFrontage.edge
  const origin = maplibregl.MercatorCoordinate.fromLngLat(south)
  const end = maplibregl.MercatorCoordinate.fromLngLat(north)
  const scale = origin.meterInMercatorCoordinateUnits()
  const edge = new Vector3((end.x - origin.x) / scale, (origin.y - end.y) / scale, 0)
  const outward = new Vector3(edge.y, -edge.x, 0).normalize()
  function pick(mesh, along, height, side = 1) {
    const from = edge.clone().multiplyScalar(along).addScaledVector(outward, 5 * side)
    from.z = height
    return new Raycaster(from, outward.clone().multiplyScalar(-side)).intersectObject(mesh, false)
  }
  assert.equal(attachGhettoNuovoFrontage(map, scene, '1913', origin, scale), undefined)
  for (const edition of ['today', '1997']) {
    const remove = attachGhettoNuovoFrontage(map, scene, edition, origin, scale)
    const [pickPlane] = scene.children
    assert.equal(pickPlane.material.visible, false)
    assert.equal(pickPlane.children.length, edition === 'today' ? 1 : 0)
    if (edition === 'today') {
      const [windows] = pickPlane.children
      // Two rectangles per window, each with two triangles.
      assert.equal(windows.geometry.getAttribute('position').count, 8 * 2 * 6)
      for (const x of [0.57, 0.72, 0.81, 0.945]) {
        for (const z of [9.5, 13]) assert.ok(pick(windows, x, z).length)
      }
    }
    assert.ok(pick(pickPlane, 0.75, 9).length)
    assert.equal(pick(pickPlane, 0.75, 9, -1).length, 0)
    assert.equal(pick(pickPlane, 0.25, 9).length, 0)
    assert.equal(pick(pickPlane, 0.75, 15.2).length, 0)
    remove()
    assert.equal(scene.children.length, 0)
  }
})
