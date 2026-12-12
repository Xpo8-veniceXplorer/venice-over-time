// The independent review of each edition's boats: research/data/boat-reviews.json, separate from the area–edition
// reviews in research/data/city-reviews.json.
import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import test from 'node:test'
import reviews from '../research/data/boat-reviews.json' with { type: 'json' }
import { boatEditions } from '../scripts/boats.mjs'

const bilingual = value => typeof value?.en === 'string' && value.en.trim() && typeof value?.it === 'string' && value.it.trim()
const recorded = readdirSync(new URL('../research/data/boats/', import.meta.url)).map(name => name.replace(/\.json$/, ''))
const commit = /^[0-9a-f]{8}$/
// Editions whose boats await their first independent review. The coordinator records the review in
// research/data/boat-reviews.json and removes the edition here.
const awaiting = /** @type {string[]} */ ([])

test('every edition with boats has one review, of a named commit', () => {
  assert.deepEqual(Object.keys(reviews).toSorted(), boatEditions.filter(id => recorded.includes(id) && !awaiting.includes(id)).toSorted())
  for (const [edition, review] of Object.entries(reviews)) {
    assert.match(review.reviewed, commit, edition + ': reviewed commit')
    assert.equal(review.run, `boats-${edition}-${review.reviewed}`, edition + ': run ID')
    assert.match(review.date, /^\d{4}-\d{2}-\d{2}$/, edition + ': date')
    assert.ok(bilingual(review.reviewer) && bilingual(review.method), edition + ': reviewer and method need en and it')
  }
})

test('each review records its seeded sample and the berths it checked', () => {
  for (const [edition, review] of Object.entries(reviews)) {
    assert.equal(review.sample.length, 12, edition + ': twelve sampled boats')
    assert.equal(new Set(review.sample).size, 12, edition + ': sample listed twice')
    for (const id of review.sample) assert.match(id, new RegExp(`^${edition}-[mw]-[0-9a-z]+$`), edition + ': sample id ' + id)
    assert.ok(Number.isInteger(review.berthsChecked) && review.berthsChecked >= 0, edition + ': berths checked')
  }
})

test('a review passes only once every failure is fixed and re-checked', () => {
  for (const [edition, review] of Object.entries(reviews)) {
    assert.ok(['passed', 'failed'].includes(review.status), edition + ': status')
    for (const failure of review.failures) {
      assert.ok(failure.feature && failure.attribute, edition + ': failure names its feature and attribute')
      assert.ok(bilingual(failure.finding) && bilingual(failure.fix), edition + ': finding and fix need en and it')
      assert.match(failure.fixed, commit, edition + ': commit that fixed ' + failure.feature)
    }
    if (review.status !== 'passed') continue
    if (review.failures.length) {
      assert.equal(review.recheck?.result, 'passed', edition + ': failures need a passed re-check')
      assert.match(review.recheck.reviewed, commit, edition + ': re-checked commit')
    }
  }
})
