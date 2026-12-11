import {
  BufferGeometry, Camera, DataTexture, Float32BufferAttribute, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh,
  RepeatWrapping, Scene, ShaderMaterial, ShapeUtils, Vector2, WebGLRenderer,
} from 'three'
import { cityGroundMaterial } from './city-ground.js'
import { attachTiles, clipPolygon, localFrame } from './ground-relief.js'
import { cityBounds } from './lagoon-coverage.js'

// The open ground of a city edition at its true size, in the 3D scene: brick on edge in herringbone
// panels framed by Istrian stone strips, trachyte masegni in running courses, and bare earth on new
// reclamations (city-ground.js dates each material). The map's own patterns keep one size on screen at
// every zoom, so bricks read metres long; these textures are measured in metres and mipmapped, so close
// up each brick and slab shows and further out they blend into the material's tone. Material C; the
// sizes, colours and the panels' layout are illustrative.

const texels = 1024
// Venetian brick laid on edge shows about 26 × 6.5 cm. A herringbone of bricks four widths long repeats
// along its diagonals every 4√2 widths, so a panel of 13 repeats tiles without a seam.
const brickWidth = 0.065
const brickLength = 4
const herringboneRepeat = 13
const brickPanel = herringboneRepeat * brickLength * Math.SQRT2 * brickWidth
// Strips of Istrian stone frame the brick in panels about 9.6 m square, drawn by the shader so they stay
// sharp close up and fade evenly further out.
const stripSpacing = 2 * brickPanel
const stripWidth = 0.12
// Trachyte slabs about 0.47 m wide and 0.55 to 1.1 m long, in running courses.
const slabCourses = 9
const slabPanel = 4.2
// Bare earth has no courses to show, so a wider panel keeps its stones from repeating in a visible lattice.
const earthPanel = 12
// The broad variation of wear, dust and damp that keeps the panels from repeating visibly.
const macroPanel = 180
const joint = 0.005

/** A repeatable hash of up to four integers, in [0, 1). Fixed arity keeps it fast over a million texels. */
function hash(a, b = 0, c = 0, d = 0) {
  let h = Math.imul(2166136261 ^ a, 16777619)
  h = Math.imul(h ^ (h >>> 15) ^ b, 16777619)
  h = Math.imul(h ^ (h >>> 13) ^ c, 16777619)
  h = Math.imul(h ^ (h >>> 15) ^ d, 16777619)
  h = Math.imul(h ^ (h >>> 16), 2246822507)
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296
}

/** Write a texel; the clamped array rounds and clamps each channel. */
function put(/** @type {Uint8ClampedArray} */ data, /** @type {number} */ at, r, g, b) {
  data[at] = r
  data[at + 1] = g
  data[at + 2] = b
  data[at + 3] = 255
}

/** Value noise in [0, 1] that repeats every `cells` cells across a square of side 1. */
function wrappedNoise(cells, seed) {
  const values = Float32Array.from({ length: cells * cells }, (_, i) => hash(i % cells, Math.floor(i / cells), seed))
  const corner = (/** @type {number} */ x, /** @type {number} */ y) => values[(y % cells) * cells + (x % cells)]
  const smooth = t => t * t * (3 - 2 * t)
  return (/** @type {number} */ u, /** @type {number} */ v) => {
    const x = u * cells
    const y = v * cells
    const x0 = Math.floor(x)
    const y0 = Math.floor(y)
    const fx = smooth(x - x0)
    const fy = smooth(y - y0)
    return (corner(x0, y0) * (1 - fx) + corner(x0 + 1, y0) * fx) * (1 - fy) +
      (corner(x0, y0 + 1) * (1 - fx) + corner(x0 + 1, y0 + 1) * fx) * fy
  }
}

/**
 * The brick of the herringbone under a point of a panel, in metres from its south-west corner. The
 * bricks lie at 45° to the panel, so they run in chevrons along it.
 * @param {number} x @param {number} y
 * @returns {{key: number[], along: number, across: number, upright: boolean}} `along` and `across`
 *   in brick widths from the brick's start; `key` names the brick, the same in every panel.
 */
