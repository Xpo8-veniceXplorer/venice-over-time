import test from 'node:test'
import assert from 'node:assert/strict'
import { plannedReviewRecords } from '../scripts/review-cameras.mjs'
import { allPlaces, editions, legacyEditions, placesForEra } from '../src/catalog.js'
import { coverageRows } from '../src/city-evidence.js'
import { earlyReviewRows } from '../src/early-review.js'
import { earlyWorkView } from '../src/early-work-views.js'
import { arcadeReading, arcadeView } from '../src/grand-canal-arcades.js'
import { frameCamera, lagoonBounds } from '../src/lagoon-coverage.js'
import { districtCamera } from '../src/review-cameras.js'
import { churchReadings, defaultChurchReading, readState, stateURL } from '../src/state.js'

const records = plannedReviewRecords()
const early = records.filter(row => row.eraId)
const photos = early.flatMap(row => row.photos)

test('gallery covers the 45 early area–editions and keeps all 573 later views', () => {
  assert.equal(early.length, 45)
  assert.deepEqual(early.map(row => [row.area,row.eraId]), earlyReviewRows.map(row => [row.areaId,row.eraId]))
  const legacyRows = records.filter(row => !row.eraId)
  const legacy = legacyRows.flatMap(row => row.photos)
  const districts = legacyRows.filter(row => row.area)
  assert.equal(districts.length, 108)
  assert.deepEqual(districts.map(row => [row.area,row.photos[0].eraId]), coverageRows.map(row => [row.areaId,row.eraId]))
  // The 45 island area–editions add an overview, a boundary crossing and a three-view landmark orbit each. c. 1600 adds
  // 64: three approaches to each of the 8 detailed sites, two views of each of its 7 city areas, five of each of its 5
  // island areas and its Piazza north frontage.
  assert.equal(legacy.length, 573)
  assert.equal(legacy.length + photos.length, 713)
  assert.deepEqual(new Set(legacy.map(photo => photo.eraId)), new Set(legacyEditions('en').map(era => era.id)))
  assert.equal(new Set(records.flatMap(row => row.photos.map(photo => photo.file))).size, legacy.length + photos.length)
  assert.deepEqual(early.map(row => row.state), earlyReviewRows.map(row => row.review.independent.status))
})

test('each early work scene uses the reader’s camera and place, including San Nicolò on the Lido', () => {
  const scenes = photos.filter(photo => photo.approach.startsWith('work '))
  assert.equal(scenes.length, 14)
  assert.equal(new Set(scenes.map(photo => photo.eraId + '/' + photo.place)).size, 14)
  for (const photo of scenes) {
    const work = earlyWorkView(photo.eraId, photo.place)
    assert.deepEqual(photo.camera, work.camera, photo.file)
    assert.equal(photo.water, 'working')
    assert.equal(photo.district, false)
    assert.equal(photo.area, undefined)
    assert.ok(photo.caption.includes(work.label.en))
  }
  const hall = photos.find(photo => photo.approach === 'hall foundations')
  assert.deepEqual([hall.eraId, hall.place, hall.camera.zoom], ['421', 'early-altinum', 18])
  assert.match(hall.caption, /interior is left open/)
})

test('early overview and boundary cameras repeat by area', () => {
  const cameras = new Map()
  for (const row of early) {
    for (const approach of ['overview','boundary']) {
      const photo = row.photos.find(photo => photo.approach === approach)
      const scope = photo.area ? '/area' : photo.frame ? '/frame' : ''
      const key = row.area + '/' + approach + scope
      if (cameras.has(key)) assert.deepEqual(photo.camera, cameras.get(key), key)
      else cameras.set(key, photo.camera)
      if (['cannaregio','castello','dorsoduro','san-marco','san-polo','santa-croce','giudecca'].includes(row.area))
        assert.deepEqual(photo.camera, districtCamera(row.area, approach))
    }
  }
})

test('the Lido views fit the map panel of the 1280 × 800 release gallery without a camera correction', () => {
  for (const row of early.filter(row => row.area === 'lido-mainland-edge')) {
    for (const { camera, file } of row.photos) {
      const fitted = frameCamera({ ...camera, width:1280, height:576 }, lagoonBounds)
      assert.deepEqual({ ...camera, ...fitted }, camera, file)
    }
  }
})

