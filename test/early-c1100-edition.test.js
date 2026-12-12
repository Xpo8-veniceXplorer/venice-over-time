import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import appearance from '../research/data/period-appearance.json' with { type: 'json' }
import { outputPath } from '../scripts/early-settlement.mjs'
import { auditEarlyPolygons } from '../scripts/audit-early-polygons.mjs'
import { earlyEvidence } from '../scripts/early-coverage.mjs'
import { editionIds } from '../scripts/research-directory.mjs'
import { rows as rightsRows, rowsFor } from '../scripts/rights-check.mjs'
import { allPlaces, editions, nearestObservation, placesForEra } from '../src/catalog.js'
import { earlyCoverageRows, earlyEditionIds, reliefEditions } from '../src/early-editions.js'
import { earlyLandmarksForEra } from '../src/early-landmark-history.js'
import { earlyEditionNotes, earlyLandscapeCard, earlyReview, earlyStory } from '../src/early-reader.js'
import { earlySiteFeatures } from '../src/early-sites.js'
import { landmarkMaterialId } from '../src/engraving.js'
import { escape as h } from '../src/markup.js'
import { appearanceFor, periodMaterials } from '../src/period-materials.js'
import { hiddenSettlement, lidoMainlandAreaEditions, readState, settlementEditions, stateURL } from '../src/state.js'
import { timelinePositions } from '../src/timeline.js'

const packet = JSON.parse(readFileSync(new URL('../research/data/early-1000-1100.json', import.meta.url), 'utf8'))

const between = (list, name) => {
  const at = list.indexOf('c1100')
  assert.ok(at > 0, name)
  assert.equal(list[at - 1], 'c1000', name)
  // c. 1120 follows c. 1100, and c. 1200 follows c. 1120.
  if (list.includes('c1120')) assert.equal(list[at + 1], 'c1120', name)
  if (list.includes('c1200')) assert.equal(list[list.indexOf('c1120') + 1], 'c1200', name)
}

test('c. 1100 sits between c. 1000 and c. 1200 wherever the editions are listed', () => {
  for (const locale of ['en', 'it']) between(editions(locale).map(({ id }) => id), 'timeline ' + locale)
  between(earlyEditionIds, 'early editions')
  between(editionIds, 'research directory')
  between(reliefEditions, 'relief editions')
  between(settlementEditions, 'conjectural houses')
  between(lidoMainlandAreaEditions, 'Lido area')
  between(Object.keys(appearance.editions), 'appearance')
  between([...new Set(earlyCoverageRows.map(row => row.eraId))], 'coverage rows')
  const timeline = editions('en')
  const positions = timelinePositions(timeline.map(({ year }) => year))
  const at = timeline.findIndex(({ id }) => id === 'c1100')
  assert.equal(timeline[at].year, 1100)
  assert.ok(positions[at - 1] < positions[at] && positions[at] < positions[at + 1])
})

test('c. 1100 takes the packet’s title and note in both languages, and says no picture or survey survives', () => {
  const { title, note } = packet.editionNotes.c1100
  for (const locale of ['en', 'it']) {
    const era = editions(locale).find(({ id }) => id === 'c1100')
    assert.equal(`${era.label} · ${era.title}`, title[locale])
    const depiction = locale === 'en' ? era.depiction : era.depictionIt
    // The packet's note, without its italics.
    assert.ok(depiction.startsWith(note[locale].split('; ')[0].replace(/\*/g, '')), depiction)
    assert.match(locale === 'en' ? era.accuracy : era.accuracyIt ?? era.accuracy, locale === 'en' ? /No picture or survey survives/ : /Non si conserva alcuna veduta né alcun rilievo/)
  }
})

test('c. 1100 has the three lagoon rows of c. 1000, each open until its independent review passes', () => {
  const rows = earlyCoverageRows.filter(row => row.eraId === 'c1100')
  assert.deepEqual(rows.map(row => row.areaId), ['rivoalto', 'northern-lagoon', 'lido-mainland-edge'])
  assert.deepEqual(rows.map(row => row.areaId), earlyCoverageRows.filter(row => row.eraId === 'c1000').map(row => row.areaId))
  for (const row of rows) {
    assert.equal(row.status, row.review.independent.status === 'passed' ? 'reviewed' : 'open', row.areaId)
    for (const locale of ['en', 'it']) assert.ok(row.geometry[locale] && row.gaps.every(gap => gap[locale]), row.areaId)
  }
})