export function herringbone(x, y) {
  const k = brickLength
  const X = (x + y) / (Math.SQRT2 * brickWidth)
  const Y = (y - x) / (Math.SQRT2 * brickWidth)
  const row = Math.floor(Y)
  const run = Math.floor((X - row) / (2 * k))
  const local = X - row - 2 * k * run
  const wrap = (/** @type {number} */ value, /** @type {number} */ period) => ((value % period) + period) % period
  if (local < k) {
    return { key: [wrap(run, herringboneRepeat), wrap(row + k * run, herringboneRepeat * k), 0], along: local, across: Y - row, upright: false }
  }
  const step = Math.floor(local - k)
  const brick = row + step
  return {
    key: [wrap(run, herringboneRepeat), wrap(brick + k * run, herringboneRepeat * k), 1],
    along: Y - (brick - k + 1), across: local - k - step, upright: true,
  }
}

// Weathered, dusty brick of several firings, faded towards the grey of trodden dust.
const brickColours = [[163, 120, 101], [169, 129, 108], [156, 116, 99], [180, 141, 121], [165, 125, 106], [152, 112, 97], [172, 135, 115]]

function brickTexels() {
  const data = new Uint8ClampedArray(texels * texels * 4)
  const metre = brickPanel / texels
  const pixel = metre / brickWidth
  const jointWidth = joint / brickWidth
  for (let py = 0; py < texels; py++) {
    for (let px = 0; px < texels; px++) {
      const { key, along, across, upright } = herringbone((px + 0.5) * metre, (py + 0.5) * metre)
      const grain = (hash(px, py, 3) - 0.5) * 10
      const at = (py * texels + px) * 4
      if (along < jointWidth || across < jointWidth) {
        // Sand and lime between the bricks.
        put(data, at, 176 + grain, 164 + grain, 144 + grain)
      } else {
        const [r, g, b] = brickColours[Math.floor(hash(key[0], key[1], key[2], 7) * brickColours.length)]
        const lift = (hash(key[0], key[1], key[2], 11) - 0.5) * 16
        // Each brick lit on its south-west edge and shaded on its north-east one.
        const start = upright ? across : along
        const end = upright ? 1 - across : brickLength - along
        const bevel = start < jointWidth + 1.5 * pixel ? 10 : end < 1.5 * pixel ? -10 : 0
        // Worn, pitted faces.
        const pit = hash(px >> 1, py >> 1, 13) > 0.97 ? -16 : 0
        const shift = lift + bevel + pit + grain
        put(data, at, r + shift, g + shift * 0.85, b + shift * 0.75)
      }
    }
  }
  return new Uint8Array(data.buffer)
}

/** The slabs of each course of the trachyte panel, as [start, end] in metres. */
export function trachyteCourses() {
  return Array.from({ length: slabCourses }, (_, course) => {
    const slabs = []
    // Each course starts at its own offset, so the joints never line up.
    let x = hash(course, 17) * 0.5
    const first = x
    while (x < first + slabPanel) {
      let length = 0.55 + hash(course, slabs.length, 19) * 0.55
      if (first + slabPanel - (x + length) < 0.4) length = first + slabPanel - x
      slabs.push([x, x + length])
      x += length
    }
    return slabs
  })
}

function trachyteTexels() {
  const data = new Uint8ClampedArray(texels * texels * 4)
  const metre = slabPanel / texels
  const course = slabPanel / slabCourses
  const courses = trachyteCourses()
  for (let py = 0; py < texels; py++) {
    const y = (py + 0.5) * metre
    const row = Math.floor(y / course)
    const inCourse = y - row * course
    for (let px = 0; px < texels; px++) {
      let x = (px + 0.5) * metre
      const slabs = courses[row]
      // Wrap into the course's span, which starts at its offset.
      if (x < slabs[0][0]) x += slabPanel
      let index = 0
      while (x >= slabs[index][1]) index++
      const [start, end] = slabs[index]
      const grain = (hash(px, py, 23) - 0.5) * 8
      const at = (py * texels + px) * 4
      if (x - start < joint || inCourse < joint) {
        put(data, at, 184 + grain, 180 + grain, 170 + grain)
      } else {
        const lift = (hash(row, index, 29) - 0.5) * 24
        const warmth = (hash(row, index, 31) - 0.5) * 8
        // Feldspar glints and dark grains in the stone.
        const speck = hash(px, py, 37)
        const crystal = speck > 0.965 ? 20 : speck < 0.03 ? -18 : 0
        // Worn arrises, lit on the south-west.
        const edge = Math.min(x - start - joint, inCourse - joint, end - x, course - inCourse)
        const litEdge = Math.min(x - start - joint, inCourse - joint) < 1.5 * metre
        const bevel = edge < 1.5 * metre ? (litEdge ? 10 : -10) : edge < 4 * metre ? 4 : 0
        const shift = lift + crystal + bevel + grain
        put(data, at, 158 + shift + warmth, 155 + shift, 148 + shift - warmth)
      }
    }
  }
  return new Uint8Array(data.buffer)
}

