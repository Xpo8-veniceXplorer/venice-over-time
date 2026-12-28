import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import maplibregl from 'maplibre-gl'
import { BackSide, Color, FrontSide, Mesh, Raycaster, Scene, Vector3 } from 'three'
import {
  attachBridgeDecks, attachGroundShadows, attachQuayWalls, bridgeDeck, bridgeRise, localFrame, planarShadow, prismShadow, quayBands,
  quayDepth, quayShadow, quayWall, shadowFade, shadowOnGround, timberRise,
} from '../src/ground-relief.js'
import { periodBridgeEditions } from '../src/bridges-period.js'
import { keyLight, shadowStep } from '../src/key-light.js'

/** Whether a ground point lies inside any of the flat triangles. */
function covered(positions, [x, y]) {
  for (let i = 0; i < positions.length; i += 9) {
    const [ax, ay, , bx, by, , cx, cy] = positions.slice(i, i + 9)
    const d1 = (x - bx) * (ay - by) - (ax - bx) * (y - by)
    const d2 = (x - cx) * (by - cy) - (bx - cx) * (y - cy)
    const d3 = (x - ax) * (cy - ay) - (cx - ax) * (y - ay)
    if (!((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))) return true
  }
  return false
}

test('shadows fall away from the key light that lights the landmarks', () => {
  assert.ok(shadowStep[0] * keyLight[0] + shadowStep[1] * keyLight[1] < 0)
  // A metre of height throws the light's horizontal-to-vertical ratio along the ground.
  assert.equal(Math.hypot(...shadowStep), Math.hypot(keyLight[0], keyLight[1]) / keyLight[2])
})

test('a prism shadow covers the ground on the far side of the footprint from the sun', () => {
  const square = [[[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]]]
  const positions = []
  prismShadow(square, 8, positions)
  const [dx, dy] = shadowStep.map(step => step * 8)
  assert.ok(covered(positions, [10 + dx - 0.1, 10 + dy - 0.1]), 'the far corner of the shadow')
  assert.ok(covered(positions, [12, 6]), 'beside the east wall')
  assert.ok(covered(positions, [5, 11]), 'beside the north wall')
  assert.ok(!covered(positions, [-1, 5]), 'the sunlit west side')
  assert.ok(!covered(positions, [5, -1]), 'the sunlit south side')
  assert.ok(!covered(positions, [10 + dx + 1, 10 + dy + 1]), 'beyond the shadow')
  // Every vertex lies just above the ground fills.
  for (let i = 2; i < positions.length; i += 3) assert.ok(positions[i] > 0 && positions[i] < 0.1)
})

test('a shadow on the relief keeps only the ground at its prism\'s level', () => {
  // A 10 m square terrace at 8 m above water lying at 0 beyond x = 6.
  const positions = []
  prismShadow([[[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]]], 12, positions)
  const ground = ([x]) => (x < 6 ? 8 : 0)
  const kept = shadowOnGround(positions, ground, 8)
  assert.ok(kept.length > 0 && kept.length % 9 === 0)
  for (let i = 0; i < kept.length; i += 3) {
    assert.ok(kept[i] < 6, `kept a point at x = ${kept[i]}`)
    assert.equal(kept[i + 2], positions[2], 'the pieces stay flat')
  }
  // Every piece is at most a metre across, and the ground at the level is all kept.
  for (const point of [[4, 11], [4.5, 12], [4.9, 13]]) assert.ok(covered(kept, point), String(point))
  assert.ok(!covered(kept, [8, 12]))
})

test('a courtyard is shaded by its own walls', () => {
  const block = [[[0, 0], [30, 0], [30, 30], [0, 30], [0, 0]], [[10, 10], [10, 20], [20, 20], [20, 10], [10, 10]]]
  const positions = []
  prismShadow(block, 6, positions)
  assert.ok(covered(positions, [11, 12]), 'the courtyard behind its south-west walls')
  assert.ok(covered(positions, [19.5, 11]), 'along the courtyard’s south wall')
  assert.ok(!covered(positions, [17, 17]), 'the sunlit north-east of the courtyard')
})

test('a raised tier such as a belfry casts from its base, not from the ground', () => {
  const positions = []
  prismShadow([[[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]]], 24, positions, 20)
  const at = height => [5 + shadowStep[0] * height, 5 + shadowStep[1] * height]
  assert.ok(covered(positions, at(20)), 'the underside of the tier')
  assert.ok(covered(positions, at(22)), 'the sweep up to its top')
  assert.ok(covered(positions, at(24)), 'its top')
  assert.ok(!covered(positions, at(10)), 'the ground below a raised tier')
})

test('repeated points add no triangles', () => {
  const positions = []
  prismShadow([[[0, 0], [0, 0], [4, 0], [4, 4], [0, 0]]], 5, positions)
  assert.equal(positions.length, 3 * 18)
})

test('a landmark flattens onto the same shadow as a prism of its height', () => {
  const top = new Vector3(2, 3, 10).applyMatrix4(planarShadow)
  assert.deepEqual([top.x, top.y].map(value => Number(value.toFixed(9))),
    [2 + shadowStep[0] * 10, 3 + shadowStep[1] * 10])
  assert.ok(top.z > 0 && top.z < 0.1)
})

test('shadows fade in as they grow past a few pixels', () => {
  assert.equal(shadowFade(14), 0)
  assert.equal(shadowFade(14.8), 0)
  assert.equal(shadowFade(15.5), 1)
  assert.equal(shadowFade(18), 1)
  assert.ok(shadowFade(15.1) > 0 && shadowFade(15.1) < 1)
})

test('a quay wall drops from the street to the water and faces the water on the right of the shore line', () => {
  const positions = []
  const colours = []
  // Heading east, so the water lies to the south.
  quayWall([[0, 0], [10, 0], [10, 0], [20, 5]], positions, colours)
  assert.equal(positions.length, 2 * quayBands.length * 18, 'two segments, one quad per band')
  assert.equal(colours.length, positions.length)
  const zs = positions.filter((_, index) => index % 3 === 2)
  assert.equal(Math.max(...zs) + 0, 0)
  assert.equal(Math.min(...zs), -quayDepth)
  for (let i = 0; i < positions.length; i += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = positions.slice(i, i + 9)
    const u = [bx - ax, by - ay, bz - az]
    const v = [cx - ax, cy - ay, cz - az]
    const normal = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
    const segment = i < positions.length / 2 ? [10, 0] : [10, 5]
    // The front face turns to the right of the direction of travel.
    assert.ok(normal[0] * segment[1] - normal[1] * segment[0] > 0, `triangle ${i / 9}`)
    assert.equal(normal[2] + 0, 0)
  }
})

test('the quay bands run without gaps from the kerb to the tide line', () => {
  assert.equal(quayBands[0].top, 0)
  assert.equal(quayBands.at(-1).bottom, quayDepth)
  for (let i = 1; i < quayBands.length; i++) assert.equal(quayBands[i].top, quayBands[i - 1].bottom)
})

