// Low meshes for the conjectural boats, ships and fences of c. 700 to c. 1160: an open hull on the water, a mast
// with its yard raked fore and aft for a ship, and thin upright strips for reed fish fences and the fences
// round gardens and pens. early-block-roofs.js merges them with the roofs, so each triangle still names its record. All
// sizes are in local east/north metres, heights in metres above the water or the ground.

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
 * A ship's mast near amidships, on the mean of the outline's corners and so a little forward of the middle in a hull with a
 * fuller bow (hullOutline in early-settlement-water.js), from its floor to `mast` above the water, and a yard slung by its middle at 85% of that
 * height, with no sail set. A lateen's yard is as long as the hull and lies fore and aft against the mast's starboard
 * side, its fore end low and its peak high aft (research/notes/early/gaps-lagoon-medieval-sites.md). Its type and length
 * are grade C by comparison: late-antique pictures show a yard roughly as long as the vessel or slightly longer
 * (Whitewright 2009, https://doi.org/10.1111/j.1095-9270.2008.00213.x). Its height and 45° rake are drawing values (D).
 * @param {number[][]} outline The hull outline as for hullTriangles. @param {number} freeboard @param {number} mast
 * @param {number} [base]
 */
export function rigTriangles(outline, freeboard, mast, base = 0) {
  const [bow, stern] = [outline[0], outline[Math.floor(outline.length / 2)]]
  const [cx, cy] = centroid(outline)
  const length = Math.hypot(bow[0] - stern[0], bow[1] - stern[1])
  const across = [-(bow[1] - stern[1]) / length, (bow[0] - stern[0]) / length]
  const half = length / 2
  const z = base + mast * 0.85
  const [mastSize, yardSize] = [0.25, 0.15]
  const pole = spar([cx, cy, base + freeboard * 0.35], [cx, cy, base + mast], mastSize)
  // Half the two thicknesses to starboard, so the yard touches the mast at every heading without running through its middle.
  const aside = (mastSize + yardSize) / 2
  const [x, y] = [cx - across[0] * aside, cy - across[1] * aside]
  const reach = half * Math.SQRT1_2
  const [dx, dy] = [across[1] * reach, -across[0] * reach]
  return [...pole, ...spar([x + dx, y + dy, z - reach], [x - dx, y - dy, z + reach], yardSize)]
}

/**
 * A ship's two side rudders, one on each quarter: a shaft just outside the gunwale, raked aft, and its blade down to the
 * water. The pair is grade C by comparison: Pulak and others, p. 45 (https://doi.org/10.1111/1095-9270.12083), Pryor and
 * Jeffreys, p. 275, and the replica of Yenikapı 12 (https://doi.org/10.4000/archaeonautica.2469). Those of
 * Yenikapı 12 are inferred, not found. The place, size and rake are drawing values (D). The mounting, the tillers and the blade under water are
 * not drawn. Both rudders stay within the hull's length and beam, so the berths are unchanged.
 * @param {number[][]} outline The hull outline as for hullTriangles. @param {number} freeboard @param {number} [base]
 */
export function steeringTriangles(outline, freeboard, base = 0) {
  const middle = Math.floor(outline.length / 2)
  const [bow, stern] = [outline[0], outline[middle]]
  const length = Math.hypot(bow[0] - stern[0], bow[1] - stern[1])
  const [ux, uy] = [(bow[0] - stern[0]) / length, (bow[1] - stern[1]) / length]
  const [shaft, blade, rake] = [0.15, 0.45, 0.6]
  return [[outline[middle - 1], 1], [outline[middle + 1], -1]].flatMap(([quarter, side]) => {
    // Where the shaft crosses the gunwale, two fifths of the way from the full beam to the stern, clear of the planks.
    const [x, y] = [0, 1].map(axis => quarter[axis] + (stern[axis] - quarter[axis]) * 0.4 + [-uy, ux][axis] * side * shaft)
    const at = (/** @type {number} */ z, along = 0) => {
      const s = (z - freeboard) * rake + along
      return [x + ux * s, y + uy * s, base + z]
    }
    const top = freeboard * 0.5
    const [a, b, c, d] = [at(top, -blade / 2), at(top, blade / 2), at(0, blade / 2), at(0, -blade / 2)]
    return [...spar(at(top), at(freeboard + 0.9), shaft), ...a, ...b, ...c, ...a, ...c, ...d]
  })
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
