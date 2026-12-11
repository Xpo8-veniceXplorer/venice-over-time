// Gap 4 of docs/release-status.md: the coverage note of each area–edition whose ordinary footprints come from the
// 1808 parcel vectors (1500 to 1913) states the held-out error measured for that area in research/data/survey-residuals.json.
import assert from 'node:assert/strict'
import test from 'node:test'
import residuals from '../research/data/survey-residuals.json' with { type: 'json' }
import { coverageRows, featureEvidence } from '../src/city-evidence.js'
import { islandAreas } from '../src/island-evidence.js'

const parcelEditions = ['1500', 'c1729', '1846', 'c1863', 'c1886', '1913']
const byArea = Object.fromEntries(residuals.parcels1808.map(sheet => [sheet.area, sheet]))

test('each 1500–1913 coverage row states its area’s measured 1808 footprint error in both languages', () => {
  // The island areas draw no building before Today and lie outside the 1808 register (research/notes/city/islands-bake.md).
  const rows = coverageRows.filter(row => parcelEditions.includes(row.eraId) && !Object.hasOwn(islandAreas, row.areaId))
  assert.equal(rows.length, 42)
  for (const row of rows) {
    const sheet = byArea[row.areaId]
    assert.ok(sheet, row.areaId)
    const label = `${row.areaId}/${row.eraId}`
    if (sheet.status === 'not-covered') {
      assert.ok(row.gaps.some(gap => gap.en.includes('no measured footprint error')), label)
      assert.ok(row.gaps.some(gap => gap.it.includes('nessun errore misurato')), label)
      continue
    }
    const en = `${sheet.p90Meters.toFixed(2)} m`
    const it = `${sheet.p90Meters.toFixed(2).replace('.', ',')} m`
    assert.ok(row.gaps.some(gap => gap.en.includes(en) && gap.en.includes('3 m')), `${label} states ${en}`)
    assert.ok(row.gaps.some(gap => gap.it.includes(it) && gap.it.includes('3 m')), `${label} states ${it}`)
  }
})

test('the 1500–1913 ordinary notes name the 1808 parcels, not modern outlines, as the footprint source', () => {
  for (const eraId of parcelEditions) {
    const { note } = featureEvidence(eraId, 'ordinary-building')
    assert.ok(note.en.includes('1808'), eraId)
    assert.ok(note.it.includes('1808'), eraId)
    assert.doesNotMatch(note.en, /^(Ordinary forms use modern outlines|Modern-outline)/, eraId)
  }
})
