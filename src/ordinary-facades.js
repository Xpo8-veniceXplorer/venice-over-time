import maplibregl from 'maplibre-gl'
import { BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshStandardMaterial, Vector4 } from 'three'
import { appearanceFor as ordinaryAppearance, periodMaterials } from './period-materials.js'
import { isRialtoFacadeWall, rialtoFacadeBounds, rialtoFacadeEditions } from './rialto-ordinary-finishes.js'
import { giudeccaFacadeBounds, giudeccaFacadeWall } from './giudecca-domestic-facades.js'

const { MercatorCoordinate } = maplibregl
const fadeStart = 16.75
const fadeEnd = 17.65
// Match the canonical tiles and clip buffer in scripts/tile-city.mjs.
const tileZoom = 16
const tileExtent = 4096
const tileBuffer = 64
const worldExtent = 2 ** tileZoom * tileExtent
// Type studies from Carpaccio's c. 1496 Rialto, Canaletto's c. 1730 Rialto
// and the 2024 Rialto photos. These dimensions and rhythms are grade C.
const periods = {
  '1500': { edition: rialtoFacadeEditions['1500'], facade: 'gothic-house', bay: 2.25, storey: 3.1, width: 0.72, height: 1.58, arch: 0.32, door: 2.12, bays: 3 },
  c1729: { edition: rialtoFacadeEditions.c1729, facade: 'early-modern-house', bay: 2.6, storey: 3.35, width: 0.82, height: 1.60, arch: 0, door: 2.26, bays: 4 },
  today: { edition: rialtoFacadeEditions.today, facade: 'modern-house', bay: 2.55, storey: 3.15, width: 0.88, height: 1.40, arch: 0, door: 2.16, bays: 4 },
}
const giudeccaPeriod = { edition: 7, facade: 'sacca-fisola-housing', bay: 3.2, storey: 3.0,
  width: 0.9, height: 1.3, arch: 0, door: 0, bays: 9 }
// The 2826081 courtyard frontage on the compound's Today wall (z16/35010/23464).
const fregnanCourtyardStart = gridPoint([12.31669306755066, 45.42679515899155])
const fregnanCourtyardEnd = gridPoint([12.31692910194397, 45.426727391546564])

const apron = 4.2
const stone = new Color(periodMaterials['istrian-stone'].baseColor)

/** @typedef {{value: string, grade: string, sourceIds: readonly string[]}} AppearanceAttribute */
/** @typedef {{wall: AppearanceAttribute, trim: AppearanceAttribute, roof: AppearanceAttribute,
 *   colour: AppearanceAttribute, facade: AppearanceAttribute}} Appearance */
/** @typedef {(eraId: string, buildingId: string, properties: Record<string, unknown>) => Appearance | undefined} AppearanceFor */
/** @typedef {{x: number, y: number, z: number}} Tile */
/** @typedef {ReturnType<import('maplibre-gl').Map['querySourceFeatures']>[number] & { tile?: Tile }} WallFeature */
/** @typedef {WallFeature & { tile: Tile }} CanonicalWallFeature */
/** @typedef {typeof periods[keyof typeof periods]} Period */
/** @typedef {[number, number]} Point */
/** @typedef {{feature: CanonicalWallFeature, rings: Point[][], minX: number, minY: number, maxX: number, maxY: number}} Footprint */
/** @typedef {{start: Point, end: Point, length: number, flip: boolean, broad: boolean, height: number, colour: Color, trim: number, panels: boolean}} Edge */

/** @param {number[]} coordinate @returns {Point} */
function gridPoint([lng, lat]) {
  const { x, y } = MercatorCoordinate.fromLngLat([lng, lat])
  return [Math.round(x * worldExtent), Math.round(y * worldExtent)]
}

/** @param {Point} point @param {Tile} tile */
function isClipVertex([x, y], tile, margin = 0) {
  const u = x - tile.x * tileExtent
  const v = y - tile.y * tileExtent
  return u <= -tileBuffer + margin || v <= -tileBuffer + margin ||
    u >= tileExtent + tileBuffer - margin || v >= tileExtent + tileBuffer - margin
}

