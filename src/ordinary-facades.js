import maplibregl from 'maplibre-gl'
import { BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshStandardMaterial, Vector4 } from 'three'
import { appearanceFor as ordinaryAppearance, periodMaterials } from './period-materials.js'
import { hasPalette, trimTone } from './city-tones.js'
import { cannaregioHouse } from './cannaregio-c1863-facade.js'
import { calleOrbiFrontage, calleOrbiMesh, containsCalleOrbiCorner, sameGridPoint } from './calle-orbi-c1863-frontage.js'
import { castello5136Frontage, castello5136Meshes } from './castello-5136-1846-frontage.js'
import { domesticFacadeFor, parcelFrontageRequiresHit } from './domestic-facades.js'
import { calleOrbiWallId } from './wall-ids.js'
import { editionSlot, isEditionSlot } from './evidence-editions.js'
import { fraternaFrontage, fraternaFrontageMesh, isFraternaWall } from './fraterna-1913-frontage.js'
import { fregnanCourtyard, fregnanWallSwatch, giudeccaFacadeWall } from './giudecca-domestic-facades.js'
import { mendicantiFrontage, mendicantiFrontageMesh } from './mendicanti-1913-frontage.js'
import { isRialtoTodayWall, rialtoTodayFrontage, rialtoTodayMesh } from './rialto-today-frontage.js'
import { isRamoQuintoTodayWall, ramoQuintoTodayFrontage, ramoQuintoTodayMesh } from './ramo-quinto-today-frontage.js'
import { santElenaFrontage, santElenaFrontageMesh } from './sant-elena-frontage.js'
import { campo1501Frontage, campo1501Mesh } from './santa-croce-campo-frontage.js'
import { santaCroceFrontage } from './santa-croce-c1729-frontage.js'
import { monumentIds, withoutIds } from './san-marco-models.js'

const { MercatorCoordinate } = maplibregl
const fadeStart = 16.75
const fadeEnd = 17.65
// Match the canonical tiles and clip buffer in scripts/tile-city.mjs.
const tileZoom = 16
const tileExtent = 4096
const tileBuffer = 64
const worldExtent = 2 ** tileZoom * tileExtent
// Drawing dimensions are grade C comparisons, including the vertical rhythm.
// By edition. c. 1600 takes the 1500 house, the type of its appearance profile (research/data/period-appearance.json).
const gothicPeriod = { bay: 2.25, rise: 3.0, width: 0.72, height: 1.58, arch: 0.32, door: 2.12, bays: 3 }
/** @type {Record<string, Period>} */
const periods = {
  '1500': gothicPeriod,
  c1600: gothicPeriod,
  c1729: { bay: 2.6, rise: 3.35, width: 0.82, height: 1.60, arch: 0, door: 2.26, bays: 4 },
  '1846': { bay: 2.65, rise: 3.25, width: 0.88, height: 1.55, arch: 0, door: 2.21, bays: 4 },
  c1863: { bay: 2.55, rise: 3.2, width: 0.91, height: 1.48, arch: 0, door: 2.20, bays: 4 },
  c1886: { bay: 2.5, rise: 3.15, width: 0.94, height: 1.45, arch: 0, door: 2.19, bays: 5 },
  '1913': { bay: 2.55, rise: 3.12, width: 0.94, height: 1.43, arch: 0, door: 2.18, bays: 5 },
  '1997': { bay: 2.55, rise: 3.15, width: 0.88, height: 1.40, arch: 0, door: 2.16, bays: 4 },
  today: { bay: 2.55, rise: 3.15, width: 0.88, height: 1.40, arch: 0, door: 2.16, bays: 4 },
}
const rialtoTypes = { '1500': 'gothic-house', c1729: 'early-modern-house', today: 'modern-house' }
// Early block runs repeat upper openings. A doorway requires a registered frontage.
const earlyBlock1500 = { bay: 2.35, rise: 3.05, width: 0.68, height: 1.42, arch: 0, door: 0, bays: 7 }
/** @type {Record<string, Period>} */
const earlyBlockPeriods = {
  '1500': earlyBlock1500,
  c1600: earlyBlock1500,
  c1729: { bay: 2.65, rise: 3.15, width: 0.76, height: 1.48, arch: 0, door: 2.26, bays: 8 },
}
const blockPeriod = { bay: 3.1, rise: 3.0, width: 1.02, height: 1.32, arch: 0, door: 0, bays: 9 }
const giudeccaPeriod = { bay: 3.2, rise: 3.0, width: 0.9, height: 1.3, arch: 0, door: 0, bays: 9 }
// At most three wall-strip batches and 2100 wall strips, plus the localized c. 1863 corner.
// The largest strip batch stays under 6000 vertices. Prioritize nearby and sourced walls.
const maxWalls = 600
const maxEdges = 1400
const maxBlockWalls = 210
const maxBlockEdges = 650
const viewportStep = 256
const viewportPadding = 1024
const [fregnanCourtyardStart, fregnanCourtyardEnd] = fregnanCourtyard.edge.map(gridPoint)
const [fraternaStart, fraternaEnd] = fraternaFrontage.edge.map(gridPoint)
const [mendicantiStart, mendicantiEnd] = mendicantiFrontage.edge.map(gridPoint)
const [santElenaStart, santElenaEnd] = santElenaFrontage.edge.map(gridPoint)
const [campo1501Start, campo1501End] = campo1501Frontage.edge.map(gridPoint)

