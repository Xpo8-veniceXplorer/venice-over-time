import test from 'node:test'
import assert from 'node:assert/strict'
import {
  allPlaces,
  earlyEditionIds,
  editions,
  legacyEditions,
  places,
  placesForEra,
  nearestObservation,
  normalized,
} from '../src/catalog.js'
import { validateCatalog } from '../scripts/validate.js'
import { reader } from '../src/template.js'

const eras = editions('en')
test('published catalog covers the landmark inventory and both languages', () => {
  validateCatalog(eras, places)
  assert.equal(eras.filter((e) => e.mode === 'survey').length, 6)
  assert.equal(places.length, 50)
  for (const district of [
    'San Marco',
    'San Polo',
    'Cannaregio',
    'Castello',
    'Dorsoduro',
    'Santa Croce',
    'Giudecca',
  ]) {
    assert.ok(
      places.some((p) => p.district.includes(district)),
      district,
    )
  }
  for (const locale of ['en', 'it']) {
    const page = reader(locale)
    for (const p of places) assert.ok(page.includes('id="read-' + p.id + '"'))
  }
})
test('the public timeline includes six early editions and tile indices keep their original order', () => {
  const early = ['421', 'c540', 'c700', 'c840', 'c1200', 'c1346']
  const legacy = ['1500', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']
  assert.deepEqual([...earlyEditionIds], early)
  for (const locale of ['en', 'it']) {
    assert.deepEqual(editions(locale).map(({ id }) => id), [...early, ...legacy])
    assert.deepEqual(legacyEditions(locale).map(({ id }) => id), legacy)
  }
  assert.match(editions('en')[0].label, /legendary/i)
  assert.match(editions('it')[0].label, /leggendari/i)
})
test('early place lists include lagoon sites and the city anchors for each date', () => {
  assert.equal(new Set(allPlaces.map(({ id }) => id)).size, allPlaces.length)
  const altinum = allPlaces.find(({ id }) => id === 'early-altinum')
  assert.ok(altinum)
  for (const id of earlyEditionIds) {
    const list = placesForEra(id)
    assert.ok(list.includes(altinum), id)
    assert.ok(list.some(({ id }) => id === 'ponte-di-rialto'))
    assert.ok(!list.some(({ id }) => id === 'ponte-della-costituzione'))
  }
  assert.ok(placesForEra({ id: 'c840' }).some(({ id }) => id === 'basilica-di-san-marco'))
  assert.ok(placesForEra('c1346').some(({ id }) => id === 'basilica-dei-frari'))
  assert.equal(placesForEra('1500'), places)
  assert.equal(placesForEra('today'), places)
})
test('publication rejects a duplicate ID, missing rights, and an undated story', () => {
  assert.throws(
    () => validateCatalog(eras, [places[0], places[0]]),
    /Duplicate/,
  )
  assert.throws(
    () => validateCatalog([{ ...eras[0], rights: '' }], places),
    /Incomplete source/,
  )
  assert.throws(
    () => validateCatalog(eras, [{ ...places[0], observations: [] }]),
    /Missing dated/,
  )
})
test('the closest testimony keeps its own date and aliases accept accents or apostrophes', () => {
  const place = { observations: [{ year: 1500 }, { year: 1591 }] }
  assert.equal(nearestObservation(place, 1729).year, 1591)
  assert.equal(normalized('Ca’ Rezzònico'), normalized("Ca' Rezzonico"))
})