/** @param {CanonicalWallFeature[]} features @param {Period} period */
function footprintsByTile(features, period) {
  /** @type {Map<string, Footprint[]>} */
  const tiles = new Map()
  for (const feature of features) {
    const { tier, first, last, base, height } = feature.properties
    if (tier !== 'wall' || !Number.isInteger(first) || !Number.isInteger(last) ||
        period.edition < first || period.edition > last || base !== 0 || !(height > 0)) continue
    const geometry = feature.geometry
    if (geometry.type !== 'Polygon' && geometry.type !== 'MultiPolygon') continue
    const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
    const key = `${feature.tile.x}/${feature.tile.y}`
    if (!tiles.has(key)) tiles.set(key, [])
    for (const polygon of polygons) {
      const rings = polygon.map(ring => ring.map(gridPoint))
      const xs = rings[0].map(([x]) => x)
      const ys = rings[0].map(([, y]) => y)
      tiles.get(key).push({ feature, rings, minX: Math.min(...xs), minY: Math.min(...ys),
        maxX: Math.max(...xs), maxY: Math.max(...ys) })
    }
  }
  return tiles
}

/** @param {Footprint} footprint */
function containsPoint({ rings, minX, minY, maxX, maxY }, x, y) {
  if (x < minX || x > maxX || y < minY || y > maxY) return false
  let inside = false
  // Ray crossings also subtract the holes of a polygon.
  for (const ring of rings) {
    for (let i = 1; i < ring.length; i++) {
      const [ax, ay] = ring[i - 1]
      const [bx, by] = ring[i]
      if ((ay > y) !== (by > y) && x < ax + (bx - ax) * (y - ay) / (by - ay)) inside = !inside
    }
  }
  return inside
}