const canalHouseStart = gridPoint(cannaregioHouse.start)
const canalHouseEnd = gridPoint(cannaregioHouse.end)
const apron = 4.2
const stone = new Color(periodMaterials['istrian-stone'].baseColor)
const fregnanConcrete = new Color(fregnanWallSwatch)

/** @typedef {{value: string, grade: string, sourceIds: readonly string[]}} AppearanceAttribute */
/** @typedef {{wall: AppearanceAttribute, trim: AppearanceAttribute, roof: AppearanceAttribute,
 *   colour: AppearanceAttribute, facade: AppearanceAttribute}} Appearance */
/** @typedef {(eraId: string, buildingId: string, properties: Record<string, unknown>) => Appearance | undefined} AppearanceFor */
/** @typedef {{x: number, y: number, z: number}} Tile */
/** @typedef {ReturnType<import('maplibre-gl').Map['querySourceFeatures']>[number] & { tile?: Tile }} WallFeature */
/** @typedef {WallFeature & { tile: Tile }} CanonicalWallFeature */
/** @typedef {{bay: number, rise: number, width: number, height: number, arch: number, door: number, bays: number}} Period */
/** @typedef {[number, number]} Point */
/** @typedef {{feature: CanonicalWallFeature, rings: Point[][], minX: number, minY: number, maxX: number, maxY: number}} Footprint */
/** @typedef {{start: Point, end: Point, length: number, flip: boolean, broad: boolean, height: number, colour: Color, stone: Color, trim: number, panels: boolean, canalHouse: boolean, parcelMatched: boolean, parcelFrontageId?: string, campoCorner: boolean, pairedWindows: boolean, santaCroceWindows: boolean, laneLayout: number}} Edge */
/** @typedef {{minX: number, minY: number, maxX: number, maxY: number}} GridBounds */
/** @typedef {'historic' | 'block' | 'giudecca'} Batch */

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

/** @param {CanonicalWallFeature[]} features @param {number} edition */
export function footprintsByTile(features, edition) {
  /** @type {Map<string, Footprint[]>} */
  const tiles = new Map()
  for (const feature of features) {
    const { tier, first, last, base, height } = feature.properties
    if (tier !== 'wall' || !isEditionSlot(first) || !isEditionSlot(last) ||
        edition < first || edition > last || base !== 0 || !(height > 0)) continue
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

/** @param {Footprint} footprint @param {Footprint[]} neighbours @param {number} metresPerUnit
 * @param {import('./domestic-facades.js').ParcelEdge} [narrowLaneEdge] */
export function* exposedEdges({ feature: { tile }, rings: [ring], minX, minY, maxX, maxY }, neighbours, metresPerUnit, narrowLaneEdge) {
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
    const [start, end] = a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]) ? [a, b] : [b, a]
    const narrowLane = narrowLaneEdge && narrowLaneEdge[2] === start[0] && narrowLaneEdge[3] === start[1] &&
      narrowLaneEdge[4] === end[0] && narrowLaneEdge[5] === end[1]
    if (!clear(0.55) || (!narrowLane && !clear(1.35))) continue
    yield { start, end, length, flip: (signedArea > 0) === (a === start), broad: !narrowLane && clear(2.7) && clear(apron) }
  }
}

/**
 * @param {Map<string, Footprint[]>} tiles
 * @param {string} eraId
 * @param {Period} period
 * @param {import('maplibre-gl').MercatorCoordinate} origin
 * @param {number} scale
 * @param {AppearanceFor} appearanceFor
 * @param {GridBounds} bounds
 * @param {Batch} batch
 * @param {boolean} hasCalleOrbi
 * @param {{wallId: string, start: Point, end: Point}[]} replacedFrontages
 */
