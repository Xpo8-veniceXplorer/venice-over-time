import test from 'node:test'
import assert from 'node:assert/strict'
import { validateStyleMin } from '@maplibre/maplibre-gl-style-spec'
import { places, editions } from '../src/catalog.js'
import { cityStyle } from '../src/city-style.js'
import { gradeColors } from '../src/review-style.js'
import { evidenceAttributes } from '../src/city-evidence.js'
import { readState, stateURL } from '../src/state.js'
import { reviewCamera, reviewRoute } from '../src/review-cameras.js'
import { featureCard, reviewPanel } from '../src/review-reader.js'

globalThis.location ??= new URL('https://example.org')
const eras = editions('en')
test('every attribute inspection is a valid style and survives an edition link', () => {
  for (const era of eras) for (const grade of evidenceAttributes) {
    assert.deepEqual(validateStyleMin(cityStyle(era, {grade})), [], era.id + grade)
    const state = readState('?view=3d&era=' + era.id + '&inspect=' + grade, eras, places)
    assert.equal(state.inspection, grade)
    assert.deepEqual(readState(stateURL(state, location.href).search, eras, places), state)
  }
  assert.equal(readState('?view=3d&inspect=invalid', eras, places).inspection, '')
  assert.equal(readState('?view=historic&era=1846&inspect=roof', eras, places).inspection, '')
})
test('fixed cameras and both readers resolve across the complete route and all editions', () => {
  for (const [id] of reviewRoute) {
    const place = places.find(p => p.id === id)
    const cameras = ['first', 'second', 'third'].map(approach => reviewCamera(place, approach))
    assert.equal(new Set(cameras.map(({bearing}) => bearing)).size, 3)
    for (const era of eras) for (const lang of ['en','it']) {
      const html = reviewPanel(era, place, places, 'height', lang)
      assert.ok(!html.includes('undefined'))
      assert.ok(html.includes('San Giorgio Maggiore') && html.includes('Sacca Fisola'))
    }
  }
  assert.match(featureCard('1500','ponte-di-rialto','it'), /legno/)
})

test('schematic transport volumes use the evidence grades in their individual feature records', () => {
  const walls = cityStyle('1846', {grade:'date'}).layers.find(layer => layer.id === 'city-buildings')
  const colors = walls.paint['fill-extrusion-color']
  assert.equal(colors[1][2][1]['atlas-transport-1'], gradeColors.C)
  assert.equal(colors.at(-1), gradeColors.D)
})