test('a quay shades the water at its foot only where the sun stands behind the bank', () => {
  // Heading west, so the water lies to the north and the south-west sun is behind the bank.
  const shaded = []
  quayShadow([[[0, 0], [-10, 0]]], shaded)
  assert.equal(shaded.length, 18, 'one quad')
  assert.ok(covered(shaded, [-5, 0.5]), 'the water at the foot of the wall')
  assert.ok(!covered(shaded, [-5, -0.5]), 'not the street behind the bank')
  // Heading east, the water lies to the south and the sun falls on the face of the wall.
  const lit = []
  quayShadow([[[0, 0], [10, 0]]], lit)
  assert.equal(lit.length, 0)
})

test('in a narrow wedge of water the shade stops at the next bank, wherever the shore line breaks', () => {
  // West, then back east-north-east: the water lies in the 20° wedge between the two banks.
  const turn = [Math.cos(Math.PI / 9), Math.sin(Math.PI / 9)]
  const end = [10 * turn[0], 10 * turn[1]]
  const shapes = {
    'one line': [[[10, 0], [0, 0], end]],
    'two runs meeting at the corner': [[[10, 0], [0, 0]], [[0, 0], end]],
    'a pond that closes at the corner': [[[0, 0], end, [10, 0], [0, 0]]],
  }
  for (const [shape, lines] of Object.entries(shapes)) {
    const positions = []
    quayShadow(lines, positions)
    assert.ok(covered(positions, [6, 0.5]), `${shape}: the water at the foot of the first wall`)
    // The second bank's water lies to its right: (turn[1], -turn[0]).
    for (let i = 0; i < positions.length; i += 3) {
      assert.ok(positions[i] * turn[1] - positions[i + 1] * turn[0] > -1e-9, `${shape}: vertex ${i / 3} lies behind the second bank`)
      assert.ok(positions[i + 1] > -1e-9, `${shape}: vertex ${i / 3} lies behind the first bank`)
    }
  }
})

test('two ponds touching at a corner each keep their shade inside their own banks', () => {
  // Both close where they touch: A's north-west corner and B's south-east corner.
  const a = [[0, 10], [10, 10], [10, 0], [0, 0], [0, 10]]
  const b = [[0, 10], [-10, 10], [-10, 20], [0, 20], [0, 10]]
  const inside = ([x, y], [west, south, east, north]) => x > west - 1e-9 && x < east + 1e-9 && y > south - 1e-9 && y < north + 1e-9
  for (const lines of [[a, b], [b, a]]) {
    const positions = []
    quayShadow(lines, positions)
    assert.ok(covered(positions, [0.5, 5]), 'the water at the foot of A’s west bank')
    assert.ok(covered(positions, [-5, 10.5]), 'the water at the foot of B’s south bank')
    for (let i = 0; i < positions.length; i += 3) {
      const point = [positions[i], positions[i + 1]]
      assert.ok(inside(point, [0, 0, 10, 10]) || inside(point, [-10, 10, 0, 20]), `vertex at ${point} lies on dry ground`)
    }
  }
})

test('the shade lies on the water at the foot of the wall, as wide as the drop swept along the key light', () => {
  const north = []
  const east = []
  quayShadow([[[0, 0], [-10, 0]]], north)
  quayShadow([[[0, 0], [0, 10]]], east)
  for (const positions of [north, east]) {
    for (const z of positions.filter((_, index) => index % 3 === 2)) assert.ok(Math.abs(z + quayDepth) < 0.05)
  }
  assert.ok(Math.abs(Math.max(...north.filter((_, index) => index % 3 === 1)) - quayDepth * shadowStep[1]) < 1e-9)
  assert.ok(Math.abs(Math.max(...east.filter((_, index) => index % 3 === 0)) - quayDepth * shadowStep[0]) < 1e-9)
})

/** The horizontal triangles of a deck: its treads. */
function treads(positions) {
  const flat = []
  for (let i = 0; i < positions.length; i += 9) {
    const [, , az, , , bz, , , cz] = positions.slice(i, i + 9)
    if (az === bz && bz === cz) flat.push(positions.slice(i, i + 9))
  }
  return flat
}
const area = ([ax, ay, , bx, by, , cx, cy]) => Math.abs((bx - ax) * (cy - ay) - (cx - ax) * (by - ay)) / 2

test('a bridge climbs even steps from both quays to a level landing at its crown', () => {
  // A 12 m by 3 m bridge running north-east, as an open ring.
  const [c, s] = [Math.cos(0.6), Math.sin(0.6)]
  const corner = (u, v) => [100 + u * c - v * s, 50 + u * s + v * c]
  const ring = [corner(0, 0), corner(12, 0), corner(12, 3), corner(0, 3)]
  const positions = []
  const colours = []
  assert.ok(Math.abs(bridgeDeck([ring], positions, colours) - 12) < 1e-9)
  assert.equal(colours.length, positions.length)
  const tops = treads(positions)
  // The treads tile the outline without gaps or overlaps.
  assert.ok(Math.abs(tops.reduce((sum, triangle) => sum + area(triangle), 0) - 36) < 1e-6)
  const heights = [...new Set(tops.map(triangle => Number(triangle[2].toFixed(9))))].sort((a, b) => a - b)
  assert.ok(Math.abs(heights.at(-1) - bridgeRise(12)) < 1e-9, 'the crown')
  // Every step rises the same, from the street to the first tread and on up to the landing.
  const rises = [0, ...heights].slice(1).map((height, i) => height - [0, ...heights][i])
  assert.ok(rises.every(rise => Math.abs(rise - rises[0]) < 1e-6 && rise <= 0.15 + 1e-9), `rises ${rises}`)
  const along = triangle => ((triangle[0] + triangle[3] + triangle[6]) / 3 - 100) * c + ((triangle[1] + triangle[4] + triangle[7]) / 3 - 50) * s
  // The tread at each end is the first step and the middle is level at the crown.
  assert.ok(tops.filter(triangle => along(triangle) < 0.1 || along(triangle) > 11.9).every(triangle => Math.abs(triangle[2] - heights[0]) < 1e-6))
  assert.ok(tops.filter(triangle => Math.abs(along(triangle) - 6) < 1).every(triangle => Math.abs(triangle[2] - heights.at(-1)) < 1e-6))
  // Each step's front edge and riser are pale stone, and its tread is darker.
  const stone = new Color('#ebe5d9').toArray()
  const isStone = i => colours.slice(i, i + 3).every((value, channel) => Math.abs(value - stone[channel]) < 1e-6)
  const edges = new Set()
  for (let i = 0; i < positions.length; i += 9) {
    const flat = positions[i + 2] === positions[i + 5] && positions[i + 5] === positions[i + 8]
    if (flat && isStone(i)) edges.add(positions[i + 2].toFixed(6))
  }
  assert.equal(edges.size, heights.length, 'a stone edge on every tread and on the landing')
  // Nothing dips below the street, where the map's flat ground would not hide it.
  for (let i = 2; i < positions.length; i += 3) assert.ok(positions[i] >= 0)
})

