import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import mask from '../research/data/period-city/giudecca-period-mask.json' with { type: 'json' }
import east from '../research/data/period-city/giudecca-ughi-east-registration.json' with { type: 'json' }
import finalReviews from '../research/data/period-city/giudecca-plan-retirements.json' with { type: 'json' }
import recheck1500 from '../public/reviews/district-audits/giudecca-1500-independent-final-recheck-i5.json' with { type: 'json' }
import recheckC1729 from '../public/reviews/district-audits/giudecca-c1729-independent-final-recheck-i5.json' with { type: 'json' }
import { sheetResiduals } from '../scripts/evidence-audit.mjs'

const editions = ['1500', 'c1729', '1846', 'c1863', 'c1886', '1913']
const planIds = edition => mask.retirements.filter(row => row.edition === edition && row.cause.startsWith('plan'))
  .flatMap(row => row.ids)
// Retirements decided by the plans, on or off the sheet, as distinct from the modern structures.
const retiredIds = edition => mask.retirements.filter(row => row.edition === edition && row.cause !== 'modern-structure')
  .flatMap(row => row.ids)
const decided = edition => Object.fromEntries(mask.checks[edition].map(row => [row[0], row.at(-1)]))
const graded = (id, edition) => mask.gradeRecords.find(row => row.id === id && row.editions.includes(edition))
// Off-sheet decisions, which follow the bracketing plans, the part of the outline on the sheet and the 1911 photoplan
// instead of the tolerance rule, with the edition each belongs to.
const offSheet = { 'retire-bracketed': ['c1863'], 'retire-partial': ['c1886'], 'retire-photoplan': ['1913'], 'keep-graded-d': ['c1863', 'c1886', '1913'] }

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
      if (edition === 'c1729' && decision === 'keep-graded-d') {
        // A plan reading (UGHI_READINGS) or Ughi's misplaced Zitelle leaves the outline unsettled, with D grades.
        const zitelle = mask.zitelleUnsettled[id]
        if (zitelle) assert.equal(zitelle.asDrawn, byRule ? 'retire' : 'keep', id)
        else assert.ok(covered >= 0.5 && !byRule, id)
        assert.ok(graded(id, 'c1729'), id)
      } else if (edition === '1846' && decision === 'keep-graded-d') {
        assert.ok(covered >= 0.99 && !byRule, id)
        const record = graded(id, edition)
        for (const attr of ['position', 'footprint']) {
          assert.equal(record.attributes[attr].grade, 'D')
          assert.deepEqual(record.attributes[attr].sources, ['bpl-1846'])
          assert.match(record.attributes[attr].note.en, /1846 plan shows/)
        }
      } else if (offSheet[decision] || (decision === 'keep-photoplan' && covered < 0.5)) {
        assert.ok(covered < 0.5, id)
        assert.ok((offSheet[decision] ?? ['1913']).includes(edition), id)
        if (decision === 'keep-graded-d') assert.ok(graded(id, edition), id)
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

test('1500 retires what Ughi or the c. 1729 final review shows open, under the clouds too, and San Biagio stands in 1913', () => {
  const finalC1729 = finalReviews.retirements.filter(row => row.edition === 'c1729').flatMap(row => row.ids)
  const ughi = new Set([...planIds('c1729'), ...finalC1729])
  const retired = new Set(planIds('1500'))
  const hidden = new Set(mask.retirements.filter(row => row.edition === '1500' && row.cause === 'plan-woodcut-hidden')
    .flatMap(row => row.ids))
  const c1729 = decided('c1729')
  for (const [id, decision] of mask.checks['1500']) {
    assert.equal(retired.has(id), decision.startsWith('retire'), id)
    assert.equal(hidden.has(id), decision === 'retire-hidden', id)
    assert.equal(decision.startsWith('retire'), ughi.has(id), id)
    if (decision === 'keep-graded-d') assert.equal(c1729[id], 'keep-graded-d', id)
  }
  // The 25 outlines under the Auster clouds (giudecca-1500-independent-final-recheck-i4.json, bakeCorrections[1]) and
  // the two the c. 1729 final review retired (giudecca-1500-independent-final-recheck-i5.json, bakeCorrections[2]).
  for (const id of recheck1500.checked[1].ids) assert.ok(hidden.has(id), id)
  for (const id of recheck1500.bakeCorrections[2].ids) assert.ok(retired.has(id) && finalC1729.includes(id), id)
  for (const [id, [fit, reading]] of Object.entries(mask.photoplanKept1913)) {
    assert.ok(['W', 'M', 'E'].includes(fit) && ['roof', 'unclear'].includes(reading), id)
    assert.ok(mask.checks['1913'].some(([check, , , decision]) => check === id && decision === 'keep-photoplan'), id)
  }
  // The 1913 audit's own photoplan readings put these two held walls on open ground.
  for (const id of ['osm-1388413220-d1b4dc2e316ea2c8', 'osm-1388413220-c15482248d960440']) assert.equal(mask.heldOutlines[id]['1913'], 'retire')
  for (const id of mask.exceptions.sanBiagio1913.ids) {
    assert.ok(!mask.retirements.some(row => row.edition === '1913' && row.ids.includes(id)), id)
    assert.ok(graded(id, '1913'), id)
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
    // A grade record never lands on a wall the mask retires in that edition.
    for (const edition of record.editions.filter(edition => editions.includes(edition))) {
      assert.ok(!retiredIds(edition).includes(record.id), `${record.id} ${edition}`)
    }
  }
  for (const [id, decisions] of Object.entries(mask.heldOutlines)) {
    for (const [edition, decision] of Object.entries(decisions)) {
      assert.ok(['retire', 'keep', 'keep-photoplan', 'not drawn'].includes(decision), id)
      assert.equal(planIds(edition).includes(id), decision === 'retire', `${id} ${edition}`)
    }
  }
})

test('off-sheet outlines follow the plans that read them and the 1911 photoplan', () => {
  // giudecca-c1863-, giudecca-c1886- and giudecca-1913-independent-final-recheck-i4.json and -i5.json.
  const [c1863, c1886, y1913] = ['c1863', 'c1886', '1913'].map(decided)
  for (const id of ['osm-20804210-40386016652afce8', 'osm-20804210-ddfaea6127537a65', 'osm-23828290-23a27da61126f8fd']) {
    assert.equal(c1863[id], 'retire-bracketed', id)
    assert.ok(retiredIds('c1863').includes(id), id)
  }
  for (const id of ['osm-19269850-4d14962c3b073fa0', 'osm-23828290-23a27da61126f8fd']) assert.equal(c1886[id], 'retire-partial', id)
  assert.equal(c1886['osm-23828290-4add6fd73e1cf4b4'], 'keep-graded-d')
  assert.equal(y1913['osm-19269850-bb13dc98dd7c6867'], 'retire-photoplan')
  assert.equal(y1913['osm-23827960-361bab1d445f5edb'], 'keep-photoplan')
  const unsettled = ['osm-19269850-4d14962c3b073fa0', 'osm-20804210-07db60df9c12c60f', 'osm-20804210-40386016652afce8',
    'osm-20804210-7cdfa40832c32b5c', 'osm-20804210-ddfaea6127537a65', 'osm-23828290-23a27da61126f8fd',
    'osm-23828290-4add6fd73e1cf4b4', 'osm-23828290-f59a5d9f2c0374c6']
  assert.deepEqual(Object.keys(y1913).filter(id => y1913[id] === 'keep-graded-d').sort(), unsettled)
  for (const [edition, ids] of [['1913', unsettled], ['c1886', ['osm-23828290-4add6fd73e1cf4b4']]]) {
    for (const id of ids) {
      const record = graded(id, edition)
      assert.deepEqual(record?.editions, id.endsWith('4add6fd73e1cf4b4') ? ['c1886', '1913'] : [edition], id)
      assert.deepEqual([record.attributes.position.grade, record.attributes.footprint.grade], ['D', 'D'], id)
    }
  }
  // The cards of the three south-shore outlines give the 1846 reading too (giudecca-1913-independent-final-recheck-i5.json,
  // bakeCorrections[0]), and the merged card of the one graded in both editions gives each edition's evidence.
  for (const id of ['osm-19269850-4d14962c3b073fa0', 'osm-23828290-23a27da61126f8fd', 'osm-23828290-4add6fd73e1cf4b4']) {
    const { position } = graded(id, '1913').attributes
    assert.ok(position.sources.includes('bpl-1846') && /1846 plan shows/.test(position.note.en) && /pianta del 1846/.test(position.note.it), id)
  }
  const both = graded('osm-23828290-4add6fd73e1cf4b4', 'c1886').attributes.position.note
  assert.match(both.en, /^c\. 1886: .* 1913: .*photoplan/)
  assert.match(both.it, /^1886 circa: .* 1913: .*fotopiano/)
})

test('each wall has one grade record per edition', () => {
  const ids = mask.gradeRecords.flatMap(record => record.editions.map(era => era + '/' + record.id))
  assert.equal(new Set(ids).size, ids.length)
})

test('the 1846 open-bank readings cover the twelve reviewed outlines and the two off-sheet brackets', () => {
  const report = new URL('../public/reviews/district-audits/giudecca-1846-independent-final-recheck-i8.json', import.meta.url)
  const [correction] = JSON.parse(readFileSync(report, 'utf8')).bakeCorrections
  const ids = [...correction.ids, ...correction.candidates]
  assert.deepEqual(mask.checks['1846'].filter(row => row.at(-1) === 'keep-graded-d').map(row => row[0]).sort(), ids.sort())
  const brackets = ids.filter(id => decided('c1863')[id] === 'keep-graded-d')
  assert.deepEqual(brackets.sort(), ['osm-23828290-108befcf8539f3ab', 'osm-23828290-4add6fd73e1cf4b4'])
  for (const id of brackets) assert.ok(graded(id, 'c1863').attributes.footprint.sources.includes('ettling-c1863'))
})

test('the Ughi trace counts engraved water as water and the Zitelle date is C', () => {
  // giudecca-c1729-independent-final-recheck-i4.json, bakeCorrections[0] and [1].
  for (const id of ['osm-1388412270-f17c4cb851aa0d92', 'osm-20804210-fe266e30517704e8']) assert.ok(planIds('c1729').includes(id), id)
  assert.ok(planIds('1500').includes('osm-23827960-32ea7c4e179a6845'))
  // The outlines the re-check after I5 finds on Ughi's engraved south-shore water, the gardens beside it and the mouth of
  // the Rio della Croce (bakeCorrections[0] of the c. 1729 and 1500 records), and the two the re-traced shore settles
  // instead of a reading, retire.
  for (const [edition, record] of [['c1729', recheckC1729], ['1500', recheck1500]]) {
    for (const id of [...record.bakeCorrections[0].ids, 'osm-23828290-23a27da61126f8fd', 'osm-1388413220-7d7108d672826519']) {
      assert.ok(planIds(edition).includes(id), `${id} ${edition}`)
    }
  }
  assert.ok(mask.editions.c1729.water.coordinates.length > 0)
  const quay = graded('osm-20804210-adb0b681dc0b386f', 'c1729')
  assert.deepEqual(quay?.editions, ['1500', 'c1729'])
  assert.deepEqual([quay.attributes.position.grade, quay.attributes.footprint.grade], ['D', 'D'])
  const zitelle = mask.gradeRecords.find(row => row.id === 'osm-19269850-175f98d4d669b13d')
  assert.equal(zitelle.attributes.date.grade, 'C')
})

test('the eastern Ughi check points reproduce their residuals and P90 through sheetResiduals', () => {
  // giudecca-c1729-independent-final-recheck-i5.json, bakeCorrections[1].
  assert.deepEqual(mask.registration.c1729.east, east)
  assert.deepEqual(east.checkPoints.map(({ id }) => id), ['CR', 'SCR', 'CIT', 'TIP'])
  assert.ok(east.fitIds.every(id => /^(atlas-\d+|shift-.+)$/.test(id)))
  // Global z16 pixels of the registered tiles to metres east and north of 12.32° E, 45.426° N (the mask's frame).
  const world = 2 ** 16 * 256
  const metresPerPixel = 156543.03392804097 * Math.cos(45.426 * Math.PI / 180) / 2 ** 16
  const mercator = latitude => Math.log(Math.tan(latitude * Math.PI / 180) + 1 / Math.cos(latitude * Math.PI / 180))
  const local = ([longitude, latitude]) => [(longitude - 12.32) / 360 * world * metresPerPixel,
    (mercator(latitude) - mercator(45.426)) / (2 * Math.PI) * world * metresPerPixel]
  const pixelLonLat = ([x, y]) => [x / world * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * y / world))) * 180 / Math.PI]
  for (const point of east.points) {
    const plan = local(pixelLonLat(point.pixel)).map((value, index) => value + east.shiftM[index])
    const ground = local(point.ground)
    const check = east.checkPoints.find(({ id }) => id === point.id)
    assert.ok(Math.abs(plan[0] - ground[0] - check.eastMeters) < 0.02 && Math.abs(plan[1] - ground[1] - check.northMeters) < 0.02, point.id)
    assert.ok(point.feature.en && point.feature.it && point.source, point.id)
  }
  const result = sheetResiduals(east)
  assert.equal(Math.round(result.p90Meters * 100) / 100, east.p90Meters)
  assert.equal(result.status, east.status)
  // The placement holds at the Rio della Croce, Santa Croce and the tip; Ughi draws the Zitelle about 153 m away, and no
  // decision changes when his Zitelle is moved onto the church's site.
  const metres = Object.fromEntries(result.residuals.map(({ id, meters }) => [id, meters]))
  for (const id of ['CR', 'SCR', 'TIP']) assert.ok(metres[id] < 10, id)
  assert.ok(metres.CIT > 150)
  for (const id of Object.keys(mask.zitelleUnsettled)) assert.equal(decided('c1729')[id], 'keep-graded-d', id)
})
