// Derive each early edition's low, working and high mean sea level (m ZMPS)
// from the index-point ledger. Run with `node scripts/early-sea-levels.mjs`
// to rewrite data/early-lagoon/sea-levels.json, then rebuild the terrain.
import { readFileSync, writeFileSync } from 'node:fs'
import process from 'node:process'
import { URL, pathToFileURL } from 'node:url'

const ledgerFile = new URL('../data/early-lagoon/sea-level-index-points.json', import.meta.url)
const outputFile = new URL('../data/early-lagoon/sea-levels.json', import.meta.url)

export const editionYears = { '421': 421, c540: 540, c700: 700, c840: 840, c1200: 1200, c1346: 1346 }
// Index points from the last 3,000 years bracket the editions by about
// 1,500 years on the older side. The compilation has none after AD 1424.
export const windowCalBP = 3000
const northLatitude = 45.46
const centreYear = 1000
const round = (value, digits = 2) => Number(value.toFixed(digits))

export function fitPoints(ledger) {
  const [west, south, east, north] = ledger.extent
  return ledger.points.filter(point => point.source === 'vacchi2016' &&
    ['intercalated', 'basal'].includes(point.indexType) &&
    point.lon >= west && point.lon <= east && point.lat >= south && point.lat <= north &&
    (point.calBP[0] + point.calBP[1]) / 2 <= windowCalBP)
}

function invert(matrix) {
  const size = matrix.length
  const rows = matrix.map((row, i) => [...row, ...row.map((_, j) => Number(i === j))])
  for (let column = 0; column < size; column++) {
    const pivot = rows.slice(column).reduce((best, row, i) =>
      Math.abs(row[column]) > Math.abs(rows[best][column]) ? i + column : best, column)
    ;[rows[column], rows[pivot]] = [rows[pivot], rows[column]]
    const scale = rows[column][column]
    rows[column] = rows[column].map(value => value / scale)
    for (let row = 0; row < size; row++) {
      if (row === column) continue
      const factor = rows[row][column]
      rows[row] = rows[row].map((value, i) => value - factor * rows[column][i])
    }
  }
  return rows.map(row => row.slice(size))
}

// Weighted least squares of RSL on time in ka from AD 1000. Each point's
// calibrated 2σ range gives an age σ of a quarter of its width, which enters
// the weight through the fitted rate (effective variance), iterated to a
// fixed point. Published vertical errors count as one standard deviation and
// scale up, never down, when the scatter exceeds them.
function weightedFit(points, columns) {
  let rate = 0
  let result
  for (let iteration = 0; iteration < 100; iteration++) {
    const rows = points.map(columns)
    const weights = points.map(point => {
      const ageSigma = (point.calBP[1] - point.calBP[0]) / 4 / 1000
      return 1 / (point.rslErrorM ** 2 + (rate * ageSigma) ** 2)
    })
    const normal = rows[0].map((_, i) => rows[0].map((_, j) =>
      rows.reduce((sum, row, k) => sum + weights[k] * row[i] * row[j], 0)))
    const covariance = invert(normal)
    const moments = rows[0].map((_, i) => rows.reduce((sum, row, k) => sum + weights[k] * row[i] * points[k].rslM, 0))
    const beta = covariance.map(row => row.reduce((sum, value, j) => sum + value * moments[j], 0))
    const chiSquare = rows.reduce((sum, row, k) =>
      sum + weights[k] * (points[k].rslM - row.reduce((fit, value, j) => fit + value * beta[j], 0)) ** 2, 0)
    result = { beta, covariance, reducedChiSquare: chiSquare / (points.length - beta.length) }
    if (Math.abs(beta[1] - rate) < 1e-12) break
    rate = beta[1]
  }
  const inflation = Math.max(1, result.reducedChiSquare)
  return { ...result, covariance: result.covariance.map(row => row.map(value => value * inflation)) }
}

export function deriveSeaLevels(ledger) {
  const points = fitPoints(ledger)
  const time = year => (year - centreYear) / 1000
  const { beta, covariance, reducedChiSquare } = weightedFit(points, point =>
    [1, time(1950 - (point.calBP[0] + point.calBP[1]) / 2)])
  // The compiled "MSL" has no stated benchmark. Spread a uniform offset over
  // every tie in the ledger, from compiled-minus-survey to recent mean sea level.
  const offsets = ledger.datumTies.flatMap(tie => tie.offsetRangeM ?? [tie.offsetM])
  const [low, high] = [Math.min(...offsets), Math.max(...offsets)]
  const datumOffset = (low + high) / 2
  const datumSigma = (high - low) / Math.sqrt(12)
  const north = weightedFit(points, point =>
    [1, time(1950 - (point.calBP[0] + point.calBP[1]) / 2), Number(point.lat >= northLatitude)])
  const editions = Object.fromEntries(Object.entries(editionYears).map(([eraId, year]) => {
    const x = time(year)
    const working = beta[0] + beta[1] * x + datumOffset
    const fitVariance = covariance[0][0] + 2 * x * covariance[0][1] + x * x * covariance[1][1]
    const sigma = Math.sqrt(fitVariance + datumSigma ** 2)
    const dated = points.filter(point => 1950 - point.calBP[1] <= year && year <= 1950 - point.calBP[0])
    return [eraId, {
      year,
      low: round(working - sigma),
      working: round(working),
      high: round(working + sigma),
      sigmaM: round(sigma),
      indexPointIds: dated.map(point => point.id),
    }]
  }))
  const northSigma = Math.sqrt(north.covariance[2][2])
  return {
    format: 1,
    ledger: 'sea-level-index-points.json',
    method: 'Weighted linear fit of the Venice-lagoon index points of the last 3,000 years, converted to ZMPS; working is the fitted mean at the edition year and low and high are ±1σ, combining the fit and datum-tie uncertainty.',
    fit: {
      points: points.length,
      rateMmPerYear: round(beta[1]),
      reducedChiSquare: round(reducedChiSquare),
      datumOffsetM: round(datumOffset, 3),
      datumSigmaM: round(datumSigma, 3),
    },
    north: {
      latitudeFrom: northLatitude,
      offsetM: round(north.beta[2]),
      sigmaM: round(northSigma),
      resolved: Math.abs(north.beta[2]) > 2 * northSigma,
    },
    editions,
  }
}

export function readLedger() {
  return JSON.parse(readFileSync(ledgerFile, 'utf8'))
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  writeFileSync(outputFile, JSON.stringify(deriveSeaLevels(readLedger()), null, 2) + '\n')
}