test('the c. 1100 Rivoalto row states its water-sensitive cells and area from the audit', () => {
  const terrain = auditEarlyPolygons().editions.find(({ eraId }) => eraId === 'c1100').terrain
    .filter(record => record.areaIds.includes('rivoalto'))
  const sensitive = terrain.filter(record => record.sensitive)
  const km2 = (sensitive.flatMap(record => record.polygons).reduce((sum, part) => sum + part.areaM2, 0) / 1e6).toFixed(1)
  const [limit] = earlyCoverageRows.find(row => row.eraId === 'c1100' && row.areaId === 'rivoalto').gaps
  const count = { en: ['Four', 'Five', 'Six', 'Seven', 'Eight'], it: ['Quattro', 'Cinque', 'Sei', 'Sette', 'Otto'] }
  assert.ok(limit.en.includes(`${count.en[sensitive.length - 4]} of the ${terrain.length} terrain cells, covering about ${km2} km²`), limit.en)
  assert.ok(limit.it.includes(`${count.it[sensitive.length - 4]} delle ${terrain.length} unità di terreno, per circa ${km2.replace('.', ',')} km²`), limit.it)
})

test('the c. 1100 made ground, market and churches belong to the Rivoalto row, Murano to the north and San Nicolò to the edge', () => {
  for (const id of ['c1100-rivoalto-made-ground-1', 'c1100-rivoalto-salt-pans-1', 'rialto-market-block', 'san-silvestro-vineyard',
    'san-stin-early-church', 'sant-agata-san-boldo-early-church', 'ducal-basilica']) {
    assert.deepEqual(earlyEvidence({ eraId: 'c1100', id }).areaIds, ['rivoalto'], id)
  }
  assert.deepEqual(earlyEvidence({ eraId: 'c1100', id: 'c1100-murano-salt-pans-1' }).areaIds, ['northern-lagoon'])
  assert.deepEqual(earlyEvidence({ eraId: 'c1100', id: 'medieval-lido-san-nicolo-church' }).areaIds, ['lido-mainland-edge'])
  assert.deepEqual(earlyEvidence({ eraId: 'c1100', id: 'c1100-san-nicolo-shore-1' }).areaIds, ['lido-mainland-edge'])
})

test('the reader and the catalogue open every c. 1100 place, terrain cell and review without throwing', () => {
  for (const locale of ['en', 'it']) {
    const eras = editions(locale)
    const era = eras.find(({ id }) => id === 'c1100')
    const places = placesForEra(era, locale)
    for (const id of ['ponte-di-rialto', 'palazzo-ducale', 'basilica-di-san-marco', 'early-torcello', 'early-olivolo', 'early-murano']) {
      assert.ok(places.some(place => place.id === id), id)
    }
    for (const place of places) {
      const state = readState(`?era=c1100&view=3d&place=${place.id}`, eras, allPlaces)
      assert.equal(state.place, place.id)
      const observation = nearestObservation(place, era.year)
      const card = earlyStory(era, place, observation, state, locale, '/')
      assert.ok(card.includes(h(observation.title[locale])), `${locale} ${place.id}`)
    }
    const state = readState('?era=c1100&view=3d', eras, allPlaces)
    assert.ok(earlyEditionNotes(era, locale).includes(locale === 'en' ? 'Relief' : 'Rilievo'))
    const review = earlyReview(era, state, locale)
    for (const areaId of ['rivoalto', 'northern-lagoon', 'lido-mainland-edge']) assert.ok(review.includes(`data-area-id="${areaId}"`))
    const card = earlyLandscapeCard('c1100-rivoalto-made-ground-1', era, { water: 'working' }, locale)
    assert.match(card, locale === 'en' ? /Made ground of c\. 1100/ : /Terreni di riporto del 1100 circa/)
  }
})