// Bare earth: the fresh fill of a reclamation, and the medieval city's ground, trodden hard and strewn
// with brick dust, broken brick and pebbles, with grass where few feet pass.
const earths = {
  earth: { base: [182, 165, 136], stones: [[206, 199, 184], [152, 148, 140], [178, 144, 100], [112, 102, 90], [168, 98, 76]], grass: 0 },
  trodden: { base: [184, 172, 150], stones: [[208, 200, 184], [150, 144, 134], [172, 104, 80], [158, 92, 70], [118, 108, 94]], grass: 0.62 },
}

function earthTexels(look = earths.earth, size = 1024) {
  const data = new Uint8ClampedArray(size * size * 4)
  const [baseR, baseG, baseB] = look.base
  const coarse = wrappedNoise(6, 41)
  const middle = wrappedNoise(24, 43)
  const fine = wrappedNoise(96, 47)
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const u = px / size
      const v = py / size
      const damp = coarse(u, v) * 0.5 + middle(u, v) * 0.35 + fine(u, v) * 0.15
      const shift = (damp - 0.5) * 30 + (hash(px, py, 53) - 0.5) * 10
      const grit = hash(px, py, 59)
      const speck = grit > 0.99 ? 22 : grit < 0.008 ? -26 : 0
      // Where the ground lies damp, a thin growth of grass; elsewhere brick dust reddens it.
      const growth = look.grass && damp > look.grass ? Math.min(1, (damp - look.grass) * 6) * (0.2 + 0.3 * fine(v, u)) : 0
      put(data, (py * size + px) * 4,
        (baseR + shift + speck) * (1 - growth) + 118 * growth,
        (baseG + shift * 0.95 + speck) * (1 - growth) + 128 * growth,
        (baseB + shift * 0.85 + speck) * (1 - growth) + 84 * growth)
    }
  }
  // Pebbles and rubble, each lit on its south-west side.
  const { stones } = look
  for (let i = 0; i < 6000; i++) {
    const [cx, cy] = [hash(i, 61) * size, hash(i, 67) * size]
    const radius = 0.8 + hash(i, 71) * 1.8
    const [r, g, b] = stones[Math.floor(hash(i, 73) * stones.length)]
    for (let dy = -Math.ceil(radius); dy <= Math.ceil(radius); dy++) {
      for (let dx = -Math.ceil(radius); dx <= Math.ceil(radius); dx++) {
        const distance = Math.hypot(dx, dy) / radius
        if (distance > 1) continue
        const light = (-dx - dy) / (radius * 2) * 18
        const x = ((Math.floor(cx) + dx) % size + size) % size
        const y = ((Math.floor(cy) + dy) % size + size) % size
        // Half sunk in the ground, each stone keeps some of the earth's colour.
        const at = (y * size + x) * 4
        put(data, at, (r + light) * 0.7 + data[at] * 0.3, (g + light) * 0.7 + data[at + 1] * 0.3, (b + light) * 0.7 + data[at + 2] * 0.3)
      }
    }
  }
  return { data: new Uint8Array(data.buffer), size }
}

function macroTexels(size = 256) {
  const data = new Uint8ClampedArray(size * size * 4)
  const fields = [[3, 81], [5, 83], [9, 89]].map(([cells, seed]) => [wrappedNoise(cells, seed), wrappedNoise(cells * 3, seed + 1)])
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const [u, v] = [px / size, py / size]
      const [r, g, b] = fields.map(([broad, detail]) => (broad(u, v) * 0.7 + detail(u, v) * 0.3) * 255)
      put(data, (py * size + px) * 4, r, g, b)
    }
  }
  return new Uint8Array(data.buffer)
}

