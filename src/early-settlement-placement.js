// Placement of the conjectural houses from c. 700 to c. 1120 on the firm ground of the lagoon model.
// scripts/early-settlement.mjs feeds it the terrain, the detailed sites and the working values of
// research/data/early-settlement.json and writes research/data/early-settlement-<edition>.geojson.
// The app reads only that output, never this module.
//
// Houses stand in rows along the water banks of each nucleus: the first row 1–3 m behind the bank
// with its gable end to the water and a timber landing, sheds and dependants' houses behind.
// A nucleus takes the free slots nearest its anchors (churches or excavations) up to the edge of
// its largest extent. Where the firm ground runs out it places fewer houses and reports the shortfall.
// The civitas of c. 1000 stands in planned rows: a tighter frontage, two rows back to back, then a lane.
// From c. 1100 a share of the two-level houses is masonry. Timber stalls stand in rows in the Rialto market
// and the two-storey Gradenigo shops of 1051 face the Grand Canal. At c. 1120 masonry houses take the first bank row.

const earthRadius = 6371008.8
const latitude0 = 45.437
const longitude0 = 12.33
const kx = Math.cos(latitude0 * Math.PI / 180) * earthRadius * Math.PI / 180
const ky = earthRadius * Math.PI / 180

/** Local east and north metres from WGS84, about the centre of Venice. The scale error at Torcello is under 0.1%. */
export const toLocal = (/** @type {number[]} */ [lng, lat]) => [(lng - longitude0) * kx, (lat - latitude0) * ky]
/** WGS84 from local metres, rounded to 1e-7 degrees. */
export const toLngLat = (/** @type {number[]} */ [x, y]) =>
  [Math.round((longitude0 + x / kx) * 1e7) / 1e7, Math.round((latitude0 + y / ky) * 1e7) / 1e7]

/** A uniform number in [0, 1) fixed by a text: FNV-1a, then a final avalanche. */
export function draw(text) {
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193)
  hash ^= hash >>> 16
  hash = Math.imul(hash, 0x85ebca6b)
  hash ^= hash >>> 13
  hash = Math.imul(hash, 0xc2b2ae35)
  hash ^= hash >>> 16
  return (hash >>> 0) / 2 ** 32
}

/** @typedef {number[][]} Ring Closed ring of local [x, y] metres. */
/** @typedef {Ring[]} Polygon Outer ring, then holes. */
/** @typedef {{centre: number[], u: number[], halfLength: number, halfWidth: number}} Rect
 *  `u` is the unit vector along the length; the width runs across it. */

// The edges of a long ring, filed under each band of rows 8 m deep that they span, so a point tests only the edges of
// its own band. An edge a ray from the point crosses spans the point's row, so the answer is the same.
const bandDepth = 8
/** @type {WeakMap<Ring, Map<number, number[]>>} */
const ringBands = new WeakMap()
/** @param {Ring} ring */
function bandsOf(ring) {
  let bands = ringBands.get(ring)
  if (!bands) {
    bands = new Map()
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [low, high] = [Math.min(ring[i][1], ring[j][1]), Math.max(ring[i][1], ring[j][1])]
      for (let band = Math.floor(low / bandDepth); band <= Math.floor(high / bandDepth); band++) {
        if (!bands.has(band)) bands.set(band, [])
        bands.get(band).push(i)
      }
    }
    ringBands.set(ring, bands)
  }
  return bands
}

/** @param {number[]} p @param {Ring} ring */
function ringContains([x, y], ring) {
  let inside = false
  const edges = ring.length < 64 ? undefined : bandsOf(ring).get(Math.floor(y / bandDepth)) ?? []
  for (let k = 0, count = edges ? edges.length : ring.length; k < count; k++) {
    const i = edges ? edges[k] : k
    const [x1, y1] = ring[i], [x2, y2] = ring[i ? i - 1 : ring.length - 1]
    if ((y1 > y) !== (y2 > y) && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1) inside = !inside
  }
  return inside
}

/** @param {number[]} p @param {Polygon} polygon */
export function polygonContains(p, polygon) {
  return ringContains(p, polygon[0]) && !polygon.slice(1).some(hole => ringContains(p, hole))
}

/** @param {number[][]} points @returns {number[]} [west, south, east, north] */
export function bounds(points) {
  const box = [Infinity, Infinity, -Infinity, -Infinity]
  for (const [x, y] of points) {
    box[0] = Math.min(box[0], x)
    box[1] = Math.min(box[1], y)
    box[2] = Math.max(box[2], x)
    box[3] = Math.max(box[3], y)
  }
  return box
}

const boxesMeet = (a, b) => a[0] <= b[2] && b[0] <= a[2] && a[1] <= b[3] && b[1] <= a[3]

/** The four corners of a rectangle, counter-clockwise, widened by `grow` metres on every side. @param {Rect} rect */
export function corners({ centre: [cx, cy], u: [ux, uy], halfLength, halfWidth }, grow = 0) {
  const l = halfLength + grow, w = halfWidth + grow
  const [vx, vy] = [-uy, ux]
  return [[cx - ux * l - vx * w, cy - uy * l - vy * w], [cx + ux * l - vx * w, cy + uy * l - vy * w],
    [cx + ux * l + vx * w, cy + uy * l + vy * w], [cx - ux * l + vx * w, cy - uy * l + vy * w]]
}

/** Whether a point lies inside a convex counter-clockwise quadrilateral. */
function quadContains([x, y], quad) {
  for (let i = 0; i < 4; i++) {
    const [ax, ay] = quad[i], [bx, by] = quad[(i + 1) % 4]
    if ((bx - ax) * (y - ay) - (by - ay) * (x - ax) < 0) return false
  }
  return true
}

/** Whether segments ab and cd cross or touch. */
function segmentsMeet(a, b, c, d) {
  const cross = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])
  const d1 = cross(c, d, a), d2 = cross(c, d, b), d3 = cross(a, b, c), d4 = cross(a, b, d)
  return ((d1 > 0) !== (d2 > 0) || d1 === 0 || d2 === 0) && ((d3 > 0) !== (d4 > 0) || d3 === 0 || d4 === 0) &&
    Math.min(a[0], b[0]) <= Math.max(c[0], d[0]) && Math.min(c[0], d[0]) <= Math.max(a[0], b[0]) &&
    Math.min(a[1], b[1]) <= Math.max(c[1], d[1]) && Math.min(c[1], d[1]) <= Math.max(a[1], b[1])
}

