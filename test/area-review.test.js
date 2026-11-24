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
