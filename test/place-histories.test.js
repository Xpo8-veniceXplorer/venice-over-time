import assert from 'node:assert/strict'
import test from 'node:test'
import places from '../research/data/places.json' with { type: 'json' }
import histories from '../research/data/place-histories.json' with { type: 'json' }
import { allPlaces } from '../src/catalog.js'
import { buildIndex } from '../scripts/research-page.mjs'

const entry = (id, item) => {
  assert.ok(Number.isInteger(item.year), `${id} year`)
  for (const field of ['title', 'text']) assert.ok(item[field]?.en && item[field]?.it, `${id} ${item.year} ${field}`)
  assert.ok(item.source, `${id} ${item.year} source`)
  for (const url of [item.url, ...(item.citations ?? []).map(cite => cite.url)]) assert.match(url, /^https:\/\//, `${id} ${item.year}`)
  for (const cite of item.citations ?? []) assert.ok(cite.title.en && cite.title.it, `${id} ${item.year} citation`)
}
const ascending = years => years.every((year, i) => !i || years[i - 1] < year)

// The map card lists a place's observations in order, and the evidence records name each one by place and year.
test('each city place lists its observations in year order, one a year', () => {
  for (const place of places) {
    assert.ok(ascending(place.observations.map(item => item.year)), place.id)
    for (const item of place.observations) entry(place.id, item)
  }
})

test('each place’s history runs in year order and takes no year its observations already use', () => {
  for (const [id, items] of Object.entries(histories)) {
    const place = allPlaces.find(known => known.id === id)
    assert.ok(place, id)
    assert.ok(ascending(items.map(item => item.year)), id)
    const used = new Set(place.observations.map(item => item.year))
    for (const item of items) {
      entry(id, item)
      assert.ok(!used.has(item.year), `${id} ${item.year}`)
    }
  }
})

test('the research page lays each place’s history on its timeline with its observations', () => {
  const index = buildIndex()
  for (const [id, items] of Object.entries(histories)) {
    const story = index.places.find(place => place.id === id).observations
    assert.ok(ascending(story.map(item => item.year)), id)
    for (const item of items) assert.ok(story.some(shown => shown.year === item.year && shown.title.en === item.title.en), `${id} ${item.year}`)
  }
})