/** Whether a segment touches a quadrilateral. */
function segmentMeetsQuad(a, b, quad) {
  if (quadContains(a, quad) || quadContains(b, quad)) return true
  for (let i = 0; i < 4; i++) if (segmentsMeet(a, b, quad[i], quad[(i + 1) % 4])) return true
  return false
}

/** Whether a polygon and a quadrilateral share any point. @param {Polygon} polygon @param {number[][]} quad */
export function polygonMeetsQuad(polygon, quad) {
  if (quad.some(point => polygonContains(point, polygon))) return true
  for (const ring of polygon) {
    for (let i = 0; i < ring.length - 1; i++) if (segmentMeetsQuad(ring[i], ring[i + 1], quad)) return true
  }
  return false
}

/** Whether two rectangles overlap: separating axes. @param {Rect} a @param {Rect} b */
export function rectsMeet(a, b, gap) {
  const qa = corners(a, gap / 2), qb = corners(b, gap / 2)
  for (const { u: [ux, uy] } of [a, b]) {
    for (const axis of [[ux, uy], [-uy, ux]]) {
      const project = quad => quad.map(([x, y]) => x * axis[0] + y * axis[1])
      const pa = project(qa), pb = project(qb)
      if (Math.max(...pa) < Math.min(...pb) || Math.max(...pb) < Math.min(...pa)) return false
    }
  }
  return true
}

/** A grid of 25 m cells for quick lookups of nearby items by their bounds. */
export function spatialIndex(size = 25) {
  const cells = new Map()
  const keys = box => {
    const result = []
    for (let i = Math.floor(box[0] / size); i <= Math.floor(box[2] / size); i++) {
      for (let j = Math.floor(box[1] / size); j <= Math.floor(box[3] / size); j++) result.push(i + ',' + j)
    }
    return result
  }
  return {
    add(item, box) {
      for (const key of keys(box)) {
        if (!cells.has(key)) cells.set(key, [])
        cells.get(key).push(item)
      }
    },
    near(box) {
      return [...new Set(keys(box).flatMap(key => cells.get(key) ?? []))]
    },
  }
}

/**
 * A set of polygons that tile part of the plane, such as the land cells of an edition. Its boundary is
 * every polygon edge with the set on one side only, found by probing both sides of the edge.
 * @param {Polygon[]} polygons
 */
export function region(polygons) {
  const items = polygons.map(polygon => ({ polygon, box: bounds(polygon[0]) }))
  const contains = (/** @type {number[]} */ point) =>
    items.some(({ polygon, box }) => point[0] >= box[0] && point[0] <= box[2] && point[1] >= box[1] && point[1] <= box[3] &&
      polygonContains(point, polygon))
  /** @type {{a: number[], b: number[], inward: number[]}[]} */
  const edges = []
  const index = spatialIndex()
  for (const { polygon } of items) {
    for (const ring of polygon) {
      for (let i = 0; i < ring.length - 1; i++) {
        const a = ring[i], b = ring[i + 1]
        const length = Math.hypot(b[0] - a[0], b[1] - a[1])
        if (!(length > 0)) continue
        const left = [-(b[1] - a[1]) / length, (b[0] - a[0]) / length]
        const middle = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
        const inLeft = contains([middle[0] + left[0] * 0.4, middle[1] + left[1] * 0.4])
        const inRight = contains([middle[0] - left[0] * 0.4, middle[1] - left[1] * 0.4])
        // Bank samples skip internal edges and narrow slivers. A yard needs every edge.
        index.add({ a, b, bank: inLeft !== inRight }, bounds([a, b]))
        if (inLeft !== inRight) edges.push({ a, b, inward: inLeft ? left : [-left[0], -left[1]] })
      }
    }
  }
  const sliverSide = (/** @type {number[]} */ a, /** @type {number[]} */ b) => {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1])
    const [nx, ny] = [-(b[1] - a[1]) / length * 0.02, (b[0] - a[0]) / length * 0.02]
    const middle = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
    return !contains([middle[0] + nx, middle[1] + ny]) || !contains([middle[0] - nx, middle[1] - ny])
  }
  return {
    contains,
    /** Boundary edges in ring order, with the side of the set. */
    edges,
    // Between consecutive edge crossings the line is wholly inside or wholly outside. A shared
    // edge between two land cells is safe, even when a strip of marsh a few cm wide would not be.
    containsSegment(a, b) {
      const dx = b[0] - a[0], dy = b[1] - a[1]
      const cuts = [0, 1]
      for (const { a: c, b: d } of index.near(bounds([a, b]))) {
        const ex = d[0] - c[0], ey = d[1] - c[1]
        const det = dx * ey - dy * ex
        if (!det) continue
        const x = c[0] - a[0], y = c[1] - a[1]
        const t = (x * ey - y * ex) / det, u = (x * dy - y * dx) / det
        if (t > 0 && t < 1 && u >= 0 && u <= 1) cuts.push(t)
      }
      cuts.sort((x, y) => x - y)
      for (let i = 1; i < cuts.length; i++) {
        if (cuts[i] === cuts[i - 1]) continue
        const t = (cuts[i - 1] + cuts[i]) / 2
        if (!contains([a[0] + t * dx, a[1] + t * dy])) return false
      }
      return true
    },
    /** Whether a whole quadrilateral lies inside the set. With `slivers`, an edge with the set on both sides 0.4 m out but
     * not on both sides 2 cm out, the side of a sliver of marsh or flat between two cells, also counts as a boundary.
     * @param {number[][]} quad @param {boolean} [slivers] */
    containsQuad(quad, slivers = false) {
      if (!quad.every(contains)) return false
      return !index.near(bounds(quad)).some(({ a, b, bank }) => (bank || slivers && sliverSide(a, b)) && segmentMeetsQuad(a, b, quad))
    },
  }
}