function wallGeometry(tiles, eraId, period, origin, scale, appearanceFor, bounds, batch, hasCalleOrbi, replacedFrontages) {
  const positions = []
  const colours = []
  const coordinates = []
  const layouts = []
  const trims = []
  const stones = []
  const indices = []
  let pairedWindowFace
  let laneFrontageFace
  /** @type {Map<string, ReturnType<typeof domesticFacadeFor>>} */
  const eligibility = new Map()
  /** @type {Map<string, Partial<Appearance> | undefined>} */
  const appearances = new Map()
  /** @type {Map<string, Edge>} */
  const edges = new Map()
  /** @type {Map<string, {key: string, length: number, frontageId?: string}>} */
  const doors = new Map()
  const fallback = new Color(ordinaryAppearance(eraId).colour.value)
  const metresPerUnit = 1 / (scale * worldExtent)
  const originX = origin.x * worldExtent
  const originY = origin.y * worldExtent
  const centreX = (bounds.minX + bounds.maxX) / 2
  const centreY = (bounds.minY + bounds.maxY) / 2
  const housing = batch === 'giudecca'
  const block = batch === 'block'
  /** @type {{footprint: Footprint, neighbours: Footprint[], distance: number}[]} */
  const candidates = []
  for (const neighbours of tiles.values()) {
    for (const footprint of neighbours) {
      const { feature, minX, minY, maxX, maxY } = footprint
      if (minX > bounds.maxX || minY > bounds.maxY || maxX < bounds.minX || maxY < bounds.minY) continue
      const id = feature.properties.building_id
      if (!eligibility.has(id)) eligibility.set(id, domesticFacadeFor(eraId, feature.properties))
      const record = eligibility.get(id)
      if (!record || (record.variant === 'rialto' ? 'historic' : record.variant) !== batch) continue
      candidates.push({ footprint, neighbours, distance: (minX + maxX - 2 * centreX) ** 2 + (minY + maxY - 2 * centreY) ** 2 })
    }
  }
  candidates.sort((a, b) => a.distance - b.distance ||
    a.footprint.feature.properties.building_id.localeCompare(b.footprint.feature.properties.building_id))

  const drawn = new Set()
  const wallBudget = housing ? 3 : block ? maxBlockWalls : maxWalls
  const edgeBudget = housing ? 50 : block ? maxBlockEdges : maxEdges
  for (const { footprint, neighbours } of candidates) {
    const { feature, rings: [ring] } = footprint
    const props = feature.properties
    const { building_id: id, height } = props
    if (drawn.size >= wallBudget && !drawn.has(id)) continue
    const record = eligibility.get(id)
    const canalHouse = Boolean(record?.canalHouse)
    const matched = record?.parcelEdges
    const parcelFrontageId = parcelFrontageRequiresHit(eraId, matched) ? id : undefined
    const santaCroce = eraId === santaCroceFrontage.edition && id === santaCroceFrontage.wallId
    const lane = record?.laneFrontage
    if (!appearances.has(id)) {
      appearances.set(id, record?.appearance ?? record?.canalHouse?.appearance ??
        (housing ? giudeccaFacadeWall(props) : appearanceFor(eraId, id, props)))
    }
    const appearance = appearances.get(id)
    const facade = record?.facade ?? appearance?.facade
    const panels = housing && facade?.value === 'fregnan-lot-1-panels' && facade.grade === 'B'
    if (!facade?.sourceIds.length || (!panels && !canalHouse && facade.grade !== 'C') ||
        (record?.variant === 'rialto' && facade.value !== rialtoTypes[eraId])) continue

    const hex = appearance?.colour?.value ?? ''
    const colour = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex) && appearance.colour.sourceIds?.length
      ? new Color(hex) : fallback
    // Codes 2 and 3 carry San Polo's window shape and trim treatment to the shader.
    const trim = record?.openingDetail === 'pointed-window-pairs' ? 2
      : record?.openingDetail === 'stone-window-sills' ? 3
        : Number((!block || Boolean(lane)) && !matched && appearance?.trim?.value === 'istrian-stone' &&
          ['A', 'B', 'C'].includes(appearance.trim.grade) && !!appearance.trim.sourceIds?.length)
    // Choose a single entrance only when the uncut footprint and the
    // surroundings of all its edges can be compared.
    const complete = ring.every(point => !isClipVertex(point, feature.tile, apron / metresPerUnit))
    const replacement = replacedFrontages.find(({ wallId }) => id === wallId)
    for (const edge of exposedEdges(footprint, neighbours, metresPerUnit, record?.narrowLaneEdge)) {
      if (replacement && sameGridPoint(edge.start, replacement.start) && sameGridPoint(edge.end, replacement.end)) continue
      if (panels && (edge.start[0] !== fregnanCourtyardStart[0] || edge.start[1] !== fregnanCourtyardStart[1] ||
          edge.end[0] !== fregnanCourtyardEnd[0] || edge.end[1] !== fregnanCourtyardEnd[1])) continue
      if (canalHouse && (edge.start[0] !== canalHouseStart[0] || edge.start[1] !== canalHouseStart[1] ||
          edge.end[0] !== canalHouseEnd[0] || edge.end[1] !== canalHouseEnd[1])) continue
      if (matched && !matched.some(([, , ax, ay, bx, by]) =>
        ax === edge.start[0] && ay === edge.start[1] && bx === edge.end[0] && by === edge.end[1])) continue
      if (lane && (lane.edge[0] !== edge.start[0] || lane.edge[1] !== edge.start[1] ||
          lane.edge[2] !== edge.end[0] || lane.edge[3] !== edge.end[1])) continue
      const key = `${id}:${edge.start}:${edge.end}`
      if (!edges.has(key)) {
        if (edges.size >= edgeBudget) break
        const campoCorner = hasCalleOrbi && id === calleOrbiWallId &&
          sameGridPoint(edge.start, calleOrbiFrontage.campoEnd) && sameGridPoint(edge.end, calleOrbiFrontage.corner)
        const [ax, ay, bx, by] = record.pairedWindows ?? []
        const pairedWindows = ax === edge.start[0] && ay === edge.start[1] &&
          bx === edge.end[0] && by === edge.end[1]
        const santaCroceWindows = santaCroce && sameGridPoint(edge.start, santaCroceFrontage.start) &&
          sameGridPoint(edge.end, santaCroceFrontage.end)
        // Each building's stone trim takes its tone from the edition palette.
        const stoneTone = hasPalette(eraId) ? new Color(trimTone(eraId, id).colour) : stone
        edges.set(key, { ...edge, height, colour: panels ? fregnanConcrete : colour, stone: stoneTone, trim, panels, canalHouse,
          parcelMatched: Boolean(matched), parcelFrontageId, campoCorner, pairedWindows, santaCroceWindows, laneLayout: lane ? (lane.pointed ? 5 : 6) : 0 })
        drawn.add(id)
      }
      const frontage = record?.frontageEdge
      if (frontage && sameGridPoint(edge.start, frontage[0]) && sameGridPoint(edge.end, frontage[1])) {
        doors.set(id, { key, length: edge.length, frontageId: id })
        continue
      }
      if (housing || block || canalHouse || matched || !complete || !edge.broad || edge.length < 4.8) continue
      const current = doors.get(id)
      if (!current || edge.length > current.length || (edge.length === current.length && key < current.key)) {
        doors.set(id, { key, length: edge.length })
      }
    }
  }

  const doorEdges = new Map([...doors.values()].map(door => [door.key, door]))
  /** @type {Record<number, string>} */
  const frontageFaces = {}
  for (const [key, { start, end, length, flip, broad, height, colour, stone: stoneTone, trim, panels, canalHouse, parcelMatched, parcelFrontageId, campoCorner, pairedWindows, santaCroceWindows, laneLayout }] of edges) {
    const ax = (start[0] - originX) * metresPerUnit
    const ay = (originY - start[1]) * metresPerUnit
    const bx = (end[0] - originX) * metresPerUnit
    const by = (originY - end[1]) * metresPerUnit
    const offset = positions.length / 3
    if (santaCroceWindows) pairedWindowFace = indices.length / 3
    if (laneLayout) laneFrontageFace = indices.length / 3
    positions.push(ax, ay, 0, bx, by, 0, bx, by, height, ax, ay, height)
    coordinates.push(-length / 2, 0, height, length / 2, 0, height,
      length / 2, height, height, -length / 2, height, height)
    // Fit one illustrative upper row on 5 m massing proxies. The documented
    // Lot 1 and canal-house patterns have their own spacing.
    const storey = panels ? height / 3 : parcelMatched && height < 5.5 ? 2.4 : period.rise
    // On the 1500 San Polo block, each principal bay carries two narrow lights.
    const bay = trim === 2 ? 4.1 : period.bay
    const bays = santaCroceWindows ? 2 : Math.min(broad ? period.bays : 2, 1 + Math.max(0, Math.floor((length - 2.8) / bay)))
    const spacing = santaCroceWindows ? santaCroceFrontage.spacing : Math.min(bay * 1.35, (length - 2.8) / Math.max(1, bays - 1))
    // A negative layout value marks the start of the sourced fragment in the campo strip.
    const detail = laneLayout || (campoCorner ? calleOrbiFrontage.dimensions.campoSpan - length / 2
      : panels ? 2 : pairedWindows ? 4 : Number(doorEdges.has(key)))
    for (let v = 0; v < 4; v++) {
      colours.push(colour.r, colour.g, colour.b)
      if (canalHouse) layouts.push(length, storey, 2, 3)
      else layouts.push(spacing, storey, bays, detail)
      trims.push(trim)
      stones.push(stoneTone.r, stoneTone.g, stoneTone.b)
    }
    const frontageId = doorEdges.get(key)?.frontageId ?? parcelFrontageId
    if (frontageId) {
      const firstFace = indices.length / 3
      frontageFaces[firstFace] = frontageFaces[firstFace + 1] = frontageId
    }
    if (flip) indices.push(offset, offset + 2, offset + 1, offset, offset + 3, offset + 2)
    else indices.push(offset, offset + 1, offset + 2, offset, offset + 2, offset + 3)
  }

  if (!indices.length) return undefined
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3))
  geometry.setAttribute('facadePosition', new Float32BufferAttribute(coordinates, 3))
  geometry.setAttribute('facadeLayout', new Float32BufferAttribute(layouts, 4))
  geometry.setAttribute('facadeTrim', new Float32BufferAttribute(trims, 1))
  geometry.setAttribute('facadeStone', new Float32BufferAttribute(stones, 3))
  geometry.userData.domesticFacades = { buildings: [...drawn], edges: edges.size, batch }
  if (pairedWindowFace !== undefined) geometry.userData.pairedWindowFace = pairedWindowFace
  if (laneFrontageFace !== undefined) geometry.userData.laneFrontageFace = laneFrontageFace
  if (Object.keys(frontageFaces).length) geometry.userData.frontageFaces = frontageFaces
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

