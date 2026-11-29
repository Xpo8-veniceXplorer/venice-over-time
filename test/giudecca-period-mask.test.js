import assert from 'node:assert/strict'
import test from 'node:test'
import mask from '../data/period-city/giudecca-period-mask.json' with { type: 'json' }

const editions = ['1500', 'c1729', '1846', 'c1863', 'c1886', '1913']
const planIds = edition => mask.retirements.filter(row => row.edition === edition && row.cause.startsWith('plan'))
  .flatMap(row => row.ids)

test('each plan retirement follows the recorded rule and tolerance', () => {
  for (const edition of editions.slice(1)) {
    const registration = mask.registration[edition]
    const heldOut = registration.controls.map(control => control.heldOutResidualM).sort((a, b) => a - b)
    const middle = heldOut.length / 2
    const median = heldOut.length % 2 ? heldOut[Math.floor(middle)] : (heldOut[middle - 1] + heldOut[middle]) / 2
    assert.ok(Math.abs(median - registration.heldOutMedianM) <= 0.1, edition)
    assert.equal(registration.toleranceM, Math.max(10, 5 * Math.ceil(registration.heldOutMedianM / 5)), edition)
    assert.equal(mask.editions[edition].toleranceM, registration.toleranceM, edition)
    const retired = new Set(planIds(edition))
    assert.equal(retired.size, planIds(edition).length, edition)
    for (const [id, covered, beyond, decision] of mask.checks[edition]) {
      const byRule = covered >= 0.5 && beyond >= 0.5
      if (decision === 'keep-photoplan') {
        assert.equal(edition, '1913', id)
        assert.ok(byRule, id)
        assert.ok(mask.photoplanKept1913[id] || mask.exceptions.sanBiagio1913.ids.includes(id), id)
      } else {
        assert.equal(decision, byRule ? 'retire' : 'keep', id)
      }
      assert.equal(retired.has(id), decision === 'retire', id)
    }
  }
})

test('1500 retires only what Ughi shows open where the woodcut is legible, and San Biagio stands in 1913', () => {
  const ughi = new Set(planIds('c1729'))
  const retired = new Set(planIds('1500'))
  for (const [id, decision] of mask.checks['1500']) {
    assert.equal(retired.has(id), decision === 'retire', id)
    if (decision !== 'keep') assert.ok(ughi.has(id), id)
  }
  assert.ok(mask.checks['1500'].some(([, decision]) => decision === 'unresolved-woodcut'))
  for (const [id, [fit, reading]] of Object.entries(mask.photoplanKept1913)) {
    assert.ok(['W', 'M', 'E'].includes(fit) && ['roof', 'unclear'].includes(reading), id)
    assert.ok(mask.checks['1913'].some(([check, , , decision]) => check === id && decision === 'keep-photoplan'), id)
  }
  // The 1913 audit's own photoplan readings put these two held walls on open ground.
  for (const id of ['osm-1388413220-d1b4dc2e316ea2c8', 'osm-1388413220-c15482248d960440']) assert.equal(mask.heldOutlines[id]['1913'], 'retire')
  for (const id of mask.exceptions.sanBiagio1913.ids) {
    assert.ok(!mask.retirements.some(row => row.edition === '1913' && row.ids.includes(id)), id)
    assert.ok(mask.gradeRecords.some(record => record.id === id && record.editions.includes('1913')), id)
  }
})

test('retirement rows and grade records are bilingual and cited', () => {
  for (const source of Object.values(mask.gradeSources)) {
    assert.ok(source.title.en && source.title.it, source.url)
    assert.match(source.url, /^https:\/\//)
  }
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
      assert.ok(entry.sources.every(source => mask.gradeSources[source] || source === 'arpav-ctrn-edifici' ||
        source.startsWith('period-city-event-')), `${record.id} ${attribute}`)
    }
  }
  for (const [id, decisions] of Object.entries(mask.heldOutlines)) {
    for (const [edition, decision] of Object.entries(decisions)) {
      assert.ok(['retire', 'keep', 'keep-photoplan', 'not drawn'].includes(decision), id)
      assert.equal(planIds(edition).includes(id), decision === 'retire', `${id} ${edition}`)
    }
  }
})
