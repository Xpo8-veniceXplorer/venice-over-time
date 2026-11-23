import maplibregl from 'maplibre-gl'
import { BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshStandardMaterial, Vector4 } from 'three'

const { MercatorCoordinate } = maplibregl
const minZoom = 17
// Match the canonical tiles and clip buffer in scripts/tile-city.mjs.
const tileZoom = 16
const tileExtent = 4096
const tileBuffer = 64
const worldExtent = 2 ** tileZoom * tileExtent
const rialto = new maplibregl.LngLatBounds([12.3340, 45.4367], [12.3379, 45.4394])
const rialtoPiers = new Set([
  'osm-19269730-b195092f8da1b1e1', 'osm-19269730-cb867f47dd06c397',
  'osm-1388002230-18500f85a49267fe', 'osm-1388002230-e809a20713e6e9e8',
  'osm-19269730-52b0d120540ce444', 'osm-1388002230-1ad4bd46c53b8ff5',
])

// Grade C proportions for the dated frontage types in docs/period-appearance.md.
const periods = {
  '1500': { edition: 0, facade: 'gothic-house', bay: 2.25, storey: 3.0, width: 0.76, height: 1.45, arch: 0.28, door: 2.15 },
  c1729: { edition: 1, facade: 'early-modern-house', bay: 2.75, storey: 3.25, width: 0.94, height: 1.62, arch: 0, door: 2.35 },
  today: { edition: 7, facade: 'modern-house', bay: 2.60, storey: 3.0, width: 0.98, height: 1.38, arch: 0, door: 2.20 },
}

const wallFallback = new Color('#c5ad90')
const stone = new Color('#dfd6c4')

/** @typedef {{value: string, grade: string, sourceIds: readonly string[]}} AppearanceAttribute */
/** @typedef {{wall: AppearanceAttribute, trim: AppearanceAttribute, roof: AppearanceAttribute,
 *   colour: AppearanceAttribute, facade: AppearanceAttribute}} Appearance */
/** @typedef {(eraId: string, buildingId: string) => Appearance | undefined} AppearanceFor */
/** @typedef {{x: number, y: number, z: number}} Tile */
/** @typedef {ReturnType<import('maplibre-gl').Map['querySourceFeatures']>[number] & { tile?: Tile }} WallFeature */
/** @typedef {WallFeature & { tile: Tile }} CanonicalWallFeature */
/** @typedef {typeof periods[keyof typeof periods]} Period */
/** @typedef {[number, number]} Point */

/** @param {number[]} coordinate @returns {Point} */
function gridPoint([lng, lat]) {
  const { x, y } = MercatorCoordinate.fromLngLat([lng, lat])
  return [Math.round(x * worldExtent), Math.round(y * worldExtent)]
}

/** @param {Point} point @param {Tile} tile */
function isClipVertex([x, y], tile) {
  const u = x - tile.x * tileExtent
  const v = y - tile.y * tileExtent
  return u <= -tileBuffer || v <= -tileBuffer || u >= tileExtent + tileBuffer || v >= tileExtent + tileBuffer
}

/**
 * @param {CanonicalWallFeature[]} features
 * @param {string} eraId
 * @param {Period} period
 * @param {import('maplibre-gl').MercatorCoordinate} origin
 * @param {number} scale
 * @param {AppearanceFor} appearanceFor
 */
