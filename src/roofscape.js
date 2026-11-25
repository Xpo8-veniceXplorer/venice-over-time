import maplibregl from 'maplibre-gl'
import {
  BufferAttribute, BufferGeometry, Color, Float32BufferAttribute, Group, LineBasicMaterial, LineSegments, Mesh, MeshStandardMaterial, DoubleSide,
} from 'three'
import { appearanceFor, periodMaterials } from './period-materials.js'
import { evidenceEditionIds } from './city-evidence.js'
import { liftCamerlenghiRoof } from './camerlenghi-1913.js'
import { giudeccaRoofColour } from './giudecca-roof-colour.js'
import { releasePath } from './release-path.js'
import { hasRialtoCoppi, rialtoCoppiChunk, rialtoCoppiCoordinates, rialtoCoppiMaterial } from './rialto-coppi.js'
import { roofTones } from './city-tones.js'

export const roofscapeMinZoom = 15
const { MercatorCoordinate } = maplibregl

/** @typedef {[string, number, number, number, number, number, number]} Chunk */
/** @typedef {{ surface_colour: string, height_source: string, height_grade: string, roof_grade: string }} RoofSurface */
/** @typedef {[string, number, number, number, number, string | null, number, RoofSurface?]} RoofReference */
/** @typedef {[number, number, number, number[], number[], (string | RoofReference[])?, RoofReference[]?]} RoofBatch */
/** @typedef {{origin:[number,number], quantization:number, chunks:Chunk[]}} RoofIndex */
/** @type {Map<string, Promise<RoofIndex | RoofBatch[]>>} */
const requests = new Map()

