import assert from 'node:assert/strict'
import test from 'node:test'
import { Raycaster, Vector3 } from 'three'
import { landmarkDefinitions } from '../src/city-landmarks.js'

function rialto(edition, overview = false) {
  const definition = landmarkDefinitions(edition).find(({ id }) => id === 'ponte-di-rialto')
  const model = definition.build(overview)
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
  // A point on each landing, the direction its flight descends and the
  // distance from that point to the flight's foot: 29 treads of 0.32 m.
  const flights = [
    [[-25, 2.5], [-1, 0], 10.48], [[-24.5, -11.5], [0, -1], 9.655],
    [[24, 0.2], [1, 0], 9.78], [[23.7, -11.5], [0, -1], 9.655], [[23.7, 11.5], [0, 1], 9.655],
  ]
  for (const edition of ['1846', 'today']) {
    for (const overview of [false, true]) {
      const { surface } = rialto(edition, overview)
      for (const [[x, y], [dx, dy], foot] of flights) {
        const label = `${edition}${overview ? ' overview' : ''} flight from ${x}, ${y}`
        const heights = []
        let last = 0
        for (let s = 0; s < foot + 0.2; s += 0.02) {
          const z = surface(x + dx * s, y + dy * s)
          if (z === undefined) continue
          heights.push(z)
          last = s
        }
        assert.ok(Math.abs(last - foot) < 0.03, `${label}: foot at ${last}`)
        assert.ok(heights.every((z, i) => i === 0 || z < heights[i - 1] + 1e-6), label)
        // The landing and 29 treads, each one equal riser below the last.
        const levels = [...new Set(heights.map(z => z.toFixed(3)))].map(Number)
        assert.equal(levels.length, 30, label)
        assert.ok(levels[0] > 3.8 && levels.at(-1) > 0.12 && levels.at(-1) < 0.14, label)
        assert.ok(levels.every((z, i) => i === 0 || Math.abs(levels[i - 1] - z - levels.at(-1)) < 0.002), label)
      }
    }
  }
})
