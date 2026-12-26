// Derive each early edition's low, working and high mean sea level (m ZMPS)
// from the index-point ledger. Run with `node scripts/early-sea-levels.mjs`
// to rewrite research/data/early-lagoon/sea-levels.json, then rebuild the terrain.
import { readFileSync, realpathSync, writeFileSync } from 'node:fs'
import process from 'node:process'
import { URL, fileURLToPath } from 'node:url'

const ledgerFile = new URL('../research/data/early-lagoon/sea-level-index-points.json', import.meta.url)
const outputFile = new URL('../research/data/early-lagoon/sea-levels.json', import.meta.url)

export const editionYears = { '421': 421, c540: 540, c700: 700, c840: 840, c1000: 1000, c1050: 1050, c1100: 1100, c1120: 1120, c1160: 1160, c1200: 1200, c1346: 1346 }
// Index points from the last 3,000 years bracket the editions by about
// 1,500 years on the older side. The compilation has none after AD 1424.
export const windowCalBP = 3000
const sensitivityWindows = [2500, 3000, 3500, 4000, 4500]
const northLatitude = 45.46
const centreYear = 1000
const round = (value, digits = 2) => Number(value.toFixed(digits))
const time = year => (year - centreYear) / 1000
const midYear = point => 1950 - (point.calBP[0] + point.calBP[1]) / 2
const reference = point => point.originalReference.split(';')[0].trim()

export function fitPoints(ledger, window = windowCalBP) {
  const [west, south, east, north] = ledger.extent
  return ledger.points.filter(point => point.source === 'vacchi2016' &&
    ['intercalated', 'basal'].includes(point.indexType) &&
    point.lon >= west && point.lon <= east && point.lat >= south && point.lat <= north &&
    (point.calBP[0] + point.calBP[1]) / 2 <= window)
}

// Each datum group spans the ties that could apply to its compiled heights.
// The conversion takes the middle of that span, with a uniform uncertainty.
export function datumGroups(ledger) {
  const ties = Object.fromEntries(ledger.datumTies.map(tie => [tie.id, tie.offsetRangeM ?? [tie.offsetM]]))
  return Object.fromEntries(ledger.datumGroups.map(group => {
    const offsets = group.ties.flatMap(id => ties[id])
    const [low, high] = [Math.min(...offsets), Math.max(...offsets)]
    return [group.id, { low, high, offset: (low + high) / 2, sigma: (high - low) / Math.sqrt(12) }]
  }))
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

// Weighted least squares of RSL on time in ka from AD 1000, treating points as
// independent. We assume each calibrated range spans ±2σ, so a quarter of
// its width enters the weight through the fitted rate (effective variance),
// iterated to a fixed point. We treat each vertical error as one standard
// deviation. The workbook gives no confidence level for that column.
function weightedFit(points, values, columns) {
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
    const unscaled = invert(normal)
    const moments = rows[0].map((_, i) => rows.reduce((sum, row, k) => sum + weights[k] * row[i] * values[k], 0))
    const beta = unscaled.map(row => row.reduce((sum, value, j) => sum + value * moments[j], 0))
    const chiSquare = rows.reduce((sum, row, k) =>
      sum + weights[k] * (values[k] - row.reduce((fit, value, j) => fit + value * beta[j], 0)) ** 2, 0)
    result = { beta, unscaled, rows, weights, reducedChiSquare: chiSquare / (points.length - beta.length) }
    if (Math.abs(beta[1] - rate) < 1e-12) break
    rate = beta[1]
  }
  const inflation = Math.max(1, result.reducedChiSquare)
  return { ...result, covariance: result.unscaled.map(row => row.map(value => value * inflation)) }
}

function fitLevels(ledger, { window = windowCalBP, exclude = '', datum = 'offset' } = {}) {
  const groups = datumGroups(ledger)
  const points = fitPoints(ledger, window).filter(point => reference(point) !== exclude)
  const values = points.map(point => point.rslM + groups[point.datumGroup][datum])
  const fit = weightedFit(points, values, point => [1, time(midYear(point))])
  return { points, groups, fit, values }
}

function working(levels, year) {
  return levels.fit.beta[0] + levels.fit.beta[1] * time(year)
}

function workingByEdition(levels) {
  return Object.fromEntries(Object.entries(editionYears).map(([eraId, year]) => [eraId, round(working(levels, year))]))
}

function sensitivityCases(ledger, points) {
  // For HAT–MSL the workbook gives no numeric limits. Keep its published
  // error in both fits, even though the ledger estimates a tidal range.
  const refit = combine => fitLevels({ ...ledger, points: points.map(point =>
    point.rslErrorFromTermsM === undefined ? point
      : { ...point, rslErrorM: combine(point.rslErrorFromTermsM, point.rslErrorM) }) })
  return {
    datumAtLowestTies: fitLevels(ledger, { datum: 'low' }),
    datumAtHighestTies: fitLevels(ledger, { datum: 'high' }),
    errorsFromTerms: refit(error => error),
    reportedErrorFloor: refit(Math.max),
    windowCalBP: Object.fromEntries(sensitivityWindows.map(window => [window, fitLevels(ledger, { window })])),
    withoutReference: Object.fromEntries([...new Set(points.map(reference))].map(name =>
      [name, fitLevels(ledger, { exclude: name })])),
  }
}

