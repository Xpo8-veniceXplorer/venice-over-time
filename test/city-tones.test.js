import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Color, createPropertyExpression, latest } from '@maplibre/maplibre-gl-style-spec'
import { Color as ThreeColor } from 'three'
import palettes from '../research/data/period-palettes.json' with { type: 'json' }
import { buildingHash, paletteFor, roofTone, roofToneExpression, roofTones, trimTone, wallTone, wallToneExpression } from '../src/city-tones.js'
import { editions } from '../src/catalog.js'
import { appearanceFor, periodAppearanceSources, periodMaterials } from '../src/period-materials.js'
import { roofscapeBuffers } from '../src/roofscape.js'

const colour = latest['paint_fill-extrusion']['fill-extrusion-color']
const later = ['1500', 'c1600', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']
const years = new Map(editions('en').map(({ id, year }) => [id, year]))
const ids = ['osm-1388022190-dc6844bdc5aecf3c', 'ctrn-2847706-b8a06ac0a8b1d60b', 'osm-813451654',
  'atlas-transport-1', 'giudecca-ex-fregnan-lot-1-ctrn-2826073-1997', 'x', '']
const suffixes = Array.from({ length: 256 }, (_, i) => 'osm-1-' + i.toString(16).padStart(2, '0'))

test('the wall and trim hashes read different hexadecimal characters of the ID', () => {
  assert.equal(buildingHash('osm-1-dc'), 16 * 13 + 12)
  assert.equal(buildingHash('osm-1-09'), 9)
  assert.equal(buildingHash('wall-z'), 0)
  assert.equal(buildingHash(), 0)
  assert.equal(buildingHash('osm-1-a7dc', 'trim'), 16 * 10 + 7)
  assert.equal(buildingHash('dc', 'trim'), 0)
})

test('each later edition has its own dated wall, trim and roof palette', () => {
  assert.deepEqual(Object.keys(palettes).sort(), [...later].sort())
  const walls = new Set()
  for (const eraId of later) {
    for (const part of /** @type {const} */ (['wall', 'trim', 'roof'])) {
      const palette = paletteFor(eraId, part)
      const total = palette.tones.reduce((sum, tone) => sum + tone.share, 0)
      assert.ok(Math.abs(total - 1) < 0.01, `${eraId} ${part} shares sum to ${total}`)
      for (const tone of palette.tones) {
        assert.match(tone.colour, /^#[0-9a-f]{6}$/)
        assert.ok(periodMaterials[tone.material].firstYear <= years.get(eraId), `${eraId} ${part} ${tone.material}`)
      }
      assert.ok(palette.sourceIds.every(id => periodAppearanceSources[id]), `${eraId} ${part} sources`)
      // Black-and-white photography grades no colour, so the three photographic editions carry
      // theirs, and no colour source of about 1600 is sampled. Only the orthophotos measure roofs, so earlier roofs carry
      // the 1998 palette.
      const carried = ['c1600', '1846', 'c1863', 'c1886'].includes(eraId) || (part === 'roof' ? !['1997', 'today'].includes(eraId) : eraId === '1997')
      assert.equal(palette.basis === 'carried', carried, `${eraId} ${part}`)
    }
    walls.add(JSON.stringify(paletteFor(eraId, 'wall').tones))
  }
  // The single early-modern colour is gone: no two editions share a wall palette.
  assert.equal(walls.size, later.length)
  assert.deepEqual(paletteFor('1997', 'roof').sourceIds, ['pcn-orthophoto-2000'])
  assert.deepEqual(paletteFor('1846', 'wall').from, ['c1729', '1913'])
  assert.deepEqual(paletteFor('c1600', 'wall').from, ['1500', 'c1729'])
  assert.deepEqual(paletteFor('1500', 'roof').from, ['1997'])
  assert.deepEqual(paletteFor('1500', 'roof').tones, paletteFor('1997', 'roof').tones)
})

test('building IDs pick tones in proportion to their shares', () => {
  for (const eraId of later) {
    const tones = paletteFor(eraId, 'wall').tones
    const picks = suffixes.map(id => wallTone(eraId, id).colour)
    for (const tone of tones) {
      const share = picks.filter(pick => pick === tone.colour).length / picks.length
      assert.ok(Math.abs(share - tone.share) <= 1 / 256 + 1e-9, `${eraId} ${tone.colour}: ${share} for ${tone.share}`)
    }
    assert.ok(new Set(suffixes.map(id => trimTone(eraId, 'osm-' + id.slice(-2) + '00').colour)).size >= 2, eraId)
    assert.equal(wallTone(eraId, ids[0]), wallTone(eraId, ids[0]))
  }
})

test('the extrusion expressions pick the same tone as the JavaScript mirror', () => {
  for (const eraId of later) {
    const paint = createPropertyExpression(wallToneExpression(eraId), colour)
    assert.equal(paint.result, 'success')
    for (const id of [...ids, ...suffixes]) {
      assert.deepEqual(paint.value.evaluate({ zoom: 16 }, { properties: { building_id: id } }), Color.parse(wallTone(eraId, id).colour), id)
    }
    assert.deepEqual(paint.value.evaluate({ zoom: 16 }, { properties: {} }), Color.parse(wallTone(eraId).colour))
    // Roofs follow the baked tone bin that the close-up roof meshes share.
    const roof = createPropertyExpression(roofToneExpression(eraId), colour)
    assert.equal(roof.result, 'success')
    for (let bin = 0; bin < 6; bin++) {
      const value = roof.value.evaluate({ zoom: 16 }, { properties: { tone: bin, building_id: ids[bin] } })
      assert.deepEqual(value, Color.parse(roofTone(eraId, bin).colour), `${eraId} ${bin}`)
    }
    assert.deepEqual(roof.value.evaluate({ zoom: 16 }, { properties: {} }), Color.parse(roofTone(eraId).colour))
    assert.deepEqual([0, 1, 2, 3, 4, 5].map(bin => roofTone(eraId, bin).colour), roofTones(eraId))
  }
})

test('the reader and the façades take the same tone as the extrusion', () => {
  for (const eraId of later) {
    for (const id of ids.slice(0, 2)) {
      const appearance = appearanceFor(eraId, id, { building_id: id })
      assert.equal(appearance.colour.value, wallTone(eraId, id).colour)
      assert.equal(appearance.colour.grade, 'C')
      assert.equal(appearance.wall.value, wallTone(eraId, id).material)
      assert.equal(appearance.trim.value, trimTone(eraId, id).material)
      assert.equal(appearance.roof.grade, 'C')
      assert.ok(appearance.colour.sourceIds.includes('period-palette-samples'))
      assert.equal(appearance.trimColour?.value, trimTone(eraId, id).colour)
      assert.equal(appearance.roofColour, undefined)
      // A roof feature carries its baked tone bin, as the extrusion and the close-up mesh use it.
      assert.equal(appearanceFor(eraId, id, { building_id: id, tone: 4 }).roofColour?.value, roofTone(eraId, 4).colour)
    }
    assert.equal(appearanceFor(eraId).colour.value, wallTone(eraId).colour)
  }
  assert.match(appearanceFor('1846', ids[0], {}).colour.note.en, /Black-and-white photographs show form, not colour/)
  assert.match(appearanceFor('1997').roof.note.en, /colour orthophoto/)
  assert.match(appearanceFor('1500').roof.note.en, /do not measure roof colour/)
  assert.doesNotMatch(appearanceFor('1997', ids[0], {}).colour.note.en, /Black-and-white/)
  assert.ok(!appearanceFor('1846').colour.sourceIds.includes('doglioni-finishes'))
})

test('each pitched roof takes its tone bin and an eaves-to-ridge position', () => {
  // Two slopes of one gable meet at a ridge 2 m above the eaves; a separate roof stands 40 m away.
  const q = 16
  const gable = [0, 0, 10, 8, 0, 10, 4, 3, 12, 8, 0, 10, 8, 6, 10, 4, 3, 12].map(value => value * q)
  const shed = [40, 0, 9, 44, 0, 9, 40, 4, 9].map(value => value * q)
  const together = roofscapeBuffers([[0, 7, 0, [...gable, ...shed], []]], 3, q)
  const apart = roofscapeBuffers([[0, 7, 4, shed, []], [0, 7, 1, gable, []]], 3, q)
  const vertex = (colors, i) => colors.slice(3 * i, 3 * i + 3)
  const tone = bin => new ThreeColor(roofTone('c1863', bin).colour).toArray()
  for (let i = 0; i < 9; i++) assert.deepEqual(vertex(together.colors, i), tone(0))
  // The extrusion tiles carry the same bin, so the tone holds as the mesh appears.
  for (let i = 0; i < 3; i++) assert.deepEqual(vertex(apart.colors, i), tone(4))
  for (let i = 3; i < 9; i++) assert.deepEqual(vertex(apart.colors, i), tone(1))
  assert.deepEqual(together.rise.slice(0, 6), [0, 0, 1, 0, 0, 1])
  // A flat roof has no slope to shade.
  assert.deepEqual(together.rise.slice(6), [1, 1, 1])
})
