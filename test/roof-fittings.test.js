import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { gunzipSync } from 'node:zlib'
import maplibregl from 'maplibre-gl'
import { BufferGeometry, DoubleSide, Float32BufferAttribute, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Raycaster, Scene, Vector3 } from 'three'
import { evidenceEditionIds } from '../src/city-evidence.js'
import { attachRoofFittings, rialtoRoofFittings, roofFittingsMaxDistance, roofFittingsMinZoom } from '../src/roof-fittings.js'
import { roofscapeBuffers } from '../src/roofscape.js'

const { LngLat, MercatorCoordinate } = maplibregl
const origin = MercatorCoordinate.fromLngLat([12.335, 45.435])
const scale = origin.meterInMercatorCoordinateUnits()
const rialto = [12.335939, 45.438053]

// Test fixtures exercise the renderer without assigning dates or positions to real roofs.
const chimney = {
  featureId: 'fixture-1', kind: 'chimney', coordinate: rialto, roofZ: 14,
  width: 1.5, depth: 1.2, height: 2.75, bearing: 35, editions: ['1500', 'c1729'],
}
const altana = {
  featureId: 'fixture-2', kind: 'altana', coordinate: [12.33561, 45.4381], roofZ: 13.5,
  width: 4, depth: 2, height: 2.5, bearing: 0, editions: ['1500'],
}

function mapFixture() {
  let moving
  let zoom = roofFittingsMinZoom
  let center = LngLat.convert(rialto)
  let paints = 0
  return {
    getZoom: () => zoom,
    getCenter: () => center,
    on(event, callback) { assert.equal(event, 'move'); moving = callback },
    off(event, callback) { assert.equal(event, 'move'); assert.equal(callback, moving); moving = undefined },
    triggerRepaint() { paints++ },
    get paints() { return paints },
    get listening() { return Boolean(moving) },
    move(nextCenter, nextZoom = zoom) {
      center = LngLat.convert(nextCenter)
      zoom = nextZoom
      moving?.()
    },
  }
}

test('roof fittings use exact evidence editions and one instance per placement', () => {
  for (const [edition, expected] of [
    ['c1346', {}], ['1500', { chimney: ['fixture-1', 'fixture-3'], altana: ['fixture-2'] }],
    ['c1729', { chimney: ['fixture-1'] }], ['1846', {}], ['today', { altana: ['fixture-4'] }],
  ]) {
    const map = mapFixture()
    const scene = new Scene()
    const dispose = attachRoofFittings(map, scene, edition, origin, scale, [
      chimney, altana,
      { ...chimney, featureId: 'fixture-3', editions: ['1500'] },
      { ...altana, featureId: 'fixture-4', editions: ['today'] },
    ])
    assert.equal(map.listening, Object.keys(expected).length > 0)
    assert.equal(scene.children.length, Object.keys(expected).length)
    for (const mesh of scene.children) {
      assert.ok(mesh instanceof InstancedMesh)
      const ids = expected[mesh.name.split('/')[1]]
      assert.deepEqual(mesh.userData.featureIds, ids)
      assert.equal(mesh.count, ids.length)
    }
    dispose()
  }
})

test('the Rialto pilot uses the documented Today roof and baked mounting height', async () => {
  assert.equal(rialtoRoofFittings.length, 1)
  const [placement] = rialtoRoofFittings
  assert.deepEqual(placement.editions, ['today'])
  assert.equal(placement.featureId, 'osm-20223010-54bfc881731a438c')

  const assets = new URL('../public/roofscape/', import.meta.url)
  const index = JSON.parse(await readFile(new URL('index.json', assets), 'utf8'))
  const [id, x, y] = index.chunks.find(([key]) => key === '0_0')
  const batches = JSON.parse(gunzipSync(await readFile(new URL(`${id}.json.gz`, assets))))
  const { positions } = roofscapeBuffers(batches, evidenceEditionIds.indexOf('today'), index.quantization)
  const geometry = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3))
  const roof = new Mesh(geometry, new MeshBasicMaterial({ side: DoubleSide }))
  const anchor = MercatorCoordinate.fromLngLat(placement.coordinate)
  const roofOrigin = MercatorCoordinate.fromLngLat(index.origin)
  const roofScale = roofOrigin.meterInMercatorCoordinateUnits()
  const ray = new Raycaster(
    new Vector3((anchor.x - roofOrigin.x) / roofScale - x, (roofOrigin.y - anchor.y) / roofScale - y, 65),
    new Vector3(0, 0, -1),
  )
  const [surface] = ray.intersectObject(roof)
  assert.ok(surface)
  assert.ok(Math.abs(surface.point.z - placement.roofZ) < 0.01)
  geometry.dispose()
  roof.material.dispose()
})

