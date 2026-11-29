import assert from 'node:assert/strict'
import test from 'node:test'
import { Raycaster, Vector3 } from 'three'
import { landmarkDefinitions } from '../src/city-landmarks.js'

function rialto(edition) {
  const definition = landmarkDefinitions(edition).find(({ id }) => id === 'ponte-di-rialto')
  const model = definition.build(false)
  model.updateMatrixWorld(true)
  const surface = (x, y) => new Raycaster(new Vector3(x, y, 40), new Vector3(0, 0, -1)).intersectObject(model)[0]?.point.z
  return { bearing: definition.bearing, surface }
}

test('the stone Rialto lies on the 130° axis of the CTRN and OSM outlines', () => {
  assert.equal(rialto('1500').bearing, 42)
  for (const edition of ['c1729', '1846', 'today']) assert.equal(rialto(edition).bearing, 40, edition)
})

test('the Rialto side lanes fall 4.8–5.0 m from the crown to 21.24 m out, as on Tav. IV', () => {
  for (const edition of ['1846', 'today']) {
    const { surface } = rialto(edition)
    for (const [x, y] of [[-21.24, 9.845], [21.24, -9.845]]) {
      const drop = surface(0, y) - surface(x, y)
      assert.ok(drop > 4.6 && drop < 5.2, `${edition} at ${x}: ${drop}`)
    }
  }
})

test('every Rialto end flight steps down from its landing to the quay', () => {
  // A point on each landing and the direction its flight descends.
  const flights = [
    [[-25, 2.5], [-1, 0]], [[-24.5, -11.5], [0, -1]],
    [[24, 0.2], [1, 0]], [[23.7, -11.5], [0, -1]], [[23.7, 11.5], [0, 1]],
  ]
  for (const edition of ['1846', 'today']) {
    const { surface } = rialto(edition)
    for (const [[x, y], [dx, dy]] of flights) {
      const heights = []
      for (let s = 0; s < 20; s += 0.05) {
        const z = surface(x + dx * s, y + dy * s)
        if (z === undefined) break
        heights.push(z)
      }
      const label = `${edition} flight from ${x}, ${y}`
      assert.ok(heights[0] > 3.8, label)
      assert.ok(heights.at(-1) < 0.15, label)
      assert.ok(heights.every((z, i) => i === 0 || (z < heights[i - 1] + 1e-6 && heights[i - 1] - z < 0.15)), label)
    }
  }
})
