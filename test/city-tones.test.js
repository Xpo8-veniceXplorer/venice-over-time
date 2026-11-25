import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Color, createPropertyExpression, latest } from '@maplibre/maplibre-gl-style-spec'
import { buildingHash, roofTone, roofToneExpression, roofTones, wallTone, wallToneExpression, wallTones } from '../src/city-tones.js'
import { roofscapeBuffers } from '../src/roofscape.js'

const colour = latest['paint_fill-extrusion']['fill-extrusion-color']
const ids = ['osm-1388022190-dc6844bdc5aecf3c', 'ctrn-2847706-b8a06ac0a8b1d60b', 'osm-813451654',
  'atlas-transport-1', 'giudecca-ex-fregnan-lot-1-ctrn-2826073-1997', 'x', '']

test('the building hash reads the last two hexadecimal characters of the ID', () => {
  assert.equal(buildingHash('osm-1-dc'), 16 * 13 + 12)
  assert.equal(buildingHash('osm-1-09'), 9)
  assert.equal(buildingHash('wall-z'), 0)
  assert.equal(buildingHash(), 0)
})

test('the extrusion expressions pick the same tone as the JavaScript mirror', () => {
  for (const [base, expression, mirror] of [
    ['#c8a580', wallToneExpression, wallTone], ['#ab6354', wallToneExpression, wallTone], ['#a6573c', roofToneExpression, roofTone],
  ]) {
    const paint = createPropertyExpression(expression(base), colour)
    assert.equal(paint.result, 'success')
    for (const id of ids) {
      assert.deepEqual(paint.value.evaluate({ zoom: 16 }, { properties: { building_id: id } }), Color.parse(mirror(base, id)), id)
    }
    assert.deepEqual(paint.value.evaluate({ zoom: 16 }, { properties: {} }), Color.parse(base))
  }
})

test('each palette keeps the period colour first and varies around it', () => {
  for (const [tones, base] of [[wallTones('#c8a580'), '#c8a580'], [roofTones('#a6573c'), '#a6573c']]) {
    assert.equal(tones[0], base)
    assert.equal(new Set(tones).size, tones.length)
    for (const tone of tones) assert.match(tone, /^#[0-9a-f]{6}$/)
  }
  const suffixes = Array.from({ length: 256 }, (_, i) => 'osm-1-' + i.toString(16).padStart(2, '0'))
  assert.equal(new Set(suffixes.map(id => wallTone('#c8a580', id))).size, wallTones('#c8a580').length)
  assert.equal(new Set(suffixes.map(id => roofTone('#a6573c', id))).size, roofTones('#a6573c').length)
})

test('each pitched roof takes one stable tone and an eaves-to-ridge position', () => {
  // Two slopes of one gable meet at a ridge 2 m above the eaves; a separate roof stands 40 m away.
  const q = 16
  const gable = [0, 0, 10, 8, 0, 10, 4, 3, 12, 8, 0, 10, 8, 6, 10, 4, 3, 12].map(value => value * q)
  const shed = [40, 0, 9, 44, 0, 9, 40, 4, 9].map(value => value * q)
  const together = roofscapeBuffers([[0, 7, 0, [...gable, ...shed], []]], 3, q)
  const apart = roofscapeBuffers([[0, 7, 4, shed, []], [0, 7, 1, gable, []]], 3, q)
  const vertex = (colors, i) => colors.slice(3 * i, 3 * i + 3)
  for (let i = 1; i < 6; i++) assert.deepEqual(vertex(together.colors, i), vertex(together.colors, 0))
  // The same roof keeps its tone whatever batch it arrives in.
  assert.deepEqual(vertex(apart.colors, 3), vertex(together.colors, 0))
  assert.deepEqual(vertex(apart.colors, 0), vertex(together.colors, 6))
  assert.deepEqual(together.rise.slice(0, 6), [0, 0, 1, 0, 0, 1])
  // A flat roof has no slope to shade.
  assert.deepEqual(together.rise.slice(6), [1, 1, 1])
})
