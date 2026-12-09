import {
  BufferGeometry, Color, DoubleSide, Float32BufferAttribute, KeepStencilOp, Matrix4, Mesh, MeshBasicMaterial,
  MeshLambertMaterial, NotEqualStencilFunc, ReplaceStencilOp, ShapeUtils, Vector2,
} from 'three'
import { bridgeDeckZoom } from './city-ground.js'
import { shadowStep } from './key-light.js'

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

// The present-day bridges step up over the water from both quays. Their outlines come from the
// map. The rise, tread depth and fascia are illustrative.
export const bridgeTread = 0.45
const fasciaDepth = 0.6
const [deckColour, riserColour, fasciaColour] = ['#aaa398', '#d9d2c4', '#e4ded2'].map(colour => new Color(colour).toArray())

/** The height of a bridge's crown above its landings, from its length in metres. */
export const bridgeRise = (/** @type {number} */ length) => Math.min(2.4, Math.max(0.8, 0.15 * length))

/**
 * Keep the part of a polygon where `distance` is at least zero.
 * @param {number[][]} polygon @param {(point: number[]) => number} distance
 */
function clipPolygon(polygon, distance) {
  const out = []
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i]
    const b = polygon[(i + 1) % polygon.length]
    const da = distance(a)
    const db = distance(b)
    if (da >= 0) out.push(a)
    if ((da >= 0) !== (db >= 0)) {
      const t = da / (da - db)
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
    }
  }
  return out
}

/**
 * A stepped deck over a bridge outline: flat treads that rise to a crown along the outline's
 * long axis, risers between them and a stone fascia below each edge, which opens the span over the water.
 * @param {number[][]} ring The outline in metres, closed or open.
 * @param {number[]} positions
 * @param {number[]} colours
 * @returns {number} The length spanned, or 0 for an outline too small to step.
 */
export function bridgeDeck(ring, positions, colours) {
  const points = ring.length > 1 && ring[0][0] === ring.at(-1)[0] && ring[0][1] === ring.at(-1)[1] ? ring.slice(0, -1) : ring
  if (points.length < 3) return 0
  // The long axis of the outline, from its second moments.
  const cx = points.reduce((sum, [x]) => sum + x, 0) / points.length
  const cy = points.reduce((sum, [, y]) => sum + y, 0) / points.length
  let xx = 0
  let xy = 0
  let yy = 0
  for (const [x, y] of points) {
    xx += (x - cx) ** 2
    xy += (x - cx) * (y - cy)
    yy += (y - cy) ** 2
  }
  const angle = Math.atan2(2 * xy, xx - yy) / 2
  const axis = [Math.cos(angle), Math.sin(angle)]
  const along = (/** @type {number[]} */ [x, y]) => (x - cx) * axis[0] + (y - cy) * axis[1]
  const spans = points.map(along)
  const start = Math.min(...spans)
  const length = Math.max(...spans) - start
  if (length < 3) return 0
  const rise = bridgeRise(length)
  const treads = Math.max(4, Math.round(length / bridgeTread))
  const height = (/** @type {number} */ tread) => rise * Math.sin(Math.PI * (tread + 0.5) / treads)
  const quad = (a, b, za, zb, colour) => {
    positions.push(a[0], a[1], za, b[0], b[1], za, b[0], b[1], zb, a[0], a[1], za, b[0], b[1], zb, a[0], a[1], zb)
    for (let vertex = 0; vertex < 6; vertex++) colours.push(...colour)
  }
  for (let tread = 0; tread < treads; tread++) {
    const from = start + length * tread / treads
    const to = start + length * (tread + 1) / treads
    const piece = clipPolygon(clipPolygon(points, point => along(point) - from), point => to - along(point))
    if (piece.length < 3) continue
    const z = height(tread)
    for (const [a, b, c] of ShapeUtils.triangulateShape(piece.map(([x, y]) => new Vector2(x, y)), [])) {
      for (const index of [a, b, c]) positions.push(piece[index][0], piece[index][1], z)
      for (let vertex = 0; vertex < 3; vertex++) colours.push(...deckColour)
    }
    for (let i = 0; i < piece.length; i++) {
      const a = piece[i]
      const b = piece[(i + 1) % piece.length]
      const onCut = [from, to].some(cut => Math.abs(along(a) - cut) < 1e-6 && Math.abs(along(b) - cut) < 1e-6)
      if (!onCut) quad(a, b, z, Math.max(0, z - fasciaDepth), fasciaColour)
      // The riser up to the next tread stands on the shared cut.
      else if (tread + 1 < treads && Math.abs(along(a) - to) < 1e-6) quad(a, b, z, height(tread + 1), riserColour)
    }
  }
  return length
}

/**
 * Build the present-day bridges as stepped decks, except the crossings drawn as landmarks.
 * @param {import('maplibre-gl').Map} map
 * @param {import('three').Scene} scene
 * @param {import('maplibre-gl').MercatorCoordinate} origin
 * @param {number} scale
 * @param {number[][]} landmarks The anchors of the bridges modeled as landmarks.
 */
export function attachBridgeDecks(map, scene, origin, scale, landmarks) {
  const shadow = shadowMaterial()
  return attachTiles(map, scene, origin, scale, {
    casters: [{ layer: 'city-present-bridges', source: 'venice', sourceLayer: 'transportation' }],
    material: new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }),
    colours: true,
    shadow,
    active(zoom) {
      shadow.opacity = shadowOpacity * shadowFade(zoom)
      return zoom >= bridgeDeckZoom
    },
    build({ geometry, properties }, toLocal, positions, colours) {
      if (properties.class !== 'bridge' || geometry.type !== 'Polygon') return
      const ring = geometry.coordinates[0].map(toLocal)
      const xs = ring.map(([x]) => x)
      const ys = ring.map(([, y]) => y)
      const near = 12
      if (landmarks.map(toLocal).some(([x, y]) => x > Math.min(...xs) - near && x < Math.max(...xs) + near &&
        y > Math.min(...ys) - near && y < Math.max(...ys) + near)) return
      bridgeDeck(ring, positions, colours)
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
 *   shadow?: import('three').Material,
 *   active: (zoom: number) => boolean,
 *   build: (feature: import('maplibre-gl').GeoJSONFeature, toLocal: (point: number[]) => number[], positions: number[], colours: number[]) => void}} options
 */
function attachTiles(map, scene, origin, scale, { casters, material, renderOrder = 0, colours = false, shadow, active, build }) {
  /** @type {Map<string, Mesh>} */
  const tiles = new Map()
  /** @type {Map<string, Mesh>} */
  const shadows = new Map()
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
    if (shadows.has(key)) scene.remove(shadows.get(key))
    shadows.delete(key)
  }

  function update() {
    frame = 0
    shown = active(map.getZoom())
    for (const mesh of [...tiles.values(), ...shadows.values()]) mesh.visible = shown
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
        if (shadow) {
          // The same geometry, flattened onto the ground along the key light.
          const flat = new Mesh(geometry, shadow)
          flat.matrixAutoUpdate = false
          flat.matrix.copy(planarShadow)
          flat.renderOrder = -10
          flat.raycast = () => {}
          shadows.set(key, flat)
          scene.add(flat)
        }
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
    shadow?.dispose()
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
