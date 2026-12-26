import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { copy } from '../src/copy.js'
import { earlyCoverageRows } from '../src/early-editions.js'
import { earlyLandscape, earlyLandscapeSources, earlySeaLevels } from '../src/early-landscape.js'
import { auditEarlyPolygons } from '../scripts/audit-early-polygons.mjs'
import { deriveSeaLevels, editionYears, fitPoints, readLedger } from '../scripts/early-sea-levels.mjs'

const ledger = readLedger()
const derived = JSON.parse(readFileSync(new URL('../research/data/early-lagoon/sea-levels.json', import.meta.url), 'utf8'))
const eras = Object.keys(editionYears)
const scenarios = ['low', 'working', 'high']

test('the checked-in levels and terrain match the index-point derivation', () => {
  assert.deepEqual(deriveSeaLevels(ledger), derived)
  assert.deepEqual(Object.keys(derived.editions), eras)
  for (const era of eras) {
    assert.deepEqual(scenarios.map(water => earlySeaLevels[era][water]), scenarios.map(water => derived.editions[era][water]), era)
  }
})

test('every edition level cites index points dated to the edition', () => {
  const points = new Map(ledger.points.map(point => [point.id, point]))
  for (const era of eras) {
    const { year, indexPointIds } = derived.editions[era]
    assert.ok(indexPointIds.length >= 1, era)
    for (const id of indexPointIds) {
      const point = points.get(id)
      assert.equal(point.use, 'fit', id)
      assert.ok(point.calYear[0] <= year && year <= point.calYear[1], `${id} at ${year}`)
    }
  }
})

test('low, working and high water are ordered and rise with date', () => {
  for (const era of eras) {
    const { low, working, high } = derived.editions[era]
    assert.ok(low < working && working < high, era)
  }
  for (const [previous, era] of eras.slice(1).map((era, index) => [eras[index], era])) {
    for (const water of scenarios) {
      assert.ok(derived.editions[era][water] >= derived.editions[previous][water], `${water} ${previous} → ${era}`)
    }
  }
})

test('the ledger records each fitted point with its source, age, elevation, indicative meaning and datum', () => {
  const fitted = fitPoints(ledger)
  assert.deepEqual(fitted.map(point => point.id), ledger.points.filter(point => point.use === 'fit').map(point => point.id))
  assert.equal(derived.fit.points, fitted.length)
  for (const point of ledger.points) {
    assert.ok(ledger.sources[point.source]?.url, point.id)
    assert.ok(point.locator, point.id)
  }
  for (const point of fitted) {
    assert.ok(point.sourceUrl && point.labCode && point.material && point.datum, point.id)
    assert.equal(point.calYear[0], 1950 - point.calBP[1])
    assert.equal(point.calYear[1], 1950 - point.calBP[0])
    assert.ok(Number.isFinite(point.sampleAltitudeM) && point.indicativeMeaning && point.indicativeRangeM > 0, point.id)
    assert.ok(Math.abs(point.sampleAltitudeM - point.referenceWaterLevelM - point.rslM) < 0.021, point.id)
    assert.ok(point.rslErrorM > 0, point.id)
  }
  for (const tie of ledger.datumTies) assert.ok(ledger.sources[tie.source]?.url, tie.id)
  const groups = new Map(ledger.datumGroups.map(group => [group.id, group]))
  for (const point of fitted) assert.ok(groups.has(point.datumGroup), point.id)
  for (const group of groups.values()) {
    assert.ok(group.basis && group.ties.every(id => ledger.datumTies.some(tie => tie.id === id)), group.id)
  }
  assert.ok(earlyLandscapeSources.index2016.note.en.includes(`the ${fitted.length} points`))
  assert.ok(earlyLandscapeSources.index2016.note.it.includes(`dai ${fitted.length} punti`))
})

