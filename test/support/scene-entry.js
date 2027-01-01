import { readFile } from 'node:fs/promises'
import { registerHooks } from 'node:module'
import maplibregl from 'maplibre-gl'
import { MathUtils, Matrix4, PerspectiveCamera } from 'three'
import { editions } from '../../src/catalog.js'

const { LngLat, MercatorCoordinate } = maplibregl
const canvas = { clientWidth: 800, clientHeight: 600 }
const gl = { isContextLost: () => false, drawingBufferWidth: 800, drawingBufferHeight: 600 }
const click = { x: canvas.clientWidth / 2, y: canvas.clientHeight / 2 }

class TestMap {
  listeners = new Map()
  layers = new Map()
  images = new Map()
  foreground = []

  constructor(options) {
    this.jumpTo(options)
    this.setStyle(options.style)
  }

  setStyle(style) {
    this.style = style
    this.styleLoads = (this.styleLoads ?? 0) + 1
    queueMicrotask(() => this.fire('style.load'))
  }

  on(event, fn) {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set())
    this.listeners.get(event).add(fn)
  }

  off(event, fn) { this.listeners.get(event).delete(fn) }
  once(event, fn) {
    const run = data => {
      this.off(event, run)
      fn(data)
    }
    this.on(event, run)
  }

  fire(event, data) {
    for (const fn of this.listeners.get(event) ?? []) fn(data)
  }

  // Custom layers draw in the style's order: one added before a style layer draws under those added on top.
  addLayer(layer, before) {
    const rank = (/** @type {string | undefined} */ id) => {
      const index = id ? this.style.layers.findIndex(item => item.id === id) : -1
      return index < 0 ? Infinity : index
    }
    layer.before = rank(before)
    this.layers = new Map([...this.layers, [layer.id, layer]].sort(([, a], [, b]) => a.before - b.before))
    layer.onAdd?.(this, gl)
  }

  removeLayer(id) {
    this.layers.get(id).onRemove?.(this, gl)
    this.layers.delete(id)
  }

  remove() {
    for (const id of this.layers.keys()) this.removeLayer(id)
    this.removed = true
  }

  jumpTo(camera) {
    this.camera = { ...this.camera, ...camera }
  }

  getCenter() { return LngLat.convert(this.camera.center) }
  getZoom() { return this.camera.zoom }
  getMaxZoom() { return this.camera.maxZoom }
  setMaxZoom(limit) {
    this.camera.maxZoom = limit
    this.camera.zoom = Math.min(this.camera.zoom, limit)
  }
  getBearing() { return this.camera.bearing }
  getPitch() { return this.camera.pitch }
  getBounds() {
    const { lng, lat } = this.getCenter()
    return new maplibregl.LngLatBounds([lng - .001, lat - .001], [lng + .001, lat + .001])
  }

  getCanvas() { return canvas }
  getSource(id) {
    const source = this.style.sources[id]
    // GeoJSON sources filled after the style loads, such as the early block groups.
    if (source?.type === 'geojson') source.setData ??= data => { source.data = data }
    return source
  }
  getLayer(id) { return this.layers.get(id) ?? this.style.layers.find(layer => layer.id === id) }
  getFilter(id) { return this.getLayer(id)?.filter }
  getPaintProperty(id, name) { return this.getLayer(id)?.paint?.[name] }
  getLayoutProperty(id, name) { return this.getLayer(id)?.layout?.[name] }
  addImage(id, image) { this.images.set(id, image) }
  listImages() { return [...this.images.keys()] }
  getImage(id) { return this.images.get(id) }
  // geography.js takes the early relief off before it replaces a loaded style.
  getStyle() { return this.style }
  getTerrain() { return this.terrain ?? null }
  setTerrain(terrain) { this.terrain = terrain }
  isStyleLoaded() { return true }
  project() { return click }
  querySourceFeatures() { return [] }
  queryRenderedFeatures(_point, { layers }) {
    return this.foreground.filter(feature => layers.includes(feature.layer.id))
  }

  triggerRepaint() {}
  redraw() {}
  resize() {}
  getPixelRatio() { return 1 }
  drawCamera() {
    const focus = MercatorCoordinate.fromLngLat(this.getCenter())
    const size = 512 * 2 ** this.getZoom()
    const { clientWidth: width, clientHeight: height } = canvas
    // MapLibre's default field of view subtends one third of the camera distance on each side.
    const camera = new PerspectiveCamera(MathUtils.radToDeg(2 * Math.atan(1 / 3)), width / height, height / 50, height * 10)
    const projection = camera.projectionMatrix
    const view = new Matrix4().makeScale(1, -1, 1)
      .multiply(new Matrix4().makeTranslation(0, 0, -1.5 * height))
      .multiply(new Matrix4().makeRotationX(MathUtils.degToRad(this.getPitch())))
      .multiply(new Matrix4().makeRotationZ(-MathUtils.degToRad(this.getBearing())))
      .multiply(new Matrix4().makeScale(size, size, size))
      .multiply(new Matrix4().makeTranslation(-focus.x, -focus.y, 0))
    this.renderLayers(projection.clone().multiply(view), projection)
  }

  drawAt(coordinate = this.getCenter()) {
    const focus = MercatorCoordinate.fromLngLat(coordinate)
    const scale = focus.meterInMercatorCoordinateUnits()
    // Orthographic test camera. The centre click points vertically down at the supplied location.
    const span = 150 * scale
    const mainMatrix = new Matrix4().makeScale(1 / span, -1 / span, -1 / span)
      .setPosition(-focus.x / span, focus.y / span, 1)
    this.renderLayers(mainMatrix, new Matrix4())
  }

  renderLayers(mainMatrix, projection) {
    for (const layer of this.layers.values()) {
      layer.render(gl, { defaultProjectionData: { mainMatrix: mainMatrix.elements }, projectionMatrix: projection.elements })
    }
  }
}

