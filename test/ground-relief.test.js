import assert from 'node:assert/strict'
import test from 'node:test'
import { Vector3 } from 'three'
import { planarShadow, prismShadow, quayBands, quayDepth, quayWall, shadowFade } from '../src/ground-relief.js'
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
