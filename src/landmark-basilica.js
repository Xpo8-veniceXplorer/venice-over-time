import { BoxGeometry, LatheGeometry, Vector2 } from 'three'
import { LandmarkGeometry } from './landmark-geometry.js'
import { horse } from './early-ducal.js'

// The Basilica di San Marco from 1500, in the early ducal centre's frame (basilicaAnchor in src/san-marco-models.js):
// x runs east along the axis and y north. The body keeps the mapped tile parts in marble under lead. The model adds
// the five outer domes and the west front's portals, terrace, horses and Gothic crowning.

// Centres and radii of the outer shells from OpenStreetMap ways 138804232 and 397821852 (41 m and 45 m to the top)
// and their drums from way 431003521 (30 m).
const domes = [
  { x: -1.4, y: 2.15, radius: 6.85, top: 41 },
  { x: 17.5, y: 2.85, radius: 6.8, top: 45 },
  { x: 17.35, y: 22.4, radius: 6.2, top: 41 },
  { x: 18.0, y: -17.7, radius: 5.85, top: 41 },
  { x: 35.5, y: 1.9, radius: 7.5, top: 41 },
]
const drumTop = 30
// The west front: its buttresses stand at x = -28.4 and each portal at the back of its own recess, as the mapped
// outline has them; the northern recess is only 1.2 m deep. The terrace over the narthex is at the mapped 13 m.
const front = -28.4
const terrace = 13
// Each recess value is the westmost point of the recess's back across its door, as the backs are slanted.
const portals = [
  { y: -15.95, width: 5.5, recess: -25.55, depth: 3 }, { y: -8.1, width: 6.2, recess: -25.25, depth: 3 },
  { y: 2.8, width: 9.0, recess: -25.6, depth: 3 }, { y: 13.45, width: 6.1, recess: -25.8, depth: 3 },
  { y: 21.1, width: 4.6, recess: -25.95, depth: 1.2 },
]
// Pinnacles stand between the upper arches and at both ends.
const pinnacles = [-21.2, -12.0, -2.65, 8.1, 17.3, 26.9]
const upperSpring = 19
// The upper storey's face stands 3.2 m behind the terrace's edge, where the horses stand.
const upper = front + 3.2

/** A profile in the (y, z) plane, extruded along x and centred at x. */
function face(g, points, x, depth, tone, upperTone = tone) {
  g.profile(points, -x, depth, tone, upperTone, Math.PI / 2)
}

const arc = (centre, spring, radius, from, to, steps) => Array.from({ length: steps + 1 }, (_, i) => {
  const angle = from + (to - from) * i / steps
  return [centre + radius * Math.cos(angle), spring + radius * Math.sin(angle)]
})

/** A round-headed opening from the ground or a sill. */
const roundHeaded = (centre, base, spring, half, steps) => [[centre - half, base], [centre + half, base],
  ...arc(centre, spring, half, 0, Math.PI, steps)]
/** A band between two round arches, as for an archivolt. */
const band = (centre, spring, inner, outer, steps) => [...arc(centre, spring, outer, 0, Math.PI, steps),
  ...arc(centre, spring, inner, Math.PI, 0, steps)]

function dome(g, { x, y, radius, top }, overview) {
  const sides = overview ? 12 : 32
  const shellTop = top - 2.6
  g.round(x, y, 24.5, radius * 0.97, radius * 0.97, drumTop - 24.5, 'lead', sides)
  if (!overview) {
    // A ring of small arched windows round each drum.
    for (let i = 0; i < 16; i++) {
      const angle = i * Math.PI / 8
      const window = new BoxGeometry(0.12, 0.9, 1.7).rotateZ(angle)
        .translate(x + Math.cos(angle) * radius * 0.975, y + Math.sin(angle) * radius * 0.975, 28.2)
      g.add(window, 'ink')
    }
  }
  // The raised lead shell, a little wider than its drum, after the c. 1346 model's profile.
  const rise = shellTop - drumTop
  const profile = [[1, 0], [1.04, .16], [1.01, .37], [.87, .60], [.64, .80], [.36, .93], [.12, 1]]
  const shell = new LatheGeometry(profile.map(([r, z]) => new Vector2(r * radius, z * rise)), sides)
  g.add(shell.rotateX(Math.PI / 2).translate(x, y, drumTop), 'lead')
  // Lantern, cap and cross.
  g.round(x, y, shellTop - 0.2, 0.85, 0.85, 1.9, 'lead', overview ? 8 : 12)
  g.dome(x, y, shellTop + 1.7, 1.05, top - shellTop - 1.7)
  g.box(x, y, top, 0.16, 0.16, 1.9, 'gilt')
  g.box(x, y, top + 1.25, 0.16, 1.0, 0.16, 'gilt')
}

