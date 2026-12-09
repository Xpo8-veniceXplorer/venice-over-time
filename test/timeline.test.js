import assert from 'node:assert/strict'
import test from 'node:test'
import { editions } from '../src/catalog.js'
import { eraBands, nearestStop, timelinePositions } from '../src/timeline.js'

const gaps = positions => positions.slice(1).map((position, i) => position - positions[i])
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} ≠ ${expected}`)

test('editions sit by year from one end of the track to the other', () => {
  const positions = timelinePositions([1000, 1100, 1300, 1700], 0.1)
  close(positions[0], 0)
  close(positions.at(-1), 1)
  // No gap is short enough to clamp, so the positions follow the years exactly.
  positions.forEach((position, i) => close(position, ([1000, 1100, 1300, 1700][i] - 1000) / 700))
})

test('close editions keep the minimum gap and the rest share the track by year', () => {
  const years = [421, 540, 700, 840, 1200, 1346, 1500, 1729, 1846, 1863, 1886, 1913, 1997, 2026]
  const positions = timelinePositions(years, 0.05)
  close(positions.at(-1), 1)
  for (const gap of gaps(positions)) assert.ok(gap >= 0.05 - 1e-9, `gap ${gap}`)
  const [, ...spans] = years.map((year, i) => year - years[i - 1])
  const unclamped = gaps(positions).map((gap, i) => [gap, spans[i]]).filter(([gap]) => gap > 0.05 + 1e-9)
  // Every gap above the minimum is the same multiple of its years.
  for (const [gap, span] of unclamped) close(gap / span, unclamped[0][0] / unclamped[0][1])
  // 1846 to 1863 is clamped to the minimum, while c. 840 to c. 1200 keeps its 360 years.
  close(positions[9] - positions[8], 0.05)
  assert.ok(positions[4] - positions[3] > 0.15)
})

test('a minimum gap the track cannot hold spaces the editions evenly', () => {
  const positions = timelinePositions([1800, 1801, 1802, 1803], 0.5)
  positions.forEach((position, i) => close(position, i / 3))
})

test('editions that share one year with no minimum gap are spaced evenly', () => {
  assert.deepEqual(timelinePositions([1500, 1500], 0), [0, 1])
  assert.deepEqual(timelinePositions([1500, 1500, 1500], 0), [0, 0.5, 1])
})

test('one edition or none still has a position', () => {
  assert.deepEqual(timelinePositions([1500]), [0])
  assert.deepEqual(timelinePositions([]), [])
})

test('an inserted edition gets its own stop without moving the order', () => {
  const years = editions('en').map(era => era.year)
  const inserted = [...years.slice(0, 4), 1000, 1100, ...years.slice(4, 7), 1600, ...years.slice(7)]
  for (const list of [years, inserted]) {
    const positions = timelinePositions(list)
    const minimum = 0.75 / (list.length - 1)
    assert.equal(positions.length, list.length)
    for (const gap of gaps(positions)) assert.ok(gap >= minimum - 1e-9)
  }
})

test('the nearest stop wins a drag along the track', () => {
  const positions = [0, 0.2, 0.5, 1]
  assert.equal(nearestStop(positions, 0), 0)
  assert.equal(nearestStop(positions, 0.09), 0)
  assert.equal(nearestStop(positions, 0.11), 1)
  assert.equal(nearestStop(positions, 0.7), 2)
  assert.equal(nearestStop(positions, 0.8), 3)
  assert.equal(nearestStop(positions, 1), 3)
})

test('era bands group the editions by year and follow inserted editions', () => {
  const eras = editions('en')
  const named = bands => bands.map(({ id, first, last }) => [id, eras[first]?.id, eras[last]?.id])
  assert.deepEqual(named(eraBands(eras)), [
    ['lagoon', '421', 'c840'], ['medieval', 'c1200', 'c1346'], ['republic', '1500', 'c1729'], ['modern', '1846', 'today'],
  ])
  const later = eraBands([{ year: 421 }, { year: 1000 }, { year: 1100 }, { year: 1600 }, { year: 1797 }])
  assert.deepEqual(later.map(({ id, first, last }) => [id, first, last]),
    [['lagoon', 0, 0], ['medieval', 1, 2], ['republic', 3, 3], ['modern', 4, 4]])
  assert.deepEqual(eraBands([{ year: 1846 }, { year: 1913 }]).map(band => band.id), ['modern'])
})