test('a bridge steps along the footpath over it, not along the long side of its outline', () => {
  // Wide landings along both quays make the outline longest along the canal, which runs east to west.
  const ring = [[-8, 0], [8, 0], [8, 2], [2, 2], [2, 8], [8, 8], [8, 10], [-8, 10], [-8, 8], [-2, 8], [-2, 2], [-8, 2]]
  const positions = []
  assert.ok(Math.abs(bridgeDeck([ring], positions, [], undefined, { paths: [[[0, -1], [0, 11]]] }) - 10) < 1e-9)
  const heightAt = point => Math.max(...treads(positions).filter(triangle => covered(triangle, point)).map(triangle => triangle[2]))
  assert.ok(heightAt([0, 5]) > heightAt([0, 0.5]) + 1, 'the crown over the canal')
  for (const x of [-7, 7]) assert.ok(Math.abs(heightAt([x, 1]) - heightAt([0, 1])) < 1e-6, `level along the landing at ${x}`)
})

// A canal from x = 3 to x = 9 m, its shores running north up the west bank and south down the east bank.
const canal = [[[3, -5], [3, 8]], [[9, 8], [9, -5]]]

test('over the water a stone bridge stands on an arch that springs from the quay walls', () => {
  const positions = []
  const colours = []
  bridgeDeck([[[0, 0], [12, 0], [12, 3], [0, 3]]], positions, colours, undefined, { shores: canal })
  const vertices = []
  for (let i = 0; i < positions.length; i += 3) vertices.push({ at: positions.slice(i, i + 3), colour: colours.slice(i, i + 3) })
  // Only the arch goes below the street, between the shores, and it springs just above the tide line.
  const below = vertices.filter(({ at }) => at[2] < -1e-9)
  assert.ok(below.length && below.every(({ at }) => at[0] > 3 - 1e-6 && at[0] < 9 + 1e-6))
  assert.ok(Math.abs(Math.min(...below.map(({ at }) => at[2])) + quayBands[1].bottom) < 1e-6)
  const soffit = new Color('#6e5446').toArray()
  const isSoffit = ({ colour }) => colour.every((value, channel) => Math.abs(value - soffit[channel]) < 1e-6)
  const underside = vertices.filter(isSoffit)
  assert.ok(underside.every(({ at }) => at[0] > 3 - 1e-6 && at[0] < 9 + 1e-6), 'no underside over the quays')
  // The opening rises above the street over the middle of the canal, and the arch keeps under every tread.
  const crown = underside.filter(({ at }) => Math.abs(at[0] - 6) < 0.5)
  assert.ok(crown.length && crown.every(({ at }) => at[2] > 0))
  const tops = []
  for (let i = 0; i < positions.length; i += 9) {
    const triangle = positions.slice(i, i + 9)
    if (triangle[2] === triangle[5] && triangle[5] === triangle[8] && !isSoffit({ colour: colours.slice(i, i + 3) })) tops.push(triangle)
  }
  for (const { at } of underside) {
    const tread = Math.min(...tops.filter(triangle => covered(triangle, at)).map(triangle => triangle[2]))
    assert.ok(at[2] <= tread - 0.3 + 1e-6, `arch at ${at[0].toFixed(2)} m: ${at[2].toFixed(2)} under a tread at ${tread.toFixed(2)}`)
  }
})

test('a narrow canal under a long landing still opens an arch', () => {
  // An 18 m deck whose 3.6 m landing spans the whole 2.8 m canal.
  const positions = []
  bridgeDeck([[[0, 0], [18, 0], [18, 3], [0, 3]]], positions, [], undefined, { shores: [[[7.6, -5], [7.6, 8]], [[10.4, 8], [10.4, -5]]] })
  const middle = []
  for (let i = 0; i < positions.length; i += 3) if (Math.abs(positions[i] - 9) < 0.3) middle.push(positions[i + 2])
  // Some surface over the middle of the canal is the arch, above the street, between the springing and the landing.
  assert.ok(middle.some(z => z > 0 && z < bridgeRise(18) - 0.3), `heights ${middle}`)
  assert.ok(Math.min(...middle) > -0.5, 'no flat soffit at the springing')
})

test('parapets run a metre high along the sides of a bridge and leave its ends open', () => {
  const ring = [[0, 0], [12, 0], [12, 3], [0, 3]]
  const plain = []
  bridgeDeck([ring], plain, [])
  /** The heights of the vertices above the plain deck's treads, with where they stand. */
  const raised = parapets => {
    const positions = []
    bridgeDeck([ring], positions, [], undefined, { parapets })
    const result = []
    for (let i = 0; i < positions.length; i += 3) {
      const at = positions.slice(i, i + 3)
      const tread = Math.max(...treads(plain).filter(triangle => covered(triangle, at)).map(triangle => triangle[2]))
      if (at[2] > tread + 0.2) result.push({ at, above: at[2] - tread })
    }
    return result
  }
  for (const parapets of ['walls', 'rails']) {
    const high = raised(parapets)
    assert.ok(high.length, parapets)
    // A wall is a parapet's depth thick and a rail stands on the edge itself.
    const reach = parapets === 'walls' ? 0.25 + 1e-6 : 1e-6
    assert.ok(high.every(({ at }) => at[1] <= reach || at[1] >= 3 - reach), `${parapets} only along the sides`)
    assert.ok(high.every(({ above }) => above <= 1 + 1e-6) && high.some(({ above }) => above > 0.85), `${parapets} a metre high`)
  }
  // Where the woodcut leaves them unclear, no parapets are drawn.
  assert.equal(raised('unclear').length, 0)
})

test('a timber bridge on posts with rails keeps its rail a metre above the curve of its deck', () => {
  const positions = []
  bridgeDeck([[[0, 0], [12, 0], [12, 3], [0, 3]]], positions, [], 'ramped', { parapets: 'rails' })
  const rise = timberRise('ramped', 12)
  const top = Math.max(...positions.filter((_, i) => i % 3 === 2))
  assert.ok(Math.abs(top - (rise + 1)) < 0.05, `rail at ${top}`)
})

test('over the water a timber bridge stands on pairs of posts, and a stone one on its arch', () => {
  const ring = [[0, 0], [12, 0], [12, 3], [0, 3]]
  /** The vertices that reach the water. */
  const footings = (timber, shores) => {
    const positions = []
    bridgeDeck([ring], positions, [], timber, { shores })
    const feet = []
    for (let i = 0; i < positions.length; i += 3) if (Math.abs(positions[i + 2] + quayDepth) < 1e-9) feet.push(positions.slice(i, i + 3))
    return { feet, positions }
  }
  const { feet, positions } = footings('ramped', canal)
  assert.ok(feet.every(([x]) => x > 3 && x < 9), 'only over the canal')
  // Two bents across the 6 m canal, each a post near either side of the deck.
  const centres = new Set(feet.map(([x, y]) => `${Math.round((x - 1.5) / 3)},${y < 1.5}`))
  assert.equal(centres.size, 4, [...centres].join(' '))
  assert.ok(feet.every(([x]) => Math.abs(x - 4.5) < 0.2 || Math.abs(x - 7.5) < 0.2), 'evenly along the canal')
  assert.ok(feet.every(([, y]) => y > 0.1 && y < 2.9), 'set in from the sides')
  // Each post rises to meet the planking and stays under it.
  const rise = timberRise('ramped', 12)
  const tops = []
  for (let i = 0; i < positions.length; i += 3) {
    const [x, y, z] = positions.slice(i, i + 3)
    if (z !== -quayDepth && feet.some(([fx, fy]) => Math.hypot(fx - x, fy - y) < 1e-9)) tops.push(rise * Math.sin(Math.PI * x / 12) - z)
  }
  // A post's top is level, so it meets the planking at its lowest corner and lies a little under it uphill.
  assert.ok(tops.length && tops.every(gap => gap >= -1e-6 && gap < 0.05) && Math.min(...tops) < 1e-6, `gaps under the planking ${tops}`)
  assert.equal(footings('ramped', []).feet.length, 0, 'no posts without a shore')
  // A 7 m reach takes three bents, so none stand more than 3 m apart.
  const xs = footings('ramped', [[[2, -5], [2, 8]], [[9, 8], [9, -5]]]).feet.map(([x]) => x).sort((a, b) => a - b)
  assert.equal(xs.filter((x, i) => !i || x - xs[i - 1] > 1).length, 3)
  // The far shore lies 4 mm past the end of the deck.
  assert.ok(footings('ramped', [[[3, -5], [3, 8]], [[12.004, 8], [12.004, -5]]]).feet.length, 'posts where the deck ends at the far shore')
  assert.equal(footings(undefined, canal).feet.length, 0, 'a stone bridge stands on its arch')
})

