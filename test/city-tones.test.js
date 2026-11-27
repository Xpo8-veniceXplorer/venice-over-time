import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Color, createPropertyExpression, latest } from '@maplibre/maplibre-gl-style-spec'
import { buildingHash, roofTone, roofToneExpression, roofTones, wallTone, wallToneExpression, wallTones } from '../src/city-tones.js'
import { Color as ThreeColor } from 'three'
import { appearanceFor, periodMaterials } from '../src/period-materials.js'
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
  for (const base of ['#c8a580', '#ab6354']) {
    const paint = createPropertyExpression(wallToneExpression(base), colour)
    assert.equal(paint.result, 'success')
    for (const id of ids) {
      assert.deepEqual(paint.value.evaluate({ zoom: 16 }, { properties: { building_id: id } }), Color.parse(wallTone(base, id)), id)
    }
    assert.deepEqual(paint.value.evaluate({ zoom: 16 }, { properties: {} }), Color.parse(base))
  }
  // Roofs follow the baked tone bin that the close-up roof meshes share.
  const roof = createPropertyExpression(roofToneExpression('#a6573c'), colour)
  assert.equal(roof.result, 'success')
  for (let bin = 0; bin < 6; bin++) {
    const value = roof.value.evaluate({ zoom: 16 }, { properties: { tone: bin, building_id: ids[bin] } })
    assert.deepEqual(value, Color.parse(roofTone('#a6573c', bin)), String(bin))
  }
  assert.deepEqual(roof.value.evaluate({ zoom: 16 }, { properties: {} }), Color.parse('#a6573c'))
})

test('each palette keeps the period colour first and varies around it', () => {
  for (const [tones, base] of [[wallTones('#c8a580'), '#c8a580'], [roofTones('#a6573c'), '#a6573c']]) {
    assert.equal(tones[0], base)
    assert.equal(new Set(tones).size, tones.length)
    for (const tone of tones) assert.match(tone, /^#[0-9a-f]{6}$/)
  }
  const suffixes = Array.from({ length: 256 }, (_, i) => 'osm-1-' + i.toString(16).padStart(2, '0'))
  assert.equal(new Set(suffixes.map(id => wallTone('#c8a580', id))).size, wallTones('#c8a580').length)
  // One roof tone for each of the six baked tone bins.
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(bin => roofTone('#a6573c', bin)), roofTones('#a6573c'))
})

test('each pitched roof takes its tone bin and an eaves-to-ridge position', () => {
  // Two slopes of one gable meet at a ridge 2 m above the eaves; a separate roof stands 40 m away.
  const q = 16
  const gable = [0, 0, 10, 8, 0, 10, 4, 3, 12, 8, 0, 10, 8, 6, 10, 4, 3, 12].map(value => value * q)
  const shed = [40, 0, 9, 44, 0, 9, 40, 4, 9].map(value => value * q)
  const together = roofscapeBuffers([[0, 7, 0, [...gable, ...shed], []]], 3, q)
  const apart = roofscapeBuffers([[0, 7, 4, shed, []], [0, 7, 1, gable, []]], 3, q)
  const vertex = (colors, i) => colors.slice(3 * i, 3 * i + 3)
  const base = periodMaterials[appearanceFor('c1863').roof.value].baseColor
  const tone = bin => new ThreeColor(roofTone(base, bin)).toArray()
  for (let i = 0; i < 9; i++) assert.deepEqual(vertex(together.colors, i), tone(0))
  // The extrusion tiles carry the same bin, so the tone holds as the mesh appears.
  for (let i = 0; i < 3; i++) assert.deepEqual(vertex(apart.colors, i), tone(4))
  for (let i = 3; i < 9; i++) assert.deepEqual(vertex(apart.colors, i), tone(1))
  assert.deepEqual(together.rise.slice(0, 6), [0, 0, 1, 0, 0, 1])
  // A flat roof has no slope to shade.
  assert.deepEqual(together.rise.slice(6), [1, 1, 1])
})