/**
 * Whether points across a rectangle, `spacing` metres apart and just inside its edges, all lie in a region. Where the
 * terrain leaves a sliver of water or marsh between two land cells thinner than the probe that finds a region's
 * boundary, an edition can ask for this check as well as `containsQuad`. Without a spacing it passes.
 * @param {ReturnType<typeof region>} area @param {Rect} rect @param {number} [spacing]
 */
export function solid(area, rect, spacing) {
  if (!spacing) return true
  // Check the grid the exported footprint will have. Rounding can change the number of intervals along a side.
  const [a, b, , d] = corners(rect).map(point => toLocal(toLngLat(point)))
  const u = [b[0] - a[0], b[1] - a[1]], v = [d[0] - a[0], d[1] - a[1]]
  const [m, n] = [u, v].map(side => Math.ceil(Math.hypot(side[0], side[1]) / spacing))
  for (let i = 0; i <= m; i++) {
    for (let j = 0; j <= n; j++) {
      const [s, t] = [Math.min(Math.max(i / m, 0.005), 0.995), Math.min(Math.max(j / n, 0.005), 0.995)]
      if (!area.contains([a[0] + u[0] * s + v[0] * t, a[1] + u[1] * s + v[1] * t])) return false
    }
  }
  return true
}

/** Polygons of a GeoJSON geometry in local metres. @param {GeoJSON.Polygon | GeoJSON.MultiPolygon} geometry */
export function localPolygons(geometry) {
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
  return polygons.map(polygon => polygon.map(ring => ring.map(toLocal)))
}

/**
 * Sample points along the banks of the land: chains of land boundary edges, each facing water (channel or
 * mudflat at the working level) or marsh. Each sample has the bank point, the inward normal and what it faces.
 * @param {ReturnType<typeof region>} land @param {ReturnType<typeof region>} water @param {number} spacing
 * @returns {{point: number[], inward: number[], faces: 'water' | 'marsh'}[]}
 */
export function bankSamples(land, water, spacing) {
  const faces = land.edges.map(edge => {
    const middle = [(edge.a[0] + edge.b[0]) / 2, (edge.a[1] + edge.b[1]) / 2]
    return water.contains([middle[0] - edge.inward[0] * 0.6, middle[1] - edge.inward[1] * 0.6]) ? 'water' : 'marsh'
  })
  // Runs of consecutive edges that join end to start and face the same kind of ground.
  /** @type {(typeof land.edges)[]} */
  const runs = []
  /** @type {('water' | 'marsh')[]} */
  const kinds = []
  for (const [i, edge] of land.edges.entries()) {
    const run = runs.at(-1)
    const previous = run?.at(-1)
    if (previous && previous.b === edge.a && kinds.at(-1) === faces[i]) run.push(edge)
    else {
      runs.push([edge])
      kinds.push(faces[i])
    }
  }
  const samples = []
  for (const [r, run] of runs.entries()) {
    const lengths = run.map(({ a, b }) => Math.hypot(b[0] - a[0], b[1] - a[1]))
    const total = lengths.reduce((sum, length) => sum + length, 0)
    if (total < 6) continue
    const count = Math.max(1, Math.floor(total / spacing))
    const start = (total - (count - 1) * spacing) / 2
    for (let k = 0; k < count; k++) {
      const at = start + k * spacing
      let walked = 0
      let point
      const normal = [0, 0]
      for (const [i, { a, b, inward }] of run.entries()) {
        const from = walked, to = walked + lengths[i]
        if (!point && at <= to) {
          const share = (at - from) / lengths[i]
          point = [a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share]
        }
        // The normal averages the bank within 4 m either side, so a wiggle in the outline does not turn the house.
        const overlap = Math.min(to, at + 4) - Math.max(from, at - 4)
        if (overlap > 0) {
          normal[0] += inward[0] * overlap
          normal[1] += inward[1] * overlap
        }
        walked = to
      }
      const length = Math.hypot(normal[0], normal[1])
      if (point && length > 0) samples.push({ point, inward: [normal[0] / length, normal[1] / length], faces: kinds[r] })
    }
  }
  return samples
}

/**
 * @typedef {{type: 'house' | 'elite' | 'large' | 'shed' | 'hut', width: number, length: number, eaves: number,
 *   storeys: number, wall: string}} BuildingType
 * @typedef {{frontageM: number, setbacksM: number[], periodM?: number}} RowScheme The bank spacing of a nucleus's rows and
 *   their setbacks. Without a period, rows beyond the list go on at the step between its first two; with one, the list repeats.
 * @typedef {{id: string, anchors: number[][], households: number, huts: number, elite: number, large: number,
 *   extentHa: number, extentMaxHa: number, radiusM: number, densityMaxPerHa: number, rows?: RowScheme, masonry?: number,
 *   discM?: number, perHa?: number, eliteShare?: number, masonryShare?: number}} NucleusTarget The ground within `discM`
 * of the anchors that a nucleus holds is reported as its disc ground; with `perHa` the nucleus takes its households from it.
 * @typedef {{frontageM: number, setbacksM: number[], rowPenaltyM: number, gapM: number, siteMarginM: number, groundCheckM?: number,
 *   slivers?: boolean,
 *   buildingsPerHousehold: number, maxReachM: number, maxDepthM: number, sampleM: number, landing: {widthM: number, reachM: number},
 *   types: Record<string, BuildingType>, houseWidthsM: number[], houseLengthsM: number[], eavesM: number[],
 *   shingleShare: number, pitch: {thatch: number, shingle: number}, masonryWalls?: string[], masonryAtBank?: boolean}} PlacementRules
 */

/**
 * The nearest anchor within reach on this bank. Smaller channels can separate parts of one hamlet, but a
 * neighbourhood's plots do not extend across the Grand Canal. Test each anchor, including in a multi-centre group.
 * @template {{anchors: number[][]}} T
 * @param {T[]} nuclei
 * @param {number[][]} axis Grand Canal centre line in local metres.
 * @param {number} reach
 * @returns {(point: number[]) => {nucleus: T | undefined, distance: number}}
 */
