import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { earlyLandscape, earlySeaLevels } from '../src/early-landscape.js'
import { earlySiteFeatures } from '../src/early-sites.js'
import { earlyCoverageRows, earlyEditionIds } from '../src/early-editions.js'
import { churchReadings, waterLevels } from '../src/state.js'
import { auditEarlyPolygons, earlyPolygonAuditPlugin } from '../scripts/audit-early-polygons.mjs'
import reviewRecords from '../research/data/city-reviews.json' with { type: 'json' }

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
  const docs = readFileSync(new URL('../research/notes/early/early-lagoon.md', import.meta.url), 'utf8')
  // The cells include the built ground of the dated edges, which floods at high water.
  for (const [eraId, count, changing, areaM2] of [['c1200', 6, 3, 1072489], ['c1346', 15, 11, 1049265]]) {
    const edition = report.editions.find(entry => entry.eraId === eraId)
    assert.equal(edition.siteAudit, false)
    assert.deepEqual(edition.errors, [])
    assert.equal(edition.totals.geometryErrors, 0)
    assert.deepEqual(edition.terrain.map(record => record.id), earlyLandscape(eraId).features.map(feature => feature.id))
    const cells = edition.terrain.filter(record => record.areaIds.includes('giudecca'))
    assert.equal(cells.length, count)
    const sensitive = cells.filter(record => record.sensitive)
    assert.equal(sensitive.length, changing)
    assert.equal(Math.round(sensitive.flatMap(record => record.polygons).reduce((sum, part) => sum + part.areaM2, 0)), areaM2)
    const suffix = `| ${count} | ${changing} | ${areaM2.toLocaleString('en-US')} m² |`
    assert.ok(docs.split('\n').some(line => line.startsWith(`| c. ${eraId.slice(1)} |`) && line.endsWith(suffix)))
    const { releaseNotes } = earlyCoverageRows.find(row => row.eraId === eraId && row.areaId === 'giudecca')
    const areaKm2 = (areaM2 / 1e6).toFixed(3)
    assert.ok(releaseNotes.some(note => note.en.includes(`${areaKm2} km²`) && note.it.includes(`${areaKm2.replace('.', ',')} km²`)))
  }
})

// The terrain classes relative to a water level, as in research/data/early-lagoon/build.py.
function classify(surface, water) {
  const relative = Math.round((surface - water) * 10000) / 10000
  return relative >= 0.3 ? 'land' : relative >= 0 ? 'marsh' : relative >= -0.5 ? 'mudflat' : 'channel'
}

// The registry flags the rows whose terrain was redrawn after their stage reviews.
// Archaeology decisions from the redraw on (the flag, then the re-checks of the
// redrawn cells) cover the terrain; the frozen editor findings cover only the sites.
const redrawRecord = '/reviews/district-audits/early-terrain-redraw-recheck.json'
const redrawDate = '2026-12-07'
const readRecord = path => JSON.parse(readFileSync(new URL(`../public${path}`, import.meta.url), 'utf8'))
// Editor checks of the sites added after a row's editor audit.
const editorAddenda = { c540: ['/reviews/district-audits/northern-lagoon-c540-editor-water-works.json'] }