/** The vertex offsets in a flat colour array that carry a colour. */
const coloured = (colours, hex) => {
  const colour = new Color(hex).toArray()
  const found = []
  for (let i = 0; i < colours.length; i += 3) if (colour.every((value, k) => Math.abs(colours[i + k] - value) < 1e-6)) found.push(i)
  return found
}

test('an iron bridge keeps the stone bridge’s steps and arch, with its sides, arch and rails in iron', () => {
  const ring = [[0, 0], [12, 0], [12, 3], [0, 3]]
  const [positions, colours, stone, stoneColours] = [[], [], [], []]
  bridgeDeck([ring], positions, colours, undefined, { shores: canal, parapets: 'rails', iron: true })
  bridgeDeck([ring], stone, stoneColours, undefined, { shores: canal, parapets: 'rails' })
  // The same steps, arch and rails as a stone bridge: only the colours change.
  assert.deepEqual(positions, stone)
  const iron = new Set(coloured(colours, '#655a4a'))
  assert.ok(iron.size, 'iron')
  assert.equal(coloured(colours, '#8f6d5b').length, 0, 'no brick')
  assert.equal(coloured(stoneColours, '#655a4a').length, 0, 'a stone bridge has no iron')
  // Everything below the street is the iron arch, and everything well above the crown is the iron rail.
  for (let i = 0; i < positions.length; i += 3) {
    const z = positions[i + 2]
    if (z < -1e-9 || z > bridgeRise(12) + 0.5) assert.ok(iron.has(i), `iron at ${positions.slice(i, i + 3).map(v => v.toFixed(2))}`)
  }
  // The treads keep their stone.
  assert.ok(coloured(colours, '#bab3a7').length && coloured(colours, '#ebe5d9').length)
})

test('a short bridge keeps its steps low and lowers its crown instead', () => {
  const positions = []
  bridgeDeck([[[0, 0], [3, 0], [3, 2], [0, 2]]], positions, [])
  const heights = [0, ...new Set(treads(positions).map(triangle => Number(triangle[2].toFixed(9))))].sort((a, b) => a - b)
  assert.ok(heights.slice(1).every((height, i) => height - heights[i] <= 0.15 + 1e-9), `heights ${heights}`)
})

test('a parapet stands a metre above the deck at any heading', () => {
  // Rounding at the far end of some headings once carried the first flight's slope along the whole parapet.
  for (let k = 0; k < 40; k++) {
    const [c, s] = [Math.cos(k * 0.0137), Math.sin(k * 0.0137)]
    const corner = (u, v) => [137.3 + u * c - v * s, -52.9 + u * s + v * c]
    const positions = []
    bridgeDeck([[corner(0, 0), corner(12, 0), corner(12, 3), corner(0, 3)]], positions, [], undefined, { parapets: 'walls' })
    const top = Math.max(...positions.filter((_, i) => i % 3 === 2))
    assert.ok(top <= bridgeRise(12) + 1 + 1e-6, `heading ${k}: ${top}`)
  }
})

test('every rail post keeps its width wherever the deck is cut', () => {
  // The shores put a cut over the water 1 mm before the post 3 m along the deck.
  const positions = []
  bridgeDeck([[[0, 0], [12, 0], [12, 3], [0, 3]]], positions, [], 'ramped',
    { parapets: 'rails', shores: [[[2.999, -5], [2.999, 8]], [[10.999, 8], [10.999, -5]]] })
  const widths = []
  for (let i = 0; i < positions.length; i += 18) {
    const [ax, ay, a0, bx, by] = positions.slice(i, i + 5)
    // A rail post stands about a metre tall on the deck: the rail is 8 cm deep, the fascia 30 cm, and the posts under
    // the deck stand in the water.
    if (a0 >= 0 && positions[i + 17] - a0 > 0.5 && positions[i + 2] === positions[i + 5]) widths.push(Math.hypot(bx - ax, by - ay))
  }
  assert.ok(widths.length && widths.every(width => Math.abs(width - 0.12) < 1e-6), `post widths ${widths}`)
})

test('each rail post stands once at any heading, also where it falls on a cut', () => {
  // The 8 m reach is cut every metre, so the posts every 1.5 m fall on some cuts.
  for (let k = 0; k < 16; k++) {
    const [c, s] = [Math.cos(k * 0.00625), Math.sin(k * 0.00625)]
    const turn = ([x, y]) => [x * c - y * s, x * s + y * c]
    const positions = []
    bridgeDeck([[[0, 0], [12, 0], [12, 3], [0, 3]].map(turn)], positions, [], 'ramped',
      { parapets: 'rails', shores: [[[2, -5], [2, 8]], [[10, 8], [10, -5]]].map(line => line.map(turn)) })
    const widths = []
    for (let i = 0; i < positions.length; i += 18) {
      const [ax, ay, a0, bx, by] = positions.slice(i, i + 5)
      if (a0 >= 0 && positions[i + 17] - a0 > 0.5 && positions[i + 2] === positions[i + 5]) widths.push(Math.hypot(bx - ax, by - ay))
    }
    // Seven posts along each side, 1.5 m apart, none at the ends.
    assert.equal(widths.length, 14, `heading ${k}`)
    assert.ok(widths.every(width => Math.abs(width - 0.12) < 1e-6), `heading ${k}: ${widths}`)
  }
})

test('a deck takes the shape of an irregular outline, closed or open', () => {
  const ring = [[0, 0], [9, -0.5], [10, 1], [9, 3], [0, 2.5], [0, 0]]
  const positions = []
  bridgeDeck([ring], positions, [])
  const outline = Math.abs(ring.slice(0, -1).reduce((sum, [x, y], i, points) => {
    const [nx, ny] = points[(i + 1) % points.length]
    return sum + x * ny - nx * y
  }, 0)) / 2
  assert.ok(Math.abs(treads(positions).reduce((sum, triangle) => sum + area(triangle), 0) - outline) < 1e-6)
})

test('a bridge too short to step lies flat over its whole outline', () => {
  const positions = []
  assert.equal(bridgeDeck([[[0, 0], [2, 0], [2, 1], [0, 1]]], positions, []), 2)
  const tops = treads(positions)
  assert.equal(tops.length * 9, positions.length, 'no fascia or risers')
  assert.ok(Math.abs(tops.reduce((sum, triangle) => sum + area(triangle), 0) - 2) < 1e-9)
  assert.ok(tops.every(triangle => triangle[2] > 0 && triangle[2] < 0.1))
})

