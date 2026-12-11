// Pitched roofs for the c. 1200 and c. 1346 block groups, merged into one mesh per material.
// MapLibre extrudes the walls to the eaves. Each roof runs along the unit's ridge bearing,
// and gable walls close the ends of the roof above the eaves. Churches, campanili and palaces
// add lean-to aisle roofs, half-cone apses and pyramidal caps in meshes of their own. The conjectural houses
// of c. 700 and c. 840 take a gable at their own pitch with overhanging eaves, in the paler tone of their
// materials and edged in ink, and stand on the relief of those editions. Their boats and ships float on the
// water, their reed fish fences stand in it, and their gardens and pens are fenced on the relief.
import maplibregl from 'maplibre-gl'
import {
  BufferGeometry, DoubleSide, Float32BufferAttribute, Group, LineBasicMaterial, LineSegments, Mesh, MeshStandardMaterial, ShapeUtils, Vector2,
} from 'three'
import { conjecturalTone, loadEarlyBlocks } from './early-block-groups.js'
import { fenceTriangles, hullTriangles, rigTriangles } from './early-boats.js'
import { gradeColors } from './grade-colors.js'
import { periodMaterials } from './period-materials.js'

// Pitches by covering. Thatch needs the steepest fall and tile the lowest. These are inferred
// from the coverings, not measured on Venetian roofs of either date.
export const roofPitch = { 'clay-roof-tile': 22, shingle: 30, 'straw-thatch': 42 }
const maxRise = 4.5

/**
 * Triangles of one roof unit in local metres: the roof surfaces and the gable walls.
 * @param {[number, number][][]} rings Outer ring then holes, east/north metres, closed or open.
 * @param {number} eaves Eaves height in metres.
 * @param {number} ridge Ridge bearing in degrees clockwise from north.
 * @param {number} pitch Roof pitch in degrees.
 * @param {number} [shed] 0 for a ridge on the middle line; 1 or -1 for a lean-to rising toward
 *   positive or negative offsets across the ridge bearing.
 * @param {number} [limit] The highest rise. Wide block roofs stop at 4.5 m.
 * @returns {{roof: number[], gables: number[]}} Flat xyz triangle lists.
 */
export function roofTriangles(rings, eaves, ridge, pitch, shed = 0, limit = maxRise) {
  const open = rings.map(ring => {
    const points = ring.map(([x, y]) => new Vector2(x, y))
    if (points.length > 1 && points[0].equals(points.at(-1))) points.pop()
    return points
  }).filter(ring => ring.length >= 3)
  const roof = [], gables = []
  if (!open.length) return { roof, gables }
  const angle = ridge * Math.PI / 180
  // Across-ridge axis: positive to the right of the ridge direction.
  const across = new Vector2(Math.cos(angle), -Math.sin(angle))
  const offsets = open[0].map(point => point.dot(across))
  const low = Math.min(...offsets), high = Math.max(...offsets)
  const middle = (low + high) / 2, half = (high - low) / 2
  if (!(half > 0)) return { roof, gables }
  // A lean-to rises across the whole width; a ridged roof across half of it each way.
  const rise = Math.min((shed ? 2 * half : half) * Math.tan(pitch * Math.PI / 180), limit, eaves)
  const side = point => point.dot(across) - middle
  const height = shed
    ? point => eaves + rise * (half + shed * side(point)) / (2 * half)
    : point => eaves + rise * Math.max(0, 1 - Math.abs(side(point)) / half)
  const crossing = (a, b) => a.clone().lerp(b, side(a) / (side(a) - side(b)))

  // Split each triangle on the ridge line so each piece lies on one plane of the roof.
  const outer = ShapeUtils.isClockWise(open[0]) ? open[0].slice().reverse() : open[0]
  const holes = open.slice(1).map(ring => ShapeUtils.isClockWise(ring) ? ring : ring.slice().reverse())
  const vertices = [outer, ...holes].flat()
  const push = (list, ...points) => {
    for (const point of points) list.push(point.x, point.y, height(point))
  }
  for (const [i, j, k] of ShapeUtils.triangulateShape(outer, holes)) {
    const triangle = [vertices[i], vertices[j], vertices[k]]
    const sides = triangle.map(point => Math.sign(side(point)))
    const positive = triangle.filter((_, index) => sides[index] > 0)
    const negative = triangle.filter((_, index) => sides[index] < 0)
    if (shed || !positive.length || !negative.length) {
      push(roof, ...triangle)
      continue
    }
    // Rotate so the lone vertex comes first, keeping the winding.
    const lone = positive.length === 1 ? positive[0] : negative[0]
    const start = triangle.indexOf(lone)
    const [a, b, c] = [0, 1, 2].map(offset => triangle[(start + offset) % 3])
    const ab = Math.sign(side(b)) === 0 ? b : crossing(a, b)
    const ac = Math.sign(side(c)) === 0 ? c : crossing(a, c)
    push(roof, a, ab, ac)
    if (ab !== b) push(roof, ab, b, c)
    if (ac !== c) push(roof, ab, c, ac)
  }

  // Gable walls: each edge from the eaves up to the roof edge above it.
  for (const ring of [outer, ...holes]) {
    for (let index = 0; index < ring.length; index++) {
      const a = ring[index], b = ring[(index + 1) % ring.length]
      const points = !shed && Math.sign(side(a)) * Math.sign(side(b)) < 0 ? [a, crossing(a, b), b] : [a, b]
      for (let part = 0; part < points.length - 1; part++) {
        const p = points[part], q = points[part + 1]
        const hp = height(p), hq = height(q)
        if (hp - eaves < 0.01 && hq - eaves < 0.01) continue
        if (hq - eaves >= 0.01) gables.push(p.x, p.y, eaves, q.x, q.y, eaves, q.x, q.y, hq)
        if (hp - eaves >= 0.01) gables.push(p.x, p.y, eaves, q.x, q.y, hq, p.x, p.y, hp)
      }
    }
  }
  return { roof, gables }
}

