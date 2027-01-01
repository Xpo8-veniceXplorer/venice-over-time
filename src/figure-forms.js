// Low meshes for the people at work: a body in one of a few working poses, dressed in a long skirt or in hose, with the
// thing the work needs, such as a yoke and two buckets, a sack, a hand cart or a long-handled tool. A person is about
// eight pixels tall at zoom 18 and about 64 at zoom 21, the closest the early maps go, so the pose, the hands and the
// load carry the work, not the face or the cut of the clothes. Sizes come from the activity's form in
// research/data/people/<edition>.json. Model space is metres: x to the figure's right, y ahead of it, z up from the
// ground.
import { BufferGeometry, Color, Float32BufferAttribute } from 'three'

/** @typedef {'stand' | 'walk' | 'yoke' | 'sack' | 'kneel' | 'hoe' | 'staff' | 'basket' | 'cart' | 'broom' | 'offer' | 'lower' | 'gather' | 'chisel' | 'brush'} Pose */
/**
 * @typedef {object} FigureForm
 * @property {Pose} pose
 * @property {number} heightM The standing height, from the soles to the top of the head.
 * @property {'skirt' | 'hose'} dress A skirt to the ankles, or hose or trousers.
 * @property {number} [coatShare] How far a tunic or coat reaches down the legs, as a share of their length.
 * @property {number} [hoeWidthM] Cutting width of the early garden hoe, in metres.
 * @property {boolean} [hat]
 * @property {string[]} [dressTones] Alternate colours for the top of a pedestrian’s outfit.
 * @property {{skin: string, hair: string, top: string, bottom: string, prop?: string, load?: string}} colours
 */

/** The poses and how far the body leans forward at the hips in each, in degrees. */
export const poses = {
  stand: { lean: 4 },
  walk: { lean: 4 },
  yoke: { lean: 3 },
  sack: { lean: 28 },
  kneel: { lean: 18, bend: 10 },
  hoe: { lean: 40, bend: -18 },
  staff: { lean: 2, bend: 10 },
  basket: { lean: 6, bend: 23 },
  cart: { lean: 16 },
  broom: { lean: 22 },
  // Half the grip in metres, so neighbours of different heights can take the same load.
  offer: { lean: 10, bend: 7, grip: 0.26 },
  lower: { lean: 45, bend: 31, grip: 0.25 },
  gather: { lean: 58, bend: -20, grip: 0.16 },
  // One knee down at a block: a mallet raised at 0 and on the chisel at 1, or a brush drawn across the top.
  chisel: { lean: 26, bend: 4 },
  brush: { lean: 30, bend: 4 },
}

export const walkingPoseTypes = ['walk', 'sack', 'yoke', 'cart']

const radians = Math.PI / 180

/**
 * Midpoint between the palms in local metres, before the figure's bearing and placement.
 * From -1 to 1, offer reaches out level, lower sets a bale down and gather draws cuttings up and in.
 * @param {FigureForm} form @param {number} [motion] @returns {[number, number, number]}
 */
export function workHands(form, motion = 0) {
  switch (form.pose) {
    case 'offer': return [0, 0.54 + 0.15 * motion, 1]
    // At ground contact the grips clear the bale's bottom rope and the bundle's lowest stems.
    case 'lower': return [0, 0.49 + 0.07 * motion, 0.523 - 0.377 * motion]
    case 'gather': return [0, 0.5 - 0.11 * motion, 0.34 + 0.23 * motion]
    default: throw new Error(`No shared load for ${form.pose}`)
  }
}

/**
 * A figure's triangles in metres, with a colour for each vertex.
 * @param {FigureForm} form
 * @param {number} [motion] One stride or shared-load stroke either side of rest, or a tool stroke from rest to 1.
 * @param {boolean} [alternate] A second morph for releasing the handles or walking with the bale.
 * @returns {{positions: number[], colours: number[]}}
 */
