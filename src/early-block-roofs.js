// Pitched roofs for the c. 1200 and c. 1346 block groups, merged into one mesh per material.
// MapLibre extrudes the walls to the eaves. Each roof runs along the unit's ridge bearing,
// and gable walls close the ends of the roof above the eaves. Churches, campanili and palaces
// add lean-to aisle roofs, half-cone apses and pyramidal caps in meshes of their own. The conjectural houses
// of c. 700, c. 840 and c. 1000 take a gable at their own pitch with overhanging eaves, in the paler tone of their
// materials and edged in ink. In the plain 3D view, which stands on the relief, they are drawn here whole, with their
// ground shadows: each wall rises from the ground under it to one level eave plane, set by the ground under the house's
// middle and raised where needed to clear the highest ground under the roof, and each landing is a deck laid on the ground.
// Their boats and ships keep their built shape and rest, level or tilted, on the water or the ground under them,
// and their reed fish fences and the fences round their gardens and pens follow the ground along their whole run.
import maplibregl from 'maplibre-gl'
import {
  BufferAttribute, BufferGeometry, DataTexture, DoubleSide, Float32BufferAttribute, Group, LinearFilter, LinearMipmapLinearFilter,
  LineBasicMaterial, LineSegments, Mesh, MeshStandardMaterial, RepeatWrapping, ShapeUtils, Vector2,
} from 'three'
import { conjecturalTone, loadEarlyBlocks, notApplicableColour } from './early-block-groups.js'
import { earlyCrewBatch } from './early-boat-crews.js'
import { centroid, fenceTriangles, hullTriangles, rigTriangles, steeringTriangles } from './early-boats.js'
import { gradeColors } from './grade-colors.js'
import { shadowFade, shadowMaterial, shadowOpacity } from './ground-relief.js'
import { shadowStep } from './key-light.js'
import { periodMaterials } from './period-materials.js'

// Pitches inferred from the coverings in period-city-medieval-blocks.md.
export const roofPitch = { 'clay-roof-tile': 22, shingle: 30, 'straw-thatch': 42 }

/**
 * Triangles of one roof unit in local metres, including the gable walls.
 * @param {[number, number][][]} rings Outer ring then holes, east/north metres, closed or open.
 * @param {number} eaves Eaves height in metres.
 * @param {number} ridge Ridge bearing in degrees clockwise from north.
 * @param {number} pitch Roof pitch in degrees.
 * @param {number} [shed] 0 for a gable, 1 or -1 for a lean-to rising across the bearing.
 * @param {number} [limit] Maximum rise above the eaves.
 * @param {boolean} [ordinary] Allow adjoining spans within one ordinary block unit.
 * @returns {{roof: number[], gables: number[]}} Flat xyz triangle lists.
 */
