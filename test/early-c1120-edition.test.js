import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import appearance from '../research/data/period-appearance.json' with { type: 'json' }
import { outputPath } from '../scripts/early-settlement.mjs'
import { auditEarlyPolygons } from '../scripts/audit-early-polygons.mjs'
import { earlyEvidence } from '../scripts/early-coverage.mjs'
import { editionIds } from '../scripts/research-directory.mjs'
import { rows as rightsRows, rowsFor } from '../scripts/rights-check.mjs'
import { allPlaces, editions, nearestObservation, placeForEra, placesForEra } from '../src/catalog.js'
import { earlyDucalLandmarks } from '../src/early-ducal.js'
import { earlyCoverageRows, earlyEditionIds, reliefEditions } from '../src/early-editions.js'
import { earlyLandscape } from '../src/early-landscape.js'
import { earlyLandmarksForEra } from '../src/early-landmark-history.js'
import { earlyEditionNotes, earlyLandscapeCard, earlyReview, earlyStory } from '../src/early-reader.js'
import { drawsEarlyRoof, earlyRoofForm } from '../src/early-roof-forms.js'
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'
import { landmarkMaterialId } from '../src/engraving.js'
import { escape as h } from '../src/markup.js'
import { appearanceFor, periodMaterials } from '../src/period-materials.js'
import { hiddenSettlement, lidoMainlandAreaEditions, readState, settlementEditions, stateURL } from '../src/state.js'
import { timelinePositions } from '../src/timeline.js'

globalThis.location ??= /** @type {any} */ (new URL('https://example.com'))

const packet = JSON.parse(readFileSync(new URL('../research/data/early-1120.json', import.meta.url), 'utf8'))
const settlement = edition => JSON.parse(readFileSync(new URL('../' + outputPath(edition), import.meta.url), 'utf8'))
const sites = new Map(earlySiteFeatures('c1120').features.map(feature => [feature.properties.id, feature]))

// c. 1120 comes after c. 1100 and before c. 1200, which editions added later may stand between.
const between = (list, name) => {
  const at = list.indexOf('c1120')
  assert.ok(list.indexOf('c1100') >= 0 && list.indexOf('c1100') < at, name)
  if (list.includes('c1200')) assert.ok(at < list.indexOf('c1200'), name)
}

test('c. 1120 sits between c. 1100 and c. 1200 wherever the editions are listed', () => {
  for (const locale of ['en', 'it']) between(editions(locale).map(({ id }) => id), 'timeline ' + locale)
  between(earlyEditionIds, 'early editions')
  between(editionIds, 'research directory')
  between(reliefEditions, 'relief editions')
  between(settlementEditions, 'conjectural houses')
  between(lidoMainlandAreaEditions, 'Lido area')
  between(Object.keys(appearance.editions), 'appearance')
  between([...new Set(earlyCoverageRows.map(row => row.eraId))], 'coverage rows')
  assert.deepEqual(packet.proposedEditions, ['c1120'])
  const timeline = editions('en')
  const positions = timelinePositions(timeline.map(({ year }) => year))
  const at = timeline.findIndex(({ id }) => id === 'c1120')
  assert.equal(timeline[at].year, 1120)
  assert.ok(positions[at - 1] < positions[at] && positions[at] < positions[at + 1])
})

test('c. 1120 takes the packet’s title and note in both languages', () => {
  const { title, note } = packet.editionNotes.c1120
  for (const locale of ['en', 'it']) {
    const era = editions(locale).find(({ id }) => id === 'c1120')
    assert.equal(`${era.label} · ${era.title}`, title[locale])
    const depiction = locale === 'en' ? era.depiction : era.depictionIt
    const accuracy = locale === 'en' ? era.accuracy : era.accuracyIt
    assert.equal(`${depiction} ${accuracy}`, note[locale])
  }
})

