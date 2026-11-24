import test from 'node:test'
import assert from 'node:assert/strict'
import { plannedReviewRecords } from '../scripts/review-cameras.mjs'
import { allPlaces, editions, legacyEditions, placesForEra } from '../src/catalog.js'
import { coverageRows } from '../src/city-evidence.js'
import { earlyCoverageRows } from '../src/early-editions.js'
import { districtCamera } from '../src/review-cameras.js'
import { churchReadings, defaultChurchReading, readState, stateURL } from '../src/state.js'

const records = plannedReviewRecords()
const early = records.filter(row => row.eraId)
const photos = early.flatMap(row => row.photos)

test('gallery adds the 30 early coverage rows and retains the 307 legacy photos', () => {
  assert.equal(early.length, 30)
  assert.deepEqual(early.map(row => [row.area,row.eraId]), earlyCoverageRows.map(row => [row.areaId,row.eraId]))
  const legacyRows = records.filter(row => !row.eraId)
  const legacy = legacyRows.flatMap(row => row.photos)
  const districts = legacyRows.filter(row => row.area)
  assert.equal(districts.length, 56)
  assert.deepEqual(districts.map(row => [row.area,row.photos[0].eraId]), coverageRows.map(row => [row.areaId,row.eraId]))
  assert.equal(legacy.length, 307)
  assert.equal(legacy.length + photos.length, 390)
  assert.deepEqual(new Set(legacy.map(photo => photo.eraId)), new Set(legacyEditions('en').map(era => era.id)))
  assert.equal(new Set(records.flatMap(row => row.photos.map(photo => photo.file))).size, legacy.length + photos.length)
  assert.deepEqual(early.map(row => row.state), earlyCoverageRows.map(row => row.review.independent.status))
})

test('early overview and boundary cameras repeat by area', () => {
  const cameras = new Map()
  for (const row of early) {
    for (const approach of ['overview','boundary']) {
      const photo = row.photos.find(photo => photo.approach === approach)
      const scope = photo.area ? '/area' : row.eraId === '421' && row.area === 'northern-lagoon' && approach === 'overview' ? '/421' : ''
      const key = row.area + '/' + approach + scope
      if (cameras.has(key)) assert.deepEqual(photo.camera, cameras.get(key), key)
      else cameras.set(key, photo.camera)
      if (['cannaregio','castello','dorsoduro','san-marco','san-polo','santa-croce','giudecca'].includes(row.area))
        assert.deepEqual(photo.camera, districtCamera(row.area, approach))
    }
  }
})

test('every gallery link reopens its dated camera and active place', () => {
  for (const photo of records.flatMap(row => row.photos)) {
    if (photo.area) assert.deepEqual([photo.area, photo.place], ['lido-mainland-edge', ''])
    else assert.ok(placesForEra(photo.eraId).some(place => place.id === photo.place), photo.file)
    const url = stateURL({era:photo.eraId, place:photo.place, area:photo.area, view:'3d', camera:photo.camera,
      inspection:photo.trace ? 'tracings' : '', trace:photo.trace, water:photo.water, reading:photo.reading}, 'https://example.org/')
    const state = readState(url.search, editions('en'), allPlaces)
    const savedCenter = photo.camera.center.map(coordinate => Number(coordinate.toFixed(5)))
    assert.deepEqual(state.camera, {...photo.camera, center:savedCenter}, photo.file)
    assert.equal(state.era, photo.eraId, photo.file)
    assert.equal(state.place, photo.place, photo.file)
    assert.equal(state.area, photo.area ?? '', photo.file)
    assert.equal(state.view, '3d', photo.file)
    assert.equal(state.trace, photo.trace ?? '', photo.file)
    if (photo.water) {
      assert.equal(state.water, photo.water, photo.file)
      assert.equal(state.reading, photo.reading, photo.file)
    }
  }
})