test('the parts of a bridge cut by tiles share one flight of steps', () => {
  // Two overlapping parts of one 12 m bridge, as two tiles with buffers clip it.
  const west = [[0, 0], [7, 0], [7, 3], [0, 3]]
  const east = [[5, 0], [12, 0], [12, 3], [5, 3]]
  const joined = []
  bridgeDeck([west, east], joined, [])
  const whole = []
  bridgeDeck([[[0, 0], [12, 0], [12, 3], [0, 3]]], whole, [])
  const heightAt = (positions, x) => treads(positions).filter(t => Math.min(t[0], t[3], t[6]) <= x && Math.max(t[0], t[3], t[6]) >= x)
    .map(t => Number(t[2].toFixed(9)))
  for (const x of [1, 5.5, 6, 6.5, 11]) assert.deepEqual([...new Set(heightAt(joined, x))], [...new Set(heightAt(whole, x))], `at ${x} m`)
})

test('a bridge cut by tiles has no fascia across its opening where the parts overlap', () => {
  const colours = []
  const positions = []
  bridgeDeck([[[0, 0], [7, 0], [7, 3], [0, 3]], [[5, 0], [12, 0], [12, 3], [5, 3]]], positions, colours)
  const fascia = new Color('#e4ded2').toArray()
  for (let i = 0; i < positions.length; i += 9) {
    const isFascia = colours.slice(i, i + 3).every((value, channel) => Math.abs(value - fascia[channel]) < 1e-6)
    const x = (positions[i] + positions[i + 3] + positions[i + 6]) / 3
    const y = (positions[i + 1] + positions[i + 4] + positions[i + 7]) / 3
    if (isFascia) assert.ok(y < 0.01 || y > 2.99 || x < 0.5 || x > 11.5, `fascia at ${x.toFixed(2)}, ${y.toFixed(2)}`)
  }
})

test('a long footbridge still steps, and a causeway longer than any footbridge lies flat', () => {
  // About the span of the Ponte Donà outline in the map's extract.
  const footbridge = []
  bridgeDeck([[[0, 0], [50, 0], [50, 4], [0, 4]]], footbridge, [])
  assert.ok(Math.max(...footbridge.filter((_, index) => index % 3 === 2)) > 2)
  const causeway = []
  bridgeDeck([[[0, 0], [120, 0], [120, 8], [0, 8]]], causeway, [])
  assert.ok(treads(causeway).length * 9 === causeway.length)
  assert.ok(causeway.every((value, index) => index % 3 !== 2 || value < 0.1))
})

test('the crown rises with the span within the illustrative limits', () => {
  assert.equal(bridgeRise(3), 0.8)
  assert.equal(bridgeRise(10), 1.5)
  assert.equal(bridgeRise(40), 2.4)
})

/** A map double that serves source features and fires the update at once. */
class FakeMap {
  listeners = new Map()
  constructor({ zoom, layers, features }) {
    Object.assign(this, { zoom, layers, features })
  }
  getZoom() { return this.zoom }
  getLayer(id) { return this.layers[id] }
  getSource() { return {} }
  getFilter() { return undefined }
  querySourceFeatures(source) { return this.features.filter(feature => feature.source === source) }
  on(event, fn) { this.listeners.set(event, fn) }
  off(event) { this.listeners.delete(event) }
  triggerRepaint() {}
}
const origin = maplibregl.MercatorCoordinate.fromLngLat([12.335, 45.435])
const scale = origin.meterInMercatorCoordinateUnits()
const settle = () => new Promise(resolve => setTimeout(resolve, 5))
const square = (lng, lat, size = 0.0001) => ({ type: 'Polygon', coordinates: [[[lng, lat], [lng + size, lat], [lng + size, lat + size], [lng, lat + size], [lng, lat]]] })

test('crossing a tier’s zoom swaps its shadow without waiting for the move to end', async () => {
  const map = new FakeMap({
    zoom: 14.95,
    layers: { 'city-buildings': {}, 'city-spire-overview': { maxzoom: 15 }, 'city-belfry-detail': { minzoom: 15 }, 'city-roof-detail': { minzoom: 15 } },
    features: [{ source: 'buildings', tile: { z: 16, x: 1, y: 1 }, geometry: square(12.335, 45.435), properties: { height: 40 } }],
  })
  const scene = new Scene()
  const casters = Object.keys(map.layers).map(layer => ({ layer, source: 'buildings' }))
  const dispose = attachGroundShadows(/** @type {any} */ (map), scene, origin, scale, casters)
  await settle()
  assert.equal(scene.children.length, 2, 'the walls and the overview spire')
  map.zoom = 15.2
  map.listeners.get('zoom')()
  await settle()
  assert.equal(scene.children.length, 3, 'the walls and the two detailed tiers')
  dispose()
})

test('a tower tier casts only over the zooms its layer draws', async () => {
  const tile = { z: 16, x: 1, y: 1 }
  const map = new FakeMap({
    zoom: 15.6,
    layers: { 'city-buildings': {}, 'city-spire-overview': { maxzoom: 15 }, 'city-belfry-detail': { minzoom: 15 } },
    features: [{ source: 'buildings', tile, geometry: square(12.335, 45.435), properties: { height: 40 } }],
  })
  const scene = new Scene()
  const casters = ['city-buildings', 'city-spire-overview', 'city-belfry-detail'].map(layer => ({ layer, source: 'buildings' }))
  const dispose = attachGroundShadows(/** @type {any} */ (map), scene, origin, scale, casters)
  await settle()
  assert.equal(scene.children.length, 2, 'the walls and the belfry, not the overview spire')
  dispose()
  assert.equal(scene.children.length, 0)
})

test('the near banks hide what lies below the street behind them, and the shade lies on the water', async () => {
  // A bank heading west, so the water lies to the north and its foot is in shade.
  const shore = { source: 'shore', tile: { z: 14, x: 1, y: 1 }, properties: {},
    geometry: { type: 'LineString', coordinates: [[12.3352, 45.435], [12.3350, 45.435]] } }
  const far = new Scene()
  const disposeFar = attachQuayWalls(/** @type {any} */ (new FakeMap({ zoom: 15, layers: { 'city-water-depth': {} }, features: [shore] })),
    far, origin, scale)
  await settle()
  assert.equal(far.children.length, 0, 'below the zoom where a wall is a pixel tall')
  disposeFar()
  const scene = new Scene()
  const dispose = attachQuayWalls(/** @type {any} */ (new FakeMap({ zoom: 16, layers: { 'city-water-depth': {} }, features: [shore] })),
    scene, origin, scale)
  await settle()
  const meshes = scene.children.filter(child => child instanceof Mesh)
  const [walls, near, shade] = ['FrontSide', 'BackSide', 'shade'].map(kind => meshes.filter(mesh => {
    const material = /** @type {import('three').Material} */ (mesh.material)
    return kind === 'shade' ? material.stencilWrite : !material.stencilWrite && material.side === { FrontSide, BackSide }[kind]
  }))
  assert.equal(walls.length, 1)
  assert.equal(near.length, 1)
  assert.equal(shade.length, 1)
  // The near banks write depth alone, so the street keeps its own colour.
  const occluder = /** @type {import('three').Material} */ (near[0].material)
  assert.equal(occluder.colorWrite, false)
  assert.equal(occluder.depthWrite, true)
  // Three draws opaque meshes by render order. The depth must be there before the far wall paints.
  assert.ok(near[0].renderOrder < walls[0].renderOrder, 'the near banks draw before the walls')
  assert.deepEqual([...near[0].geometry.getAttribute('position').array], [...walls[0].geometry.getAttribute('position').array])
  dispose()
  assert.equal(scene.children.length, 0)
})

