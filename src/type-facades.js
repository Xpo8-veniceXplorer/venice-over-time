import maplibregl from 'maplibre-gl'
import { BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshStandardMaterial, Vector4 } from 'three'
import { archFor, facadeTypeFor, facadeTypeIds, facadeTypeRule, footprintMetrics, publishFacadeTypes, trimWidth,
  typeFacadeEligible } from './facade-types.js'
import { appearanceFor as ordinaryAppearance, periodMaterials } from './period-materials.js'

/** @typedef {import('./facade-types.js').FacadeRule} FacadeRule */
/** @typedef {import('./facade-types.js').FootprintMetrics} FootprintMetrics */
/** @typedef {[number, number]} Point */
/** @typedef {{feature: {tile: {x: number, y: number, z: number}, properties: Record<string, any>}, rings: Point[][],
 *   minX: number, minY: number, maxX: number, maxY: number}} Footprint */
/** @typedef {{start: Point, end: Point, length: number, flip: boolean, broad: boolean}} ExposedEdge */
/** @typedef {{exposedEdges: (footprint: any, neighbours: any[], metresPerUnit: number) => Iterable<ExposedEdge>,
 *   isClipVertex: (point: Point, tile: {x: number, y: number}, margin?: number) => boolean,
 *   apron: number, worldExtent: number, repaint?: () => void}} Helpers */

const { MercatorCoordinate } = maplibregl
// Match the canonical tiles in scripts/tile-city.mjs.
const tileExtent = 4096
// The nearest walls come first. One indexed draw stays under about 32 000 vertices.
const maxEdges = 8000
const arches = { flat: 0, round: 1, pointed: 2 }
const mullion = 0.2
const stone = new Color(periodMaterials['istrian-stone'].baseColor)

/**
 * Bays fill the wall at the type's rhythm. The shader gives each pixel to its nearest bay,
 * so every opening and its stone frame must fit within its bay's width. A type with a window
 * group keeps it in the centre bay of the entrance front.
 * @param {FacadeRule} rule @param {number} length @param {boolean} main
 */
export function bayLayout(rule, length, main) {
  const margin = Math.max(1, rule.rhythm * 0.45)
  const usable = length - 2 * margin
  const frame = 2 * rule.trim.width + 0.2
  const group = rule.polifora && main
    ? rule.polifora.lights * rule.polifora.width + (rule.polifora.lights - 1) * mullion : 0
  const minimum = Math.max(rule.window.width + 0.5, main ? rule.door.width + frame : 0, group && group + frame)
  let bays = usable > 0 ? Math.round(usable / rule.rhythm) + 1 : 1
  if (group && bays % 2 === 0) bays--
  while (bays > 1 && usable / (bays - 1) < minimum) bays -= group ? 2 : 1
  return { bays, spacing: bays > 1 ? usable / (bays - 1) : 0, polifora: group > 0 && group + frame <= length }
}

/** @typedef {{key: string, metrics?: FootprintMetrics, edges?: ExposedEdge[], complete?: boolean}} FootprintRecord */

/**
 * The tile holding a building's anchor point, a point inside its footprint. A few shipped
 * walls carry unusable anchor values. Those are drawn with their height-based type.
 * @param {Record<string, any>} properties @param {{x: number, y: number}} tile @param {number} worldExtent
 */
function anchorTile({ building_lon: lng, building_lat: lat }, tile, worldExtent) {
  if (!(Math.abs(lng) <= 180 && Math.abs(lat) <= 85)) return ''
  const { x, y } = MercatorCoordinate.fromLngLat([lng, lat])
  const ax = Math.floor(x * worldExtent / tileExtent)
  const ay = Math.floor(y * worldExtent / tileExtent)
  return Math.abs(ax - tile.x) > 1 || Math.abs(ay - tile.y) > 1 ? '' : `${ax}/${ay}`
}

/**
 * One measurement per building from the parts in its anchor tile. A part cut by that tile's
 * edge leaves the height-based type.
 * @param {FootprintRecord[]} parts @returns {FootprintMetrics | undefined}
 */
function anchoredMetrics(parts) {
  if (!parts.length || parts.some(part => !part.metrics)) return undefined
  const measured = /** @type {(FootprintRecord & {metrics: FootprintMetrics})[]} */ (parts)
  const largest = measured.reduce((a, b) => a.metrics.area > b.metrics.area ||
    (a.metrics.area === b.metrics.area && a.key < b.key) ? a : b)
  return { area: measured.reduce((sum, part) => sum + part.metrics.area, 0), aspect: largest.metrics.aspect }
}