test('Altinum, Torcello and the ducal basin keep one camera across their comparison dates', () => {
  for (const [approach, eraIds] of [
    ['altinum', ['421','c540','c700','c840']],
    ['torcello port', ['c700','c840']],
    ['ammiana', ['c700','c840']],
    ['torcello', ['421','c540','c700','c840','c1200','c1346']],
    ['ducal', ['c700','c840','c1200','c1346']],
  ]) {
    const matching = photos.filter(photo => photo.approach === approach || (approach === 'ducal' && photo.approach.startsWith('ducal ')))
    assert.deepEqual([...new Set(matching.map(photo => photo.eraId))], eraIds)
    for (const photo of matching) assert.deepEqual(photo.camera, matching[0].camera, photo.file)
  }
  const readings = photos.filter(photo => photo.approach.startsWith('ducal ') && photo.eraId === 'c840')
  assert.deepEqual(readings.map(photo => photo.reading), churchReadings)
  for (const photo of photos.filter(photo => photo.eraId === 'c840' && !readings.includes(photo)))
    assert.equal(photo.reading, defaultChurchReading, photo.file)
})

test('northern review frames follow the published sites and describe the dated evidence', () => {
  for (const row of early.filter(row => row.area === 'northern-lagoon')) {
    const [boundary, altinum, torcello] = ['boundary', 'altinum', 'torcello'].map(approach =>
      row.photos.find(photo => photo.approach === approach))
    const places = placesForEra(row.eraId)
    assert.equal(boundary.place, 'early-ammiana')
    assert.deepEqual(boundary.camera.center, places.find(place => place.id === boundary.place).coordinate)
    if (altinum && ['421', 'c540'].includes(row.eraId)) {
      assert.equal(altinum.camera.pitch, 0)
      assert.match(altinum.caption, /Seven overview markers.*approximately/)
      assert.match(altinum.caption, row.eraId === '421' ? /possible episcopal church/ : /excavated dimensions.*Campo Rialto/)
      assert.doesNotMatch(altinum.caption, /height|roof|elevation/)
      assert.deepEqual(torcello.camera.center, places.find(place => place.id === torcello.place).coordinate)
    }
    if (row.eraId === 'c700' || row.eraId === 'c840') {
      assert.equal(altinum?.place, 'early-altinum')
      assert.match(altinum.caption, row.eraId === 'c700' ? /former episcopal hall/ : /geographic pin/)
      assert.match(torcello.caption, /church floor.*baptistery/)
      const port = row.photos.find(photo => photo.approach === 'torcello port')
      assert.equal(port?.place, 'early-torcello')
      assert.match(port.caption, row.eraId === 'c700' ? /quay and housing find locations/ : /house floor.*hearth/)
      assert.equal(row.photos.find(photo => photo.approach === 'ammiana')?.place, 'early-ammiana')
    }
  }
})

test('the 421 marsh comparison distinguishes the foundation tradition from water uncertainty', () => {
  const { era, photos } = early.find(row => row.area === 'rivoalto' && row.eraId === '421')
  assert.match(era, /legendary/)
  const overview = photos.find(photo => photo.approach === 'overview')
  for (const photo of photos.filter(photo => photo.water !== 'working')) {
    assert.deepEqual(photo.camera, overview.camera)
    assert.match(photo.caption, /later chronicles.*uncertain marsh/)
  }
  assert.deepEqual(new Set(photos.map(photo => photo.water)), new Set(['working','low','high']))
  assert.match(overview.caption, /low and high water models/)
})

test('Lido journeys through c. 840 select an area and preserve explicitly linked places', () => {
  const journeys = photos.filter(photo => photo.area === 'lido-mainland-edge')
  assert.deepEqual([...new Set(journeys.map(photo => photo.eraId))], ['421', 'c540', 'c700', 'c840'])
  assert.equal(journeys.length, 8)
  for (const photo of journeys) {
    const { eraId:era, area, place, camera } = photo
    for (const water of ['low', 'working', 'high']) {
      const url = stateURL({ era, area, place, camera, view:'3d', water }, 'https://example.org/it/')
      assert.equal(url.searchParams.has('place'), false)
      const loaded = readState(url.search, editions('it'), allPlaces)
      assert.deepEqual([loaded.area, loaded.place, loaded.water], ['lido-mainland-edge', '', water])
    }
  }
  for (const [era, place] of [['421', 'piazza-san-marco'], ['c540', 'piazza-san-marco'],
    ['c700', 'early-olivolo'], ['c840', 'early-malamocco'], ['c840', 'early-fusina'], ['c840', 'early-sant-ilario']]) {
    const loaded = readState(`?era=${era}&area=lido-mainland-edge&place=${place}`, editions('en'), allPlaces)
    assert.deepEqual([loaded.area, loaded.place], ['', place])
  }
  const later = readState('?era=c1200&area=lido-mainland-edge', editions('en'), allPlaces)
  assert.equal(later.area, '')
})
