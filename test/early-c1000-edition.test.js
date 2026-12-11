import assert from 'node:assert/strict'
import test from 'node:test'
import appearance from '../research/data/period-appearance.json' with { type: 'json' }
import { editionIds } from '../scripts/research-directory.mjs'
import { auditEarlyPolygons } from '../scripts/audit-early-polygons.mjs'
import { earlyEvidence } from '../scripts/early-coverage.mjs'
import { allPlaces, editions, nearestObservation, placesForEra } from '../src/catalog.js'
import { earlyCoverageRows, earlyEditionIds, reliefEditions } from '../src/early-editions.js'
import { earlyLandmarksForEra } from '../src/early-landmark-history.js'
import { earlyLandscape } from '../src/early-landscape.js'
import { earlyEditionNotes, earlyLandscapeCard, earlyReview, earlyStory } from '../src/early-reader.js'
import { landmarkMaterialId } from '../src/engraving.js'
import { escape as h } from '../src/markup.js'
import { reviewStatus } from '../src/review-status.js'
import { hiddenSettlement, lidoMainlandAreaEditions, readState, settlementEditions, stateURL } from '../src/state.js'
import { timelinePositions } from '../src/timeline.js'

const between = (list, name) => {
  const at = list.indexOf('c1000')
  assert.ok(at > 0, name)
  assert.equal(list[at - 1], 'c840', name)
  if (list.includes('c1200')) assert.equal(list[at + 1], 'c1200', name)
}

test('c. 1000 sits between c. 840 and c. 1200 wherever the editions are listed', () => {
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
  const at = timeline.findIndex(({ id }) => id === 'c1000')
  assert.equal(timeline[at].year, 1000)
  assert.ok(positions[at - 1] < positions[at] && positions[at] < positions[at + 1])
})

test('c. 1000 has the three lagoon rows, each open until its independent review passes', () => {
  const rows = earlyCoverageRows.filter(row => row.eraId === 'c1000')
  assert.deepEqual(rows.map(row => row.areaId), ['rivoalto', 'northern-lagoon', 'lido-mainland-edge'])
  for (const row of rows) {
    assert.equal(row.status, row.review.independent.status === 'passed' ? 'reviewed' : 'open', row.areaId)
    for (const locale of ['en', 'it']) assert.ok(row.geometry[locale] && row.gaps.every(gap => gap[locale]), row.areaId)
  }
  // Archaeology review stays required only from 421 to c. 840 (AGENTS.md).
  const passed = { status: 'passed' }
  assert.equal(reviewStatus({ independent: passed }, 'c1000'), 'passed')
  assert.equal(reviewStatus({ independent: passed }, 'c840'), 'pending')
})

test('the c. 1000 Rivoalto row states its water-sensitive cells and area from the audit', () => {
  const terrain = auditEarlyPolygons().editions.find(({ eraId }) => eraId === 'c1000').terrain
    .filter(record => record.areaIds.includes('rivoalto'))
  const sensitive = terrain.filter(record => record.sensitive)
  const km2 = (sensitive.flatMap(record => record.polygons).reduce((sum, part) => sum + part.areaM2, 0) / 1e6).toFixed(1)
  const [limit] = earlyCoverageRows.find(row => row.eraId === 'c1000' && row.areaId === 'rivoalto').gaps
  const count = { en: ['Four', 'Five', 'Six'], it: ['Quattro', 'Cinque', 'Sei'] }
  assert.ok(limit.en.includes(`${count.en[sensitive.length - 4]} of the ${terrain.length} terrain cells, covering about ${km2} km²`))
  assert.ok(limit.it.includes(`${count.it[sensitive.length - 4]} delle ${terrain.length} unità di terreno, per circa ${km2.replace('.', ',')} km²`))
})

test('the c. 1000 made ground and San Giorgio belong to the Rivoalto row', () => {
  for (const zone of ['rivoalto-made-ground', 'rivoalto-salt-pans', 'san-giorgio-ground', 'san-gregorio-marsh']) {
    assert.deepEqual(earlyEvidence({ eraId: 'c1000', id: `c1000-${zone}-1` }).areaIds, ['rivoalto'], zone)
  }
  assert.deepEqual(earlyEvidence({ eraId: 'c1000', id: 'c1000-murano-salt-pans-1' }).areaIds, ['northern-lagoon'])
})