export function settlementOwner(nuclei, axis, reach) {
  const segments = axis.slice(1).map((end, index) => [axis[index], end])
  const anchors = nuclei.flatMap(nucleus => nucleus.anchors.map(point => {
    const [x, y] = point
    const box = [x - reach, y - reach, x + reach, y + reach]
    return { nucleus, point, nearby: segments.filter(edge => boxesMeet(box, bounds(edge))) }
  }))
  return point => {
    let best, nearest = Infinity
    for (const anchor of anchors) {
      const dx = point[0] - anchor.point[0], dy = point[1] - anchor.point[1]
      if (Math.abs(dx) > reach || Math.abs(dy) > reach) continue
      const d = Math.hypot(dx, dy)
      if (d > reach || d >= nearest || anchor.nearby.some(([a, b]) => segmentsMeet(point, anchor.point, a, b))) continue
      best = anchor.nucleus
      nearest = d
    }
    return { nucleus: best, distance: nearest }
  }
}

/** @typedef {{sample: number, row: number, setback: number, tier: number, point: number[], inward: number[], distance: number}} Slot */

/**
 * Place the conjectural houses of one edition. Ground and slots for which `held` is true, the ground of nuclei placed
 * before (heldGround), are left out.
 * @param {{edition: string, land: Polygon[], highLand: Polygon[], water: Polygon[], exclusions: {id: string, polygon: Polygon}[],
 *   nuclei: NucleusTarget[], rules: PlacementRules, canalAxis?: number[][], held?: (point: number[]) => boolean}} input
 */
