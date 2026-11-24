import assert from 'node:assert/strict'
import test from 'node:test'
import { featureFilter, validateStyleMin } from '@maplibre/maplibre-gl-style-spec'
import { allPlaces, editions, nearestObservation, placeForEra } from '../src/catalog.js'
import { earlyArcadeLandmarks } from '../src/early-arcades.js'
import { earlyFeatureCard, earlyReview, earlyStory } from '../src/early-reader.js'
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'
import { earlyStyle } from '../src/early-style.js'
import { finishLandmarkMesh } from '../src/engraving.js'
import { arcadeReading, arcadeView, farsetti, loredan, timberHouse } from '../src/grand-canal-arcades.js'
import { appearanceFor, periodMaterials } from '../src/period-materials.js'
import { reviewCamera } from '../src/review-cameras.js'
import { defaultChurchReading, readState, stateURL } from '../src/state.js'

const siteIds = [farsetti, loredan, timberHouse]
const approach = 'grand-canal-arcades'
const cameraValue = '12.33386,45.43648,18.00,57.0,148.0'
const laterLandmarks = ['medieval-ca-da-mosto', 'medieval-ca-palmieri-pesaro', 'medieval-ca-palmieri-towers',
  'medieval-san-gregorio-canal-house', 'medieval-san-gregorio-low-house']

test('the bilingual Rialto control and saved camera retain the chosen c. 1200 reading', () => {
  for (const [locale, path, cameraLabel, defaultLabel, alternativeLabel] of [
    ['en', '/', 'Canal view', 'Ca’ Farsetti and a timber house', 'Include the Ca’ Loredan hypothesis'],
    ['it', '/it/', 'Vista dal canale', 'Ca’ Farsetti e una casa in legno', 'Includi l’ipotesi di Ca’ Loredan'],
  ]) {
    const eras = editions(locale)
    const era = eras.find(item => item.id === 'c1200')
    const start = readState('?era=c1200&place=ponte-di-rialto&view=flat&arcades=invalid', eras, allPlaces)
    const place = placeForEra(era, start.place, locale)
    const story = state => earlyStory(era, place, nearestObservation(place, era.year), state, locale, path)
    const camera = reviewCamera(place, approach)
    assert.deepEqual(camera, arcadeView.camera)
    assert.equal(start.arcades, '')
    assert.match(story(start), /<select id="arcade-reading" data-arcade-reading>/)
    assert.ok(story(start).includes(`<button class="notes" data-approach="${approach}">${cameraLabel}</button>`))
    assert.ok(story(start).includes(`value="" selected>${defaultLabel}`))
    assert.ok(story(start).includes(`value="${arcadeReading}">${alternativeLabel}`))
    assert.ok(!story(start).includes(`data-review-feature="${loredan}"`))
    assert.doesNotMatch(story({ ...start, terrainReference: true }), /data-arcade-reading/)
    assert.doesNotMatch(earlyReview(era, start, locale), new RegExp(`value="${loredan}"`))

    const url = stateURL({ ...start, view: '3d', camera, arcades: arcadeReading }, 'https://example.org' + path)
    const reopen = readState(url.search, eras, allPlaces)
    assert.equal(url.pathname, path)
    assert.equal(url.searchParams.get('cam'), cameraValue)
    assert.deepEqual(reopen.camera, camera)
    assert.equal(reopen.arcades, arcadeReading)
    assert.equal(reopen.reading, defaultChurchReading)
    assert.ok(story(reopen).includes(`value="${arcadeReading}" selected>${alternativeLabel}`))
    assert.ok(story(reopen).includes(`data-review-feature="${loredan}"`))
    assert.ok(earlyReview(era, reopen, locale, loredan).includes(`value="${loredan}" selected`))

    const late = stateURL({ ...reopen, era: 'c1346' }, url)
    assert.equal(late.searchParams.has('arcades'), false)
    assert.equal(late.searchParams.get('cam'), cameraValue)
    const laterEra = eras.find(item => item.id === 'c1346')
    const laterPlace = placeForEra(laterEra, start.place, locale)
    assert.doesNotMatch(earlyStory(laterEra, laterPlace, nearestObservation(laterPlace, laterEra.year),
      readState(late.search, eras, allPlaces), locale, path), /data-arcade-reading/)

    const today = stateURL({ ...reopen, era: 'today', view: 'today', compareFrom: 'c1200', compareView: '3d' }, url)
    assert.equal(readState(today.search, eras, allPlaces).arcades, arcadeReading)
    for (const reading of ['cattaneo', 'forlati', 'dorigo', 'herzner']) {
      const church = readState(`?era=c840&reading=${reading}&arcades=${arcadeReading}`, eras, allPlaces)
      assert.deepEqual([church.reading, church.arcades], [reading, ''])
    }
  }
})

