// San Secondo, San Clemente and San Giacomo in Paludo are pins only: dated records place an institution on each, but
// none gives a shore or a building plan. Evidence: early-hospital-islands in
// research/notes/early/gaps-lagoon-medieval-sites.md.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { outputPath } from '../scripts/early-settlement.mjs'
import { allPlaces, editions, normalized, placesForEra } from '../src/catalog.js'
import { earlyEditionIds } from '../src/early-editions.js'
import { earlyStory } from '../src/early-reader.js'
import { toLocal } from '../src/early-settlement-placement.js'
import { earlySiteFeatures } from '../src/early-sites.js'
import { insideFootprint, readState } from '../src/state.js'

const json = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'))
const locales = ['en', 'it']
// `records` gives, for each edition, the records that can support the institution there by that date.
const islands = [
  { id: 'early-san-secondo', name: 'San Secondo', records: {
    c1100: /1089/, c1120: /1089/, c1160: /1138/, c1200: /1138/, c1346: /1284/ } },
  { id: 'early-san-clemente', name: 'San Clemente', records: {
    c1160: /1156/, c1200: /1156/, c1346: /1267/ } },
  { id: 'early-san-giacomo-in-paludo', name: 'San Giacomo in Paludo', records: {
    c1160: /1146/, c1200: /1186/, c1346: /1238/ } },
]
const pin = (id, era, locale) => placesForEra(era, locale).find(place => place.id === id)
const eachCard = check => {
  for (const { id, records } of islands) for (const era of Object.keys(records)) for (const locale of locales) {
    const place = pin(id, era, locale)
    assert.ok(place, `${id} ${era} ${locale}`)
    check({ id, era, locale, place, entry: place.observations[0], where: `${id} ${era} ${locale}` })
  }
}

test('each island is pinned and searchable from its first supported edition through c. 1346, and not before', () => {
  for (const { id, name, records } of islands) for (const locale of locales) {
    assert.deepEqual(earlyEditionIds.filter(era => pin(id, era, locale)), Object.keys(records), `${id} ${locale}`)
    for (const era of earlyEditionIds) {
      const found = placesForEra(era, locale).filter(place =>
        [place.name, ...place.aliases].some(label => normalized(label).includes(normalized(name))))
      assert.deepEqual(found.map(place => place.id), era in records ? [id] : [], `${name} ${era} ${locale}`)
    }
  }
})

test('each pin is an approximate locator on its own island', () => {
  const outlines = json('research/data/production-areas.geojson').features
  eachCard(({ id, place, where }) => {
    assert.equal(place.type, 'locator', where)
    assert.equal(place.positionGrade, 'C', where)
    // Today’s outline identifies the island. It is not evidence for the medieval shore.
    const { name } = islands.find(island => island.id === id)
    const outline = outlines.find(({ properties }) => properties.name === name)
    assert.ok(insideFootprint(place.coordinate, outline.geometry.coordinates[0]), where)
  })
})

test('no pin opens a building record, and no site or home is drawn beside one', () => {
  const points = coordinates => typeof coordinates[0] === 'number' ? [coordinates] : coordinates.flatMap(points)
  const homes = Object.fromEntries(['c1100', 'c1120', 'c1160'].map(era => [era, json(outputPath(era)).features
    .filter(({ properties }) => ['block-group', 'roof-unit', 'landing', 'open-plot'].includes(properties.kind))]))
  eachCard(({ id, era, locale, place, entry, where }) => {
    const eras = editions(locale)
    const state = readState(`?era=${era}&place=${id}`, eras, allPlaces)
    assert.equal(state.place, id, where)
    const card = earlyStory(eras.find(edition => edition.id === era), place, entry, state, locale, '/')
    assert.doesNotMatch(card, /data-review-feature|data-approach/, where)
    const [x, y] = toLocal(place.coordinate)
    const near = [...earlySiteFeatures(era).features, ...(homes[era] ?? [])].filter(({ geometry }) =>
      points(geometry.coordinates).some(point => {
        const [px, py] = toLocal(point)
        return Math.hypot(px - x, py - y) <= 300
      }))
    assert.deepEqual(near.map(({ properties }) => properties.id), [], where)
  })
})

test('each edition has its own account, with a record that supports the institution by then', () => {
  eachCard(({ id, era, locale, entry, where }) => {
    const { records } = islands.find(island => island.id === id)
    assert.equal(entry.year, Number(era.slice(1)), where)
    assert.match(entry.text[locale], records[era], where)
  })
})

test('both languages give the same years and say what is uncertain', () => {
  const years = text => [...new Set(text.match(/\b1\d{3}\b/g))].sort()
  const uncertain = {
    en: /approximate|unknown|uncertain|unresolved|not known|do not know|no (plan|source|record)/i,
    it: /approssimativ|indicativ|ignot|incert|non (si sa|sappiamo|si conosc)|nessun/i,
  }
  eachCard(({ locale, entry, where }) => {
    assert.match(entry.text[locale], uncertain[locale], where)
    if (locale === 'en') assert.deepEqual(years(entry.text.en), years(entry.text.it), where)
  })
})

test('disputed dates and identifications keep their qualification wherever a card uses them', () => {
  /** @type {[string, RegExp, Record<string, RegExp>][]} */
  const qualified = [
    // The foundation of 1034 is tradition.
    ['early-san-secondo', /1034/, { en: /tradition/i, it: /tradizion/i }],
    // The year 1146 is reckoned from the chronicle. Corner’s 1046 is a century early.
    ['early-san-giacomo-in-paludo', /1146/, { en: /Dandolo|chronicle/i, it: /Dandolo|cronaca/i }],
    ['early-san-giacomo-in-paludo', /1046/, { en: /1146/, it: /1146/ }],
    // The privilege of 1186 does not place its “hospitale S. Jacobi”.
    ['early-san-giacomo-in-paludo', /1186/, { en: /probabl|likely/i, it: /probabil/i }],
  ]
  eachCard(({ id, locale, entry, where }) => {
    for (const [island, claim, wording] of qualified) {
      if (id === island && claim.test(entry.text[locale])) assert.match(entry.text[locale], wording[locale], `${where} ${claim}`)
    }
  })
  // The first record of nuns on San Secondo is the abbess of 1138.
  for (const era of ['c1100', 'c1120']) for (const locale of locales) {
    assert.doesNotMatch(pin('early-san-secondo', era, locale).observations[0].title[locale],
      /nun|abbess|convent|monach|badess|monaster/i, `${era} ${locale}`)
  }
})
