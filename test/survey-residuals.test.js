import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { sheetResiduals } from '../scripts/evidence-audit.mjs'

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const data = JSON.parse(read('research/data/survey-residuals.json'))
const csv = (path) => {
  const [header, ...lines] = read(path).trim().split('\n').map((line) => line.split(','))
  return lines.map((cells) => {
    assert.equal(cells.length, header.length, cells.join(','))
    return Object.fromEntries(header.map((key, index) => [key, cells[index]]))
  })
}
const round2 = (value) => Math.round(value * 100) / 100

function centroid(ring) {
  const [ox, oy] = ring[0]
  let area = 0, x = 0, y = 0
  ring.forEach(([x0, y0], index) => {
    const [x1, y1] = ring[(index + 1) % ring.length]
    const cross = (x0 - ox) * (y1 - oy) - (x1 - ox) * (y0 - oy)
    area += cross / 2
    x += (x0 + x1 - 2 * ox) * cross
    y += (y0 + y1 - 2 * oy) * cross
  })
  return [ox + x / (6 * area), oy + y / (6 * area)]
}

// Least-squares affine from source pixels to ground metres, solved on centred coordinates.
function affine(points) {
  const mean = (values) => values.reduce((sum, value) => sum + value, 0) / values.length
  const [px, py, ge, gn] = [0, 1].flatMap((key) => [points.map((p) => p.pixel[key])])
    .concat([0, 1].map((key) => points.map((p) => p.ground[key])))
  const [mx, my, me, mn] = [px, py, ge, gn].map(mean)
  const rows = points.map((_, i) => [px[i] - mx, py[i] - my])
  const sxx = rows.reduce((s, [x]) => s + x * x, 0), syy = rows.reduce((s, [, y]) => s + y * y, 0)
  const sxy = rows.reduce((s, [x, y]) => s + x * y, 0), det = sxx * syy - sxy * sxy
  assert.ok(Math.abs(det) > 1e-6, 'collinear fit points')
  const solve = (target) => {
    const tx = rows.reduce((s, [x], i) => s + x * target[i], 0), ty = rows.reduce((s, [, y], i) => s + y * target[i], 0)
    return [(syy * tx - sxy * ty) / det, (sxx * ty - sxy * tx) / det]
  }
  const [ae, be] = solve(ge.map((v) => v - me)), [an, bn] = solve(gn.map((v) => v - mn))
  return ([x, y]) => [me + ae * (x - mx) + be * (y - my), mn + an * (x - mx) + bn * (y - my)]
}

test('every registered Austrian sheet has one residual entry with a P90 or a reason', () => {
  // Residuals are kept for the city groups 0-7; the island groups are indexed in the register but not yet measured.
  const register = csv('research/notes/city/austrian-cadastre-sheets.csv').filter(({ archive_group }) => Number.parseInt(archive_group) < 8)
  assert.deepEqual(data.austrianSheets.map(({ record }) => record), register.map(({ record }) => record))
  for (const sheet of data.austrianSheets) {
    assert.ok(['within-target', 'outside-target', 'unverified', 'not-registered'].includes(sheet.status), sheet.record)
    if (sheet.registrations) {
      assert.equal(sheet.status, sheet.registrations[0].status)
      assert.equal(sheet.p90Meters, sheet.registrations[0].p90Meters)
      assert.notEqual(sheet.registrations[0].reference, 'epfl-1808', 'the stated error must be a ground check')
    } else {
      assert.ok(['unverified', 'not-registered'].includes(sheet.status))
      assert.ok(sheet.reason?.trim(), sheet.record)
    }
  }
})

const pointsOf = (registration) => {
  if (!registration.pointFile) return registration.points
  const stored = JSON.parse(read(registration.pointFile))
  assert.equal(stored.sheetId, registration.sheetId)
  return stored.points
}

test('measured Austrian sheets reproduce their held-out residuals from the stored points', () => {
  const registrations = data.austrianSheets.flatMap((sheet) => sheet.registrations ?? [])
  assert.equal(registrations.length, 10)
  for (const registration of registrations) {
    assert.ok(data.references[registration.reference], registration.sheetId)
    const points = pointsOf(registration)
    const byId = new Map(points.map((point) => [point.id, point]))
    for (const point of points) {
      if (point.pixelCorners) centroid(point.pixelCorners).forEach((v, i) => assert.ok(Math.abs(v - point.pixel[i]) < 0.01, point.id))
      if (point.pixelCorners) centroid(Object.values(point.groundVertices)).forEach((v, i) => assert.ok(Math.abs(v - point.ground[i]) < 0.01, point.id))
      else if (point.groundVertices) assert.deepEqual(Object.values(point.groundVertices), [point.ground], point.id)
    }
    assert.deepEqual(registration.fitIds, points.filter((p) => p.role === 'fit').map((p) => p.id))
    const project = affine(registration.fitIds.map((id) => byId.get(id)))
    assert.deepEqual(registration.checkPoints.map(({ id }) => id), points.filter((p) => p.role === 'check').map((p) => p.id))
    for (const check of registration.checkPoints) {
      const point = byId.get(check.id)
      const [east, north] = project(point.pixel).map((value, i) => value - point.ground[i])
      assert.ok(Math.abs(east - check.eastMeters) < 0.01 && Math.abs(north - check.northMeters) < 0.01, `${registration.sheetId} ${check.id}`)
    }
    const result = sheetResiduals(registration)
    assert.equal(round2(result.p90Meters), registration.p90Meters, registration.sheetId)
    assert.equal(result.status, registration.status, registration.sheetId)
  }
})

