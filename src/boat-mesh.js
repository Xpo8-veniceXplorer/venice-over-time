// The shared builder of the boat meshes (src/boat-forms.js and the parts it calls: boat-fittings.js, boat-rigs.js and
// boat-crew.js). Model space is metres: x runs from the stern to the bow, y across to port, z up from the waterline.
// Each face carries a colour, a finish that picks its material, a normal for each corner, and its corners at the end
// of a rowing stroke, so the oars and the rowers can swing between the two poses.
import { Color } from 'three'

/** @typedef {'paint' | 'timber' | 'sail' | 'cloth' | 'skin' | 'lacquer' | 'metal'} Finish */
// Matte finishes draw with the first material, glossy ones with the second.
export const glossy = new Set(['lacquer', 'metal'])

/**
 * The hull's measures that the other parts stand on.
 * @typedef {object} HullFrame
 * @property {number} length
 * @property {number} beam
 * @property {boolean} open Whether the hull is open, with a floor inside, or decked at the gunwale.
 * @property {(t: number) => number} x Model x of the station `t`, from the stern (0) to the bow (1).
 * @property {(t: number, side?: number) => number} half The half-beam at the gunwale at `t`, to port (side 1, the
 *   default) or to starboard (side -1).
 * @property {(t: number) => number} gunwale The gunwale's height above the water at `t`.
 * @property {(t: number) => number} deck The height of the floor or deck a person or a mast stands on at `t`.
 */

/** A colour as linear RGB components. @param {string} hex @returns {number[]} */
export const rgb = hex => new Color(hex).toArray()

/** @param {number[]} a @param {number[]} b @param {number[]} c */
function normalOf(a, b, c) {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
  const length = Math.hypot(...n) || 1
  return n.map(value => value / length)
}

/**
 * Collects the boat's triangles.
 * @returns {{positions: number[], normals: number[], colours: number[], finishes: Finish[], stroke: number[],
 *   animated: boolean, face: (corners: number[][], colour: number[], finish?: Finish,
 *   options?: {normals?: number[][], stroke?: number[][]}) => void}}
 */
export function createBuilder() {
  /** @type {number[]} */ const positions = []
  /** @type {number[]} */ const normals = []
  /** @type {number[]} */ const colours = []
  /** @type {number[]} */ const stroke = []
  /** @type {Finish[]} */ const finishes = []
  const builder = {
    positions, normals, colours, stroke, finishes, animated: false,
    /**
     * A convex polygon, fanned from its first corner and seen from the side its corners turn counter-clockwise.
     * Emit the corners reversed as well for a face seen from both sides, such as a sail.
     * @param {number[][]} corners @param {number[]} colour @param {Finish} [finish]
     * @param {{normals?: number[][], stroke?: number[][]}} [options] A normal for each corner, for a smooth surface,
     *   and the corners at the end of a rowing stroke, for a part that swings.
     */
    face(corners, colour, finish = 'paint', options = {}) {
      if (options.stroke) builder.animated = true
      for (let k = 1; k < corners.length - 1; k++) {
        const corner = [0, k, k + 1]
        const flat = options.normals ? undefined : normalOf(corners[0], corners[k], corners[k + 1])
        for (const i of corner) {
          positions.push(...corners[i])
          normals.push(...(options.normals?.[i] ?? flat))
          colours.push(...colour)
          stroke.push(...(options.stroke?.[i] ?? corners[i]))
        }
        finishes.push(finish)
      }
    },
  }
  return builder
}

/** @typedef {ReturnType<typeof createBuilder>} Builder */

/** A box between two opposite corners, open at the bottom. @param {Builder} builder @param {number[]} low @param {number[]} high @param {number[]} colour @param {Finish} [finish] */
export function box(builder, [x0, y0, z0], [x1, y1, z1], colour, finish) {
  builder.face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], colour, finish)
  builder.face([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], colour, finish)
  builder.face([[x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1]], colour, finish)
  builder.face([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], colour, finish)
  builder.face([[x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1]], colour, finish)
}

/**
 * A round rod between two points, tapering from `radius` to `endRadius`, with smooth sides and open ends.
 * @param {Builder} builder @param {number[]} from @param {number[]} to @param {number} radius @param {number[]} colour
 * @param {{endRadius?: number, sides?: number, finish?: Finish, strokeFrom?: number[], strokeTo?: number[]}} [options]
 *   The rod's ends at the end of a rowing stroke, for an oar.
 */
export function rod(builder, from, to, radius, colour, { endRadius = radius, sides = 6, finish = 'timber', strokeFrom, strokeTo } = {}) {
  const frame = (/** @type {number[]} */ a, /** @type {number[]} */ b) => {
    const axis = b.map((value, i) => value - a[i])
    const length = Math.hypot(...axis) || 1
    const unit = axis.map(value => value / length)
    const cross = (/** @type {number[]} */ u, /** @type {number[]} */ v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
    const side = cross(unit, Math.abs(unit[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])
    const p = side.map(value => value / Math.hypot(...side))
    const q = cross(unit, p)
    return Array.from({ length: sides }, (_, k) => {
      const angle = 2 * Math.PI * k / sides
      return p.map((value, i) => value * Math.cos(angle) + q[i] * Math.sin(angle))
    })
  }
  const ring = frame(from, to)
  const strokeRing = strokeFrom && strokeTo ? frame(strokeFrom, strokeTo) : undefined
  const at = (/** @type {number[]} */ point, /** @type {number[]} */ direction, /** @type {number} */ r) => point.map((value, i) => value + direction[i] * r)
  for (let k = 0; k < sides; k++) {
    const l = (k + 1) % sides
    const corners = [at(from, ring[k], radius), at(from, ring[l], radius), at(to, ring[l], endRadius), at(to, ring[k], endRadius)]
    const normals = [ring[k], ring[l], ring[l], ring[k]]
    const stroke = strokeRing && strokeFrom && strokeTo ? [at(strokeFrom, strokeRing[k], radius), at(strokeFrom, strokeRing[l], radius),
      at(strokeTo, strokeRing[l], endRadius), at(strokeTo, strokeRing[k], endRadius)] : undefined
    builder.face(corners, colour, finish, { normals, stroke })
  }
}