/** @param {Footprint} footprint @param {Footprint[]} neighbours @param {number} metresPerUnit */
function* exposedEdges({ feature: { tile }, rings: [ring], minX, minY, maxX, maxY }, neighbours, metresPerUnit) {
  const [corner] = ring
  let signedArea = 0
  for (let i = 1; i < ring.length - 1; i++) {
    const [ax, ay] = ring[i]
    const [bx, by] = ring[i + 1]
    signedArea += (ax - corner[0]) * (by - corner[1]) - (ay - corner[1]) * (bx - corner[0])
  }
  if (!signedArea) return

  const margin = apron / metresPerUnit
  const nearby = neighbours.filter(footprint => footprint.minX <= maxX + margin &&
    footprint.maxX >= minX - margin && footprint.minY <= maxY + margin && footprint.maxY >= minY - margin)

  for (let i = 1; i < ring.length; i++) {
    const a = ring[i - 1]
    const b = ring[i]
    if (isClipVertex(a, tile) || isClipVertex(b, tile)) continue
    const dx = b[0] - a[0]
    const dy = b[1] - a[1]
    const length = Math.hypot(dx, dy) * metresPerUnit
    if (length < 3.2) continue
    const nx = Math.sign(signedArea) * dy / length
    const ny = -Math.sign(signedArea) * dx / length
    // Take all clearance measurements inside one tile's buffer. Another copy
    // can supply the edge if clipping or the apron makes it unusable here.
    if (isClipVertex([a[0] + apron * nx, a[1] + apron * ny], tile) ||
        isClipVertex([b[0] + apron * nx, b[1] + apron * ny], tile)) continue
    const samples = Math.max(3, Math.ceil(length / 1.6))
    /** @param {number} distance */
    function clear(distance) {
      for (let sample = 0; sample < samples; sample++) {
        const t = (sample + 0.5) / samples
        const x = a[0] + t * dx + distance * nx
        const y = a[1] + t * dy + distance * ny
        if (nearby.some(footprint => containsPoint(footprint, x, y))) return false
      }
      return true
    }
    // Narrow alleys can have upper windows. Clear space alone only supports
    // an inferred exterior front, so even a wide apron need not get a door.
    if (!clear(0.55) || !clear(1.35)) continue
    const [start, end] = a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]) ? [a, b] : [b, a]
    yield { start, end, length, flip: (signedArea > 0) === (a === start), broad: clear(2.7) && clear(apron) }
  }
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
  const trims = []
  const indices = []
  /** @type {Map<string, Partial<Appearance> | undefined>} */
  const appearances = new Map()
  /** @type {Map<string, Edge>} */
  const edges = new Map()
  /** @type {Map<string, {key: string, length: number}>} */
  const doors = new Map()
  const fallback = new Color(ordinaryAppearance(eraId).colour.value)
  const metresPerUnit = 1 / (scale * worldExtent)
  const originX = origin.x * worldExtent
  const originY = origin.y * worldExtent
  const housing = period === giudeccaPeriod

  for (const neighbours of footprintsByTile(features, period).values()) {
    for (const footprint of neighbours) {
      const { feature, rings: [ring] } = footprint
      const props = feature.properties
      const { building_id: id, height } = props
      const housingEvidence = housing ? giudeccaFacadeWall(props) : undefined
      if (housing ? !housingEvidence : !isRialtoFacadeWall(props, period.edition)) continue

      if (!appearances.has(id)) appearances.set(id, housingEvidence ?? appearanceFor(eraId, id, props))
      const appearance = appearances.get(id)
      const facade = appearance?.facade
      const panels = housing && facade?.value === 'fregnan-lot-1-panels' && facade.grade === 'B'
      if (!facade?.sourceIds.length || (!panels && (facade.grade !== 'C' || facade.value !== period.facade))) continue

      const hex = appearance.colour?.value ?? ''
      const colour = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex) && appearance.colour.sourceIds?.length
        ? new Color(hex) : fallback
      const trim = Number(appearance.trim?.value === 'istrian-stone' &&
        ['A', 'B', 'C'].includes(appearance.trim.grade) && !!appearance.trim.sourceIds?.length)
      // Choose a single entrance only when the uncut footprint and the
      // surroundings of all its edges can be compared.
      const complete = ring.every(point => !isClipVertex(point, feature.tile, apron / metresPerUnit))
      for (const edge of exposedEdges(footprint, neighbours, metresPerUnit)) {
        if (panels && (edge.start[0] !== fregnanCourtyardStart[0] || edge.start[1] !== fregnanCourtyardStart[1] ||
            edge.end[0] !== fregnanCourtyardEnd[0] || edge.end[1] !== fregnanCourtyardEnd[1])) continue
        const key = `${id}:${edge.start}:${edge.end}`
        if (!edges.has(key)) edges.set(key, { ...edge, height, colour, trim, panels })
        if (housing || !complete || !edge.broad || edge.length < 4.8) continue
        const current = doors.get(id)
        if (!current || edge.length > current.length || (edge.length === current.length && key < current.key)) {
          doors.set(id, { key, length: edge.length })
        }
      }
    }
  }

  const doorEdges = new Set([...doors.values()].map(({ key }) => key))
  for (const [key, { start, end, length, flip, broad, height, colour, trim, panels }] of edges) {
    const ax = (start[0] - originX) * metresPerUnit
    const ay = (originY - start[1]) * metresPerUnit
    const bx = (end[0] - originX) * metresPerUnit
    const by = (originY - end[1]) * metresPerUnit
    const offset = positions.length / 3
    positions.push(ax, ay, 0, bx, by, 0, bx, by, height, ax, ay, height)
    coordinates.push(-length / 2, 0, length / 2, 0, length / 2, height, -length / 2, height)
    const storey = height / (panels ? 3 : Math.round(height / period.storey))
    const bays = Math.min(broad ? period.bays : 2, 1 + Math.max(0, Math.floor((length - 2.8) / period.bay)))
    const spacing = Math.min(period.bay * 1.35, (length - 2.8) / Math.max(1, bays - 1))
    for (let v = 0; v < 4; v++) {
      colours.push(colour.r, colour.g, colour.b)
      layouts.push(spacing, storey, bays, panels ? 2 : Number(doorEdges.has(key)))
      trims.push(trim)
    }
    if (flip) indices.push(offset, offset + 2, offset + 1, offset, offset + 3, offset + 2)
    else indices.push(offset, offset + 1, offset + 2, offset, offset + 2, offset + 3)
  }

  if (!indices.length) return undefined
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3))
  geometry.setAttribute('facadePosition', new Float32BufferAttribute(coordinates, 2))
  geometry.setAttribute('facadeLayout', new Float32BufferAttribute(layouts, 4))
  geometry.setAttribute('facadeTrim', new Float32BufferAttribute(trims, 1))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