/** @type {Map<string, {data: Uint8Array, size: number, metres: number}>} */
const generated = new Map()

/**
 * The texels of a ground material's panel, and the panel's size in metres.
 * @param {'brick' | 'trachyte' | 'earth' | 'trodden' | 'macro'} material
 */
export function groundTexels(material) {
  if (!generated.has(material)) {
    if (material === 'brick') generated.set(material, { data: brickTexels(), size: texels, metres: brickPanel })
    else if (material === 'trachyte') generated.set(material, { data: trachyteTexels(), size: texels, metres: slabPanel })
    else if (material === 'earth' || material === 'trodden') {
      const { data, size } = earthTexels(earths[material])
      generated.set(material, { data, size, metres: earthPanel })
    } else generated.set(material, { data: macroTexels(), size: 256, metres: macroPanel })
  }
  return generated.get(material)
}

/**
 * The image a layer's `fill-pattern` names for a feature, for the expressions city-ground.js builds:
 * an image, or a `match` on the feature's kind, behind a zoom step.
 * @param {unknown} pattern @param {Record<string, unknown>} properties @param {number} [zoom]
 */
export function patternImage(pattern, properties, zoom = 18) {
  let value = pattern
  if (Array.isArray(value) && value[0] === 'step') {
    // ['step', ['zoom'], output, stop, output, ...]
    let output = value[2]
    for (let i = 3; i < value.length; i += 2) if (zoom >= value[i]) output = value[i + 1]
    value = output
  }
  if (Array.isArray(value) && value[0] === 'match') {
    const input = properties[value[1][1]]
    for (let i = 2; i < value.length - 1; i += 2) {
      if ((Array.isArray(value[i]) ? value[i] : [value[i]]).includes(input)) return value[i + 1]
    }
    return value.at(-1)
  }
  return value
}

/**
 * The sides of a map tile, as distances inside it from a longitude and latitude. A tiled feature carries
 * a buffer beyond its tile, simplified on its own, so each overlay keeps to its tile as the map's fills do.
 * @param {{z: number, x: number, y: number}} tile
 * @returns {((point: number[]) => number)[]}
 */
export function tileSides({ z, x, y }) {
  const n = 2 ** z
  const latitude = (/** @type {number} */ row) => Math.atan(Math.sinh(Math.PI * (1 - 2 * row / n))) * 180 / Math.PI
  const [west, east, north, south] = [x / n * 360 - 180, (x + 1) / n * 360 - 180, latitude(y), latitude(y + 1)]
  return [([lng]) => lng - west, ([lng]) => east - lng, ([, lat]) => lat - south, ([, lat]) => north - lat]
}

/**
 * The triangles of a polygon, outer ring first, as a flat list of [x, y] corners.
 * @param {number[][][]} rings
 */
export function groundTriangles(rings) {
  const shape = rings.map(ring => ring.map(([x, y]) => new Vector2(x, y)))
  const triangles = ShapeUtils.triangulateShape(shape[0], shape.slice(1))
  // Triangulation drops a ring's repeated closing point in place, so the corners are read after it.
  const points = shape.flat()
  return triangles.flat().map(vertex => [points[vertex].x, points[vertex].y])
}

// A vertex's colour carries its ground: these values stand in for paving and earth, any other is a solid colour.
const pavingMark = -1
const earthMark = -2

/**
 * The ground a feature takes from its layer's pattern, as a vertex colour.
 * @param {string} image @returns {number[]}
 */
export function groundColour(image) {
  if (image.startsWith('city-ground-earth')) return [earthMark, 0, 0]
  if (image.startsWith('city-ground-')) return [pavingMark, 0, 0]
  const hex = /^city-solid-#([0-9a-f]{6})$/i.exec(image)?.[1]
  if (!hex) return [pavingMark, 0, 0]
  const rgb = Number.parseInt(hex, 16)
  return [rgb >> 16, (rgb >> 8) & 255, rgb & 255].map(channel => channel / 255)
}

/**
 * @typedef {{layer: string, before?: string, fill?: 'paving' | 'earth', casters?: string[], groundOnly?: boolean,
 *   cityOnly?: boolean}} GroundOverlay
 * `fill` lays that ground over every feature; without it each takes its ground from the layer's pattern.
 * `casters` names the layers whose features it draws, by default the layer itself. With `groundOnly` the
 * features in a solid colour are left to the map, as where a layer fades its bridges out by zoom. `cityOnly` keeps
 * the ground to the city rectangle.
 */

