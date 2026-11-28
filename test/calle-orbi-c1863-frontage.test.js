import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import maplibregl from 'maplibre-gl'
import Pbf from 'pbf'
import { Raycaster, Scene, ShaderLib, Vector3 } from 'three'
import { evidenceEditionIds } from '../src/city-evidence.js'
import { attachOrdinaryFacades } from '../src/ordinary-facades.js'
import { appearanceFor } from '../src/period-materials.js'

const wallId = 'osm-19269730-cd36371d1833614f'
const vitturiId = 'osm-20223010-5d944044b8bf9c26'
const malipieroId = 'osm-19269730-8d0259e77eb9c94d'
const origin = maplibregl.MercatorCoordinate.fromLngLat([12.335, 45.435])
const scale = origin.meterInMercatorCoordinateUnits()
const extent = 4096 * 2 ** 16
const west = 35014 * 4096
const north = 23461 * 4096
const campoEdge = '2856,3916;2972,4088'
const insetEdge = '2928,3872;2992,3960'
const bounds = new maplibregl.LngLatBounds([12.34115, 45.43683], [12.34213, 45.43736])

function tile(y) {
  const x = 35014
  const z = 16
  const path = new URL(`../public/city/tiles/${z}/${x}/${y}.pbf`, import.meta.url)
  const { buildings } = new VectorTile(new Pbf(readFileSync(path))).layers
  return Array.from({ length: buildings.length }, (_, i) => ({
    ...buildings.feature(i).toGeoJSON(x, y, z), tile: { x, y, z },
  }))
}

const features = [...tile(23461), ...tile(23462)]
const house = features.filter(({ properties }) => properties.building_id === wallId)
// The block roof units replace the stock wall in 1500 and c. 1729, so the wall starts with the 1846 run.
const wall = house.find(({ properties, tile }) =>
  tile.y === 23461 && properties.tier === 'wall' && properties.first <= 3 && properties.last >= 3)

function mount(edition, source = features, initialZoom = 18) {
  const listeners = new Map()
  const map = {
    zoom: initialZoom,
    getZoom() { return this.zoom },
    getBounds: () => bounds,
    getSource: () => ({}),
    querySourceFeatures: () => source,
    triggerRepaint() {},
    on(type, listener) { listeners.set(type, listener) },
    off(type) { listeners.delete(type) },
  }
  const scene = new Scene()
  const dispose = attachOrdinaryFacades(map, scene, edition, origin, scale, appearanceFor)
  return {
    scene, listeners, dispose,
    detail: () => scene.children.filter(mesh => mesh.name === 'calle-orbi-c1863-frontage'),
    zoom(value) {
      map.zoom = value
      listeners.get('zoom')()
    },
  }
}

function local(x, y) {
  return new Vector3((west + x - origin.x * extent) / (scale * extent),
    (origin.y * extent - north - y) / (scale * extent), 0)
}

function grid(position, index) {
  return [Math.round((origin.x + position.getX(index) * scale) * extent) - west,
    Math.round((origin.y - position.getY(index) * scale) * extent) - north]
}

