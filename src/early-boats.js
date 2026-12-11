// Low meshes for the conjectural boats, ships and fences of c. 700 and c. 840: an open hull on the water, a mast
// with its yard across for a ship, and thin upright strips for reed fish fences and the fences round gardens and pens.
// early-block-roofs.js merges them with the roofs, so each triangle still names its record. All sizes are in local
// east/north metres, heights in metres above the water or the ground.

/** The mean of some points. */
export const centroid = (/** @type {number[][]} */ points) => [0, 1].map(axis => points.reduce((sum, point) => sum + point[axis], 0) / points.length)

/**
 * An open hull: its sides from the waterline up to the gunwale, narrowing below, and a floor inside.
 * @param {number[][]} outline The gunwale outline, counter-clockwise and open, bow first and stern halfway round.
 * @param {number} freeboard Height of the gunwale above the water.
 * @param {number} [base] Height of the water.
 * @returns {{hull: number[], lines: number[]}} Flat xyz triangles, and the gunwale as segments.
 */
export function hullTriangles(outline, freeboard, base = 0) {
  const [cx, cy] = centroid(outline)
  const toward = (/** @type {number[]} */ [x, y], /** @type {number} */ share, /** @type {number} */ z) => [x + (cx - x) * share, y + (cy - y) * share, z]
  const rim = outline.map(point => toward(point, 0, base + freeboard))
  const waterline = outline.map(point => toward(point, 0.15, base))
  const floor = outline.map(point => toward(point, 0.2, base + freeboard * 0.35))
  const hull = []
  const quad = (a, b, c, d) => hull.push(...a, ...b, ...c, ...a, ...c, ...d)
  for (let i = 0; i < outline.length; i++) {
    const j = (i + 1) % outline.length
    quad(waterline[i], waterline[j], rim[j], rim[i])
    quad(rim[i], rim[j], floor[j], floor[i])
  }
  for (let i = 1; i < floor.length - 1; i++) hull.push(...floor[0], ...floor[i], ...floor[i + 1])
  const lines = rim.flatMap((point, i) => [...point, ...rim[(i + 1) % rim.length]])
  return { hull, lines }
}

/** The four sides of a square post or spar between two points. @param {number[]} from @param {number[]} to @param {number} size */
export function spar(from, to, size) {
  const axis = to.map((value, i) => value - from[i])
  const length = Math.hypot(...axis)
  const a = axis.map(value => value / length)
  const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
  const side = cross(a, Math.abs(a[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])
  const p = side.map(value => value / Math.hypot(...side))
  const q = cross(a, p)
  const corner = ([s, t]) => p.map((value, i) => (value * s + q[i] * t) * size / 2)
  const ring = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(corner)
  const out = []
  for (let k = 0; k < 4; k++) {
    const [r0, r1] = [ring[k], ring[(k + 1) % 4]]
    const at = (point, offset) => point.map((value, i) => value + offset[i])
    out.push(...at(from, r0), ...at(from, r1), ...at(to, r1), ...at(from, r0), ...at(to, r1), ...at(to, r0))
  }
  return out
}

/**
 * A ship's mast amidships, from its floor to `mast` above the water, and a yard across the hull at 85% of that height,
 * 0.6 of the hull's length: the square-sailed ship of the Classe mosaic drawn schematically, with no sail set.
 * @param {number[][]} outline The hull outline as for hullTriangles. @param {number} freeboard @param {number} mast
 * @param {number} [base]
 */
export function rigTriangles(outline, freeboard, mast, base = 0) {
  const [bow, stern] = [outline[0], outline[Math.floor(outline.length / 2)]]
  const [cx, cy] = centroid(outline)
  const length = Math.hypot(bow[0] - stern[0], bow[1] - stern[1])
  const across = [-(bow[1] - stern[1]) / length, (bow[0] - stern[0]) / length]
  const yard = length * 0.3
  const z = base + mast * 0.85
  return [
    ...spar([cx, cy, base + freeboard * 0.35], [cx, cy, base + mast], 0.25),
    ...spar([cx - across[0] * yard, cy - across[1] * yard, z], [cx + across[0] * yard, cy + across[1] * yard, z], 0.15),
  ]
}

/**
 * Upright strips along a line, `height` tall: a reed fence, or the fence round a plot when the line is its closed ring.
 * @param {number[][]} points @param {number | number[]} base The ground under the fence, or the ground under each point.
 * @param {number | number[]} height The height of the fence, or its height at each point.
 */
export function fenceTriangles(points, base, height) {
  const at = (/** @type {number | number[]} */ value, /** @type {number} */ i) => Array.isArray(value) ? value[i] : value
  const out = []
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, ay] = points[i], [bx, by] = points[i + 1]
    const [az, bz] = [at(base, i), at(base, i + 1)]
    const [aTop, bTop] = [az + at(height, i), bz + at(height, i + 1)]
    out.push(ax, ay, az, bx, by, bz, bx, by, bTop, ax, ay, az, bx, by, bTop, ax, ay, aTop)
  }
  return out
}