const fragment = `
  varying vec3 vFacadePosition;
  varying vec4 vFacadeLayout;
  varying float vFacadeTrim;
  varying vec3 vFacadeStone;
  uniform vec4 facadePeriod;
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
    vec2 p = vFacadePosition.xy;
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
    bool paired = vFacadeTrim > 1.5 && vFacadeTrim < 2.5 && principal > 0.5;
    if (paired) windowX = abs(windowX) - 0.56;
    float windowHalfWidth = facadePeriod.x * mix(0.43, 0.5, principal);
    float window = facadeOpening(vec2(windowX, floorY - sill),
      windowHalfWidth, windowHeight, paired ? 0.32 : facadePeriod.z);
    // The paired pointed lights replace the central bay of the first upper row.
    if (vFacadeLayout.w == 4.0 && principal == 1.0 && abs(bay - halfGroup) < 0.5) {
      window = facadeOpening(vec2(abs(windowX) - 0.43, floorY - sill), 0.33, windowHeight, 0.32);
    }
    float door = vFacadeLayout.w == 1.0 ? facadeOpening(vec2(p.x, p.y - 0.04), 0.47, facadePeriod.w, 0.0) : 2.0;
    // Leave a clear top margin below the eaves.
    bool windowFits = floorIndex * storey + sill + windowHeight <= vFacadePosition.z - 0.25;
    if (!windowFits) window = 2.0;
    bool hasStoneSill = vFacadeTrim > 2.5 && windowFits;
    float sillSide = abs(windowX) - windowHalfWidth - 0.25;
    float stoneSill = hasStoneSill ? max(sillSide, abs(floorY - sill + 0.13) - 0.13) : 2.0;
    float sillShadow = hasStoneSill ? max(sillSide, abs(floorY - sill + 0.34) - 0.08) : 2.0;
    float opening = min(window, door);

    #ifdef CANNAREGIO_HOUSE
      // Skip the entire generic bay if its opening reaches the sourced campo fragment.
      if (vFacadeLayout.w < 0.0 && p.x - windowX + facadePeriod.x * 0.5 > -vFacadeLayout.w) opening = 2.0;
      if (vFacadeLayout.w == 3.0) {
        // Fractions of the canal wall’s span and height read from Querena’s view.
        float span = vFacadeLayout.x;
        float eaves = vFacadePosition.z;
        float east = step(0.0, p.x);
        float upperX = p.x - span * mix(-0.31, 0.36, east);
        float lowerX = p.x - span * mix(-0.32, 0.37, east);
        float lightX = p.x - span * mix(-0.34, 0.35, east);
        float upper = facadeOpening(vec2(upperX, p.y - eaves * 0.74), span * 0.085, eaves * 0.19, 0.0);
        float lower = facadeOpening(vec2(lowerX, p.y - eaves * 0.35), span * 0.082, eaves * 0.21, 0.0);
        float light = facadeOpening(vec2(lightX, p.y - eaves * 0.12), span * 0.050, eaves * 0.11, 0.0);
        float entry = facadeOpening(vec2(p.x + span * 0.01, p.y - eaves * 0.035), span * 0.068, eaves * 0.23, 0.0);
        opening = min(min(upper, lower), min(light, entry));
      }
    #endif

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

    float threshold = 0.0;
    float stoneWidth = 0.08;
    float stoneOpacity = 0.36;
    if (vFacadeLayout.w >= 5.0) {
      // Calle dei Fabbri, on one short wall only. Dimensions are illustrative metres.
      bool pointed = vFacadeLayout.w == 5.0;
      float pairedX = abs(p.x) - (pointed ? 0.53 : 0.88);
      float lower = facadeOpening(vec2(pairedX, p.y - 3.66),
        pointed ? 0.29 : 0.37, pointed ? 1.72 : 1.58, pointed ? 0.41 : 0.0);
      float upper = facadeOpening(vec2(pointed ? p.x : pairedX, p.y - 7.02),
        pointed ? 0.22 : 0.32, pointed ? 0.78 : 1.30, 0.0);
      float entryX = p.x + (pointed ? 0.64 : 0.0);
      float entry = facadeOpening(vec2(entryX, p.y - 0.16), 0.47, pointed ? 2.05 : 2.18, 0.0);
      threshold = facadeCoverage(facadeOpening(vec2(entryX, p.y), 0.65, 0.17, 0.0));
      opening = min(min(lower, upper), entry);
      stoneWidth = 0.12;
      stoneOpacity = 0.76;
    }

    float detail = facadeFade * (1.0 - smoothstep(0.60, 1.35, max(fwidth(p.x), fwidth(p.y))));
    float inside = facadeCoverage(opening);
    float surround = max(threshold, facadeCoverage(opening - stoneWidth) - inside) * min(vFacadeTrim, 1.0) * stoneOpacity;
    surround = max(surround, facadeCoverage(stoneSill) * (1.0 - inside) * 0.85);
    #ifdef CASTELLO_LANE
      if (vFacadeLayout.w == 1.0 && windowFits) {
        float ledge = facadeOpening(vec2(windowX, floorY - sill + 0.11), windowHalfWidth + 0.13, 0.11, 0.0);
        surround = facadeCoverage(ledge) * 0.82 * (1.0 - inside);
      }
    #endif
    float recess = inside * mix(0.46, 0.69, facadeCoverage(opening + 0.08));
    recess = max(recess, facadeCoverage(sillShadow) * (1.0 - surround) * 0.32);
    #ifdef GIUDECCA_PANELS
      if (panelJoint > 0.0) return vec4(wall * 1.22, panelJoint * detail);
    #endif
    float alpha = surround + recess;
    if (alpha * detail == 0.0) discard;
    return vec4((wall * 0.37 * recess + vFacadeStone * surround) / alpha, alpha * detail);
  }
`

