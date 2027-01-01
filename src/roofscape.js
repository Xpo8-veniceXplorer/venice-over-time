import { dogesPalaceRoofColour } from './doges-palace.js'
import maplibregl from 'maplibre-gl'
import {
  BufferAttribute, BufferGeometry, Color, Float32BufferAttribute, Group, LineBasicMaterial, LineSegments, Mesh, MeshStandardMaterial, DoubleSide,
} from 'three'
import { appearanceFor, periodMaterials } from './period-materials.js'
import { editionAtSlot, editionSlot } from './evidence-editions.js'
import { giudeccaRoofColour } from './giudecca-roof-colour.js'
import { releasePath } from './release-path.js'
import { fetchAgain } from './fetch-again.js'
import { hasRialtoCoppi, rialtoCoppiChunk, rialtoCoppiCoordinates, rialtoCoppiMaterial } from './rialto-coppi.js'
import { unpackRoofs } from './roof-packing.js'
import { roofTones } from './city-tones.js'
import { insideRing, roofMasks } from './san-marco-models.js'

export const roofscapeMinZoom = 15
const { MercatorCoordinate } = maplibregl

/** @typedef {[string, number, number, number, number, number, number]} Chunk */
/** @typedef {{ surface_colour: string, height_source: string, height_grade: string, roof_grade: string }} RoofSurface */
/** @typedef {Record<string, string>} RoofTags */
/** @typedef {[string, number, number, number, number, string | null, number, (RoofSurface | null)?, RoofTags?]} RoofReference */
/** @typedef {[number, number, number, number[] | Int32Array, number[] | Int32Array, (string | RoofReference[])?, RoofReference[]?]} RoofBatch */
/** @typedef {{origin:[number,number], quantization:number, chunks:Chunk[]}} RoofIndex */
/** @type {Map<string, Promise<RoofIndex | RoofBatch[]>>} */
const requests = new Map()

/** @template T @param {string} id @returns {Promise<T>} */
function roofAsset(id) {
  let request = requests.get(id)
  if (request) requests.delete(id)
  else {
    const isIndex = id === 'index'
    request = fetchAgain(releasePath('/roofscape/' + id + (isIndex ? '.json' : '.json.gz'))).then(response => {
      if (!response.ok) throw new Error('Roofscape asset unavailable')
      // Vite serves .json.gz with Content-Encoding so fetch has already
      // decoded it. Static hosts may serve the identical file as raw bytes.
      if (isIndex || response.headers.get('content-encoding') === 'gzip') return response.json()
      return new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).json()
    }).then(data => {
      // The build packs the chunks (vite.config.js). In development they are plain batches.
      return isIndex || Array.isArray(data) ? data : unpackRoofs(data)
    })
    request.catch(() => { if (requests.get(id) === request) requests.delete(id) })
  }
  requests.set(id, request)
  // Keep parsed nearby batches across edition changes without retaining the whole city.
  if (requests.size > 32) {
    const oldest = [...requests.keys()].find(key => key !== 'index')
    requests.delete(oldest)
  }
  return /** @type {Promise<T>} */ (request)
}

/**
 * Group triangles that share a quantized vertex, so each pitched roof gets one
 * eaves-to-ridge position for its shading.
 * @param {number[]} keys Quantized vertex keys, three per triangle.
 * @param {number[]} heights Vertex heights in metres.
 */
function roofComponents(keys, heights) {
  const triangles = keys.length / 3
  const parent = new Int32Array(triangles).map((_, i) => i)
  const find = (/** @type {number} */ i) => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]]
    return i
  }
  /** @type {Map<number, number>} */
  const owners = new Map()
  for (let i = 0; i < keys.length; i++) {
    const triangle = Math.floor(i / 3)
    const owner = owners.get(keys[i])
    if (owner === undefined) owners.set(keys[i], triangle)
    else parent[find(owner)] = find(triangle)
  }
  /** @type {Map<number, {low: number, high: number}>} */
  const roofs = new Map()
  for (let i = 0; i < keys.length; i++) {
    const root = find(Math.floor(i / 3))
    const roof = roofs.get(root)
    if (!roof) roofs.set(root, { low: heights[i], high: heights[i] })
    else {
      roof.low = Math.min(roof.low, heights[i])
      roof.high = Math.max(roof.high, heights[i])
    }
  }
  return { roofs, find }
}

