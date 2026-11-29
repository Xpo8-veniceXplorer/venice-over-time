import assert from 'node:assert/strict'
import test from 'node:test'
import mask from '../data/period-city/giudecca-period-mask.json' with { type: 'json' }

const editions = ['1500', 'c1729', '1846', 'c1863', 'c1886', '1913']
const planRows = Object.fromEntries(mask.retirements.filter(row => row.cause === 'plan').map(row => [row.edition, row]))

test('each plan retirement follows the recorded rule and tolerance', () => {
  assert.deepEqual(Object.keys(planRows).sort(), [...editions].sort())
  for (const edition of editions.slice(1)) {
    const registration = mask.registration[edition]
    const heldOut = registration.controls.map(control => control.heldOutResidualM).sort((a, b) => a - b)
    const middle = heldOut.length / 2
    const median = heldOut.length % 2 ? heldOut[Math.floor(middle)] : (heldOut[middle - 1] + heldOut[middle]) / 2
    assert.ok(Math.abs(median - registration.heldOutMedianM) <= 0.1, edition)
    assert.equal(registration.toleranceM, Math.max(10, 5 * Math.ceil(registration.heldOutMedianM / 5)), edition)
    assert.equal(mask.editions[edition].toleranceM, registration.toleranceM, edition)
    const retired = new Set(planRows[edition].ids)
    assert.equal(retired.size, planRows[edition].ids.length, edition)
    for (const [id, covered, beyond, decision] of mask.checks[edition]) {
      const byRule = covered >= 0.5 && beyond >= 0.5
      if (decision === 'keep-photoplan') {
        assert.equal(edition, '1913', id)
        assert.ok(byRule, id)
      } else {
        assert.equal(decision, byRule ? 'retire' : 'keep', id)
      }
      assert.equal(retired.has(id), decision === 'retire', id)
    }
  }
})

test('1500 retires only what Ughi shows open, and San Biagio stands in 1913', () => {
  const ughi = new Set(planRows.c1729.ids)
  assert.ok(planRows['1500'].ids.every(id => ughi.has(id)))
  for (const id of mask.exceptions.sanBiagio1913.ids) {
    assert.ok(!mask.retirements.some(row => row.edition === '1913' && row.ids.includes(id)), id)
    assert.ok(mask.gradeRecords.some(record => record.id === id && record.editions.includes('1913')), id)
  }
})

test('retirement rows and grade records are bilingual and cited', () => {
  for (const row of mask.retirements) {
    assert.ok(editions.includes(row.edition), row.edition)
    assert.ok(row.ids.length > 0 && row.reason && row.reasonIt, row.edition)
    assert.match(row.record, /^public\/reviews\/district-audits\/giudecca-.+-recheck\.json$/)
    if (row.cause === 'modern-structure') assert.match(row.osm, /^https:\/\/www\.openstreetmap\.org\/way\/\d+$/)
  }
  for (const record of mask.gradeRecords) {
    for (const [attribute, entry] of Object.entries(record.attributes)) {
      assert.match(entry.grade, /^[A-D]$/, `${record.id} ${attribute}`)
      assert.ok(entry.note.en && entry.note.it, `${record.id} ${attribute}`)
      assert.ok(entry.sources.every(source => /^https:\/\//.test(source) || source.startsWith('period-city-event-')),
        `${record.id} ${attribute}`)
    }
  }
  for (const [id, decisions] of Object.entries(mask.heldOutlines)) {
    for (const [edition, decision] of Object.entries(decisions)) {
      assert.ok(['retire', 'keep', 'keep-photoplan', 'not drawn'].includes(decision), id)
      assert.equal(planRows[edition].ids.includes(id), decision === 'retire', `${id} ${edition}`)
    }
  }
})
