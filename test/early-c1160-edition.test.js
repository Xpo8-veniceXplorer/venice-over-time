import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { featureFilter } from '@maplibre/maplibre-gl-style-spec'
import appearance from '../research/data/period-appearance.json' with { type: 'json' }
import { auditEarlyPolygons } from '../scripts/audit-early-polygons.mjs'
import { editionIds } from '../scripts/research-directory.mjs'
import { allPlaces, editions, nearestObservation, placeForEra } from '../src/catalog.js'
import { earlyDucalLandmarks } from '../src/early-ducal.js'
import { earlyCoverageRows, earlyEditionIds, reliefEditions } from '../src/early-editions.js'
import { earlyStory } from '../src/early-reader.js'
import { earlySceneLandmarks } from '../src/early-reconstruction.js'
import { terraces } from '../src/early-relief.js'
import { earlyRoofForm } from '../src/early-roof-forms.js'
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'
import { earlyMeshSites, earlyStyle } from '../src/early-style.js'
import { appearanceFor } from '../src/period-materials.js'
import { peopleEditionIds } from '../src/people-switch.js'
import { alternativeReading, c1160Readings, readState, settlementEditions, stateURL } from '../src/state.js'

globalThis.location ??= /** @type {any} */ (new URL('https://example.com'))

const packet = JSON.parse(readFileSync(new URL('../research/data/early-1160.json', import.meta.url), 'utf8'))
const sites = new Map(earlySiteFeatures('c1160').features.map(feature => [feature.properties.id, feature]))

test('c. 1160 sits after c. 1120 and before c. 1200 wherever the editions are listed', () => {
  for (const list of [editions('en').map(({ id }) => id), earlyEditionIds, editionIds, reliefEditions, settlementEditions, peopleEditionIds,
    Object.keys(appearance.editions)]) {
    const at = list.indexOf('c1160')
    assert.ok(list.indexOf('c1120') >= 0 && list.indexOf('c1120') < at)
    if (list.includes('c1200')) assert.ok(at < list.indexOf('c1200'))
  }
})

test('c. 1160 takes the packet’s title and note in both languages', () => {
  const { title, note } = packet.editionNotes.c1160
  for (const locale of ['en', 'it']) {
    const era = editions(locale).find(({ id }) => id === 'c1160')
    assert.equal(`${era.label} · ${era.title}`, title[locale])
    assert.equal(`${locale === 'en' ? era.depiction : era.depictionIt} ${locale === 'en' ? era.accuracy : era.accuracyIt}`, note[locale])
  }
})

test('the three c. 1160 rows state their water-sensitive cells and area from the audit', () => {
  const rows = earlyCoverageRows.filter(row => row.eraId === 'c1160')
  assert.deepEqual(rows.map(row => row.areaId), ['rivoalto', 'northern-lagoon', 'lido-mainland-edge'])
  const audit = auditEarlyPolygons().editions.find(({ eraId }) => eraId === 'c1160').terrain
  for (const row of rows) {
    const sensitive = audit.filter(record => record.areaIds.includes(row.areaId) && record.sensitive)
    const km2 = (sensitive.flatMap(record => record.polygons).reduce((sum, part) => sum + part.areaM2, 0) / 1e6).toFixed(1)
    assert.ok(row.gaps.some(gap => gap.en.includes(`${km2} km²`)), row.areaId)
    assert.ok(row.gaps.some(gap => gap.it.includes(`${km2.replace('.', ',')} km²`)), row.areaId)
  }
})

test('the c. 1160 readings switch from the reader, say which reading the scene shows and restore from a shared link', () => {
  for (const [locale, path] of [['en', '/'], ['it', '/it/']]) {
    const eras = editions(locale)
    const era = eras.find(({ id }) => id === 'c1160')
    for (const [key, placeId] of [['narthex', 'basilica-di-san-marco'], ['batario', 'basilica-di-san-marco'], ['torcello', 'early-torcello']]) {
      const { value } = c1160Readings[key]
      const start = readState(`?era=c1160&place=${placeId}&view=3d&${key}=invalid`, eras, allPlaces)
      assert.equal(start[key] ?? '', '', key)
      const place = placeForEra(era, placeId, locale)
      const story = state => earlyStory(era, place, nearestObservation(place, era.year), state, locale, path)
      assert.match(story(start), new RegExp(`<select id="c1160-${key}" data-c1160-${key}>`))
      const url = stateURL({ ...start, [key]: value }, 'https://example.org' + path)
      assert.equal(url.searchParams.get(key), value)
      const reopen = readState(url.search, eras, allPlaces)
      assert.equal(reopen[key], value)
      assert.ok(story(reopen).includes(`value="${value}" selected>`))
      assert.match(story(reopen), locale === 'en' ? /The card text above describes the default reading/ : /descrive la lettura predefinita/)
      assert.equal(stateURL({ ...reopen, era: 'c1200' }, url).searchParams.has(key), false)
      const today = stateURL({ ...reopen, era: 'today', view: 'today', compareFrom: 'c1160', compareView: '3d' }, url)
      assert.equal(readState(today.search, eras, allPlaces)[key], value)
    }
  }
})

