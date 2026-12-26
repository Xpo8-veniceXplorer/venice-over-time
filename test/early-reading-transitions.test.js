import assert from 'node:assert/strict'
import test from 'node:test'
import { allPlaces, editions, placesForEra } from '../src/catalog.js'
import {
  alternativeReading, arrivalPlace, chooseHarbour, chooseTorcello, harbourReading, harbourReadings, readState, restoreChoices,
  savedChoices, stateURL,
} from '../src/state.js'

const eras = editions('en')
const read = search => readState(search, eras, allPlaces)
const link = state => stateURL(state, 'https://example.org/')
/** Return to a history entry: its link and the choices saved with it. */
const reopen = state => restoreChoices(read(link(state).search), structuredClone(savedChoices(state)))

test('each harbour edition keeps its choice while the other changes, and a link carries only its own', () => {
  const { c540, c700 } = harbourReadings
  let harbour = chooseHarbour('c540', '', c540)
  harbour = chooseHarbour('c700', harbour, c700)
  const start = restoreChoices(read('?era=c700&place=early-torcello&view=3d'), null)
  for (const [era, value] of Object.entries(harbourReadings)) {
    const state = reopen({ ...start, era, harbour })
    assert.equal(link(state).searchParams.get('harbour'), value)
    assert.equal(alternativeReading(era, state), value)
    assert.equal(state.harbour, harbour)
  }
  const cleared = chooseHarbour('c700', harbour, '')
  assert.equal(harbourReading('c540', cleared), c540)
  assert.equal(harbourReading('c700', cleared), '')
  assert.equal(read(`?era=c540&harbour=${harbour}`).harbour, '')
})

test('the cathedral alone at c. 1160 and Santa Fosca at c. 1100 keep separate choices', () => {
  const start = restoreChoices(read('?era=c1160&place=early-torcello&view=3d&fosca=later'), null)
  const alone = reopen({ ...start, ...chooseTorcello('cathedral-only', start.fosca) })
  assert.deepEqual([alone.torcello, alone.fosca], ['cathedral-only', 'later'])
  assert.equal(link(alone).searchParams.has('fosca'), false)
  assert.equal(alternativeReading('c1160', alone), 'torcello-campanile,torcello-santa-fosca')
  for (const fosca of ['later', '']) {
    const earlier = reopen({ ...alone, era: 'c1100', fosca })
    assert.equal(link(earlier).searchParams.get('fosca'), fosca || null)
    assert.equal(link(earlier).searchParams.has('torcello'), false)
    const back = reopen({ ...earlier, era: 'c1160' })
    assert.deepEqual([back.torcello, back.fosca], ['cathedral-only', fosca])
  }
  assert.deepEqual(chooseTorcello('later', ''), { torcello: '', fosca: 'later' })
  assert.deepEqual(chooseTorcello('', 'later'), { torcello: '', fosca: '' })
})

test('Back restores choices the link leaves out and lets the link decide the rest', () => {
  const saved = { water: 'high', reading: 'forlati', houses: 'timber-houses', settlement: 'hidden' }
  const later = restoreChoices(read('?era=1500&view=3d'), saved)
  assert.deepEqual([later.water, later.reading, later.houses, later.settlement], ['high', 'forlati', 'timber-houses', 'hidden'])
  for (const key of ['water', 'reading', 'houses', 'settlement']) assert.equal(link(later).searchParams.has(key), false, key)
  const shown = restoreChoices(read('?era=c540&view=3d&water=low'), saved)
  assert.deepEqual([shown.water, shown.reading, shown.houses], ['low', 'dorigo', ''])
  const compared = restoreChoices(read('?era=today&view=today&from=c540&place=early-torcello'), saved)
  assert.deepEqual([compared.water, compared.houses], ['working', ''])
})

test('a chosen place returns with its edition unless another is chosen', () => {
  const early = placesForEra('c540', 'en'), later = placesForEra('1500', 'en')
  const chosen = 'early-torcello'
  assert.ok(early.some(({ id }) => id === chosen) && !later.some(({ id }) => id === chosen))
  const start = restoreChoices(read(`?era=c540&place=${chosen}&view=3d`), null)
  const nearest = () => later[0]
  const away = reopen({ ...start, era: '1500', ...arrivalPlace(start, later, nearest) })
  assert.deepEqual([away.place, away.chosenPlace], [later[0].id, chosen])
  assert.equal(link(away).searchParams.get('place'), later[0].id)
  assert.ok(!link(away).href.includes(chosen))
  assert.deepEqual(arrivalPlace(away, later, nearest), { place: later[0].id, chosenPlace: chosen })
  assert.deepEqual(arrivalPlace(away, early, () => early[0]), { place: chosen, chosenPlace: '' })
  // Choosing a place clears the kept one.
  const other = early.find(({ id }) => id !== chosen)
  assert.equal(arrivalPlace({ place: other.id, chosenPlace: '' }, early, nearest).place, other.id)
})