export function roofTriangles(rings, eaves, ridge, pitch, shed = 0, limit = 4.5, ordinary = false) {
  const open = rings.map(ring => {
    const points = ring.map(([x, y]) => new Vector2(x, y))
    if (points.length > 1 && points[0].equals(points.at(-1))) points.pop()
    return points
  }).filter(ring => ring.length >= 3)
  const roof = [], gables = []
  if (!open.length) return { roof, gables }
  const angle = ridge * Math.PI / 180
  const across = new Vector2(Math.cos(angle), -Math.sin(angle))
  const offsets = open[0].map(point => point.dot(across))
  const low = Math.min(...offsets), width = Math.max(...offsets) - low
  if (!(width > 0)) return { roof, gables }

  // A later parcel can be much wider than a medieval roof. Use the fewest
  // parallel gables that keep the covering's pitch within the rise cap.
  // The spans illustrate a roof profile and imply no separate properties.
  const slope = Math.tan(pitch * Math.PI / 180)
  const cap = Math.min(limit, eaves)
  const spans = ordinary && !shed && cap > 0 ? Math.ceil(width * slope / (2 * cap)) : 1
  const run = shed ? width : width / (2 * spans)
  const rise = Math.min(run * slope, cap)
  const offset = point => point.dot(across) - low
  const height = shed
    ? point => eaves + rise * (shed > 0 ? offset(point) / width : 1 - offset(point) / width)
    : point => eaves + rise * (1 - Math.abs(offset(point) / run % 2 - 1))
  const cuts = Array.from({ length: shed ? 0 : 2 * spans - 1 }, (_, i) => (i + 1) * run)
  const crossing = (a, b, cut) => a.clone().lerp(b, (cut - offset(a)) / (offset(b) - offset(a)))

  // Triangulate first so every cut crosses a convex piece, even at a courtyard.
  // Each piece between consecutive ridges and valleys lies on one roof plane.
  const outer = ShapeUtils.isClockWise(open[0]) ? open[0].reverse() : open[0]
  const holes = open.slice(1).map(ring => ShapeUtils.isClockWise(ring) ? ring : ring.reverse())
  const vertices = [outer, ...holes].flat()
  const emit = polygon => {
    for (let i = 2; i < polygon.length; i++) {
      for (const p of [polygon[0], polygon[i - 1], polygon[i]]) roof.push(p.x, p.y, height(p))
    }
  }
  for (const indices of ShapeUtils.triangulateShape(outer, holes)) {
    let piece = indices.map(i => vertices[i])
    const values = piece.map(offset)
    const min = Math.min(...values), max = Math.max(...values)
    for (const cut of cuts) {
      if (cut <= min) continue
      if (cut >= max) break
      const before = [], after = []
      for (let i = 0; i < piece.length; i++) {
        const a = piece[i], b = piece[(i + 1) % piece.length]
        const da = offset(a) - cut, db = offset(b) - cut
        if (da <= 0) before.push(a)
        if (da >= 0) after.push(a)
        if (da * db < 0) {
          const point = crossing(a, b, cut)
          before.push(point)
          after.push(point)
        }
      }
      emit(before)
      piece = after
    }
    emit(piece)
  }

  // Close only the exterior and courtyard edges, including every change of slope.
  for (const ring of [outer, ...holes]) {
    for (let index = 0; index < ring.length; index++) {
      const a = ring[index], b = ring[(index + 1) % ring.length]
      const start = offset(a), end = offset(b)
      const between = cuts.filter(cut => (start - cut) * (end - cut) < 0)
      if (start > end) between.reverse()
      const points = [a, ...between.map(cut => crossing(a, b, cut)), b]
      for (let part = 0; part < points.length - 1; part++) {
        const p = points[part], q = points[part + 1]
        const hp = height(p), hq = height(q)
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

/** The points of a line or ring with points added between them, none more than `step` metres from the next.
 * @param {number[][]} points @param {number} step */
function along(points, step) {
  const out = [points[0]]
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1], [bx, by] = points[i]
    const parts = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / step))
    for (let k = 1; k <= parts; k++) out.push([ax + (bx - ax) * k / parts, ay + (by - ay) * k / parts])
  }
  return out
}

/** A plank landing from the water end (a–d) to the bank (b–c). The six boards and shallow V joints
 * illustrate the timber deck in settlement-700-840.md. No household landing has measured planks.
 * @param {number[][]} ring @param {(x: number, y: number) => number} height
 * @param {number[]} shades One light level per strip of the timber deck. */
function landingDeck([a, b, c, d], height, shades) {
  const between = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]
  const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / groundStep)
  const rows = Array.from({ length: steps + 1 }, (_, i) => {
    const left = between(a, b, i / steps), right = between(d, c, i / steps)
    const at = (t, depth = 0) => {
      const [x, y] = between(left, right, t)
      return [x, y, height(x, y) - depth]
    }
    const row = [at(0)]
    for (let j = 1; j < 6; j++) {
      const t = j / 6
      row.push(at(t - 0.01), at(t, 0.03), at(t + 0.01))
    }
    row.push(at(1))
    return row
  })
  // Omit a cross section where every board follows the slope to within a centimetre.
  const sections = rows.filter((row, i) => !i || i === steps || row.some(([, , z], j) =>
    Math.abs(z - (rows[i - 1][j][2] + rows[i + 1][j][2]) / 2) > 0.01))
  const out = []
  for (let i = 1; i < sections.length; i++) {
    const before = sections[i - 1], after = sections[i]
    for (let j = 0; j < before.length - 1; j++) {
      const [p, q, r, t] = [before[j], after[j], after[j + 1], before[j + 1]]
      out.push(...p, ...q, ...r, ...p, ...r, ...t)
      // A board, then the two faces of a groove. Less light reaches the recess
      // even when sunlight falls along it and both faces have the same tone.
      shades.push(j % 3 === 0 ? 255 : 170)
    }
  }
  return out
}

/** Triangles halved across their longest side until no side is longer than `step` metres.
 * @param {number[]} triangles Flat xyz triangles. @param {number} step */