/** @template T @param {string} id @returns {Promise<T>} */
function roofAsset(id) {
  let request = requests.get(id)
  if (request) requests.delete(id)
  else {
    const isIndex = id === 'index'
    request = fetch(releasePath('/roofscape/' + id + (isIndex ? '.json' : '.json.gz'))).then(response => {
      if (!response.ok) throw new Error('Roofscape asset unavailable')
      // Vite serves .json.gz with Content-Encoding so fetch has already
      // decoded it. Static hosts may serve the identical file as raw bytes.
      if (isIndex || response.headers.get('content-encoding') === 'gzip') return response.json()
      return new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).json()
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
 * illustrative tile tone and an eaves-to-ridge position for its shading.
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
  /** @type {Map<number, {key: number, low: number, high: number}>} */
  const roofs = new Map()
  for (let i = 0; i < keys.length; i++) {
    const root = find(Math.floor(i / 3))
    const roof = roofs.get(root)
    if (!roof) roofs.set(root, { key: keys[i], low: heights[i], high: heights[i] })
    else {
      roof.key = Math.min(roof.key, keys[i])
      roof.low = Math.min(roof.low, heights[i])
      roof.high = Math.max(roof.high, heights[i])
    }
  }
  return { roofs, find }
}

/** @param {number} key A stable vertex key. @param {number} count */
function toneIndex(key, count) {
  const high = Math.floor(key / 2 ** 26)
  const low = key - high * 2 ** 26
  return ((Math.imul(high ^ 0x5bd1e995, 0x27d4eb2d) ^ Math.imul(low, 0x165667b1)) >>> 0) % count
}

/**
 * Mesh positions, color attributes and ridge vertices for one edition's chunk.
 * @param {RoofBatch[]} batches
 * @param {number} edition
 * @param {number} quantization
 */
export function roofscapeBuffers(batches, edition, quantization) {
  const positions = []
  const colors = []
  const ridges = []
  const ordinaryReviews = []
  const keys = []
  /** @type {(Color | undefined)[]} */
  const fixed = []
  const eraId = evidenceEditionIds[edition]
  const roof = appearanceFor(eraId).roof.value
  const fallback = new Color(periodMaterials[roof].baseColor)
  const tones = roofTones(periodMaterials[roof].baseColor).map(tone => new Color(tone))
  const ridgeColors = batches.some(([first, last, , , lines, id]) =>
    first <= edition && edition <= last && lines.length && typeof id === 'string' && giudeccaRoofColour(eraId, id),
  ) ? [] : undefined
  for (const [first, last, , vertices, lines, key, extraReferences] of batches) {
    if (edition < first || edition > last) continue
    const references = Array.isArray(key) ? key : extraReferences
    let referenceIndex = 0
    let surfaceColor
    const colour = typeof key === 'string' ? giudeccaRoofColour(eraId, key) : undefined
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
      let faceColor = color
      if (references) {
        while (referenceIndex < references.length && references[referenceIndex][1] + references[referenceIndex][2] <= i) {
          referenceIndex++
          surfaceColor = undefined
        }
        const reference = references[referenceIndex]
        if (reference && reference[1] <= i) {
          const [id, , , , , profile, wallHeight, surface] = reference
          if (surface) faceColor = surfaceColor ??= new Color(surface.surface_colour)
          const end = positions.length / 9
          const last = ordinaryReviews.at(-1)
          if (last?.id === id && last.end === end && last.wallHeight === wallHeight) last.end++
          else ordinaryReviews.push({ start: end, end: end + 1, id, profile, wallHeight, ...(surface && { surface }) })
        }
      }
      for (let j = i; j < i + 9; j++) positions.push(vertices[j] / quantization)
      for (let j = i; j < i + 9; j += 3) {
        keys.push(((vertices[j] + 65536) * 131072 + vertices[j + 1] + 65536) * 8192 + vertices[j + 2])
      }
      // Family and surface colours are evidence; only the period fallback varies.
      fixed.push(faceColor === fallback ? undefined : faceColor)
    }
    for (const coordinate of lines) ridges.push(coordinate / quantization)
    if (ridgeColors) {
      for (let i = 0; i < lines.length; i += 3) ridgeColors.push(color.r, color.g, color.b)
    }
  }
  const heights = positions.filter((_, i) => i % 3 === 2)
  const { roofs, find } = roofComponents(keys, heights)
  const rise = []
  for (let i = 0; i < keys.length; i++) {
    const triangle = Math.floor(i / 3)
    const { key, low, high } = roofs.get(find(triangle))
    const color = fixed[triangle] ?? tones[toneIndex(key, tones.length)]
    colors.push(color.r, color.g, color.b)
    rise.push(high - low > 0.2 ? (heights[i] - low) / (high - low) : 1)
  }
  return { positions, colors, rise, ridges, ...(ordinaryReviews.length && { ordinaryReviews }),
    ...(ridgeColors && { ridgeColors }) }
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
    float eaves = mix(0.8, 1.06, smoothstep(0.0, 0.9, vRoofRise));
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
      reflectedLight.directDiffuse *= 1.22;
      reflectedLight.indirectDiffuse *= 0.78;`)
  }
  if (key) material.customProgramCacheKey = () => key
  return material
}

function chunkGroup(buffers, material, lineMaterial, colouredLineMaterial) {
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
    if (buffers.ridgeColors) ridge.setAttribute('color', new Float32BufferAttribute(buffers.ridgeColors, 3))
    group.add(new LineSegments(ridge, buffers.ridgeColors ? colouredLineMaterial : lineMaterial))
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
  const edition = evidenceEditionIds.indexOf(eraId)
  const material = new MeshStandardMaterial({ side: DoubleSide, vertexColors: true, roughness: 0.92 })
  if (engrave) engrave(material)
  else shadeRoofs(material, 'ordinary-roofs')
  const roofFinish = periodMaterials[appearanceFor(eraId).roof.value]
  const ridgeMaterial = new LineBasicMaterial({ color: roofFinish.baseColor, opacity: 0.45, transparent: true })
  let colouredRidgeMaterial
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
      const roofBatches = eraId === '1913' && !engrave && id === '0_0'
        ? liftCamerlenghiRoof(data, index.quantization) : data
      const buffers = roofscapeBuffers(roofBatches, edition, index.quantization)
      if (buffers.ridgeColors) colouredRidgeMaterial ??= new LineBasicMaterial({ vertexColors: true, opacity: 0.45, transparent: true })
      const group = chunkGroup(buffers, material, ridgeMaterial, colouredRidgeMaterial)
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
    colouredRidgeMaterial?.dispose()
  }
}