test('both map views and the landmark meshes apply the same optional frontage', () => {
  for (const arcades of ['', arcadeReading]) {
    const expected = arcades ? siteIds : [farsetti, timberHouse]
    const models = earlyArcadeLandmarks('c1200', arcades)
    assert.deepEqual(models.map(({ id }) => id), expected)
    for (const flat of [false, true]) {
      const style = earlyStyle('c1200', { flat, arcades })
      assert.deepEqual(validateStyleMin(style), [])
      const { features } = style.sources['early-sites'].data
      assert.deepEqual(features.map(({ properties }) => properties.id).filter(id => siteIds.includes(id)), expected)
      assert.ok(laterLandmarks.every(id => !features.some(f => f.properties.id === id)))
      const fill = style.layers.find(layer => layer.id === 'early-site')
      for (const id of expected) {
        const { properties } = features.find(feature => feature.properties.id === id)
        assert.ok(featureFilter(fill.filter).filter({ zoom: 18 }, { type: 3, properties }))
        assert.equal(properties.roof_grade, appearanceFor('c1200', id).roof.grade)
        if (!flat) {
          const volume = style.layers.find(layer => layer.id === 'early-site-volume')
          assert.ok(!featureFilter(volume.filter).filter({ zoom: 18 }, { type: 3, properties }))
        }
      }
    }
    for (const model of models) {
      const { id } = model
      assert.ok(model.pickable)
      const { wall, roof, trim } = appearanceFor('c1200', id)
      for (const overview of [false, true]) {
        const meshes = model.build(overview).children
        const byName = new Map(meshes.map(mesh => [mesh.material.name, mesh]))
        assert.equal(byName.has('landmark-trim'), !overview && id !== timberHouse)
        assert.ok(byName.has('landmark-roof'))
        for (const mesh of meshes) {
          finishLandmarkMesh(mesh, 'c1200', id)
          const finish = {
            'landmark-wood': wall.value, 'landmark-brick': wall.value,
            'landmark-roof': roof.value, 'landmark-trim': trim.value,
          }[mesh.material.name]
          if (finish) assert.equal('#' + mesh.material.color.getHexString(), periodMaterials[finish].baseColor)
          assert.ok(mesh.geometry.getAttribute('position').array.every(Number.isFinite))
          mesh.material.dispose()
          mesh.geometry.dispose()
        }
      }
    }
  }
  assert.ok(earlySiteFeatures('c1200').features.some(f => f.properties.id === loredan))
  assert.ok(earlySiteRecord(loredan, 'c1200'))
  assert.deepEqual(earlyArcadeLandmarks('c1346', arcadeReading), [])
  assert.ok(laterLandmarks.every(id => earlySiteFeatures('c1346').features.some(f => f.properties.id === id)))
  assert.deepEqual(earlyStyle('c1346', { arcades: arcadeReading }), earlyStyle('c1346'))
})

test('bilingual evidence cards distinguish restoration records from the model grades', () => {
  for (const locale of ['en', 'it']) {
    const first = earlyFeatureCard(farsetti, 'c1200', defaultChurchReading, locale)
    const second = earlyFeatureCard(loredan, 'c1200', defaultChurchReading, locale, arcadeReading)
    const timber = earlyFeatureCard(timberHouse, 'c1200', defaultChurchReading, locale)
    assert.match(first, /1147/)
    assert.match(first, /2 \+ 5 \+ 2/)
    assert.match(first, /4 \+ 8 \+ 4/)
    assert.match(first, /2018/)
    assert.match(first, /1930/)
    assert.match(first, locale === 'it' ? /scheda della fotografia riporta la licenza/ : /File licence and credit/)
    assert.match(first, locale === 'it' ? /Trascrizione moderna con licenza CC BY-NC-SA/ : /Modern transcription CC BY-NC-SA/)
    assert.match(second, locale === 'it' ? /tavola di Moro del 1866 documentano/ : /Moro’s 1866 plate record/)
    assert.match(second, /18 \+ 33 \+ 18/)
    assert.match(second, /1866/)
    assert.match(second, locale === 'it' ? /potrebbero essere posteriori/ : /may postdate/)
    for (const card of [first, second]) {
      assert.match(card, locale === 'it' ? /Materiale ignoto · D · Segnaposto/ : /Unknown material · D · Placeholder/)
      assert.match(card, locale === 'it' ? /Arcata veneto-bizantina · C/ : /Veneto-Byzantine arcade · C/)
      assert.doesNotMatch(card, /Clay roof tiles|Coppi in cotto/)
    }
    assert.match(timber, locale === 'it' ? /Scandole di legno · C/ : /Wood shingles · C/)
    assert.doesNotMatch(earlyFeatureCard(loredan, 'c1200', defaultChurchReading, locale), /1866/)
  }
  for (const id of siteIds) {
    const record = earlySiteRecord(id, 'c1200', defaultChurchReading, arcadeReading)
    assert.ok(record.properties.sourceIds.every(key => record.sources[key]?.url))
    assert.deepEqual(Object.values(record.properties.grades), ['C', 'C', 'C', id === timberHouse ? 'C' : 'D', 'C', 'C'])
  }
})