function split(triangles, step) {
  /** @type {number[]} */
  const out = []
  const cut = (ax, ay, az, bx, by, bz, cx, cy, cz) => {
    const [ab, bc, ca] = [Math.hypot(bx - ax, by - ay), Math.hypot(cx - bx, cy - by), Math.hypot(ax - cx, ay - cy)]
    const longest = Math.max(ab, bc, ca)
    if (longest <= step) out.push(ax, ay, az, bx, by, bz, cx, cy, cz)
    // Turn the triangle, keeping its winding, so that its longest side runs from a to b.
    else if (longest === bc) cut(bx, by, bz, cx, cy, cz, ax, ay, az)
    else if (longest === ca) cut(cx, cy, cz, ax, ay, az, bx, by, bz)
    else {
      const [mx, my, mz] = [(ax + bx) / 2, (ay + by) / 2, (az + bz) / 2]
      cut(ax, ay, az, mx, my, mz, cx, cy, cz)
      cut(mx, my, mz, bx, by, bz, cx, cy, cz)
    }
  }
  for (let i = 0; i < triangles.length; i += 9) {
    const t = triangles
    cut(t[i], t[i + 1], t[i + 2], t[i + 3], t[i + 4], t[i + 5], t[i + 6], t[i + 7], t[i + 8])
  }
  return out
}

// How far apart the walls and landings sample the ground along their run, and how deep a wall's foot reaches under it,
// so no sliver of sky shows where the drawn ground bends between two samples. A fence stands on the ground itself, so it
// samples more closely.
const groundStep = 1.5
const footing = 0.5
// A house on the sloping bank keeps at least this much wall above the highest ground under its roof.
const eaveClearance = 0.3
const fenceStep = 1
// The sides of landings, which run down the steepest part of the bank, sample it closer.
const landingStep = 0.5
// A hull reads the ground under it on this spacing before it is set down.
const hullStep = 0.4
// The ground shadows follow the ground on this spacing.
const shadowCell = 3
// The draped shadows lie this far above the ground, which MapLibre draws a little coarser than it is sampled here.
const shadowRise = 0.15
// How long the roofs build before the page takes a turn, in milliseconds. The map may draw a frame in each turn, so
// shorter slices keep a slow device waiting longer for its houses.
const slice = 100

/** Points over the underside of a hull drawn by `hullTriangles`, no more than `step` metres apart, each with the hull's
 * height there: level at the waterline, then up the flare of its sides to the gunwale.
 * @param {number[][]} outline The gunwale. @param {number} freeboard @param {number} step */
function undersidePoints(outline, freeboard, step) {
  const [cx, cy] = centroid(outline)
  // `hullTriangles` draws the waterline 0.15 of the way in from the gunwale.
  const waterline = 0.85
  const out = [[cx, cy, 0]]
  for (const [x, y] of along([...outline, outline[0]], step).slice(1)) {
    const [dx, dy] = [x - cx, y - cy]
    const rings = Math.max(1, Math.ceil(Math.hypot(dx, dy) * waterline / step))
    for (let k = 1; k <= rings; k++) out.push([cx + dx * waterline * k / rings, cy + dy * waterline * k / rings, 0])
    for (const flare of [0.5, 1]) {
      const share = waterline + (1 - waterline) * flare
      out.push([cx + dx * share, cy + dy * share, freeboard * flare])
    }
  }
  return out
}

/**
 * The line along the keel that a hull held at one heel comes to rest on: of the lines that pass under no point, the one
 * lowest at the hull's middle. It is found by exchange: two points, one either side of the middle, carry the line, and
 * the point standing highest above it takes the place of the one on its own side, until none stands above it.
 * @param {number[][]} points Metres along the keel and across it from the middle, and height. They lie on both sides of the middle.
 * @param {number} heel The hull's rise per metre across the keel.
 * @returns {{base: number, pitch: number, across: number}} The line's height at the middle, its rise per metre along the
 *   keel, and how far across from the middle the straight line between its two supports passes.
 */
function restingLine(points, heel) {
  let aft = points.reduce((end, point) => point[0] < end[0] ? point : end)
  let fore = points.reduce((end, point) => point[0] > end[0] ? point : end)
  for (;;) {
    const share = -aft[0] / (fore[0] - aft[0])
    const [low, high] = [aft[2] - heel * aft[1], fore[2] - heel * fore[1]]
    const base = low + (high - low) * share
    const pitch = (high - low) / (fore[0] - aft[0])
    let entering, most = 1e-6
    for (const point of points) {
      const above = point[2] - heel * point[1] - base - pitch * point[0]
      if (above > most) [entering, most] = [point, above]
    }
    if (!entering) return { base, pitch, across: aft[1] + (fore[1] - aft[1]) * share }
    if (entering[0] < 0) aft = entering
    else fore = entering
  }
}

// Supports whose line passes this close to a hull's middle carry it without heeling it, in metres.
const balance = 0.01

