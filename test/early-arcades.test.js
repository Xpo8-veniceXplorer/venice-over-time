import assert from 'node:assert/strict'
import test from 'node:test'
import { featureFilter, validateStyleMin } from '@maplibre/maplibre-gl-style-spec'
import { Raycaster, Vector3 } from 'three'
import { caDaMosto } from '../src/ca-da-mosto.js'
import { allPlaces, editions, nearestObservation, placeForEra } from '../src/catalog.js'
import { earlyArcadeLandmarks } from '../src/early-arcades.js'
import { earlyFeatureCard, earlyReview, earlyStory } from '../src/early-reader.js'
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'
import { earlySceneLandmarks } from '../src/early-reconstruction.js'
import { earlyStyle } from '../src/early-style.js'
import { finishLandmarkMesh } from '../src/engraving.js'
import { arcadeReading, arcadeView, farsetti, loredan, timberHouse } from '../src/grand-canal-arcades.js'
import { appearanceFieldsFor, appearanceFor, periodMaterials } from '../src/period-materials.js'
import { reviewCamera } from '../src/review-cameras.js'
import { defaultChurchReading, readState, stateURL } from '../src/state.js'

const siteIds = [farsetti, loredan, timberHouse]
const approach = 'grand-canal-arcades'
const cameraValue = '12.33386,45.43648,18.00,57.0,148.0'
const laterLandmarks = [caDaMosto, 'medieval-ca-palmieri-pesaro', 'medieval-ca-palmieri-towers',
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
  assert.deepEqual(earlyArcadeLandmarks('c1346', arcadeReading).map(model => model.id), [caDaMosto])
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

test('Ca’ da Mosto uses the measured core and the same site in both c. 1346 views', () => {
  for (const era of ['c1200', '1500', '1913']) {
    assert.equal(earlySiteRecord(caDaMosto, era), undefined)
    assert.deepEqual(appearanceFieldsFor(era, caDaMosto), [])
  }

  const features = earlySiteFeatures('c1346').features
  const model = earlySceneLandmarks('c1346', features).find(({ id }) => id === caDaMosto)
  assert.ok(model.pickable)
  assert.deepEqual(model.coordinate, [12.335873, 45.439648])
  const { geometry, properties } = features.find(f => f.properties.id === caDaMosto)
  const [a, b, c] = geometry.coordinates[0]
  const distance = (p, q) => Math.hypot((p[0] - q[0]) * 78023, (p[1] - q[1]) * 111195)
  assert.ok(Math.abs(distance(a, b) - 16.69) < 0.03)
  assert.ok(Math.abs(distance(b, c) - 10.43) < 0.03)
  assert.equal(properties.roof_grade, 'D')
  for (const flat of [false, true]) {
    const style = earlyStyle('c1346', { flat })
    assert.deepEqual(validateStyleMin(style), [])
    const shown = style.sources['early-sites'].data.features.find(f => f.properties.id === caDaMosto)
    assert.deepEqual(shown.geometry, geometry)
    assert.equal(shown.properties.wall_colour, '#ac7054')
    if (flat) continue
    const filter = style.layers.find(layer => layer.id === 'early-site-volume').filter
    assert.ok(!featureFilter(filter).filter({ zoom: 18 }, { type: 3, properties: shown.properties }))
  }
  for (const locale of ['en', 'it']) {
    const card = earlyFeatureCard(caDaMosto, 'c1346', undefined, locale)
    assert.match(card, /48 × 30/)
    assert.match(card, /1 \+ 7 \+ 1/)
    assert.match(card, /Scattolin/)
    assert.match(card, /50102/)
    assert.match(card, /Palazzo_Ca%27_da_Mosto/)
    assert.match(card, locale === 'en' ? /two replaced portico capitals/ : /sostituzione di due capitelli/)
  }
})

test('Ca’ da Mosto generates five lower bays, nine upper openings and graded finishes', () => {
  const [model] = earlyArcadeLandmarks('c1346')
  const { trim, wall, roof } = appearanceFor('c1346', caDaMosto)
  assert.deepEqual([wall.value, trim.value, roof.value], ['altinella-brick', 'marble', 'unspecified'])
  assert.deepEqual([wall.grade, trim.grade, roof.grade], ['C', 'C', 'D'])

  for (const overview of [false, true]) {
    const group = model.build(overview)
    group.updateMatrixWorld(true)
    const parts = Object.fromEntries(group.children.map(mesh => {
      finishLandmarkMesh(mesh, 'c1346', caDaMosto)
      return [mesh.material.name, mesh]
    }))
    const finishes = overview ? { brick: wall, roof } : { brick: wall, roof, trim }
    for (const [name, finish] of Object.entries(finishes)) {
      const mesh = parts['landmark-' + name]
      assert.equal('#' + mesh.material.color.getHexString(), periodMaterials[finish.value].baseColor)
      assert.equal(mesh.material.roughness, periodMaterials[finish.value].roughness)
    }

    const ray = new Raycaster()
    for (const [x, y] of [[0.2, 5], [0.2, 1.5], [8.1, 1.5]]) {
      ray.set(new Vector3(x, y, 20), new Vector3(0, 0, -1))
      const hits = ray.intersectObjects(group.children)
      const nearest = hits.filter(hit => hit.distance <= hits[0].distance + 0.005)
      assert.deepEqual([...new Set(nearest.map(hit => hit.object.material.name))], ['landmark-roof'])
    }
    const across = new Vector3(0, 1, 0)
    const hit = (x, z) => {
      ray.set(new Vector3(x, -1, z), across)
      return ray.intersectObjects(group.children)[0]?.object.material.name
    }
    if (!overview) {
      // Count connected runs of recessed openings against the wall and its supports.
      const openings = z => {
        const runs = []
        for (let i = -105; i <= 105; i += 1) {
          if (hit(i * 0.08, z) !== 'landmark-ink') continue
          if (runs.at(-1)?.at(-1) === i - 1) runs.at(-1).push(i)
          else runs.push([i])
        }
        return runs
      }
      const portico = openings(2.2)
      assert.equal(portico.length, 5)
      assert.ok(portico.every((bay, index) => index === 2 || bay.length < portico[2].length))
      assert.equal(hit(0, 4), 'landmark-ink')
      const loggia = openings(7.3)
      assert.equal(loggia.length, 9)
      assert.equal(hit(-4.8, 7.3), 'landmark-brick')
      assert.equal(hit(4.8, 7.3), 'landmark-brick')
      assert.equal(hit(0, 9.7), 'landmark-trim')
      assert.equal(hit(0.2, 9.7), 'landmark-brick')
      assert.equal(hit(0, 10.2), undefined)
    }
    for (const mesh of group.children) {
      mesh.material.dispose()
      mesh.geometry.dispose()
    }
  }
})
