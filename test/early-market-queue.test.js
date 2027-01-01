import assert from 'node:assert/strict'
import test from 'node:test'
import { queueStep } from '../src/early-market-queue.js'

const lanes = [
  { bearing: 252, walkM: 5, face: 312, arrive: 0, leave: 24, speed: 1 },
  { bearing: 230, walkM: 4, face: 310, arrive: 3, leave: 26, speed: 0.9 },
  { bearing: 210, walkM: 5, face: 314, arrive: 6, leave: 28, speed: 1.05 },
  { bearing: 191, walkM: 4, face: 311, arrive: 8.5, leave: 30, speed: 0.95 },
]
const near = (actual, expected, message, tolerance = 1e-6) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${message}: ${actual}, expected ${expected}`)
/** The compass heading after the baked rotation and the turn. */
const heading = (bearing, turn) => (((bearing - turn * 180 / Math.PI) % 360) + 360) % 360

test('each customer keeps the timetable in both cycles', () => {
  lanes.forEach(({ bearing, walkM, face, arrive, leave, speed }, index) => {
    const walkS = walkM / speed
    const reached = arrive + 1.3 + walkS
    for (const cycle of [0, 44]) {
      for (const [name, time, distance, faces] of [
        ['waits outside', arrive, walkM, bearing],
        ['has turned inward', arrive + 1.3, walkM, bearing - 180],
        ['is halfway in', arrive + 1.3 + walkS / 2, walkM / 2, bearing - 180],
        ['reaches the queue', reached, 0, bearing - 180],
        ['faces the head', reached + 1.3, 0, face],
        ['still faces the head', leave, 0, face],
        ['has turned to the lane', leave + 1.3, 0, bearing],
        ['is halfway out', leave + 1.3 + walkS / 2, walkM / 2, bearing],
        ['is outside again', leave + 1.3 + walkS, walkM, bearing],
        ['ends the cycle outside', 43.999, walkM, bearing],
      ]) {
        const pose = queueStep(index, bearing, walkM, cycle + time)
        near(pose.distance, distance, `${index} ${name}, distance`)
        near(heading(bearing, pose.turn), faces, `${index} ${name}, heading`, 1e-3)
      }
    }
  })
})

test('customers move smoothly, walk the way they face and turn on the spot', () => {
  const dt = 0.01
  lanes.forEach(({ bearing, walkM, speed }, index) => {
    let last = queueStep(index, bearing, walkM, 0)
    let walked = 0
    for (let i = 1; i <= 88 / dt; i++) {
      const label = `${index} at ${i * dt} s`
      const pose = queueStep(index, bearing, walkM, i * dt)
      const moved = pose.distance - last.distance
      const turned = pose.turn - last.turn
      walked += Math.abs(moved)
      assert.ok(pose.distance >= 0 && pose.distance <= walkM, label)
      assert.ok(Math.abs(moved) <= speed * dt + 1e-9, `${label} jumps ${moved} m`)
      // The fastest moment of an eased half-turn over 1.3 s.
      assert.ok(Math.abs(turned) <= 1.5 * Math.PI / 1.3 * dt + 1e-9, `${label} snaps ${turned} rad`)
      near(pose.stride, Math.sin(2 * Math.PI * walked), `${label}, stride`)
      if (Math.abs(moved) > 1e-9) {
        near(Math.cos(pose.turn), Math.sign(moved), `${label}, walks the way it faces`, 1e-3)
        // A sample can straddle the moment a turn ends and a walk starts.
        assert.ok(Math.abs(turned) < 1e-3, `${label} turns while walking`)
      }
      last = pose
    }
    near(walked, 4 * walkM, `${index} walks in and out twice`)
  })
})

test('without motion the queue stands in place facing its head', () => {
  lanes.forEach(({ bearing, walkM, face }, index) => {
    const pose = queueStep(index, bearing, walkM, null)
    assert.equal(pose.distance, 0)
    assert.equal(pose.stride, 0)
    near(heading(bearing, pose.turn), face, `${index} heading`)
    // Zero seconds is a moment of the animation, not the still pose.
    assert.equal(queueStep(index, bearing, walkM, 0).distance, walkM)
  })
})
