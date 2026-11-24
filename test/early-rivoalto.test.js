import assert from 'node:assert/strict'
import test from 'node:test'
import pact from '../data/early-pact.json' with { type: 'json' }
import { earlyInventory } from '../scripts/early-coverage.mjs'
import { nearestObservation, placeForEra } from '../src/catalog.js'
import { earlyCoverageRows, earlyEditions } from '../src/early-editions.js'
import { earlyLandscape } from '../src/early-landscape.js'
import { earlyEditionNotes, earlyLandscapeCard, earlyStory } from '../src/early-reader.js'
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'
import { earlyBounds } from '../src/state.js'

test('the 14 Rivoalto and Olivolo cells in each of 421 and c. 540 have the audited terrain grades', () => {
  const { rows } = earlyInventory()
  for (const edition of ['421', 'c540']) {
    const row = rows.find(({ eraId, areaId }) => eraId === edition && areaId === 'rivoalto')
    assert.deepEqual(row.featureIds, [])
    assert.equal(row.landscapeFeatureIds.length, 14)
    const channelIds = [edition + '-rivoalto-channel-1', edition + '-olivolo-channel-1']
    for (const water of ['low', 'working', 'high']) {
      const features = earlyLandscape(edition, water).features.filter(({ id }) => row.landscapeFeatureIds.includes(id))
      assert.equal(features.length, 14)
      for (const { properties: { id, grades, classification } } of features) {
        assert.equal(grades.date, 'D', id)
        assert.equal(grades.roof, 'N', id)
        assert.equal(grades.position, channelIds.includes(id) ? 'D' : 'C', id)
        if (channelIds.includes(id)) assert.equal(classification, 'channel')
      }
    }
  }
  assert.ok(earlyLandscape('1500').features.some(({ properties }) => properties.grades.date === 'B'))
})

test('Rivoalto 421 visitor notes distinguish local model sensitivity and qualify the historical evidence', () => {
  const examples = {
    en: [/9\.82 km²/, /shoreline error is unknown/, /Paduans.*choosing three consuls/, /Lagoon-wide model sensitivity/,
      /Provisional mean sea level scenarios/, /Illustrative Rivoalto tidal channel/, /Not applicable/, /later regional comparison/],
    it: [/9,82 km²/, /scarto della linea di riva è ignoto/, /padovani.*scelsero tre consoli/, /Sensibilità del modello per l’intera laguna/,
      /Scenari provvisori del livello medio del mare/, /Canale di marea schematico di Rivoalto/, /Non applicabile/, /confronto regionale successivo/],
  }
  const forti = 'https://iris.unive.it/bitstream/10278/5108607/2/Tesi_Forti_pdfA.pdf'
  for (const [locale, patterns] of Object.entries(examples)) {
    const [localArea, shore, consuls, lagoon, controls, channel, roof, cassiodorus] = patterns
    const [era, later, after] = earlyEditions(locale)
    const state = { water: 'working', reading: 'forlati', terrainReference: false }
    const markup = earlyEditionNotes(era, locale)
    for (const pattern of [localArea, shore, consuls, lagoon]) assert.match(markup, pattern)
    assert.match(markup, /147[,.]46 km²/)
    assert.match(markup, /Sanudo.*1514.*1152/)
    assert.doesNotMatch(markup, /wikipedia\.org\/wiki\/Chiesa_di_San_Giacomo_di_Rialto/)
    for (const id of ['ponte-di-rialto', 'piazza-san-marco']) {
      const place = placeForEra(era, id, locale)
      const story = earlyStory(era, place, nearestObservation(place, era.year), state, locale, '/')
      for (const pattern of [localArea, shore, controls]) assert.match(story, pattern)
    }
    for (const dated of [era, later]) {
      const place = placeForEra(dated, 'piazza-san-marco', locale)
      const story = earlyStory(dated, place, nearestObservation(place, dated.year), state, locale, '/')
      assert.match(story, locale === 'it' ? /Riferimento sulla mappa attuale/ : /Modern orientation point/)
      assert.ok(story.includes(place.coordinateSource))
    }
    const card = (id, edition = era) => earlyLandscapeCard(id, edition, state, locale)
    assert.match(card('421-rivoalto-channel-1'), channel)
    assert.match(card('421-rivoalto-channel-1'), roof)
    assert.match(card('421-rivoalto-flats-1'), cassiodorus)
    for (let part = 1; part <= 6; part++) {
      const flats = card('421-rivoalto-flats-' + part)
      assert.ok(flats.includes('https://fontesistrie.eu/537_CV3'))
      assert.ok(flats.includes('https://hdl.handle.net/10278/5093888'))
    }
    assert.ok(card('421-olivolo-1').includes(forti))
    const laterChannel = card('c540-rivoalto-channel-1', later)
    assert.match(laterChannel, roof)
    assert.match(laterChannel, channel)
    assert.match(laterChannel, /c540-rivoalto-channel-1/)
    assert.ok(card('c540-olivolo-1', later).includes(forti))
    assert.match(card('c540-rivoalto-flats-1', later), /537–538/)
    assert.doesNotMatch(card('c700-rivoalto-channel-1', after), roof)
    assert.doesNotMatch(card('421-altinum-1'), localArea)
    assert.doesNotMatch(earlyEditionNotes(later, locale), localArea)
    const gaps = earlyCoverageRows.find(({ areaId, eraId }) => areaId === 'rivoalto' && eraId === '421').gaps
    assert.match(gaps.map(gap => gap[locale]).join(' '), localArea)
  }
})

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