test('roof fittings update visibility and bounds with distance, zoom and bearing', () => {
  const map = mapFixture()
  const scene = new Scene()
  const secondRoof = [12.3495, 45.43805]
  const dispose = attachRoofFittings(map, scene, '1500', origin, scale, [
    altana, { ...altana, featureId: 'fixture-5', coordinate: secondRoof },
  ])
  const [mesh] = scene.children
  const firstBox = mesh.boundingBox.clone()
  const firstSphere = mesh.boundingSphere.clone()
  const anchor = MercatorCoordinate.fromLngLat(altana.coordinate)
  const ratio = anchor.meterInMercatorCoordinateUnits() / scale
  const roofOrigin = new Vector3((anchor.x - origin.x) / scale, (origin.y - anchor.y) / scale, altana.roofZ)
  const matrix = new Matrix4()
  mesh.getMatrixAt(0, matrix)
  const instanceOrigin = new Vector3().setFromMatrixPosition(matrix)
  assert.ok(instanceOrigin.distanceTo(roofOrigin) < 0.001)
  const size = firstBox.getSize(new Vector3())
  assert.ok(Math.abs(size.x - altana.depth * ratio) < 0.001)
  assert.ok(Math.abs(size.y - altana.width * ratio) < 0.001)
  assert.ok(Math.abs(firstBox.max.z - altana.roofZ - altana.height * ratio) < 0.001)
  assert.ok(firstSphere.containsPoint(new Vector3(roofOrigin.x, roofOrigin.y, firstBox.max.z)))

  const edge = MercatorCoordinate.fromLngLat(altana.coordinate)
  const edgeScale = edge.meterInMercatorCoordinateUnits()
  for (const [offset, count] of [[-2, 1], [2, 0]]) {
    edge.x = anchor.x + edgeScale * (roofFittingsMaxDistance + offset)
    map.move(edge.toLngLat())
    assert.equal(mesh.count, count)
    assert.equal(mesh.visible, Boolean(count))
  }

  map.move(secondRoof)
  assert.deepEqual(mesh.userData.featureIds, ['fixture-5'])
  assert.equal(mesh.count, 1)
  assert.ok(mesh.boundingBox.min.x > firstBox.max.x)
  assert.ok(mesh.boundingSphere.center.x > firstSphere.center.x)
  map.move(secondRoof, roofFittingsMinZoom - 0.01)
  assert.equal(mesh.count, 0)
  assert.equal(mesh.visible, false)
  map.move(secondRoof, roofFittingsMinZoom)
  assert.equal(mesh.count, 1)
  assert.equal(mesh.visible, true)
  const before = map.paints
  map.move(secondRoof)
  assert.equal(map.paints, before)
  dispose()
})

test('roof fittings remove the movement listener and release GPU resources once', () => {
  const map = mapFixture()
  const scene = new Scene()
  const dispose = attachRoofFittings(map, scene, '1500', origin, scale, [chimney, altana])
  const resources = scene.children.flatMap(mesh => [mesh, mesh.geometry, mesh.material])
  const releases = []
  for (const resource of resources) resource.addEventListener('dispose', () => { releases.push(resource) })

  const paints = map.paints
  dispose()
  dispose()
  assert.equal(map.paints, paints)
  assert.equal(map.listening, false)
  assert.equal(scene.children.length, 0)
  assert.deepEqual(releases, resources)
})