test('shore tiles outside the island model leave the muted lagoon clear of quays and shadows', async () => {
  const shore = { source: 'shore', tile: { z: 14, x: 8755, y: 5861 }, properties: {},
    geometry: { type: 'LineString', coordinates: [[12.3922, 45.50821], [12.3920, 45.50821]] } }
  const scene = new Scene()
  const map = new FakeMap({ zoom: 16, layers: { 'city-water-depth': {} }, features: [shore] })
  const dispose = attachQuayWalls(/** @type {any} */ (map), scene, origin, scale)
  await settle()
  assert.equal(scene.children.length, 0)
  dispose()
})

test('quays and their shade stop and resume at the island boundary even when both endpoints are inside', async () => {
  // Two Today shore segments in tile 14/8756/5865. Reverse the first so both cast shade.
  // The first crosses about 7 m of muted water, the second ends outside the model.
  const a = [12.408687472343445, 45.442872567894995], b = [12.408483624458313, 45.44284622140535]
  const c = [12.40953505039215, 45.44335433010764], d = [12.409669160842896, 45.44346724253114]
  const shore = { source: 'shore', tile: { z: 14, x: 8756, y: 5865 }, properties: {},
    geometry: { type: 'MultiLineString', coordinates: [[a, b], [c, d]] } }
  const scene = new Scene()
  const map = new FakeMap({ zoom: 16, layers: { 'city-water-depth': {} }, features: [shore] })
  const dispose = attachQuayWalls(/** @type {any} */ (map), scene, origin, scale)
  await settle()

  // Intersections with the model polygon, calculated independently with Shapely.
  const runs = [
    [a, [12.408683543353886, 45.44287206008947]],
    [[12.408594352246993, 45.44286053251059], b],
    [c, [12.409584149105697, 45.443395668084705]],
  ].map(line => line.map(localFrame(origin, scale)))
  const walls = [], shade = []
  for (const run of runs) quayWall(run, walls, [])
  quayShadow(runs, shade)
  assert.equal(scene.children.length, 3)
  for (const mesh of scene.children) {
    assert.deepEqual(mesh.geometry.getAttribute('position').array, new Float32Array(mesh.material.stencilWrite ? shade : walls))
  }
  dispose()
})

test('Today builds the bridges in view as one mesh and skips those outside the city model', async () => {
  const part = (tile, lng) => ({ source: 'venice', id: 7, tile, properties: { class: 'bridge' }, geometry: square(lng, 45.435, 0.00008) })
  const features = [
    part({ z: 14, x: 1, y: 1 }, 12.33500), part({ z: 14, x: 2, y: 1 }, 12.33505),
    // Outside the model, on the Treporti shore, where the lagoon context masks the map.
    { source: 'venice', id: 8, tile: { z: 14, x: 3, y: 1 }, properties: { class: 'bridge' }, geometry: square(12.45, 45.465) },
    { source: 'venice', id: 9, tile: { z: 14, x: 1, y: 1 }, properties: { class: 'pier' }, geometry: square(12.336, 45.435) },
  ]
  // The view starts with only the pier's tile loaded, which builds nothing.
  const map = new FakeMap({ zoom: 16, layers: { 'city-present-bridges': {} }, features: features.slice(3) })
  const scene = new Scene()
  const dispose = attachBridgeDecks(/** @type {any} */ (map), scene, origin, scale, [])
  await settle()
  assert.equal(scene.children.length, 0)
  map.features = features
  map.listeners.get('moveend')()
  await settle()
  const meshes = scene.children.filter(child => child instanceof Mesh)
  assert.equal(meshes.length, 2, 'one deck and its shadow')
  const xs = [...meshes[0].geometry.getAttribute('position').array].filter((_, i) => i % 3 === 0)
  // Both parts, joined: about 6.3 m east to west plus the overlap, and nothing from the far bridge.
  assert.ok(Math.max(...xs) - Math.min(...xs) < 15)
  dispose()
  assert.equal(scene.children.length, 0)
})

// Use the shipped outlines, paths and banks. A change to a basemap id should fail these checks.
async function todayDeck(id, centre, x, y, { layer: bridges = 'city-present-bridges', shore = 'today', forms = undefined } = {}) {
  const tile = { z: 14, x, y }
  const features = (directory, source, name) => {
    const url = new URL(`../public/${directory}/14/${x}/${y}.pbf`, import.meta.url)
    const layer = new VectorTile(new Pbf(Uint8Array.from(readFileSync(url)))).layers[name]
    return Array.from({ length: layer.length }, (_, i) => layer.feature(i))
      .filter(f => source === 'shore' || f.id === id || (f.type === 2 && f.properties.brunnel === 'bridge'))
      .map(f => ({ ...f.toGeoJSON(x, y, 14), source, tile }))
  }
  const map = new FakeMap({ zoom: 16, layers: { [bridges]: {}, 'city-water-depth': {} }, features: [
    ...features('modern', 'venice', 'transportation'), ...features(`city/shore/${shore}`, 'shore', 'shore'),
  ] })
  const scene = new Scene()
  const anchor = maplibregl.MercatorCoordinate.fromLngLat(centre)
  const dispose = attachBridgeDecks(/** @type {any} */ (map), scene, anchor, anchor.meterInMercatorCoordinateUnits(), [], forms, { layer: bridges })
  await settle()
  const [deck] = scene.children
  assert.ok(deck instanceof Mesh, `missing bridge ${id}`)
  // Ground meshes disable picking. Use the same geometry with Three's raycaster enabled.
  const mesh = new Mesh(deck.geometry, deck.material)
  dispose()
  return mesh
}

test('Ponte Chiodo and Torcello’s Ponte del Diavolo have open sides above the treads', async () => {
  for (const [id, centre, x, y] of [[5561190222, [12.33472, 45.442844], 8753, 5865], [4917832302, [12.41611, 45.49677], 8757, 5861]]) {
    const deck = await todayDeck(id, centre, x, y)
    const positions = [...deck.geometry.getAttribute('position').array]
    const colours = [...deck.geometry.getAttribute('color').array]
    const crown = Math.max(...coloured(colours, '#bab3a7').map(i => positions[i + 2]))
    assert.ok(crown > 1, 'the deck climbs to its crown')
    const top = Math.max(...positions.filter((_, i) => i % 3 === 2))
    assert.equal(top, crown, `no parapet above the crown of ${id}`)
  }
})

