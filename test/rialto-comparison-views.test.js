import assert from 'node:assert/strict'
import { test } from 'node:test'
import { allPlaces, editions, places } from '../src/catalog.js'
import { isComparisonCamera, reviewCamera } from '../src/review-cameras.js'
import { rialtoComparisonView } from '../src/rialto-comparison-views.js'
import { readState, stateURL } from '../src/state.js'

const rialto = places.find(place => place.id === 'ponte-di-rialto')
const approaches = { '1500': 'rialto-carpaccio', today: 'rialto-today' }

test('the Rialto comparison views are gated by place and edition', () => {
  for (const { id: era } of editions('en')) {
    for (const place of allPlaces) {
      const view = rialtoComparisonView(era, place.id)
      const expected = place.id === rialto.id ? approaches[era] : undefined
      assert.equal(view?.approach, expected, `${era} ${place.id}`)
      for (const approach of Object.values(approaches)) {
        const camera = reviewCamera(place, approach, era)
        assert.deepEqual(camera, approach === expected ? view.camera : reviewCamera(place, '', era))
      }
    }
  }
})

test('both Rialto comparison cameras round-trip through a shared URL', () => {
  for (const era of ['1500', 'today']) {
    const { approach, camera } = rialtoComparisonView(era, rialto.id)
    for (const [locale, path] of [['en', '/'], ['it', '/it/']]) {
      const link = stateURL({ era, place: rialto.id, view: '3d', camera: reviewCamera(rialto, approach, era) },
        'https://example.org' + path)
      const reopened = readState(link.search, editions(locale), allPlaces)
      assert.equal(link.pathname, path)
      assert.deepEqual(reopened.camera, camera)
      assert.equal(reopened.era, era)
      assert.equal(reopened.place, rialto.id)
      assert.equal(reopened.view, '3d')
      assert.ok(isComparisonCamera({ ...camera, bearing: camera.bearing - 360 }, reopened.camera))
      assert.ok(!isComparisonCamera({ ...camera, bearing: camera.bearing + 1 }, reopened.camera))
    }
  }
})
