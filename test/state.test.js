import test from 'node:test'
import assert from 'node:assert/strict'
import { allPlaces, earlyEditionIds, editions } from '../src/catalog.js'
import { readState, stateURL } from '../src/state.js'
const eras = [
  { id: '1500', year: 1500, mode: 'print' },
  { id: '1729', year: 1729, mode: 'survey' },
  { id: 'today', year: 2026, mode: 'today' },
]
const places = [{ id: 'ponte-di-rialto', coordinate: [12.3359, 45.438] }]
test('shared selection, divider, and tilted camera survive reopening', () => {
  const state = readState(
    '?era=1729&view=split&cam=12.336,45.439,15.25,60,304&split=27',
    eras,
    places,
  )
  assert.deepEqual(
    readState(stateURL(state, 'https://example.org/it/').search, eras, places),
    state,
  )
})
test('bad camera and unknown selections recover to Rialto', () => {
  const state = readState(
    '?era=bad&place=no&cam=NaN,0,50,120,0&split=broken',
    eras,
    places,
  )
  assert.equal(state.era, '1729')
  assert.equal(state.split, 52)
  assert.deepEqual(state.camera.center, places[0].coordinate)
})
test('the woodcut cannot open in split mode', () => {
  assert.equal(readState('?era=1500&view=split', eras, places).view, 'print')
})

test('a fresh visit starts over the 1500 reconstruction and dated legacy links keep their source', () => {
  const initial = readState('', eras, places)
  assert.equal(initial.era, '1500')
  assert.equal(initial.view, '3d')
  assert.equal(readState('?era=1500', eras, places).view, 'print')
  assert.equal(readState('?era=1729', eras, places).view, 'split')
  for (const { id } of eras) {
    const state = readState('?view=3d&era=' + id + '&cam=12.336,45.438,17,45,90', eras, places)
    assert.deepEqual(readState(stateURL(state, 'https://example.org/it/').search, eras, places), state)
  }
})

const en = editions('en')
const it = editions('it')
const altinumCamera = '12.395,45.537,10.75,40,-30'
const reopen = (state) => readState(stateURL(state, 'https://example.org/it/').search, it, allPlaces)

test('every early edition shares its flat and 3D views with a lagoon camera', () => {
  for (const id of earlyEditionIds) {
    for (const view of ['flat', '3d']) {
      const state = readState('?era=' + id + '&place=early-altinum&view=' + view + '&cam=' + altinumCamera, en, allPlaces)
      assert.equal(state.era, id)
      assert.equal(state.place, 'early-altinum')
      assert.equal(state.view, view)
      assert.deepEqual(state.camera, { center: [12.395, 45.537], zoom: 10.75, pitch: 40, bearing: 330 })
      assert.deepEqual(reopen(state), state)
    }
  }
})

test('all water levels and church readings survive a shared Today comparison and return', () => {
  for (const water of ['low', 'working', 'high']) {
    for (const reading of ['cattaneo', 'forlati', 'dorigo', 'herzner']) {
      const early = readState('?era=c840&place=early-altinum&cam=' + altinumCamera + '&water=' + water + '&reading=' + reading, en, allPlaces)
      assert.equal(early.view, '3d')
      assert.equal(early.water, water)
      assert.equal(early.reading, reading)
      assert.deepEqual(reopen(early), early)
      const today = { ...early, era: 'today', compareFrom: early.era }
      assert.deepEqual(reopen(today), today)
      assert.deepEqual(reopen({ ...today, view: 'today' }), { ...today, view: 'today' })
      assert.deepEqual(reopen({ ...today, era: today.compareFrom, compareFrom: '' }), early)
    }
  }
})

test('early flat evidence inspection survives sharing', () => {
  const state = readState('?era=c840&view=flat&inspect=footprint', en, allPlaces)
  assert.equal(state.inspection, 'footprint')
  assert.deepEqual(reopen(state), state)
  assert.equal(readState('?era=c840&view=flat&inspect=cadastre', en, allPlaces).inspection, '')
})

test('outlying place labels keep their selection and open at the lagoon edge without a camera', () => {
  const state = readState('?era=c840&place=early-cittanova', en, allPlaces)
  assert.equal(state.place, 'early-cittanova')
  assert.deepEqual(state.camera.center, [12.52, 45.56])
  assert.deepEqual(reopen(state), state)
})

test('invalid early options and cameras fall back to valid defaults', () => {
  const fallback = readState('?era=c840', en, allPlaces)
  assert.equal(fallback.water, 'working')
  assert.equal(fallback.reading, 'forlati')
  assert.equal(fallback.view, '3d')
  for (const camera of [
    '12.239,45.44,12,40,0', '12.521,45.44,12,40,0', '12.4,45.329,12,40,0', '12.4,45.561,12,40,0',
    '12.4,45.5,8.99,40,0', '12.4,45.5,18.01,40,0', '12.4,45.5,12,61,0', '12.4,45.5,12,40,',
  ]) {
    const state = readState('?era=c840&place=missing&view=split&from=c700&water=flood&reading=modern&cam=' + camera, en, allPlaces)
    assert.deepEqual(state, fallback)
  }
})

test('legacy links preserve their camera, edition and view across languages', () => {
  const fallback = readState('', en, allPlaces)
  assert.deepEqual([fallback.era, fallback.place, fallback.view], ['1500', 'ponte-di-rialto', '3d'])
  for (const era of en.filter(({ id }) => !earlyEditionIds.includes(id))) {
    const views = era.mode === 'survey' ? ['historic', 'split', 'today', '3d'] : [era.mode, '3d']
    for (const view of views) {
      const state = readState('?era=' + era.id + '&view=' + view + '&cam=12.345,45.434,15.75,42,315&split=52', en, allPlaces)
      assert.equal(state.view, view)
      assert.deepEqual(state.camera, { center: [12.345, 45.434], zoom: 15.75, pitch: 42, bearing: 315 })
      assert.deepEqual(reopen(state), state)
    }
  }
  const invalidComparison = readState('?era=today&view=3d&place=early-altinum&from=1500&water=high&reading=dorigo&cam=' + altinumCamera, en, allPlaces)
  assert.deepEqual(invalidComparison, readState('?era=today&view=3d', en, allPlaces))
})
