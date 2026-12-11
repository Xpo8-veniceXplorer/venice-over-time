import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Color as StyleColor, createPropertyExpression, latest, validateStyleMin } from '@maplibre/maplibre-gl-style-spec'
import { Color } from 'three'
import data from '../research/data/giudecca-roof-colour.json' with { type: 'json' }
import { cityStyle } from '../src/city-style.js'
import { dogesPalacePaint } from '../src/doges-palace.js'
import { basilicaPaint } from '../src/san-marco-models.js'
import { featureCard } from '../src/review-reader.js'
import { roofscapeBuffers } from '../src/roofscape.js'
import { roofTone, wallToneExpression } from '../src/city-tones.js'
import { appearanceFor } from '../src/period-materials.js'

globalThis.location ??= new URL('https://example.com')

const extrusionColour = latest['paint_fill-extrusion']['fill-extrusion-color']
const [paintedId] = data.paintedIds
const held = 'osm-1388412270-311173ca3e88306d'
const flat = 'giudecca-ex-fregnan-lot-1-ctrn-2826073-1997'

test('distant Giudecca roof and ridge paint follows the exact dated building ID', () => {
  const style = cityStyle('1997')
  assert.deepEqual(validateStyleMin(style), [])
  for (const layer of ['city-roofs', 'city-ridges']) {
    const paint = style.layers.find(item => item.id === layer).paint['fill-extrusion-color']
    const result = createPropertyExpression(paint, extrusionColour)
    assert.equal(result.result, 'success')
    for (const [id, colour] of [[paintedId, data.familyColour], [held, roofTone('1997', 3).colour], [undefined, roofTone('1997').colour]]) {
      const value = result.value.evaluate({ zoom: 14.8 }, { properties: id ? { building_id: id, tone: 3 } : {} })
      assert.deepEqual(value, StyleColor.parse(colour))
    }
    const late = createPropertyExpression(cityStyle('1913').layers.find(item => item.id === layer).paint['fill-extrusion-color'],
      extrusionColour)
    assert.equal(late.result, 'success')
    for (const id of [paintedId, held]) {
      assert.deepEqual(late.value.evaluate({ zoom: 14.8 }, { properties: { building_id: id, tone: 2 } }),
        StyleColor.parse(roofTone('1913', 2).colour))
    }
  }
  // The Doge's Palace wings and the Basilica take their own stone paint over the edition's wall tones
  // (src/doges-palace.js, src/san-marco-models.js).
  assert.deepEqual(cityStyle('1997').layers.find(item => item.id === 'city-buildings').paint['fill-extrusion-color'],
    basilicaPaint('wall', dogesPalacePaint('1997', 'wall', wallToneExpression('1997'))))
  // A painted roof keeps its family colour, so no palette tone is reported for it.
  assert.equal(appearanceFor('1997', paintedId, { building_id: paintedId, tone: 3 }).roofColour, undefined)
  assert.equal(appearanceFor('1997', held, { building_id: held, tone: 3 }).roofColour?.value, roofTone('1997', 3).colour)
})

test('close roof and ridge buffers preserve geometry and the legacy and historical colours', () => {
  const triangle = [0, 0, 16, 16, 0, 16, 0, 16, 32]
  const ridge = [0, 16, 32, 16, 16, 32]
  const batches = [[0, 7, 0, triangle, ridge], [0, 7, 0, triangle, ridge, paintedId]]
  const base = batches.map(batch => batch.slice(0, 5))
  const prior = roofscapeBuffers(base, 6, 16)
  const candidate = roofscapeBuffers(batches, 6, 16)
  // Both batches carry tone bin 0 and take its palette tone under either layout.
  const original = new Color(roofTone('1997').colour).toArray()
  assert.deepEqual(prior.colors, [...original, ...original, ...original, ...original, ...original, ...original])
  const family = new Color(data.familyColour).toArray()
  assert.deepEqual(candidate.positions, prior.positions)
  assert.deepEqual(candidate.ridges, prior.ridges)
  assert.deepEqual(candidate.colors, [...original, ...original, ...original, ...family, ...family, ...family])
  // Ridges follow their roof faces: the tone bin, or the family colour where it applies.
  assert.deepEqual(prior.ridgeColors, [...original, ...original, ...original, ...original])
  assert.deepEqual(candidate.ridgeColors, [...original, ...original, ...family, ...family])
  for (const edition of [0, 5, 7]) assert.deepEqual(roofscapeBuffers(batches, edition, 16), roofscapeBuffers(base, edition, 16))
})

test('public building cards distinguish the family, the comparison and the exact-colour hold', () => {
  const wall = id => ({ building_id: id, tier: 'wall', height: 9 })
  for (const locale of ['en', 'it']) {
    for (const id of data.paintedIds) {
      const card = featureCard('1997', 'ordinary-building', locale, wall(id))
      assert.match(card, /data-roof-colour-evidence/)
      assert.match(card, /C · .*warm|C · .*calda/)
      assert.match(card, /B · .*comparison|B · .*confronto/)
      assert.match(card, /D · .*17 September 1997|D · .*17 settembre 1997/)
      assert.match(card, /45_1284/)
      assert.match(card, /2000/)
      assert.doesNotMatch(card, new RegExp(data.familyColour))
    }
    for (const card of [featureCard('1997', 'ordinary-building', locale, wall(held)), featureCard('1997', flat, locale, { id: flat })]) {
      assert.match(card, /data-roof-colour-evidence/)
      assert.match(card, /D · .*17/)
      assert.doesNotMatch(card, /C · Inferred muted|C · Famiglia cromatica/)
    }
    assert.doesNotMatch(featureCard('today', 'ordinary-building', locale, wall(paintedId)), /data-roof-colour-evidence/)
  }
})
