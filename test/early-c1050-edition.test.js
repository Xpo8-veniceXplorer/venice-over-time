import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import appearance from '../research/data/period-appearance.json' with { type: 'json' }
import { auditEarlyPolygons } from '../scripts/audit-early-polygons.mjs'
import { editionIds } from '../scripts/research-directory.mjs'
import { allPlaces, editions, nearestObservation, placeForEra } from '../src/catalog.js'
import { earlyDucalLandmarks } from '../src/early-ducal.js'
import { earlyCoverageRows, earlyEditionIds, reliefEditions } from '../src/early-editions.js'
import { earlyStory } from '../src/early-reader.js'
import { earlySceneLandmarks } from '../src/early-reconstruction.js'
import { terraces } from '../src/early-relief.js'
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'
import { earlyStyle } from '../src/early-style.js'
import { appearanceFor } from '../src/period-materials.js'
import { peopleEditionIds } from '../src/people-switch.js'
import { alternativeReading, c1050Readings, readState, settlementEditions, stateURL } from '../src/state.js'

globalThis.location ??= /** @type {any} */ (new URL('https://example.com'))

const packet = JSON.parse(readFileSync(new URL('../research/data/early-1050.json', import.meta.url), 'utf8'))
const sites = new Map(earlySiteFeatures('c1050').features.map(feature => [feature.properties.id, feature]))
const detailed = ['ducal-centre', 'torcello', 'rialto-market']

test('c. 1050 sits after c. 1000 and before c. 1100 wherever the editions are listed', () => {
  for (const list of [editions('en').map(({ id }) => id), earlyEditionIds, editionIds, reliefEditions, settlementEditions, peopleEditionIds,
    Object.keys(appearance.editions)]) {
    const at = list.indexOf('c1050')
    assert.equal(list[at - 1], 'c1000', String(list))
    assert.equal(list[at + 1], 'c1100', String(list))
  }
})

test('c. 1050 takes the packet’s title and note in both languages', () => {
  const { title, note } = packet.editionNotes.c1050
  for (const locale of ['en', 'it']) {
    const era = editions(locale).find(({ id }) => id === 'c1050')
    assert.equal(`${era.label} · ${era.title}`, title[locale])
    assert.equal(`${locale === 'en' ? era.depiction : era.depictionIt} ${locale === 'en' ? era.accuracy : era.accuracyIt}`, note[locale])
  }
})

test('the three c. 1050 rows state their water-sensitive cells and area from the audit', () => {
  const rows = earlyCoverageRows.filter(row => row.eraId === 'c1050')
  assert.deepEqual(rows.map(row => row.areaId), ['rivoalto', 'northern-lagoon', 'lido-mainland-edge'])
  const audit = auditEarlyPolygons().editions.find(({ eraId }) => eraId === 'c1050').terrain
  for (const row of rows) {
    const sensitive = audit.filter(record => record.areaIds.includes(row.areaId) && record.sensitive)
    const km2 = (sensitive.flatMap(record => record.polygons).reduce((sum, part) => sum + part.areaM2, 0) / 1e6).toFixed(1)
    assert.ok(row.gaps.some(gap => gap.en.includes(`${km2} km²`)), row.areaId)
    assert.ok(row.gaps.some(gap => gap.it.includes(`${km2.replace('.', ',')} km²`)), row.areaId)
  }
})

test('the c. 1050 reading switches at Torcello, says which reading the scene shows and restores from a shared link', () => {
  const { value } = c1050Readings.cathedral
  for (const [locale, path] of [['en', '/'], ['it', '/it/']]) {
    const eras = editions(locale)
    const era = eras.find(({ id }) => id === 'c1050')
    const start = readState('?era=c1050&place=early-torcello&view=3d&cathedral=invalid', eras, allPlaces)
    assert.equal(start.cathedral, '')
    const place = placeForEra(era, 'early-torcello', locale)
    const story = state => earlyStory(era, place, nearestObservation(place, era.year), state, locale, path)
    assert.match(story(start), /<select id="c1050-cathedral" data-c1050-cathedral>/)
    assert.match(story(start), locale === 'en' ? /The scene shows: The raised church/ : /La scena mostra: La chiesa sopraelevata/)
    const url = stateURL({ ...start, cathedral: value }, 'https://example.org' + path)
    assert.equal(url.searchParams.get('cathedral'), value)
    const reopen = readState(url.search, eras, allPlaces)
    assert.equal(reopen.cathedral, value)
    assert.ok(story(reopen).includes(`value="${value}" selected>`))
    assert.match(story(reopen), locale === 'en' ? /The card text above describes the default reading/ : /descrive la lettura predefinita/)
    assert.equal(stateURL({ ...reopen, era: 'c1100' }, url).searchParams.has('cathedral'), false)
    const today = stateURL({ ...reopen, era: 'today', view: 'today', compareFrom: 'c1050', compareView: '3d' }, url)
    assert.equal(readState(today.search, eras, allPlaces).cathedral, value)
  }
})