function wallGeometry(features, eraId, period, origin, scale, appearanceFor) {
  const positions = []
  const colours = []
  const coordinates = []
  const layouts = []
  const indices = []
  const seen = new Set()
  /** @type {Map<string, Appearance | undefined>} */
  const appearances = new Map()
  const metresPerUnit = 1 / (scale * worldExtent)
  const originX = origin.x * worldExtent
  const originY = origin.y * worldExtent

  for (const feature of features) {
    const props = feature.properties
    const { building_id: id, building_lon: lng, building_lat: lat, height, first, last } = props
    if (props.tier !== 'wall' || !Number.isInteger(first) || !Number.isInteger(last) ||
        period.edition < first || period.edition > last || props.base !== 0 ||
        !Number.isFinite(height) || height < 5.5 || height > 24 ||
        !Number.isFinite(lng) || !Number.isFinite(lat) || !rialto.contains([lng, lat]) ||
        typeof id !== 'string' || rialtoPiers.has(id) ||
        !((id.startsWith('osm-') && props.height_source === 'atlas-modern-massing') ||
          (id.startsWith('ctrn-') && props.height_source === 'arpav-ctrn-edifici'))) continue

    if (!appearances.has(id)) appearances.set(id, appearanceFor(eraId, id))
    const appearance = appearances.get(id)
    if (appearance?.facade?.grade !== 'C' || appearance.facade.value !== period.facade ||
        !appearance.facade.sourceIds?.length) continue

    const geometry = feature.geometry
    if (geometry.type !== 'Polygon' && geometry.type !== 'MultiPolygon') continue
    const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
    const hex = appearance.colour?.value ?? ''
    const colour = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex) && appearance.colour.sourceIds?.length
      ? new Color(hex) : wallFallback
    const trim = Number(appearance.trim?.value === 'istrian-stone' &&
      ['A', 'B', 'C'].includes(appearance.trim.grade) && !!appearance.trim.sourceIds?.length)
    const storey = height / Math.max(1, Math.round(height / period.storey))

    for (const polygon of polygons) {
      for (const [ringIndex, ring] of polygon.entries()) {
        const points = ring.map(gridPoint)
        const [corner] = points
        if (points.length < 4) continue
        let signedArea = 0
        for (let i = 1; i < points.length - 1; i++) {
          const [ax, ay] = points[i]
          const [bx, by] = points[i + 1]
          signedArea += (ax - corner[0]) * (by - corner[1]) - (ay - corner[1]) * (bx - corner[0])
        }
        if (!signedArea) continue
        // Reverse the outer ring (or hole) as needed for outward-facing triangles in east/north/up.
        const reverse = (signedArea > 0) === (ringIndex === 0)

        for (let i = 1; i < points.length; i++) {
          const a = points[i - 1]
          const b = points[i]
          // A buffered neighbour can supply the full edge. A clip cut has no durable layout origin.
          if (isClipVertex(a, feature.tile) || isClipVertex(b, feature.tile)) continue
          const length = Math.hypot(b[0] - a[0], b[1] - a[1]) * metresPerUnit
          if (length < 2.5) continue
          const [start, end] = a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]) ? [a, b] : [b, a]
          const key = `${id}:${start}:${end}`
          if (seen.has(key)) continue
          seen.add(key)

          const ax = (start[0] - originX) * metresPerUnit
          const ay = (originY - start[1]) * metresPerUnit
          const bx = (end[0] - originX) * metresPerUnit
          const by = (originY - end[1]) * metresPerUnit
          const offset = positions.length / 3
          positions.push(ax, ay, 0, bx, by, 0, bx, by, height, ax, ay, height)
          coordinates.push(0, 0, length, 0, length, height, 0, height)
          const bays = Math.max(1, Math.round(length / period.bay))
          const bay = length / bays
          const door = ringIndex === 0 && length >= 4.5 ? (Math.floor((bays - 1) / 2) + 0.5) * bay : -2
          for (let v = 0; v < 4; v++) {
            colours.push(colour.r, colour.g, colour.b)
            layouts.push(bay, storey, door, trim)
          }
          if (reverse === (a === start)) {
            indices.push(offset, offset + 2, offset + 1, offset, offset + 3, offset + 2)
          } else {
            indices.push(offset, offset + 1, offset + 2, offset, offset + 2, offset + 3)
          }
        }
      }
    }
  }

  if (!indices.length) return undefined
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3))
  geometry.setAttribute('facadePosition', new Float32BufferAttribute(coordinates, 2))
  geometry.setAttribute('facadeLayout', new Float32BufferAttribute(layouts, 4))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

const fragment = `
  varying vec2 vFacadePosition;
  varying vec4 vFacadeLayout;
  uniform vec4 facadePeriod;
  uniform vec3 facadeStone;

  // Signed distances in metres. The cap ends at the top of the opening.
  float facadeOpening(vec2 p, float halfWidth, float height, float arch) {
    float sides = abs(p.x) - halfWidth;
    float shape = max(sides, p.y - height);
    if (arch > 0.0 && p.y > height - arch) {
      vec2 cap = vec2(p.x, (p.y - height + arch) * halfWidth / arch);
      shape = length(cap) - halfWidth;
    }
    return max(shape, -p.y);
  }

  float facadeCoverage(float distance) {
    float pixel = max(0.001, fwidth(distance));
    return 1.0 - smoothstep(-pixel * 0.5, pixel * 0.5, distance);
  }

  vec3 facadeColour(vec3 wall) {
    vec2 p = vFacadePosition;
    float bay = vFacadeLayout.x;
    float storey = vFacadeLayout.y;
    float doorX = p.x - vFacadeLayout.z;
    float windowX = mod(p.x, bay) - bay * 0.5;
    float floorY = mod(p.y, storey);
    float upper = step(storey, p.y);
    float windowHeight = mix(0.77, facadePeriod.y, upper);
    float sill = (storey - windowHeight) * 0.45;
    float window = facadeOpening(vec2(windowX, floorY - sill),
      facadePeriod.x * 0.5, windowHeight, facadePeriod.z * upper);
    // On the ground floor, the door takes the place of its window.
    window = mix(max(window, 0.72 - abs(doorX)), window, upper);
    float door = facadeOpening(vec2(doorX, p.y - 0.04), 0.51, facadePeriod.w, facadePeriod.z);
    float opening = min(window, door);

    float detail = 1.0 - smoothstep(0.48, 1.20, max(fwidth(p.x), fwidth(p.y)));
    float recess = facadeCoverage(opening);
    float surround = facadeCoverage(opening - 0.12) * vFacadeLayout.w;
    float sillTrim = facadeCoverage(max(abs(windowX) - facadePeriod.x * 0.62, abs(floorY - sill + 0.04) - 0.07));
    sillTrim *= max(upper, smoothstep(0.65, 0.74, abs(doorX))) * vFacadeLayout.w;
    vec3 colour = mix(wall, facadeStone, max(surround, sillTrim) * detail);
    vec3 interior = mix(vec3(0.061, 0.047, 0.036), vec3(0.023, 0.020, 0.019),
      facadeCoverage(opening + 0.09));
    return mix(colour, interior, recess * detail);
  }
`