// The outline of the Today Clock Tower core and the narrow wing fronts,
// with clearance for the quantized edges of the two pitched roofs.
/** @type {[number, number][]} */
const clockRoof = [
  [12.33883817, 45.43464905], [12.33908704, 45.43475650], [12.33906803, 45.43477818], [12.33898595, 45.43474274],
  [12.33894573, 45.43478863], [12.33887478, 45.43475800], [12.33891500, 45.43471211], [12.33881916, 45.43467073],
]
const todayRoofMasks = [...roofMasks, { ring: clockRoof, dropAbove: -Infinity, colour: '#777e82' }]

/**
 * The model masks (src/san-marco-models.js) in the metres of the roof chunk at (x, y) from the index's origin, for
 * the chunks they reach.
 * @param {[number, number]} origin @param {number} x @param {number} y @param {string} [eraId]
 */
export function chunkRoofMasks(origin, x, y, eraId) {
  const indexOrigin = MercatorCoordinate.fromLngLat(origin)
  const scale = indexOrigin.meterInMercatorCoordinateUnits()
  const masks = eraId === 'today' ? todayRoofMasks : roofMasks
  return masks.map(mask => ({ ...mask, ring: mask.ring.map(point => {
    const coordinate = MercatorCoordinate.fromLngLat(point)
    return [(coordinate.x - indexOrigin.x) / scale - x, (indexOrigin.y - coordinate.y) / scale - y]
  }) })).filter(({ ring }) => ring.some(([px, py]) => px >= -60 && px <= 600 && py >= -60 && py <= 600))
}

/**
 * Mesh positions, color attributes and ridge vertices for one edition's chunk.
 * @param {RoofBatch[]} batches
 * @param {number} edition
 * @param {number} quantization
 * @param {{ring: number[][], dropAbove: number, colour: string}[]} [masks] Rings in the chunk's metres whose roofs a
 *   model replaces, first match first: triangles above `dropAbove` are left out and the rest take `colour`.
 */
