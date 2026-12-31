import assert from 'node:assert/strict'
import test from 'node:test'
import maplibregl from 'maplibre-gl'
import { replaceStyle } from '../src/replace-style.js'

// Node has no page, workers or WebGL.
Object.assign(globalThis, {
  window: globalThis,
  self: globalThis,
  location: new URL('http://localhost/'),
  HTMLImageElement: class {},
  ImageData: class {},
  Worker: class { addEventListener() {} removeEventListener() {} postMessage() {} terminate() {} },
  requestAnimationFrame: () => 0,
  cancelAnimationFrame() {},
  MessageChannel: class { port1 = {}; port2 = { postMessage() {} } }, // A real one would keep this test from ending.
})

const style = /** @type {import('maplibre-gl').StyleSpecification} */ ({ version: 8, sources: {}, layers: [] })
const stone = { width: 4, height: 4, data: new Uint8Array(64).fill(200) }

// MapLibre's own map, style and images, on a stand-in for WebGL that keeps the textures made and not yet deleted.
function patternedMap() {
  const textures = new Set()
  const calls = {
    getExtension: () => null,
    getParameter: () => 4096,
    createTexture() {
      const texture = {}
      textures.add(texture)
      return texture
    },
    deleteTexture: texture => { textures.delete(texture) },
  }
  const gl = new Proxy(calls, { get: (target, name) => target[name] ?? (/^[A-Z]/.test(String(name)) ? name : () => ({})) })
  const map = Object.create(maplibregl.Map.prototype)
  Object.assign(map, { _canvas: { addEventListener() {}, getContext: () => gl }, _canvasContextAttributes: {}, _mapId: 1, _update() {} })
  map._setupPainter()
  map.setStyle(style, { diff: false })
  return { map, textures }
}

// What MapLibre does to draw a background-pattern layer.
function drawPattern(map) {
  map.addImage('stone', stone)
  assert.ok(map.style.imageManager.getPattern('stone'))
  map.style.imageManager.bind(map.painter.context)
}

test('replacing a style frees the pattern atlas of the old one', () => {
  const { map, textures } = patternedMap()
  drawPattern(map)
  assert.equal(textures.size, 1)
  for (let i = 0; i < 5; i++) {
    const [old] = textures
    replaceStyle(map, style)
    assert.equal(textures.size, 0)
    drawPattern(map)
    assert.equal(textures.size, 1, 'the new style draws its own')
    assert.ok(!textures.has(old))
  }
  assert.deepEqual([...map.getImage('stone').data.data], [...stone.data], 'an image with the same name is untouched')
})

test('MapLibre alone still leaves the old pattern atlas on the graphics card', () => {
  const { map, textures } = patternedMap()
  drawPattern(map)
  map.setStyle(style, { diff: false })
  assert.equal(textures.size, 1, 'MapLibre frees it itself, as from 6.23.0: remove src/replace-style.js')
})

test('a style replaced before it drew, or lost with its context, needs nothing freed', () => {
  const { map, textures } = patternedMap()
  replaceStyle(map, style)
  replaceStyle(map, style)
  assert.equal(textures.size, 0)
  map.style = null
  replaceStyle(map, style)
  assert.ok(map.style.imageManager)
})