test('c. 1120 has the three lagoon rows of c. 1100, each open until its independent review passes', () => {
  const rows = earlyCoverageRows.filter(row => row.eraId === 'c1120')
  assert.deepEqual(rows.map(row => row.areaId), ['rivoalto', 'northern-lagoon', 'lido-mainland-edge'])
  for (const row of rows) {
    assert.equal(row.status, row.review.independent.status === 'passed' ? 'reviewed' : 'open', row.areaId)
    for (const locale of ['en', 'it']) assert.ok(row.geometry[locale] && row.gaps.every(gap => gap[locale]), row.areaId)
  }
  // Each row states its water-sensitive cells and area from the audit.
  const audit = auditEarlyPolygons().editions.find(({ eraId }) => eraId === 'c1120').terrain
  const words = {
    en: { 4: 'Four', 5: 'Five', 6: 'Six', 7: 'Seven', 8: 'Eight', 12: 'Twelve' },
    it: { 4: 'Quattro', 5: 'Cinque', 6: 'Sei', 7: 'Sette', 8: 'Otto', 12: 'Dodici' },
  }
  for (const row of rows) {
    const terrain = audit.filter(record => record.areaIds.includes(row.areaId))
    const sensitive = terrain.filter(record => record.sensitive)
    const km2 = (sensitive.flatMap(record => record.polygons).reduce((sum, part) => sum + part.areaM2, 0) / 1e6).toFixed(1)
    const text = row.gaps.map(gap => gap.en).join(' ')
    const testo = row.gaps.map(gap => gap.it).join(' ')
    // The Lido row counts its polygons in a sentence of its own, as at c. 1100.
    const [en, it] = row.areaId === 'lido-mainland-edge'
      ? [`${words.en[terrain.length]} schematic terrain polygons`, `${words.en[sensitive.length]} of them, covering about ${km2} km²`]
      : [`${words.en[sensitive.length]} of the ${terrain.length} terrain cells, covering about ${km2} km²`, '']
    assert.ok(text.includes(en) && text.includes(it), `${row.areaId}: ${text}`)
    assert.ok(testo.includes(`${words.it[sensitive.length]} `) && testo.includes(`circa ${km2.replace('.', ',')} km²`), `${row.areaId}: ${testo}`)
  }
})

test('the c. 1120 churches, market, mint and salt pans belong to the Rivoalto row, Murano and Torcello to the north, San Nicolò to the edge', () => {
  for (const id of ['c1120-rivoalto-made-ground-1', 'c1120-castello-salt-pans-1', 'rialto-market-block', 'rialto-mint', 'san-silvestro-vineyard',
    'san-provolo-early-church', 'san-basso-early-church', 'san-nicolo-dei-mendicoli-early-church', 'ducal-basilica', 'ducal-basilica-west']) {
    assert.deepEqual(earlyEvidence({ eraId: 'c1120', id }).areaIds, ['rivoalto'], id)
  }
  for (const id of ['c1120-murano-salt-pans-1', 'san-cipriano-di-murano-early-church', 'murano-san-salvatore-early-church', 'torcello-campanile', 'torcello-santa-fosca']) {
    assert.deepEqual(earlyEvidence({ eraId: 'c1120', id }).areaIds, ['northern-lagoon'], id)
  }
  assert.deepEqual(earlyEvidence({ eraId: 'c1120', id: 'medieval-lido-san-nicolo-church' }).areaIds, ['lido-mainland-edge'])
})

