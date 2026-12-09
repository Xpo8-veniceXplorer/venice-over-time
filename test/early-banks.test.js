import assert from 'node:assert/strict'
import test from 'node:test'
import { createPropertyExpression, latest } from '@maplibre/maplibre-gl-style-spec'
import { earlyEditionIds } from '../src/early-editions.js'
import { earlyStyle } from '../src/early-style.js'
import { shadowStep } from '../src/key-light.js'

globalThis.location ??= /** @type {any} */ (new URL('https://example.com'))

/** The pixel offset a translate expression gives at a zoom. */
function translateAt(layer, zoom) {
  const expression = createPropertyExpression(layer.paint['fill-translate'], latest.paint_fill['fill-translate'])
  assert.equal(expression.result, 'success')
  return expression.value.evaluate({ zoom })
}

test('every early edition lights the sunward bank and shades the far bank of its land and marsh', () => {
  for (const eraId of earlyEditionIds) {
    const style = earlyStyle(eraId)
    const ids = style.layers.map(layer => layer.id)
    const ground = ids.indexOf('early-ground')
    for (const side of ['shade', 'lit']) {
      const at = ids.indexOf('early-bank-' + side)
      assert.ok(at >= 0 && at < ground, `${eraId} ${side} lies under the ground`)
    }
    const [shade, lit] = ['shade', 'lit'].map(side => style.layers.find(layer => layer.id === 'early-bank-' + side))
    const [sx, sy] = translateAt(shade, 18)
    const [lx, ly] = translateAt(lit, 18)
    // Map pixels run east and south: the shade falls with the shadows, the lit rim faces the sun.
    assert.ok(sx > 0 && sy < 0 && lx < 0 && ly > 0, eraId)
    assert.ok(Math.abs(sx / -sy - shadowStep[0] / shadowStep[1]) < 1e-9, eraId)
    // About 4 m at zoom 18, where a pixel is about 0.21 m.
    assert.ok(Math.hypot(sx, sy) > 15 && Math.hypot(sx, sy) < 25, eraId)
  }
})

test('the inspection views and the 1500 terrain reference keep the banks flat', () => {
  for (const style of [earlyStyle('c840', { grade: 'position' }), earlyStyle('c1200', { terrainReference: true })]) {
    assert.ok(!style.layers.some(layer => layer.id.startsWith('early-bank-')))
  }
})