/**
 * A cone or pyramid over a convex footprint: each edge of the outer ring joined to an apex.
 * @param {[number, number][][]} rings Outer ring then holes, east/north metres.
 * @param {number} eaves Eaves height in metres.
 * @param {[number, number]} apex Apex position in the same metres.
 * @param {number} rise Apex height above the eaves.
 * @returns {{roof: number[], gables: number[]}}
 */
export function apexTriangles(rings, eaves, apex, rise) {
  const ring = rings[0].map(([x, y]) => new Vector2(x, y))
  if (ring.length > 1 && ring[0].equals(ring.at(-1))) ring.pop()
  const roof = []
  for (let index = 0; index < ring.length; index++) {
    const a = ring[index], b = ring[(index + 1) % ring.length]
    roof.push(a.x, a.y, eaves, b.x, b.y, eaves, apex[0], apex[1], eaves + rise)
  }
  return { roof, gables: [] }
}

/**
 * A gabled roof over a rectangle, its ridge on the long axis, with the eaves carried out beyond the walls,
 * and the outline of the roof as ink lines.
 * @param {[number, number][][]} rings The rectangle's ring in east/north metres, closed or open.
 * @param {number} eaves Wall height in metres.
 * @param {number} pitch Roof pitch in degrees.
 * @param {number} [overhang] How far the roof reaches past the walls, in metres.
 * @returns {{roof: number[], gables: number[], lines: number[]}} Flat xyz triangle and segment lists.
 */
export function gableTriangles(rings, eaves, pitch, overhang = 0) {
  const [a, b, c, d] = rings[0]
  const length = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1])
  // Walk the corners so the first side is a long one.
  const [p0, p1, p2, p3] = length(a, b) >= length(b, c) ? [a, b, c, d] : [b, c, d, a]
  const long = length(p0, p1), span = length(p1, p2)
  const u = [(p1[0] - p0[0]) / long, (p1[1] - p0[1]) / long]
  const v = [(p3[0] - p0[0]) / span, (p3[1] - p0[1]) / span]
  const centre = [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2]
  const slope = Math.tan(pitch * Math.PI / 180)
  const rise = span / 2 * slope
  const at = (s, t, z) => [centre[0] + u[0] * s + v[0] * t, centre[1] + u[1] * s + v[1] * t, z]
  const s = long / 2 + overhang, t = span / 2 + overhang, low = eaves - overhang * slope, high = eaves + rise
  const ridge = [at(-s, 0, high), at(s, 0, high)]
  const left = [at(-s, -t, low), at(s, -t, low)], right = [at(-s, t, low), at(s, t, low)]
  const roof = [left[0], left[1], ridge[1], left[0], ridge[1], ridge[0], right[1], right[0], ridge[0], right[1], ridge[0], ridge[1]].flat()
  const gables = [-1, 1].flatMap(end => [at(end * long / 2, -span / 2, eaves), at(end * long / 2, span / 2, eaves), at(end * long / 2, 0, high)]).flat()
  const lines = [ridge[0], ridge[1], left[0], left[1], right[0], right[1], left[0], ridge[0], ridge[0], right[0], left[1], ridge[1], ridge[1], right[1]].flat()
  return { roof, gables, lines }
}

