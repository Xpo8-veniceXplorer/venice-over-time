import assert from 'node:assert/strict'
import test from 'node:test'
import { allPlaces, editions, nearestObservation, placeForEra } from '../src/catalog.js'
import { earlyStory } from '../src/early-reader.js'
import { harbourReadings, readState, stateURL, torcelloHouseReading } from '../src/state.js'

const shown = {
  en: {
    c540: { default: 'No quay yet (Forti)', other: 'Early quay (2014 excavation matrix)' },
    c700: { default: 'Port warehouse (Forti)', other: 'Early timber house (2014 excavation matrix)' },
  },
  it: {
    c540: { default: 'Ancora nessuna banchina (Forti)', other: 'Banchina più antica (matrice di scavo del 2014)' },
    c700: { default: 'Magazzino portuale (Forti)', other: 'Casa lignea più antica (matrice di scavo del 2014)' },
  },
}
// The two reading parameters a link carries, or null where it has none.
const parameters = url => ['houses', 'harbour'].map(key => url.searchParams.get(key))

for (const locale of /** @type {const} */ (['en', 'it'])) test(`${locale}: a c. 540 link with both Torcello choices restores them, and a change of date drops what the new date does not offer`, () => {
  const eras = editions(locale)
  const restore = url => readState(url.search, eras, allPlaces)
  const card = state => {
    const era = eras.find(({ id }) => id === state.era)
    const place = placeForEra(state.era, state.place, locale)
    return earlyStory(era, place, nearestObservation(place, era.year), state, locale, '#')
  }
  const selected = (html, id) => {
    const select = html.match(new RegExp(`<select id="${id}"[\\s\\S]*?</select>`))
    return select && [...select[0].matchAll(/value="([^"]*)" selected/g)].map(([, value]) => value)
  }
  const says = (html, text) => assert.ok(html.includes(`${locale === 'it' ? 'La scena mostra' : 'The scene shows'}: ${text}.`), text)

  const start = readState('?era=c540&place=early-torcello&view=3d', eras, allPlaces)
  const link = stateURL({ ...start, houses: torcelloHouseReading, harbour: harbourReadings.c540 }, 'https://example.org/')
  assert.deepEqual(parameters(link), [torcelloHouseReading, harbourReadings.c540])
  const c540 = restore(link)
  let html = card(c540)
  assert.deepEqual(selected(html, 'torcello-houses'), [torcelloHouseReading])
  assert.deepEqual(selected(html, 'torcello-harbour'), [harbourReadings.c540])
  says(html, shown[locale].c540.other)

  // A date change keeps the state object and rewrites the current address, so both old choices are still present.
  const c700 = { ...c540, era: 'c700' }
  const moved = stateURL(c700, link.href)
  assert.deepEqual(parameters(moved), [null, null])
  for (const state of [c700, restore(moved)]) {
    html = card(state)
    assert.equal(selected(html, 'torcello-houses'), null)
    assert.deepEqual(selected(html, 'torcello-harbour'), [''])
    says(html, shown[locale].c700.default)
  }

  const chosen = stateURL({ ...c700, harbour: harbourReadings.c700 }, moved.href)
  assert.deepEqual(parameters(chosen), [null, harbourReadings.c700])
  html = card(restore(chosen))
  assert.deepEqual(selected(html, 'torcello-harbour'), [harbourReadings.c700])
  says(html, shown[locale].c700.other)

  const back = { ...restore(chosen), era: 'c540' }
  const returned = stateURL(back, chosen.href)
  assert.deepEqual(parameters(returned), [null, null])
  for (const state of [back, restore(returned)]) {
    html = card(state)
    assert.deepEqual(selected(html, 'torcello-houses'), [''])
    assert.deepEqual(selected(html, 'torcello-harbour'), [''])
    says(html, shown[locale].c540.default)
  }
})