export function roofscapeBuffers(batches, edition, quantization, masks = []) {
  const positions = []
  const colors = []
  const ridges = []
  const ordinaryReviews = []
  const keys = []
  /** @type {Color[]} */
  const faceColours = []
  const eraId = /** @type {string} */ (editionAtSlot(edition))
  const roof = appearanceFor(eraId).roof.value
  const fallback = new Color(periodMaterials[roof].baseColor)
  const tones = roofTones(eraId).map(tone => new Color(tone))
  const ridgeColors = []
  const maskColours = masks.map(({ colour }) => new Color(colour))
  /** The fate of a face or segment under the masks: left out, a mask's colour, or unmasked.
   * @param {number[] | Int32Array} values @param {number} start @param {number} count @returns {'drop' | Color | undefined} */
  const masked = (values, start, count) => {
    if (!masks.length) return undefined
    let x = 0, y = 0, z = 0
    for (let j = start; j < start + 3 * count; j += 3) {
      x += values[j]
      y += values[j + 1]
      z += values[j + 2]
    }
    const scale = count * quantization
    const index = masks.findIndex(({ ring }) => insideRing(x / scale, y / scale, ring))
    if (index < 0) return undefined
    return z / scale > masks[index].dropAbove ? 'drop' : maskColours[index]
  }
  for (const [first, last, bin, vertices, lines, key, extraReferences] of batches) {
    if (edition < first || edition > last) continue
    // The extrusion tiles carry the same tone bin, so a roof keeps its tone as the mesh appears.
    const tone = tones[bin % tones.length]
    const references = Array.isArray(key) ? key : extraReferences
    let referenceIndex = 0
    let surfaceColor
    const colour = typeof key === 'string' ? giudeccaRoofColour(eraId, key) ?? dogesPalaceRoofColour(eraId, key) : undefined
    const color = colour ? new Color(colour) : fallback
    for (let i = 0; i < vertices.length; i += 9) {
      const ax = vertices[i + 3] - vertices[i]
      const ay = vertices[i + 4] - vertices[i + 1]
      const az = vertices[i + 5] - vertices[i + 2]
      const bx = vertices[i + 6] - vertices[i]
      const by = vertices[i + 7] - vertices[i + 1]
      const bz = vertices[i + 8] - vertices[i + 2]
      const nx = ay * bz - az * by
      const ny = az * bx - ax * bz
      const nz = ax * by - ay * bx
      const norm = Math.hypot(nx, ny, nz)
      if (!norm) continue
      // A dropped face is skipped before its evidence range is recorded.
      const cover = masked(vertices, i, 3)
      if (cover === 'drop') continue
      let faceColor = color
      if (references) {
        while (referenceIndex < references.length && references[referenceIndex][1] + references[referenceIndex][2] <= i) {
          referenceIndex++
          surfaceColor = undefined
        }
        const reference = references[referenceIndex]
        if (reference && reference[1] <= i) {
          const [id, , , , , profile, wallHeight, surface, tags] = reference
          if (surface) faceColor = surfaceColor ??= new Color(surface.surface_colour)
          const end = positions.length / 9
          const last = ordinaryReviews.at(-1)
          if (last?.id === id && last.end === end && last.wallHeight === wallHeight) last.end++
          else ordinaryReviews.push({ start: end, end: end + 1, id, profile, wallHeight, ...(surface && { surface }), ...(tags && { tags }) })
        }
      }
      if (cover) faceColor = cover
      for (let j = i; j < i + 9; j++) positions.push(vertices[j] / quantization)
      for (let j = i; j < i + 9; j += 3) {
        keys.push(((vertices[j] + 65536) * 131072 + vertices[j + 1] + 65536) * 8192 + vertices[j + 2])
      }
      // Family and surface colours are evidence; only the period fallback varies.
      faceColours.push(faceColor === fallback ? tone : faceColor)
    }
    // Ridges take the same evidence colour or tone bin as their roof faces.
    const ridge = colour ? color : tone
    for (let i = 0; i < lines.length; i += 6) {
      const cover = masked(lines, i, 2)
      if (cover === 'drop') continue
      for (let j = i; j < i + 6; j++) ridges.push(lines[j] / quantization)
      const segment = cover ?? ridge
      ridgeColors.push(segment.r, segment.g, segment.b, segment.r, segment.g, segment.b)
    }
  }
  const heights = positions.filter((_, i) => i % 3 === 2)
  const { roofs, find } = roofComponents(keys, heights)
  const rise = []
  for (let i = 0; i < keys.length; i++) {
    const triangle = Math.floor(i / 3)
    const { low, high } = roofs.get(find(triangle))
    const color = faceColours[triangle]
    colors.push(color.r, color.g, color.b)
    rise.push(high - low > 0.2 ? (heights[i] - low) / (high - low) : 1)
  }
  return { positions, colors, rise, ridges, ridgeColors, ...(ordinaryReviews.length && { ordinaryReviews }) }
}

// Illustrative weathering: tile mottling in two sizes that fades before it can
// shimmer, darker eaves, lighter ridges and firmer sun and shade on the slopes.
const roofShading = `
  varying vec3 vRoofWorld;
  varying float vRoofRise;

  float roofHash(vec2 cell) {
    vec3 value = fract(vec3(cell.xyx) * 0.1031);
    value += dot(value, value.yzx + 33.33);
    return fract((value.x + value.y) * value.z);
  }

  float roofNoise(vec2 point) {
    vec2 cell = floor(point);
    vec2 blend = smoothstep(0.0, 1.0, fract(point));
    return mix(mix(roofHash(cell), roofHash(cell + vec2(1.0, 0.0)), blend.x),
      mix(roofHash(cell + vec2(0.0, 1.0)), roofHash(cell + 1.0), blend.x), blend.y);
  }

  vec3 roofWeathering(vec3 colour) {
    float pixel = max(length(fwidth(vRoofWorld.xy)), 1e-4);
    float fine = (roofNoise(vRoofWorld.xy / 1.4) - 0.5) * (1.0 - smoothstep(0.25, 0.7, pixel / 1.4));
    float broad = (roofNoise(vRoofWorld.xy / 5.5 + 19.0) - 0.5) * (1.0 - smoothstep(0.25, 0.7, pixel / 5.5));
    float eaves = mix(0.86, 1.06, smoothstep(0.0, 0.9, vRoofRise));
    return colour * eaves * (1.0 + 0.2 * fine + 0.24 * broad);
  }
`