const fragment = `
  varying vec2 vFacadePosition;
  varying vec4 vFacadeLayout;
  varying float vFacadeTrim;
  uniform vec4 facadePeriod;
  uniform vec3 facadeStone;
  uniform float facadeFade;

  // Signed distances in metres. The Gothic head tapers to a point.
  float facadeOpening(vec2 p, float halfWidth, float height, float arch) {
    float taper = clamp((p.y - height + arch) / max(arch, 0.001), 0.0, 1.0);
    float span = halfWidth * (1.0 - step(0.001, arch) * taper * taper);
    return max(abs(p.x) - span, max(p.y - height, -p.y));
  }

  float facadeCoverage(float distance) {
    float pixel = clamp(fwidth(distance), 0.001, 0.65);
    return 1.0 - smoothstep(-pixel * 0.5, pixel * 0.5, distance);
  }

  vec4 facadeColour(vec3 wall) {
    vec2 p = vFacadePosition;
    float spacing = vFacadeLayout.x;
    float storey = vFacadeLayout.y;
    float halfGroup = (vFacadeLayout.z - 1.0) * 0.5;
    float bay = clamp(floor(p.x / spacing + halfGroup + 0.5), 0.0, 2.0 * halfGroup);
    float windowX = p.x - (bay - halfGroup) * spacing;
    float floorIndex = max(1.0, floor(p.y / storey));
    float floorY = p.y - floorIndex * storey;
    float principal = 1.0 - step(0.5, abs(floorIndex - 1.0));
    float windowHeight = facadePeriod.y * mix(0.71, 1.0, principal);
    float sill = (storey - windowHeight) * 0.47;
    float window = facadeOpening(vec2(windowX, floorY - sill),
      facadePeriod.x * mix(0.43, 0.5, principal), windowHeight, facadePeriod.z);
    float door = mix(2.0, facadeOpening(vec2(p.x, p.y - 0.04), 0.47, facadePeriod.w, 0.0), vFacadeLayout.w);
    float opening = min(window, door);

    #ifdef GIUDECCA_PANELS
      float panelJoint = 0.0;
      if (vFacadeLayout.w == 2.0) {
        // Lot 1 has two upper perforated bands above solid spandrels.
        float panelRow = max(1.0, floor(p.y / storey));
        float panelY = p.y - panelRow * storey - 0.48 * storey;
        float cell = floor(p.x / 1.38 + 0.5);
        float panelX = p.x - cell * 1.38;
        float slot = mod(cell + 2.0 * panelRow, 5.0);
        float glazed = step(0.5, slot) * (1.0 - step(2.5, slot)) + step(3.5, slot);
        opening = glazed > 0.5 ? facadeOpening(vec2(panelX, panelY + 0.58), 0.48, 1.16, 0.0) : 2.0;
        float jointDistance = min(abs(abs(panelY) - 0.67),
          max(abs(abs(panelX) - 0.69), abs(panelY) - 0.67));
        panelJoint = facadeCoverage(jointDistance - 0.055) * 0.24;
        if (panelRow > 2.0) {
          opening = 2.0;
          panelJoint = 0.0;
        }
      }
    #endif

    float detail = facadeFade * (1.0 - smoothstep(0.60, 1.35, max(fwidth(p.x), fwidth(p.y))));
    float inside = facadeCoverage(opening);
    float surround = max(0.0, facadeCoverage(opening - 0.08) - inside) * vFacadeTrim * 0.36;
    float recess = inside * mix(0.46, 0.69, facadeCoverage(opening + 0.08));
    #ifdef GIUDECCA_PANELS
      if (panelJoint > 0.0) return vec4(wall * 1.22, panelJoint * detail);
    #endif
    float alpha = surround + recess;
    if (alpha * detail == 0.0) discard;
    return vec4((wall * 0.37 * recess + facadeStone * surround) / alpha, alpha * detail);
  }
`

/** @param {Period} period @param {{value: number}} fade */
function facadeMaterial(period, fade) {
  // Blend only the openings over the existing lit wall, with its depth intact.
  const material = new MeshStandardMaterial({
    vertexColors: true, roughness: 0.98, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
    transparent: true, depthWrite: false,
  })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.facadePeriod = { value: new Vector4(period.width, period.height, period.arch, period.door) }
    shader.uniforms.facadeStone = { value: stone }
    shader.uniforms.facadeFade = fade
    shader.vertexShader = `attribute vec2 facadePosition;
      attribute vec4 facadeLayout;
      attribute float facadeTrim;
      varying vec2 vFacadePosition;
      varying vec4 vFacadeLayout;
      varying float vFacadeTrim;
      ${shader.vertexShader}`.replace('#include <project_vertex>', `#include <project_vertex>
      vFacadePosition = facadePosition;
      vFacadeLayout = facadeLayout;
      vFacadeTrim = facadeTrim;`)
    const definitions = period === giudeccaPeriod ? '#define GIUDECCA_PANELS\n' : ''
    shader.fragmentShader = (definitions + fragment + shader.fragmentShader).replace(
      '#include <color_fragment>',
      '#include <color_fragment>\n diffuseColor = facadeColour(diffuseColor.rgb);',
    )
  }
  material.customProgramCacheKey = () => period === giudeccaPeriod ? 'giudecca-facades' : 'rialto-facades'
  return material
}