export function placeSettlement({ edition, land: landPolygons, highLand: highPolygons, water: waterPolygons, exclusions, nuclei, rules, canalAxis = [], held }) {
  const land = region(landPolygons)
  const highLand = region(highPolygons)
  const water = region(waterPolygons)
  const blocked = exclusions.map(({ id, polygon }) => ({ id, polygon, box: bounds(polygon[0]) }))
  const clearOf = (quad, margin) => {
    const box = bounds(quad)
    const grown = [box[0] - margin, box[1] - margin, box[2] + margin, box[3] + margin]
    return !blocked.some(item => boxesMeet(item.box, grown) && polygonMeetsQuad(item.polygon, quad))
  }
  const distance = (point, anchors) => {
    let nearest = Infinity
    for (const [x, y] of anchors) nearest = Math.min(nearest, Math.hypot(point[0] - x, point[1] - y))
    return nearest
  }
  const owner = settlementOwner(nuclei, canalAxis, rules.maxReachM)

  // Firm ground each nucleus holds, nearest first: points of a regular grid inside the land, clear of the
  // detailed sites and the never-before-1000 zones, and nearest this nucleus’s anchors on the same bank of the Grand Canal.
  const step = rules.sampleM
  /** @type {Map<string, number[]>} */
  const ground = new Map(nuclei.map(({ id }) => [id, []]))
  const area = new Set()
  for (const nucleus of nuclei) {
    const box = bounds(nucleus.anchors)
    for (let x = Math.floor((box[0] - rules.maxReachM) / step) * step; x <= box[2] + rules.maxReachM; x += step) {
      for (let y = Math.floor((box[1] - rules.maxReachM) / step) * step; y <= box[3] + rules.maxReachM; y += step) {
        const key = x + ',' + y
        if (area.has(key)) continue
        area.add(key)
        const point = [x, y]
        const nearest = owner(point)
        if (!nearest.nucleus || !land.contains(point) || held?.(point)) continue
        if (blocked.some(({ box: [w, s, e, n], polygon }) => x >= w && x <= e && y >= s && y <= n && polygonContains(point, polygon))) continue
        ground.get(nearest.nucleus.id).push(nearest.distance)
      }
    }
  }
  const cellHa = step * step / 1e4
  for (const distances of ground.values()) distances.sort((a, b) => a - b)
  // The radius from a nucleus's anchors that holds `hectares` of its firm ground, at most the uncertainty of its
  // position plus the radius of a disc of its largest extent, and never beyond the longest reach.
  const radiusFor = (nucleus, hectares) => {
    const distances = ground.get(nucleus.id)
    // A nucleus measured on a disc, such as a church hamlet new at c. 1120, reaches no further than the disc.
    const cap = Math.min(rules.maxReachM, nucleus.discM ?? nucleus.radiusM + Math.sqrt(nucleus.extentMaxHa * 1e4 / Math.PI))
    const needed = Math.ceil(hectares / cellHa)
    return Math.min(cap, needed <= distances.length ? distances[needed - 1] : cap)
  }
  const reachFor = nucleus => radiusFor(nucleus, nucleus.extentMaxHa)
  const extentWithin = (nucleus, radius) => {
    const distances = ground.get(nucleus.id)
    let count = 0
    while (count < distances.length && distances[count] <= radius) count++
    return count * cellHa
  }

  // Rows run inland from each bank sample. The first rows, within about 30 m of the bank, come first: those on
  // water banks, then those on marsh edges. Deeper rows, still facing the bank, serve a nucleus only when the
  // banks near it are full, as where the terrain model draws no creek near a church. A nucleus with planned rows,
  // such as the civitas of c. 1000, samples its banks at its own frontage and repeats its own row pattern inland:
  // two rows back to back, a lane, and two more, every `periodM` metres.
  /** @type {RowScheme} */
  const ordinary = { frontageM: rules.frontageM, setbacksM: rules.setbacksM }
  const schemeOf = nucleus => nucleus.rows ?? ordinary
  /** @type {Map<string, Slot[]>} */
  const slots = new Map(nuclei.map(({ id }) => [id, []]))
  const reach = new Map(nuclei.map(nucleus => [nucleus.id, reachFor(nucleus)]))
  let offset = 0
  for (const scheme of new Set(nuclei.map(schemeOf))) {
    const { frontageM, setbacksM, periodM } = scheme
    const samples = bankSamples(land, water, frontageM)
    const rowStep = setbacksM[1] - setbacksM[0]
    const setbackOf = row => periodM ? setbacksM[row % setbacksM.length] + Math.floor(row / setbacksM.length) * periodM
      : row < setbacksM.length ? setbacksM[row] : setbacksM.at(-1) + (row - setbacksM.length + 1) * rowStep
    for (const [index, { point, inward, faces }] of samples.entries()) {
      for (let row = 0; setbackOf(row) <= rules.maxDepthM; row++) {
        const setback = setbackOf(row)
        const centre = [point[0] + inward[0] * (setback + 4.5), point[1] + inward[1] * (setback + 4.5)]
        if (row >= setbacksM.length && !land.contains(centre)) break
        const nearest = owner(centre)
        if (!nearest.nucleus || nearest.distance > reach.get(nearest.nucleus.id) || schemeOf(nearest.nucleus) !== scheme) continue
        if (held?.(centre)) continue
        const tier = row >= setbacksM.length ? 2 : faces === 'water' ? 0 : 1
        slots.get(nearest.nucleus.id).push({ sample: offset + index, row, setback, tier, point, inward, distance: nearest.distance })
      }
    }
    offset += samples.length
  }

  const placed = spatialIndex()
  /** @type {{id: string, nucleus: string, type: BuildingType['type'], household: number | null, quad: number[][], rect: Rect,
   *   eaves: number, storeys: number, wall: string, roof: string, pitch: number, marshAtHigh: boolean, row: number, slot: Slot}[]} */
  const buildings = []
  /** @type {{id: string, nucleus: string, house: string, quad: number[][], rect: Rect}[]} */
  const landings = []
  const free = rect => !placed.near(bounds(corners(rect, rules.gapM))).some(other => rectsMeet(rect, other, rules.gapM))
  const fits = (rect, needsLand = true) => {
    const quad = corners(rect)
    return (!needsLand || land.containsQuad(quad, rules.slivers)) && clearOf(corners(rect, rules.siteMarginM), rules.siteMarginM) &&
      free(rect) && (!needsLand || solid(land, rect, rules.groundCheckM))
  }
  const occupy = rect => placed.add(rect, bounds(corners(rect)))
  const landBoxes = landPolygons.map(polygon => ({ polygon, box: bounds(polygon[0]) }))
  const meetsLand = quad => landBoxes.some(item => boxesMeet(item.box, bounds(quad)) && polygonMeetsQuad(item.polygon, quad))

  const report = []
  /** @type {Map<string, number>} */
  const extentRadius = new Map()
  for (const nucleus of nuclei) {
    // A hamlet counted from its ground, such as a church hamlet new at c. 1160, takes its households from the free ground
    // of its disc at its density, and its two-level and masonry houses from the edition's shares of them.
    if (nucleus.perHa) {
      const ha = extentWithin(nucleus, nucleus.discM)
      nucleus.households = Math.round(ha * nucleus.perHa)
      nucleus.elite = Math.round(nucleus.households * nucleus.eliteShare)
      nucleus.masonry = Math.round(nucleus.households * nucleus.masonryShare)
      nucleus.extentHa = Math.max(Math.round(ha * 10) / 10, 0.1)
    }
    const own = slots.get(nucleus.id)
      .map((slot, order) => ({ ...slot, order, score: slot.distance + rules.rowPenaltyM * slot.row }))
      .sort((a, b) => a.tier - b.tier || a.score - b.score || a.order - b.order)
    const used = new Set()
    // A slot that cannot hold a shape never will: the ground and the sites stay, and buildings only accumulate.
    const misfits = new Set()
    const prefix = `${edition}-${nucleus.id}`
    const counters = { house: 0, elite: 0, large: 0, shed: 0, hut: 0, landing: 0 }
    const shapeFor = (type, id) => {
      const base = rules.types[type]
      if (!base) throw new Error(`${nucleus.id}: no building type ${type}`)
      if (type !== 'house') return base
      const pick = (values, purpose) => values[Math.floor(draw(id + '|' + purpose) * values.length)]
      return { ...base, width: pick(rules.houseWidthsM, 'width'), length: pick(rules.houseLengthsM, 'length'),
        eaves: pick(rules.eavesM, 'eaves') }
    }
    const rectAt = (slot, shape) => {
      const setback = slot.setback + shape.length / 2
      return {
        centre: [slot.point[0] + slot.inward[0] * setback, slot.point[1] + slot.inward[1] * setback],
        u: slot.inward, halfLength: shape.length / 2, halfWidth: shape.width / 2,
      }
    }
    /** @param {'house' | 'elite' | 'large' | 'shed' | 'hut'} type @param {number | null} household @param {Slot[]} candidates
     *  @param {string} [shapeType] The type whose
     *  shape the building takes, if not its own: a masonry house is a two-level house at the domus maior's footprint. */
    const build = (type, household, candidates, shapeType = type) => {
      const id = `${prefix}-${type}-${String(++counters[type]).padStart(3, '0')}`
      const shape = shapeFor(shapeType, id)
      for (const slot of candidates) {
        const key = slot.sample + '/' + slot.row
        if (used.has(key)) continue
        const misfit = key + '/' + shape.width + '/' + shape.length
        if (misfits.has(misfit)) continue
        const rect = rectAt(slot, shape)
        // The slot was measured for a 9 m house. A different length moves the centre, sometimes beyond the settlement.
        const beyondReach = distance(rect.centre, nucleus.anchors) > reach.get(nucleus.id)
        if (beyondReach || (nucleus.discM && held?.(rect.centre)) || !fits(rect)) {
          misfits.add(misfit)
          continue
        }
        used.add(key)
        occupy(rect)
        const quad = corners(rect)
        const shingle = type === 'elite' || draw(id + '|roof') < rules.shingleShare
        const building = {
          id, nucleus: nucleus.id, type, household, quad, rect, eaves: shape.eaves, storeys: shape.storeys, wall: shape.wall,
          roof: shingle ? 'shingle' : 'reed-thatch', pitch: shingle ? rules.pitch.shingle : rules.pitch.thatch,
          // The corners as the output writes them, rounded to 1e-7°, count too: rounding can move one a centimetre onto marsh.
          marshAtHigh: !highLand.containsQuad(quad) || !solid(highLand, rect, rules.groundCheckM) ||
            quad.some(corner => !highLand.contains(toLocal(toLngLat(corner)))), row: slot.row, slot,
        }
        buildings.push(building)
        return building
      }
      counters[type]--
      return undefined
    }
    const addLanding = house => {
      const { point, inward } = house.slot
      const { reachM, widthM } = rules.landing
      const rect = { centre: [point[0] - inward[0] * reachM / 2, point[1] - inward[1] * reachM / 2], u: inward,
        halfLength: reachM / 2, halfWidth: widthM / 2 }
      const end = [point[0] - inward[0] * reachM, point[1] - inward[1] * reachM]
      // Where an edition checks the ground closely, the landing also crosses no thin strip of land on its way out.
      const across = rules.groundCheckM ? [rect.centre, ...corners(rect).map(([x, y]) => [(x + rect.centre[0]) / 2, (y + rect.centre[1]) / 2])] : []
      if (land.contains(end) || across.some(here => land.contains(here)) || !fits(rect, false)) return
      // The outer half, across its full width, and the metre beyond its end stay off the land, so a boat can come up to it.
      const tipLength = reachM / 2 + 1
      const tipCentre = reachM / 2 + tipLength / 2
      if (meetsLand(corners({ centre: [point[0] - inward[0] * tipCentre, point[1] - inward[1] * tipCentre], u: inward,
        halfLength: tipLength / 2, halfWidth: widthM / 2 }))) return
      occupy(rect)
      landings.push({ id: `${prefix}-landing-${String(++counters.landing).padStart(3, '0')}`, nucleus: nucleus.id,
        house: house.id, quad: corners(rect), rect })
    }
    // Secondary buildings stand behind their house, or as near it as the ground allows.
    const behind = house => [
      ...own.filter(slot => slot.sample === house.slot.sample && slot.row > house.row),
      ...own.filter(slot => slot.row > 0 && Math.hypot(slot.point[0] - house.slot.point[0], slot.point[1] - house.slot.point[1]) <= 25),
    ].filter(slot => {
      // The bank samples may coincide even if the buildings lie far apart or across a channel.
      const start = house.rect.centre, end = rectAt(slot, rules.types.shed).centre
      const dx = end[0] - start[0], dy = end[1] - start[1]
      return Math.hypot(dx, dy) <= 25 && dx * house.rect.u[0] + dy * house.rect.u[1] > 0 && land.containsSegment(start, end)
    })
    let households = 0, extra = 0, wanted = 0, twoLevel = 0, masonry = 0, owed = 0
    const extraPerHousehold = rules.buildingsPerHousehold - 1
    // A nucleus holds no more households than its firm ground carries at its highest density.
    const room = Math.floor(extentWithin(nucleus, reach.get(nucleus.id)) * nucleus.densityMaxPerHa + 1e-9)
    for (let household = 0; household < Math.min(nucleus.households, room); household++) {
      // The elite or two-level houses are spread through the nucleus's households, the first among them; a large
      // building takes the next household.
      const elite = nucleus.elite > 0 && Math.floor(household * nucleus.elite / nucleus.households) !==
        Math.floor((household - 1) * nucleus.elite / nucleus.households)
      const type = elite ? 'elite' : household < Math.min(nucleus.elite, 1) + nucleus.large ? 'large' : 'house'
      // A share of the two-level houses, spread among them, is masonry: a domus maior, its walls of each brick in turn.
      const due = type === 'elite' && nucleus.masonry > 0 && Math.floor(twoLevel * nucleus.masonry / nucleus.elite) !==
        Math.floor((twoLevel - 1) * nucleus.masonry / nucleus.elite)
      // Where the edition puts masonry at the bank front of its plot, a masonry house takes a slot of the first row. Where
      // the nucleus has no first-row slot to hold it, as at Murano, whose houses stand in inland rows, it takes its slot as
      // at c. 1100. If none holds it, the household has a timber two-level house, and the next two-level house is masonry.
      const isMasonry = due || (rules.masonryAtBank && type === 'elite' && owed > 0)
      const bankRow = own.filter(slot => slot.row === 0)
      let house = build(type, household, isMasonry && rules.masonryAtBank && bankRow.length ? bankRow : own, isMasonry ? 'masonry' : type)
      const stone = isMasonry && Boolean(house)
      if (isMasonry && rules.masonryAtBank) {
        if (!house) {
          if (due) owed++
          house = build(type, household, own)
        } else if (!due) owed--
      }
      if (!house) continue
      if (stone) house.wall = rules.masonryWalls[masonry++ % rules.masonryWalls.length]
      if (type === 'elite') twoLevel++
      households++
      if (house.row === 0) addLanding(house)
      const sheds = Math.round((household + 1) * extraPerHousehold) - Math.round(household * extraPerHousehold)
      for (let k = 0; k < sheds; k++) {
        wanted++
        if (build('shed', household, behind(house))) extra++
      }
    }
    // Sheds the missing households would have had.
    wanted += Math.round(nucleus.households * extraPerHousehold) - Math.round(households * extraPerHousehold)
    let huts = 0
    for (let k = 0; k < nucleus.huts; k++) if (build('hut', null, own)) huts++
    const mine = buildings.filter(building => building.nucleus === nucleus.id)
    const radius = mine.length ? Math.max(...mine.map(({ rect }) => distance(rect.centre, nucleus.anchors))) : 0
    // The extent is the firm ground the nucleus holds out to its target extent, or to its farthest building if that is further.
    extentRadius.set(nucleus.id, Math.max(radius, radiusFor(nucleus, nucleus.extentHa)))
    const extentHa = mine.length ? extentWithin(nucleus, extentRadius.get(nucleus.id)) : 0
    const roofedM2 = mine.reduce((sum, { rect }) => sum + 4 * rect.halfLength * rect.halfWidth, 0)
    report.push({
      id: nucleus.id,
      households: { placed: households, target: nucleus.households },
      buildings: { placed: households + extra + huts, target: nucleus.households + wanted + nucleus.huts },
      landings: landings.filter(landing => landing.nucleus === nucleus.id).length,
      reachM: Math.round(reach.get(nucleus.id)),
      radiusM: Math.round(radius),
      extentHa: Math.round(extentHa * 100) / 100,
      roofedM2: Math.round(roofedM2),
      roofedSharePct: extentHa ? Math.round(roofedM2 / (extentHa * 1e4) * 1000) / 10 : 0,
      densityPerHa: extentHa ? Math.round(households / extentHa * 10) / 10 : 0,
      marshAtHigh: mine.filter(building => building.marshAtHigh).length,
      facingMarsh: mine.filter(building => building.slot.tier === 1).length,
      inland: mine.filter(building => building.slot.tier === 2).length,
      // The radius from its anchors out to which the nucleus holds its ground (heldGround).
      extentRadiusM: extentRadius.get(nucleus.id),
      ...(nucleus.discM && { discGroundHa: Math.round(extentWithin(nucleus, nucleus.discM) * 100) / 100 }),
    })
  }
  return { buildings, landings, report }
}

