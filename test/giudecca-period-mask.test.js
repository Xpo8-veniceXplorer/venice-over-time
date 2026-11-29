import assert from 'node:assert/strict'
import test from 'node:test'
import mask from '../data/period-city/giudecca-period-mask.json' with { type: 'json' }

const editions = ['1500', 'c1729', '1846', 'c1863', 'c1886', '1913']
const planIds = edition => mask.retirements.filter(row => row.edition === edition && row.cause.startsWith('plan'))
  .flatMap(row => row.ids)
// Retirements decided by the plans, on or off the sheet, as distinct from the modern structures.
const retiredIds = edition => mask.retirements.filter(row => row.edition === edition && row.cause !== 'modern-structure')
  .flatMap(row => row.ids)
// Off-sheet decisions, which follow the bracketing plans and the 1911 photoplan instead of the tolerance rule.
const offSheet = new Set(['retire-bracketed', 'retire-photoplan', 'keep-graded-d'])

test('each plan retirement follows the recorded rule and tolerance', () => {
  for (const edition of editions.slice(1)) {
    const registration = mask.registration[edition]
    const heldOut = registration.controls.map(control => control.heldOutResidualM).sort((a, b) => a - b)
    const middle = heldOut.length / 2
    const median = heldOut.length % 2 ? heldOut[Math.floor(middle)] : (heldOut[middle - 1] + heldOut[middle]) / 2
    assert.ok(Math.abs(median - registration.heldOutMedianM) <= 0.1, edition)
    assert.equal(registration.toleranceM, Math.max(10, 5 * Math.ceil(registration.heldOutMedianM / 5)), edition)
    assert.equal(mask.editions[edition].toleranceM, registration.toleranceM, edition)
    const retired = new Set(retiredIds(edition))
    assert.equal(retired.size, retiredIds(edition).length, edition)
    for (const [id, covered, beyond, decision] of mask.checks[edition]) {
      const byRule = covered >= 0.5 && beyond >= 0.5
      if (edition === 'c1729' && ['retire-reading', 'keep-graded-d'].includes(decision)) {
        // A plan reading overrides the tolerance rule on Ughi (UGHI_READINGS): the rule alone would keep the outline.
        assert.ok(covered >= 0.5 && !byRule, id)
        if (decision === 'keep-graded-d') assert.ok(mask.gradeRecords.some(row => row.id === id && row.editions.includes('c1729')), id)
      } else if (offSheet.has(decision) || (decision === 'keep-photoplan' && covered < 0.5)) {
        assert.ok(covered < 0.5, id)
        assert.equal(edition, decision === 'retire-bracketed' ? 'c1863' : '1913', id)
      } else if (decision === 'keep-photoplan') {
        assert.equal(edition, '1913', id)
        assert.ok(byRule, id)
        assert.ok(mask.photoplanKept1913[id] || mask.exceptions.sanBiagio1913.ids.includes(id), id)
      } else {
        assert.equal(decision, byRule ? 'retire' : 'keep', id)
      }
      assert.equal(retired.has(id), decision.startsWith('retire'), id)
    }
  }
})

test('1500 retires what Ughi shows open, under the clouds too, and San Biagio stands in 1913', () => {
  const ughi = new Set(planIds('c1729'))
  const retired = new Set(planIds('1500'))
  const hidden = new Set(mask.retirements.filter(row => row.edition === '1500' && row.cause === 'plan-woodcut-hidden')
    .flatMap(row => row.ids))
  for (const [id, decision] of mask.checks['1500']) {
    assert.equal(retired.has(id), decision.startsWith('retire'), id)
    assert.equal(hidden.has(id), decision === 'retire-hidden', id)
    if (decision.startsWith('retire')) assert.ok(ughi.has(id), id)
  }
  // The 25 outlines under the Auster clouds (giudecca-1500-independent-final-recheck-i4.json, bakeCorrections[1]).
  assert.equal(hidden.size, 25)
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

test('off-sheet outlines follow the bracketing plans and the 1911 photoplan', () => {
  // giudecca-c1863- and giudecca-1913-independent-final-recheck-i4.json, bakeCorrections[1].
  const decided = edition => Object.fromEntries(mask.checks[edition].map(row => [row[0], row.at(-1)]))
  const c1863 = decided('c1863')
  for (const id of ['osm-20804210-40386016652afce8', 'osm-20804210-ddfaea6127537a65']) {
    assert.equal(c1863[id], 'retire-bracketed', id)
    assert.ok(retiredIds('c1863').includes(id), id)
  }
  const y1913 = decided('1913')
  assert.equal(y1913['osm-19269850-bb13dc98dd7c6867'], 'retire-photoplan')
  assert.equal(y1913['osm-23827960-361bab1d445f5edb'], 'keep-photoplan')
  const graded = ['osm-20804210-07db60df9c12c60f', 'osm-20804210-40386016652afce8', 'osm-20804210-7cdfa40832c32b5c',
    'osm-20804210-ddfaea6127537a65', 'osm-23828290-f59a5d9f2c0374c6']
  assert.deepEqual(Object.keys(y1913).filter(id => y1913[id] === 'keep-graded-d').sort(), graded)
  for (const id of graded) {
    const record = mask.gradeRecords.find(row => row.id === id)
    assert.deepEqual(record?.editions, ['1913'], id)
    assert.deepEqual([record.attributes.position.grade, record.attributes.footprint.grade], ['D', 'D'], id)
  }
})

test('the Ughi trace drops built strips narrower than 8 m and the Zitelle date is C', () => {
  // giudecca-c1729-independent-final-recheck-i4.json, bakeCorrections[0] and [1].
  for (const id of ['osm-1388412270-f17c4cb851aa0d92', 'osm-20804210-fe266e30517704e8']) assert.ok(planIds('c1729').includes(id), id)
  assert.ok(planIds('1500').includes('osm-23827960-32ea7c4e179a6845'))
  // The outline in Ughi's water off the south shore retires on the plan reading; the two the tolerance keeps on open
  // ground keep position and footprint D in 1500 and c. 1729.
  for (const edition of ['1500', 'c1729']) assert.ok(planIds(edition).includes('osm-23828290-23a27da61126f8fd'), edition)
  for (const id of ['osm-1388413220-7d7108d672826519', 'osm-20804210-adb0b681dc0b386f']) {
    const record = mask.gradeRecords.find(row => row.id === id)
    assert.deepEqual(record?.editions, ['1500', 'c1729'], id)
    assert.deepEqual([record.attributes.position.grade, record.attributes.footprint.grade], ['D', 'D'], id)
  }
  const zitelle = mask.gradeRecords.find(row => row.id === 'osm-19269850-175f98d4d669b13d')
  assert.equal(zitelle.attributes.date.grade, 'C')
})
