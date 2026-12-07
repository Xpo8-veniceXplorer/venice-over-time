import test from 'node:test'
import assert from 'node:assert/strict'
import { coverageFor, featureEvidence, evidenceSources } from '../src/city-evidence.js'
import { featureCard } from '../src/review-reader.js'
import packet from '../research/data/district-work/giudecca-today-junghans.json' with { type: 'json' }

for (const { properties: p } of packet.features) {
  test(`${p.id} resolves exact bilingual evidence before generic measured fallback`, () => {
    const record = featureEvidence('today', p.id)
    const coverage = coverageFor('today', 'giudecca')
    for (const source of record.sourceIds) assert.ok(coverage.sourceIds.includes(source), source)
    assert.equal(record.id, p.id)
    assert.equal(featureEvidence('1997', p.id), undefined)
    // The final review grades the flat cap C as an inference from the observed roof range
    // (research/data/district-work/final-review-regrades.json).
    assert.equal(record.attributes.roof.grade, 'C')
    assert.equal(p.roofColourObservationId, undefined)
    for (const locale of ['en', 'it']) {
      const card = featureCard('today', 'ordinary-building', locale, {
        building_id: p.id, height_source_id: p.idedi, height_source: 'arpav-ctrn-edifici',
        height_grade: 'C', survey_foot_m: 1.94, survey_eaves_m: 13.41, survey_height_m: 11.47,
      })
      assert.ok(card.includes(p.label[locale]))
      for (const attribute of ['position', 'footprint', 'height', 'roof', 'appearance', 'date']) {
        assert.ok(card.includes(record.attributes[attribute].note[locale]), attribute)
      }
      for (const id of record.sourceIds) {
        assert.ok(evidenceSources[id].rights[locale])
        assert.ok(evidenceSources[id].limits[locale])
      }
    }
  })
}
