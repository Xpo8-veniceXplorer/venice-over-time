import assert from 'node:assert/strict'
import test from 'node:test'
import { frameDistribution } from '../src/orbit-benchmark.js'

test('frame distribution uses rendered intervals, including slow outliers', () => {
  assert.equal(frameDistribution([1]), null)
  assert.deepEqual(frameDistribution([0, 10, 20, 30, 80]), {
    frames: 4, fps: 50, medianMs: 10, p95Ms: 50, worstMs: 50,
  })
})
