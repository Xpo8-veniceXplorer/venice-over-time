// Registers the published Altinum plans to modern map features and measures the error.
// Each sheet is fitted with an affine transform on its fit points only. The check points
// stay out of the fit, and their misses give the published residuals.
//
//   node scripts/altinum-registration.mjs          print the residuals
//   node scripts/altinum-registration.mjs --write  store them in the controls file
import { readFileSync, writeFileSync } from 'node:fs'
import process from 'node:process'
import console from 'node:console'
import { pathToFileURL, URL } from 'node:url'

export const controlsUrl = new URL('../research/data/early-work/altinum-controls.json', import.meta.url)

export function readControls() {
  return JSON.parse(readFileSync(controlsUrl, 'utf8'))
}

/** Longitude and latitude to east and north metres from the controls' local origin. */
export function toLocal(datum, [lon, lat]) {
  const [lon0, lat0] = datum.localOrigin
  const [mx, my] = datum.localMetresPerDegree
  return [(lon - lon0) * mx, (lat - lat0) * my]
}

export function toLonLat(datum, [east, north]) {
  const [lon0, lat0] = datum.localOrigin
  const [mx, my] = datum.localMetresPerDegree
  return [lon0 + east / mx, lat0 + north / my]
}

// Least squares for target = c0 + c1 * x + c2 * y, through the 3 × 3 normal equations.
function solve3(rows, targets) {
  const n = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]
  const t = [0, 0, 0]
  rows.forEach((row, k) => row.forEach((a, i) => {
    t[i] += a * targets[k]
    row.forEach((b, j) => { n[i][j] += a * b })
  }))
  for (let i = 0; i < 3; i++) {
    const pivot = n[i][i]
    for (let j = i + 1; j < 3; j++) {
      const f = n[j][i] / pivot
      for (let k = i; k < 3; k++) n[j][k] -= f * n[i][k]
      t[j] -= f * t[i]
    }
  }
  const c = [0, 0, 0]
  for (let i = 2; i >= 0; i--) {
    c[i] = (t[i] - n[i].slice(i + 1).reduce((sum, a, k) => sum + a * c[i + 1 + k], 0)) / n[i][i]
  }
  return c
}

/** Affine coefficients from image pixels to local metres, fitted on the sheet's fit points. */
export function fitSheet(datum, sheet) {
  const fit = sheet.points.filter(({ group }) => group === 'fit')
  const rows = fit.map(({ pixel: [x, y] }) => [1, x, y])
  const targets = fit.map(({ coordinate }) => toLocal(datum, coordinate))
  return {
    east: solve3(rows, targets.map(([east]) => east)),
    north: solve3(rows, targets.map(([, north]) => north)),
  }
}

export function pixelToLocal(affine, [x, y]) {
  return [affine.east[0] + affine.east[1] * x + affine.east[2] * y,
    affine.north[0] + affine.north[1] * x + affine.north[2] * y]
}

// Adding zero folds -0 into 0, so a value survives a JSON round trip unchanged.
const round = (value, places = 1) => Math.round(value * 10 ** places) / 10 ** places + 0

// Nearest-rank percentile: the smallest error that at least p of the errors do not exceed.
export function nearestRank(values, p) {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.max(0, Math.ceil(p * sorted.length) - 1)]
}

/** Fit and held-out residuals for one sheet, in metres. */
export function sheetResults(datum, sheet) {
  const affine = fitSheet(datum, sheet)
  const residuals = sheet.points.map(({ id, group, pixel, coordinate }) => {
    const [pe, pn] = pixelToLocal(affine, pixel)
    const [e, n] = toLocal(datum, coordinate)
    return { id, group, east: pe - e, north: pn - n, error: Math.hypot(pe - e, pn - n) }
  })
  const points = residuals.map(({ id, group, east, north, error }) =>
    ({ id, group, errorM: round(error), eastNorthResidualM: [round(east), round(north)] }))
  // Summaries use the unrounded errors and round only the published value.
  const summary = group => {
    const errors = residuals.filter(point => point.group === group).map(({ error }) => error)
    return {
      count: errors.length,
      rmsM: round(Math.sqrt(errors.reduce((sum, e) => sum + e * e, 0) / errors.length)),
      p90M: round(nearestRank(errors, 0.9)),
      maxM: round(Math.max(...errors)),
    }
  }
  const [a, b] = [affine.east[1], affine.north[1]]
  const [c, d] = [affine.east[2], affine.north[2]]
  return {
    fit: summary('fit'),
    heldOut: summary('check'),
    metresPerPixel: [round(Math.hypot(a, b), 3), round(Math.hypot(c, d), 3)],
    // Bearing of the image's +x axis, clockwise from east, in degrees.
    imageXAxisBearingDeg: round(-Math.atan2(b, a) * 180 / Math.PI, 1),
    points,
  }
}