test('the reader and the catalogue open every c. 1000 place, terrain cell and review without throwing', () => {
  for (const locale of ['en', 'it']) {
    const eras = editions(locale)
    const era = eras.find(({ id }) => id === 'c1000')
    const places = placesForEra(era, locale)
    for (const id of ['ponte-di-rialto', 'palazzo-ducale', 'basilica-di-san-marco', 'early-torcello', 'early-olivolo', 'early-murano']) {
      assert.ok(places.some(place => place.id === id), id)
    }
    for (const place of places) {
      const state = readState(`?era=c1000&view=3d&place=${place.id}`, eras, allPlaces)
      assert.equal(state.place, place.id)
      const observation = nearestObservation(place, era.year)
      const card = earlyStory(era, place, observation, state, locale, '/')
      assert.ok(card.includes(h(observation.title[locale])), `${locale} ${place.id}`)
    }
    const state = readState('?era=c1000&view=3d', eras, allPlaces)
    const notes = earlyEditionNotes(era, locale)
    assert.ok(notes.includes(locale === 'en' ? 'Relief' : 'Rilievo'))
    const review = earlyReview(era, state, locale)
    for (const areaId of ['rivoalto', 'northern-lagoon', 'lido-mainland-edge']) assert.ok(review.includes(`data-area-id="${areaId}"`))
    const card = earlyLandscapeCard('c1000-rivoalto-made-ground-1', era, { water: 'working' }, locale)
    assert.match(card, locale === 'en' ? /Made ground of c\. 1000/ : /Terreni di riporto del 1000 circa/)
  }
})

test('c. 1000 shows the conjectural-houses switch, opens on the lagoon and keeps a hidden choice in its link', () => {
  const eras = editions('en')
  const state = readState('?era=c1000&view=3d&settlement=hidden', eras, allPlaces)
  assert.equal(state.settlement, hiddenSettlement)
  assert.equal(new URL(stateURL(state, 'https://example.org/')).searchParams.get('settlement'), hiddenSettlement)
  // No bridge crosses the Grand Canal yet, so c. 1000 opens on the wider lagoon frame of c. 840.
  assert.deepEqual(readState('?era=c1000&view=3d', eras, allPlaces).camera, readState('?era=c840&view=3d', eras, allPlaces).camera)
  assert.equal(readState('?era=c1000&area=lido-mainland-edge', eras, allPlaces).area, 'lido-mainland-edge')
  const era = eras.find(({ id }) => id === 'c1000')
  const controls = earlyStory(era, placesForEra(era)[0], nearestObservation(placesForEra(era)[0], 1000), state, 'en', '/')
  assert.ok(controls.includes('data-early-settlement'))
  // The first San Marco reading menu belongs to c. 840 only.
  assert.ok(!controls.includes('data-early-reading'))
})

test('the c. 1000 landmarks follow the dated record and the terrain at San Stae', () => {
  const row = id => earlyLandmarksForEra('c1000').find(({ siteId }) => siteId === id)
  assert.equal(row('campanile-di-san-marco').state, 'present')
  assert.equal(row('ponte-di-rialto').state, 'absent')
  assert.equal(row('arsenale').state, 'absent')
  // The San Stae note describes the cell under the church's coordinate at each water level.
  const sanStae = [12.33064, 45.44132]
  const inside = ({ type, coordinates }) => (type === 'MultiPolygon' ? coordinates : [coordinates]).flat().reduce((hit, ring) => {
    let crossing = hit
    for (let i = 1; i < ring.length; i++) {
      const [x1, y1] = ring[i - 1]
      const [x2, y2] = ring[i]
      if ((y1 > sanStae[1]) !== (y2 > sanStae[1]) && sanStae[0] < x1 + (sanStae[1] - y1) * (x2 - x1) / (y2 - y1)) crossing = !crossing
    }
    return crossing
  }, false)
  for (const water of ['low', 'working', 'high']) {
    const cells = earlyLandscape('c1000', water).features.filter(({ geometry }) => inside(geometry))
    assert.deepEqual(cells.map(({ properties }) => [properties.zone, properties.classification]), [['rivoalto-flats', 'mudflat']], water)
  }
  assert.match(row('san-stae').note.en, /tidal flats, as mudflat at every water level/)
})

test('c. 1000 masonry takes the reused Roman brick of the lagoon editions', () => {
  assert.equal(landmarkMaterialId('brick', 'c1000', 'unregistered'), 'reused-roman-brick')
  assert.equal(landmarkMaterialId('brick', 'c840', 'unregistered'), 'reused-roman-brick')
  assert.equal(landmarkMaterialId('brick', 'c1200', 'unregistered'), 'altinella-brick')
})