/** @param {Period} period @param {{value: number}} fade */
function facadeMaterial(period, fade) {
  const hasCanalHouse = period === periods.c1863
  const hasCastelloLane = period === earlyBlockPeriods.c1729
  // Blend only the openings over the existing lit wall, with its depth intact.
  const material = new MeshStandardMaterial({
    vertexColors: true, roughness: 0.98, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
    transparent: true, depthWrite: false,
  })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.facadePeriod = { value: new Vector4(period.width, period.height, period.arch, period.door) }
    shader.uniforms.facadeFade = fade
    shader.vertexShader = `attribute vec3 facadePosition;
      attribute vec4 facadeLayout;
      attribute float facadeTrim;
      attribute vec3 facadeStone;
      varying vec3 vFacadePosition;
      varying vec4 vFacadeLayout;
      varying float vFacadeTrim;
      varying vec3 vFacadeStone;
      ${shader.vertexShader}`.replace('#include <project_vertex>', `#include <project_vertex>
      vFacadePosition = facadePosition;
      vFacadeLayout = facadeLayout;
      vFacadeTrim = facadeTrim;
      vFacadeStone = facadeStone;`)
    const definitions = period === giudeccaPeriod ? '#define GIUDECCA_PANELS\n'
      : hasCanalHouse ? '#define CANNAREGIO_HOUSE\n' : hasCastelloLane ? '#define CASTELLO_LANE\n' : ''
    shader.fragmentShader = (definitions + fragment + shader.fragmentShader).replace(
      '#include <color_fragment>',
      '#include <color_fragment>\n diffuseColor = facadeColour(diffuseColor.rgb);',
    )
  }
  material.customProgramCacheKey = () => period === giudeccaPeriod ? 'giudecca-facades'
    : hasCanalHouse ? 'c1863-ordinary-facades' : hasCastelloLane ? 'c1729-block-facades' : 'ordinary-facades'
  return material
}