/**
 * Where the true-size ground draws in a city edition's layers: the base under the water, and each dated
 * layer that paves part of its features, redrawn above that layer with its own features in paint order.
 * @param {import('maplibre-gl').LayerSpecification[]} layers
 * @returns {{base?: string, overlays: GroundOverlay[]}}
 */
export function groundPlan(layers) {
  const ids = layers.map(layer => layer.id)
  const after = (/** @type {string} */ id) => ids[ids.indexOf(id) + 1]
  // Only the normal render paves its ground; the inspection modes keep their flat palette.
  if (!ids.includes('city-ground')) return { base: undefined, overlays: [] }
  const base = after('city-ground')
  const overlays = []
  for (const layer of layers) {
    if (layer.type !== 'fill' || layer.id === 'city-ground' || layer.id === 'city-ground-far') continue
    if (!JSON.stringify(layer.paint?.['fill-pattern'] ?? '').includes('city-ground-')) continue
    const opacity = layer.paint?.['fill-opacity']
    overlays.push({ layer: layer.id, before: after(layer.id), ...(opacity !== undefined && opacity !== 1 ? { groundOnly: true } : {}) })
  }
  // The Piazza's own paving record draws its pattern above its fill; the true-size paving goes over both.
  if (ids.includes('city-piazza-paving')) {
    const top = ids.includes('city-piazza-paving-pattern') ? 'city-piazza-paving-pattern' : 'city-piazza-paving'
    overlays.push({ layer: 'city-piazza-paving', before: after(top), fill: 'paving' })
  }
  return { base, overlays }
}

/**
 * Where the true-size ground draws in a medieval edition's layers: over the open ground of the built
 * city and of its open sites, which early-style.js gives the street-scale `ground` texture, near and far.
 * The earlier editions' settled ground keeps its own texture.
 * @param {import('maplibre-gl').LayerSpecification[]} layers
 * @returns {GroundOverlay[]}
 */
export function earlyGroundPlan(layers) {
  const ids = layers.map(layer => layer.id)
  return ['early-texture-ground', 'early-site-texture-ground'].filter(id => ids.includes(id)).map(id => ({
    layer: id, before: ids[ids.indexOf(id) + 1], fill: 'earth', casters: [id + '-far', id].filter(caster => ids.includes(caster)),
    // The island settlements have their own ground; the city's stops at the city rectangle.
    cityOnly: true,
  }))
}

const vertexShader = /* glsl */ `
  varying vec2 vGround;
  varying vec3 vColour;
  void main() {
    vGround = position.xy;
    vColour = color;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const fragmentShader = /* glsl */ `
  uniform sampler2D paving;
  uniform float pavingSize;
  uniform sampler2D earth;
  uniform float earthSize;
  uniform sampler2D macro;
  uniform float macroSize;
  uniform float stripSpacing;
  uniform float stripWidth;
  varying vec2 vGround;
  varying vec3 vColour;
  void main() {
    // Sampled outside any branch, so each keeps its mipmap level.
    vec3 stone = texture2D(paving, vGround / pavingSize).rgb;
    // Bare earth has no courses to keep aligned, so a second, turned and rescaled sample hides its repeat.
    vec3 dirt = texture2D(earth, vGround / earthSize).rgb;
    vec3 turned = texture2D(earth, mat2(0.8, -0.6, 0.6, 0.8) * vGround / (earthSize * 1.37) + vec2(0.29, 0.53)).rgb;
    vec3 broad = texture2D(macro, vGround / macroSize).rgb;
    vec3 near = texture2D(macro, vGround / (macroSize * 0.29) + vec2(0.37, 0.71)).rgb;
    vec3 ground = vColour.r < -1.5 ? mix(dirt, turned, smoothstep(0.3, 0.7, near.b)) : stone;
    // The ground a pixel covers, taken outside any branch so its derivatives are defined.
    vec2 footprint = max(fwidth(vGround), vec2(1e-4));
    if (stripSpacing > 0.0 && vColour.r > -1.5) {
      // The Istrian stone strips, filtered by that footprint so they neither shimmer nor vanish.
      vec2 offset = abs(fract(vGround / stripSpacing + 0.5) - 0.5) * stripSpacing;
      vec2 edge = vec2(0.5 * stripWidth);
      vec2 cover = (1.0 - smoothstep(edge - footprint, edge + footprint, offset)) * min(vec2(1.0), stripWidth / footprint);
      float strip = max(cover.x, cover.y);
      ground = mix(ground, vec3(0.84, 0.81, 0.76) * (0.96 + 0.08 * near.r), clamp(strip, 0.0, 1.0));
    }
    // Wear and damp darken the ground in broad patches; dust settles pale.
    ground *= 0.9 + 0.14 * broad.r + 0.06 * near.g;
    ground = mix(ground, vec3(0.78, 0.74, 0.66), 0.16 * broad.b * near.b);
    gl_FragColor = vec4(vColour.r < -0.5 ? ground : vColour, 1.0);
  }
