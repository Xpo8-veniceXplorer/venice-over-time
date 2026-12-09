import assert from 'node:assert/strict'
import test from 'node:test'
import { cityGroundImage, cityGroundMaterial, cityGroundPattern } from '../src/city-ground.js'
import { cityStyle } from '../src/city-style.js'

globalThis.location ??= /** @type {any} */ (new URL('https://atlas.test/'))
const editions = ['1500', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']

test('the campi keep brick until the trachyte repaving reaches them after c. 1729', () => {
  assert.deepEqual(editions.map(cityGroundMaterial),
    ['brick', 'brick', 'trachyte', 'trachyte', 'trachyte', 'trachyte', 'trachyte', 'trachyte'])
})

test('every edition’s near and far paving patterns are drawable, opaque squares', () => {
  for (const eraId of editions) {
    for (const far of [false, true]) {
      const image = cityGroundImage(cityGroundPattern(eraId, far))
      assert.ok(image, `${eraId} ${far ? 'far' : 'near'}`)
      assert.equal(image.width, image.height)
      assert.equal(image.data.length, image.width * image.height * 4)
      for (let i = 3; i < image.data.length; i += 4) assert.equal(image.data[i], 255)
    }
  }
  assert.equal(cityGroundImage('lagoon:water'), undefined)
})

test('brick campi sit in pale Istrian stone frames', () => {
  const { width, data } = cityGroundImage('city-ground-brick')
  const at = (x, y) => [...data.slice((y * width + x) * 4, (y * width + x) * 4 + 3)]
  const [r, g, b] = at(1, 30)
  assert.ok(r > 200 && g > 200 && b > 190, 'the frame band')
  const [br, bg, bb] = at(20, 21)
  assert.ok(br > bg && bg > bb, 'a red brick inside the frame')
})

test('only the plain render draws the paving pattern', () => {
  const has = style => style.layers.some(layer => layer.id === 'city-paving-pattern')
  assert.ok(has(cityStyle('1500')))
  assert.ok(!has(cityStyle('1500', { grade: 'appearance' })))
  assert.ok(!has(cityStyle('1846', { cadastre: true })))
  const layer = cityStyle('1913').layers.find(layer => layer.id === 'city-paving-pattern')
  assert.equal(layer?.type === 'fill' && layer.paint?.['fill-pattern'], 'city-ground-trachyte')
})
