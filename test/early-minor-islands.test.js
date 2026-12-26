import assert from 'node:assert/strict'
import test from 'node:test'
import { allPlaces, editions, placesForEra } from '../src/catalog.js'
import { earlyEditionIds } from '../src/early-editions.js'
import { earlyLandscape } from '../src/early-landscape.js'
import { earlyStory } from '../src/early-reader.js'
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'
import { insideFootprint, readState, waterLevels } from '../src/state.js'

const servolo = [12.357473, 45.418516]
const church = 'san-servolo-early-church'
const churchEditions = ['c840', 'c1000', 'c1050', 'c1100', 'c1120', 'c1160']

test('San Servolo distinguishes two dated timbers, the church and the later island locators', () => {
  for (const locale of ['en', 'it']) {
    const eras = editions(locale)
    const cards = {}
    for (const era of eras.filter(({ id }) => earlyEditionIds.includes(id))) {
      const pins = placesForEra(era, locale).filter(place => place.id === 'early-san-servolo')
      assert.equal(pins.length, ['c540', 'c700'].includes(era.id) ? 0 : 1, era.id)
      if (!pins.length) continue
      const [place] = pins
      assert.deepEqual(place.coordinate, servolo)
      const [entry] = place.observations
      assert.equal(entry.year, era.year)
      const state = readState('?era=' + era.id + '&place=' + place.id, eras, allPlaces)
      const card = earlyStory(era, place, entry, state, locale, '/')
      assert.equal(card.includes('data-review-feature="' + church + '"'), churchEditions.includes(era.id))
      cards[era.id] = card
    }
    assert.match(cards[421], locale === 'en' ? /150.*1998.*Two dated samples.*421/s : /150.*1998.*Due campioni datati.*421/s)
    assert.match(cards.c840, locale === 'en' ? /819.*Una.*monks or clerics/s : /819.*Una.*monaci o chierici/s)
    assert.match(cards.c1000, /1001.*Orseolo.*cronachevenezian00mont\/page\/n205/s)
    assert.match(cards.c1050, /1001.*1050/s)
    for (const era of ['c1100', 'c1120', 'c1160']) {
      assert.match(cards[era], /1109.*1110/s)
      for (const leaf of [127, 116]) assert.ok(cards[era].includes('ecclesiaeveneta00pasqgoog/page/n' + leaf))
    }
    assert.match(cards.c1200, /1205.*Ziani.*Rialto/s)
    assert.match(cards.c1346, /Maria Bono.*1324.*Caterina Viadro.*1341/s)
  }
})

test('the San Servolo marker opens a church only when the drawn volume stands on dry ground', () => {
  const contains = ({ geometry }) => {
    const polygons = geometry.type === 'MultiPolygon' ? geometry.coordinates : geometry.type === 'Polygon' ? [geometry.coordinates] : []
    return polygons.some(([ring, ...holes]) => insideFootprint(servolo, ring) && !holes.some(hole => insideFootprint(servolo, hole)))
  }
  for (const era of earlyEditionIds) {
    const drawn = churchEditions.includes(era)
    assert.deepEqual(earlySiteFeatures(era).features.filter(contains).map(f => f.properties.id), drawn ? [church] : [], era)
    for (const level of waterLevels) {
      const cell = earlyLandscape(era, level).features.find(contains)
      assert.equal(cell?.properties.classification, drawn ? 'land' : ['c1200', 'c1346'].includes(era) ? 'channel' : 'mudflat', era)
    }
    if (!drawn) continue
    const { properties, sources } = earlySiteRecord(church, era)
    assert.equal(properties.grades.date, ['c1000', 'c1050'].includes(era) ? 'B' : 'C')
    if (['c840', 'c1000'].includes(era)) continue
    for (const note of Object.values(properties.note)) assert.match(note, /1109.*1110/s)
    for (const id of ['corner-servolo-grant', 'corner-servolo-date']) assert.ok(properties.sourceIds.includes(id) && sources[id].url)
  }
})

test('Murano separates the San Cipriano grant, transfer and later mill in both languages', () => {
  const churchId = 'san-cipriano-di-murano-early-church'
  const pinId = 'medieval-murano-san-cipriano'
  for (const locale of ['en', 'it']) {
    const eras = editions(locale)
    for (const era of eras.filter(({ id }) => earlyEditionIds.includes(id))) {
      const place = placesForEra(era, locale).find(place => place.id === 'early-murano')
      if (!place) {
        assert.ok(era.year < 1100)
        continue
      }
      const state = readState('?era=' + era.id + '&place=' + place.id, eras, allPlaces)
      const card = earlyStory(era, place, place.observations[0], state, locale, '/')
      const link = id => card.includes('data-review-feature="' + id + '"')
      assert.equal(link('murano-san-salvatore-early-church'), ['c1100', 'c1120', 'c1160'].includes(era.id), era.id)
      assert.equal(link(churchId), ['c1120', 'c1160'].includes(era.id), era.id)
      assert.equal(link(pinId), ['c1200', 'c1346'].includes(era.id), era.id)
      if (era.id === 'c1120') {
        assert.match(card, /1109.*1111.*1120.*(?:wine|vino).*Santa Maria/s)
        assert.doesNotMatch(card, /1124|1112/)
        const { note, sourceIds, grades } = earlySiteRecord(churchId, era.id).properties
        assert.equal(grades.date, 'C')
        assert.match(note[locale], /1108.*1109.*cavana.*Corner.*1111.*1120/s)
        for (const key of ['leave', 'land', 'sale', 'agreement', 'pledge']) assert.ok(sourceIds.includes('cipriano-' + key))
        assert.ok(!sourceIds.includes('cipriano-mill'))
      }
      if (era.id === 'c1160') {
        assert.match(card, /1115.*(?:two-wheel mill|mulino a due ruote).*1124/s)
        const { note, sourceIds } = earlySiteRecord(churchId, era.id).properties
        assert.match(note[locale], /1111.*1115.*Bergolina.*1124.*(?:two wheels|due ruote)/s)
        for (const key of ['pond', 'mill']) assert.ok(sourceIds.includes('cipriano-' + key))
      }
      if (link(pinId)) {
        const { properties } = earlySiteRecord(pinId, era.id)
        assert.equal(properties.kind, 'locator')
        assert.match(properties.note[locale], /1108.*1109.*1111/s)
      }
    }
  }
})