export function figureTriangles(form, motion = 0, alternate = false) {
  const pose = poses[form.pose]
  const working = 'grip' in pose
  // The base of a signed morph lies halfway between the two postures.
  if (working && Math.abs(motion) < 1) {
    const start = figureTriangles(form, -1, alternate)
    const end = figureTriangles(form, 1, alternate)
    const positions = start.positions.map((value, i) => value + (end.positions[i] - value) * (motion + 1) / 2)
    return { positions, colours: start.colours }
  }
  const H = form.heightM
  const positions = []
  const colours = []
  const rgb = (/** @type {string} */ hex) => new Color(hex).toArray()
  const { skin, hair, top, bottom } = form.colours
  const prop = form.colours.prop ?? '#6b5233'
  const load = form.colours.load ?? '#b9a27c'
  const lean = (pose.lean + ('bend' in pose ? pose.bend * motion : 0)) * radians
  const kneeling = ['kneel', 'chisel', 'brush'].includes(form.pose)
  // Joint heights as shares of the standing height. A kneeling figure's hips drop to its knees.
  const squat = form.pose === 'lower' ? 0.08 + 0.08 * motion : form.pose === 'gather' ? 0.15 - 0.07 * motion : 0
  const hipZ = (kneeling ? 0.3 : 0.52 - squat) * H
  /** Tip a point forward about the hips by the pose's lean. @param {number[]} p */
  const tip = ([x, y, z]) => {
    const dz = z - hipZ
    // Keep the chest and head thick even when the back is nearly horizontal.
    if (working) return [x, y * Math.cos(lean) + dz * Math.sin(lean), hipZ + dz * Math.cos(lean) - y * Math.sin(lean)]
    return [x, y + dz * Math.sin(lean), hipZ + dz * Math.cos(lean)]
  }
  const push = (/** @type {number[][]} */ points, /** @type {number[]} */ colour) => {
    for (const point of points) {
      positions.push(...point)
      colours.push(...colour)
    }
  }
  /** A box between two corner heights, `w` wide and `d` deep, centred on (x, y), its corners mapped by `at`. */
  const box = (x, y, z0, z1, w, d, colour, at = (/** @type {number[]} */ p) => p) =>
    frustum(x, y, z0, z1, w, d, w, d, colour, at)
  /** A tapered box from a w0 × d0 base at z0 to a w1 × d1 top at z1. */
  function frustum(x, y, z0, z1, w0, d0, w1, d1, colour, at = (/** @type {number[]} */ p) => p) {
    const ring = (z, w, d) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => at([x + sx * w / 2, y + sy * d / 2, z]))
    const [b, t] = [ring(z0, w0, d0), ring(z1, w1, d1)]
    const c = rgb(colour)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      push([b[i], b[j], t[j], b[i], t[j], t[i]], c)
    }
    push([t[0], t[1], t[2], t[0], t[2], t[3], b[0], b[2], b[1], b[0], b[3], b[2]], c)
  }
  /** A square limb of side `size` between two points. */
  function limb(/** @type {number[]} */ from, /** @type {number[]} */ to, size, colour, stride = 0) {
    const axis = to.map((value, i) => value - from[i])
    const length = Math.hypot(...axis) || 1
    const a = axis.map(value => value / length)
    const cross = (/** @type {number[]} */ u, /** @type {number[]} */ v) =>
      [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
    // Keep the same ring corners through a bend from horizontal to vertical.
    const side = cross(a, !working && Math.abs(a[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])
    const p = side.map(value => value / Math.hypot(...side))
    const q = cross(a, p)
    const corner = ([s, t]) => p.map((value, i) => (value * s + q[i] * t) * size / 2)
    const ring = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(corner)
    // Slide the ankle ring straight ahead so both extremes of the stride keep the sole level.
    if (stride) to = [to[0], to[1] + stride, to[2]]
    const c = rgb(colour)
    const at = (/** @type {number[]} */ point, /** @type {number[]} */ offset) => point.map((value, i) => value + offset[i])
    for (let k = 0; k < 4; k++) {
      const [r0, r1] = [ring[k], ring[(k + 1) % 4]]
      push([at(from, r0), at(from, r1), at(to, r1), at(from, r0), at(to, r1), at(to, r0)], c)
    }
  }

  // Legs and the skirt, below the hips.
  const legGap = 0.055 * H
  const legSize = 0.075 * H
  if (kneeling) {
    // One knee on the ground, the other foot planted ahead.
    for (const [side, ahead] of [[-1, 0], [1, 0.24 * H]]) {
      const knee = [side * legGap, ahead + 0.04 * H, ahead ? 0.26 * H : 0.04 * H]
      limb([side * legGap, 0, hipZ], knee, legSize, bottom)
      // Close up, the sole and the shin rest on the ground.
      const ankle = form.pose === 'kneel' ? 0.03 : ahead ? 0.006 : 0.034
      limb(knee, [side * legGap, ahead ? ahead : -0.24 * H, ankle * H], legSize * 0.9, bottom)
    }
  } else if (form.dress === 'skirt') {
    const hem = form.pose === 'yoke' ? motion * 0.08 : 0
    frustum(0, 0, 0, hipZ + 0.04 * H, 0.3 * H, 0.22 * H, 0.2 * H, 0.13 * H, bottom,
      ([x, y, z]) => [z ? x : x + hem, y, z])
  } else if (working) {
    // A step moves the knees half as far as the feet. During the lift both soles stay planted.
    const ahead = Math.sqrt((0.52 * H) ** 2 - hipZ ** 2) / 2
    for (const side of [-1, 1]) {
      const x = side * legGap
      const step = alternate && form.pose === 'lower' ? side * 0.24 : 0
      limb([x, 0, hipZ], [x, 0, hipZ / 2], legSize, bottom, ahead + step / 2)
      limb([x, step, 0], [x, step, hipZ / 2], legSize, bottom, ahead - step / 2)
    }
  } else {
    const stride = walkingPoseTypes.includes(form.pose) ? motion * 0.24 : 0
    for (const side of [-1, 1]) limb([side * legGap, 0, hipZ], [side * legGap * 1.15, 0, 0], legSize, bottom, side * stride)
  }
  // The tunic or coat over the legs, and the torso, tipped forward with the head and arms.
  const coat = form.dress === 'hose' ? (form.coatShare ?? 0.25) * hipZ : 0
  const shoulderZ = hipZ + 0.3 * H
  if (coat) frustum(0, 0, hipZ - coat, hipZ + 0.02 * H, 0.27 * H, 0.17 * H, 0.23 * H, 0.14 * H, top, working ? undefined : tip)
  frustum(0, 0, hipZ, shoulderZ, 0.21 * H, 0.13 * H, 0.25 * H, 0.14 * H, top, tip)
  // The head rises 0.14 of the height above the neck, so it reaches the full height standing and drops with the body.
  const headZ = shoulderZ + 0.04 * H
  const crown = headZ + 0.14 * H
  box(0, 0, headZ, crown - (form.hat ? 0.03 * H : 0), 0.1 * H, 0.115 * H, skin, tip)
  box(0, -0.012 * H, crown - 0.045 * H, crown - (form.hat ? 0.03 * H : 0), 0.108 * H, 0.1 * H, hair, tip)
  if (form.hat) box(0, 0, crown - 0.035 * H, crown, 0.17 * H, 0.17 * H, hair, tip)

  // The arms, the tool and the load for each pose. Shoulders and hands are given upright, then tipped with the body.
  const shoulder = (/** @type {number} */ side) => tip([side * 0.13 * H, 0, shoulderZ - 0.02 * H])
  const armSize = 0.055 * H
  const arms = (/** @type {number[]} */ left, /** @type {number[]} */ right, upright = true) => {
    limb(shoulder(-1), upright ? tip(left) : left, armSize, top)
    limb(shoulder(1), upright ? tip(right) : right, armSize, top)
  }
  /** An arm to a palm in its final place. @param {number} side @param {number[]} palm */
  const reachTo = (side, [x, y, z]) => {
    const start = shoulder(side)
    const dy = y - start[1]
    const dz = z - start[2]
    // Bend the elbow back and down, straightening as the load moves out of reach.
    const span = Math.hypot(dy, dz)
    const bend = Math.sqrt(Math.max(0, (0.18 * H) ** 2 - (span / 2) ** 2)) / span
    const elbow = [start[0], y - dy / 2 + dz * bend, z - dz / 2 - dy * bend]
    limb(start, elbow, armSize, top)
    limb(elbow, [x, y, z], armSize, top)
    box(x, y, z - 0.04, z + 0.04, 0.08, 0.08, skin)
  }
  // A block just beyond the planted knee, for the two masons at their own stones.
  const stoneTop = 0.42
  const stone = () => box(0, 0.715, 0, stoneTop, 0.6, 0.34, load)
  switch (form.pose) {
    case 'offer':
    case 'lower':
    case 'gather': {
      const [, y, z] = alternate && form.pose === 'offer' ? [0, 0.08, hipZ] : workHands(form, motion)
      for (const side of [-1, 1]) reachTo(side, [side * poses[form.pose].grip, y, z])
      break
    }
    case 'walk': {
      // Swing each arm against the stride of the leg below it.
      const swing = motion * 0.17
      for (const side of [-1, 1]) limb(shoulder(side), [side * 0.15 * H, 0, hipZ], armSize, top, -side * swing)
      break
    }
    case 'yoke': {
      // A bigolo across the shoulders, a bucket hanging from each end on its hook.
      const yokeZ = shoulderZ + 0.015 * H
      const half = 0.62
      limb([-half, 0, yokeZ], [half, 0, yokeZ], 0.045, prop)
      arms([-0.24 * H, 0.02 * H, yokeZ], [0.24 * H, 0.02 * H, yokeZ])
      for (const side of [-1, 1]) {
        limb([side * (half - 0.04), 0, yokeZ], [side * (half - 0.04), 0, 0.92], 0.015, prop)
        frustum(side * (half - 0.04), 0, 0.58, 0.92, 0.24, 0.24, 0.3, 0.3, load)
      }
      break
    }
    case 'sack': {
      // A bale or sack across the bent back, held at the shoulder.
      box(0, -0.12 * H, shoulderZ - 0.05 * H, shoulderZ + 0.2 * H, 0.42, 0.34, load, tip)
      arms([-0.17 * H, -0.02 * H, shoulderZ + 0.08 * H], [0.17 * H, -0.02 * H, shoulderZ + 0.08 * H])
      break
    }
    case 'kneel': {
      // A block of stone on the ground ahead, worked with a mallet and chisel.
      box(0, 0.62, 0, 0.42, 0.7, 0.5, load)
      const hand = hipZ + (0.18 - 0.09 * motion) * H
      arms([-0.06 * H, 0.33 * H, hipZ + 0.1 * H], [0.06 * H, 0.3 * H, hand])
      limb(tip([0.06 * H, 0.3 * H, hand]), tip([0.06 * H, 0.3 * H, hand + 0.12 * H]), 0.06, prop)
      break
    }
    case 'chisel': {
      // The left hand holds the chisel upright on the stone. The right brings the mallet down onto its head.
      stone()
      const [x, y, head] = [-0.06, 0.6, stoneTop + 0.22]
      frustum(x, y, stoneTop, head, 0.012, 0.03, 0.028, 0.028, prop)
      reachTo(-1, [x, y, stoneTop + 0.13])
      const face = head + 0.22 * (1 - motion)
      const palm = [0.14, 0.52 + 0.06 * motion, head + 0.05 + 0.18 * (1 - motion)]
      box(x, y, face, face + 0.1, 0.12, 0.1, prop)
      limb([x, y, face + 0.05], palm, 0.03, prop)
      reachTo(1, palm)
      break
    }
    case 'brush': {
      // The left hand steadies the stone while the right draws the bristles across its top.
      stone()
      const x = 0.22 * (1 - motion)
      frustum(x, 0.7, stoneTop, stoneTop + 0.05, 0.1, 0.06, 0.08, 0.04, hair)
      limb([x, 0.7, stoneTop + 0.05], [x, 0.6, stoneTop + 0.13], 0.03, prop)
      reachTo(1, [x, 0.6, stoneTop + 0.13])
      reachTo(-1, [-0.22, 0.6, stoneTop + 0.04])
      break
    }
    case 'hoe': {
      if (!form.hoeWidthM) {
        // Later island growers keep their broad, long-handled tool.
        const hands = [tip([-0.05 * H, 0.22 * H, hipZ + 0.06 * H]), tip([0.05 * H, 0.18 * H, hipZ + 0.18 * H])]
        arms(hands[0], hands[1], false)
        const blade = [0, 0.95 * H * 0.75, 0.03 + motion * 0.2]
        limb(hands[1], blade, 0.035, prop)
        box(blade[0], blade[1], blade[2] - 0.03, blade[2] + 0.03, 0.32, 0.08, prop)
        break
      }
      // A blade about as wide as the Belmonte hoe, thinning towards the cutting edge.
      // Keep both palms on the shaft as the gardener lifts it clear of the bed.
      const edge = motion * 0.2
      const socket = [0, 0.735 * H, edge + 0.13]
      const grip = tip([0, 0.25 * H, hipZ + 0.135 * H])
      const along = share => grip.map((v, i) => v + (socket[i] - v) * share)
      reachTo(1, grip)
      reachTo(-1, along(0.22))
      limb(along(-0.12), socket, 0.035, prop)
      frustum(0, socket[1], edge, socket[2], form.hoeWidthM, 0.008, 0.05, 0.028, '#554e44',
        ([x, y, z]) => [x, y - (socket[2] - z) * 0.5, z])
      break
    }
    case 'staff': {
      // A herder's staff, planted beside the figure.
      arms([-0.15 * H, 0.03 * H, hipZ - 0.04 * H], [0.2 * H, (0.08 - 0.02 * motion) * H, hipZ + 0.12 * H])
      limb([0.21 * H, 0.1 * H, 0], [0.21 * H, 0.1 * H, H * 1.02], 0.035, prop)
      break
    }
    case 'basket': {
      // A broad basket or tub of goods on the ground in front, the seller's hands at it.
      frustum(0, 0.45, 0, 0.32, 0.42, 0.42, 0.56, 0.56, prop)
      box(0, 0.45, 0.32, 0.38, 0.5, 0.5, load)
      const hand = hipZ - motion * 0.25
      const ahead = (0.16 + motion * 0.13) * H
      arms([-0.12 * H, ahead, hand], [0.12 * H, ahead, hand])
      break
    }
    case 'cart': {
      // A two-wheeled hand cart ahead, pushed by its handles.
      const front = 0.45
      box(0, front + 0.55, 0.28, 0.42, 0.62, 1.1, prop)
      box(0, front + 0.55, 0.42, 0.95, 0.56, 0.95, load)
      for (const side of [-1, 1]) {
        box(side * 0.34, front + 0.3, 0, 0.3, 0.05, 0.3, '#2b2b2b')
        limb([side * 0.25, front, 0.42], [side * 0.22, 0.28 * H, hipZ + 0.06 * H], 0.03, prop)
      }
      arms([-0.12 * H, 0.27 * H, hipZ + 0.06 * H], [0.12 * H, 0.27 * H, hipZ + 0.06 * H], false)
      break
    }
    case 'broom': {
      // A broom of twigs swept across the paving ahead.
      const hands = [tip([-0.04 * H, 0.2 * H, hipZ + 0.02 * H]), tip([0.04 * H, 0.14 * H, hipZ + 0.18 * H])]
      arms(hands[0], hands[1], false)
      const head = [0.18, 0.7, 0.1]
      limb(hands[1], head, 0.03, prop)
      frustum(head[0], head[1], 0, 0.14, 0.34, 0.14, 0.12, 0.08, load)
      break
    }
    default:
      arms([-0.15 * H, 0.03 * H, hipZ - 0.03 * H], [0.15 * H, 0.03 * H, hipZ - 0.03 * H])
  }
  return { positions, colours }
}

/** How far the figure and its load reach from its centre across the ground, in metres: what keeps it clear of walls,
 * water and other people. @param {FigureForm} form */
export function figureReach(form) {
  const motions = 'grip' in poses[form.pose] ? [-1, 1] : ['chisel', 'brush'].includes(form.pose) ? [0, 1] : [form.pose === 'walk' ? 1 : 0]
  let reach = 0
  for (const motion of motions) {
    const { positions } = figureTriangles(form, motion)
    for (let i = 0; i < positions.length; i += 3) reach = Math.max(reach, Math.hypot(positions[i], positions[i + 1]))
  }
  return Math.ceil(reach * 100) / 100
}

/** The figure as geometry, with vertex colours and normals for flat shading. @param {FigureForm} form */
export function figureGeometry(form, animate = false) {
  const { positions, colours } = figureTriangles(form)
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3))
  if (animate) {
    geometry.morphAttributes.position = [new Float32BufferAttribute(figureTriangles(form, 1).positions, 3)]
    if (form.pose === 'offer' || form.pose === 'lower') {
      geometry.morphAttributes.position.push(new Float32BufferAttribute(figureTriangles(form, 0, true).positions, 3))
    }
  }
  geometry.computeVertexNormals()
  return geometry
}
