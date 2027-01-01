// The loads people carry and set down in the early daily-life scenes. The basket names no crop, the bale's contents
// stay unknown, the fish claim no species and the small stone at the palace has no known quarry.
//
// Model space is metres: x across the carrier, y ahead, z up. The origin is midway between the two hands, so a load
// placed at the midpoint of a figure's hands is held by its sides. To rest one on a surface, raise it by its bottom
// offset, `-geometry.boundingBox.min.z`.
//
//           width x  depth y  bottom z  top z   hands at x
//   basket  0.55     0.39     -0.23     0.01    ±0.26, on the bars of the handles
//   fodder  0.54     0.30     -0.11     0.12    ±0.16, either side of the tie
//   bale    0.50     0.34     -0.15     0.16    ±0.25, at mid-height on the ends
//   fish    0.55     0.39     -0.23     0.04    as the basket, with the fish within 0.17 of the middle
//   stone   0.50     0.11     -0.146    0.025   ±0.25, near the tops of the ends
//
// Every part is closed and faces outwards, so a front-sided material with vertex colours draws them, like the figures.
import { BufferGeometry, Color, Float32BufferAttribute } from 'three'

/** @typedef {'basket' | 'fodder' | 'bale' | 'fish' | 'stone'} WorkLoadKind */
/** @typedef {number[]} Point */
/** @typedef {(band: number, side: number) => string} Tone The colour of one face of a loft. */

function createMesh() {
  /** @type {number[]} */
  const positions = []
  /** @type {number[]} */
  const colours = []
  const face = (/** @type {string} */ colour, /** @type {Point[]} */ ...points) => {
    const rgb = new Color(colour).toArray()
    for (const point of points) {
      positions.push(...point)
      colours.push(...rgb)
    }
  }
  /**
   * A skin over a run of rings, each counter-clockwise about the direction of the run, with a fan over each end. The
   * fans are bands -1 and `rings.length - 1`. A looped run joins its last ring to its first instead.
   * @param {Point[][]} rings @param {Tone} tone
   */
  const loft = (rings, tone, looped = false) => {
    const count = rings[0].length
    for (let band = 0; band < rings.length - (looped ? 0 : 1); band++) {
      const [from, to] = [rings[band], rings[(band + 1) % rings.length]]
      for (let i = 0; i < count; i++) {
        const j = (i + 1) % count
        face(tone(band, i), from[i], from[j], to[j], from[i], to[j], to[i])
      }
    }
    if (looped) return
    const [first, last] = [rings[0], rings[rings.length - 1]]
    if (count === 3) {
      face(tone(-1, 0), first[2], first[1], first[0])
      face(tone(rings.length - 1, 0), last[0], last[1], last[2])
      return
    }
    const middle = (/** @type {Point[]} */ ring) => [0, 1, 2].map(k => ring.reduce((sum, point) => sum + point[k], 0) / count)
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % count
      face(tone(-1, i), middle(first), first[j], first[i])
      face(tone(rings.length - 1, i), middle(last), last[i], last[j])
    }
  }
  /**
   * A three-sided cord along a path that lies in the plane across `normal`. On a loop counter-clockwise about `normal`
   * the ridge faces out and the flat side beds into what the cord binds.
   * @param {Point[]} path @param {Point} normal @param {number} size @param {string} colour
   */
  const cord = (path, normal, size, colour, looped = false) => {
    const at = (/** @type {number} */ i) =>
      path[looped ? (i + path.length) % path.length : Math.min(Math.max(i, 0), path.length - 1)]
    loft(path.map((point, i) => {
      const along = at(i + 1).map((value, k) => value - at(i - 1)[k])
      const length = Math.hypot(...along)
      const [x, y, z] = along.map(value => value / length)
      const across = [y * normal[2] - z * normal[1], z * normal[0] - x * normal[2], x * normal[1] - y * normal[0]]
      return [[0, 1], [-1, -0.8], [1, -0.8]].map(([s, t]) =>
        point.map((value, k) => value + (normal[k] * s + across[k] * t) * size / 2))
    }), () => colour, looped)
  }
  return { positions, colours, loft, cord }
}