export function typeFacadeMemo() {
  return {
    /** @type {Map<string, boolean>} */ eligible: new Map(),
    /** @type {Map<string, FootprintRecord>} */ footprints: new Map(),
    /** @type {Map<string, Color>} */ colours: new Map(),
  }
}

/**
 * Wall strips for every eligible ordinary wall near the view, drawn with the type rule of this date.
 * @param {Map<string, Footprint[]>} tiles
 * @param {string} eraId
 * @param {import('maplibre-gl').MercatorCoordinate} origin
 * @param {number} scale
 * @param {(eraId: string, id: string, properties: Record<string, unknown>) => any} appearanceFor
 * @param {{minX: number, minY: number, maxX: number, maxY: number}} bounds
 * @param {Helpers} helpers
 * @param {ReturnType<typeof typeFacadeMemo>} [memo] Per-edition results kept across rebuilds of the same tiles.
 */
export function typeFacadeGeometry(tiles, eraId, origin, scale, appearanceFor, bounds, helpers, memo = typeFacadeMemo()) {
  const { exposedEdges, isClipVertex, apron, worldExtent } = helpers
  const metresPerUnit = 1 / (scale * worldExtent)
  const originX = origin.x * worldExtent
  const originY = origin.y * worldExtent
  const centreX = (bounds.minX + bounds.maxX) / 2
  const centreY = (bounds.minY + bounds.maxY) / 2
  const { eligible, footprints, colours: tints } = memo
  if (footprints.size > 60000) footprints.clear()
  /** @type {Map<string, FootprintRecord[]>} */
  const anchored = new Map()
  /** @type {Map<string, string>} */
  const anchors = new Map()
  /** @type {{footprint: Footprint, neighbours: Footprint[], record: FootprintRecord, distance: number}[]} */
  let candidates = []
  for (const neighbours of tiles.values()) {
    for (const footprint of neighbours) {
      const { feature: { properties, tile }, rings: [ring], minX, minY, maxX, maxY } = footprint
      const id = properties.building_id
      if (!eligible.has(id)) eligible.set(id, typeFacadeEligible(eraId, properties))
      if (!eligible.get(id)) continue
      // Tile contents are fixed for an edition, so a footprint keeps its measurements and open edges.
      const cacheKey = `${tile.x}/${tile.y}|${id}|${ring[0]}|${ring.length}`
      let record = footprints.get(cacheKey)
      if (!record) {
        const unclipped = ring.every(point => !isClipVertex(point, tile))
        footprints.set(cacheKey, record = { key: cacheKey,
          metrics: unclipped ? footprintMetrics(footprint.rings, metresPerUnit) : undefined })
      }
      // Only the building's anchor tile measures it, so its type does not depend on which other tiles have loaded.
      if (!anchors.has(id)) anchors.set(id, anchorTile(properties, tile, worldExtent))
      if (`${tile.x}/${tile.y}` === anchors.get(id)) {
        if (!anchored.has(id)) anchored.set(id, [])
        anchored.get(id)?.push(record)
      }
      if (minX > bounds.maxX || minY > bounds.maxY || maxX < bounds.minX || maxY < bounds.minY) continue
      candidates.push({ footprint, neighbours, record, distance: (minX + maxX - 2 * centreX) ** 2 + (minY + maxY - 2 * centreY) ** 2 })
    }
  }
  // A building waits for its anchor tile, so a drawn type is always the measured one.
  candidates = candidates.filter(({ footprint }) => {
    const id = footprint.feature.properties.building_id
    return !anchors.get(id) || anchored.has(id)
  })
  /** @type {Map<string, FootprintMetrics | undefined>} */
  const metrics = new Map([...anchored].map(([id, parts]) => [id, anchoredMetrics(parts)]))
  candidates.sort((a, b) => a.distance - b.distance ||
    a.footprint.feature.properties.building_id.localeCompare(b.footprint.feature.properties.building_id))

  /** @type {Map<string, ExposedEdge & {id: string, height: number, resolved: ReturnType<typeof facadeTypeFor>, rule: FacadeRule,
   *   colour: Color, polifora: number}>} */
  const edges = new Map()
  /** @type {Map<string, {key: string, length: number}>} */
  const doors = new Map()
  const fallback = new Color(ordinaryAppearance(eraId).colour.value)
  for (const { footprint, neighbours, record } of candidates) {
    const { feature, rings: [ring] } = footprint
    const properties = feature.properties
    const id = properties.building_id
    const resolved = facadeTypeFor(properties, metrics.get(id))
    const rule = /** @type {FacadeRule} */ (facadeTypeRule(eraId, resolved.type))
    if (!tints.has(id)) {
      const hex = appearanceFor(eraId, id, properties)?.colour?.value ?? ''
      tints.set(id, /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex) ? new Color(hex) : fallback)
    }
    const colour = /** @type {Color} */ (tints.get(id))
    record.edges ??= [...exposedEdges(footprint, neighbours, metresPerUnit)]
    record.complete ??= ring.every(point => !isClipVertex(point, feature.tile, apron / metresPerUnit))
    const { complete } = record
    for (const edge of record.edges) {
      const key = `${id}:${edge.start}:${edge.end}`
      if (!edges.has(key)) {
        if (edges.size >= maxEdges) break
        const polifora = rule.polifora ? arches[archFor(rule.polifora.arch, id)] : 0
        edges.set(key, { ...edge, id, height: properties.height, resolved, rule, colour, polifora })
      }
      // One entrance front per building, on its longest open edge.
      if (!complete || !edge.broad || edge.length < 4.8) continue
      const current = doors.get(id)
      if (!current || edge.length > current.length || (edge.length === current.length && key < current.key)) {
        doors.set(id, { key, length: edge.length })
      }
    }
    if (edges.size >= maxEdges) break
  }
  if (!edges.size) return undefined

  const entrances = new Set([...doors.values()].map(({ key }) => key))
  const positions = []
  const colours = []
  const coordinates = []
  const layouts = []
  const types = []
  const indices = []
  for (const [key, { start, end, length, flip, height, resolved, rule, colour, polifora }] of edges) {
    const type = facadeTypeIds.indexOf(resolved.type)
    const ax = (start[0] - originX) * metresPerUnit
    const ay = (originY - start[1]) * metresPerUnit
    const bx = (end[0] - originX) * metresPerUnit
    const by = (originY - end[1]) * metresPerUnit
    const offset = positions.length / 3
    const main = entrances.has(key)
    const layout = bayLayout(rule, length, main)
    // Flags: 1 entrance front, 2 window group, 4 round-headed group.
    const flags = Number(main) + (layout.polifora ? 2 + (polifora === arches.round ? 4 : 0) : 0)
    positions.push(ax, ay, 0, bx, by, 0, bx, by, height, ax, ay, height)
    coordinates.push(-length / 2, 0, height, length / 2, 0, height, length / 2, height, height, -length / 2, height, height)
    for (let v = 0; v < 4; v++) {
      colours.push(colour.r, colour.g, colour.b)
      layouts.push(layout.spacing, layout.bays, flags)
      types.push(type)
    }
    if (flip) indices.push(offset, offset + 2, offset + 1, offset, offset + 3, offset + 2)
    else indices.push(offset, offset + 1, offset + 2, offset, offset + 2, offset + 3)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3))
  geometry.setAttribute('typeFacadePosition', new Float32BufferAttribute(coordinates, 3))
  geometry.setAttribute('typeFacadeLayout', new Float32BufferAttribute(layouts, 3))
  geometry.setAttribute('typeFacadeType', new Float32BufferAttribute(types, 1))
  const drawnTypes = new Map([...edges.values()].map(({ id, resolved }) => [id, resolved]))
  geometry.userData.typeFacades = { buildings: [...drawnTypes.keys()], types: drawnTypes, edges: edges.size }
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

