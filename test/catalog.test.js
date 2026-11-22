import test from 'node:test'
import assert from 'node:assert/strict'
import {
  editions,
  places,
  nearestObservation,
  normalized,
} from '../src/catalog.js'
import { validateCatalog } from '../scripts/validate.js'
import { reader } from '../src/template.js'

const eras = editions('en')
test('published catalog covers the landmark inventory and both languages', () => {
  validateCatalog(eras, places)
  assert.equal(eras.filter((e) => e.mode === 'survey').length, 6)
  assert.ok(places.length >= 50)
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