/** @param {Period} period */
function facadeMaterial(period) {
  // Pull the detail surface forward in depth without changing the wall footprint.
  const material = new MeshStandardMaterial({
    vertexColors: true, roughness: 0.98, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
  })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.facadePeriod = { value: new Vector4(period.width, period.height, period.arch, period.door) }
    shader.uniforms.facadeStone = { value: stone }
    shader.vertexShader = `attribute vec2 facadePosition;
      attribute vec4 facadeLayout;
      varying vec2 vFacadePosition;
      varying vec4 vFacadeLayout;
      ${shader.vertexShader}`.replace('#include <project_vertex>', `#include <project_vertex>
      vFacadePosition = facadePosition;
      vFacadeLayout = facadeLayout;`)
    shader.fragmentShader = (fragment + shader.fragmentShader).replace(
      '#include <color_fragment>',
      '#include <color_fragment>\n diffuseColor.rgb = facadeColour(diffuseColor.rgb);',
    )
  }
  return material
}

/**
 * Attach grade C ordinary façades in the Rialto trial. Call in the normal 3D scene.
 * @param {import('maplibre-gl').Map} map
 * @param {import('three').Scene} scene
 * @param {string} eraId
 * @param {import('maplibre-gl').MercatorCoordinate} origin
 * @param {number} scale
 * @param {AppearanceFor} appearanceFor
 * @returns {() => void}
 */
export function attachOrdinaryFacades(map, scene, eraId, origin, scale, appearanceFor) {
  if (!Object.hasOwn(periods, eraId) || !appearanceFor) return () => {}
  const period = periods[/** @type {keyof typeof periods} */ (eraId)]
  const material = facadeMaterial(period)
  /** @type {Mesh | undefined} */
  let mesh
  let loadedTiles = ''
  let close = false

  function removeMesh() {
    if (!mesh) return
    scene.remove(mesh)
    mesh.geometry.dispose()
    mesh = undefined
    map.triggerRepaint()
  }

  function update() {
    close = map.getZoom() >= minZoom
    if (!close || !map.getSource('buildings')) {
      loadedTiles = ''
      removeMesh()
      return
    }
    const bounds = map.getBounds()
    const inTrial = bounds.getWest() <= rialto.getEast() && bounds.getEast() >= rialto.getWest() &&
      bounds.getSouth() <= rialto.getNorth() && bounds.getNorth() >= rialto.getSouth()
    /** @type {WallFeature[]} */
    const features = inTrial ? map.querySourceFeatures('buildings', { sourceLayer: 'buildings', filter: ['all',
      ['==', ['get', 'tier'], 'wall'], ['<=', ['get', 'first'], period.edition], ['>=', ['get', 'last'], period.edition],
    ] }) : []
    // MapLibre exposes canonical coordinates as tile on querySourceFeatures results.
    const canonical = features.filter(
      /** @returns {feature is CanonicalWallFeature} */ feature => feature.tile?.z === tileZoom,
    )
    const signature = [...new Set(canonical.map(({ tile }) => `${tile.x}/${tile.y}`))].sort().join(',')
    if (signature === loadedTiles) return
    loadedTiles = signature
    removeMesh()
    const geometry = wallGeometry(canonical, eraId, period, origin, scale, appearanceFor)
    if (!geometry) return
    mesh = new Mesh(geometry, material)
    scene.add(mesh)
    map.triggerRepaint()
  }

  function zoom() {
    if (close !== (map.getZoom() >= minZoom)) update()
  }

  /** @param {import('maplibre-gl').MapSourceDataEvent} event */
  function sourceData(event) {
    if (event.sourceId === 'buildings' && event.isSourceLoaded) update()
  }

  map.on('moveend', update)
  map.on('zoom', zoom)
  map.on('sourcedata', sourceData)
  update()
  return () => {
    map.off('moveend', update)
    map.off('zoom', zoom)
    map.off('sourcedata', sourceData)
    removeMesh()
    material.dispose()
  }
}