class Element extends EventTarget {
  style = {}
  dataset = {}
  children = []
  classList = { add() {}, toggle() {} }
  value = ''
  attributes = new Map()
  selectors = new Map()

  setAttribute(name, value) { this.attributes.set(name, value) }
  getAttribute(name) { return this.attributes.get(name) }
  removeAttribute(name) { this.attributes.delete(name) }
  append(...children) { this.children.push(...children) }
  prepend(...children) { this.children.unshift(...children) }
  replaceChildren(...children) { this.children = children }
  querySelector(selector) {
    if (!this.selectors.has(selector)) this.selectors.set(selector, new Element())
    return this.selectors.get(selector)
  }
  querySelectorAll() { return [] }
  showModal() { this.open = true }
  close() { this.open = false }
  remove() { this.removed = true }
}

export function installSceneDoubles() {
  const maps = [], draws = [], prints = []
  const get = id => document.querySelector('#' + id)
  const document = Object.assign(new Element(), {
    documentElement: Object.assign(new Element(), { lang: 'en' }),
    getElementById: get,
    createElement: () => new Element(),
  })
  get('chips').children = Array.from({ length: editions('en').length }, () => new Element())
  const matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} })
  const window = Object.assign(new EventTarget(), { matchMedia })
  function setURL(url) {
    globalThis.location = new URL(url, 'https://atlas.test')
  }
  const publicRoot = new URL('../../public/', import.meta.url)
  Object.assign(globalThis, {
    document, window, matchMedia,
    history: { replaceState: (_, __, url) => setURL(url), pushState: (_, __, url) => setURL(url) },
    ResizeObserver: class { observe() {} disconnect() {} },
    MutationObserver: class { observe() {} disconnect() {} },
    // Module assets such as the early block groups resolve to file URLs beside the sources.
    fetch: async path => new Response(await readFile(path instanceof URL ? path : new URL(path.slice(1), publicRoot))),
    sceneEntryDoubles: {
      maplibre: { ...maplibregl, Map: class extends TestMap {
        constructor(options) { super(options); maps.push(this) }
      } },
      WebGLRenderer: class {
        capabilities = { getMaxAnisotropy: () => 1 }
        resetState() {}
        setViewport() {}
        clearStencil() {}
        render(scene, camera) {
          scene.updateMatrixWorld(true)
          this.scene = scene
          this.camera = camera
          draws.push(this)
        }
        dispose() { this.disposed = true }
      },
      print: options => {
        const viewer = { canvas: new Element(), options, addHandler() {}, addOnceHandler() {},
          destroy() { this.disposed = true } }
        prints.push(viewer)
        return viewer
      },
    },
  })
  const three = import.meta.resolve('three')
  const stubs = {
    'scene:css': '',
    'scene:map': 'export default globalThis.sceneEntryDoubles.maplibre',
    'scene:three': `export * from ${JSON.stringify(three)}
      export const WebGLRenderer = globalThis.sceneEntryDoubles.WebGLRenderer`,
    'scene:print': 'export default globalThis.sceneEntryDoubles.print',
  }
  const hooks = registerHooks({
    resolve(specifier, context, next) {
      let url
      if (specifier.endsWith('.css') || specifier === '@fontsource-variable/roboto') url = 'scene:css'
      if (specifier === 'maplibre-gl') url = 'scene:map'
      if (specifier === 'openseadragon') url = 'scene:print'
      if (specifier === 'three' && /\/src\/(engraving|period-ground)\.js$/.test(context.parentURL ?? '')) url = 'scene:three'
      return url ? { url, shortCircuit: true } : next(specifier, context)
    },
    load(url, context, next) {
      return Object.hasOwn(stubs, url) ? { format: 'module', source: stubs[url], shortCircuit: true } : next(url, context)
    },
  })
  return {
    get, maps, prints, click, hooks,
    drawCamera() {
      maps.at(-1).drawCamera()
      return draws.at(-1)
    },
    draw(coordinate) {
      maps.at(-1).drawAt(coordinate)
      return draws.at(-1)
    },
    async open(url) {
      setURL(url)
      if (maps.length) window.dispatchEvent(new Event('popstate'))
      else await import('../../src/app.js')
    },
  }
}