test('the normal façade draws two semicircular openings and a balcony that projects on both sides of the bridge corner', () => {
  const reversed = { ...wall, geometry: { ...wall.geometry,
    coordinates: [wall.geometry.coordinates[0].toReversed()] } }
  const mounted = mount('c1863', [reversed, ...features])
  const [mesh, duplicate] = mounted.detail()
  assert.ok(mesh)
  assert.equal(duplicate, undefined)
  mounted.scene.updateMatrixWorld()
  const corner = local(2972, 4088)
  assert.ok(mesh.position.distanceTo(corner) < 1e-5)
  const campo = local(2856, 3916).sub(corner).normalize()
  const canal = local(3088, 3980).sub(corner).normalize()
  const campoOut = new Vector3(-campo.y, campo.x, 0)
  const canalOut = new Vector3(canal.y, -canal.x, 0)
  function opening(distance, z) {
    const point = corner.clone().addScaledVector(campo, distance).addScaledVector(campoOut, 0.32)
    point.z = z
    return new Raycaster(point, campoOut.clone().negate(), 0, 0.32).intersectObject(mesh)
  }
  for (const centre of [2.45, 4.25]) {
    assert.ok(opening(centre, 3.98).length)
    assert.ok(opening(centre + 0.53, 3.50).length)
    assert.equal(opening(centre + 0.53, 4.02).length, 0)
  }
  assert.equal(opening(3.35, 3.55).length, 0)
  assert.equal(opening(2.45, 4.20).length, 0)
  const upperRail = corner.clone().addScaledVector(campo, 3.35).addScaledVector(campoOut, 0.60)
  upperRail.z = 3.19
  assert.ok(new Raycaster(upperRail, campoOut.clone().negate(), 0, 0.30).intersectObject(mesh).length)

  function deck(tangent, outward, distance, depth) {
    const point = corner.clone().addScaledVector(tangent, distance).addScaledVector(outward, depth)
    point.z = 2.15
    return new Raycaster(point, new Vector3(0, 0, -1), 0, 1.15).intersectObject(mesh)
  }
  for (const [tangent, outward] of [[campo, campoOut], [canal, canalOut]]) {
    const [hit] = deck(tangent, outward, 0.8, 0.42)
    assert.ok(Math.abs(hit.point.z - 1.20) < 1e-5)
    assert.equal(deck(tangent, outward, 1, 0.88).length, 0)
    assert.equal(deck(tangent, outward, 2.75, 0.42).length, 0)
    const lowerRail = corner.clone().addScaledVector(tangent, 0.8).addScaledVector(outward, 1)
    lowerRail.z = 1.79
    assert.ok(new Raycaster(lowerRail, outward.clone().negate(), 0, 0.30).intersectObject(mesh).length)
  }
  assert.ok(deck(campoOut.clone().add(canalOut).normalize(), canal, 0.40, 0).length)
  mesh.geometry.computeBoundingBox()
  assert.ok(mesh.geometry.boundingBox.max.z < wall.properties.height)

  const released = []
  mesh.geometry.addEventListener('dispose', () => released.push('geometry'))
  mesh.material.addEventListener('dispose', () => released.push('material'))
  mounted.zoom(16.5)
  assert.deepEqual(mounted.detail(), [])
  assert.deepEqual(released, ['geometry', 'material'])
  mounted.zoom(17.2)
  assert.ok(mounted.detail()[0].material.opacity > 0 && mounted.detail()[0].material.opacity < 1)
  mounted.zoom(18)
  assert.equal(mounted.detail()[0].material.opacity, 1)
  mounted.listeners.get('webglcontextlost')()
  assert.equal(mounted.detail().length, 0)
  mounted.listeners.get('webglcontextrestored')()
  assert.equal(mounted.detail().length, 1)
  mounted.dispose()
  assert.equal(mounted.scene.children.length, 0)
})

test('only generic openings intersecting the documented campo fragment are suppressed', () => {
  const { scene, dispose } = mount('c1863')
  const { geometry, material } = scene.children.find(mesh => mesh.geometry.userData.domesticFacades)
  const { position, facadePosition, facadeLayout } = geometry.attributes
  const masked = []
  const preserved = []
  for (let offset = 0; offset < position.count; offset += 4) {
    const edge = [grid(position, offset), grid(position, offset + 1)].join(';')
    const limit = facadeLayout.getW(offset)
    if (limit < 0) {
      masked.push(edge)
      assert.ok(Math.abs(facadePosition.getX(offset + 1) + limit - 6) < 1e-5)
      const spacing = facadeLayout.getX(offset)
      const bays = facadeLayout.getZ(offset)
      const centres = Array.from({ length: bays }, (_, i) => (i - (bays - 1) / 2) * spacing)
      assert.equal(centres.filter(centre => centre + 0.47 > -limit).length, 1)
    } else preserved.push(edge)
  }
  assert.deepEqual(masked, [campoEdge])
  assert.ok(preserved.includes(insetEdge))
  const shader = { ...ShaderLib.standard, uniforms: {} }
  material.onBeforeCompile(shader)
  assert.match(shader.fragmentShader, /vFacadeLayout.w < 0.0 && p.x - windowX \+ facadePeriod.x \* 0.5 > -vFacadeLayout.w/)
  dispose()
})

test('the model requires both canonical corner edges on the c. 1863 ground wall', () => {
  for (const edition of evidenceEditionIds.filter(id => id !== 'c1863')) {
    const view = mount(edition)
    assert.equal(view.detail().length, 0, edition)
    view.dispose()
  }
  const cityOther = features.filter(({ properties }) => [vitturiId, malipieroId].includes(properties.building_id))
  assert.equal(new Set(cityOther.map(({ properties }) => properties.building_id)).size, 2)
  const withoutCorner = { ...wall, geometry: { ...wall.geometry,
    coordinates: [wall.geometry.coordinates[0].filter((_, index) => index !== 13)] } }
  for (const subset of [cityOther, house.filter(part => part.properties.tier !== 'wall'),
    [withoutCorner], [wall, ...cityOther].map(part => ({ ...part, tile: { ...part.tile, z: 15 } })),
    house.filter(part => part.tile.y === 23462), [{ ...wall, properties: { ...wall.properties, base: 1 } }]]) {
    const view = mount('c1863', subset)
    assert.equal(view.detail().length, 0)
    view.dispose()
  }
})
