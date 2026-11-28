// Pitched roofs for the c. 1200 and c. 1346 block groups, merged into one mesh per material.
// MapLibre extrudes the walls to the eaves. Each roof runs along the unit's ridge bearing,
// and gable walls close the ends of the roof above the eaves. Churches, campanili and palaces
// add lean-to aisle roofs, half-cone apses and pyramidal caps in meshes of their own.
import maplibregl from 'maplibre-gl'
import { BufferGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial, ShapeUtils, Vector2 } from 'three'
import { loadEarlyBlocks, visibleEarlyBlocks } from './early-block-groups.js'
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
 * @returns {{roof: number[], gables: number[]}} Flat xyz triangle lists.
 */
export function roofTriangles(rings, eaves, ridge, pitch, shed = 0) {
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
  const rise = Math.min((shed ? 2 * half : half) * Math.tan(pitch * Math.PI / 180), maxRise, eaves)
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
 * Build the edition's roofs for the visible units of a water scenario.
 * @param {import('./early-block-groups.js').EarlyBlocks} blocks
 * @param {'low' | 'working' | 'high'} water
 * @param {maplibregl.MercatorCoordinate} origin Scene origin.
 * @param {number} scale Mercator units per metre at the origin.
 * @param {string} [grade] Evidence attribute shown, if any.
 */
export function earlyBlockRoofGroup(blocks, water, origin, scale, grade = '') {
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
  for (const { geometry, properties } of visibleEarlyBlocks(blocks, water).features) {
    const landmark = properties.kind === 'landmark-part'
    if (properties.kind !== 'roof-unit' && !landmark) continue
    const owner = ids.push(String(properties.id)) - 1
    const rings = /** @type {GeoJSON.Polygon} */ (geometry).coordinates.map(ring => ring.map(local))
    const eaves = Number(properties.height)
    const { roof, gables } = properties.roof_form === 'cone'
      ? apexTriangles(rings, eaves, local(/** @type {[number, number]} */ (properties.apex)), Number(properties.rise))
      : roofTriangles(rings, eaves, Number(properties.ridge), landmark ? Number(properties.pitch) : roofPitch[properties.roof],
        properties.roof_form === 'shed' ? Number(properties.shed) : 0)
    const graded = grade && String(properties[grade + '_grade'] ?? 'D')
    add(landmark ? landmarkRoofs : roofs, graded ? 'grade-' + graded : properties.roof, roof, owner)
    add(landmark ? landmarkWalls : walls, graded ? 'grade-' + graded : properties.wall, gables, owner)
  }
  const group = new Group()
  group.name = 'early-block-roofs'
  const finish = key => key.startsWith('grade-')
    ? { colour: gradeColors[key.slice(6)] ?? gradeColors.D, roughness: 0.9 }
    : { colour: periodMaterials[key].baseColor, roughness: periodMaterials[key].roughness }
  for (const [part, meshes] of /** @type {[string, Map<string, Batch>][]} */ ([['block-roof', roofs], ['block-gable', walls],
    ['landmark-roof', landmarkRoofs], ['landmark-gable', landmarkWalls]])) {
    for (const [key, batch] of [...meshes].sort(([a], [b]) => a.localeCompare(b))) {
      if (!batch.positions.length) continue
      const { colour, roughness } = finish(key)
      group.add(mesh(batch, ids, colour, roughness, `early-${part}-${key}`))
    }
  }
  return group
}

/**
 * Attach the roofs to a period scene once the block groups load.
 * @param {{eraId: string, water?: 'low' | 'working' | 'high', grade?: string, onBusy?: (busy: boolean) => void}} options
 * @returns {(map: import('maplibre-gl').Map, scene: import('three').Scene, origin: maplibregl.MercatorCoordinate, scale: number) => () => void}
 */
export function earlyBlockRoofs({ eraId, water = 'working', grade = '', onBusy }) {
  return (map, scene, origin, scale) => {
    let disposed = false
    let group
    onBusy?.(true)
    loadEarlyBlocks(eraId).then(blocks => {
      if (disposed || !blocks) return
      group = earlyBlockRoofGroup(blocks, water, origin, scale, grade)
      scene.add(group)
      map.triggerRepaint()
    }).catch(error => console.error(error)).finally(() => { if (!disposed) onBusy?.(false) })
    return () => {
      disposed = true
      if (!group) return
      scene.remove(group)
      group.traverse(part => {
        if (part instanceof Mesh) {
          part.geometry.dispose()
          part.material.dispose()
        }
      })
    }
  }
}