test('reweighting uses only numeric indicative limits and preserves the published vertical errors', () => {
  const points = fitPoints(ledger)
  const inferred = []
  for (const point of points) {
    if (point.indicativeMeaning === 'HAT-MSL') {
      inferred.push(point.id)
      assert.equal(point.rslErrorFromTermsM, undefined)
      continue
    }
    assert.equal(point.indicativeMeaning, 'MSL to -' + point.indicativeRangeM)
    const terms = point.errorTerms.split(';').map(term => Number(term.match(/\(([\d,]+)\)/)[1].replace(',', '.')))
    const combined = Math.hypot(point.indicativeRangeM / 2, ...terms)
    assert.equal(point.rslErrorFromTermsM, Number(combined.toFixed(3)), point.id)
  }
  assert.deepEqual(inferred, ['vacchi2016-row608', 'vacchi2016-row613'])
  for (const [row, published, combined] of [
    [586, 0.6, 0.656], [587, 0.6, 0.656], [607, 0.58, 0.624], [614, 0.6, 0.678],
    [615, 0.7, 0.678], [616, 1, 1.1], [617, 1, 1.1], [618, 1, 1.1], [619, 0.6, 0.678],
  ]) {
    const point = points.find(p => p.id === 'vacchi2016-row' + row)
    assert.deepEqual([point.rslErrorM, point.rslErrorFromTermsM], [published, combined])
  }
  const { errorsFromTerms, reportedErrorFloor } = derived.sensitivity
  for (const era of eras) {
    const { working } = derived.editions[era]
    assert.equal(Math.round(100 * (working - errorsFromTerms[era])), editionYears[era] >= 1160 ? 3 : 2, era)
    assert.equal(Math.round(100 * (working - reportedErrorFloor[era])), 2, era)
  }
})

test('low and high cover ±1σ and every sensitivity case', () => {
  const { datumAtLowestTies, datumAtHighestTies, errorsFromTerms, reportedErrorFloor, windowCalBP, withoutReference } = derived.sensitivity
  const cases = [datumAtLowestTies, datumAtHighestTies, errorsFromTerms, reportedErrorFloor,
    ...Object.values(windowCalBP), ...Object.values(withoutReference)]
  assert.ok(Object.keys(withoutReference).length >= 5)
  for (const era of eras) {
    const { low, working, high, sigmaM } = derived.editions[era]
    assert.ok(low <= working - sigmaM + 0.011 && high >= working + sigmaM - 0.011, era)
    for (const alternative of cases) assert.ok(low <= alternative[era] && alternative[era] <= high, era)
  }
})

test('matched northern and central points leave the spatial difference unresolved', () => {
  assert.equal(derived.north.resolved, false)
  assert.ok(Math.abs(derived.north.offsetM) <= 2 * derived.north.sigmaM)
  assert.match(copy.en.early.waterDatum, /northern lagoon and central Venice unresolved/)
})

test('the same depth below working water explains the different readings of the open flats', () => {
  for (const era of eras) {
    if (editionYears[era] >= 1200) continue
    const levels = derived.editions[era]
    for (const water of scenarios) {
      const { properties: flat } = earlyLandscape(era, water).features.find(f => f.properties.zone === 'lagoon')
      assert.equal(Math.round(100 * (levels.working - flat.surfaceM)), 25, era)
      const cm = Math.round(100 * (flat.surfaceM - levels[water]))
      assert.equal(flat.classification, cm >= 0 ? 'marsh' : cm >= -50 ? 'mudflat' : 'channel', `${era} ${water}`)
    }
  }
})

test('reader numbers follow the regenerated terrain', () => {
  const edition = eraId => auditEarlyPolygons().editions.find(entry => entry.eraId === eraId)
  const sensitive = (eraId, areaId) => edition(eraId).terrain.filter(record => record.sensitive && record.areaIds.includes(areaId))
  const area = records => records.flatMap(record => record.polygons).reduce((sum, part) => sum + part.areaM2, 0) / 1e6

  const north = sensitive('421', 'northern-lagoon')
  const note = earlyCoverageRows.find(row => row.eraId === '421' && row.areaId === 'northern-lagoon').releaseNotes[1]
  assert.equal(north.length, 10)
  assert.ok(note.en.includes(`Ten cells covering about ${area(north).toFixed(1)} km²`))
  assert.ok(note.it.includes(`Dieci unità, per circa ${area(north).toFixed(1).replace('.', ',')} km²`))

  const rivoalto = area(sensitive('421', 'rivoalto')).toFixed(2)
  assert.ok(copy.en.early.rivoalto421.sensitivity.endsWith(`${rivoalto} km²`))
  assert.ok(copy.it.early.rivoalto421.sensitivity.endsWith(`${rivoalto.replace('.', ',')} km²`))

  const cell = zone => earlyLandscape('c1200').features.find(({ properties }) => properties.zone === zone).properties
  const format = (value, locale) => new Intl.NumberFormat(locale, { minimumFractionDigits: 2, signDisplay: 'always' })
    .format(value).replace('-', '−')
  for (const zone of ['rivoalto-north', 'rivoalto-flats']) {
    const { surfaceM, note: { en, it } } = cell(zone)
    assert.ok(en.includes(`${format(surfaceM, 'en')} m ZMPS`), zone)
    assert.ok(it.includes(`${format(surfaceM, 'it')} m ZMPS`), zone)
  }
})