/**
 * The plane a hull comes to rest on over some points: under none of them, and as low at the hull's middle as it goes. Where
 * the hull is carried on a line under its keel, as with its bow on a quay and its stern on the water, any heel within
 * reach leaves its middle as low, so the hull takes the least. Where the line between its supports passes to one side of
 * its middle, the hull heels away from that side. The offset only falls as the heel grows, so the least heel that brings
 * it within `balance` is found by halving.
 * @param {number[][]} points East and north of the hull's middle, and height, in metres. The middle lies among them.
 * @param {number[]} keel The direction of the bow, as a unit vector east and north.
 * @returns {number[]} The plane's height at the middle and its rise per metre east and north.
 */
function restingPlane(points, [ux, uy]) {
  const framed = points.map(([x, y, z]) => [x * ux + y * uy, y * ux - x * uy, z])
  let heel = 0
  let line = restingLine(framed, heel)
  if (Math.abs(line.across) > balance) {
    const side = Math.sign(line.across)
    const settled = size => side * restingLine(framed, side * size).across <= balance
    let [less, enough] = [0, 1]
    while (!settled(enough)) [less, enough] = [enough, enough * 2]
    for (let halving = 0; halving < 20; halving++) {
      const middle = (less + enough) / 2
      if (settled(middle)) enough = middle
      else less = middle
    }
    heel = side * enough
    line = restingLine(framed, heel)
  }
  return [line.base, line.pitch * ux - heel * uy, line.pitch * uy + heel * ux]
}

/**
 * How a rigid hull lies on the water and the ground under it: a function that turns and lifts flat xyz points drawn on
 * level water at 0, in place. Clear of the ground the hull floats level. Where the ground rises under it, the hull rests on
 * the highest points on either side of its middle, so a boat with its bow on a bank keeps its stern on the water.
 * @param {number[][]} outline The gunwale, bow first and stern halfway round. @param {number} freeboard
 * @param {(x: number, y: number) => number} groundAt
 * @returns {(positions: number[]) => number[]}
 */
function restingHull(outline, freeboard, groundAt) {
  const underside = undersidePoints(outline, freeboard, hullStep)
  const support = underside.map(([x, y, z]) => groundAt(x, y) - z)
  if (underside.every(([, , z], i) => support[i] + z === 0)) return positions => positions
  const [cx, cy] = centroid(outline)
  const [bow, stern] = [outline[0], outline[Math.floor(outline.length / 2)]]
  const length = Math.hypot(bow[0] - stern[0], bow[1] - stern[1])
  const keel = [(bow[0] - stern[0]) / length, (bow[1] - stern[1]) / length]
  // Turn the hull about the level line through its middle until its floor lies along the plane, without bending it.
  const placing = (/** @type {number[]} */ [base, east, north]) => {
    const steep = Math.hypot(1, east, north)
    const [nx, ny, nz] = [-east / steep, -north / steep, 1 / steep]
    return (/** @type {number[]} */ [x, y, z]) => {
      const [dx, dy] = [x - cx, y - cy]
      const lean = (nx * dx + ny * dy) / (1 + nz)
      return [x + nx * (z - lean), y + ny * (z - lean), base + nz * z - nx * dx - ny * dy]
    }
  }
  let plane = restingPlane(underside.map(([x, y], i) => [x - cx, y - cy, support[i]]), keel)
  // Turning moves each point a little in plan, so the ground is read again where the hull now lies, until it settles.
  for (let round = 0; round < 4; round++) {
    const [base, east, north] = plane
    const next = restingPlane(underside.map(placing(plane)).map(([x, y, z]) =>
      [x - cx, y - cy, groundAt(x, y) - z + base + east * (x - cx) + north * (y - cy)]), keel)
    const moved = Math.max(...next.map((value, i) => Math.abs(value - plane[i])))
    plane = next
    if (moved < 5e-3) break
  }
  // Whatever is left over is taken up by lifting or lowering the hull onto the ground.
  const turned = placing(plane)
  plane = [plane[0] + Math.max(...underside.map(turned).map(([x, y, z]) => groundAt(x, y) - z)), plane[1], plane[2]]
  const place = placing(plane)
  return positions => {
    for (let i = 0; i < positions.length; i += 3) {
      [positions[i], positions[i + 1], positions[i + 2]] = place([positions[i], positions[i + 1], positions[i + 2]])
    }
    return positions
  }
}

