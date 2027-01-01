import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { Box3, Raycaster, Vector3 } from 'three'
import appearance from '../research/data/period-appearance.json' with { type: 'json' }
import { outputPath } from '../scripts/early-settlement.mjs'
import { auditEarlyPolygons } from '../scripts/audit-early-polygons.mjs'
import { earlyEvidence } from '../scripts/early-coverage.mjs'
import { editionIds } from '../scripts/research-directory.mjs'
import { rows as rightsRows, rowsFor } from '../scripts/rights-check.mjs'
import { allPlaces, editions, nearestObservation, placeForEra, placesForEra } from '../src/catalog.js'
import { earlyEditionIds, reliefEditions } from '../src/early-editions.js'
import { earlyReviewRows } from '../src/early-review.js'
import { earlyLandscape } from '../src/early-landscape.js'
import { earlyLandmarksForEra } from '../src/early-landmark-history.js'
import { earlySceneLandmarks } from '../src/early-reconstruction.js'
import { terraces } from '../src/early-relief.js'
import { earlyEditionNotes, earlyLandscapeCard, earlyReview, earlyStory } from '../src/early-reader.js'
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'
import { earlyStyle } from '../src/early-style.js'
import { landmarkMaterialId } from '../src/engraving.js'
import { escape as h } from '../src/markup.js'
import { appearanceFor, periodMaterials } from '../src/period-materials.js'
import { alternativeReading, hiddenSettlement, lidoMainlandAreaEditions, readState, settlementEditions, stateURL } from '../src/state.js'
import { timelinePositions } from '../src/timeline.js'

const packet = JSON.parse(readFileSync(new URL('../research/data/early-1000-1100.json', import.meta.url), 'utf8'))

// c. 1100 comes after c. 1000 and before c. 1200, which editions added later may stand between.
const between = (list, name) => {
  const at = list.indexOf('c1100')
  assert.ok(list.indexOf('c1000') >= 0 && list.indexOf('c1000') < at, name)
  if (list.includes('c1200')) assert.ok(at < list.indexOf('c1200'), name)
}