const fragment = `
  varying vec3 vTypeFacadePosition;
  varying vec3 vTypeFacadeLayout;
  varying vec4 vTypeStoreys;
  varying vec4 vTypeWindow;
  varying vec4 vTypePolifora;
  varying vec4 vTypeDoor;
  uniform vec3 facadeStone;
  uniform float facadeFade;

  // Signed distance in metres to a flat, round or pointed (equilateral) opening.
  float typeOpening(vec2 p, float halfWidth, float height, float arch) {
    float sides = max(abs(p.x) - halfWidth, -p.y);
    if (arch < 0.5) return max(sides, p.y - height);
    float spring = height - (arch < 1.5 ? 1.0 : 1.732) * halfWidth;
    if (p.y <= spring) return sides;
    return arch < 1.5 ? length(vec2(p.x, p.y - spring)) - halfWidth
      : length(vec2(abs(p.x) + halfWidth, p.y - spring)) - 2.0 * halfWidth;
  }

  float typeCoverage(float distance) {
    float pixel = clamp(fwidth(distance), 0.001, 0.65);
    return 1.0 - smoothstep(-pixel * 0.5, pixel * 0.5, distance);
  }

  vec4 typeFacadeColour(vec3 wall) {
    vec2 p = vTypeFacadePosition.xy;
    // Distant walls keep their plain colour without evaluating the openings.
    float detail = facadeFade * (1.0 - smoothstep(0.60, 1.35, max(fwidth(p.x), fwidth(p.y))));
    if (detail <= 0.0) discard;
    float eaves = vTypeFacadePosition.z;
    float ground = vTypeStoreys.x;
    float nobile = vTypeStoreys.y;
    float storey = vTypeStoreys.z;
    float floorIndex = 0.0;
    float floorBase = 0.0;
    float floorHeight = ground;
    if (p.y >= ground + nobile) {
      floorIndex = 2.0 + floor((p.y - ground - nobile) / storey);
      floorBase = ground + nobile + (floorIndex - 2.0) * storey;
      floorHeight = storey;
    } else if (p.y >= ground) {
      floorIndex = 1.0;
      floorBase = ground;
      floorHeight = nobile;
    }
    float floorY = p.y - floorBase;

    float spacing = vTypeFacadeLayout.x;
    float bays = vTypeFacadeLayout.y;
    float flags = vTypeFacadeLayout.z;
    float centre = (bays - 1.0) * 0.5;
    float bay = spacing > 0.0 ? clamp(floor(p.x / spacing + centre + 0.5), 0.0, bays - 1.0) : 0.0;
    float windowX = p.x - (bay - centre) * spacing;
    bool entrance = mod(flags, 2.0) > 0.5;
    bool group = mod(floor(flags / 2.0), 2.0) > 0.5;

    float halfWidth = vTypeWindow.x;
    float height = min(vTypeWindow.y + max(0.0, floorHeight - storey) * 0.6, floorHeight - 0.7);
    float sill = (floorHeight - height) * 0.45;
    float opening = 2.0;
    if (floorIndex > 0.5) {
      if (group && floorIndex < 1.5 && abs(bay - centre) < 0.5) {
        // The main-floor window group: equal lights divided by narrow mullions.
        float lights = vTypePolifora.x;
        float light = vTypePolifora.y;
        float pitch = 2.0 * light + ${mullion.toFixed(2)};
        height = min(vTypePolifora.z, floorHeight - 0.7);
        sill = (floorHeight - height) * 0.45;
        float u = windowX + (lights * pitch - ${mullion.toFixed(2)}) * 0.5;
        float index = clamp(floor(u / pitch), 0.0, lights - 1.0);
        opening = typeOpening(vec2(u - index * pitch - light, floorY - sill), light, height, flags > 3.5 ? 1.0 : 2.0);
      } else {
        opening = typeOpening(vec2(windowX, floorY - sill), halfWidth, height, vTypeWindow.z);
      }
      // Leave a clear margin below the eaves.
      if (floorBase + sill + height > eaves - 0.25) opening = 2.0;
    } else {
      float every = vTypeDoor.w;
      bool doorBay = entrance && (every > 0.5 ? mod(bay, every) < 0.5 : abs(bay - floor(centre + 0.5)) < 0.5);
      if (doorBay) {
        opening = typeOpening(vec2(windowX, p.y - 0.02), vTypeDoor.x, min(vTypeDoor.y, ground - 0.3), vTypeDoor.z);
      } else if (vTypeWindow.w > 0.5) {
        opening = typeOpening(vec2(windowX, p.y - ground * 0.42), halfWidth * 0.8, min(height * 0.55, ground * 0.4), 0.0);
      }
    }

    // Stone frames and string courses appear only once the trim material is available.
    float trim = vTypePolifora.w;
    float inside = typeCoverage(opening);
    float surround = trim > 0.0 ? (typeCoverage(opening - trim) - inside) * 0.5 : 0.0;
    if (trim > 0.0 && vTypeStoreys.w > 0.5) {
      float line = floorIndex > 0.5 ? floorY : 1e3;
      if (floorBase + floorHeight < eaves - 0.4) line = min(line, floorHeight - floorY);
      surround = max(surround, typeCoverage(line - 0.09) * 0.7 * (1.0 - inside));
    }
    float recess = inside * mix(0.46, 0.69, typeCoverage(opening + 0.08));
    float alpha = surround + recess;
    if (alpha * detail <= 0.0) discard;
    return vec4((wall * 0.37 * recess + facadeStone * surround) / alpha, alpha * detail);
  }
`

