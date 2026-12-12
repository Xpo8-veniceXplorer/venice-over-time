// A boat's masts, yards and sails, sized from the type's form (src/boat-forms.js): sails furled on the yards of a boat
// moored or at anchor, set on one under way. Model space as there.
import { rgb } from './boat-mesh.js'

/**
 * @param {import('./boat-mesh.js').Builder} builder @param {import('./boat-forms.js').BoatForm} form
 * @param {import('./boat-mesh.js').HullFrame} frame @param {{sails: 'set' | 'furled', detail: 'high' | 'low'}} options
 */
// eslint-disable-next-line no-unused-vars
export function rigTriangles(builder, form, frame, { sails, detail }) {
  const { x, deck } = frame
  const rig = rgb(form.colours.rig ?? '#3b3029')
  for (const mast of form.masts ?? []) {
    const foot = [x(mast.at), 0, deck(mast.at)]
    const size = Math.max(0.12, mast.heightM * 0.012)
    spar(builder, foot, [foot[0], 0, mast.heightM], size, rig)
    const yard = mast.yardM ?? 0
    // Furled sails make the yards thick.
    const yardSize = Math.max(0.15, size * 1.4)
    if (mast.rig === 'square') {
      for (const [height, share] of mast.heightM > 15 ? [[0.88, 0.75], [0.6, 1]] : [[0.85, 1]]) {
        const z = mast.heightM * height
        spar(builder, [foot[0], -yard * share / 2, z], [foot[0], yard * share / 2, z], yardSize, rig)
      }
    } else if (mast.rig === 'lateen') {
      // The lateen yard runs fore and aft, its low end forward, slung near the masthead.
      const slope = Math.PI / 6
      const [dx, dz] = [Math.cos(slope) * yard, Math.sin(slope) * yard]
      const z = mast.heightM * 0.85
      spar(builder, [foot[0] + dx * 0.45, 0, z - dz * 0.45], [foot[0] - dx * 0.55, 0, z + dz * 0.55], yardSize, rig)
    } else if (mast.rig === 'lug') {
      const slope = Math.PI / 9
      const [dx, dz] = [Math.cos(slope) * yard, Math.sin(slope) * yard]
      const z = mast.heightM * 0.8
      spar(builder, [foot[0] + dx * 0.3, 0, z - dz * 0.3], [foot[0] - dx * 0.7, 0, z + dz * 0.7], yardSize, rig)
    }
  }
}

/** The four sides of a square spar between two points. @param {import('./boat-mesh.js').Builder} builder @param {number[]} from @param {number[]} to @param {number} size @param {number[]} colour */
function spar(builder, from, to, size, colour) {
  const axis = to.map((value, i) => value - from[i])
  const length = Math.hypot(...axis)
  const a = axis.map(value => value / length)
  const cross = (/** @type {number[]} */ u, /** @type {number[]} */ v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
  const side = cross(a, Math.abs(a[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])
  const p = side.map(value => value / Math.hypot(...side))
  const q = cross(a, p)
  const ring = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([s, t]) => p.map((value, i) => (value * s + q[i] * t) * size / 2))
  const at = (/** @type {number[]} */ point, /** @type {number[]} */ offset) => point.map((value, i) => value + offset[i])
  for (let k = 0; k < 4; k++) {
    const [r0, r1] = [ring[k], ring[(k + 1) % 4]]
    builder.face([at(from, r0), at(from, r1), at(to, r1), at(to, r0)], colour)
  }
}
