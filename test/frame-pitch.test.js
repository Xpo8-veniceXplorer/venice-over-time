import assert from 'node:assert/strict'
import test from 'node:test'
import { framePitchLimit, lagoonBounds } from '../src/lagoon-coverage.js'

const desktop = { width: 1540, height: 700 }
const lagoon = [12.38, 45.445]
const limit = (center, zoom, bearing, size = desktop) => framePitchLimit({ center, zoom, bearing, ...size }, lagoonBounds)

test('a view of most of the lagoon lies nearly flat, and the tilt returns as the view closes in', () => {
  const limits = [12, 12.5, 13, 13.5, 14].map(zoom => limit(lagoon, zoom, 20))
  assert.ok(limits[0] < 15, `zoom 12 allows ${limits[0]}°`)
  assert.ok(limits[1] > limits[0] && limits[1] < 60, `zoom 12.5 allows ${limits[1]}°`)
  assert.deepEqual(limits.slice(3), [60, 60])
  assert.deepEqual(limits, limits.toSorted((a, b) => a - b))
})

test('the opening camera at Rialto keeps its full tilt', () => {
  assert.equal(limit([12.33593, 45.43804], 14.6, 45), 60)
})

test('a view beside the frame may tilt away from its edge but not towards it', () => {
  const tablet = { width: 1280, height: 640 }
  const north = [12.4, 45.545]
  assert.ok(limit(north, 14.6, 0, tablet) < 60)
  assert.equal(limit(north, 14.6, 180, tablet), 60)
  const east = [12.505, 45.44]
  assert.ok(limit(east, 14.6, 90, tablet) < 60)
  assert.equal(limit(east, 14.6, 270, tablet), 60)
})

test('a view wider than the frame stays level', () => {
  assert.equal(limit(lagoon, 11.5, 0), 0)
})