function portal(g, { y, width, recess, depth }, overview) {
  const steps = overview ? 6 : 14
  const central = width > 8
  const half = width / 2
  const spring = central ? 7.2 : 6.4
  // Door and the mosaic lunette over it.
  const door = half * 0.5
  face(g, roundHeaded(y, 0, 5.0 - door * 0.4, door, steps), recess - 0.05, 0.1, 'ink')
  face(g, [[y - half + 0.5, spring], [y + half - 0.5, spring], ...arc(y, spring, half - 0.5, 0, Math.PI, steps)],
    recess - 0.08, 0.1, 'gilt')
  // Stepped archivolts, each a little further out.
  for (const [inner, outer, x] of [[half - 0.5, half - 0.1, recess - 0.3], [half - 0.1, half + 0.3, recess - Math.min(1.2, depth - 0.3)]]) {
    face(g, band(y, spring, inner, outer, steps), x, 0.6, 'trim')
  }
  // Clusters of marble columns in the jambs, as many as the recess holds.
  for (const side of [-1, 1]) {
    for (const [offset, back] of [[half - 0.35, 0.5], [half - 0.1, 1.4], [half + 0.1, 2.3]]) {
      if (back < depth) g.round(recess - back, y + side * offset, 0, 0.2, 0.18, spring, 'trim', 8)
    }
  }
}

/** An ogee crown over an upper arch: the arch's extrados below, a curve that turns up to a point above. */
function ogee(g, centre, radius, apex, steps) {
  const outer = radius + 0.5
  const shoulder = arc(centre, upperSpring, outer, Math.PI, Math.PI * 2 / 3, steps / 2)
  const [sx, sz] = shoulder.at(-1)
  const left = [...shoulder]
  for (let i = 1; i <= steps; i++) {
    const s = i / steps
    left.push([sx + (centre - sx) * s, sz + (apex - sz) * s * s])
  }
  const right = left.slice(0, -1).reverse().map(([u, z]) => [2 * centre - u, z])
  face(g, [...left, ...right, ...arc(centre, upperSpring, radius, 0, Math.PI, steps)], upper - 0.2, 0.4, 'trim')
  g.box(upper - 0.2, centre, apex - 0.2, 0.6, 0.6, 1.9, 'trim')
}

function westFront(g, overview) {
  const steps = overview ? 6 : 14
  for (const item of portals) portal(g, item, overview)
  // The terrace's balustrade and the four horses over the central portal.
  g.box(front - 0.1, 2.85, terrace - 0.1, 0.35, 48.1, 1.2, 'trim')
  for (const offset of [-2.4, -0.8, 0.8, 2.4]) horse(g, 2.8 + offset, front + 1.6, terrace + 0.9, terrace)
  // The upper storey: a marble screen with five round arches, raised on the terrace and set back from its edge.
  const lunettes = pinnacles.slice(0, -1).map((left, i) => {
    const right = pinnacles[i + 1]
    return { centre: (left + right) / 2, radius: (right - left) / 2 - 0.7 }
  })
  const outline = [[pinnacles[0], terrace], [pinnacles.at(-1), terrace]]
  for (const { centre, radius } of [...lunettes].reverse()) {
    outline.push([centre + radius, upperSpring], ...arc(centre, upperSpring, radius, 0, Math.PI, steps).slice(1, -1),
      [centre - radius, upperSpring])
  }
  face(g, outline, upper + 0.5, 1.0, 'stone')
  for (const [i, { centre, radius }] of lunettes.entries()) {
    const central = i === 2
    // The side lunettes carry mosaics; the central one is the great window behind the horses.
    face(g, roundHeaded(centre, terrace + 2.0, upperSpring, radius - 0.15, steps), upper - 0.05, 0.1, central ? 'ink' : 'gilt')
    face(g, band(centre, upperSpring, radius, radius + 0.45, steps), upper - 0.15, 0.3, 'trim')
    ogee(g, centre, radius + 0.45, upperSpring + radius + (central ? 5.2 : 4.0), steps)
    // A lead barrel roof runs back from each arch to the domed body.
    face(g, [[centre - radius, terrace], [centre + radius, terrace], ...arc(centre, upperSpring, radius, 0, Math.PI, steps)],
      (upper + 1 - 16.5) / 2, -16.5 - upper - 1, 'stone', 'lead')
  }
  for (const [i, y] of pinnacles.entries()) {
    const end = i === 0 || i === pinnacles.length - 1
    const top = end ? 26.5 : 25.2
    g.box(upper - 0.3, y, terrace, 1.3, 1.3, top - terrace, 'trim')
    if (!overview) g.box(upper - 0.97, y, 20.2, 0.05, 0.7, 2.2, 'ink')
    g.round(upper - 0.3, y, top, 0.85, 0.05, 3.6, 'trim', 4)
  }
}

/** @param {boolean} overview */
export function basilica(overview = false) {
  const g = new LandmarkGeometry(overview)
  for (const item of domes) dome(g, item, overview)
  westFront(g, overview)
  return g.finish('Basilica di San Marco, outer domes and west front')
}