/** @param {ReturnType<typeof createMesh>} mesh */
function basket({ loft, cord }) {
  const sides = 14
  const rim = -0.055
  const ring = (/** @type {number} */ rx, /** @type {number} */ ry, /** @type {number} */ z, weave = 0) =>
    Array.from({ length: sides }, (_, i) => {
      const angle = i / sides * Math.PI * 2
      const swell = 1 + (i % 2 ? weave : -weave)
      return [Math.cos(angle) * rx * swell, Math.sin(angle) * ry * swell, z]
    })
  // Up the outside, over the rim and down the inside to the floor. The rods pass in and out of the stakes.
  loft([
    ring(0.165, 0.125, -0.23), ring(0.2, 0.152, -0.19, 0.025), ring(0.222, 0.17, -0.145, -0.025),
    ring(0.238, 0.183, -0.1, 0.025), ring(0.245, 0.19, rim), ring(0.155, 0.115, -0.212),
  ], (band, side) => {
    if (band === 4) return side % 2 ? '#7d6038' : '#745932'
    if (band === 5) return '#6a5130'
    return (band + side) % 2 ? '#b08c55' : '#8c6b3d'
  })
  cord(ring(0.247, 0.191, rim), [0, 0, 1], 0.022, '#c09c63', true)
  // A bent-rod handle at each end, leaning out from the rim to a bar at the origin's height.
  const lean = Math.hypot(0.04, 0.055)
  for (const side of [-1, 1]) {
    cord([[-0.085, 0], [-0.05, 0.8], [0, 1], [0.05, 0.8], [0.085, 0]].map(([y, rise]) =>
      [side * (0.22 + 0.04 * rise), y, rim * (1 - rise)]), [0.055 / lean, 0, -side * 0.04 / lean], 0.02, '#8a6838')
  }
}

/** @param {ReturnType<typeof createMesh>} mesh */
function fodder({ loft, cord }) {
  const tones = ['#969a58', '#7c8448', '#aba564', '#878d4e', '#b8ad72']
  const sides = 8
  // Alternate corners stand proud, so the faces run lengthwise like stems.
  const ring = (/** @type {number} */ x, /** @type {number} */ ry, /** @type {number} */ rz, ridge = 0.88) =>
    Array.from({ length: sides }, (_, i) => {
      const angle = i / sides * Math.PI * 2
      const reach = i % 2 ? ridge : 1
      return [x, Math.cos(angle) * ry * reach, Math.sin(angle) * rz * reach]
    })
  loft([ring(-0.18, 0.105, 0.075), ring(-0.11, 0.15, 0.11), ring(0, 0.1, 0.078), ring(0.11, 0.15, 0.11), ring(0.18, 0.105, 0.075)],
    (band, side) => band === -1 || band === 4 ? '#6b713d' : tones[side * 2 % tones.length])
  // Loose stems fan out of both ends to uneven lengths, most of them around the edge. Turning one end half round gives
  // the other.
  const stems = 12
  for (let i = 0; i < stems; i++) {
    const edge = i < 8
    const angle = (edge ? i / 8 + 0.03 : i / 4 + 0.1) * Math.PI * 2
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
    const [y, z] = [cos, sin].map(value => value * (edge ? 1 : 0.4))
    const tip = [0.27 - (i * 5 % 7) * 0.009, y * 0.132, z * 0.092]
    for (const end of [-1, 1]) {
      // Each stem is a tapering three-sided blade, broad across the bundle and thin through it.
      const blade = (/** @type {Point} */ [x, cy, cz], /** @type {number} */ half) =>
        [[0, 1], [-1, -0.6], [1, -0.6]].map(([s, t]) => {
          const [across, through] = [s * half, t * half * 0.6]
          return [end * x, end * (cy + cos * through + sin * across), cz + sin * through - cos * across]
        })
      loft([blade([0.1, y * 0.122, z * 0.086], 0.036), blade(tip, 0.011)], () => tones[(i * 3 + 1) % tones.length])
    }
  }
  // The tie is a twist of the same stems, with its two ends tucked up.
  cord(ring(0, 0.102, 0.08, 0.92), [1, 0, 0], 0.024, '#c9b577', true)
  for (const side of [-1, 1]) {
    cord([[0, 0, 0.084], [side * 0.05, 0, 0.115]], [0, 1, 0], 0.016, '#c9b577')
  }
}