// Two metres of wattle or upright stakes. Shade the existing strips so every pick still finds the plot,
// and let mipmaps merge the fine detail back into the conjectural material tone at a distance.
function plotFence(surface, { positions, owners }, woven) {
  const width = 128, height = 64
  const data = new Uint8Array(width * height * 4)
  const turn = 2 * Math.PI
  let sum = 0
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const u = (x + 0.5) / width, v = (y + 0.5) / height
      // The rods pass alternately in front of and behind each upright. A stock pen has no crossbars.
      const post = (woven ? 6 : 16) * u + 0.09 * Math.sin(turn * (3 * u + v * 0.4))
      const rod = 11 * v + 0.14 * Math.sin(turn * (2 * u + v))
      const upright = !woven || (Math.abs(post - Math.round(post)) < 0.12 && (Math.round(post) + Math.floor(rod)) % 2 === 0)
      const strand = upright ? (woven ? 4 * post + 0.5 : post) : rod
      const light = Math.sin(Math.PI * (strand - Math.floor(strand)))
      const tone = Math.round(116 + 113 * light + 16 * Math.sin(turn * (5 * u + (woven ? 3 : 0.1) * v)))
      data.set([tone, tone, tone, 255], (y * width + x) * 4)
      sum += tone
    }
  }
  const map = new DataTexture(data, width, height)
  map.wrapS = RepeatWrapping
  map.magFilter = LinearFilter
  map.minFilter = LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  surface.material.map = map
  surface.material.color.multiplyScalar(255 * width * height / sum)

  // Each pair of triangles runs from one foot to the next (fenceTriangles). Measure along the
  // run in plan, and from foot to top at either end, so the weave follows the bank round corners.
  const uv = new Uint16Array(positions.length / 3 * 2)
  const units = 1024 // one complete repeat, in units of about 2 mm
  map.repeat.x = 1 / units
  let start = 0
  for (let i = 0; i < positions.length; i += 18) {
    if (owners[i / 9] !== owners[i / 9 - 1]) start = 0
    const length = Math.hypot(positions[i + 3] - positions[i], positions[i + 4] - positions[i + 1])
    const end = start + Math.round(length * units / 2)
    uv.set([start, 0, end, 0, end, 1, start, 0, end, 1, start, 1], i / 18 * 12)
    start = end % units
  }
  surface.geometry.setAttribute('uv', new BufferAttribute(uv, 2))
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

/** The height of the relief at a point, and where the relief reads them directly, at a point in Mercator units.
 * @typedef {((lngLat: number[]) => number) & {mercator?: (x: number, y: number) => number}} Ground */

/**
 * Build the edition's roofs. From c. 1200 every house is drawn at every water level. A conjectural house whose
 * ground the model shows as marsh at high water is left out at high water, with its landing, boats and plots.
 * In the plain 3D view the conjectural houses and landings are drawn here whole, with their ground shadows; the evidence
 * views extrude their walls in MapLibre (early-block-groups.js). On the relief each house's walls rise from the ground
 * under them to one level eave plane, set by the ground under its middle and raised only to clear the ground under its roof, and each landing's deck lies on the ground.
 * A boat or ship is rigid: it floats level, or rests tilted where the ground rises under it. The fences follow the ground
 * along their run. A boat under way is left out where the water level leaves its place dry.
 * @param {import('./early-block-groups.js').EarlyBlocks} blocks
 * @param {maplibregl.MercatorCoordinate} origin Scene origin.
 * @param {number} scale Mercator units per metre at the origin.
 * @param {string} [grade] Evidence attribute shown, if any.
 * @param {{water?: string, ground?: Ground}} [options] `ground` gives the height of the relief at a
 *   point, where the edition stands on it.
 */
export function earlyBlockRoofGroup(blocks, origin, scale, grade = '', options = {}) {
  const steps = earlyBlockRoofSteps(blocks, origin, scale, grade, options)
  let step = steps.next()
  while (!step.done) step = steps.next()
  return step.value
}

/**
 * `earlyBlockRoofGroup`, pausing before each part and each mesh so that its caller can share the thread.
 * @param {import('./early-block-groups.js').EarlyBlocks} blocks @param {maplibregl.MercatorCoordinate} origin @param {number} scale
 * @param {string} grade @param {Parameters<typeof earlyBlockRoofGroup>[4]} options
 * @returns {Generator<undefined, Group, undefined>}
 */