test('c. 1100 shows the conjectural-houses switch, opens on the lagoon and keeps a hidden choice in its link', () => {
  const eras = editions('en')
  const state = readState('?era=c1100&view=3d&settlement=hidden', eras, allPlaces)
  assert.equal(state.settlement, hiddenSettlement)
  assert.equal(new URL(stateURL(state, 'https://example.org/')).searchParams.get('settlement'), hiddenSettlement)
  // No bridge crosses the Grand Canal yet, so c. 1100 opens on the lagoon frame of c. 1000.
  assert.deepEqual(readState('?era=c1100&view=3d', eras, allPlaces).camera, readState('?era=c1000&view=3d', eras, allPlaces).camera)
  assert.equal(readState('?era=c1100&area=lido-mainland-edge', eras, allPlaces).area, 'lido-mainland-edge')
  assert.equal(new URL(stateURL(readState('?era=c1100', eras, allPlaces), 'https://example.org/')).searchParams.get('era'), 'c1100')
  const era = eras.find(({ id }) => id === 'c1100')
  const controls = earlyStory(era, placesForEra(era)[0], nearestObservation(placesForEra(era)[0], 1100), state, 'en', '/')
  assert.ok(controls.includes('data-early-settlement'))
  assert.ok(!controls.includes('data-early-reading'))
})

test('the c. 1100 landmarks: the campanile shaft without a bell chamber, no Rialto bridge and no Arsenale', () => {
  const row = id => earlyLandmarksForEra('c1100').find(({ siteId }) => siteId === id)
  assert.equal(row('campanile-di-san-marco').state, 'present')
  assert.match(row('campanile-di-san-marco').note.en, /1148–1156/)
  assert.equal(row('ponte-di-rialto').state, 'absent')
  assert.equal(row('arsenale').state, 'absent')
  assert.match(row('arsenale').note.en, /1104/)
})

test('c. 1100 masonry takes the altinella brick, which starts in 1100, and no material appears before its first year', () => {
  assert.equal(landmarkMaterialId('brick', 'c1100', 'unregistered'), 'altinella-brick')
  assert.equal(landmarkMaterialId('brick', 'c1000', 'unregistered'), 'reused-roman-brick')
  assert.equal(periodMaterials['altinella-brick'].firstYear, 1100)
  const settlement = edition => JSON.parse(readFileSync(new URL('../' + outputPath(edition), import.meta.url), 'utf8'))
  for (const [edition, year] of [['c1000', 1000], ['c1100', 1100]]) {
    for (const { properties } of settlement(edition).features) {
      for (const key of ['wall', 'roof']) {
        if (properties[key]) assert.ok(periodMaterials[properties[key]].firstYear <= year, `${edition} ${properties.id} ${properties[key]}`)
      }
    }
    for (const { properties } of earlySiteFeatures(edition).features) {
      for (const field of Object.values(appearanceFor(edition, properties.id))) {
        if (periodMaterials[field?.value]) assert.ok(periodMaterials[field.value].firstYear <= year, `${edition} ${properties.id} ${field.value}`)
      }
    }
  }
})

test('the c. 1100 place notes describe c. 1100 alone: c. 1000, c. 1200 and c. 1346 keep the notes they had before', () => {
  const dated = placesForEra('c1100').filter(place => place.observations.some(({ year }) => year === 1100))
  assert.ok(dated.length >= 6, String(dated.length))
  for (const other of ['c1000', 'c1200', 'c1346']) {
    const shown = new Map(placesForEra(other).map(place => [place.id, place.observations[0]]))
    for (const place of dated) {
      const observation = shown.get(place.id)
      if (observation) assert.notEqual(observation.year, 1100, `${other} ${place.id}`)
    }
  }
})

test('the rights checker gives the c. 1100 settlement export the row of the other conjectural exports', () => {
  const hits = rowsFor('assets/early-settlement-c1100-BFD4iS2P.geojson')
  assert.equal(hits.length, 1)
  assert.match(rightsRows[hits[0]][0], /early-settlement-c1100-/)
  assert.deepEqual(rowsFor('assets/early-settlement-c1000-BFD4iS2P.geojson'), hits)
})
