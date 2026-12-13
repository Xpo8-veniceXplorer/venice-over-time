import assert from 'node:assert/strict'
import test from 'node:test'
import {
  animateMinZoom, boatDetail, boatPose, boatRoute, boatSpeed, boatsAnimate, highDetailMinZoom, highDetailReachM, minAnimatedRate,
  rowingInfluence, slowFrames, swayShare, tooSlowToAnimate,
} from '../src/boat-motion.js'

// A route with a right-angled bend and a dog-leg, the clearance narrowing round the bend.
const points = [[0, 0], [80, 0], [80, 60], [120, 90]]
const clear = [3, 2, 0.4, 5]
const gondola = { length: 10.8, speed: 1.3 }
const route = /** @type {import('../src/boat-motion.js').BoatRoute} */ (
  boatRoute(points, clear, { ...gondola, start: [40, 0], heading: 0 }))

/** The distance from a point to the route, and the distance along the route of its foot. @param {number} x @param {number} y */
function foot(x, y) {
  let best = { gap: Infinity, distance: 0 }
  let along = 0
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1]
    const [dx, dy] = [points[i][0] - ax, points[i][1] - ay]
    const length = Math.hypot(dx, dy)
    const u = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / length ** 2))
    const gap = Math.hypot(ax + u * dx - x, ay + u * dy - y)
    if (gap < best.gap) best = { gap, distance: along + u * length }
    along += length
  }
  return best
}
/** The smallest turn between two headings. @param {number} a @param {number} b */
const turnBetween = (a, b) => Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a)))
const samples = (/** @type {number} */ step) => Array.from({ length: Math.ceil(route.period / step) + 1 }, (_, i) => i * step)

test('a boat starts where it lies, facing along its bearing, and sets off the way its bow points', () => {
  const start = boatPose(route, 0)
  assert.ok(Math.hypot(start.x - 40, start.y) < 1e-9)
  assert.ok(turnBetween(start.heading, 0) < 1e-9)
  assert.ok(boatPose(route, 5).x > start.x)
  const back = /** @type {import('../src/boat-motion.js').BoatRoute} */ (
    boatRoute(points, clear, { ...gondola, start: [40, 0], heading: Math.PI * 0.9 }))
  const reversed = boatPose(back, 0)
  assert.ok(turnBetween(reversed.heading, Math.PI) < 1e-9)
  assert.ok(boatPose(back, 5).x < reversed.x)
})

test('a boat runs along the route line itself, both ways, with the clearance at its place', () => {
  for (const t of samples(0.25)) {
    const pose = boatPose(route, t)
    const { gap, distance } = foot(pose.x, pose.y)
    assert.ok(gap < 1e-6, `${gap} off the route at ${t} s`)
    assert.ok(distance >= -1e-9 && distance <= route.total + 1e-9)
    assert.ok(pose.clear >= 0.4 - 1e-9 && pose.clear <= 5 + 1e-9)
  }
  // Out along y = 0 heading east, and back along it heading west.
  const out = boatPose(route, 10)
  assert.ok(Math.abs(out.y) < 1e-9 && turnBetween(out.heading, 0) < 1e-6)
  const back = /** @type {import('../src/boat-motion.js').BoatRoute} */ (
    boatRoute(points, clear, { ...gondola, start: [40, 0], heading: Math.PI }))
  const home = boatPose(back, 10)
  assert.ok(Math.abs(home.y) < 1e-9 && turnBetween(home.heading, Math.PI) < 1e-6)
})

test('a boat’s heading turns smoothly through the bends and the turns at the ends', () => {
  const step = 0.05
  let previous = boatPose(route, 0)
  let largest = 0
  for (const t of samples(step).slice(1)) {
    const pose = boatPose(route, t)
    largest = Math.max(largest, turnBetween(previous.heading, pose.heading))
    assert.ok(Math.hypot(pose.x - previous.x, pose.y - previous.y) <= route.speed * step * 1.5 + 0.02, `jump at ${t} s`)
    previous = pose
  }
  // A heading snapping to each leg would turn 90° at the bend in one step.
  assert.ok(largest < 0.06, `turned ${largest} rad in ${step} s`)
})