function mesh({ positions, owners }, ids, colour, roughness, name) {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.computeVertexNormals()
  // Each triangle names its house, so a click on a merged roof opens that house's record.
  geometry.userData.faceRecords = { ids, faces: Uint32Array.from(owners) }
  // Gable triangles face either way along an edge, so both sides are drawn.
  const material = new MeshStandardMaterial({ color: colour, roughness, metalness: 0, name, flatShading: true, side: DoubleSide })
  return new Mesh(geometry, material)
}

/**
 * Build the edition's roofs. From c. 1200 every house is drawn at every water level. A conjectural house whose
 * ground the model shows as marsh at high water is left out at high water, with its landing, boats and plots.
 * The conjectural boats, ships and fish fences stand on the water, which the relief keeps level at height 0, but for
 * the boats drawn up on the marsh at their landings, which lie on the relief.
 * @param {import('./early-block-groups.js').EarlyBlocks} blocks
 * @param {maplibregl.MercatorCoordinate} origin Scene origin.
 * @param {number} scale Mercator units per metre at the origin.
 * @param {string} [grade] Evidence attribute shown, if any.
 * @param {{water?: string, ground?: (ring: number[][]) => number}} [options] `ground` lifts each roof onto the relief
 *   under its footprint, where MapLibre stands the walls.
 */
