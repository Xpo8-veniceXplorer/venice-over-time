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
  const eraId = evidenceEditionIds[edition]
  const roof = appearanceFor(eraId).roof.value
  const fallback = new Color(periodMaterials[roof].baseColor)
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
      for (let j = 0; j < 3; j++) colors.push(faceColor.r, faceColor.g, faceColor.b)
    }
    for (const coordinate of lines) ridges.push(coordinate / quantization)
    if (ridgeColors) {
      for (let i = 0; i < lines.length; i += 3) ridgeColors.push(color.r, color.g, color.b)
    }
  }
  return { positions, colors, ridges, ...(ordinaryReviews.length && { ordinaryReviews }),
    ...(ridgeColors && { ridgeColors }) }
}

function chunkGroup(buffers, material, lineMaterial, colouredLineMaterial) {
  const group = new Group()
  if (buffers.positions.length) {
    const surface = new BufferGeometry()
    surface.setAttribute('position', new Float32BufferAttribute(buffers.positions, 3))
    surface.setAttribute('color', new Float32BufferAttribute(buffers.colors, 3))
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
  const material = new MeshStandardMaterial({ side: DoubleSide, vertexColors: true, roughness: 1 })
  engrave?.(material)
  const roofFinish = periodMaterials[appearanceFor(eraId).roof.value]
  const ridgeMaterial = new LineBasicMaterial({ color: roofFinish.baseColor, opacity: 0.45, transparent: true })
  let colouredRidgeMaterial
  /** @type {Map<string, Group>} */
  const mounted = new Map()
  let sequence = 0
  const coppi = !engrave && hasRialtoCoppi(eraId) ? rialtoCoppiMaterial(material) : undefined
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
