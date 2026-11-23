import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import maplibregl from 'maplibre-gl'
import Pbf from 'pbf'
import { Color, Scene, ShaderLib } from 'three'
import { attachOrdinaryFacades } from '../src/ordinary-facades.js'
import { appearanceFor as periodAppearance, periodMaterials } from '../src/period-materials.js'

const { LngLatBounds, MercatorCoordinate } = maplibregl
const origin = MercatorCoordinate.fromLngLat([12.335, 45.435])
const scale = origin.meterInMercatorCoordinateUnits()
const nearby = new LngLatBounds([12.3350, 45.4373], [12.3369, 45.4388])
const gradeC = (value, sourceIds = ['trial-source']) => ({ value, grade: 'C', sourceIds })
const profiles = { '1500': 'gothic-house', c1729: 'early-modern-house', today: 'modern-house' }
const appearanceFor = (era) => ({
  wall: gradeC('lime-plaster'),
  trim: gradeC('istrian-stone'),
  roof: gradeC('clay-roof-tile'),
  colour: gradeC('#c59f76'),
  facade: gradeC(profiles[era]),
})

function mapWith(features, zoom = 17) {
  const listeners = new Map()
  return {
    zoom,
    bounds: nearby,
    queries: 0,
    features,
    listeners,
    getZoom() { return this.zoom },
    getBounds() { return this.bounds },
    getSource(id) { assert.equal(id, 'buildings'); return {} },
    querySourceFeatures(id, { sourceLayer }) {
      assert.equal(id, 'buildings')
      assert.equal(sourceLayer, 'buildings')
      this.queries++
      return this.features
    },
    on(type, listener) { listeners.set(type, listener) },
    off(type, listener) {
      assert.equal(listeners.get(type), listener)
      listeners.delete(type)
    },
    triggerRepaint() {},
    emit(type, event) { listeners.get(type)?.(event) },
  }
}

const west = { x: 35013, y: 23461, z: 16 }
const east = { ...west, x: west.x + 1 }
const extent = 4096 * 2 ** west.z

// Fixture coordinates refer to the west tile's grid, including the shared buffer.
function lngLat(x, y) {
  return new MercatorCoordinate((west.x * 4096 + x) / extent, (west.y * 4096 + y) / extent).toLngLat().toArray()
}

function wall(tile, left, right, props = {}, south = 3030, north = 2900) {
  return {
    tile,
    properties: {
      tier: 'wall', base: 0, height: 9, first: 0, last: 7,
      building_id: 'osm-trial-house', building_lon: 12.3369, building_lat: 45.438,
      height_source: 'atlas-modern-massing', ...props,
    },
    geometry: {
      type: 'Polygon',
      coordinates: [[lngLat(left, north), lngLat(right, north), lngLat(right, south),
        lngLat(left, south), lngLat(left, north)]],
    },
  }
}

function compile(material) {
  const shader = { ...ShaderLib.standard, uniforms: {} }
  material.onBeforeCompile(shader)
  assert.match(shader.vertexShader, /vFacadePosition = facadePosition;/)
  assert.match(shader.fragmentShader, /diffuseColor = facadeColour\(diffuseColor\.rgb\);/)
  assert.match(shader.fragmentShader, /if \(alpha \* detail == 0\.0\) discard;/)
  assert.equal(material.transparent, true)
  assert.equal(material.depthWrite, false)
  return shader.uniforms
}

function wallLayouts(geometry) {
  const { position, facadeLayout } = geometry.attributes
  return Array.from({ length: position.count / 4 }, (_, i) => {
    const offset = i * 4
    return {
      start: [position.getX(offset), position.getY(offset)],
      end: [position.getX(offset + 1), position.getY(offset + 1)],
      spacing: facadeLayout.getX(offset),
      bays: facadeLayout.getZ(offset),
      entrance: facadeLayout.getW(offset),
    }
  }).sort((a, b) => a.start[0] - b.start[0] || a.start[1] - b.start[1] || a.end[0] - b.end[0] || a.end[1] - b.end[1])
}

