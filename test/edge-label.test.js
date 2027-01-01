import assert from 'node:assert/strict'
import { test } from 'node:test'
import { allPlaces, editions, placesForEra } from '../src/catalog.js'
import { edgeLabelDirection, isEarlyEdgePlace } from '../src/edge-label.js'
import { readState, stateURL } from '../src/state.js'

test('only dated off-scene edge records qualify for directional labels', () => {
  for (const locale of ['en', 'it']) {
    const edgeIds = era => placesForEra(era, locale).filter(isEarlyEdgePlace).map(place => place.id)
    assert.deepEqual(edgeIds('421'), ['early-cittanova', 'early-equilo'])
    assert.deepEqual(edgeIds('c540'), ['early-cittanova', 'early-equilo'])
    assert.deepEqual(edgeIds('c700'), ['early-cittanova', 'early-equilo'])
    assert.deepEqual(edgeIds('c840'), ['early-cittanova', 'early-equilo', 'early-sant-ilario', 'early-brondolo'])
    assert.deepEqual(edgeIds('1500'), [])
  }
})

test('directions use the true place anchor and rotate with the map', () => {
  const places = placesForEra('c840').filter(isEarlyEdgePlace)
  const center = [12.38, 45.445]
  assert.deepEqual(places.map(place => place.coordinate), [
    [12.6586, 45.6383], [12.6386, 45.5428], [12.2013, 45.4178], [12.2842, 45.1949],
  ])
  const directions = places.map(place => edgeLabelDirection(place.coordinate, center, 0))
  assert.deepEqual(directions.map(direction => direction.side), ['right', 'right', 'left', 'left'])
  assert.ok(directions[0].angle < directions[1].angle && directions[1].angle < 0)
  assert.deepEqual(places.map(place => edgeLabelDirection(place.coordinate, center, 180).side), [
    'left', 'left', 'right', 'right',
  ])
  const selectedCamera = [12.52, 45.56]
  assert.equal(edgeLabelDirection(places[0].coordinate, selectedCamera, 0).side, 'right')
})

test('Brondolo has one label in c. 840 only and stays selected at the southern map edge', () => {
  for (const locale of ['en', 'it']) {
    const eras = editions(locale)
    for (const era of eras) {
      const labels = placesForEra(era, locale).filter(place => place.name === 'Brondolo')
      assert.deepEqual(labels.map(place => place.id), era.id === 'c840' ? ['early-brondolo'] : [], era.id)
    }
    const state = readState('?era=c840&place=early-brondolo', eras, allPlaces)
    assert.equal(state.place, 'early-brondolo')
    assert.deepEqual(state.camera.center, [12.2842, 45.33])
    const link = stateURL(state, 'https://example.org/')
    assert.deepEqual(readState(link.search, eras, allPlaces), state)
  }
})