test('the reader and the catalogue open every c. 1120 place, terrain cell and review without throwing', () => {
  for (const locale of ['en', 'it']) {
    const eras = editions(locale)
    const era = eras.find(({ id }) => id === 'c1120')
    const places = placesForEra(era, locale)
    for (const id of ['ponte-di-rialto', 'palazzo-ducale', 'basilica-di-san-marco', 'early-torcello', 'early-olivolo', 'early-murano', 'early-malamocco']) {
      assert.ok(places.some(place => place.id === id), id)
    }
    for (const place of places) {
      const state = readState(`?era=c1120&view=3d&place=${place.id}`, eras, allPlaces)
      assert.equal(state.place, place.id)
      const observation = nearestObservation(place, era.year)
      const card = earlyStory(era, place, observation, state, locale, '/')
      assert.ok(card.includes(h(observation.title[locale])), `${locale} ${place.id}`)
    }
    const state = readState('?era=c1120&view=3d', eras, allPlaces)
    assert.ok(earlyEditionNotes(era, locale).includes(locale === 'en' ? 'Relief' : 'Rilievo'))
    const review = earlyReview(era, state, locale)
    for (const areaId of ['rivoalto', 'northern-lagoon', 'lido-mainland-edge']) assert.ok(review.includes(`data-area-id="${areaId}"`))
    const card = earlyLandscapeCard('c1120-rivoalto-made-ground-1', era, { water: 'working' }, locale)
    assert.match(card, locale === 'en' ? /Made ground of c\. 1120/ : /Terreni di riporto del 1120 circa/)
    // The pin keeps the present-day village's name, and its card tells how old Metamauco was lost and the see moved to
    // Chioggia, crediting its source in the reader's language.
    const malamocco = placeForEra(era, 'early-malamocco', locale)
    assert.equal(malamocco.name, locale === 'en' ? 'Present-day Malamocco' : 'Malamocco attuale')
    const story = earlyStory(era, malamocco, malamocco.observations[0], readState('?era=c1120&place=early-malamocco', eras, allPlaces), locale, '/')
    assert.ok(story.includes(h(locale === 'en' ? 'Old Metamauco lost to the sea' : 'L’antica Metamauco perduta in mare')))
    assert.ok(story.includes(h(locale === 'en' ? 'Vianelli · The decree of 1110' : 'Vianelli · Il decreto del 1110')))
    // The Fusina card cites Dandolo for the battle of 1110 and Bondesan and Furlanetto for the Brenta's cut of 1143, and
    // the Sant’Ilario card keeps Lorenzoni beside Corner.
    const cited = id => {
      const [entry] = placeForEra(era, id, locale).observations
      return [entry.url, ...(entry.citations ?? []).map(({ url }) => url)]
    }
    for (const url of ['https://archive.org/details/rerumitalicarums121card', 'https://doi.org/10.4000/geomorphologie.9815']) assert.ok(cited('early-fusina').includes(url), url)
    assert.deepEqual(cited('early-sant-ilario'), [
      'https://www.treccani.it/enciclopedia/espressioni-d-arte-i-principali-monumenti-architettonici_(Storia-di-Venezia)/',
      'https://archive.org/details/notiziestoriched00corn',
    ])
  }
})

test('c. 1120 shows the conjectural-houses switch and opens on the lagoon, as no bridge yet crosses the Grand Canal', () => {
  const eras = editions('en')
  const state = readState('?era=c1120&view=3d&settlement=hidden', eras, allPlaces)
  assert.equal(state.settlement, hiddenSettlement)
  assert.equal(new URL(stateURL(state, 'https://example.org/')).searchParams.get('settlement'), hiddenSettlement)
  assert.deepEqual(readState('?era=c1120&view=3d', eras, allPlaces).camera, readState('?era=c1100&view=3d', eras, allPlaces).camera)
  assert.equal(readState('?era=c1120&area=lido-mainland-edge', eras, allPlaces).area, 'lido-mainland-edge')
  const era = eras.find(({ id }) => id === 'c1120')
  const controls = earlyStory(era, placesForEra(era)[0], nearestObservation(placesForEra(era)[0], 1120), state, 'en', '/')
  assert.ok(controls.includes('data-early-settlement'))
})

test('the c. 1120 landmarks: the campanile shaft without height or bell chamber, no Rialto bridge, salt pans where the Arsenale will be', () => {
  const row = id => earlyLandmarksForEra('c1120').find(({ siteId }) => siteId === id)
  assert.equal(row('campanile-di-san-marco').state, 'present')
  assert.match(row('campanile-di-san-marco').note.en, /1117.*1148–1156/s)
  assert.equal(row('ponte-di-rialto').state, 'absent')
  assert.equal(row('arsenale').state, 'absent')
  assert.match(row('arsenale').note.en, /1104.*salt pan built in 1106/s)
  assert.equal(row('san-stae').state, 'absent')
})

