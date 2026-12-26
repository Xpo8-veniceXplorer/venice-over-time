import test from 'node:test'
import assert from 'node:assert/strict'
import { earlyEditionIds, normalized, placeForEra, places, placesForEra } from '../src/catalog.js'

const before1200 = ['421', 'c540', 'c700', 'c840', 'c1000', 'c1050', 'c1100', 'c1120', 'c1160']
const from = id => before1200.slice(before1200.indexOf(id))
// Matches the way the place list's search does (placeList in src/app.js).
const search = (era, locale, term) => placesForEra(era, locale)
  .filter(p => normalized([p.name, p.district, ...p.aliases].join(' ')).includes(normalized(term))).map(({ id }) => id)

test('familiar and historical names find the pins of 421–1160 in both languages', () => {
  /** @type {[string, string[], string[]][]} */
  const expected = [
    ['ponte-di-rialto', before1200, ['Rialto', 'Rivoalto', 'Rivoaltum']],
    ['piazza-san-marco', ['421', 'c540'], ['Piazza San Marco', "St Mark's Square", 'Saint Mark’s Square']],
    ['teatro-malibran', ['c700'], ['Malibran', 'Teatro Malibran', 'Malibran Theatre']],
    ['palazzo-ducale', from('c840'), ['Palazzo Ducale', "Doge's Palace", 'Palazzo Dogale']],
    ['basilica-di-san-marco', from('c840'), ['San Marco', 'Basilica di San Marco', "St Mark's Basilica", 'Saint Mark’s']],
    ['campanile-di-san-marco', ['c1160'], ['Campanile di San Marco', "St Mark's Campanile"]],
    ['early-malamocco', from('c840'), ['Malamocco', 'Malamoco']],
    ['early-malamocco', ['c840', 'c1000', 'c1050', 'c1100'], ['Present-day Malamocco', 'Malamocco attuale']],
    ['early-malamocco', ['c1120', 'c1160'], ['New Malamocco', 'Malamocco nuova']],
  ]
  for (const locale of ['en', 'it']) {
    for (const [id, eras, terms] of expected) {
      for (const era of eras) for (const term of terms) assert.ok(search(era, locale, term).includes(id), `${era} ${locale} ${term}`)
    }
  }
})

test('no search before 1200 finds a bridge at Rialto or places old Metamauco at Malamocco', () => {
  for (const locale of ['en', 'it']) {
    for (const era of before1200) {
      for (const term of ['Ponte di Rialto', 'Rialto Bridge', 'Metamauco', 'Methamauco', 'Madamauci']) {
        assert.deepEqual(search(era, locale, term), [], `${era} ${locale} ${term}`)
      }
      for (const { id, name, aliases } of placesForEra(era, locale)) {
        assert.equal(new Set([name, ...aliases]).size, aliases.length + 1, `${era} ${locale} ${id}`)
      }
    }
    for (const era of ['c840', 'c1000', 'c1050', 'c1100']) assert.deepEqual(search(era, locale, 'New Malamocco'), [])
  }
})

test('the search names of 421–1160 stay out of the later editions', () => {
  assert.deepEqual(earlyEditionIds.filter(id => !before1200.includes(id)), ['c1200', 'c1346'])
  for (const locale of ['en', 'it']) {
    for (const era of ['c1200', 'c1346']) {
      assert.deepEqual(placeForEra(era, 'ponte-di-rialto', locale).aliases, [])
      assert.deepEqual(placeForEra(era, 'early-malamocco', locale).aliases, ['Malamocco'])
    }
    for (const era of ['1500', 'today']) assert.equal(placesForEra(era, locale), places)
  }
})
