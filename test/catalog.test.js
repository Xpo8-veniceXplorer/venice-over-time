import test from 'node:test'
import assert from 'node:assert/strict'
import {
  allPlaces,
  earlyEditionIds,
  editions,
  legacyEditions,
  placeForEra,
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
  assert.equal(places.length, 51)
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
test('the early map admits lagoon sites and edge labels from their dated evidence', () => {
  assert.equal(new Set(allPlaces.map(({ id }) => id)).size, allPlaces.length)
  for (const locale of ['en', 'it']) {
    assert.equal(placeForEra('421', 'early-altinum', locale).type, 'site')
    assert.equal(placeForEra('421', 'early-equilo', locale).type, 'edge')
    const earlyTorcello = placeForEra('421', 'early-torcello', locale)
    assert.equal(earlyTorcello.name, 'Torcello')
    assert.equal(earlyTorcello.type, 'locator')
    assert.match(earlyTorcello.observations[0].text[locale], locale === 'en' ? /a later phase/ : /una fase successiva/)
    assert.equal(placeForEra('c540', 'early-torcello', locale).name, 'Torcello')
    assert.equal(placeForEra('c540', 'early-torcello', locale).type, 'site')
    assert.equal(placeForEra('c540', 'early-olivolo', locale), undefined)
    assert.equal(placeForEra('c700', 'early-olivolo', locale).name, 'Olivolo')
    assert.equal(placeForEra('c700', 'early-cittanova', locale).type, 'edge')
    for (const id of ['early-malamocco', 'early-fusina', 'early-sant-ilario']) {
      assert.equal(placeForEra('c700', id, locale), undefined, id)
      assert.ok(placeForEra('c840', id, locale), id)
    }
    assert.equal(placeForEra('c840', 'early-malamocco', locale).type, 'locator')
    assert.equal(placeForEra('c840', 'early-altinum', locale).type, 'locator')
    assert.equal(placeForEra('c1200', 'early-olivolo', locale), undefined)
    assert.ok(placeForEra('c1200', 'san-pietro-di-castello', locale))
    assert.ok(placeForEra('c1346', 'basilica-dei-frari', locale))
    for (const id of earlyEditionIds) assert.equal(placeForEra(id, 'ponte-della-costituzione', locale), undefined)
  }
})
test('the stable Rialto link resolves to a landscape or the correct bridge in both languages', () => {
  const expected = {
    en: ['Rialto tidal flats', 'Rialto tidal flats', 'Rivoalto banks', 'Rivoalto banks',
      'Rialto crossing on boats', 'Rialto bridge on piles'],
    it: ['Piane di marea di Rialto', 'Piane di marea di Rialto', 'Rive di Rivoalto', 'Rive di Rivoalto',
      'Passaggio di Rialto su barche', 'Ponte di Rialto su pali'],
  }
  for (const [locale, names] of Object.entries(expected)) {
    for (const [index, era] of editions(locale).slice(0, 6).entries()) {
      const list = placesForEra(era, locale)
      const rialto = placeForEra(era, 'ponte-di-rialto', locale)
      assert.ok(list.includes(rialto))
      assert.equal(rialto.name, names[index])
      assert.equal(rialto.type, index < 4 ? 'locator' : 'structure')
      assert.equal(nearestObservation(rialto, era.year).title[locale], names[index])
      if (index < 4) {
        assert.ok(!list.some(({ name }) => /Ponte di Rialto|Palazzo Ducale|Basilica di San Marco|Teatro Malibran|San Pietro di Castello/.test(name)))
      }
    }
    assert.equal(placeForEra('421', 'piazza-san-marco', locale).type, 'future-site')
    assert.equal(placeForEra('421', 'palazzo-ducale', locale), undefined)
    assert.equal(placeForEra('c700', 'basilica-di-san-marco', locale), undefined)
    assert.equal(placeForEra('c700', 'teatro-malibran', locale).name,
      locale === 'en' ? 'Timber remains at Rialto' : 'Resti lignei a Rialto')
    assert.equal(placeForEra('c840', 'basilica-di-san-marco', locale).name,
      locale === 'en' ? 'First church of San Marco' : 'Prima chiesa di San Marco')
    assert.equal(placeForEra('c840', 'palazzo-ducale', locale).name,
      locale === 'en' ? 'Ducal enclosure' : 'Recinto ducale')
    assert.equal(placeForEra('today', 'ponte-di-rialto', locale).name, 'Ponte di Rialto')
    assert.equal(placeForEra('today', 'early-torcello', locale), undefined)
    assert.equal(placeForEra('today', 'early-torcello', locale, '421'), placeForEra('421', 'early-torcello', locale))
    assert.equal(placeForEra('today', 'early-torcello', locale, 'c540'), placeForEra('c540', 'early-torcello', locale))
  }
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
