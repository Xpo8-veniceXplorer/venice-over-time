import test from 'node:test'
import assert from 'node:assert/strict'
import { plannedReviewRecords } from '../scripts/review-cameras.mjs'
import { allPlaces, editions, legacyEditions, placesForEra } from '../src/catalog.js'
import { earlyCoverageRows } from '../src/early-editions.js'
import { districtCamera } from '../src/review-cameras.js'
import { churchReadings, readState, stateURL } from '../src/state.js'

const records = plannedReviewRecords()
const early = records.filter(row => row.eraId)
const photos = early.flatMap(row => row.photos)

test('gallery adds the 30 early coverage rows and retains the 307 legacy photos', () => {
  assert.equal(early.length, 30)
  assert.deepEqual(early.map(row => [row.area,row.eraId]), earlyCoverageRows.map(row => [row.areaId,row.eraId]))
  const legacy = records.filter(row => !row.eraId).flatMap(row => row.photos)
  assert.equal(legacy.length, 307)
  assert.deepEqual(new Set(legacy.map(photo => photo.eraId)), new Set(legacyEditions('en').map(era => era.id)))
  assert.equal(new Set(records.flatMap(row => row.photos.map(photo => photo.file))).size, legacy.length + photos.length)
  assert.deepEqual(early.map(row => row.state), earlyCoverageRows.map(row => row.review.archaeology.status))
})

test('early overview and boundary cameras reopen within the active edition and repeat by area', () => {
  const cameras = new Map()
  for (const row of early) {
    for (const approach of ['overview','boundary']) {
      const photo = row.photos.find(photo => photo.approach === approach)
      const key = row.area + '/' + approach
      if (cameras.has(key)) assert.deepEqual(photo.camera, cameras.get(key), key)
      else cameras.set(key, photo.camera)
      if (['cannaregio','castello','dorsoduro','san-marco','san-polo','santa-croce','giudecca'].includes(row.area))
        assert.deepEqual(photo.camera, districtCamera(row.area, approach))
    }
  }
  for (const photo of photos) {
    assert.ok(placesForEra(photo.eraId).some(place => place.id === photo.place), photo.file)
    const url = stateURL({era:photo.eraId, place:photo.place, view:'3d', camera:photo.camera,
      water:photo.water, reading:photo.reading}, 'https://example.org/')
    const state = readState(url.search, editions('en'), allPlaces)
    assert.deepEqual(state.camera, photo.camera, photo.file)
    assert.equal(state.era, photo.eraId, photo.file)
    assert.equal(state.place, photo.place, photo.file)
    assert.equal(state.water, photo.water, photo.file)
    assert.equal(state.reading, photo.reading, photo.file)
  }
})

test('Altinum, Torcello and the ducal basin keep one camera across their comparison dates', () => {
  for (const [approach, eraIds] of [
    ['altinum', ['421','c540']],
    ['torcello', ['421','c540','c700','c840','c1200','c1346']],
    ['ducal', ['c700','c840','c1200','c1346']],
  ]) {
    const matching = photos.filter(photo => photo.approach.split(' ')[0] === approach)
    assert.deepEqual([...new Set(matching.map(photo => photo.eraId))], eraIds)
    for (const photo of matching) assert.deepEqual(photo.camera, matching[0].camera, photo.file)
  }
  const readings = photos.filter(photo => photo.approach.startsWith('ducal ') && photo.eraId === 'c840')
  assert.deepEqual(readings.map(photo => photo.reading), churchReadings)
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