test('the northern stage audits and subsequent editorial changes account for every current grade from 421 to c. 840', () => {
  const report = auditEarlyPolygons()
  const changes = readRecord('/reviews/district-audits/northern-lagoon-early-editor-changes.json')
  for (const [eraId, sites, cells, sensitive] of [['421', 12, 24, 10], ['c540', 16, 25, 12], ['c700', 7, 24, 10], ['c840', 2, 24, 11]]) {
    const suffix = eraId === '421' ? '-rerun' : ''
    const editor = JSON.parse(readFileSync(new URL(`../public/reviews/district-audits/northern-lagoon-${eraId}-editor${suffix}.json`, import.meta.url), 'utf8'))
    const edition = report.editions.find(edition => edition.eraId === eraId)
    const north = records => records.filter(record => record.areaIds.includes('northern-lagoon'))
    // Since the redraw, the frozen editor findings still cover the unchanged sites.
    const key = `northern-lagoon/${eraId}`
    const archaeology = reviewRecords[key].archaeology
    const redrawn = archaeology.date >= redrawDate
    assert.equal(north(edition.sites).length, sites)
    const terrain = north(edition.terrain)
    assert.equal(terrain.length, cells, eraId)
    assert.equal(terrain.filter(record => record.sensitive).length, sensitive, eraId)
    // Check the archived decision against the version it reviewed. Only the
    // explicitly recorded editorial changes may differ in the current version.
    if (redrawn && archaeology.record !== redrawRecord) {
      const recheck = readRecord(archaeology.record)
      assert.deepEqual([recheck.key, recheck.stage], [key, 'archaeology'])
      assert.deepEqual(recheck.registryEntry, archaeology)
      const checked = recheck.checks.find(check => check.id === 'terrain-records').records
      const { terrainRecords, sensitiveRecords } = readRecord(redrawRecord).rows[key]
      assert.equal(checked.length, terrainRecords, eraId)
      assert.equal(checked.filter(record => record.sensitive).length, sensitiveRecords, eraId)
      const expected = new Map(checked.map(record => [record.id, record]))
      for (const change of changes.terrain.filter(change => change.eras.includes(eraId))) {
        const id = eraId + '-' + (change.withdraw ?? change.add)
        if (change.withdraw) assert.ok(expected.delete(id), id)
        else {
          assert.ok(!expected.has(id), id)
          expected.set(id, { id, grades: change.grades, sensitive: change.sensitive })
          const record = terrain.find(row => row.id === id)
          for (const source of change.sources) assert.ok(record.sourceIds.includes(source), source)
        }
      }
      const graded = records => records.map(({ id, grades, sensitive }) => ({ id, grades, sensitive }))
        .sort((a, b) => a.id.localeCompare(b.id))
      assert.deepEqual(graded(terrain), graded([...expected.values()]), eraId)
    }
    const records = new Map([...north(edition.sites), ...(redrawn ? [] : north(edition.terrain))].map(record => [record.id, record]))
    const addenda = (editorAddenda[eraId] ?? []).map(readRecord)
    for (const addendum of addenda) assert.deepEqual([addendum.key, addendum.stage, addendum.addendumTo], [key, 'editor', editor.record])
    const findings = [...editor.findings, ...addenda.flatMap(addendum => addendum.findings)]
      .filter(({ layer }) => !redrawn || layer !== 'terrain')
    if (archaeology.record === redrawRecord) assert.equal(archaeology.status, 'corrections-required')
    const expected = new Map()
    for (const { id, attributes } of findings) {
      assert.ok(!expected.has(id), id)
      for (const [name, { grade, outcome }] of Object.entries(attributes)) assert.equal(outcome === 'not-applicable', grade === 'N', `${id}/${name}`)
      expected.set(id, Object.fromEntries(Object.entries(attributes).map(([name, { grade }]) => [name, grade])))
    }
    for (const change of changes.sites.filter(change => change.eras.includes(eraId))) {
      for (const id of change.ids) {
        assert.equal(expected.has(id), !change.add, id)
        if (change.withdraw) {
          expected.delete(id)
          continue
        }
        const grades = expected.get(id) ?? {}
        for (const [attr, grade] of Object.entries(change.before ?? {})) assert.equal(grades[attr], grade, id)
        expected.set(id, { ...grades, ...change.after })
        for (const source of change.sources) assert.ok(records.get(id).sourceIds.includes(source), source)
      }
    }
    assert.deepEqual([...expected.keys()].sort(), [...records.keys()].sort(), eraId)
    for (const [id, record] of records) {
      assert.deepEqual(record.grades, expected.get(id), id)
      assert.equal(record.placeholderAttributes.includes('roof'), record.grades.roof === 'D', id)
    }
    if (redrawn) continue
    // Each record counts sensitive cells at the water levels it states. Records
    // made before the index-point levels keep their earlier levels, so classify
    // the current surfaces at those levels.
    const { low, working, high } = editor.checks.waterLevelsMZMPS
    const shift = working - earlySeaLevels[eraId].working
    const sensitiveAtRecordedLevels = north(edition.terrain).filter(({ surfaceM }) =>
      classify(surfaceM + shift, low) !== classify(surfaceM + shift, high)).length
    assert.equal(editor.checks.sensitiveCells, sensitiveAtRecordedLevels, eraId)
    if (['low', 'working', 'high'].every(water => editor.checks.waterLevelsMZMPS[water] === earlySeaLevels[eraId][water])) {
      assert.equal(editor.checks.sensitiveCells, north(edition.terrain).filter(record => record.sensitive).length, eraId)
    }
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