/**
 * One material per edition. Each type's rule reaches the shader as uniforms.
 * @param {string} eraId @param {{value: number}} fade
 */
export function typeFacadeMaterial(eraId, fade) {
  const rules = facadeTypeIds.map(type => /** @type {FacadeRule} */ (facadeTypeRule(eraId, type)))
  const uniforms = {
    typeStoreys: rules.map(rule => new Vector4(rule.ground, rule.nobile, rule.storey, Number(rule.stringCourses))),
    typeWindows: rules.map(({ window, groundWindows }) =>
      new Vector4(window.width / 2, window.height, arches[window.arch], Number(groundWindows))),
    typePolifora: rules.map(rule => new Vector4(rule.polifora?.lights ?? 0, (rule.polifora?.width ?? 0) / 2,
      rule.polifora?.height ?? 0, trimWidth(eraId, rule))),
    typeDoors: rules.map(({ door }) => new Vector4(door.width / 2, door.height, arches[door.arch], door.every)),
  }
  const material = new MeshStandardMaterial({
    vertexColors: true, roughness: 0.98, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
    transparent: true, depthWrite: false,
  })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.facadeStone = { value: stone }
    shader.uniforms.facadeFade = fade
    for (const [name, value] of Object.entries(uniforms)) shader.uniforms[name] = { value }
    shader.vertexShader = `attribute vec3 typeFacadePosition;
      attribute vec3 typeFacadeLayout;
      attribute float typeFacadeType;
      uniform vec4 typeStoreys[${rules.length}];
      uniform vec4 typeWindows[${rules.length}];
      uniform vec4 typePolifora[${rules.length}];
      uniform vec4 typeDoors[${rules.length}];
      varying vec3 vTypeFacadePosition;
      varying vec3 vTypeFacadeLayout;
      varying vec4 vTypeStoreys;
      varying vec4 vTypeWindow;
      varying vec4 vTypePolifora;
      varying vec4 vTypeDoor;
      ${shader.vertexShader}`.replace('#include <project_vertex>', `#include <project_vertex>
      int facadeType = int(typeFacadeType + 0.5);
      vTypeFacadePosition = typeFacadePosition;
      vTypeFacadeLayout = typeFacadeLayout;
      vTypeStoreys = typeStoreys[facadeType];
      vTypeWindow = typeWindows[facadeType];
      vTypePolifora = typePolifora[facadeType];
      vTypeDoor = typeDoors[facadeType];`)
    shader.fragmentShader = (fragment + shader.fragmentShader).replace(
      '#include <color_fragment>',
      '#include <color_fragment>\n diffuseColor = typeFacadeColour(diffuseColor.rgb);',
    )
  }
  material.customProgramCacheKey = () => 'type-facades'
  return material
}

