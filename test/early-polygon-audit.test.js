import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { earlyLandscape } from '../src/early-landscape.js'
import { earlySiteFeatures } from '../src/early-sites.js'
import { earlyCoverageRows, earlyEditionIds } from '../src/early-editions.js'
import { churchReadings, waterLevels } from '../src/state.js'
import { auditEarlyPolygons, earlyPolygonAuditPlugin } from '../scripts/audit-early-polygons.mjs'

test('the before-900 audit reaches each delivered polygon and preserves unresolved evidence', () => {
  const result = auditEarlyPolygons()
  const siteEditions = result.editions.filter(edition => edition.siteAudit)
  assert.deepEqual(result.editions.map(edition => edition.eraId), earlyEditionIds)
  assert.deepEqual(siteEditions.map(edition => edition.eraId), ['421', 'c540', 'c700', 'c840'])
  for (const edition of siteEditions) {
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
      // Archaeology is a required stage for 421–c. 840 acceptance, so a documented decision may be recorded.
      assert.ok(row.archaeology.status === 'pending' || row.archaeology.record, row.archaeology.status)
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
  const capital = siteEditions.at(-1)
  assert.deepEqual(new Set(capital.sites.map(record => record.reading).filter(Boolean)), new Set(churchReadings))
  assert.ok(capital.sites.find(record => record.id === 'olivolo-castle').placeholderAttributes.includes('footprint'))
})

test('the medieval terrain audit includes all Giudecca cells and their published sensitivity areas', () => {
  const report = auditEarlyPolygons()
  const docs = readFileSync(new URL('../docs/early-lagoon.md', import.meta.url), 'utf8')
  for (const [eraId, count, areaM2] of [['c1200', 5, 1073015], ['c1346', 6, 1047186]]) {
    const edition = report.editions.find(entry => entry.eraId === eraId)
    assert.equal(edition.siteAudit, false)
    assert.deepEqual(edition.errors, [])
    assert.equal(edition.totals.geometryErrors, 0)
    assert.deepEqual(edition.terrain.map(record => record.id), earlyLandscape(eraId).features.map(feature => feature.id))
    const cells = edition.terrain.filter(record => record.areaIds.includes('giudecca'))
    assert.equal(cells.length, count)
    const sensitive = cells.filter(record => record.sensitive)
    assert.equal(sensitive.length, 2)
    assert.equal(Math.round(sensitive.flatMap(record => record.polygons).reduce((sum, part) => sum + part.areaM2, 0)), areaM2)
    const suffix = `| ${count} | 2 | ${areaM2.toLocaleString('en-US')} m² |`
    assert.ok(docs.split('\n').some(line => line.startsWith(`| c. ${eraId.slice(1)} |`) && line.endsWith(suffix)))
    const { releaseNotes } = earlyCoverageRows.find(row => row.eraId === eraId && row.areaId === 'giudecca')
    const areaKm2 = (areaM2 / 1e6).toFixed(3)
    assert.ok(releaseNotes.some(note => note.en.includes(`${areaKm2} km²`) && note.it.includes(`${areaKm2.replace('.', ',')} km²`)))
  }
})

test('the northern 421 engineering audit carries the editor’s roof applicability and applicable grades', () => {
  const editor = JSON.parse(readFileSync(new URL('../public/reviews/district-audits/northern-lagoon-421-editor.json', import.meta.url), 'utf8'))
  const { sites, terrain } = auditEarlyPolygons().editions.find(({ eraId }) => eraId === '421')
  const north = records => records.filter(record => record.areaIds.includes('northern-lagoon'))
  assert.equal(north(sites).length, 12)
  assert.equal(north(terrain).length, 30)
  assert.equal(north(terrain).filter(record => record.sensitive).length, 18)
  const records = new Map([...north(sites), ...north(terrain)].map(record => [record.id, record]))
  assert.equal(editor.findings.length, records.size)
  // The registered Altinum plans (data/early-work/altinum-controls.json) replaced these records
  // after the 24 November review. They keep grade D only for height and roof until the next review.
  const revised = new Set(['altinum-city-wall', 'altinum-forum', 'altinum-theatre', 'altinum-odeon',
    'altinum-amphitheatre', 'altinum-canal-alignment', 'altinum-harbour-gate', 'altinum-episcopal-church-site'])
  // The grade D rule regraded these attributes after the review. The editor's other grades stand.
  const regraded = { 'torcello-late-roman-occupation': { footprint: 'C', appearance: 'C' },
    // The timber tints carry their surface record's appearance grade.
    'lio-piccolo-timber-building': { appearance: 'C' }, 'san-francesco-north-bank-palisades': { appearance: 'C' } }
  for (const { id, attributes } of editor.findings) {
    const record = records.get(id)
    if (revised.has(id)) {
      assert.deepEqual(Object.entries(record.grades).filter(([name, grade]) => grade === 'D' && !['height', 'roof'].includes(name)), [], id)
      continue
    }
    const grades = Object.fromEntries(Object.entries(attributes).map(([name, finding]) =>
      [name, regraded[id]?.[name] ?? (finding.outcome === 'not-applicable' ? 'N' : finding.editor)]))
    assert.deepEqual(record.grades, grades, id)
    assert.equal(record.placeholderAttributes.includes('roof'), grades.roof === 'D', id)
  }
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