// Vertices of the convex hull, without collinear points (Andrew's monotone chain).
function hull(points) {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const half = (list) => list.reduce((chain, point) => {
    while (chain.length > 1 && cross(chain.at(-2), chain.at(-1), point) <= 0) chain.pop()
    return [...chain, point]
  }, []).slice(0, -1)
  return [...half(sorted), ...half(sorted.reverse())]
}

test('re-registered Austrian sheets keep their earlier values and hold out every pick inside the fit hull', () => {
  const sheets = data.austrianSheets.filter((sheet) => sheet.history)
  assert.deepEqual(sheets.map(({ archiveId }) => archiveId).sort(),
    ['ASVE_MA_003240', 'ASVE_MA_003263', 'ASVE_MA_003270', 'ASVE_MA_003271', 'ASVE_MA_003280', 'ASVE_MA_003283', 'ASVE_MA_003284'])
  for (const sheet of sheets) {
    assert.deepEqual(sheet.history.map(({ status }) => status), ['unverified'], sheet.archiveId)
    assert.ok(sheet.history[0].reason?.trim(), sheet.archiveId)
    const [registration] = sheet.registrations
    assert.equal(registration.reference, 'arpav-ctrn')
    assert.equal(registration.pointFile, `research/data/survey-registrations/${sheet.archiveId}.json`)
    const points = pointsOf(registration)
    for (const point of points) {
      // Control-point coordinates only: no imagery or traced geometry from the sheets under archive clearance.
      assert.deepEqual(Object.keys(point).filter((key) => !['id', 'role', 'feature', 'pixel', 'pixelCorners', 'ground', 'groundVertices'].includes(key)), [], point.id)
    }
    const fit = new Set(hull(points.map(({ pixel }) => pixel)).map((pixel) => points.find((p) => p.pixel === pixel).id))
    assert.deepEqual(new Set(points.filter(({ role }) => role === 'fit').map(({ id }) => id)), fit, sheet.archiveId)
    assert.deepEqual(new Set(registration.fitIds), fit, sheet.archiveId)
  }
})

test('the San Marco registrations use the published pilot table and parcel picks', () => {
  const sheet = (id) => data.austrianSheets.find(({ archiveId }) => archiveId === id)
  const pilot = sheet('ASVE_MA_003231').registrations[0]
  assert.equal(pilot.pointTable, 'research/notes/city/austrian-san-marco-iv-pilot.csv')
  assert.deepEqual(pilot.points, csv(pilot.pointTable).map((row) => ({
    id: row.feature, role: row.role, pixel: [Number(row.x_pixel), Number(row.y_pixel)],
    ground: [Number(row.easting_32633), Number(row.northing_32633)],
  })))
  const parcels = JSON.parse(read('research/data/parcel-reconciliation/rialto-accademia.json')).sheets['san-marco-ii']
  const linework = sheet('ASVE_MA_003229').registrations.find(({ reference }) => reference === 'epfl-1808')
  assert.deepEqual(linework.points.map(({ id, pixel, epflVertex }) => ({ feature: id, id: epflVertex.id, vertex: epflVertex.vertex, pixel })),
    [...parcels.fit, ...parcels.check])
})

test('every production area has a residual entry for the 1808 parcel vectors', () => {
  const areas = [...new Set(JSON.parse(read('research/data/production-areas.geojson')).features.map((f) => f.properties.areaId))].sort()
  assert.deepEqual(data.parcels1808.map(({ area }) => area).sort(), areas)
  for (const sheet of data.parcels1808) {
    if (!sheet.checkPoints) {
      assert.equal(sheet.status, 'not-covered')
      assert.ok(sheet.reason?.trim(), sheet.area)
      continue
    }
    assert.equal(sheet.reference, 'arpav-ctrn')
    assert.equal(sheet.checkPoints.length, 20, sheet.area)
    const result = sheetResiduals(sheet)
    assert.equal(round2(result.p90Meters), sheet.p90Meters, sheet.area)
    assert.equal(result.status, sheet.status, sheet.area)
    const ranked = sheet.landmarkPoints.map((p) => Math.hypot(p.eastMeters, p.northMeters)).sort((a, b) => a - b)
    assert.equal(round2(ranked[Math.ceil(ranked.length * 0.9) - 1]), sheet.landmarkP90Meters, sheet.area)
    assert.ok(sheet.landmarkPoints.every(({ id }) => sheet.fitIds.includes(id)), sheet.area)
  }
})
