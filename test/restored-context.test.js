import assert from 'node:assert/strict'
import test from 'node:test'
import { setTimeout } from 'node:timers/promises'
import maplibregl from 'maplibre-gl'
import { installSceneDoubles } from './support/scene-entry.js'

async function waitFor(predicate) {
  for (let i = 0; i < 500 && !predicate(); i++) await setTimeout(10)
  assert.ok(predicate())
}

// What MapLibre needs of a page to build a map and load its style and sprite. Node has no layout, workers or WebGL.
const gl = new Proxy({ getExtension: () => null, getParameter: () => 4096 }, {
  get: (target, name) => target[name] ?? (/^[A-Z]/.test(String(name)) ? name : () => ({})),
})
class PageElement extends EventTarget {
  style = {}
  classList = { add() {}, remove() {}, toggle() {} }
  clientWidth = 400
  clientHeight = 300
  appendChild(child) { return child }
  insertBefore() {}
  setAttribute() {}
  removeAttribute() {}
  remove() {}
  getContext(kind) {
    return kind === '2d' ? { drawImage() {}, getImageData: (_x, _y, width, height) => ({ data: new Uint8ClampedArray(width * height * 4) }) } : gl
  }
}
function installPage() {
  const page = {
    location: new URL('http://localhost/'),
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    requestAnimationFrame: callback => globalThis.setTimeout(callback, 0),
    cancelAnimationFrame: globalThis.clearTimeout,
    document: Object.assign(new PageElement(), { createElement: () => new PageElement(), documentElement: new PageElement() }),
  }
  Object.assign(globalThis, {
    self: globalThis,
    devicePixelRatio: 1,
    HTMLElement: PageElement,
    HTMLImageElement: class {},
    ImageBitmap: class {},
    ImageData: class {},
    ResizeObserver: class { observe() {} disconnect() {} },
    Worker: class { addEventListener() {} removeEventListener() {} postMessage() {} terminate() {} },
    MessageChannel: class { port1 = {}; port2 = { postMessage() {} } }, // A real one would keep this test from ending.
  })
  globalThis.document ??= page.document
  globalThis.window = Object.assign(new EventTarget(), page)
}

maplibregl.addProtocol('stone', async ({ url }) => ({
  data: url.endsWith('.json') ? { stone: { x: 0, y: 0, width: 4, height: 4, pixelRatio: 1 } } :
    Object.assign(new globalThis.ImageBitmap(), { width: 4, height: 4 }),
}))

const spriteLoaded = map => waitFor(() => map.style?.imageManager.isLoaded() && map.style.imageManager.listImages().length)

async function texturedMap() {
  const map = new maplibregl.Map({
    container: new PageElement(), attributionControl: false, interactive: false,
    style: { version: 8, sprite: 'stone://sprite', sources: {}, layers: [] },
  })
  await spriteLoaded(map)
  return map
}

async function loseAndRestore(map) {
  map.getCanvas().dispatchEvent(new Event('webglcontextlost', { cancelable: true }))
  assert.equal(map.getStyle(), undefined)
  map.getCanvas().dispatchEvent(new Event('webglcontextrestored'))
  await spriteLoaded(map)
}

// Draw a layer with a pattern as MapLibre does, on a few frames. True when the last still had to send the textures again.
function uploadsAtRest(map) {
  const images = map.style.imageManager
  let uploads
  for (let frame = 0; frame < 4; frame++) {
    assert.ok(images.getPattern('stone'))
    uploads = images.dirty
    images.bind(map.painter.context)
  }
  return uploads
}

test('a restored map stops uploading its textures once they are drawn', async t => {
  const app = installSceneDoubles()
  t.after(() => app.hooks.deregister())
  await app.open('/?era=c1200&view=flat&cam=12.3359,45.438,15,0,0&water=working')
  await waitFor(() => app.maps.length > 0)
  installPage()
  const map = await texturedMap()
  assert.equal(uploadsAtRest(map), false)

  // The atlas hears of the context and reads the images through MapLibre's own map.
  const atlas = app.maps.at(-1)
  for (const name of ['once', 'listImages', 'getImage']) atlas[name] = map[name].bind(map)
  for (const event of ['webglcontextlost', 'webglcontextrestored']) map.on(event, () => atlas.fire(event))
  for (let i = 0; i < 2; i++) {
    await loseAndRestore(map)
    assert.equal(uploadsAtRest(map), false)
  }
})

test('MapLibre alone still uploads the textures of a restored map on every frame', async () => {
  installPage()
  const map = await texturedMap()
  await loseAndRestore(map)
  assert.equal(uploadsAtRest(map), true, 'MapLibre now counts the versions itself: remove the loop over listImages from src/geography.js')
})
