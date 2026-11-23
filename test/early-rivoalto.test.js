import assert from 'node:assert/strict'
import test from 'node:test'
import pact from '../data/early-pact.json' with { type: 'json' }
import { earlyEditions } from '../src/early-editions.js'
import { earlyEditionNotes } from '../src/early-reader.js'
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'
import { earlyBounds } from '../src/state.js'

test('Rivoalto locators and church diagrams load only in their editions with modern anchor credit', () => {
  const reclamation = [
    'ca-foscari-reclamation', 'malibran-reclamation', 'ex-cinema-reclamation', 'san-lorenzo-reclamation',
  ]
  const churches = ['san-lorenzo-early-church', 'olivolo-early-cathedral', 'san-zaccaria-early-church']
  const documentaryLocators = ['san-lorenzo-vineyards', 'olivolo-castle']
  for (const [era, ids] of [['c700', reclamation], ['c840', [...churches, ...documentaryLocators]]]) {
    const visible = earlySiteFeatures(era).features
    for (const id of ids) {
      const feature = visible.find(({ properties }) => properties.id === id)
      assert.ok(feature, id)
      const { properties, sources } = earlySiteRecord(id, era)
      assert.equal(earlySiteRecord(id, era === 'c700' ? 'c840' : 'c700'), undefined)
      assert.equal(feature.properties.date_grade, id === 'olivolo-castle' ? 'A' : 'C', id)
      assert.equal(properties.grades.roof, 'D', id)
      assert.equal(properties.height > 0, churches.includes(id), id)
      assert.ok(properties.sourceIds.some(sourceId => /ODbL 1\.0|CC0 1\.0/.test(sources[sourceId].rights)), id)
      if (documentaryLocators.includes(id)) {
        assert.equal(properties.grades.footprint, 'D', id)
        const [ring] = feature.geometry.coordinates
        assert.ok(ring.length > 5, id)
        assert.deepEqual(ring[0], ring.at(-1), id)
        if (id === 'olivolo-castle') {
          const [lon, lat] = pact.places.find(place => place.id === 'olivolo').coordinates
          const opposite = ring[(ring.length - 1) / 2]
          assert.ok(Math.abs((ring[0][0] + opposite[0]) / 2 - lon) < 1e-7)
          assert.equal(ring[0][1], lat)
        }
      }
    }
  }
})

test('the c. 840 reader retains eighteen communities with attributed anchors and four text-only entries', () => {
  const [west, south, east, north] = earlyBounds
  const unlocated = []
  let inBounds = 0
  let offScene = 0
  assert.equal(pact.era, 'c840')
  assert.equal(new Set(pact.places.map(({ id }) => id)).size, 18)
  for (const { id, status, coordinates, coordinateSource, sourceIds } of pact.places) {
    assert.ok(sourceIds.every(sourceId => pact.sources[sourceId]?.rights), id)
    if (status === 'unlocated') {
      assert.equal(coordinates, null, id)
      assert.equal(coordinateSource, undefined, id)
      unlocated.push(id)
      continue
    }
    assert.equal(status, 'placed', id)
    assert.ok(!sourceIds.includes('history-walks-pact-localities'), id)
    const [lon, lat] = coordinates
    assert.ok(Number.isFinite(lon) && Number.isFinite(lat), id)
    if (lon >= west && lon <= east && lat >= south && lat <= north) inBounds++
    else offScene++
    if (sourceIds.includes('wikidata-coordinates')) {
      assert.match(coordinateSource, /^https:\/\/www\.wikidata\.org\/wiki\/Q\d+#P625$/, id)
    } else {
      assert.ok(sourceIds.includes('osm-locality-anchors'), id)
      assert.match(coordinateSource, /^https:\/\/www\.openstreetmap\.org\/(node|relation)\/\d+$/, id)
    }
  }
  assert.deepEqual(unlocated, ['metamauco', 'albiola', 'fossone', 'fines'])
  assert.equal(inBounds, 6)
  assert.equal(offScene, 8)
  for (const locale of ['en', 'it']) {
    for (const era of earlyEditions(locale)) {
      const notes = earlyEditionNotes(era, locale)
      assert.equal(notes.includes('data-early-pact'), era.id === 'c840', era.id)
      if (era.id === 'c840') assert.deepEqual(
        [...notes.matchAll(/<i lang="la">([^<]+)<\/i>/g)].map(match => match[1]),
        pact.places.map(({ latin }) => latin),
      )
    }
  }
})