/**
 * @param {import('maplibre-gl').Map} map
 * @param {import('three').Scene} scene
 * @param {import('maplibre-gl').MercatorCoordinate} origin
 * @param {number} scale
 */
export function attachFregnanCourtyard(map, scene, origin, scale) {
  const [a, b] = fregnanCourtyard.edge.map(([lng, lat]) =>
    MercatorCoordinate.fromLngLat([lng, lat], fregnanCourtyard.height))
  const ax = (a.x - origin.x) / scale
  const ay = (origin.y - a.y) / scale
  const bx = (b.x - origin.x) / scale
  const by = (origin.y - b.y) / scale
  const length = Math.hypot(bx - ax, by - ay)
  // Keep the backing a few centimetres in front of the extrusion's depth.
  // The close panel strip can still depth-test against the original wall.
  const dx = (ay - by) / length * 0.04
  const dy = (bx - ax) / length * 0.04
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute([
    ax + dx, ay + dy, 0, bx + dx, by + dy, 0,
    bx + dx, by + dy, b.z / scale, ax + dx, ay + dy, a.z / scale,
  ], 3))
  geometry.setIndex([0, 2, 1, 0, 3, 2])
  geometry.computeVertexNormals()
  const material = new MeshStandardMaterial({ color: fregnanConcrete, roughness: 0.98, depthWrite: false })
  const backing = new Mesh(geometry, material)
  backing.userData.facadeId = fregnanCourtyard.id

  function update() {
    backing.visible = map.getZoom() >= 14
  }
  update()
  map.on('zoom', update)
  scene.add(backing)
  return () => {
    map.off('zoom', update)
    scene.remove(backing)
    geometry.dispose()
    material.dispose()
  }
}

/**
 * Attach dated ordinary façades in the normal 3D scene.
 * @param {import('maplibre-gl').Map} map
 * @param {import('three').Scene} scene
 * @param {string} eraId
 * @param {import('maplibre-gl').MercatorCoordinate} origin
 * @param {number} scale
 * @param {AppearanceFor} appearanceFor
 * @param {typeof import('./type-facades.js').typeFacades} [typeFacades] Generated façades for the remaining ordinary walls.
 * @returns {() => void}
 */
