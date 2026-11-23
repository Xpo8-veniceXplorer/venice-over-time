import assert from 'node:assert/strict'
import test from 'node:test'
import { earlyLandscape } from '../src/early-landscape.js'
import { earlySiteFeatures } from '../src/early-sites.js'
import { churchReadings, waterLevels } from '../src/state.js'
import { auditEarlyPolygons, earlyPolygonAuditPlugin } from '../scripts/audit-early-polygons.mjs'

test('the before-900 audit reaches each delivered polygon and preserves unresolved evidence', () => {
  const result = auditEarlyPolygons()
  assert.deepEqual(result.editions.map(edition => edition.eraId), ['421', 'c540', 'c700', 'c840'])
  for (const edition of result.editions) {
    const { eraId, sites, terrain, totals, checks, review } = edition
    assert.deepEqual(edition.errors, [])
    assert.equal(totals.geometryErrors, 0)
    const allSites = new Set(churchReadings.flatMap(reading =>
      earlySiteFeatures(eraId, reading).features.map(feature => feature.properties.id)))
    assert.deepEqual(new Set(sites.map(record => record.id)), allSites)
    assert.equal(sites.length, allSites.size)
    assert.equal(totals.sites, allSites.size)
    assert.deepEqual(terrain.map(record => record.id), earlyLandscape(eraId).features.map(feature => feature.id))
    assert.ok(Math.abs(totals.areaErrorM2) < 1 && Math.abs(totals.sensitivityErrorM2) < 1)
    for (const record of [...sites, ...terrain]) {
      assert.ok(record.areaIds.length)
      assert.ok(record.sourceIds.length && record.sourceIds.every(id => result.sources[id]?.url))
      assert.ok(record.polygons.every(part => part.areaM2 > 0 && !part.errors.length))
      assert.ok(Object.values(record.grades).every(grade => grade !== 'B'))
    }
    for (const row of Object.values(review)) {
      assert.equal(row.archaeology.status, 'pending')
      assert.equal(row.specialist.status, 'pending')
      assert.equal(row.italian.status, 'pending')
    }
    assert.ok(checks.every(check => check.passed))
    assert.ok(edition.unbuiltAreas.some(area => area.areaId === 'lido-mainland-edge'))
    for (const water of waterLevels) {
      assert.equal(Object.values(totals.waterClasses[water]).reduce((n, count) => n + count, 0), terrain.length)
    }
  }
  assert.equal(result.editions[0].checks.find(check => check.id === 'rialto-anchor').classification, 'channel')
  const capital = result.editions.at(-1)
  assert.deepEqual(new Set(capital.sites.map(record => record.reading).filter(Boolean)), new Set(churchReadings))
  assert.ok(capital.sites.find(record => record.id === 'olivolo-castle').placeholderAttributes.includes('footprint'))
})

test('the build asset and development download use the same engineering report', () => {
  const plugin = earlyPolygonAuditPlugin()
  let entry, route, response
  plugin.generateBundle.call({ emitFile: asset => { entry = asset } })
  assert.equal(entry.fileName, 'reviews/early-polygon-audit.json')
  assert.equal(entry.type, 'asset')
  plugin.configureServer({ middlewares: { use: handler => { route = handler } } })
  const res = {
    setHeader: (key, value) => assert.deepEqual([key, value], ['Content-Type', 'application/json']),
    end: bytes => { response = bytes },
  }
  route({ url: '/reviews/early-polygon-audit.json?download=1' }, res, () => assert.fail('Missing report route'))
  assert.equal(response, entry.source)
  route({ url: '/reviews/early-coverage.json' }, res, () => { response = 'delegated' })
  assert.equal(response, 'delegated')
})