test('c. 1100 sits between c. 1000 and c. 1200 wherever the editions are listed', () => {
  for (const locale of ['en', 'it']) between(editions(locale).map(({ id }) => id), 'timeline ' + locale)
  between(earlyEditionIds, 'early editions')
  between(editionIds, 'research directory')
  between(reliefEditions, 'relief editions')
  between(settlementEditions, 'conjectural houses')
  between(lidoMainlandAreaEditions, 'Lido area')
  between(Object.keys(appearance.editions), 'appearance')
  between([...new Set(earlyReviewRows.map(row => row.eraId))], 'coverage rows')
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
  const rows = earlyReviewRows.filter(row => row.eraId === 'c1100')
  assert.deepEqual(rows.map(row => row.areaId), ['rivoalto', 'northern-lagoon', 'lido-mainland-edge'])
  assert.deepEqual(rows.map(row => row.areaId), earlyReviewRows.filter(row => row.eraId === 'c1000').map(row => row.areaId))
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
  const [limit] = earlyReviewRows.find(row => row.eraId === 'c1100' && row.areaId === 'rivoalto').gaps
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

// The date grade of each church that a record before 1100 names or implies (research/data/early-c1100-sites.json).
const recordedChurches = {
  'san-cassiano-early-church': 'B',
  'san-trovaso-early-church': 'B',
  'san-marcuola-early-church': 'B',
  'sant-agnese-early-church': 'C',
  'san-simeone-profeta-early-church': 'C',
  'san-salvador-early-church': 'C',
  'san-daniele-early-church': 'C',
  'san-toma-early-church': 'C',
}

for (const [id, date] of Object.entries(recordedChurches)) {
  test(`c. 1100 draws ${id} once, with its own note and date grade ${date} in both languages`, () => {
    const found = earlySiteFeatures('c1100').features.filter(({ properties }) => properties.id === id)
    assert.equal(found.length, 1)
    const { grades, note, sourceIds } = found[0].properties
    assert.deepEqual(grades, { position: 'C', footprint: 'C', height: 'D', roof: 'D', appearance: 'D', date })
    assert.match(note.en, new RegExp(`date ${date}\\)`))
    assert.match(note.it, new RegExp(`data ${date}\\)`))
    // San Trovaso and San Marcuola are stored with c. 1120, whose notes tell of the fires and of a church not known to be rebuilt.
    assert.doesNotMatch(note.en, /1117|not an intact building|no earlier record/i)
    assert.doesNotMatch(note.it, /1117|non un edificio intatto|alcuna (attestazione|fonte) precedente/i)
    // Corner prints a record of each church or its district.
    assert.ok(sourceIds.some(source => source.startsWith('corner-')), sourceIds.join())
    assert.deepEqual(earlyEvidence({ eraId: 'c1100', id }).areaIds, ['rivoalto'])
  })
  test(`the c. 1100 materials of ${id} stay unknown, as its note says`, () => {
    const { wall, roof } = appearanceFor('c1100', id)
    assert.deepEqual([wall.value, wall.grade, roof.value, roof.grade], ['unspecified', 'D', 'unspecified', 'D'])
  })
}

test('c. 1100 draws no San Giacomo dall’Orio, first named in March 1120, and gives it no appearance', () => {
  const id = 'san-giacomo-dall-orio-early-church'
  assert.ok(!earlySiteFeatures('c1100').features.some(({ properties }) => properties.id === id))
  assert.ok(!appearance.overrides[id].some(({ eraIds }) => eraIds.includes('c1100')))
})

test('c. 1100 infers San Daniele from the salt due of 1084, with no monastery or lake', () => {
  const { features } = earlySiteFeatures('c1100')
  assert.deepEqual(features.map(({ properties }) => properties.id).filter(id => /daniele/.test(id)), ['san-daniele-early-church'])
  assert.ok(!earlyLandscape('c1100').features.some(({ properties }) => /daniele/.test(properties.zone)))
  const { note, sourceIds } = features.find(({ properties }) => properties.id === 'san-daniele-early-church').properties
  assert.ok(sourceIds.includes('corner-daniele-1084'))
  assert.match(note.en, /1084.*does not say where the church stood.*inference/)
  assert.match(note.it, /1084.*non dice dove sorgesse la chiesa.*inferenza/)
  assert.doesNotMatch(note.en, /monaster|Cistercian|\blake\b/i)
  assert.doesNotMatch(note.it, /monaster|cistercens|\blago\b/i)
})

test('c. 1100 infers San Tomà from the report of 1096, which names the place and not the building', () => {
  const { note, sourceIds } = earlySiteFeatures('c1100').features.find(({ properties }) => properties.id === 'san-toma-early-church').properties
  assert.ok(sourceIds.includes('gelichi-ferri-moine-2017'))
  assert.match(note.en, /1096.*names the place, not the building.*inference/)
  assert.match(note.it, /1096.*nomina il luogo, non l’edificio.*inferenza/)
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
      if (place.id === 'early-torcello') {
        assert.match(card, locale === 'en' ? /Area 1000.*three houses.*cistern.*disputed.*paths to the well/s
          : /Area 1000.*tre case.*cisterna.*discussa.*percorsi verso il pozzo/s)
        assert.match(card, /Torcello%20scavata%202_Cap_2_3_Calaon_Sainati_Granzo\.pdf/)
        assert.match(card, /Tesi_Forti_pdfA\.pdf/)
      }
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

test('the 1094 dedication dates the church independently of the west porch', () => {
  const { properties } = /** @type {any} */ (earlySiteRecord('ducal-basilica', 'c1100'))
  assert.equal(properties.grades.date, 'B')
  assert.ok(properties.sourceIds.includes('annales-venetici-breves'))
  assert.match(properties.note.en, /8 October 1094/)
  assert.match(properties.note.it, /8 ottobre 1094/)
})

const narthexId = 'ducal-basilica-west'

test('the c. 1100 west narthex is a grade C hypothesis whose absence switches from the reader and restores from a link', () => {
  const { properties, sources } = /** @type {any} */ (earlySiteRecord(narthexId, 'c1100'))
  assert.deepEqual(properties.grades, { position: 'C', footprint: 'C', height: 'C', roof: 'C', appearance: 'C', date: 'C' })
  for (const [locale, path] of [['en', '/'], ['it', '/it/']]) {
    const eras = editions(locale)
    const era = eras.find(({ id }) => id === 'c1100')
    const place = placeForEra(era, 'basilica-di-san-marco', locale)
    const story = state => earlyStory(era, place, nearestObservation(place, era.year), state, locale, path)
    const start = readState('?era=c1100&place=basilica-di-san-marco&view=3d&narthex=invalid', eras, allPlaces)
    assert.equal(start.narthex, '')
    assert.equal(alternativeReading('c1100', start), '')
    const shown = story(start)
    assert.ok(shown.includes('<select id="c1100-narthex" data-c1100-narthex>'))
    assert.ok(shown.includes('value="" selected>'))
    assert.ok(shown.includes(`data-review-feature="${narthexId}"`))
    for (const id of ['dandolo-pastorello', 'lorenzoni-1992', 'procuratoria-facade']) assert.ok(shown.includes(`href="${h(sources[id].url)}"`), id)

    const url = stateURL({ ...start, narthex: 'absent' }, 'https://example.org' + path)
    const today = stateURL({ ...start, narthex: 'absent', era: 'today', view: 'today', compareFrom: 'c1100', compareView: '3d' }, url)
    for (const link of [url, today]) {
      assert.equal(link.searchParams.get('narthex'), 'absent')
      assert.equal(readState(link.search, eras, allPlaces).narthex, 'absent')
    }
    const reopen = readState(url.search, eras, allPlaces)
    assert.equal(alternativeReading('c1100', reopen), narthexId)
    assert.ok(story(reopen).includes('value="absent" selected>'))
    assert.ok(!story(reopen).includes(`data-review-feature="${narthexId}"`))
    // The reading is independent of Santa Fosca's date, and c. 1050 has no narthex to leave out.
    assert.deepEqual(alternativeReading('c1100', { ...reopen, fosca: 'later' }).split(',').sort(), [narthexId, 'torcello-santa-fosca'])
    assert.ok(!stateURL({ ...reopen, era: 'c1050' }, url).searchParams.has('narthex'))
  }
})

test('c. 1100 shows the four-door narthex by default, and without it one nave door and no floating façade', () => {
  const footprints = arcades => terraces('c1100', 'working', { reading: 'dorigo', arcades }).flatMap(t => t.footprints).length
  const ink = 'landmark-ink'
  // The five bays from the south, whose southern one stays blind. Only the nave door stands behind them.
  for (const [alternative, bays, front] of [['', ['landmark-brick', ink, ink, ink, ink], -25.5],
    [narthexId, [undefined, undefined, ink, undefined, undefined], -20]]) {
    const drawn = alternative === ''
    const { features } = earlySiteFeatures('c1100', 'dorigo', alternative)
    for (const flat of [true, false]) {
      const ids = earlyStyle('c1100', { flat, arcades: alternative }).sources['early-sites'].data.features.map(({ properties }) => properties.id)
      assert.equal(ids.includes(narthexId), drawn, `flat ${flat}`)
      assert.ok(ids.includes('ducal-basilica'))
    }
    const landmarks = earlySceneLandmarks('c1100', features, 'dorigo', alternative).filter(({ id }) => id.startsWith('ducal-basilica'))
    assert.deepEqual(landmarks.map(({ id }) => id), drawn ? ['ducal-basilica', narthexId] : ['ducal-basilica'])
    for (const overview of [false, true]) {
      const groups = landmarks.map(({ build }) => build(overview))
      const tones = [-11.5, -4.7, 2, 8.7, 15.5].map(y =>
        new Raycaster(new Vector3(-30, y, 2), new Vector3(1, 0, 0)).intersectObjects(groups)[0]?.object.material.name)
      assert.deepEqual(tones, bays, `${alternative} overview ${overview}`)
      // Nothing stands more than the shallow brick relief in front of the wall that carries the doors.
      const west = Math.min(...groups.map(group => new Box3().setFromObject(group).min.x))
      assert.ok(west < front && west > front - .5, `${alternative} overview ${overview}: ${west}`)
    }
    assert.equal(footprints(alternative), footprints('') - Number(!drawn))
  }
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