/** @param {ReturnType<typeof createMesh>} mesh */
function bale({ loft, cord }) {
  const rope = '#6d5636'
  /** A rectangle across x with its corners cut. */
  const ring = (/** @type {number} */ x, /** @type {number} */ hy, /** @type {number} */ hz, cut = 0.04) => [
    [hy, cut - hz], [hy, hz - cut], [hy - cut, hz], [cut - hy, hz],
    [-hy, hz - cut], [-hy, cut - hz], [cut - hy, -hz], [hy - cut, -hz],
  ].map(([y, z]) => [x, y, z])
  // The cloth swells between the ropes and draws in under them.
  /** @type {[number, number, number][]} */
  const stations = [
    [-0.24, 0.125, 0.092], [-0.205, 0.16, 0.124], [-0.115, 0.152, 0.117], [0, 0.17, 0.133],
    [0.115, 0.152, 0.117], [0.205, 0.16, 0.124], [0.24, 0.125, 0.092],
  ]
  loft(stations.map(station => ring(...station)), (band, side) => {
    // At the ends the cloth folds in from the sides under a flap from above and below.
    if (band === -1 || band === 6) return side === 0 || side === 4 ? '#a8956c' : '#c2b087'
    if (side % 2) return '#b7a47a'
    return band % 2 ? '#cdbc95' : '#c4b28a'
  })
  for (const x of [-0.115, 0.115]) cord(ring(x, 0.156, 0.121), [1, 0, 0], 0.022, rope, true)
  // One turn runs lengthwise over the top, down the ends and back underneath.
  const over = stations.map(([x, , hz]) => [x, 0, hz + 0.003])
  cord([...over, ...over.map(([x, y, z]) => [x, y, -z]).reverse()], [0, 1, 0], 0.02, rope, true)
  // The knot sits where the turns cross on top.
  cord([[-0.026, 0, 0.145], [0.026, 0, 0.145]], [0, 1, 0], 0.036, rope)
}

/**
 * The basket heaped with fish. A closed mound stands for the fish out of sight below, and seven whole ones lie on it in
 * three layers, each resting on the layer beneath.
 * @param {ReturnType<typeof createMesh>} mesh
 */
function fish(mesh) {
  basket(mesh)
  const { loft } = mesh
  // Just inside the wall, from the floor to the height of the rim.
  const ring = (/** @type {number} */ rx, /** @type {number} */ ry, /** @type {number} */ z) =>
    Array.from({ length: 8 }, (_, i) => {
      const angle = i / 8 * Math.PI * 2
      return [Math.cos(angle) * rx, Math.sin(angle) * ry, z]
    })
  loft([ring(0.15, 0.11, -0.21), ring(0.225, 0.173, -0.055)], (_, side) => side % 2 ? '#46545c' : '#3f4c54')

  // Along the fish from nose to tail: the distance from its middle, half its height from back to belly, and how far the
  // flank rises above the side it lies on.
  const stations = [[-0.145, 0.006, 0.01], [-0.09, 0.026, 0.03], [-0.02, 0.033, 0.036], [0.1, 0.009, 0.014], [0.145, 0.032, 0.006]]
  const backs = ['#6b8290', '#788e9a', '#5f7685']
  const bellies = ['#c3cccf', '#b5c0c5', '#cdd3d3']
  /** The middle of each fish, the height it lies at and the way its tail points. @type {[number, number, number, number][]} */
  const heap = [
    [0.01, -0.09, -0.057, 0.08], [-0.01, 0, -0.057, 3.1], [0.01, 0.09, -0.057, -0.06],
    [0.01, -0.062, -0.031, 3.57], [0, 0.002, -0.031, 0.4], [0.01, 0.086, -0.031, 3.45],
    [0, -0.001, -0.001, -0.2],
  ]
  heap.forEach(([x, y, z, heading], i) => {
    const [cos, sin] = [Math.cos(heading), Math.sin(heading)]
    // A fish on its side is a three-sided skin: back, flank and belly. The flank stops short at the tail, which forks it.
    loft(stations.map(([along, half, rise], station) =>
      [[along, half, 0], [along - (station === 4 ? 0.022 : 0), 0, rise], [along, -half, 0]].map(([u, v, w]) =>
        [x + u * cos - v * sin, y + u * sin + v * cos, z + w])),
    (band, side) => band >= 3 ? '#8496a0' : side === 1 ? bellies[i % 3] : backs[i % 3])
  })
}

/** A piece small enough for one worker to lift. The large dressing block stays under the mason's chisel.
 * @param {ReturnType<typeof createMesh>} mesh */
function stone({ loft }) {
  const ring = (/** @type {number} */ z, inset = 0) => {
    const x = 0.25 - inset, y = 0.055 - inset
    return [[-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]]
  }
  loft([ring(-0.146, 0.01), ring(-0.136), ring(0.015), ring(0.025, 0.01)],
    (band, side) => band === 3 ? '#e7e1d4' : band === 1 && side % 2 ? '#c0b6a4' : '#d6cdbd')
}

const builders = { basket, fodder, bale, fish, stone }

/**
 * A load as flat-shaded triangles with a normal and a colour at each vertex, its origin at the grip and its bounding box
 * computed. Each call returns a new geometry, which the caller shares between figures and disposes of.
 * @param {WorkLoadKind} kind
 * @returns {BufferGeometry}
 */
export function workLoadGeometry(kind) {
  const mesh = createMesh()
  builders[kind](mesh)
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(mesh.positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(mesh.colours, 3))
  geometry.computeVertexNormals()
  geometry.computeBoundingBox()
  return geometry
}
