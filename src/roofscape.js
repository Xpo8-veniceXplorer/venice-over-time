import maplibregl from 'maplibre-gl'
import {
  BufferGeometry, Color, Float32BufferAttribute, Group, LineBasicMaterial, LineSegments, Mesh, MeshStandardMaterial, DoubleSide,
} from 'three'
import { editions as atlasEditions } from './catalog.js'
import { releasePath } from './release-path.js'

export const roofscapeMinZoom = 15
const { MercatorCoordinate } = maplibregl
const editions = atlasEditions('en').map(({ id }) => id)
const roofTones = ['#b78360', '#ad7657', '#c1906a', '#b3805b', '#bd865f', '#c49671'].map(hex => new Color(hex))

/** @typedef {[string, number, number, number, number, number, number]} Chunk */
/** @typedef {[number, number, number, number[], number[]]} RoofBatch */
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
  for (const [first, last, tone, vertices, lines] of batches) {
    if (edition < first || edition > last) continue
    const color = roofTones[tone]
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
      // Slopes facing the northwest key are left lighter, and fascia is ink-dark.
      const facing = (-0.66 * nx + 0.53 * ny) / norm
      const shadow = nz === 0 ? 0.55 : 0.79 + 0.40 * facing
      for (let j = i; j < i + 9; j++) positions.push(vertices[j] / quantization)
      for (let j = 0; j < 3; j++) colors.push(color.r * shadow, color.g * shadow, color.b * shadow)
    }
    for (const coordinate of lines) ridges.push(coordinate / quantization)
  }
  return { positions, colors, ridges }
}

function chunkGroup(buffers, material, lineMaterial) {
  const group = new Group()
  if (buffers.positions.length) {
    const surface = new BufferGeometry()
    surface.setAttribute('position', new Float32BufferAttribute(buffers.positions, 3))
    surface.setAttribute('color', new Float32BufferAttribute(buffers.colors, 3))
    surface.computeVertexNormals()
    group.add(new Mesh(surface, material))
  }
  if (buffers.ridges.length) {
    const ridge = new BufferGeometry()
    ridge.setAttribute('position', new Float32BufferAttribute(buffers.ridges, 3))
    group.add(new LineSegments(ridge, lineMaterial))
  }
  return group
}

/**
 * Add ordinary pitched roofs to the existing engraved Three scene.
 * @param {import('maplibre-gl').Map} map
 * @param {import('three').Scene} scene
 * @param {string} eraId
 * @param {import('maplibre-gl').MercatorCoordinate} origin
 * @param {number} scale
 * @param {(material: import('three').MeshStandardMaterial) => void} [engrave]
 * @param {(busy:boolean) => void} [onBusy]
 */
export function attachRoofscape(map, scene, eraId, origin, scale, engrave, onBusy) {
  const edition = editions.indexOf(eraId)
  const material = new MeshStandardMaterial({ side: DoubleSide, vertexColors: true, roughness: 1 })
  engrave?.(material)
  const ridgeMaterial = new LineBasicMaterial({ color: '#624632', opacity: 0.62, transparent: true })
  /** @type {Map<string, Group>} */
  const mounted = new Map()
  let sequence = 0

  function detachChunk(id, group) {
    for (const part of group.children) {
      if (part instanceof Mesh || part instanceof LineSegments) part.geometry.dispose()
    }
    scene.remove(group)
    mounted.delete(id)
  }

  async function update() {
    const current = ++sequence
    if (map.getZoom() < roofscapeMinZoom) {
      for (const [id, group] of mounted) detachChunk(id, group)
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
      const group = chunkGroup(roofscapeBuffers(data, edition, index.quantization), material, ridgeMaterial)
      group.scale.setScalar(ratio)
      group.position.set(x * ratio + dx, y * ratio + dy, 0)
      mounted.set(id, group)
      scene.add(group)
      map.triggerRepaint()
    }))
    if (current === sequence) onBusy?.(false)
  }

  map.on('moveend', update)
  update()
  return () => {
    sequence++
    map.off('moveend', update)
    for (const [id, group] of mounted) detachChunk(id, group)
    material.dispose()
    ridgeMaterial.dispose()
  }
}