function* earlyBlockRoofSteps(blocks, origin, scale, grade, { water = 'working', ground } = {}) {
  // One mesh per material, or per grade when an evidence attribute is shown.
  /** @typedef {{positions: number[], owners: number[]}} Batch */
  /** @type {Map<string, Batch>} */
  const roofs = new Map()
  /** @type {Map<string, Batch>} */
  const walls = new Map()
  /** @type {Map<string, Batch>} */
  const unitWalls = new Map()
  /** @type {Map<string, Batch>} */
  const landmarkRoofs = new Map()
  /** @type {Map<string, Batch>} */
  const landmarkWalls = new Map()
  /** @type {Map<string, Batch>} */
  const craft = new Map()
  /** @type {Map<string, Batch>} */
  const fences = new Map()
  // The rowers and paddlers of the boats under way (early-boat-crews.js).
  const crews = earlyCrewBatch(blocks.edition, grade)
  /** @type {number[]} */
  const deckShades = []
  /** @type {number[]} */
  const ink = []
  /** @type {number[]} */
  const shadows = []
  /** @type {string[]} */
  const ids = []
  const whole = !grade
  const foot = ground ? footing : 0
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
  /** The ground under a point in local metres. @param {number} x @param {number} y */
  const groundAt = (x, y) => {
    if (!ground) return 0
    const [mx, my] = [origin.x + x * scale, origin.y - y * scale]
    if (ground.mercator) return ground.mercator(mx, my)
    const { lng, lat } = new maplibregl.MercatorCoordinate(mx, my, 0).toLngLat()
    return ground([lng, lat])
  }
  /** Lift each point by the ground under it. @param {number[]} positions @param {number} [above] */
  const drape = (positions, above = 0) => {
    for (let i = 0; i < positions.length; i += 3) positions[i + 2] += groundAt(positions[i], positions[i + 1]) + above
    return positions
  }
  /** Upright strips along a line from `bottom` to `top`, each a function of the ground under a point. */
  /** Feet along a run, with feet added between two wherever the ground between them leaves the line joining them by more
   * than `tolerance`, so a sharp fold of the bank shows no sky under a wall and buries no fence. A wall's foot reaches
   * under the ground, so only a dip counts for it; a fence stands on the ground, so a rise counts too. On level ground and
   * even slopes the feet stay those of `along`. The ground is probed midway between two feet, or at each of `probes`, the
   * shares of the way between them, and feet come no closer than `shortest` metres.
   * @param {number[][]} points @param {number} tolerance @param {boolean} [rises] @param {number} [shortest] @param {number[]} [probes] */
  const follow = (points, tolerance, rises = false, shortest = 0.2, probes = [0.5]) => points.flatMap((point, i) => {
    if (!i || !ground) return [point]
    const between = (a, b) => {
      const middle = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
      const [ga, gb] = [groundAt(a[0], a[1]), groundAt(b[0], b[1])]
      const dip = Math.max(...probes.map(t => ga + (gb - ga) * t - groundAt(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)))
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) < shortest || (rises ? Math.abs(dip) : dip) <= tolerance) return [b]
      return [...between(a, middle), ...between(middle, b)]
    }
    return between(points[i - 1], point)
  })
  const upright = (points, bottom, top) => {
    const feet = points.map(([x, y]) => bottom(groundAt(x, y)))
    const strips = fenceTriangles(points, feet, points.map(([x, y], i) => top(groundAt(x, y)) - feet[i]))
    // A strip of no height, such as the skirt where the ground stands above a house's floor, draws nothing.
    const out = []
    for (let i = 0; i < strips.length; i += 9) {
      const [ax, ay, az, bx, by, bz, cx, cy, cz] = strips.slice(i, i + 9)
      const [ux, uy, uz, vx, vy, vz] = [bx - ax, by - ay, bz - az, cx - ax, cy - ay, cz - az]
      if (Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) > 1e-6) out.push(ax, ay, az, bx, by, bz, cx, cy, cz)
    }
    return out
  }
  /** The ground shadow of a prism `top` metres tall over a closed ring, laid on the ground. Only the sides turned from the
   * sun cast beyond the footprint, which the walls hide. @param {number[][]} ring @param {number} top */
  const cast = (ring, top) => {
    const [sx, sy] = shadowStep.map(step => step * top)
    const turn = Math.sign(ring.slice(1).reduce((sum, [x, y], i) => sum + ring[i][0] * y - x * ring[i][1], 0))
    const out = []
    for (let i = 1; i < ring.length; i++) {
      const [ax, ay] = ring[i - 1], [bx, by] = ring[i]
      if (turn * ((by - ay) * sx - (bx - ax) * sy) <= 0) continue
      out.push(ax, ay, 0, bx, by, 0, bx + sx, by + sy, 0, ax, ay, 0, bx + sx, by + sy, 0, ax + sx, ay + sy, 0)
    }
    for (const value of drape(split(out, shadowCell), shadowRise)) shadows.push(value)
  }
  for (const { geometry, properties } of blocks.parts) {
    yield
    if (properties.conjectural && water === 'high' && properties.marsh_at_high) continue
    if (properties.conjectural && ['boat', 'ship', 'fence', 'open-plot'].includes(properties.kind)) {
      const graded = grade && String(properties[grade + '_grade'] ?? 'D')
      const key = graded ? 'grade-' + graded : 'conjectural-' + properties.wall
      if (properties.kind === 'fence' || properties.kind === 'open-plot') {
        // A fish fence and the fence round a plot stand on the bed or the ground along their whole run.
        const line = properties.kind === 'fence' ? /** @type {GeoJSON.LineString} */ (geometry).coordinates
          : /** @type {GeoJSON.Polygon} */ (geometry).coordinates[0]
        const height = Number(properties.height)
        add(fences, key, upright(follow(along(line.map(local), fenceStep), 0.1, true), base => base, base => base + height), ids.push(String(properties.id)) - 1)
        continue
      }
      const outline = /** @type {GeoJSON.Polygon} */ (geometry).coordinates[0].slice(0, -1).map(local)
      const owner = ids.push(String(properties.id)) - 1
      const shape = hullTriangles(outline, Number(properties.height))
      // The hull, its rig, its crew and the ink of its rim turn and lift together. The mast stands on the hull's floor amidships.
      const rest = restingHull(outline, Number(properties.height), groundAt)
      const hull = shape.hull
      if (properties.kind === 'ship') {
        hull.push(...steeringTriangles(outline, Number(properties.height)))
        hull.push(...rigTriangles(outline, Number(properties.height), Number(properties.mast)))
      }
      add(craft, key, rest(hull), owner)
      const aboard = crews.positions.length
      crews.add(properties, outline, owner)
      rest(crews.positions.slice(aboard)).forEach((value, i) => { crews.positions[aboard + i] = value })
      if (!graded) ink.push(...rest(shape.lines))
      continue
    }
    if (properties.conjectural && properties.kind === 'landing' && whole) {
      // A plank deck laid on the ground under it, from the bank out over the water, its sides down to the ground.
      const owner = ids.push(String(properties.id)) - 1
      const ring = /** @type {GeoJSON.Polygon} */ (geometry).coordinates[0].map(local)
      const height = Number(properties.height)
      add(roofs, 'conjectural-' + (properties.roof ?? properties.wall), landingDeck(ring, (x, y) => groundAt(x, y) + height, deckShades), owner)
      // Where the bank folds more sharply between two samples than the sides reach under it, as at a quay's drop, feet
      // are added between them, down to a few centimetres apart.
      add(unitWalls, 'conjectural-' + properties.wall, upright(follow(along(ring, landingStep), foot + 0.05, false, 0.02, [1, 2, 3, 4, 5, 6, 7].map(k => k / 8)),
        base => base - foot, base => base + height), owner)
      cast(ring, height)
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
          properties.roof_form === 'shed' ? Number(properties.shed) : 0, undefined, !landmark)
    // A conjectural house stands level at the ground under its middle, as MapLibre stands a volume, raised only as far
    // as keeps its eaves and overhang clear of the highest ground along its walls and under its roof.
    const feet = properties.conjectural ? follow(along(rings[0], groundStep), footing / 2) : []
    let floor = 0
    if (feet.length) {
      const [cx, cy] = centroid(rings[0].slice(0, -1))
      floor = Math.max(groundAt(cx, cy), 0)
      for (const [x, y] of feet) floor = Math.max(floor, groundAt(x, y) + eaveClearance - eaves)
      // The overhang falls below the eaves, so each point of the roof is checked at its own height.
      for (let i = 0; i < roof.length; i += 3) floor = Math.max(floor, groundAt(roof[i], roof[i + 1]) - roof[i + 2])
    }
    const graded = grade && String(properties[grade + '_grade'] ?? 'D')
    const tone = properties.conjectural ? 'conjectural-' : ''
    add(landmark ? landmarkRoofs : roofs, graded ? 'grade-' + graded : tone + properties.roof, lift(roof, floor), owner)
    add(landmark ? landmarkWalls : walls, graded ? 'grade-' + graded : tone + properties.wall, lift(gables, floor), owner)
    if (!graded) ink.push(...lift(lines, floor))
    if (properties.conjectural && whole) {
      // The walls rise from the floor, or from the ground where it stands higher, to the level eaves. Below the floor a
      // timber skirt reaches down the bank to the ground: a drawing device for sloping ground, not a claim about
      // foundations, so the house keeps its own height on the downhill side.
      add(unitWalls, tone + properties.wall, upright(feet, base => Math.max(base - foot, floor), () => floor + eaves), owner)
      add(unitWalls, tone + 'timber', upright(feet, base => base - foot, base => Math.max(base - foot, floor)), owner)
      const corners = rings[0].slice(0, 4)
      cast(rings[0], floor + eaves - corners.reduce((sum, [x, y]) => sum + groundAt(x, y), 0) / corners.length)
    }
  }
  const group = new Group()
  group.name = 'early-block-roofs'
  const finish = key => key.startsWith('grade-')
    ? { colour: key === 'grade-N' ? notApplicableColour : gradeColors[key.slice(6)] ?? gradeColors.D, roughness: 0.9 }
    : key.startsWith('conjectural-')
      ? { colour: conjecturalTone(periodMaterials[key.slice(12)].baseColor), roughness: periodMaterials[key.slice(12)].roughness }
      : { colour: periodMaterials[key].baseColor, roughness: periodMaterials[key].roughness }
  for (const [part, meshes] of /** @type {[string, Map<string, Batch>][]} */ ([['block-roof', roofs], ['block-gable', walls],
    ['block-wall', unitWalls], ['landmark-roof', landmarkRoofs], ['landmark-gable', landmarkWalls], ['block-craft', craft],
    ['block-fence', fences]])) {
    for (const [key, batch] of [...meshes].sort(([a], [b]) => a.localeCompare(b))) {
      if (!batch.positions.length) continue
      yield
      const { colour, roughness } = finish(key)
      const surface = mesh(batch, ids, colour, roughness, `early-${part}-${key}`)
      if (meshes === roofs && key === 'conjectural-timber') {
        // The landing decks share a single mesh. Each strip is two triangles, with RGB at each corner.
        const rgb = new Uint8Array(deckShades.length * 18)
        deckShades.forEach((shade, i) => rgb.fill(shade, i * 18, (i + 1) * 18))
        surface.geometry.setAttribute('color', new BufferAttribute(rgb, 3, true))
        surface.material.vertexColors = true
      }
      if (meshes === fences && (key === 'conjectural-woven-branches' || key === 'conjectural-timber')) {
        plotFence(surface, batch, key === 'conjectural-woven-branches')
      }
      group.add(surface)
    }
  }
  if (crews.positions.length) group.add(crews.mesh(ids))
  if (ink.length) {
    // The ridge, eaves and verges of the conjectural roofs and the gunwales of the boats, drawn as a sketch model is.
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(ink, 3))
    const lines = new LineSegments(geometry, new LineBasicMaterial({ color: '#4d3d2b', transparent: true, opacity: 0.5 }))
    lines.name = 'early-block-conjectural-ink'
    group.add(lines)
  }
  if (shadows.length) {
    // The ground shadows of the houses and landings drawn here, as the map's own extrusions cast theirs (ground-relief.js).
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(shadows, 3))
    const shadow = new Mesh(geometry, shadowMaterial())
    shadow.name = 'early-block-shadow'
    shadow.renderOrder = -10
    shadow.raycast = () => {}
    group.add(shadow)
  }
  return group
}