test('the ducal centre at c. 1120: the Contarini church, its bare brick narthex, the castle’s plans and the campanile base, with no grade D', () => {
  const basilica = sites.get('ducal-basilica').properties
  assert.deepEqual(basilica.grades, { position: 'A', footprint: 'C', height: 'C', roof: 'C', appearance: 'C', date: 'B' })
  assert.match(basilica.note.en, /8 October 1094.*5 April 1106/s)
  const narthex = sites.get('ducal-basilica-west').properties
  assert.deepEqual(narthex.grades, { position: 'C', footprint: 'C', height: 'C', roof: 'C', appearance: 'C', date: 'C' })
  assert.match(narthex.note.en, /in atrio ducalis capele.*1102/s)
  assert.deepEqual(earlyDucalLandmarks('c1120').map(({ id }) => id), ['ducal-basilica', 'ducal-basilica-west'])
  assert.equal(earlyRoofForm('c1120', 'ducal-basilica-west')?.form, 'terrace')
  // Bare brick: no marble or bronze on the narthex or the church.
  for (const id of ['ducal-basilica', 'ducal-basilica-west']) {
    const fields = appearanceFor('c1120', id)
    assert.equal(fields.wall.value, 'altinella-brick', id)
    for (const field of Object.values(fields)) assert.ok(!['marble', 'bronze', 'lead'].includes(field?.value), `${id} ${field?.value}`)
  }
  assert.ok(!sites.has('ducal-basilica-west-marble') && !sites.has('ducal-campanile'))
  for (const id of ['ducal-castrum', 'ducal-castrum-towers', 'ducal-castrum-hall', 'ducal-campanile-base']) {
    const { properties } = sites.get(id)
    assert.deepEqual([properties.kind, properties.height, properties.grades.height, properties.grades.roof], ['surface', 0, 'N', 'N'], id)
  }
  for (const { properties } of sites.values()) {
    if (!['ducal-centre', 'torcello'].includes(properties.site)) continue
    for (const [attribute, grade] of Object.entries(properties.grades)) assert.notEqual(grade, 'D', `${properties.id} ${attribute}`)
    for (const field of Object.values(appearanceFor('c1120', properties.id))) if (field?.grade) assert.notEqual(field.grade, 'D', properties.id)
  }
})

test('Torcello at c. 1120: the Orseolo cathedral with the campanile and Santa Fosca of c. 1200, all C, in reused Roman flanged tiles', () => {
  for (const id of ['torcello-cathedral-orseolo', 'torcello-campanile', 'torcello-santa-fosca']) {
    assert.ok(sites.has(id), id)
    assert.equal(appearanceFor('c1120', id).roof.value, 'roman-flanged-roof-tile', id)
    assert.equal(appearanceFor('c1200', id).roof.value, 'clay-roof-tile', id)
    assert.ok(drawsEarlyRoof('c1120', id), id)
  }
  for (const id of ['torcello-campanile', 'torcello-santa-fosca']) {
    const { properties, geometry } = sites.get(id)
    assert.deepEqual(properties.grades, { position: 'C', footprint: 'C', height: 'C', roof: 'C', appearance: 'C', date: 'C' }, id)
    const later = earlySiteFeatures('c1200').features.find(({ properties: p }) => p.id === id)
    assert.deepEqual(geometry, later.geometry, id)
    assert.equal(properties.height, later.properties.height, id)
    assert.equal(earlyRoofForm('c1120', id)?.form, earlyRoofForm('c1200', id)?.form, id)
  }
  assert.match(sites.get('torcello-santa-fosca').properties.note.en, /Lorenzoni/)
  assert.ok(!sites.has('torcello-cathedral-first'))
  // San Nicolò al Lido as at c. 1100, without the tower of 1100.
  assert.ok(sites.has('medieval-lido-san-nicolo-church'))
  assert.equal(appearanceFor('c1120', 'medieval-lido-san-nicolo-church').roof.value, 'roman-flanged-roof-tile')
  assert.ok(![...sites.keys()].some(id => /san-nicolo.*tower/.test(id)))
  assert.ok(!sites.has('medieval-lido-san-nicolo-church-ground'))
})

