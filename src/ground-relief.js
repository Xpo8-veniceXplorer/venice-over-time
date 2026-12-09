import {
  BufferGeometry, DoubleSide, Float32BufferAttribute, KeepStencilOp, Matrix4, Mesh, MeshBasicMaterial,
  NotEqualStencilFunc, ReplaceStencilOp,
} from 'three'

// The period scene's key light, in model space (east, north, up). engraving.js lights the
// landmarks and roofs from here, so the ground shadows fall away from the same sun.
export const keyLight = /** @type {const} */ ([-0.5, -0.4, 0.8])
// Ground offset of a shadow, in metres east and north, per metre of height.
export const shadowStep = /** @type {const} */ ([-keyLight[0] / keyLight[2], -keyLight[1] / keyLight[2]])
// Shadows lie just above the map's ground fills.
const shadowLift = 0.03

/**
 * Triangles covering the ground shadow of a prism standing on the ground to `top` metres.
 * The shadow is the footprint swept along the sun's ground direction. The footprint itself is
 * under the building, so the sweep of each edge covers everything a viewer can see.
 * @param {number[][][]} rings Outer ring and holes, each as [x, y] points in metres.
 * @param {number} top
 * @param {number[]} out Flat x, y, z positions, three per vertex.
 */
export function prismShadow(rings, top, out) {
  const dx = shadowStep[0] * top
  const dy = shadowStep[1] * top
  for (const ring of rings) {
    for (let i = 1; i < ring.length; i++) {
      const [ax, ay] = ring[i - 1]
      const [bx, by] = ring[i]
      if (ax === bx && ay === by) continue
      out.push(ax, ay, shadowLift, bx, by, shadowLift, bx + dx, by + dy, shadowLift,
        ax, ay, shadowLift, bx + dx, by + dy, shadowLift, ax + dx, ay + dy, shadowLift)
    }
  }
}

/** Flattens a mesh onto the ground along the key light. */
export const planarShadow = new Matrix4().set(
  1, 0, shadowStep[0], 0,
  0, 1, shadowStep[1], 0,
  0, 0, 0, shadowLift,
  0, 0, 0, 1,
)

// Each pixel is darkened once, however many shadows overlap it. engraving.js clears the
// stencil before the scene draws.
export function shadowMaterial() {
  return new MeshBasicMaterial({
    color: '#1c2333', transparent: true, opacity: 0, depthWrite: false, side: DoubleSide,
    stencilWrite: true, stencilRef: 1, stencilFunc: NotEqualStencilFunc,
    stencilFail: KeepStencilOp, stencilZFail: KeepStencilOp, stencilZPass: ReplaceStencilOp,
  })
}
export const shadowOpacity = 0.36

/** Shadows fade in between these zooms, where a shadow grows past a few pixels. */
export function shadowFade(zoom) {
  const t = Math.min(1, Math.max(0, (zoom - 14.8) / 0.7))
  return t * t * (3 - 2 * t)
}

/**
 * The volumes that cast ground shadows: an extrusion layer, its source and its top.
 * @typedef {{layer: string, source: string, sourceLayer?: string}} Caster
 */

/**
 * Draw the ground shadows of the map's own extrusions in the Three scene, tile by tile.
 * @param {import('maplibre-gl').Map} map
 * @param {import('three').Scene} scene
 * @param {import('maplibre-gl').MercatorCoordinate} origin
 * @param {number} scale
 * @param {Caster[]} casters
 */
export function attachGroundShadows(map, scene, origin, scale, casters) {
  const material = shadowMaterial()
  /** @type {Map<string, Mesh>} */
  const tiles = new Map()
  const toLocal = localFrame(origin, scale)
  /** @type {ReturnType<typeof setTimeout> | 0} */
  let frame = 0

  function clear(prefix = '') {
    for (const [key, mesh] of tiles) {
      if (!key.startsWith(prefix)) continue
      scene.remove(mesh)
      mesh.geometry.dispose()
      tiles.delete(key)
    }
  }

  function update() {
    frame = 0
    material.opacity = shadowOpacity * shadowFade(map.getZoom())
    if (!material.opacity) return
    const seen = new Set()
    for (const { layer, source, sourceLayer } of casters) {
      if (!map.getLayer(layer) || !map.getSource(source)) continue
      const features = map.querySourceFeatures(source, {
        ...(sourceLayer ? { sourceLayer } : {}),
        filter: /** @type {import('maplibre-gl').FilterSpecification} */ (map.getFilter(layer) ?? true),
      })
      /** @type {Map<string, number[]>} */
      const fresh = new Map()
      for (const feature of features) {
        // MapLibre names the canonical tile of each source feature.
        const { tile } = /** @type {{tile?: {z: number, x: number, y: number}}} */ (/** @type {unknown} */ (feature))
        const key = `${layer}/${tile?.z}/${tile?.x}/${tile?.y}`
        seen.add(key)
        if (tiles.has(key)) continue
        const top = Number(feature.properties.height)
        const { geometry } = feature
        if (!(top > 0) || (geometry.type !== 'Polygon' && geometry.type !== 'MultiPolygon')) continue
        if (!fresh.has(key)) fresh.set(key, [])
        for (const polygon of geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates) {
          prismShadow(polygon.map(ring => ring.map(toLocal)), top, fresh.get(key))
        }
      }
      for (const [key, positions] of fresh) {
        const geometry = new BufferGeometry()
        geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
        const mesh = new Mesh(geometry, material)
        mesh.renderOrder = -10
        mesh.raycast = () => {}
        tiles.set(key, mesh)
        scene.add(mesh)
      }
    }
    for (const key of [...tiles.keys()]) {
      if (!seen.has(key)) clear(key)
    }
    map.triggerRepaint()
  }

  function schedule() {
    if (!frame) frame = setTimeout(update)
  }

  function zoom() {
    const opacity = shadowOpacity * shadowFade(map.getZoom())
    if (!material.opacity && opacity) schedule()
    material.opacity = opacity
  }

  /** @param {import('maplibre-gl').MapSourceDataEvent} event */
  function sourceData(event) {
    if (!casters.some(({ source }) => source === event.sourceId)) return
    // A GeoJSON source replaced its data, so its cached tiles are stale.
    if (event.sourceDataType === 'content') {
      for (const { layer, source } of casters) if (source === event.sourceId) clear(layer + '/')
    }
    schedule()
  }

  map.on('moveend', schedule)
  map.on('zoom', zoom)
  map.on('sourcedata', sourceData)
  schedule()
  return () => {
    clearTimeout(frame)
    map.off('moveend', schedule)
    map.off('zoom', zoom)
    map.off('sourcedata', sourceData)
    clear()
    material.dispose()
  }
}

/**
 * Longitude and latitude to the scene's local metres.
 * @param {import('maplibre-gl').MercatorCoordinate} origin
 * @param {number} scale
 */
export function localFrame(origin, scale) {
  return ([lng, lat]) => {
    const x = (180 + lng) / 360
    const y = (180 - (180 / Math.PI) * Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360))) / 360
    return [(x - origin.x) / scale, (origin.y - y) / scale]
  }
}