test('complete canonical wall edges are rendered once through a buffered tile seam', () => {
  const left = 4080
  const right = 4210
  const clipped = wall(west, left, 4096 + 64)
  const complete = wall(east, left, right)
  const reversed = { ...complete, geometry: { ...complete.geometry, coordinates: [complete.geometry.coordinates[0].toReversed()] } }
  const map = mapWith([clipped, complete, reversed])
  const scene = new Scene()
  const dispose = attachOrdinaryFacades(map, scene, '1500', origin, scale, appearanceFor)
  assert.equal(scene.children.length, 1)
  const { geometry, material } = scene.children[0]
  assert.equal(geometry.attributes.position.count, 16)
  assert.equal(geometry.index.count, 24)
  const expectedLength = (right - left) / extent / scale
  const { facadePosition, facadeLayout, facadeTrim, position, normal, color } = geometry.attributes
  const expectedColour = new Color('#c59f76')
  assert.ok(Math.abs(color.getX(0) - expectedColour.r) < 1e-6)

  const centre = MercatorCoordinate.fromLngLat(lngLat((left + right) / 2, (2900 + 3030) / 2))
  const centreX = (centre.x - origin.x) / scale
  const centreY = (origin.y - centre.y) / scale
  for (let i = 0; i < position.count; i += 4) {
    assert.ok(Math.abs(facadePosition.getX(i + 1) - facadePosition.getX(i) - expectedLength) < 1e-5)
    assert.equal(facadePosition.getY(i + 2), 9)
    assert.equal(facadeLayout.getY(i), 3)
    assert.equal(facadeTrim.getX(i), 1)
    const edgeX = (position.getX(i) + position.getX(i + 1)) / 2 - centreX
    const edgeY = (position.getY(i) + position.getY(i + 1)) / 2 - centreY
    assert.ok(normal.getX(i) * edgeX + normal.getY(i) * edgeY > 0)
  }
  const uniforms = compile(material)
  assert.ok(uniforms.facadePeriod.value.z > 0)
  assert.ok(uniforms.facadeStone.value.equals(new Color(periodMaterials['istrian-stone'].baseColor)))
  const snapshot = wallLayouts(geometry)
  assert.equal(snapshot.filter(wall => wall.entrance).length, 1)
  dispose()

  map.features = [reversed, complete, clipped]
  const rebuilt = attachOrdinaryFacades(map, scene, '1500', origin, scale, appearanceFor)
  assert.deepEqual(wallLayouts(scene.children[0].geometry), snapshot)
  rebuilt()
})

test('dated footprints leave party and courtyard walls blank and limit alley frontage', () => {
  const house = wall(west, 2660, 2910, {}, 3050)
  house.geometry.coordinates.push(wall(west, 2720, 2760, {}, 3010, 2950).geometry.coordinates[0].toReversed())
  const party = wall(west, 2580, 2660, { building_id: 'party' }, 3050)
  const acrossAlley = wall(west, 2932, 2990, { building_id: 'alley' }, 3050)
  const later = wall(west, 2660, 2910, { building_id: 'later', first: 7 }, 2900, 2850)
  const scene = new Scene()
  const dispose = attachOrdinaryFacades(mapWith([house, party, acrossAlley, later]), scene, '1500', origin, scale, appearanceFor)
  const walls = wallLayouts(scene.children[0].geometry)
  assert.equal(walls.length, 3)
  const [alley] = walls.filter(({ start, end }) => start[0] === end[0])
  const eastEdge = MercatorCoordinate.fromLngLat(lngLat(2910, 2900))
  assert.ok(Math.abs(alley.start[0] - (eastEdge.x - origin.x) / scale) < 1e-4)
  assert.equal(alley.bays, 2)
  assert.equal(alley.entrance, 0)
  const broad = walls.filter(({ start, end }) => start[1] === end[1])
  assert.equal(broad.length, 2)
  assert.ok(broad.every(({ bays, spacing }) => bays === 3 && spacing > 2.5))
  assert.equal(broad.filter(({ entrance }) => entrance).length, 1)
  dispose()
})