/**
 * Attach dated ordinary façades in the normal 3D scene.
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
  const fade = { value: 0 }
  const rialto = facadeRegion(map, scene, eraId, origin, scale, appearanceFor, period, rialtoFacadeBounds, fade)
  const giudecca = eraId === 'today'
    ? facadeRegion(map, scene, eraId, origin, scale, appearanceFor, giudeccaPeriod, giudeccaFacadeBounds, fade)
    : undefined

  function update() {
    rialto.update()
    giudecca?.update()
  }

  function zoom() {
    const wasClose = fade.value > 0
    const progress = Math.min(1, Math.max(0, (map.getZoom() - fadeStart) / (fadeEnd - fadeStart)))
    fade.value = progress * progress * (3 - 2 * progress)
    if (wasClose !== (fade.value > 0)) update()
  }

  /** @param {import('maplibre-gl').MapSourceDataEvent} event */
  function sourceData(event) {
    if (event.sourceId === 'buildings' && event.isSourceLoaded) update()
  }

  map.on('moveend', update)
  map.on('zoom', zoom)
  map.on('sourcedata', sourceData)
  zoom()
  return () => {
    map.off('moveend', update)
    map.off('zoom', zoom)
    map.off('sourcedata', sourceData)
    giudecca?.dispose()
    rialto.dispose()
  }
}

/**
 * @param {import('maplibre-gl').Map} map
 * @param {import('three').Scene} scene
 * @param {string} eraId
 * @param {import('maplibre-gl').MercatorCoordinate} origin
 * @param {number} scale
 * @param {AppearanceFor} appearanceFor
 * @param {Period} period
 * @param {typeof rialtoFacadeBounds} region
 * @param {{value: number}} fade
 */
function facadeRegion(map, scene, eraId, origin, scale, appearanceFor, period, region, fade) {
  const material = facadeMaterial(period, fade)
  /** @type {Mesh | undefined} */
  let mesh
  let loadedTiles = ''

  function removeMesh() {
    if (!mesh) return false
    scene.remove(mesh)
    mesh.geometry.dispose()
    mesh = undefined
    return true
  }

  function update() {
    if (!fade.value || !map.getSource('buildings')) {
      loadedTiles = ''
      if (removeMesh()) map.triggerRepaint()
      return
    }
    const bounds = map.getBounds()
    const { west, south, east, north } = region
    const inRegion = bounds.getWest() <= east && bounds.getEast() >= west &&
      bounds.getSouth() <= north && bounds.getNorth() >= south
    /** @type {WallFeature[]} */
    const features = inRegion ? map.querySourceFeatures('buildings', { sourceLayer: 'buildings', filter: ['all',
      ['==', ['get', 'tier'], 'wall'], ['<=', ['get', 'first'], period.edition], ['>=', ['get', 'last'], period.edition],
    ] }) : []
    // MapLibre exposes canonical coordinates as tile on querySourceFeatures results.
    const canonical = features.filter(
      /** @returns {feature is CanonicalWallFeature} */ feature => feature.tile?.z === tileZoom,
    )
    const signature = [...new Set(canonical.map(({ tile }) => `${tile.x}/${tile.y}`))].sort().join(',')
    if (signature === loadedTiles) return
    loadedTiles = signature
    if (removeMesh()) map.triggerRepaint()
    const geometry = wallGeometry(canonical, eraId, period, origin, scale, appearanceFor)
    if (!geometry) return
    mesh = new Mesh(geometry, material)
    scene.add(mesh)
    map.triggerRepaint()
  }

  return {
    update,
    dispose() {
      // Context loss invalidates the style after this cleanup runs.
      removeMesh()
      material.dispose()
    },
  }
}