/**
 * The ground placed nuclei hold: land nearest a nucleus's anchors, out to the radius of its extent in the placement's
 * report. A nucleus that yields, such as a church hamlet new at c. 1120, is placed after them on the rest.
 * @param {{land: Polygon[], nuclei: Pick<NucleusTarget, 'id' | 'anchors'>[], canalAxis?: number[][], report: {id: string, extentRadiusM: number}[]}} input
 * @returns {(point: number[]) => boolean}
 */
export function heldGround({ land: landPolygons, nuclei, report, canalAxis = [] }) {
  const land = region(landPolygons)
  const radius = new Map(report.map(({ id, extentRadiusM }) => [id, extentRadiusM]))
  const owner = settlementOwner(nuclei, canalAxis, Math.max(...radius.values()))
  return point => {
    const { nucleus, distance } = owner(point)
    return !!nucleus && distance <= radius.get(nucleus.id) && land.contains(point)
  }
}

/**
 * A market's row of stalls on the bank of a water: up to `count` stalls side by side in one straight row along the bank
 * from the point nearest `start`, running from there the way `along` points, with their fronts to the water, as the
 * Gradenigo stalls of 1051 stood on the Grand Canal. The stalls share the direction of the bank between the row's ends,
 * so neighbours touch and never overlap, and the row stands back so that no stall's front comes within `setbackM` of
 * the bank. A stall stands only wholly on land and clear of the sites. The result also gives the ground each stall
 * claims, the stall and its frontage out to `clearM` beyond the bank, which the houses, landings and boats keep off.
 * @param {{edition: string, nucleus: string, start: number[], along: number[], land: ReturnType<typeof region>,
 *   highLand: ReturnType<typeof region>, water: ReturnType<typeof region>, exclusions: {id: string, polygon: Polygon}[],
 *   siteMarginM: number, count: number, setbackM: number, clearM: number, groundCheckM?: number,
 *   stall: {widthM: number, depthM: number, eavesM: number, wall: string, roof: string, pitch: number, storeys?: number}}} input
 */