export function deriveSeaLevels(ledger) {
  const levels = fitLevels(ledger)
  const { points, groups, fit } = levels
  const cases = sensitivityCases(ledger, points)
  const caseLevels = [cases.datumAtLowestTies, cases.datumAtHighestTies, cases.errorsFromTerms, cases.reportedErrorFloor,
    ...Object.values(cases.windowCalBP), ...Object.values(cases.withoutReference)]
  const north = weightedFit(points, levels.values, point =>
    [1, time(midYear(point)), Number(point.lat >= northLatitude)])
  const editions = Object.fromEntries(Object.entries(editionYears).map(([eraId, year]) => {
    const x = [1, time(year)]
    const mean = working(levels, year)
    const fitVariance = x.reduce((sum, xi, i) => sum + xi * x.reduce((inner, xj, j) => inner + fit.covariance[i][j] * xj, 0), 0)
    // With the converged weights held fixed, the level is linear in the point
    // values, so each group's datum offset moves it by the summed weight of
    // that group's points.
    const shares = {}
    fit.rows.forEach((row, k) => {
      const weight = x.reduce((sum, xi, i) => sum + xi * row.reduce((inner, value, j) => inner + fit.unscaled[i][j] * value, 0), 0) * fit.weights[k]
      shares[points[k].datumGroup] = (shares[points[k].datumGroup] ?? 0) + weight
    })
    const datumVariance = Object.entries(shares).reduce((sum, [group, share]) => sum + (groups[group].sigma * share) ** 2, 0)
    const sigma = Math.sqrt(fitVariance + datumVariance)
    // Low and high also cover every sensitivity case, so no tested datum tie,
    // error weighting, age window or omitted source moves the working level outside them.
    const alternatives = caseLevels.map(alternative => working(alternative, year))
    const dated = points.filter(point => 1950 - point.calBP[1] <= year && year <= 1950 - point.calBP[0])
    return [eraId, {
      year,
      low: round(Math.min(mean - sigma, ...alternatives)),
      working: round(mean),
      high: round(Math.max(mean + sigma, ...alternatives)),
      sigmaM: round(sigma),
      twoSigma: [round(mean - 2 * sigma), round(mean + 2 * sigma)],
      indexPointIds: dated.map(point => point.id),
    }]
  }))
  const northSigma = Math.sqrt(north.covariance[2][2])
  return {
    format: 1,
    ledger: 'sea-level-index-points.json',
    method: 'Weighted linear fit of the Venice-lagoon index points of the last 3,000 years, converted to ZMPS using the survey correction for the McClennen and Housley cores and the midpoint of the candidate ties for the other points. Working is the fitted mean at the edition year. Low and high are the wider of ±1σ (fit and datum-group uncertainty) and the range of working levels across the sensitivity cases. We treat the published vertical errors as 1σ for weighting. Their confidence level is unspecified. The errorsFromTerms fit uses the reconstructed errors wherever the workbook supplies explicit indicative limits. The reportedErrorFloor fit uses the larger of the published and reconstructed errors there. The levels are conditional on the linear model, independent point errors and the assumed conversion.',
    fit: {
      points: points.length,
      rateMmPerYear: round(fit.beta[1]),
      reducedChiSquare: round(fit.reducedChiSquare),
      datumGroups: Object.fromEntries(Object.entries(groups).map(([id, group]) => [id, {
        points: points.filter(point => point.datumGroup === id).length,
        candidateRangeM: [group.low, group.high],
        offsetM: round(group.offset, 3),
        sigmaM: round(group.sigma, 3),
      }])),
    },
    north: {
      latitudeFrom: northLatitude,
      offsetM: round(north.beta[2]),
      sigmaM: round(northSigma),
      resolved: Math.abs(north.beta[2]) > 2 * northSigma,
    },
    editions,
    sensitivity: {
      datumAtLowestTies: workingByEdition(cases.datumAtLowestTies),
      datumAtHighestTies: workingByEdition(cases.datumAtHighestTies),
      errorsFromTerms: workingByEdition(cases.errorsFromTerms),
      reportedErrorFloor: workingByEdition(cases.reportedErrorFloor),
      windowCalBP: Object.fromEntries(Object.entries(cases.windowCalBP).map(([window, alternative]) => [window, workingByEdition(alternative)])),
      withoutReference: Object.fromEntries(Object.entries(cases.withoutReference).map(([name, alternative]) => [name, workingByEdition(alternative)])),
    },
  }
}

export function readLedger() {
  return JSON.parse(readFileSync(ledgerFile, 'utf8'))
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  writeFileSync(outputFile, JSON.stringify(deriveSeaLevels(readLedger()), null, 2) + '\n')
}
