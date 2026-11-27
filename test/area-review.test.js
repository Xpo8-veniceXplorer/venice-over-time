import assert from 'node:assert/strict'
import test from 'node:test'
import { areaReview } from '../src/area-review.js'
import { areaReviewNotes } from '../src/review-reader.js'

test('an explicit decision must be documented and the editor cannot sign independent release', () => {
  const decision = { reviewer: 'Editor', date: '2026-11-23', status: 'passed', record: 'Audit' }
  assert.throws(() => areaReview('san-polo', '1846', { editor: false }), /documented review/)
  assert.throws(() => areaReview('san-polo', '1846', {
    editor: decision, independent: { ...decision, reviewer: ' editor ' },
  }), /independent reviewer/)
})

test('district decisions show their status, attribution and record in both languages', () => {
  const independent = {
    reviewer: 'Reviewer <A>', date: '2026-11-23', status: 'corrections-required',
    record: '/reviews/district-audits/san-polo-1846.json',
  }
  const { review } = areaReview('san-polo', '1846', {
    independent, italian: { ...independent, reviewer: 'Lettore', record: 'Note <1>', status: 'passed' },
  })
  for (const [locale, status] of [['en', 'Corrections required'], ['it', 'Correzioni necessarie']]) {
    const markup = areaReviewNotes(review, locale)
    assert.ok(markup.includes(status))
    assert.match(markup, /Reviewer &lt;A&gt; · 2026-11-23/)
    assert.ok(markup.includes('href="' + independent.record + '"'))
    assert.match(markup, /Lettore.*Note &lt;1&gt;/)
    assert.doesNotMatch(markup, /data-review-stage="specialist"/)
  }
})

test('an early area–edition before 900 needs a passed archaeology stage to count as reviewed', () => {
  const passed = reviewer => ({ reviewer, date: '2026-11-27', status: 'passed', record: '/reviews/district-audits/test.json' })
  const stages = {
    research: passed('Research'), artist: passed('Artist'), editor: passed('Editor'), independent: passed('Independent'),
  }
  assert.equal(areaReview('rivoalto', 'c700', stages, true).status, 'open')
  assert.equal(areaReview('rivoalto', 'c700', { ...stages, archaeology: { ...passed('Archaeology'), status: 'corrections-required' } }, true).status, 'open')
  assert.equal(areaReview('rivoalto', 'c700', { ...stages, archaeology: passed('Archaeology') }, true).status, 'reviewed')
  assert.equal(areaReview('san-marco', 'c1200', stages, true).status, 'reviewed')
  assert.equal(areaReview('san-polo', '1846', stages).status, 'reviewed')
})