export function placeBankStalls({ edition, nucleus, start, along, land, highLand, water, exclusions, siteMarginM, count, setbackM, clearM, groundCheckM, stall }) {
  const samples = bankSamples(land, water, stall.widthM).filter(({ faces }) => faces === 'water')
  const blocked = exclusions.map(({ polygon }) => ({ polygon, box: bounds(polygon[0]) }))
  const clear = quad => !blocked.some(item => boxesMeet(item.box, bounds(quad)) && polygonMeetsQuad(item.polygon, quad))
  const near = sample => Math.hypot(sample.point[0] - start[0], sample.point[1] - start[1])
  const first = samples.reduce((best, sample, i) => (near(sample) < near(samples[best]) ? i : best), 0)
  // The neighbouring sample on the same bank the way the row runs.
  const next = samples[first + 1], previous = samples[first - 1]
  const onward = next && (next.point[0] - samples[first].point[0]) * along[0] + (next.point[1] - samples[first].point[1]) * along[1] > 0
  const step = onward || !previous ? 1 : -1
  const run = [samples[first]]
  for (let i = first + step; run.length < count && samples[i]; i += step) {
    const [a, b] = [run.at(-1).point, samples[i].point]
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) > stall.widthM + 0.5) break
    run.push(samples[i])
  }
  // The row's direction, from its first bank point to its last, and the inland side of it.
  const origin = run[0].point
  const chord = run.length > 1 ? [run.at(-1).point[0] - origin[0], run.at(-1).point[1] - origin[1]] : along
  const dir = [chord[0] / Math.hypot(...chord), chord[1] / Math.hypot(...chord)]
  const meanInward = run.reduce(([x, y], { inward }) => [x + inward[0], y + inward[1]], [0, 0])
  const sign = Math.sign(-dir[1] * meanInward[0] + dir[0] * meanInward[1]) || 1
  const inward = [-dir[1] * sign, dir[0] * sign]
  // How far inland of the line through the first bank point each bank point of the run lies.
  const inland = run.map(({ point }) => (point[0] - origin[0]) * inward[0] + (point[1] - origin[1]) * inward[1])
  const shore = Math.min(...inland)
  const at = (alongM, inwardM) => [origin[0] + dir[0] * alongM + inward[0] * inwardM, origin[1] + dir[1] * alongM + inward[1] * inwardM]
  // The first stall's side stands on the line through `start` square to `along`, so the row begins there and runs away from it.
  let startAlong = (start[0] - origin[0]) * dir[0] + (start[1] - origin[1]) * dir[1]
  /** @param {number} k @param {number} frontM @returns {Rect} */
  const rectAt = (k, frontM) => ({
    centre: at(startAlong + (k + 0.5) * stall.widthM, frontM + stall.depthM / 2), u: inward, halfLength: stall.depthM / 2, halfWidth: stall.widthM / 2,
  })
  // The bank between two samples can bulge towards the row, so the row steps inland until no point of any stall's outline
  // comes within `setbackM` of the water.
  const ringAround = Array.from({ length: 16 }, (_, i) => [Math.cos(i * Math.PI / 8), Math.sin(i * Math.PI / 8)])
  const nearWater = quad => quad.some((a, i) => {
    const b = quad[(i + 1) % 4]
    const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.25)
    return Array.from({ length: steps + 1 }, (_, s) => [a[0] + (b[0] - a[0]) * s / steps, a[1] + (b[1] - a[1]) * s / steps])
      .some(p => [setbackM, setbackM / 2].some(r => ringAround.some(([x, y]) => water.contains([p[0] + x * r, p[1] + y * r]))))
  })
  let front = Math.max(...inland) + setbackM
  const settle = () => {
    while (front < Math.max(...inland) + setbackM + 3 && Array.from({ length: count }, (_, k) => corners(rectAt(k, front))).some(nearWater)) front += 0.05
  }
  settle()
  // Where the bank runs at an angle to that line, the first stall's inland corner would reach past it: move the row on.
  const alongUnit = [along[0] / Math.hypot(...along), along[1] / Math.hypot(...along)]
  // Stepping inland moves that corner along the line again, so repeat until it clears the line by a centimetre.
  const behind = () => Math.min(...corners(rectAt(0, front)).map(p => (p[0] - start[0]) * alongUnit[0] + (p[1] - start[1]) * alongUnit[1])) - 0.01
  for (let pass = 0; pass < 8 && behind() < 0; pass++) {
    startAlong -= behind() / Math.max(0.1, dir[0] * alongUnit[0] + dir[1] * alongUnit[1])
    settle()
  }
  const stalls = []
  const claims = []
  for (let k = 0; k < count; k++) {
    const rect = rectAt(k, front)
    const quad = corners(rect)
    if (!land.containsQuad(quad) || !solid(land, rect, groundCheckM) || !clear(corners(rect, siteMarginM))) continue
    stalls.push({
      id: `${edition}-${nucleus}-stall-${String(stalls.length + 1).padStart(3, '0')}`, nucleus, type: 'stall', household: null, quad, rect,
      eaves: stall.eavesM, storeys: stall.storeys ?? 1, wall: stall.wall, roof: stall.roof, pitch: stall.pitch,
      marshAtHigh: !highLand.containsQuad(quad) || !solid(highLand, rect, groundCheckM), row: 0,
      slot: { point: rect.centre, inward, setback: setbackM, tier: 0 },
    })
    const reach = (front + stall.depthM - shore + clearM) / 2
    claims.push(corners({ centre: at(startAlong + (k + 0.5) * stall.widthM, front + stall.depthM - reach), u: inward, halfLength: reach, halfWidth: stall.widthM / 2 }))
  }
  const roofedM2 = stalls.reduce((sum, { rect }) => sum + 4 * rect.halfLength * rect.halfWidth, 0)
  return {
    stalls,
    claims,
    report: {
      id: nucleus, households: { placed: 0, target: 0 }, buildings: { placed: stalls.length, target: count }, landings: 0,
      reachM: Math.round(Math.max(0, ...stalls.map(({ rect }) => Math.hypot(rect.centre[0] - start[0], rect.centre[1] - start[1])))),
      radiusM: 0, extentHa: Math.round(roofedM2 / 1e4 * 100) / 100, roofedM2: Math.round(roofedM2), roofedSharePct: 100, densityPerHa: 0,
      marshAtHigh: stalls.filter(({ marshAtHigh }) => marshAtHigh).length, facingMarsh: 0, inland: 0,
    },
  }
}