export function earlyBlockRoofGroup(blocks, origin, scale, grade = '', { water = 'working', ground } = {}) {
  // One mesh per material, or per grade when an evidence attribute is shown.
  /** @typedef {{positions: number[], owners: number[]}} Batch */
  /** @type {Map<string, Batch>} */
  const roofs = new Map()
  /** @type {Map<string, Batch>} */
  const walls = new Map()
  /** @type {Map<string, Batch>} */
  const landmarkRoofs = new Map()
  /** @type {Map<string, Batch>} */
  const landmarkWalls = new Map()
  /** @type {Map<string, Batch>} */
  const craft = new Map()
  /** @type {Map<string, Batch>} */
  const fences = new Map()
  /** @type {number[]} */
  const ink = []
  /** @type {string[]} */
  const ids = []
  const add = (map, key, positions, owner) => {
    if (!map.has(key)) map.set(key, { positions: [], owners: [] })
    const batch = map.get(key)
    for (const value of positions) batch.positions.push(value)
    for (let triangle = 0; triangle < positions.length / 9; triangle++) batch.owners.push(owner)
  }
  const local = ([lng, lat]) => {
    const point = maplibregl.MercatorCoordinate.fromLngLat([lng, lat])
    return /** @type {[number, number]} */ ([(point.x - origin.x) / scale, (origin.y - point.y) / scale])
  }
  const lift = (positions, height) => {
    for (let z = 2; height && z < positions.length; z += 3) positions[z] += height
    return positions
  }
  for (const { geometry, properties } of blocks.parts) {
    if (properties.conjectural && water === 'high' && properties.marsh_at_high) continue
    if (properties.conjectural && ['boat', 'ship', 'fence', 'open-plot'].includes(properties.kind)) {
      const owner = ids.push(String(properties.id)) - 1
      const graded = grade && String(properties[grade + '_grade'] ?? 'D')
      const key = graded ? 'grade-' + graded : 'conjectural-' + properties.wall
      if (properties.kind === 'fence') {
        add(fences, key, fenceTriangles(/** @type {GeoJSON.LineString} */ (geometry).coordinates.map(local), 0, Number(properties.height)), owner)
        continue
      }
      const ring = /** @type {GeoJSON.Polygon} */ (geometry).coordinates[0]
      if (properties.kind === 'open-plot') {
        // Each corner stands on the relief under it, so the fence follows a bank's slope as the draped plot does.
        add(fences, key, fenceTriangles(ring.map(local), ground ? ring.map(point => ground([point])) : 0, Number(properties.height)), owner)
        continue
      }
      const outline = ring.slice(0, -1).map(local)
      const { hull, lines } = hullTriangles(outline, Number(properties.height))
      if (properties.kind === 'ship') hull.push(...rigTriangles(outline, Number(properties.height), Number(properties.mast)))
      // A boat drawn up on the marsh lies on the relief under it.
      const rest = properties.drawn_up && ground ? ground(ring) : 0
      add(craft, key, lift(hull, rest), owner)
      if (!graded) ink.push(...lift(lines, rest))
      continue
    }
    const landmark = properties.kind === 'landmark-part'
    if (properties.kind !== 'roof-unit' && !landmark) continue
    const owner = ids.push(String(properties.id)) - 1
    const rings = /** @type {GeoJSON.Polygon} */ (geometry).coordinates.map(ring => ring.map(local))
    const eaves = Number(properties.height)
    /** @type {{roof: number[], gables: number[], lines?: number[]}} */
    const { roof, gables, lines = [] } = properties.conjectural
      ? gableTriangles(rings, eaves, Number(properties.pitch), Number(properties.overhang ?? 0))
      : properties.roof_form === 'cone'
        ? apexTriangles(rings, eaves, local(/** @type {[number, number]} */ (properties.apex)), Number(properties.rise))
        : roofTriangles(rings, eaves, Number(properties.ridge), landmark ? Number(properties.pitch) : roofPitch[properties.roof],
          properties.roof_form === 'shed' ? Number(properties.shed) : 0)
    const height = ground && properties.conjectural ? ground(/** @type {GeoJSON.Polygon} */ (geometry).coordinates[0]) : 0
    const graded = grade && String(properties[grade + '_grade'] ?? 'D')
    const tone = properties.conjectural ? 'conjectural-' : ''
    add(landmark ? landmarkRoofs : roofs, graded ? 'grade-' + graded : tone + properties.roof, lift(roof, height), owner)
    add(landmark ? landmarkWalls : walls, graded ? 'grade-' + graded : tone + properties.wall, lift(gables, height), owner)
    if (!graded) ink.push(...lift(lines, height))
  }
  const group = new Group()
  group.name = 'early-block-roofs'
  const finish = key => key.startsWith('grade-')
    ? { colour: gradeColors[key.slice(6)] ?? gradeColors.D, roughness: 0.9 }
    : key.startsWith('conjectural-')
      ? { colour: conjecturalTone(periodMaterials[key.slice(12)].baseColor), roughness: periodMaterials[key.slice(12)].roughness }
      : { colour: periodMaterials[key].baseColor, roughness: periodMaterials[key].roughness }
  for (const [part, meshes] of /** @type {[string, Map<string, Batch>][]} */ ([['block-roof', roofs], ['block-gable', walls],
    ['landmark-roof', landmarkRoofs], ['landmark-gable', landmarkWalls], ['block-craft', craft], ['block-fence', fences]])) {
    for (const [key, batch] of [...meshes].sort(([a], [b]) => a.localeCompare(b))) {
      if (!batch.positions.length) continue
      const { colour, roughness } = finish(key)
      group.add(mesh(batch, ids, colour, roughness, `early-${part}-${key}`))
    }
  }
  if (ink.length) {
    // The ridge, eaves and verges of the conjectural roofs and the gunwales of the boats, drawn as a sketch model is.
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(ink, 3))
    const lines = new LineSegments(geometry, new LineBasicMaterial({ color: '#4d3d2b', transparent: true, opacity: 0.5 }))
    lines.name = 'early-block-conjectural-ink'
    group.add(lines)
  }
  return group
}

/**
 * Attach the roofs to a period scene once the block groups load.
 * @param {{eraId: string, grade?: string, water?: string, ground?: (ring: number[][]) => number, onBusy?: (busy: boolean) => void}} options
 * @returns {(map: import('maplibre-gl').Map, scene: import('three').Scene, origin: maplibregl.MercatorCoordinate, scale: number) => () => void}
 */
export function earlyBlockRoofs({ eraId, grade = '', water = 'working', ground, onBusy }) {
  return (map, scene, origin, scale) => {
    let disposed = false
    let group
    onBusy?.(true)
    loadEarlyBlocks(eraId).then(blocks => {
      if (disposed || !blocks) return
      group = earlyBlockRoofGroup(blocks, origin, scale, grade, { water, ground })
      scene.add(group)
      map.triggerRepaint()
    }).catch(error => console.error(error)).finally(() => { if (!disposed) onBusy?.(false) })
    return () => {
      disposed = true
      if (!group) return
      scene.remove(group)
      group.traverse(part => {
        if (part instanceof Mesh || part instanceof LineSegments) {
          part.geometry.dispose()
          part.material.dispose()
        }
      })
    }
  }
}