/**
 * Attach the roofs to a period scene once the block groups load.
 * @param {{eraId: string, grade?: string, water?: string, ground?: Ground, onBusy?: (busy: boolean) => void}} options
 * @returns {(map: import('maplibre-gl').Map, scene: import('three').Scene, origin: maplibregl.MercatorCoordinate, scale: number) => () => void}
 */
export function earlyBlockRoofs({ eraId, grade = '', water = 'working', ground, onBusy }) {
  return (map, scene, origin, scale) => {
    let disposed = false
    let group
    /** @type {(() => void) | undefined} */
    let fade
    onBusy?.(true)
    loadEarlyBlocks(eraId).then(async blocks => {
      if (disposed || !blocks) return
      // Built in slices, so the page answers while the houses go up and a change of edition stops the work.
      const steps = earlyBlockRoofSteps(blocks, origin, scale, grade, { water, ground })
      let from = performance.now()
      let step = steps.next()
      while (!step.done) {
        // A hidden page keeps going: its timers run once a second at most.
        if (performance.now() - from >= slice && !globalThis.document?.hidden) {
          await new Promise(resolve => setTimeout(resolve))
          if (disposed) return
          from = performance.now()
        }
        step = steps.next()
      }
      group = step.value
      const shadow = group.getObjectByName('early-block-shadow')
      if (shadow instanceof Mesh) {
        // The shadows fade in with the zoom, as the map's own do.
        fade = () => {
          shadow.material.opacity = shadowOpacity * shadowFade(map.getZoom())
          shadow.visible = shadow.material.opacity > 0
        }
        fade()
        map.on('zoom', fade)
      }
      scene.add(group)
      map.triggerRepaint()
    }).catch(error => console.error(error)).finally(() => { if (!disposed) onBusy?.(false) })
    return () => {
      disposed = true
      if (fade) map.off('zoom', fade)
      if (!group) return
      scene.remove(group)
      group.traverse(part => {
        if (part instanceof Mesh || part instanceof LineSegments) {
          part.geometry.dispose()
          part.material.map?.dispose()
          part.material.dispose()
        }
      })
    }
  }
}