test('a boat runs to each end, turns about its centre, and comes back once a period, forever', () => {
  assert.ok(Math.abs(route.period - 2 * (route.legTime + route.turnTime)) < 1e-9)
  assert.ok(route.turnTime >= 6)
  for (const t of [0, 13.7, 101, 377]) {
    const a = boatPose(route, t)
    const b = boatPose(route, t + 3 * route.period)
    assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 1e-6 && turnBetween(a.heading, b.heading) < 1e-6)
  }
  const visits = samples(0.1).map(t => boatPose(route, t))
  const first = Math.min(...visits.map(({ x, y }) => Math.hypot(x, y)))
  const last = Math.min(...visits.map(({ x, y }) => Math.hypot(x - 120, y - 90)))
  assert.ok(first < 1e-3 && last < 1e-3)
})

test('a boat stands still with no way on while it turns, and gathers way between the ends', () => {
  const visits = samples(0.1).map(t => boatPose(route, t))
  const turning = visits.filter(({ x, y }) => Math.hypot(x - 120, y - 90) < 1e-9 || Math.hypot(x, y) < 1e-9)
  assert.ok(turning.length > 2 * 6 / 0.1 * 0.8)
  assert.ok(turning.every(({ share }) => share === 0))
  // During a turn the heading sweeps half a circle about the same point.
  const sweep = turning.filter(({ x }) => x > 100)
  assert.ok(turnBetween(sweep[0].heading, sweep.at(-1).heading) > Math.PI * 0.9)
  assert.ok(visits.some(({ share }) => share === 1))
  assert.ok(visits.every(({ share }) => share >= 0 && share <= 1))
  // Full speed in the middle of the route, coming to rest at each end.
  assert.ok(boatPose(route, route.legTime - route.startTime - 0.01).share < 0.01)
})

test('a boat without a route or a speed has no motion and stays where it lies', () => {
  const lying = { ...gondola, start: [40, 0], heading: 0 }
  assert.equal(boatRoute(undefined, [], lying), undefined)
  assert.equal(boatRoute(points, clear, { ...lying, speed: undefined }), undefined)
  assert.equal(boatRoute(points, clear, { ...lying, speed: 0 }), undefined)
  assert.equal(boatRoute([[1, 1]], [2], lying), undefined)
  assert.equal(boatRoute([[1, 1], [1, 1]], [2, 2], lying), undefined)
})

test('each boat’s speed lies within a tenth of its type’s, the same every time', () => {
  for (const id of ['1846-a', '1846-b', '1846-c', 'x', '']) {
    const speed = boatSpeed(id, 3.6)
    assert.ok(speed >= 0.9 && speed <= 1.1)
    assert.equal(boatSpeed(id, 3.6), speed)
  }
  assert.notEqual(boatSpeed('1846-a', 3.6), boatSpeed('1846-b', 3.6))
})

test('each stroke carries a rowed boat about 5.5 m, at 10 to 20 strokes a minute', () => {
  const strokesIn = (/** @type {string} */ id, /** @type {number} */ speed) => {
    const values = Array.from({ length: 6000 }, (_, i) => rowingInfluence(id, i * 0.01, speed))
    assert.ok(values.every(value => value >= 0 && value <= 1))
    assert.ok(Math.max(...values) > 0.99 && Math.min(...values) < 0.01)
    return values.filter((value, i) => i && values[i - 1] < 0.5 && value >= 0.5).length
  }
  for (const id of ['1846-gondola-1', '1997-w-abc', 'today-w-xyz']) {
    // A gondola at 4 km/h takes Cherini's 10–13 strokes a minute; one at 6.5 km/h about 20, each stroke still 5–6 m.
    const cruising = strokesIn(id, 4 / 3.6)
    assert.ok(cruising >= 10 && cruising <= 13, id + ': ' + cruising + ' strokes a minute at 4 km/h')
    const fast = strokesIn(id, 6.5 / 3.6)
    assert.ok(fast >= 18 && fast <= 21, id + ': ' + fast + ' strokes a minute at 6.5 km/h')
    assert.ok(fast * 5 <= 6.5 / 3.6 * 60 && 6.5 / 3.6 * 60 <= fast * 6.2, id + ': each stroke about 5.5 m')
    // A slow, heavy barge strokes no slower than 10 a minute, with shorter strokes; nothing strokes faster than 20.
    assert.ok(strokesIn(id, 2 / 3.6) >= 9)
    assert.ok(strokesIn(id, 8 / 3.6) <= 20)
  }
  // The bounds hold for every boat, its own small variation included.
  for (let i = 0; i < 200; i++) {
    for (const speed of [0.3, 3]) {
      const values = Array.from({ length: 6000 }, (_, k) => rowingInfluence('w-' + i, k * 0.01, speed))
      const strokes = values.filter((value, k) => k && values[k - 1] < 0.5 && value >= 0.5).length
      assert.ok(strokes >= 9 && strokes <= 20, 'w-' + i + ' at ' + speed + ' m/s: ' + strokes)
    }
  }
})