/**
 * The hook that `attachOrdinaryFacades` calls for walls without a listed or bespoke façade.
 * @param {import('three').Scene} scene
 * @param {string} eraId
 * @param {import('maplibre-gl').MercatorCoordinate} origin
 * @param {number} scale
 * @param {(eraId: string, id: string, properties: Record<string, unknown>) => any} appearanceFor
 * @param {{value: number}} fade
 */
export function typeFacades(scene, eraId, origin, scale, appearanceFor, fade) {
  if (!facadeTypeRule(eraId, 'casa')) return undefined
  const material = typeFacadeMaterial(eraId, fade)
  const memo = typeFacadeMemo()
  /** @type {Mesh | undefined} */
  let mesh
  let frame = 0
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let timer
  /** @param {BufferGeometry} [geometry] */
  function replace(geometry) {
    if (mesh) {
      scene.remove(mesh)
      mesh.geometry.dispose()
    }
    mesh = geometry && new Mesh(geometry, material)
    if (mesh) scene.add(mesh)
    publishFacadeTypes(eraId, geometry?.userData.typeFacades.types ?? new Map())
  }
  function cancel() {
    if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame)
    clearTimeout(timer)
  }
  function clear() {
    cancel()
    replace()
  }
  return {
    /** @param {Map<string, Footprint[]>} tiles @param {{minX: number, minY: number, maxX: number, maxY: number}} bounds
     * @param {Helpers} helpers */
    update(tiles, bounds, helpers) {
      cancel()
      const build = () => {
        replace(typeFacadeGeometry(tiles, eraId, origin, scale, appearanceFor, bounds, helpers, memo))
        helpers.repaint?.()
      }
      // The first build is immediate. A rebuild for new tiles waits until after the next
      // frame, so it does not add to the frame that rebuilds the listed façades. The
      // current strips stay in place meanwhile.
      if (!mesh || typeof requestAnimationFrame !== 'function') return build()
      frame = requestAnimationFrame(() => { timer = setTimeout(build, 0) })
    },
    clear,
    restore() { material.needsUpdate = true },
    dispose() {
      clear()
      material.dispose()
    },
  }
}