test('what must not appear at c. 1120', () => {
  const ids = [...sites.keys()]
  const terrain = earlyLandscape('c1120').features
  // No burned-area outline, ruin or rebuilt form for the fires; San Pietro di Castello stands as at c. 1100.
  assert.ok(!ids.some(id => /burn|ruin|fire|scorch/.test(id)), 'burned outlines')
  assert.ok(!terrain.some(({ properties }) => /burn|fire/.test(properties.zone)), 'burned terrain')
  assert.deepEqual(sites.get('olivolo-early-cathedral').geometry, earlySiteFeatures('c1100').features.find(({ properties }) => properties.id === 'olivolo-early-cathedral').geometry)
  // No geometry for old Metamauco; no houses at New Malamocco.
  assert.ok(!ids.some(id => /malamocco|metamauco/.test(id)), 'Metamauco geometry')
  assert.ok(!terrain.some(({ properties }) => /malamocco|metamauco/.test(properties.zone) && !/inlet/.test(properties.zone)), 'Metamauco terrain')
  assert.ok(!settlement('c1120').features.some(({ properties }) => /malamocco/.test(properties.setting ?? '')))
  // No Arsenale, Rialto bridge, Carità, or the foundations after 1120.
  for (const pattern of [/arsenale/, /rialto-(boats|timber|bridge)/, /carita/, /donato/, /clemente/, /santo-spirito/, /san-daniele/, /broglio/, /scolastica/, /san-secondo/, /paludo/]) {
    assert.ok(!ids.some(id => pattern.test(id)), String(pattern))
  }
  assert.equal(placeForEra('c1120', 'ponte-di-rialto', 'en').type, 'locator')
  // No height, bell chamber or spire on the campanile.
  assert.ok(!ids.some(id => /ducal-campanile$|belfry|bell-chamber|spire/.test(id)))
  assert.equal(sites.get('ducal-campanile-base').properties.height, 0)
  // No marble skin, raised domes or horses on San Marco, no marble or bronze on its narthex, no enlarged Piazza.
  assert.ok(!ids.some(id => /marble|horses|ziani|piazza/.test(id)))
  // No curved clay tile on any building or site; no Luprio salt pans; no Brenta mouth at Fusina.
  for (const { properties } of settlement('c1120').features) assert.notEqual(properties.roof, 'clay-roof-tile', properties.id)
  for (const id of ids) assert.notEqual(appearanceFor('c1120', id).roof?.value, 'clay-roof-tile', id)
  assert.ok(!terrain.some(({ properties }) => properties.zone === 'rivoalto-salt-pans'))
  assert.ok(!terrain.some(({ properties }) => /brenta/.test(properties.zone)))
  // Santa Scolastica has no volume, and no house stands in the market block or the vineyard (early-settlement-c1120.test.js).
  assert.ok(!earlySiteRecord('santa-scolastica-early-church', 'c1120'))
})

test('c. 1120 masonry takes the altinella brick, and no material appears before its first year', () => {
  assert.equal(landmarkMaterialId('brick', 'c1120', 'unregistered'), 'altinella-brick')
  for (const { properties } of settlement('c1120').features) {
    for (const key of ['wall', 'roof']) {
      if (properties[key]) assert.ok(periodMaterials[properties[key]].firstYear <= 1120, `${properties.id} ${properties[key]}`)
    }
  }
  for (const { properties } of earlySiteFeatures('c1120').features) {
    for (const field of Object.values(appearanceFor('c1120', properties.id))) {
      if (periodMaterials[field?.value]) assert.ok(periodMaterials[field.value].firstYear <= 1120, `${properties.id} ${field.value}`)
    }
  }
})

test('the c. 1120 place notes describe c. 1120 alone: c. 1100 and c. 1200 keep the notes they had before', () => {
  const dated = placesForEra('c1120').filter(place => place.observations.some(({ year }) => year === 1120))
  assert.ok(dated.length >= 7, String(dated.length))
  for (const other of ['c1100', 'c1200', 'c1346']) {
    const shown = new Map(placesForEra(other).map(place => [place.id, place.observations[0]]))
    for (const place of dated) {
      const observation = shown.get(place.id)
      if (observation) assert.notEqual(observation.year, 1120, `${other} ${place.id}`)
    }
  }
})

test('the rights checker gives the c. 1120 settlement export the row of the other conjectural exports', () => {
  const hits = rowsFor('assets/early-settlement-c1120-BFD4iS2P.geojson')
  assert.equal(hits.length, 1)
  assert.match(rightsRows[hits[0]][0], /early-settlement-c1120-/)
  assert.deepEqual(rowsFor('assets/early-settlement-c1100-BFD4iS2P.geojson'), hits)
})