test('Today’s Ponte dei Tre Archi has three openings between its banks, two solid piers and brick parapets', async () => {
  const deck = await todayDeck(5565517692, [12.320735, 45.445573], 8752, 5864)
  const along = new Vector3(1, 1, 0).normalize()
  const across = new Vector3(1, -1, 0).normalize()
  // Look through the bridge from the canal, just above the water.
  const view = metres => new Raycaster(new Vector3(0, 0, -1.7).addScaledVector(along, metres).addScaledVector(across, -8), across)
    .intersectObject(deck)
  for (const m of [-11, 0, 11]) assert.equal(view(m).length, 0, `opening at ${m}`)
  for (const m of [-7, 7]) assert.ok(view(m).length, `pier at ${m}`)
  for (const sign of [-1, 1]) {
    const [hit] = new Raycaster(new Vector3(0, 0, -1.7), along.clone().multiplyScalar(sign)).intersectObject(deck)
    assert.ok(hit && hit.distance > 5 && hit.distance < 7, 'solid face towards the middle opening')
  }
  const colours = [...deck.geometry.getAttribute('color').array]
  const positions = deck.geometry.getAttribute('position').array
  const brickTop = Math.max(...coloured(colours, '#8f6d5b').map(i => positions[i + 2]))
  assert.ok(brickTop > bridgeRise(28) + 0.4, 'brick parapets above the crown')
  assert.ok(coloured(colours, '#ebe5d9').some(i => positions[i + 2] > brickTop), 'stone coping')
})

test('the Ponte dei Tre Archi of c. 1729 has its three openings and no parapets, as Carlevarijs drew it in 1703', async () => {
  const deck = await todayDeck(5565517692, [12.320735, 45.445573], 8752, 5864,
    { layer: 'city-period-bridges', shore: 'c1729', forms: periodBridgeEditions.c1729.forms })
  const along = new Vector3(1, 1, 0).normalize()
  const across = new Vector3(1, -1, 0).normalize()
  const view = metres => new Raycaster(new Vector3(0, 0, -1.7).addScaledVector(along, metres).addScaledVector(across, -8), across)
    .intersectObject(deck)
  for (const m of [-11, 0, 11]) assert.equal(view(m).length, 0, `opening at ${m}`)
  for (const m of [-7, 7]) assert.ok(view(m).length, `pier at ${m}`)
  const positions = [...deck.geometry.getAttribute('position').array]
  const crown = Math.max(...coloured([...deck.geometry.getAttribute('color').array], '#bab3a7').map(i => positions[i + 2]))
  assert.equal(Math.max(...positions.filter((_, i) => i % 3 === 2)), crown, 'no parapet above the crown')
})

test('Today steps each bridge along the footpath the map draws over it', async () => {
  // The T-shaped outline above, in degrees about the scene's origin, with its footpath.
  const at = ([x, y]) => [12.335 + x / 78117, 45.435 + y / 111132]
  const ring = [[-8, 0], [8, 0], [8, 2], [2, 2], [2, 8], [8, 8], [8, 10], [-8, 10], [-8, 8], [-2, 8], [-2, 2], [-8, 2], [-8, 0]]
  const tile = { z: 14, x: 1, y: 1 }
  const map = new FakeMap({ zoom: 16, layers: { 'city-present-bridges': {} }, features: [
    { source: 'venice', id: 3, tile, properties: { class: 'bridge' }, geometry: { type: 'Polygon', coordinates: [ring.map(at)] } },
    { source: 'venice', id: 4, tile, properties: { class: 'path', brunnel: 'bridge' }, geometry: { type: 'LineString', coordinates: [at([0, -1]), at([0, 11])] } },
  ] })
  const scene = new Scene()
  const dispose = attachBridgeDecks(/** @type {any} */ (map), scene, origin, scale, [])
  await settle()
  const [deck] = scene.children.filter(child => child instanceof Mesh)
  const positions = [...deck.geometry.getAttribute('position').array]
  const top = Math.max(...positions.filter((_, i) => i % 3 === 2))
  // The crown lies over the canal, not out along the landings.
  for (let i = 0; i < positions.length; i += 3) {
    if (positions[i + 2] === top) assert.ok(positions[i + 1] > 1.9 && positions[i + 1] < 8.1, `crown at ${positions[i + 1].toFixed(2)} m`)
  }
  dispose()
})

test('Today springs each arch from the shores in view, and the arch casts no shadow towards the sun', async () => {
  const at = ([x, y]) => [12.335 + x / 78117, 45.435 + y / 111132]
  const tile = { z: 14, x: 1, y: 1 }
  const map = new FakeMap({ zoom: 16, layers: { 'city-present-bridges': {}, 'city-water-depth': {} }, features: [
    { source: 'venice', id: 5, tile, properties: { class: 'bridge' },
      geometry: { type: 'Polygon', coordinates: [[[0, 0], [12, 0], [12, 3], [0, 3], [0, 0]].map(at)] } },
    ...canal.map(line => ({ source: 'shore', tile, properties: {}, geometry: { type: 'LineString', coordinates: line.map(at) } })),
  ] })
  const scene = new Scene()
  const dispose = attachBridgeDecks(/** @type {any} */ (map), scene, origin, scale, [])
  await settle()
  const [deck, shade] = scene.children.filter(child => child instanceof Mesh)
  const heights = mesh => [...mesh.geometry.getAttribute('position').array].filter((_, i) => i % 3 === 2)
  assert.ok(Math.min(...heights(deck)) < -1, 'the arch springs near the water')
  assert.ok(Math.min(...heights(shade)) >= 0, 'the shadow keeps to the street')
  assert.ok(Math.max(...heights(deck)) > bridgeRise(12) + 0.8, 'stone parapets')
  dispose()
  // In 1500 the same bridge read as timber with unclear parapets has none.
  map.layers = { 'city-1500-bridges': {}, 'city-water-depth': {} }
  const early = new Scene()
  const disposeEarly = attachBridgeDecks(/** @type {any} */ (map), early, origin, scale, [],
    new Map([[5, { material: 'timber', profile: 'flat', parapets: 'unclear' }]]))
  await settle()
  const [timberDeck] = early.children.filter(child => child instanceof Mesh)
  assert.ok(Math.max(...heights(timberDeck)) <= timberRise('flat', 12) + 1e-6)
  disposeEarly()
})

test('a timber bridge whose deck ends at the far shore still stands on posts', async () => {
  const at = ([x, y]) => [12.335 + x / 78117, 45.435 + y / 111132]
  const tile = { z: 14, x: 1, y: 1 }
  const map = new FakeMap({ zoom: 16, layers: { 'city-1500-bridges': {}, 'city-water-depth': {} }, features: [
    { source: 'venice', id: 6, tile, properties: { class: 'bridge' },
      geometry: { type: 'Polygon', coordinates: [[[0, 0], [12, 0], [12, 3], [0, 3], [0, 0]].map(at)] } },
    // The far shore lies 4 mm past the end of the deck.
    ...[[[3, -5], [3, 8]], [[12.004, 8], [12.004, -5]]]
      .map(line => ({ source: 'shore', tile, properties: {}, geometry: { type: 'LineString', coordinates: line.map(at) } })),
  ] })
  const scene = new Scene()
  const dispose = attachBridgeDecks(/** @type {any} */ (map), scene, origin, scale, [],
    new Map([[6, { material: 'timber', profile: 'flat', parapets: 'none' }]]))
  await settle()
  const [deck] = scene.children.filter(child => child instanceof Mesh)
  assert.ok(Math.min(...[...deck.geometry.getAttribute('position').array].filter((_, i) => i % 3 === 2)) < -1, 'posts down to the water')
  dispose()
})