test('each c. 1160 reading leaves out or draws its sites in both views, the meshes and the relief', () => {
  const ids = ['ducal-basilica-west', 'torcello-campanile', 'torcello-santa-fosca']
  const filled = 'c1160-rio-batario-filled'
  for (const [state, absent, drawn] of [[{}, [], false], [{ narthex: 'absent' }, ['ducal-basilica-west'], false],
    [{ torcello: 'cathedral-only' }, ['torcello-campanile', 'torcello-santa-fosca'], false], [{ batario: 'filled' }, [], true]]) {
    const alternative = alternativeReading('c1160', state)
    const { features } = earlySiteFeatures('c1160', 'dorigo', alternative)
    const has = id => features.some(({ properties }) => properties.id === id)
    for (const id of ids) assert.equal(has(id), !absent.includes(id), `${alternative}: ${id}`)
    assert.equal(has(filled), drawn, alternative)
    for (const flat of [true, false]) {
      const shown = earlyStyle('c1160', { flat, arcades: alternative }).sources['early-sites'].data.features.map(({ properties }) => properties.id)
      for (const id of ids) assert.equal(shown.includes(id), !absent.includes(id), `${flat} ${alternative}: ${id}`)
    }
    const meshes = earlySceneLandmarks('c1160', features, 'dorigo', alternative).map(({ id }) => id)
    for (const id of ids) assert.equal(meshes.includes(id), !absent.includes(id), `meshes ${alternative}: ${id}`)
    const footprints = terraces('c1160', 'working', { reading: 'dorigo', arcades: alternative }).flatMap(({ footprints }) => footprints).length
    assert.equal(footprints, terraces('c1160', 'working').flatMap(({ footprints }) => footprints).length - absent.length, alternative)
  }
})

test('the campanile stands at its full height without its head, the towers whole on one ground, and no grade D on the detailed sites', () => {
  const campanile = sites.get('ducal-campanile').properties
  assert.equal(campanile.height, 60)
  assert.deepEqual(campanile.grades, { position: 'A', footprint: 'C', height: 'C', roof: 'N', appearance: 'C', date: 'B' })
  assert.equal(earlyRoofForm('c1160', 'ducal-campanile')?.form, 'none')
  assert.deepEqual(earlyDucalLandmarks('c1160').map(({ id }) => id), ['ducal-basilica', 'ducal-basilica-west'])
  assert.ok(!sites.has('ducal-campanile-base') && !sites.has('murano-santa-maria-early-church'))
  for (const id of ['torcello-campanile', 'torcello-santa-fosca']) assert.ok(earlyMeshSites('c1160').includes(id), id)
  const volume = featureFilter(/** @type {any} */ (earlyStyle('c1160').layers.find(({ id }) => id === 'early-site-volume')).filter)
  assert.ok(volume.filter({ zoom: 11 }, { type: 3, properties: sites.get('ducal-campanile').properties, geometry: [] }))
  for (const { properties } of sites.values()) {
    if (!['ducal-centre', 'torcello'].includes(properties.site)) continue
    for (const [attribute, grade] of Object.entries(properties.grades)) assert.notEqual(grade, 'D', `${properties.id} ${attribute}`)
  }
  const donato = earlySiteRecord('medieval-murano-donato-apse', 'c1160').properties
  assert.deepEqual([donato.grades.date, donato.grades.roof], ['B', 'C'])
  assert.equal(appearanceFor('c1160', 'medieval-murano-donato-apse').roof.value, 'roman-flanged-roof-tile')
  assert.match(donato.note.en, /September 1141/)
})

test('what must not appear at c. 1160', () => {
  const ids = [...sites.keys()]
  for (const pattern of [/arsenale/, /ziani/, /farsetti/, /loredan/, /rialto-boats/, /patriarch/, /columns/, /procuratie/, /malamocco-new|new-malamocco/,
    /santa-scolastica/, /san-secondo/, /san-giacomo-in-paludo/, /san-clemente/, /carita.*1200/]) {
    assert.ok(!ids.some(id => pattern.test(id)), String(pattern))
  }
  assert.ok(!earlySceneLandmarks('c1160', [...sites.values()]).some(({ id }) => /^ducal-campanile|ziani|gothic/.test(id)))
  assert.ok(!earlySiteFeatures('c1160', 'dorigo', '').features.some(({ properties }) => properties.id === 'c1160-rio-batario-filled'))
  for (const id of ids.filter(id => /-early-church$/.test(id))) {
    const { roof } = appearanceFor('c1160', id)
    assert.notEqual(roof.value, 'clay-roof-tile', id)
  }
  assert.equal(sites.get('santa-ternita-early-church').properties.kind, 'locator')
  assert.equal(sites.get('san-matteo-di-rialto-early-church').properties.kind, 'building')
})
