import assert from 'node:assert/strict'
import test from 'node:test'
import controls from '../research/data/woodcut-controls.json' with { type: 'json' }
import places from '../research/data/places.json' with { type: 'json' }
import { heldOutErrors, woodcutAlignment } from '../scripts/woodcut-alignment.mjs'

test('woodcut pin controls retain the seven original positions and resolve to atlas places', () => {
  assert.deepEqual(controls.proof, { width: 3400, height: 1637 })
  const originals = [
    ['ponte-di-rialto', 1242, 628], ['arsenale', 2313, 957], ['piazza-san-marco', 1250, 918],
    ['campanile-di-san-marco', 1334, 934], ['basilica-di-san-marco', 1448, 899],
    ['palazzo-ducale', 1468, 945], ['san-giorgio-maggiore', 1618, 1318],
  ]
  assert.deepEqual(controls.points.slice(0, 7).map(({ id, pixel }) => [id, ...pixel]), originals)
  const atlasIds = new Set(places.map(({ id }) => id))
  const published = controls.points.filter(({ marker }) => marker)
  assert.ok(published.every(({ id, pixel: [x, y] }) => atlasIds.has(id)
    && x >= 0 && x < controls.proof.width && y >= 0 && y < controls.proof.height))
  assert.ok(published.some(({ id }) => id === 'basilica-dei-frari'))
})

test('leave-one-out affine alignment recovers a synthetic plane without using the check as a control', () => {
  const inputs = [[0, 0], [20, 0], [0, 5], [20, 5]].map(([x, y], index) => ({
    id: String(index), pixel: [x, y], meters: [2 * x - y + 3, x + 3 * y - 10],
  }))
  const result = heldOutErrors(inputs)
  assert.equal(result.checks.length, 4)
  assert.ok(result.checks.every(({ fitIds, id, meters }) => fitIds.length === 3 && !fitIds.includes(id) && meters < 1e-9))
  assert.equal(heldOutErrors(inputs.slice(0, 3)).status, 'insufficient-controls')
  const line = inputs.map((point, index) => ({ ...point, pixel: [index, index] }))
  assert.equal(heldOutErrors(line).status, 'degenerate-fold')
})

test('the Cleveland impression gives diagnostic error bounds in each registered area', () => {
  const results = woodcutAlignment()
  assert.deepEqual(Object.keys(results), ['basin', 'east', 'west'])
  assert.ok(Object.values(results).every(({ checks, p90Meters }) =>
    new Set(checks.map(({ id }) => id)).size === checks.length
    && checks.every(({ id, fitIds }) => !fitIds.includes(id))
    && Number.isFinite(p90Meters) && p90Meters > 3))
  assert.ok(results.east.p90Meters > results.basin.p90Meters)
  assert.ok(results.west.p90Meters > results.basin.p90Meters)
})
