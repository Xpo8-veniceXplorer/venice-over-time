import assert from 'node:assert/strict'
import test from 'node:test'
import { Vector3 } from 'three'
import { bridgeDeck, bridgeRise, bridgeTread, planarShadow, prismShadow, quayBands, quayDepth, quayWall, shadowFade } from '../src/ground-relief.js'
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

test('a courtyard is shaded by its own walls', () => {
  const block = [[[0, 0], [30, 0], [30, 30], [0, 30], [0, 0]], [[10, 10], [10, 20], [20, 20], [20, 10], [10, 10]]]
  const positions = []
  prismShadow(block, 6, positions)
  assert.ok(covered(positions, [11, 12]), 'the courtyard behind its south-west walls')
  assert.ok(covered(positions, [19.5, 11]), 'along the courtyard’s south wall')
  assert.ok(!covered(positions, [17, 17]), 'the sunlit north-east of the courtyard')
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

test('a bridge steps up from both quays to a crown over the middle of the span', () => {
  // A 12 m by 3 m bridge running north-east, as an open ring.
  const [c, s] = [Math.cos(0.6), Math.sin(0.6)]
  const corner = (u, v) => [100 + u * c - v * s, 50 + u * s + v * c]
  const ring = [corner(0, 0), corner(12, 0), corner(12, 3), corner(0, 3)]
  const positions = []
  const colours = []
  assert.ok(Math.abs(bridgeDeck(ring, positions, colours) - 12) < 1e-9)
  assert.equal(colours.length, positions.length)
  const tops = treads(positions)
  // The treads tile the outline without gaps or overlaps.
  assert.ok(Math.abs(tops.reduce((sum, triangle) => sum + area(triangle), 0) - 36) < 1e-6)
  const heights = [...new Set(tops.map(triangle => Number(triangle[2].toFixed(9))))].sort((a, b) => a - b)
  assert.equal(heights.length, Math.ceil(Math.round(12 / bridgeTread) / 2), 'symmetric treads share their heights')
  assert.ok(Math.abs(heights.at(-1) - bridgeRise(12)) < 0.05, 'the crown')
  assert.ok(heights[0] > 0 && heights[0] < 0.2, 'the first step off the quay')
  // The tread at each end is low and the middle is the crown.
  const along = triangle => ((triangle[0] + triangle[3] + triangle[6]) / 3 - 100) * c + ((triangle[1] + triangle[4] + triangle[7]) / 3 - 50) * s
  const end = tops.filter(triangle => along(triangle) < 0.5)
  const middle = tops.filter(triangle => Math.abs(along(triangle) - 6) < 0.3)
  assert.ok(end.every(triangle => Math.abs(triangle[2] - heights[0]) < 1e-6))
  assert.ok(middle.every(triangle => Math.abs(triangle[2] - heights.at(-1)) < 1e-6))
  // Nothing dips below the street, where the map's flat ground would not hide it.
  for (let i = 2; i < positions.length; i += 3) assert.ok(positions[i] >= 0)
})

test('a deck takes the shape of an irregular outline, closed or open', () => {
  const ring = [[0, 0], [9, -0.5], [10, 1], [9, 3], [0, 2.5], [0, 0]]
  const positions = []
  bridgeDeck(ring, positions, [])
  const outline = Math.abs(ring.slice(0, -1).reduce((sum, [x, y], i, points) => {
    const [nx, ny] = points[(i + 1) % points.length]
    return sum + x * ny - nx * y
  }, 0)) / 2
  assert.ok(Math.abs(treads(positions).reduce((sum, triangle) => sum + area(triangle), 0) - outline) < 1e-6)
})

test('a sliver too short to step adds nothing', () => {
  const positions = []
  assert.equal(bridgeDeck([[0, 0], [2, 0], [2, 1], [0, 1]], positions, []), 0)
  assert.equal(positions.length, 0)
})

test('the crown rises with the span within the illustrative limits', () => {
  assert.equal(bridgeRise(3), 0.8)
  assert.equal(bridgeRise(10), 1.5)
  assert.equal(bridgeRise(40), 2.4)
})