/**
 * The stalls of a market in rows inside its block: each row runs along the block at an offset across it, its stalls
 * side by side and facing the lane on the side the offset's sign points away from. A stall stands only wholly on land,
 * clear of every site but the block, and its row stops `edgeM` short of the block's ends.
 * @param {{edition: string, nucleus: string, block: Rect, rows: number[], land: ReturnType<typeof region>,
 *   highLand: ReturnType<typeof region>, exclusions: {id: string, polygon: Polygon}[], siteMarginM: number,
 *   stall: {widthM: number, depthM: number, eavesM: number, wall: string, roof: string, pitch: number, edgeM: number},
 *   groundCheckM?: number}} input
 */
export function placeStalls({ edition, nucleus, block, rows, land, highLand, exclusions, siteMarginM, stall, groundCheckM }) {
  const [ux, uy] = block.u
  const across = [uy, -ux]
  const blocked = exclusions.map(({ polygon }) => ({ polygon, box: bounds(polygon[0]) }))
  const clear = quad => {
    const box = bounds(quad)
    return !blocked.some(item => boxesMeet(item.box, box) && polygonMeetsQuad(item.polygon, quad))
  }
  const stalls = []
  let target = 0
  for (const [row, offset] of rows.entries()) {
    const facing = offset >= 0 ? -1 : 1
    const length = 2 * (block.halfLength - stall.edgeM)
    const count = Math.floor(length / stall.widthM)
    for (let k = 0; k < count; k++) {
      target++
      const along = -length / 2 + (k + 0.5) * stall.widthM
      /** @type {Rect} */
      const rect = {
        centre: [block.centre[0] + ux * along + across[0] * offset, block.centre[1] + uy * along + across[1] * offset],
        u: [across[0] * facing, across[1] * facing], halfLength: stall.depthM / 2, halfWidth: stall.widthM / 2,
      }
      const quad = corners(rect)
      if (!land.containsQuad(quad) || !solid(land, rect, groundCheckM) || !clear(corners(rect, siteMarginM))) continue
      stalls.push({
        id: `${edition}-${nucleus}-stall-${String(stalls.length + 1).padStart(3, '0')}`, nucleus, type: 'stall', household: null, quad, rect,
        eaves: stall.eavesM, storeys: 1, wall: stall.wall, roof: stall.roof, pitch: stall.pitch,
        marshAtHigh: !highLand.containsQuad(quad) || !solid(highLand, rect, groundCheckM), row,
        slot: { point: rect.centre, inward: rect.u, setback: 0, tier: 0 },
      })
    }
  }
  const roofedM2 = stalls.reduce((sum, { rect }) => sum + 4 * rect.halfLength * rect.halfWidth, 0)
  const extentHa = 4 * block.halfLength * block.halfWidth / 1e4
  return {
    stalls,
    report: {
      id: nucleus, households: { placed: 0, target: 0 }, buildings: { placed: stalls.length, target }, landings: 0,
      reachM: Math.round(block.halfLength), radiusM: Math.round(Math.hypot(block.halfLength, block.halfWidth)),
      extentHa: Math.round(extentHa * 100) / 100, roofedM2: Math.round(roofedM2),
      roofedSharePct: Math.round(roofedM2 / (extentHa * 1e4) * 1000) / 10, densityPerHa: 0,
      marshAtHigh: stalls.filter(({ marshAtHigh }) => marshAtHigh).length, facingMarsh: 0, inland: 0,
    },
  }
}
