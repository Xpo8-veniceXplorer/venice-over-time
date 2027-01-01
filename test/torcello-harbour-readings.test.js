import assert from 'node:assert/strict'
import test from 'node:test'
import { allPlaces, editions, nearestObservation, placeForEra } from '../src/catalog.js'
import { earlyFeatureCard, earlyReview, earlyStory } from '../src/early-reader.js'
import { earlySiteFeatures, earlySiteRecord, torcelloHouses, torcelloWarehouse } from '../src/early-sites.js'
import { alternativeReading, harbourReadings, readState, stateURL, torcelloHouseReading } from '../src/state.js'

const en = editions('en')
const occupation = 'torcello-west-occupation'
const quay = 'torcello-port-bank'
const house = 'torcello-canal-housing-evidence'
const read = query => readState(query, en, allPlaces)
const sceneIds = (era, alternative) => earlySiteFeatures(era, undefined, alternative).features.map(({ properties }) => properties.id)

test('each harbour reading matches the alternative its evidence record names', () => {
  for (const [era, id] of [['c540', quay], ['c700', house]]) {
    const { properties } = earlySiteRecord(id, era)
    assert.equal(properties.alternative, harbourReadings[era])
    for (const source of ['torcello-scavata-matrix', 'torcello-forti-sequence']) assert.ok(properties.sourceIds.includes(source), `${id}: ${source}`)
    assert.equal(earlySiteRecord(id, era, undefined, ''), undefined)
    assert.equal(earlySiteRecord(id, era, undefined, harbourReadings[era]).properties.id, id)
  }
})

test('c. 540 leaves out the quay by default and adds it independently of the timber houses', () => {
  const base = sceneIds('c540', '')
  assert.deepEqual(base.filter(id => id.startsWith('torcello-')), [occupation])
  for (const [houses, harbour, added] of [
    ['', 'early-quay', [quay]],
    [torcelloHouseReading, '', [torcelloHouses]],
    [torcelloHouseReading, 'early-quay', [quay, torcelloHouses]],
  ]) {
    const ids = sceneIds('c540', alternativeReading('c540', { houses, harbour }))
    assert.deepEqual(ids.filter(id => !base.includes(id)).sort(), [...added].sort())
    assert.deepEqual(ids.filter(id => !added.includes(id)), base)
  }
})

test('c. 700 draws the warehouse or the early timber house on one footprint, never both', () => {
  const base = sceneIds('c700', '')
  const other = sceneIds('c700', alternativeReading('c700', { harbour: 'early-timber-house' }))
  assert.ok(base.includes(torcelloWarehouse) && !base.includes(house))
  assert.ok(other.includes(house) && !other.includes(torcelloWarehouse))
  assert.deepEqual(other.filter(id => id !== house), base.filter(id => id !== torcelloWarehouse))
  const features = earlySiteFeatures('c700').features
  const find = id => features.find(({ properties }) => properties.id === id)
  assert.deepEqual(find(house).geometry, find(torcelloWarehouse).geometry)
  // The house is marked on the ground, so no building stands in this reading.
  assert.equal(find(house).properties.height, 0)
  assert.equal(earlySiteRecord(torcelloWarehouse, 'c700', undefined, 'early-timber-house'), undefined)
})

test('harbour links round-trip in their own edition and its Today comparison, and drop any other value', () => {
  for (const [era, value] of Object.entries(harbourReadings)) {
    for (const query of [`?era=${era}&place=early-torcello&view=3d`, `?era=today&view=today&from=${era}&place=early-torcello`]) {
      const start = read(query)
      assert.equal(start.harbour, '')
      assert.equal(stateURL(start, 'https://example.org/?harbour=stale').searchParams.has('harbour'), false)
      const url = stateURL({ ...start, harbour: value }, 'https://example.org/')
      assert.equal(url.searchParams.get('harbour'), value)
      assert.equal(read(url.search).harbour, value)
    }
    for (const wrong of ['', 'warehouse', 'constructor', ...Object.values(harbourReadings).filter(other => other !== value)]) {
      const state = read(`?era=${era}&harbour=${wrong}`)
      assert.equal(state.harbour, '', wrong)
      assert.equal(stateURL({ ...state, harbour: wrong }, 'https://example.org/').searchParams.has('harbour'), false, wrong)
      assert.equal(alternativeReading(era, { ...state, harbour: wrong }), '', wrong)
    }
  }
  for (const { id } of en.filter(({ id }) => !Object.hasOwn(harbourReadings, id))) for (const value of Object.values(harbourReadings)) {
    const state = read(`?era=${id}&harbour=${value}`)
    assert.equal(state.harbour, '', id)
    assert.equal(stateURL({ ...state, harbour: value }, 'https://example.org/').searchParams.has('harbour'), false, id)
  }
})

test('the Torcello cards offer both readings and link only records the scene draws', () => {
  for (const locale of /** @type {const} */ (['en', 'it'])) for (const [eraId, value] of Object.entries(harbourReadings)) {
    const era = editions(locale).find(({ id }) => id === eraId)
    const place = placeForEra(eraId, 'early-torcello', locale)
    for (const harbour of ['', value]) for (const houses of eraId === 'c540' ? ['', torcelloHouseReading] : ['']) {
      const state = { ...read(`?era=${eraId}&place=early-torcello&view=3d`), harbour, houses }
      const card = earlyStory(era, place, nearestObservation(place, era.year), state, locale, '#')
      const select = card.match(/<select id="torcello-harbour"[\s\S]*?<\/select>/)[0]
      assert.deepEqual([...select.matchAll(/value="([^"]*)"( selected)?/g)].map(([, key, selected]) => [key, Boolean(selected)]),
        [['', !harbour], [value, Boolean(harbour)]])
      const alternative = alternativeReading(eraId, state)
      const drawn = sceneIds(eraId, alternative)
      const linked = [...card.matchAll(/data-review-feature="([^"]+)"/g)].map(([, id]) => id)
      for (const id of linked) assert.ok(drawn.includes(id), `${eraId}/${alternative}: ${id}`)
      if (eraId === 'c540') {
        assert.ok(linked.includes(occupation))
        assert.deepEqual([linked.includes(quay), linked.includes(torcelloHouses)], [Boolean(harbour), Boolean(houses)])
      } else {
        assert.deepEqual([linked.includes(torcelloWarehouse), linked.includes(house)], [!harbour, Boolean(harbour)])
        // The church's own inscription readings stay on the card.
        assert.match(card, /data-early-inscription/)
        assert.ok(linked.includes('torcello-cathedral-first'))
      }
      for (const id of linked) {
        const record = earlyFeatureCard(id, eraId, state.reading, locale, alternative, state.inscription)
        assert.ok(record.includes(`${eraId} / ${id}`), id)
        assert.ok(earlyReview(era, state, locale, id).includes(`value="${id}" selected`), id)
      }
    }
  }
})
