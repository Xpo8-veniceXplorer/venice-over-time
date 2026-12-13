import assert from 'node:assert/strict'
import test from 'node:test'
import places from '../research/data/places.json' with { type: 'json' }
import histories from '../research/data/early-place-histories.json' with { type: 'json' }
import { earlyEditions, earlyPlaces } from '../src/early-editions.js'
import { placesForEra } from '../src/catalog.js'
import { buildIndex } from '../scripts/research-page.mjs'

const editionYears = earlyEditions('en').map(era => era.year)
const entry = (id, item) => {
  assert.ok(Number.isInteger(item.year), `${id} year`)
  for (const field of ['title', 'text']) assert.ok(item[field]?.en && item[field]?.it, `${id} ${item.year} ${field}`)
  assert.ok(item.source, `${id} ${item.year} source`)
  for (const url of [item.url, ...(item.citations ?? []).map(cite => cite.url)]) assert.match(url, /^https:\/\//, `${id} ${item.year}`)
  for (const cite of item.citations ?? []) assert.ok(cite.title.en && cite.title.it, `${id} ${item.year} citation`)
}

// The map card lists a place's observations in order, and the evidence records name each one by place and year.
test('each city place lists its dated history in year order, one entry a year', () => {
  for (const place of places) {
    const years = place.observations.map(item => item.year)
    assert.ok(years.every((year, i) => !i || years[i - 1] < year), `${place.id}: ${years.join(', ')}`)
    for (const item of place.observations) entry(place.id, item)
  }
})

test('an early place’s history entries end in their own year, before 1500 and off the edition years', () => {
  for (const [id, items] of Object.entries(histories)) {
    const place = earlyPlaces.find(early => early.id === id)
    assert.ok(place, id)
    const years = [...place.observations, ...items].map(item => item.year)
    assert.equal(new Set(years).size, years.length, `${id}: ${years.join(', ')}`)
    for (const item of items) {
      entry(id, item)
      assert.equal(item.until, item.year, `${id} ${item.year}`)
      assert.ok(item.year < 1500 && !editionYears.includes(item.year), `${id} ${item.year}`)
    }
  }
})

test('the research page tells an early place’s history, and no edition shows it as a card', () => {
  const index = buildIndex()
  for (const [id, items] of Object.entries(histories)) {
    const story = index.places.find(place => place.id === id).observations
    for (const item of items) assert.ok(story.some(shown => shown.year === item.year && shown.title.en === item.title.en), `${id} ${item.year}`)
    for (const era of earlyEditions('en')) {
      const card = placesForEra(era).find(place => place.id === id)
      for (const item of items) assert.ok(!card?.observations.some(shown => shown.title.en === item.title.en), `${era.id} ${id} ${item.year}`)
    }
  }
})