test('a bridge across the edge of the city model is cut at the edge', async () => {
  const map = new FakeMap({
    zoom: 16,
    layers: { 'city-present-bridges': {} },
    features: [{ source: 'venice', id: 1, tile: { z: 14, x: 1, y: 1 }, properties: { class: 'bridge' },
      geometry: { type: 'Polygon', coordinates: [[[12.3055, 45.435], [12.3063, 45.435], [12.3063, 45.43503], [12.3055, 45.43503], [12.3055, 45.435]]] } }],
  })
  const scene = new Scene()
  const dispose = attachBridgeDecks(/** @type {any} */ (map), scene, origin, scale, [])
  await settle()
  const [deck] = scene.children.filter(child => child instanceof Mesh)
  const xs = [...deck.geometry.getAttribute('position').array].filter((_, i) => i % 3 === 0)
  const edge = (maplibregl.MercatorCoordinate.fromLngLat([12.306, 45.435]).x - origin.x) / scale
  assert.ok(Math.min(...xs) > edge - 0.01)
  dispose()
})

test('an iron or stone bridge recorded flat lies as a smooth deck at the flat rise, in its own colours', async () => {
  const at = ([x, y]) => [12.335 + x / 78117, 45.435 + y / 111132]
  const tile = { z: 14, x: 1, y: 1 }
  const deck = y => ({ type: 'Polygon', coordinates: [[[0, y], [12, y], [12, y + 3], [0, y + 3], [0, y]].map(at)] })
  const map = new FakeMap({ zoom: 16, layers: { 'city-period-bridges': {}, 'city-period-bridge-outlines': {} }, features: [
    { source: 'venice', id: 21, tile, properties: { class: 'bridge' }, geometry: deck(0) },
    { source: 'venice', id: 22, tile, properties: { class: 'bridge' }, geometry: deck(40) },
  ] })
  // An iron passerella and a stone slab, both recorded flat and without parapets.
  const forms = new Map([[21, { material: 'iron', profile: 'flat', parapets: 'none' }], [22, { material: 'stone', profile: 'flat', parapets: 'none' }]])
  const scene = new Scene()
  const dispose = attachBridgeDecks(/** @type {any} */ (map), scene, origin, scale, [], forms,
    { layer: 'city-period-bridges', outlines: 'city-period-bridge-outlines' })
  await settle()
  const [mesh] = scene.children.filter(child => child instanceof Mesh)
  const [positions, colours] = ['position', 'color'].map(name => [...(mesh?.geometry.getAttribute(name).array ?? [])])
  const near = y => Array.from({ length: positions.length / 3 }, (_, i) => i)
    .filter(i => Math.abs(positions[i * 3 + 1] - y - 1.5) < 3)
  const top = vertices => Math.max(...vertices.map(i => positions[i * 3 + 2]))
  const has = (vertices, hex) => vertices.some(i => coloured(colours.slice(i * 3, i * 3 + 3), hex).length === 1)
  const [iron, stone] = [near(0), near(40)]
  assert.ok(iron.length && stone.length, 'both bridges')
  // Neither climbs the stepped flights of an arched bridge.
  assert.ok(Math.abs(top(iron) - timberRise('flat', 12)) < 0.05, `iron crown ${top(iron)}`)
  assert.ok(Math.abs(top(stone) - timberRise('flat', 12)) < 0.05, `stone crown ${top(stone)}`)
  assert.ok(has(iron, '#655a4a'), 'iron sides')
  assert.ok(has(stone, '#bab3a7') && !has(stone, '#9a7a58'), 'a stone deck, not timber planking')
  dispose()
})

test('a period edition builds only its own bridges, iron ones stepped, and its period outlines from their source', async () => {
  const at = ([x, y]) => [12.335 + x / 78117, 45.435 + y / 111132]
  const tile = { z: 14, x: 1, y: 1 }
  const deck = y => ({ type: 'Polygon', coordinates: [[[0, y], [12, y], [12, y + 3], [0, y + 3], [0, y]].map(at)] })
  const map = new FakeMap({ zoom: 16, layers: { 'city-period-bridges': {}, 'city-period-bridge-outlines': {} }, features: [
    { source: 'venice', id: 11, tile, properties: { class: 'bridge' }, geometry: deck(0) },
    // A present-day bridge the edition does not draw.
    { source: 'venice', id: 12, tile, properties: { class: 'bridge' }, geometry: deck(40) },
    // A crossing over a canal filled since, drawn on its period outline.
    { source: 'period-bridges', tile, properties: { bridge: 'ponte-filled', class: 'bridge', material: 'timber' }, geometry: deck(80) },
  ] })
  const forms = new Map([[11, { material: 'iron', profile: 'arched', parapets: 'rails' }],
    ['ponte-filled', { material: 'timber', profile: 'ramped', parapets: 'none' }]])
  const layers = { layer: 'city-period-bridges', outlines: 'city-period-bridge-outlines' }
  /** The deck's vertices with their colours, from a scene. */
  const vertices = scene => {
    const [mesh] = scene.children.filter(child => child instanceof Mesh)
    const [positions, colours] = ['position', 'color'].map(name => [...(mesh?.geometry.getAttribute(name).array ?? [])])
    return Array.from({ length: positions.length / 3 }, (_, i) => ({ at: positions.slice(i * 3, i * 3 + 3), colour: colours.slice(i * 3, i * 3 + 3) }))
  }
  const near = (found, y) => found.filter(({ at }) => Math.abs(at[1] - y - 1.5) < 3)
  const is = (hex, { colour }) => coloured(colour, hex).length === 1
  const scene = new Scene()
  const dispose = attachBridgeDecks(/** @type {any} */ (map), scene, origin, scale, [], forms, layers)
  await settle()
  const found = vertices(scene)
  // The iron bridge steps up to its crown under iron rails.
  const iron = near(found, 0)
  assert.ok(iron.some(vertex => is('#655a4a', vertex)), 'iron')
  assert.ok(Math.abs(Math.max(...iron.map(({ at }) => at[2])) - (bridgeRise(12) + 1)) < 0.2, 'rails a metre above the crown')
  assert.equal(near(found, 40).length, 0, 'a bridge the edition does not draw')
  // The period outline is a smooth timber deck at the recorded profile, without parapets.
  const outline = near(found, 80)
  assert.ok(outline.length && outline.some(vertex => is('#9a7a58', vertex)), 'the timber outline')
  assert.ok(Math.abs(Math.max(...outline.map(({ at }) => at[2])) - timberRise('ramped', 12)) < 0.05)
  dispose()
  // A landmark anchor leaves the crossing to its model, on a period outline as on a basemap bridge.
  const anchored = new Scene()
  const disposeAnchored = attachBridgeDecks(/** @type {any} */ (map), anchored, origin, scale, [at([6, 81.5])], forms, layers)
  await settle()
  assert.equal(near(vertices(anchored), 80).length, 0)
  assert.ok(near(vertices(anchored), 0).length, 'the other bridge still stands')
  disposeAnchored()
})