export function attachOrdinaryFacades(map, scene, eraId, origin, scale, appearanceFor, typeFacades) {
  const edition = editionSlot(eraId)
  if (edition < 0 || !appearanceFor) return () => {}
  const fade = { value: 0 }
  /** @type {{batch: Batch, period: Period, material: MeshStandardMaterial, mesh?: Mesh}[]} */
  const batches = [{ batch: 'historic', period: periods[eraId], material: facadeMaterial(periods[eraId], fade) }]
  const block = earlyBlockPeriods[eraId] ?? (edition >= 6 ? blockPeriod : undefined)
  if (block) batches.push({ batch: 'block', period: block, material: facadeMaterial(block, fade) })
  if (eraId === 'today') batches.push({ batch: 'giudecca', period: giudeccaPeriod, material: facadeMaterial(giudeccaPeriod, fade) })
  const generated = typeFacades?.(scene, eraId, origin, scale, appearanceFor, fade)
  let signature = ''
  let contextLost = false
  /** @type {ReturnType<typeof calleOrbiMesh> | undefined} */
  let orbi
  /** @type {ReturnType<typeof castello5136Meshes> | undefined} */
  let castello5136
  /** @type {ReturnType<typeof fraternaFrontageMesh> | undefined} */
  let fraterna
  /** @type {ReturnType<typeof mendicantiFrontageMesh> | undefined} */
  let mendicanti
  /** @type {ReturnType<typeof santElenaFrontageMesh> | undefined} */
  let santElena
  /** @type {ReturnType<typeof rialtoTodayMesh> | undefined} */
  let rialtoToday
  /** @type {ReturnType<typeof ramoQuintoTodayMesh> | undefined} */
  let ramoQuintoToday

  /** @type {ReturnType<typeof campo1501Mesh> | undefined} */
  let campo1501

  function clear() {
    for (const frontage of [orbi, castello5136?.relief, castello5136?.pickBand, fraterna, mendicanti, santElena, rialtoToday, campo1501, ramoQuintoToday]) {
      if (!frontage) continue
      scene.remove(frontage)
      frontage.geometry.dispose()
      frontage.material.dispose()
    }
    orbi = undefined
    castello5136 = undefined
    fraterna = undefined
    mendicanti = undefined
    santElena = undefined
    rialtoToday = undefined
    campo1501 = undefined
    ramoQuintoToday = undefined
    for (const batch of batches) {
      if (!batch.mesh) continue
      scene.remove(batch.mesh)
      batch.mesh.geometry.dispose()
      batch.mesh = undefined
    }
  }

  function update() {
    if (contextLost || !fade.value || !map.getSource('buildings')) return
    const bounds = map.getBounds()
    const northwest = gridPoint([bounds.getWest(), bounds.getNorth()])
    const southeast = gridPoint([bounds.getEast(), bounds.getSouth()])
    const viewport = {
      minX: Math.floor(northwest[0] / viewportStep) * viewportStep - viewportPadding,
      minY: Math.floor(northwest[1] / viewportStep) * viewportStep - viewportPadding,
      maxX: Math.ceil(southeast[0] / viewportStep) * viewportStep + viewportPadding,
      maxY: Math.ceil(southeast[1] / viewportStep) * viewportStep + viewportPadding,
    }
    /** @type {WallFeature[]} */
    const features = map.querySourceFeatures('buildings', { sourceLayer: 'buildings', filter: ['all',
      ['==', ['get', 'tier'], 'wall'], ['<=', ['get', 'first'], edition], ['>=', ['get', 'last'], edition],
      withoutIds(monumentIds, eraId),
    ] })
    // Tile coordinates are canonical, even when the view overzooms the source.
    const canonical = features.filter(
      /** @returns {feature is CanonicalWallFeature} */ feature => feature.tile?.z === tileZoom,
    )
    const keys = [...new Set(canonical.map(({ tile }) => `${tile.x}/${tile.y}`))].sort()
    const next = [...Object.values(viewport), ...keys].join(',')
    if (signature === next) return
    signature = next
    clear()
    const tiles = footprintsByTile(canonical, edition)
    if (eraId === calleOrbiFrontage.edition) {
      const [x, y] = calleOrbiFrontage.corner
      if (x >= viewport.minX && x <= viewport.maxX && y >= viewport.minY && y <= viewport.maxY &&
          tiles.get(calleOrbiFrontage.tileKey)?.some(({ feature, rings: [ring] }) =>
            feature.properties.building_id === calleOrbiWallId && feature.properties.height === calleOrbiFrontage.proxyHeight &&
            containsCalleOrbiCorner(ring))) {
        orbi = calleOrbiMesh(origin.x * worldExtent, origin.y * worldExtent, 1 / (scale * worldExtent), fade.value)
        scene.add(orbi)
      }
    }
    if (eraId === castello5136Frontage.edition) {
      const { edge: [west, east], tileKey, wallId, proxyHeight } = castello5136Frontage
      const match = tiles.get(tileKey)?.find(({ feature, rings: [ring] }) =>
        feature.properties.building_id === wallId && feature.properties.height === proxyHeight &&
        ring.slice(1).some((point, index) => sameGridPoint(ring[index], east) && sameGridPoint(point, west)))
      if (match) {
        castello5136 = castello5136Meshes(origin.x * worldExtent, origin.y * worldExtent, 1 / (scale * worldExtent), fade.value)
        castello5136.pickBand.userData.castello5136Wall = match.feature.properties
        scene.add(castello5136.relief, castello5136.pickBand)
      }
    }
    if (eraId === fraternaFrontage.edition) {
      const match = tiles.get(fraternaFrontage.tileKey)?.find(({ feature, rings: [ring] }) =>
        isFraternaWall(feature.properties) && ring.slice(1).some((point, index) =>
          sameGridPoint(ring[index], fraternaEnd) && sameGridPoint(point, fraternaStart)))
      if (match) {
        fraterna = fraternaFrontageMesh(origin, scale)
        fraterna.userData.fraternaWall = match.feature.properties
        scene.add(fraterna)
      }
    }
    if (eraId === mendicantiFrontage.edition) {
      const match = tiles.get(mendicantiFrontage.tileKey)?.find(({ feature, rings: [ring] }) =>
        feature.properties.building_id === mendicantiFrontage.wallId &&
        feature.properties.height === mendicantiFrontage.proxyHeight &&
        ring.slice(1).some((point, index) => sameGridPoint(ring[index], mendicantiEnd) &&
          sameGridPoint(point, mendicantiStart)))
      if (match) {
        mendicanti = mendicantiFrontageMesh(origin, scale)
        mendicanti.userData.mendicantiWall = match.feature.properties
        scene.add(mendicanti)
      }
    }
    if (eraId === santElenaFrontage.edition) {
      const [x, y] = santElenaStart
      if (x >= viewport.minX && x <= viewport.maxX && y >= viewport.minY && y <= viewport.maxY &&
          tiles.get(santElenaFrontage.tileKey)?.some(({ feature, rings: [ring] }) =>
            feature.properties.building_id === santElenaFrontage.wallId && feature.properties.height === santElenaFrontage.proxyHeight &&
            ring.slice(1).some((point, index) => sameGridPoint(ring[index], santElenaEnd) &&
              sameGridPoint(point, santElenaStart)))) {
        santElena = santElenaFrontageMesh(origin, scale, fade.value)
        scene.add(santElena)
      }
    }
    if (eraId === campo1501Frontage.edition) {
      const { tileKey, wallId, wallHeight } = campo1501Frontage
      if (tiles.get(tileKey)?.some(({ feature, rings: [ring] }) =>
        feature.properties.building_id === wallId && feature.properties.height === wallHeight &&
        ring.slice(1).some((point, index) => sameGridPoint(ring[index], campo1501End) &&
          sameGridPoint(point, campo1501Start)))) {
        campo1501 = campo1501Mesh(origin, scale, fade.value)
        scene.add(campo1501)
      }
    }
    const replacedFrontages = []
    if (eraId === rialtoTodayFrontage.edition) {
      const { start, end, tileKey } = rialtoTodayFrontage
      if (end[0] >= viewport.minX && start[0] <= viewport.maxX && start[1] >= viewport.minY && end[1] <= viewport.maxY &&
          tiles.get(tileKey)?.some(({ feature, rings: [ring] }) => isRialtoTodayWall(eraId, feature.properties) &&
            ring.slice(1).some((point, i) => sameGridPoint(ring[i], start) && sameGridPoint(point, end)))) {
        rialtoToday = rialtoTodayMesh(origin.x * worldExtent, origin.y * worldExtent, 1 / (scale * worldExtent), fade.value)
        scene.add(rialtoToday)
        replacedFrontages.push(rialtoTodayFrontage)
      }
    }
    if (eraId === ramoQuintoTodayFrontage.edition) {
      const { start, end, tileKey } = ramoQuintoTodayFrontage
      if (end[0] >= viewport.minX && start[0] <= viewport.maxX && end[1] >= viewport.minY && start[1] <= viewport.maxY &&
          tiles.get(tileKey)?.some(({ feature, rings: [ring] }) => isRamoQuintoTodayWall(eraId, feature.properties) &&
            ring.slice(1).some((point, i) => sameGridPoint(ring[i], start) && sameGridPoint(point, end)))) {
        ramoQuintoToday = ramoQuintoTodayMesh(origin.x * worldExtent, origin.y * worldExtent, 1 / (scale * worldExtent), fade.value)
        scene.add(ramoQuintoToday)
        replacedFrontages.push(ramoQuintoTodayFrontage)
      }
    }
    for (const batch of batches) {
      const geometry = wallGeometry(tiles, eraId, batch.period, origin, scale, appearanceFor, viewport, batch.batch, Boolean(orbi), replacedFrontages)
      if (!geometry) continue
      batch.mesh = new Mesh(geometry, batch.material)
      scene.add(batch.mesh)
    }
    generated?.update(tiles, viewport, { exposedEdges, isClipVertex, apron, worldExtent, repaint: () => map.triggerRepaint() })
    map.triggerRepaint()
  }

  function zoom() {
    const wasClose = fade.value > 0
    const progress = Math.min(1, Math.max(0, (map.getZoom() - fadeStart) / (fadeEnd - fadeStart)))
    fade.value = progress * progress * (3 - 2 * progress)
    if (orbi) orbi.material.opacity = fade.value
    if (castello5136) castello5136.relief.material.opacity = fade.value
    if (santElena) santElena.material.opacity = fade.value
    if (rialtoToday) rialtoToday.material.opacity = fade.value
    if (campo1501) campo1501.material.opacity = fade.value
    if (ramoQuintoToday) ramoQuintoToday.material.opacity = fade.value
    if (!wasClose && fade.value) update()
    if (wasClose && !fade.value) {
      signature = ''
      clear()
      generated?.clear()
      map.triggerRepaint()
    }
  }

  /** @param {import('maplibre-gl').MapSourceDataEvent} event */
  function sourceData(event) {
    if (event.sourceId === 'buildings' && event.isSourceLoaded) update()
  }

  function loseContext() {
    contextLost = true
    signature = ''
    clear()
    generated?.clear()
  }

  function restoreContext() {
    contextLost = false
    for (const { material } of batches) material.needsUpdate = true
    generated?.restore()
    update()
  }

  map.on('moveend', update)
  map.on('zoom', zoom)
  map.on('sourcedata', sourceData)
  map.on('webglcontextlost', loseContext)
  map.on('webglcontextrestored', restoreContext)
  zoom()
  return () => {
    map.off('moveend', update)
    map.off('zoom', zoom)
    map.off('sourcedata', sourceData)
    map.off('webglcontextlost', loseContext)
    map.off('webglcontextrestored', restoreContext)
    clear()
    for (const { material } of batches) material.dispose()
    generated?.dispose()
  }
}