/** @param {import('three').MeshStandardMaterial} material @param {string} [key] */
function shadeRoofs(material, key) {
  const previous = material.onBeforeCompile
  material.onBeforeCompile = (shader, renderer) => {
    previous.call(material, shader, renderer)
    shader.vertexShader = `attribute float roofRise;
      varying vec3 vRoofWorld;
      varying float vRoofRise;
      ${shader.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      vRoofWorld = (modelMatrix * vec4(position, 1.0)).xyz;
      vRoofRise = roofRise;`)
    shader.fragmentShader = (roofShading + shader.fragmentShader)
      .replace('#include <color_fragment>', `#include <color_fragment>
      diffuseColor.rgb = roofWeathering(diffuseColor.rgb);`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
      reflectedLight.directDiffuse *= 1.2;
      reflectedLight.indirectDiffuse *= 0.86;`)
  }
  if (key) material.customProgramCacheKey = () => key
  return material
}

function chunkGroup(buffers, material, lineMaterial) {
  const group = new Group()
  if (buffers.positions.length) {
    const surface = new BufferGeometry()
    surface.setAttribute('position', new Float32BufferAttribute(buffers.positions, 3))
    surface.setAttribute('color', new Float32BufferAttribute(buffers.colors, 3))
    surface.setAttribute('roofRise', new Float32BufferAttribute(buffers.rise, 1))
    surface.computeVertexNormals()
    const mesh = new Mesh(surface, material)
    mesh.userData.ordinaryReviews = buffers.ordinaryReviews ?? []
    group.add(mesh)
  }
  if (buffers.ridges.length) {
    const ridge = new BufferGeometry()
    ridge.setAttribute('position', new Float32BufferAttribute(buffers.ridges, 3))
    ridge.setAttribute('color', new Float32BufferAttribute(buffers.ridgeColors, 3))
    group.add(new LineSegments(ridge, lineMaterial))
  }
  return group
}

/**
 * Add ordinary pitched roofs to the lit Three scene.
 * @param {import('maplibre-gl').Map} map
 * @param {import('three').Scene} scene
 * @param {string} eraId
 * @param {import('maplibre-gl').MercatorCoordinate} origin
 * @param {number} scale
 * @param {(material: import('three').MeshStandardMaterial) => void} [engrave]
 * @param {(busy:boolean) => void} [onBusy]
 * @param {(surfaces: Mesh[]) => void} [onSurfaces]
 */
export function attachRoofscape(map, scene, eraId, origin, scale, engrave, onBusy, onSurfaces) {
  const edition = editionSlot(eraId)
  const material = new MeshStandardMaterial({ side: DoubleSide, vertexColors: true, roughness: 0.92 })
  if (engrave) engrave(material)
  else shadeRoofs(material, 'ordinary-roofs')
  const ridgeMaterial = new LineBasicMaterial({ vertexColors: true, opacity: 0.45, transparent: true })
  /** @type {Map<string, Group>} */
  const mounted = new Map()
  let sequence = 0
  const coppi = !engrave && hasRialtoCoppi(eraId) ? rialtoCoppiMaterial(material) : undefined
  if (coppi) shadeRoofs(coppi.material)
  /** @type {Mesh | undefined} */
  let coppiSurface

  function updateCoppiZoom() {
    if (!coppiSurface || !coppi) return
    const progress = Math.min(1, Math.max(0, (map.getZoom() - 16.85) / 0.70))
    coppi.fade.value = progress * progress * (3 - 2 * progress)
    coppiSurface.material = progress ? coppi.material : material
  }

  function detachChunk(id, group) {
    for (const part of group.children) {
      if (part === coppiSurface) coppiSurface = undefined
      if (part instanceof Mesh || part instanceof LineSegments) part.geometry.dispose()
    }
    scene.remove(group)
    mounted.delete(id)
  }

  async function update() {
    const current = ++sequence
    if (map.getZoom() < roofscapeMinZoom) {
      for (const [id, group] of mounted) detachChunk(id, group)
      onSurfaces?.([])
      onBusy?.(false)
      return
    }
    onBusy?.(true)
    let index
    try {
      index = await /** @type {Promise<RoofIndex>} */ (roofAsset('index'))
    } catch (error) {
      if (current === sequence) {
        onBusy?.(false)
        map.fire('error', { error })
      }
      return
    }
    if (current !== sequence) return
    const mapBounds = map.getBounds()
    const westSouth = MercatorCoordinate.fromLngLat(mapBounds.getSouthWest())
    const eastNorth = MercatorCoordinate.fromLngLat(mapBounds.getNorthEast())
    const margin = 110
    const minX = (westSouth.x - origin.x) / scale - margin
    const maxX = (eastNorth.x - origin.x) / scale + margin
    const minY = (origin.y - westSouth.y) / scale - margin
    const maxY = (origin.y - eastNorth.y) / scale + margin
    const indexOrigin = MercatorCoordinate.fromLngLat(index.origin)
    const indexScale = indexOrigin.meterInMercatorCoordinateUnits()
    const ratio = indexScale / scale
    const dx = (indexOrigin.x - origin.x) / scale
    const dy = (origin.y - indexOrigin.y) / scale
    const candidates = index.chunks.filter(([, , , left, bottom, right, top]) =>
      right * ratio + dx >= minX && left * ratio + dx <= maxX &&
      top * ratio + dy >= minY && bottom * ratio + dy <= maxY,
    )
    // Ask for the roofs nearest the middle of the view first, as a slow connection brings them one after another.
    const centre = MercatorCoordinate.fromLngLat(map.getCenter())
    const centreX = (centre.x - indexOrigin.x) / indexScale
    const centreY = (indexOrigin.y - centre.y) / indexScale
    const distance = (/** @type {Chunk} */ [, , , left, bottom, right, top]) =>
      Math.hypot((left + right) / 2 - centreX, (bottom + top) / 2 - centreY)
    candidates.sort((a, b) => distance(a) - distance(b))
    const visible = new Set(candidates.map(([id]) => id))
    for (const [id, group] of mounted) if (!visible.has(id)) detachChunk(id, group)
    await Promise.all(candidates.map(async ([id, x, y]) => {
      if (mounted.has(id)) return
      let data
      try {
        data = await /** @type {Promise<RoofBatch[]>} */ (roofAsset(id))
      } catch (error) {
        if (current === sequence) map.fire('error', { error })
        return
      }
      if (current !== sequence) return
      const buffers = roofscapeBuffers(data, edition, index.quantization, chunkRoofMasks(index.origin, x, y, eraId))
      const group = chunkGroup(buffers, material, ridgeMaterial)
      group.scale.setScalar(ratio)
      group.position.set(x * ratio + dx, y * ratio + dy, 0)
      mounted.set(id, group)
      scene.add(group)
      const surface = group.children[0]
      if (coppi && id === rialtoCoppiChunk && surface instanceof Mesh) {
        const positions = /** @type {Float32Array} */ (surface.geometry.getAttribute('position').array)
        const coordinates = rialtoCoppiCoordinates(positions, data, eraId, edition, index.quantization)
        if (coordinates) {
          surface.geometry.setAttribute('coppi', new BufferAttribute(coordinates, 3))
          coppiSurface = surface
          updateCoppiZoom()
        }
      }
      map.triggerRepaint()
    }))
    if (current === sequence) {
      onSurfaces?.([...mounted.values()].flatMap(group => group.children[0] instanceof Mesh ? [group.children[0]] : []))
      onBusy?.(false)
    }
  }

  map.on('moveend', update)
  if (coppi) map.on('zoom', updateCoppiZoom)
  update()
  return () => {
    sequence++
    map.off('moveend', update)
    if (coppi) {
      map.off('zoom', updateCoppiZoom)
      coppi.material.dispose()
    }
    for (const [id, group] of mounted) detachChunk(id, group)
    material.dispose()
    ridgeMaterial.dispose()
  }
}
