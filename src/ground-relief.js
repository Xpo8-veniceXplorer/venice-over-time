import {
  BufferGeometry, Color, DoubleSide, Float32BufferAttribute, KeepStencilOp, Matrix4, Mesh, MeshBasicMaterial,
  MeshLambertMaterial, NotEqualStencilFunc, ReplaceStencilOp,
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

// A quay drops this far from the street to the water. The depth is illustrative: each
// edition's pavement level and mean water level along the quays remain unresolved (height D).
export const quayDepth = 1.3
// Down the face from the street: the Istrian stone kerb, the brick wall and the dark weed of the tide line.
export const quayBands = [
  { top: 0, bottom: 0.25, colour: '#e6dfd0' },
  { top: 0.25, bottom: 0.9, colour: '#8f6d5b' },
  { top: 0.9, bottom: quayDepth, colour: '#3b4836' },
]
const bandColours = quayBands.map(({ colour }) => new Color(colour).toArray())

/**
 * The faces of a quay wall below a shore line with the water on its right. Each face
 * looks out over the water, so the near bank's wall turns its back to the camera.
 * @param {number[][]} line [x, y] points in metres.
 * @param {number[]} positions
 * @param {number[]} colours
 */
export function quayWall(line, positions, colours) {
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1]
    const [bx, by] = line[i]
    if (ax === bx && ay === by) continue
    for (const [band, { top, bottom }] of quayBands.entries()) {
      positions.push(ax, ay, -bottom, bx, by, -bottom, bx, by, -top, ax, ay, -bottom, bx, by, -top, ax, ay, -top)
      for (let vertex = 0; vertex < 6; vertex++) colours.push(...bandColours[band])
    }
  }
}

/**
 * Drop a quay wall from every shore line of the edition into the water.
 * @param {import('maplibre-gl').Map} map
 * @param {import('three').Scene} scene
 * @param {import('maplibre-gl').MercatorCoordinate} origin
 * @param {number} scale
 */
export function attachQuayWalls(map, scene, origin, scale) {
  return attachTiles(map, scene, origin, scale, {
    casters: [{ layer: 'city-water-depth', source: 'shore', sourceLayer: 'shore' }],
    material: new MeshLambertMaterial({ vertexColors: true }),
    colours: true,
    // Below this zoom a wall is under a pixel tall.
    active: zoom => zoom >= 15.5,
    build({ geometry }, toLocal, positions, colours) {
      if (geometry.type === 'LineString') quayWall(geometry.coordinates.map(toLocal), positions, colours)
      if (geometry.type === 'MultiLineString') {
        for (const line of geometry.coordinates) quayWall(line.map(toLocal), positions, colours)
      }
    },
  })
}

/**
 * An extrusion or line layer whose source features become ground meshes.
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
  return attachTiles(map, scene, origin, scale, {
    casters, material, renderOrder: -10,
    active(zoom) {
      material.opacity = shadowOpacity * shadowFade(zoom)
      return material.opacity > 0
    },
    build(feature, toLocal, positions) {
      const top = Number(feature.properties.height)
      const { geometry } = feature
      if (!(top > 0) || (geometry.type !== 'Polygon' && geometry.type !== 'MultiPolygon')) return
      for (const polygon of geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates) {
        prismShadow(polygon.map(ring => ring.map(toLocal)), top, positions)
      }
    },
  })
}

/**
 * Keep one mesh per loaded source tile, built from the features a layer draws.
 * @param {import('maplibre-gl').Map} map
 * @param {import('three').Scene} scene
 * @param {import('maplibre-gl').MercatorCoordinate} origin
 * @param {number} scale
 * @param {{casters: Caster[], material: import('three').Material, renderOrder?: number, colours?: boolean,
 *   active: (zoom: number) => boolean,
 *   build: (feature: import('maplibre-gl').GeoJSONFeature, toLocal: (point: number[]) => number[], positions: number[], colours: number[]) => void}} options
 */
function attachTiles(map, scene, origin, scale, { casters, material, renderOrder = 0, colours = false, active, build }) {
  /** @type {Map<string, Mesh>} */
  const tiles = new Map()
  const toLocal = localFrame(origin, scale)
  /** @type {ReturnType<typeof setTimeout> | 0} */
  let frame = 0
  let shown = false

  function remove(key) {
    const mesh = tiles.get(key)
    if (!mesh) return
    scene.remove(mesh)
    mesh.geometry.dispose()
    tiles.delete(key)
  }

  function update() {
    frame = 0
    shown = active(map.getZoom())
    for (const mesh of tiles.values()) mesh.visible = shown
    if (!shown) return
    const seen = new Set()
    for (const { layer, source, sourceLayer } of casters) {
      if (!map.getLayer(layer) || !map.getSource(source)) continue
      const filter = map.getFilter(layer)
      const features = map.querySourceFeatures(source, { ...(sourceLayer ? { sourceLayer } : {}), ...(filter ? { filter } : {}) })
      /** @type {Map<string, {positions: number[], colours: number[]}>} */
      const fresh = new Map()
      for (const feature of features) {
        // MapLibre names the canonical tile of each source feature.
        const { tile } = /** @type {{tile?: {z: number, x: number, y: number}}} */ (/** @type {unknown} */ (feature))
        const key = `${layer}/${tile?.z}/${tile?.x}/${tile?.y}`
        seen.add(key)
        if (tiles.has(key)) continue
        if (!fresh.has(key)) fresh.set(key, { positions: [], colours: [] })
        build(feature, toLocal, fresh.get(key).positions, fresh.get(key).colours)
      }
      for (const [key, { positions, colours: vertexColours }] of fresh) {
        if (!positions.length) continue
        const geometry = new BufferGeometry()
        geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
        if (colours) {
          geometry.setAttribute('color', new Float32BufferAttribute(vertexColours, 3))
          geometry.computeVertexNormals()
        }
        const mesh = new Mesh(geometry, material)
        mesh.renderOrder = renderOrder
        mesh.raycast = () => {}
        tiles.set(key, mesh)
        scene.add(mesh)
      }
    }
    for (const key of [...tiles.keys()]) {
      if (!seen.has(key)) remove(key)
    }
    map.triggerRepaint()
  }

  function schedule() {
    if (!frame) frame = setTimeout(update)
  }

  function zoom() {
    const wasShown = shown
    shown = active(map.getZoom())
    if (shown !== wasShown) schedule()
  }

  /** @param {import('maplibre-gl').MapSourceDataEvent} event */
  function sourceData(event) {
    if (!casters.some(({ source }) => source === event.sourceId)) return
    // A GeoJSON source replaced its data, so its cached tiles are stale.
    if (event.sourceDataType === 'content') {
      for (const key of [...tiles.keys()]) {
        if (casters.some(({ layer, source }) => source === event.sourceId && key.startsWith(layer + '/'))) remove(key)
      }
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
    for (const key of [...tiles.keys()]) remove(key)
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