`

/** @param {{data: Uint8Array, size: number}} texels @param {number} anisotropy */
function texture({ data, size }, anisotropy) {
  const map = new DataTexture(data, size, size)
  map.wrapS = map.wrapT = RepeatWrapping
  map.magFilter = LinearFilter
  map.minFilter = LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.anisotropy = anisotropy
  map.needsUpdate = true
  return map
}

/**
 * Lay the edition's ground at its true size under the water and over each dated layer that paves its
 * features. Each part is its own layer in the map's 2D order, so the water and later fills draw over it.
 * @param {import('maplibre-gl').Map} map
 * @param {string} eraId
 * @param {import('maplibre-gl').MercatorCoordinate} origin
 * @param {number} scale
 * @returns {() => void}
 */
export function attachPeriodGround(map, eraId, origin, scale) {
  const layers = map.getStyle()?.layers ?? []
  const city = groundPlan(layers)
  // A medieval edition has no paving: its open ground is trodden earth, laid over its own texture layers.
  const plan = city.base ? city : { base: undefined, overlays: earlyGroundPlan(layers) }
  if (!plan.base && !plan.overlays.length) return () => {}
  // The medieval overlays lay earth; their unused paving sampler shares its texture.
  const paving = plan.base ? cityGroundMaterial(eraId) : 'trodden'
  const localToMercator = new Matrix4().makeScale(scale, -scale, scale).setPosition(origin.x, origin.y, 0)
  const camera = new Camera()
  /** @type {WebGLRenderer | undefined} */
  let renderer
  /** @type {DataTexture[]} */
  const textures = []
  /** @type {ShaderMaterial[]} */
  const materials = []
  const uniforms = {
    paving: { value: null }, pavingSize: { value: 1 },
    earth: { value: null }, earthSize: { value: 1 },
    macro: { value: null }, macroSize: { value: 1 },
    stripSpacing: { value: paving === 'brick' ? stripSpacing : 0 }, stripWidth: { value: stripWidth },
  }
  const material = () => {
    const created = new ShaderMaterial({ uniforms, vertexShader, fragmentShader, vertexColors: true, depthWrite: false })
    materials.push(created)
    return created
  }
  /** Textures load with the first frame, inside the map's own call, so they share its GL state handling. */
  function prepare(gl) {
    renderer = new WebGLRenderer({ canvas: map.getCanvas(), context: gl })
    renderer.autoClear = false
    const anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy())
    for (const [name, which] of /** @type {const} */ ([['paving', paving], ['earth', plan.base ? 'earth' : paving], ['macro', 'macro']])) {
      const texels = groundTexels(which)
      const sampler = texture(texels, anisotropy)
      textures.push(sampler)
      uniforms[name].value = sampler
      uniforms[name + 'Size'].value = texels.metres
    }
  }
  /** @param {string} id @param {string | undefined} before @param {Scene} scene */
  function layer(id, before, scene) {
    /** @type {import('maplibre-gl').CustomLayerInterface} */
    const custom = {
      id, type: 'custom', renderingMode: '2d',
      render(gl, { defaultProjectionData }) {
        if (gl.isContextLost()) return
        if (!renderer) prepare(gl)
        camera.projectionMatrix.fromArray(defaultProjectionData.mainMatrix).multiply(localToMercator)
        renderer.resetState()
        renderer.setViewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight)
        renderer.render(scene, camera)
      },
    }
    map.addLayer(custom, before)
  }

  /** @type {string[]} */
  const ids = []
  /** @type {BufferGeometry | undefined} */
  let grid
  if (plan.base) {
    // The base: a grid over the city model, so no triangle spans the whole city.
    const base = new Scene()
    const toLocal = localFrame(origin, scale)
    const [west, south, east, north] = cityBounds
    const [x0, y0] = toLocal([west, south])
    const [x1, y1] = toLocal([east, north])
    const cell = 250
    const positions = []
    for (let x = x0; x < x1; x += cell) {
      for (let y = y0; y < y1; y += cell) {
        const [xa, ya, xb, yb] = [x, y, Math.min(x1, x + cell), Math.min(y1, y + cell)]
        positions.push(xa, ya, 0, xb, ya, 0, xb, yb, 0, xa, ya, 0, xb, yb, 0, xa, yb, 0)
      }
    }
    grid = new BufferGeometry()
    grid.setAttribute('position', new Float32BufferAttribute(positions, 3))
    grid.setAttribute('color', new Float32BufferAttribute(positions.map((_, i) => i % 3 ? 0 : pavingMark), 3))
    const plane = new Mesh(grid, material())
    plane.frustumCulled = false
    base.add(plane)
    ids.push('period-ground')
    layer('period-ground', plan.base, base)
  }

  const [cityWest, citySouth, cityEast, cityNorth] = cityBounds
  /** @type {((point: number[]) => number)[]} */
  const citySides = [([lng]) => lng - cityWest, ([lng]) => cityEast - lng, ([, lat]) => lat - citySouth, ([, lat]) => cityNorth - lat]
  const removers = []
  for (const [index, { layer: target, before, fill, casters = [target], groundOnly, cityOnly }] of plan.overlays.entries()) {
    const scene = new Scene()
    const spec = map.getLayer(target)
    const pattern = map.getPaintProperty(target, 'fill-pattern')
    const sortKey = map.getLayoutProperty(target, 'fill-sort-key')
    removers.push(attachTiles(map, scene, origin, scale, {
      casters: casters.map(layer => ({ layer, source: /** @type {string} */ (spec.source), ...(spec.sourceLayer ? { sourceLayer: spec.sourceLayer } : {}) })),
      material: material(),
      colours: true,
      active: () => true,
      build(features, toLocal, positions, colours) {
        const { tile } = /** @type {{tile?: {z: number, x: number, y: number}}} */ (/** @type {unknown} */ (features[0] ?? {}))
        const sides = [...tile ? tileSides(tile) : [], ...cityOnly ? citySides : []]
        // Paint order: the fill's sort key, then the source's own order.
        const ordered = features.map((feature, i) => ({ feature, i, key: Number(patternImage(sortKey, feature.properties) ?? 0) }))
          .sort((a, b) => a.key - b.key || a.i - b.i)
        for (const { feature: { geometry, properties } } of ordered) {
          if (geometry.type !== 'Polygon' && geometry.type !== 'MultiPolygon') continue
          const colour = fill ? [fill === 'earth' ? earthMark : pavingMark, 0, 0] : groundColour(String(patternImage(pattern, properties)))
          if (groundOnly && colour[0] >= 0) continue
          for (const polygon of geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates) {
            const rings = polygon.map(ring => sides.reduce(clipPolygon, ring.slice(0, ring.length > 1 &&
              ring[0][0] === ring.at(-1)[0] && ring[0][1] === ring.at(-1)[1] ? -1 : undefined)).map(toLocal))
            if (rings[0].length < 3) continue
            // A hole cut away with the rest of its tile drops out.
            rings.splice(1, rings.length, ...rings.slice(1).filter(ring => ring.length >= 3))
            for (const [x, y] of groundTriangles(rings)) {
              positions.push(x, y, 0)
              colours.push(...colour)
            }
          }
        }
      },
    }))
    ids.push('period-ground-' + index)
    layer('period-ground-' + index, before, scene)
  }

  return () => {
    for (const remove of removers) remove()
    for (const id of ids) {
      try {
        if (map.getLayer(id)) map.removeLayer(id)
      } catch {
        // The style that held the layer is already gone.
      }
    }
    grid?.dispose()
    for (const item of materials) item.dispose()
    for (const item of textures) item.dispose()
    renderer?.dispose()
  }
}