test('the c. 1050 reading leaves out the raised cathedral and draws its plan in both views, the meshes and the relief', () => {
  const works = 'c1050-torcello-cathedral-works'
  for (const [state, raised] of [[{}, true], [{ cathedral: 'works' }, false]]) {
    const alternative = alternativeReading('c1050', state)
    const { features } = earlySiteFeatures('c1050', 'dorigo', alternative)
    const has = id => features.some(({ properties }) => properties.id === id)
    assert.deepEqual([has('torcello-cathedral-orseolo'), has(works)], [raised, !raised], alternative)
    for (const flat of [true, false]) {
      const shown = earlyStyle('c1050', { flat, arcades: alternative }).sources['early-sites'].data.features.map(({ properties }) => properties.id)
      assert.deepEqual([shown.includes('torcello-cathedral-orseolo'), shown.includes(works)], [raised, !raised], `${flat} ${alternative}`)
    }
    const meshes = earlySceneLandmarks('c1050', features, 'dorigo', alternative).map(({ id }) => id)
    assert.equal(meshes.some(id => id.includes('torcello-cathedral-orseolo')), raised, alternative)
    const footprints = terraces('c1050', 'working', { reading: 'dorigo', arcades: alternative }).flatMap(({ footprints }) => footprints).length
    assert.equal(footprints, terraces('c1050', 'working').flatMap(({ footprints }) => footprints).length - Number(!raised), alternative)
  }
  const plan = earlySiteRecord(works, 'c1050').properties
  assert.deepEqual([plan.kind, plan.height, plan.grades.height, plan.grades.roof, plan.grades.date], ['surface', 0, 'N', 'N', 'C'])
})

test('the ducal centre stands as at c. 1000, the Torcello cathedral raised, and no detailed site carries a D', () => {
  assert.deepEqual(earlyDucalLandmarks('c1050'), [])
  const ducal = ids => [...ids].filter(id => sites.get(id)?.properties.site === 'ducal-centre').toSorted()
  const c1000 = new Set(earlySiteFeatures('c1000').features.map(({ properties }) => properties.id))
  assert.deepEqual(ducal(sites.keys()), ducal(c1000))
  for (const id of ducal(sites.keys())) {
    const { kind, height, grades } = earlySiteRecord(id, 'c1050').properties
    assert.deepEqual([kind, height, grades.height, grades.roof], ['surface', 0, 'N', 'N'], id)
  }
  assert.ok(sites.has('ducal-first-dorigo') && sites.has('ducal-first-dorigo-atrium') && !sites.has('ducal-basilica'))
  const torcello = earlySiteRecord('torcello-cathedral-orseolo', 'c1050').properties
  assert.ok(Object.values(torcello.grades).every(grade => grade === 'C'))
  assert.ok(!sites.has('torcello-cathedral-first'))
  for (const { properties } of sites.values()) {
    if (!detailed.includes(properties.site)) continue
    for (const [attribute, grade] of Object.entries(properties.grades)) assert.notEqual(grade, 'D', `${properties.id} ${attribute}`)
    assert.notEqual(appearanceFor('c1050', properties.id).colour.grade, 'D', properties.id)
  }
  // The deeds of 1038 and 1051 date the two churches new at c. 1050 and the market ground.
  for (const id of ['san-stin-early-church', 'san-giovanni-elemosinario-early-church', 'rialto-market-block']) {
    assert.equal(earlySiteRecord(id, 'c1050').properties.grades.date, 'B', id)
  }
  assert.equal(sites.get('rialto-forum').geometry.type, 'Point')
  for (const id of ['c1050-rialto-aurio-stalls', 'c1050-rialto-butchers-stalls', 'c1050-rialto-garden']) {
    const record = earlySiteRecord(id, 'c1050')
    assert.equal(record.properties.kind, 'locator', id)
    for (const locale of ['en', 'it']) assert.match(record.properties.note[locale], /pp\. 317–319/, id)
  }
})

test('what must not appear at c. 1050', () => {
  const ids = [...sites.keys()]
  for (const pattern of [/ducal-basilica/, /^ducal-campanile$/, /san-nicolo/, /patriarch/, /san-benetto/, /torcello-campanile|santa-fosca/,
    /burano|mazzorbo/, /murano-san-salvatore|santo-stefano/, /arsenale/, /castello-salt|1106/, /san-giacomo-di-rialto/, /mint/, /vineyard/,
    /confin/, /bell-tower|belfry/]) {
    assert.ok(!ids.some(id => pattern.test(id)), String(pattern))
  }
  for (const id of ids.filter(id => /-early-church$/.test(id))) {
    const { roof, wall } = appearanceFor('c1050', id)
    assert.notEqual(roof.value, 'clay-roof-tile', id)
    assert.notEqual(wall.value, 'altinella-brick', id)
  }
  // The people at work of c. 1050, from the c. 1000 record.
  assert.ok(peopleEditionIds.includes('c1050'))
  const people = JSON.parse(readFileSync(new URL('../public/city/people/c1050.json', import.meta.url), 'utf8'))
  assert.equal(people.edition, 'c1050')
  assert.ok(!people.people.some(([, activity]) => ['porter', 'pedestrian'].includes(activity)))
})
