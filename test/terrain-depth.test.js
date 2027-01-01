import assert from 'node:assert/strict'
import test from 'node:test'
import maplibregl from 'maplibre-gl'
import { shareTerrainDepth } from '../src/terrain-depth.js'

// Node has no WebGL, so this keeps the buffers, textures and framebuffers MapLibre makes and deletes.
function webgl() {
  const live = { Renderbuffer: new Set(), Texture: new Set(), Framebuffer: new Set() }
  let framebuffer
  const calls = {
    getExtension: () => null,
    getParameter: () => 4096,
    bindFramebuffer: (_, target) => { framebuffer = target },
    checkFramebufferStatus: () => 'FRAMEBUFFER_COMPLETE',
    framebufferRenderbuffer: (_, attachment, __, buffer) => { framebuffer[attachment] = buffer },
    framebufferTexture2D: (_, attachment, __, texture) => { framebuffer[attachment] = texture },
  }
  for (const kind of Object.keys(live)) {
    calls['create' + kind] = () => {
      const object = {}
      live[kind].add(object)
      return object
    }
    calls['delete' + kind] = object => { live[kind].delete(object) }
  }
  const gl = new Proxy(calls, { get: (target, name) => target[name] ?? (/^[A-Z]/.test(String(name)) ? name : () => ({})) })
  return { gl, live }
}

// MapLibre's own map, painter, terrain and pool, without the page and the tiles.
function terrainMap() {
  const map = Object.create(maplibregl.Map.prototype)
  const context = () => {
    const next = webgl()
    map._canvas = { addEventListener() {}, getContext: () => next.gl }
    map._setupPainter()
    return next.live
  }
  map._canvasContextAttributes = {}
  map.terrain = null
  map.transform = { setMinElevationForCurrentTile() {}, setElevation() {}, center: new maplibregl.LngLat(12.3, 45.4), tileZoom: 12 }
  map.style = {
    _checkLoaded() {}, on() {}, off() {}, _layers: {},
    tileManagers: { relief: { reload() {}, _source: {}, getTileByID() {}, _outOfViewCache: { getByKey() {} } } },
  }
  return { map, context }
}

function drape(map, count) {
  map.setTerrain({ source: 'relief' })
  const { pool } = map.painter.renderToTexture
  return Array.from({ length: count }, () => {
    const object = pool.getOrCreateFreeObject()
    pool.useObject(object)
    return object.fbo.framebuffer
  })
}

const upgrade = 'MapLibre’s terrain pool changed. From 6.0.0 it shares the buffer itself: then remove src/terrain-depth.js'

test('every terrain texture draws with one shared depth and stencil buffer', () => {
  const { map, context } = terrainMap()
  const live = context()
  shareTerrainDepth(map)
  const framebuffers = drape(map, 8)
  assert.equal(live.Renderbuffer.size, 1, upgrade)
  const [shared] = live.Renderbuffer
  for (const framebuffer of framebuffers) assert.equal(framebuffer.DEPTH_STENCIL_ATTACHMENT, shared)
  assert.equal(new Set(framebuffers.map(framebuffer => framebuffer.COLOR_ATTACHMENT0)).size, 8, 'each keeps its own colour')

  map.setTerrain(null)
  assert.deepEqual(Object.values(live).map(objects => objects.size), [0, 0, 0], 'removing the terrain frees everything')
})

test('MapLibre alone still gives each terrain texture its own buffer', () => {
  const { map, context } = terrainMap()
  const live = context()
  drape(map, 8)
  assert.equal(live.Renderbuffer.size, 8, upgrade)
})

test('terrain set again, or after a lost context, shares a new buffer', () => {
  const { map, context } = terrainMap()
  const first = context()
  shareTerrainDepth(map)
  drape(map, 3)
  const [before] = first.Renderbuffer
  map.setTerrain(null)
  drape(map, 3)
  assert.equal(first.Renderbuffer.size, 1)
  assert.ok(!first.Renderbuffer.has(before))

  const restored = context()
  const framebuffers = drape(map, 3)
  assert.equal(restored.Renderbuffer.size, 1)
  for (const framebuffer of framebuffers) assert.ok(restored.Renderbuffer.has(framebuffer.DEPTH_STENCIL_ATTACHMENT))
})

test('a pool of another shape is left alone', () => {
  const { map } = terrainMap()
  shareTerrainDepth(map)
  for (const renderToTexture of [null, {}, { pool: {} }]) {
    map.painter = { renderToTexture }
    map.fire('terrain')
    assert.deepEqual(map.painter, { renderToTexture })
  }
})