test('every gallery link reopens its dated camera and active place', () => {
  for (const photo of records.flatMap(row => row.photos)) {
    if (photo.area) assert.deepEqual([photo.area, photo.place], ['lido-mainland-edge', ''])
    else assert.ok(placesForEra(photo.eraId).some(place => place.id === photo.place), photo.file)
    const url = stateURL({era:photo.eraId, place:photo.place, area:photo.area, view:'3d', camera:photo.camera, frame:photo.frame,
      inspection:photo.trace ? 'tracings' : '', trace:photo.trace, water:photo.water, reading:photo.reading, arcades:photo.arcades}, 'https://example.org/')
    const state = readState(url.search, editions('en'), allPlaces)
    const savedCenter = photo.camera.center.map(coordinate => Number(coordinate.toFixed(5)))
    assert.deepEqual(state.camera, {...photo.camera, center:savedCenter}, photo.file)
    assert.equal(state.era, photo.eraId, photo.file)
    assert.equal(state.place, photo.place, photo.file)
    assert.equal(state.area, photo.area ?? '', photo.file)
    assert.equal(state.frame, photo.frame ?? '', photo.file)
    assert.equal(url.searchParams.has('cam'), !photo.frame, photo.file)
    assert.equal(state.view, '3d', photo.file)
    assert.equal(state.trace, photo.trace ?? '', photo.file)
    assert.equal(state.arcades, photo.arcades ?? '', photo.file)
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
    ['torcello', ['421','c540','c700','c840','c1000','c1050','c1100','c1120','c1160','c1200','c1346']],
    ['ducal', ['c700','c840','c1000','c1050','c1100','c1120','c1160','c1200','c1346']],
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
      assert.match(altinum.caption, /Traced outlines follow the registered 2007 aerial survey plan/)
      assert.match(altinum.caption, row.eraId === '421' ? /possible episcopal church/ : /excavated dimensions.*Ghiacciaia survey locality, east of Campo Rialto/)
      assert.doesNotMatch(altinum.caption, /height|roof|elevation/)
      assert.deepEqual(torcello.camera.center, places.find(place => place.id === torcello.place).coordinate)
    }
    if (row.eraId === 'c700' || row.eraId === 'c840') {
      assert.equal(altinum?.place, 'early-altinum')
      assert.match(altinum.caption, row.eraId === 'c700' ? /former episcopal hall/ : /geographic pin/)
      assert.match(torcello.caption, /church floor.*baptistery/)
      const port = row.photos.find(photo => photo.approach === 'torcello port')
      assert.equal(port?.place, 'early-torcello')
      assert.match(port.caption, row.eraId === 'c700' ? /stone quay and warehouse occupy Area 5000.*timber house replaces the warehouse/ : /Area 5000.*stripping and abandonment/)
      assert.equal(row.photos.find(photo => photo.approach === 'ammiana')?.place, 'early-ammiana')
    }
    if (row.eraId === 'c1000') {
      assert.equal(altinum, undefined)
      assert.match(torcello.caption, /before the cathedral rebuilding begun in 1008/)
    }
  }
})

test('the northern 421 overview can share a fitted frame or a navigated camera', () => {
  const overview = early.find(row => row.area === 'northern-lagoon' && row.eraId === '421')
    .photos.find(photo => photo.approach === 'overview')
  const base = 'https://example.org/it/'
  const fitted = stateURL({ ...overview, era:'421', view:'3d' }, base)
  assert.equal(fitted.searchParams.get('frame'), 'northern-lagoon')
  assert.equal(fitted.searchParams.get('cam'), null)
  const exact = { center:[12.46167,45.50336], zoom:13.2, pitch:22, bearing:0 }
  const shared = stateURL({ ...overview, era:'421', view:'3d', camera:exact }, base)
  const state = readState(shared.search, editions('it'), allPlaces)
  assert.deepEqual(state.camera, exact)
  assert.equal(state.frame, 'northern-lagoon')

  for (const [key, value] of [['era','c540'], ['place','early-ammiana']]) {
    const unrelated = new URL(shared)
    unrelated.searchParams.set(key, value)
    assert.equal(readState(unrelated.search, editions('it'), allPlaces).frame, '')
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

test('Lido journeys through c. 1160 select an area and preserve explicitly linked places', () => {
  const journeys = photos.filter(photo => photo.area === 'lido-mainland-edge')
  assert.deepEqual([...new Set(journeys.map(photo => photo.eraId))], ['421', 'c540', 'c700', 'c840', 'c1000', 'c1050', 'c1100', 'c1120', 'c1160'])
  assert.equal(journeys.length, 18)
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

test('the new San Marco comparison pairs preserve their cameras and saved readings', () => {
  const frames = records.flatMap(row => row.photos)
  const arcades = frames.filter(photo => photo.arcades !== undefined)
  assert.deepEqual(arcades.map(photo => photo.file), [
    'san-marco-c1200-grand-canal-arcades-default.jpg',
    'san-marco-c1200-grand-canal-arcades-possible-loredan.jpg',
  ])
  assert.deepEqual(arcades.map(photo => photo.arcades), ['', arcadeReading])
  assert.match(arcades[0].caption, /Ca’ Farsetti.*timber house/)
  assert.match(arcades[1].caption, /Ca’ Loredan.*may postdate/)
  const piazza = frames.filter(photo => photo.approach === 'Piazza north frontage')
  assert.deepEqual(piazza.map(photo => photo.file), ['san-marco-1500-piazza-north.jpg', 'san-marco-c1600-piazza-north.jpg', 'san-marco-c1729-piazza-north.jpg'])
  assert.match(piazza[0].caption, /medieval north arcade.*schematic/)
  assert.match(piazza[1].caption, /Renaissance Procuratie Vecchie.*1514–1538.*back to 1600/)
  assert.match(piazza[2].caption, /Renaissance Procuratie Vecchie.*Ughi/)
  for (const photo of [...arcades, ...piazza]) {
    const isArcade = photo.eraId === 'c1200'
    assert.deepEqual(photo.camera, isArcade ? arcadeView.camera : piazza[0].camera, photo.file)
    assert.equal(photo.place, isArcade ? 'ponte-di-rialto' : 'piazza-san-marco', photo.file)
    for (const locale of ['en', 'it']) {
      const url = stateURL({...photo, era:photo.eraId, view:'3d'}, locale === 'it' ? 'https://example.org/it/' : 'https://example.org/')
      assert.equal(url.searchParams.get('arcades'), photo.arcades || null, photo.file)
      const state = readState(url.search, editions(locale), allPlaces)
      assert.equal(state.arcades, photo.arcades ?? '', photo.file)
      assert.equal(state.place, photo.place, photo.file)
    }
  }
})
