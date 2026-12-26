import assert from 'node:assert/strict'
import { test } from 'node:test'
import { datumGroups, deriveSeaLevels, readLedger } from '../scripts/early-sea-levels.mjs'

const ledger = readLedger()
const groups = datumGroups(ledger)
const vacchi = ledger.points.filter(point => point.source === 'vacchi2016')
const rowOf = point => Number(point.id.match(/^vacchi2016-row(\d+)$/)[1])
const near = (actual, expected, message) =>
  assert.ok(Math.abs(actual - expected) < 1e-9, `${message}: ${actual}, expected ${expected}`)

// Vacchi et al. (2016) workbook, column O: sample depth in metres. McClennen and
// Housley (2006, table 2) measured these depths below 1897 mean sea level (ZMPS),
// but the workbook's altitude (column N) is 0.23 m minus the depth.
const depthBelowZmps = {
  595: 2.49, 596: 2.82, 597: 1.97, 598: 2.2, 599: 2.4, 600: 3.2,
  601: 3.3, 602: 3.6, 603: 3.18, 604: 2.89, 605: 3.34, 606: 2.62,
}
const surveyRows = Object.keys(depthBelowZmps).map(Number)

test('the ledger keeps the compiled heights of rows 595–606, 0.23 m minus each depth', () => {
  for (const row of surveyRows) {
    const point = vacchi.find(entry => rowOf(entry) === row)
    near(point.sampleAltitudeM, 0.23 - depthBelowZmps[row], `row ${row}`)
  }
})

test('rows 595–606 convert to their depth below ZMPS by −0.23 m alone', () => {
  for (const row of surveyRows) {
    const point = vacchi.find(entry => rowOf(entry) === row)
    const { low, high, offset, sigma } = groups[point.datumGroup]
    for (const value of [low, high, offset]) near(value, -0.23, `row ${row} offset`)
    near(sigma, 0, `row ${row} offset uncertainty`)
    near(point.sampleAltitudeM + offset, -depthBelowZmps[row], `row ${row} height`)
  }
})

test('row 597 converts to the top of its surveyed sample, −1.995 to −1.970 m ZMPS', () => {
  const point = vacchi.find(entry => rowOf(entry) === 597)
  near(point.sampleAltitudeM + groups[point.datumGroup].offset, -1.97, 'row 597')
})

test('every other Vacchi row keeps the span of the three standard ties', () => {
  const others = vacchi.filter(point => !surveyRows.includes(rowOf(point)))
  assert.equal(others.length, vacchi.length - surveyRows.length)
  for (const point of others) {
    const { low, high, offset } = groups[point.datumGroup]
    near(low, 0, `${point.id} low`)
    near(high, 0.33, `${point.id} high`)
    near(offset, 0.165, `${point.id} offset`)
  }
})

test('an IGM42 height of 0 is +0.2356 m ZMPS', () => {
  const { igm42 } = datumGroups({ ...ledger, datumGroups: [{ id: 'igm42', ties: ['igm1942'] }] })
  near(0 + igm42.offset, 0.2356, 'IGM42 zero')
  near(igm42.sigma, 0, 'a single tie has no spread')
})

test('the fitted levels apply the −0.23 m once', () => {
  // The same rows, already lowered to ZMPS and given a zero offset, must fit the same levels.
  const converted = {
    ...ledger,
    datumGroups: [...ledger.datumGroups, { id: 'already-zmps', ties: ['zmps'] }],
    points: ledger.points.map(point => point.source === 'vacchi2016' && surveyRows.includes(rowOf(point))
      ? { ...point, rslM: point.rslM - 0.23, datumGroup: 'already-zmps' }
      : point),
  }
  assert.deepEqual(deriveSeaLevels(ledger).editions, deriveSeaLevels(converted).editions)
})
