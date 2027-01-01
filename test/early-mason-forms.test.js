// Two masons of c. 1346, each kneeling at a block of their own: one drives a chisel, the other brushes the stone clean.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { Box3, Color, Triangle, Vector3 } from 'three'
import { figureGeometry, figureReach, figureTriangles } from '../src/figure-forms.js'

const { form: mason } = JSON.parse(readFileSync(new URL('../research/data/people/c1346.json', import.meta.url), 'utf8')).activities.mason
const near = (actual, expected, message, tolerance = 1e-6) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${message}: ${actual}, expected ${expected}`)
const boundsOf = triangles => new Box3().setFromPoints(triangles.flatMap(({ a, b, c }) => [a, b, c]))
const centre = box => box.getCenter(new Vector3())

/** The figure as the map draws it part-way through its morph, split into the boxes and limbs it is built from. */
function drawn(form, motion) {
  const geometry = figureGeometry(form, true)
  const rest = geometry.getAttribute('position')
  const [target] = geometry.morphAttributes.position
  assert.equal(target.count, rest.count)
  const tones = geometry.getAttribute('color')
  const points = Array.from({ length: rest.count }, (_, i) =>
    new Vector3().fromBufferAttribute(rest, i).lerp(new Vector3().fromBufferAttribute(target, i), motion))
  const of = colour => {
    const tone = new Color(form.colours[colour])
    return Array.from({ length: rest.count / 3 }, (_, i) => 3 * i)
      .filter(i => Math.abs(tones.getX(i) - tone.r) + Math.abs(tones.getY(i) - tone.g) + Math.abs(tones.getZ(i) - tone.b) < 1e-5)
      .map(i => new Triangle(points[i], points[i + 1], points[i + 2]))
  }
  // The head is the first skin box of 12 triangles, and the palms follow in the order they are drawn.
  const palms = of('skin').slice(12)
  assert.equal(palms.length, 24)
  const [left, right] = [palms.slice(0, 12), palms.slice(12)].map(boundsOf).sort((a, b) => a.min.x - b.min.x)
  return { points, of, stone: boundsOf(of('load')), left, right }
}

for (const pose of ['chisel', 'brush']) {
  const form = { ...mason, pose }

  test(`${pose}: sound triangles on the ground, inside the reach and clear of the stone through the whole stroke`, () => {
    const reach = figureReach(form)
    assert.ok(reach <= 0.94, `reach ${reach}`)
    const first = drawn(form, 0).stone
    near(first.min.z, 0, 'stone on the ground')
    for (const motion of [0, 0.25, 0.5, 0.75, 1]) {
      const { points, of, stone } = drawn(form, motion)
      near(stone.min.distanceTo(first.min) + stone.max.distanceTo(first.max), 0, 'stone stays put')
      for (const { x, y, z } of points) {
        assert.ok([x, y, z].every(Number.isFinite))
        assert.ok(z >= 0 && Math.hypot(x, y) <= reach, `${motion}: ${[x, y, z]}`)
      }
      for (let i = 0; i < points.length; i += 3) {
        assert.ok(new Triangle(points[i], points[i + 1], points[i + 2]).getArea() > 1e-8, `triangle ${i / 3} at ${motion}`)
      }
      const legs = of('bottom').flatMap(({ a, b, c }) => [a, b, c])
      for (const side of [-1, 1]) {
        const sole = Math.min(...legs.filter(({ x }) => x * side > 0).map(({ z }) => z))
        assert.ok(sole < 0.005, `leg ${side} floats ${sole} m`)
      }
      const inside = stone.clone().expandByScalar(-0.001)
      for (const colour of ['skin', 'hair', 'top', 'bottom', 'prop']) {
        assert.ok(!of(colour).some(triangle => inside.intersectsTriangle(triangle)), `${colour} enters the stone at ${motion}`)
      }
    }
  })

  test(`${pose}: each arm bends at the elbow and ends at its palm`, () => {
    for (const motion of [0, 1]) {
      const { of, left, right } = drawn(form, motion)
      // Two limbs of 8 triangles to an arm, the last 32 of the tunic's colour, in the order of the palms.
      const limbs = of('top').slice(-32)
      const ends = Array.from({ length: 4 }, (_, k) => {
        const part = limbs.slice(8 * k, 8 * k + 8)
        // Each quad's first triangle runs from, from, to, and its second from, to, to.
        const middle = points => points.reduce((sum, point) => sum.add(point), new Vector3()).divideScalar(points.length)
        return [middle(part.filter((_, i) => i % 2 === 0).map(({ a }) => a)), middle(part.filter((_, i) => i % 2 === 0).map(({ c }) => c))]
      })
      for (const [upper, fore] of [ends.slice(0, 2), ends.slice(2)]) {
        near(upper[1].distanceTo(fore[0]), 0, 'elbow', 1e-5)
        const palm = [left, right].find(box => centre(box).distanceTo(fore[1]) < 1e-5)
        assert.ok(palm, 'forearm ends at a palm')
        assert.equal(palm === left, upper[0].x < 0, 'each hand on its own side')
        const lengths = [upper, fore].map(([from, to]) => from.distanceTo(to))
        for (const length of lengths) assert.ok(length > 0.28 && length < 0.4, `arm lengths ${lengths}`)
        const bend = upper[1].clone().sub(upper[0]).angleTo(fore[1].clone().sub(fore[0])) * 180 / Math.PI
        assert.ok(bend > 20 && bend < 150, `elbow bends ${bend} degrees`)
        assert.ok(upper[1].z < upper[0].z, 'elbow hangs below the shoulder')
      }
    }
  })
}

test('chisel: the left hand holds it upright on the stone and the mallet in the right comes down onto its head', () => {
  const form = { ...mason, pose: 'chisel' }
  const gaps = [0, 0.5, 1].map(motion => {
    const { of, stone, left, right } = drawn(form, motion)
    const [chisel, mallet, handle] = [[0, 12], [12, 24], [24, 32]].map(range => boundsOf(of('prop').slice(...range)))
    near(chisel.min.z, stone.max.z, 'tip on the stone')
    assert.ok(chisel.min.x > stone.min.x && chisel.max.x < stone.max.x && chisel.min.y > stone.min.y && chisel.max.y < stone.max.y)
    assert.ok(left.containsPoint(centre(chisel).setZ(centre(left).z)) && left.min.z > chisel.min.z && left.max.z < chisel.max.z, 'left grip')
    assert.ok(handle.intersectsBox(right) && handle.intersectsBox(mallet), 'right grip')
    assert.ok(!mallet.intersectsBox(left) && !right.intersectsBox(left), 'hands stay clear')
    near(centre(mallet).x, centre(chisel).x, 'over the chisel')
    near(centre(mallet).y, centre(chisel).y, 'over the chisel')
    return mallet.min.z - chisel.max.z
  })
  near(gaps[0], 0.22, 'raised')
  near(gaps[1], 0.11, 'half-way')
  near(gaps[2], 0, 'struck')
})

test('brush: the right hand draws the bristles across the top of the stone while the left steadies it', () => {
  const form = { ...mason, pose: 'brush' }
  const sweep = [0, 0.5, 1].map(motion => {
    const { of, stone, left, right } = drawn(form, motion)
    const bristles = boundsOf(of('hair').slice(-12))
    const handle = boundsOf(of('prop'))
    near(bristles.min.z, stone.max.z, 'bristles on the stone')
    assert.ok(bristles.min.x > stone.min.x && bristles.max.x < stone.max.x && bristles.min.y > stone.min.y && bristles.max.y < stone.max.y)
    assert.ok(handle.intersectsBox(right) && handle.intersectsBox(bristles), 'right grip')
    near(left.min.z, stone.max.z, 'left palm on the stone')
    assert.ok(!left.intersectsBox(bristles) && !left.intersectsBox(right), 'hands stay clear')
    return centre(bristles).x
  })
  near(sweep[0], 0.22, 'starts right')
  near(sweep[2], 0, 'ends at the middle')
})

test('the reach covers the widest point of either end of the stroke', () => {
  for (const pose of ['chisel', 'brush']) {
    const form = { ...mason, pose }
    const widest = Math.max(...[0, 1].flatMap(motion => drawn(form, motion).points.map(({ x, y }) => Math.hypot(x, y))))
    assert.ok(figureReach(form) >= widest && figureReach(form) - widest < 0.01, `${pose}: ${widest}`)
    assert.deepEqual(figureTriangles(form, 0).colours, figureTriangles(form, 1).colours)
  }
})