test('zoom, loaded tiles, edition, category, and evidence control attachment and disposal', () => {
  const map = mapWith([], 16)
  const scene = new Scene()
  const eligible = wall(west, 2830, 2950)
  const other = (id, props = {}) => wall(west, 2550, 2650, { building_id: id, ...props })
  const asked = new Set()
  const appearance = (era, buildingId) => {
    asked.add(buildingId)
    const record = appearanceFor(era)
    if (buildingId === 'osm-none') record.facade.value = 'none'
    if (buildingId === 'osm-documented') record.facade.grade = 'B'
    if (buildingId === 'osm-unsourced') record.facade.sourceIds = []
    return record
  }

  const unsupported = attachOrdinaryFacades(map, scene, 'c1346', origin, scale, appearance)
  assert.equal(map.listeners.size, 0)
  unsupported()
  const dispose = attachOrdinaryFacades(map, scene, 'c1729', origin, scale, appearance)
  assert.equal(map.queries, 0)
  map.zoom = 16.75
  map.emit('zoom')
  assert.equal(map.queries, 0)
  map.zoom = 16.76
  map.emit('zoom')
  assert.equal(scene.children.length, 0)
  map.features = [
    { ...eligible, tile: { ...west, z: 15 } }, eligible,
    other('osm-later', { first: 7 }), other('osm-roof', { tier: 'roof' }),
    other('osm-19269730-cb867f47dd06c397'), other('atlas-transport-1'),
    other('osm-retired', { last: 0 }), other('osm-outside-trial', { building_lon: 12.33 }),
    other('osm-none'), other('osm-documented'), other('osm-unsourced'),
  ]
  map.emit('sourcedata', { sourceId: 'roads', isSourceLoaded: true })
  assert.equal(scene.children.length, 0)
  map.emit('sourcedata', { sourceId: 'buildings', isSourceLoaded: true })

  const [mesh] = scene.children
  assert.equal(mesh.geometry.attributes.position.count, 16)
  const uniforms = compile(mesh.material)
  assert.equal(uniforms.facadePeriod.value.z, 0)
  assert.ok(uniforms.facadeFade.value > 0 && uniforms.facadeFade.value < 0.001)
  assert.deepEqual(asked, new Set(['osm-trial-house', 'osm-none', 'osm-documented', 'osm-unsourced']))
  map.emit('moveend')
  assert.equal(scene.children[0], mesh)

  let geometryDisposals = 0
  let materialDisposals = 0
  mesh.geometry.addEventListener('dispose', () => geometryDisposals++)
  mesh.material.addEventListener('dispose', () => materialDisposals++)
  const queries = map.queries
  const strengths = [16.99, 17.01, 17.20, 17.65, 18].map(zoom => {
    map.zoom = zoom
    map.emit('zoom')
    assert.equal(scene.children[0], mesh)
    return uniforms.facadeFade.value
  })
  const [before, after, halfway, full, close] = strengths
  assert.ok(before > 0 && after > before && after - before < 0.04)
  assert.ok(Math.abs(halfway - 0.5) < 1e-6)
  assert.equal(full, 1)
  assert.equal(close, 1)
  assert.equal(map.queries, queries)
  map.zoom = 16.75
  map.emit('zoom')
  assert.equal(uniforms.facadeFade.value, 0)
  assert.equal(scene.children.length, 0)
  assert.equal(geometryDisposals, 1)
  assert.equal(materialDisposals, 0)
  map.zoom = 17
  map.emit('zoom')
  assert.equal(scene.children.length, 1)
  scene.children[0].geometry.addEventListener('dispose', () => geometryDisposals++)
  dispose()
  assert.equal(scene.children.length, 0)
  assert.equal(map.listeners.size, 0)
  assert.equal(geometryDisposals, 2)
  assert.equal(materialDisposals, 1)
})

test('the shipped Rialto tile supplies distinct ordinary walls and profiles for the trial editions', () => {
  const tilePath = new URL('../public/city/tiles/16/35013/23461.pbf', import.meta.url)
  const layer = new VectorTile(new Pbf(readFileSync(tilePath))).layers.buildings
  const features = Array.from({ length: layer.length }, (_, i) => {
    const feature = layer.feature(i)
    return { ...feature.toGeoJSON(west.x, west.y, west.z), tile: west }
  })
  const counts = new Map()
  const periods = new Map()
  for (const era of Object.keys(profiles)) {
    const scene = new Scene()
    const dispose = attachOrdinaryFacades(mapWith(features, 17.5), scene, era, origin, scale, periodAppearance)
    assert.equal(scene.children.length, 1)
    const [{ geometry, material }] = scene.children
    counts.set(era, geometry.index.count)
    periods.set(era, compile(material).facadePeriod.value.toArray())
    const walls = wallLayouts(geometry)
    assert.ok(walls.filter(({ entrance }) => entrance).length > 10)
    assert.ok(walls.length > 100)
    assert.ok(walls.every(({ bays }) => bays <= (era === '1500' ? 3 : 4)))
    dispose()
  }
  assert.notEqual(counts.get('1500'), counts.get('today'))
  assert.notDeepEqual(periods.get('1500'), periods.get('c1729'))
  assert.notDeepEqual(periods.get('c1729'), periods.get('today'))
})