/** Distance between the same monument located on two independently registered sheets. */
export function crossCheckResults(controls) {
  const sheets = Object.fromEntries(controls.sheets.map(sheet => [sheet.id, fitSheet(controls.datum, sheet)]))
  return controls.crossChecks.map(({ id, pixels }) => {
    const [[sheetA, pixelA], [sheetB, pixelB]] = Object.entries(pixels)
    const [ea, na] = pixelToLocal(sheets[sheetA], pixelA)
    const [eb, nb] = pixelToLocal(sheets[sheetB], pixelB)
    return { id, separationM: round(Math.hypot(ea - eb, na - nb)) }
  })
}

const coordinate = (controls, affine, pixel) =>
  toLonLat(controls.datum, pixelToLocal(affine, pixel)).map(value => round(value, 7))

/** The traced feature in longitude and latitude, from its pixel outline on the named sheet. */
export function traceGeometry(controls, id) {
  const trace = controls.traces[id]
  const sheet = controls.sheets.find(({ id: sheetId }) => sheetId === trace.sheet)
  const affine = fitSheet(controls.datum, sheet)
  return {
    type: 'MultiPolygon',
    coordinates: trace.pixelPolygons.map(rings => rings.map(ring => ring.map(pixel => coordinate(controls, affine, pixel)))),
  }
}

/** A located point, such as the harbour gate anchor, in longitude and latitude. */
export function anchorCoordinate(controls, id) {
  const { sheet: sheetId, pixel } = controls.anchors[id]
  const sheet = controls.sheets.find(({ id: candidate }) => candidate === sheetId)
  return coordinate(controls, fitSheet(controls.datum, sheet), pixel)
}

export function registrationResults(controls = readControls()) {
  return {
    sheets: Object.fromEntries(controls.sheets.map(sheet => [sheet.id, sheetResults(controls.datum, sheet)])),
    crossChecks: crossCheckResults(controls),
  }
}

// Pretty JSON that keeps each coordinate list on one line.
export function formatControls(value, indent = '') {
  const flat = item => typeof item !== 'object' || item === null ||
    (Array.isArray(item) && item.every(entry => typeof entry === 'number' || typeof entry === 'string'))
  if (Array.isArray(value) && value.every(entry => flat(entry) || (Array.isArray(entry) && entry.every(flat)))) {
    return JSON.stringify(value)
  }
  const inner = indent + '  '
  if (Array.isArray(value)) return `[\n${value.map(entry => inner + formatControls(entry, inner)).join(',\n')}\n${indent}]`
  if (value && typeof value === 'object') {
    return `{\n${Object.entries(value).map(([key, entry]) =>
      `${inner}${JSON.stringify(key)}: ${formatControls(entry, inner)}`).join(',\n')}\n${indent}}`
  }
  return JSON.stringify(value)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const controls = readControls()
  const results = registrationResults(controls)
  for (const [id, { fit, heldOut, metresPerPixel }] of Object.entries(results.sheets)) {
    console.log(`${id}: ${fit.count} fit points (RMS ${fit.rmsM} m), ${heldOut.count} held out: ` +
      `RMS ${heldOut.rmsM} m, P90 ${heldOut.p90M} m, max ${heldOut.maxM} m; ${metresPerPixel.join(' × ')} m per pixel`)
  }
  for (const { id, separationM } of results.crossChecks) console.log(`cross-check ${id}: ${separationM} m`)
  if (process.argv.includes('--write')) {
    writeFileSync(controlsUrl, formatControls({ ...controls, results }) + '\n')
  }
}
