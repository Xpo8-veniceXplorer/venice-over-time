import test from 'node:test'
import assert from 'node:assert/strict'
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