test('boats rock least in a rio and most in open water, and long vessels least', () => {
  assert.ok(swayShare('rio', false, 10) < swayShare('canal', false, 10))
  assert.ok(swayShare('canal', false, 10) < swayShare('open', false, 10))
  assert.equal(swayShare('rio', true, 10), swayShare('canal', false, 10))
  assert.ok(swayShare('open', false, 59) < swayShare('open', false, 20))
  assert.ok(swayShare('open', false, 20) < swayShare('open', false, 10))
})

test('the boats animate only in the plain view, with motion allowed, while the city is close', () => {
  const plain = { grade: false, reducedMotion: false, hidden: false, zoom: 17 }
  assert.equal(boatsAnimate(plain), true)
  assert.equal(boatsAnimate({ ...plain, grade: true }), false)
  assert.equal(boatsAnimate({ ...plain, reducedMotion: true }), false)
  assert.equal(boatsAnimate({ ...plain, hidden: true }), false)
  assert.equal(boatsAnimate({ ...plain, zoom: animateMinZoom }), true)
  assert.equal(boatsAnimate({ ...plain, zoom: animateMinZoom - 0.01 }), false)
})

test('a boat draws its full mesh only near the centre of a close view', () => {
  assert.equal(boatDetail(highDetailMinZoom, 0), 'high')
  assert.equal(boatDetail(18, highDetailReachM), 'high')
  assert.equal(boatDetail(18, highDetailReachM + 1), 'low')
  assert.equal(boatDetail(highDetailMinZoom - 0.01, 10), 'low')
})

test('boats keep still on a device that cannot draw them often enough once the map has settled', () => {
  const every = (/** @type {number} */ ms, /** @type {number} */ from, /** @type {number} */ until) =>
    Array.from({ length: Math.floor((until - from) / ms) }, (_, i) => from + (i + 1) * ms)
  /** Whether a trace of frame times stops the boats at any of its frames, judging the frames drawn so far each time. */
  const trips = (/** @type {number[]} */ trace) =>
    trace.some((_, i) => tooSlowToAnimate(trace.slice(Math.max(0, i + 1 - slowFrames), i + 1)))
  // A display drawing 60 times a second keeps them moving; software drawing 5 times a second stops them.
  assert.equal(trips(every(1000 / 60, 0, 9000)), false)
  assert.equal(trips(every(200, 0, 9000)), true)
  // Too few frames say nothing yet, and a rate just above the limit does not stop them.
  assert.equal(tooSlowToAnimate(every(200, 0, 200 * (slowFrames - 1))), false)
  assert.equal(trips(every(1000 / minAnimatedRate - 1, 0, 9000)), false)
  // A device that keeps dropping frames, 50, 50 and 200 ms apart, draws ten a second and stops them.
  const stuttering = every(300, 0, 9000).flatMap(time => [time - 250, time - 200, time])
  assert.equal(trips(stuttering), true)
  // A single long stall on a capable device, at 60 or at 15 frames a second, wherever it falls and however long, does
  // not stop them.
  for (const rate of [60, 15]) {
    for (const stall of [1700, 4100, 10000]) {
      for (const from of [500, 1000, 2000, 2500, 3000, 4000]) {
        const stalled = [...every(1000 / rate, 0, from), ...every(1000 / rate, from + stall, from + stall + 6000)]
        assert.equal(trips(stalled), false, `${rate} fps, a ${stall} ms stall at ${from} ms`)
      }
    }
  }
})
