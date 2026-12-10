import assert from 'node:assert/strict'
import test from 'node:test'
import { Group } from 'three'
import { earlyLandscape } from '../src/early-landscape.js'
import { earlyStyle } from '../src/early-style.js'
import {
  bankDown, bankSlope, encodeTerrarium, footprintGround, onRelief, reliefCells, reliefEditions, reliefExaggeration,
  reliefHeight, reliefTile, withRelief,
} from '../src/early-relief.js'

globalThis.location ??= /** @type {any} */ (new URL('https://example.com'))

const scenarios = /** @type {const} */ (['low', 'working', 'high'])
const tileOf = ([lng, lat], z) => [
  Math.floor((lng + 180) / 360 * 2 ** z),
  Math.floor((1 - Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) / Math.PI) / 2 * 2 ** z),
]
/** The longitude and latitude of a pixel's centre in a tile. */
function pixelCentre(z, x, y, column, row, size) {
  const mx = (x + (column + 0.5) / size) / 2 ** z
  const my = (y + (row + 0.5) / size) / 2 ** z
  return [mx * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * my))) * 180 / Math.PI]
}
const rialto = [12.3358, 45.4381]

test('each cell before 900 stands at its exaggerated height above the water, and only land and marsh stand above it', () => {
  for (const eraId of reliefEditions) {
    for (const water of scenarios) {
      const heights = new Map(reliefCells(eraId, water).map(({ id, height }) => [id, height / reliefExaggeration]))
      for (const { properties: { id, classification } } of earlyLandscape(eraId, water).features) {
        const height = heights.get(id)
        // The lagoon model's classes: land from 0.30 m above the water, marsh below that, flats and channels under it.
        if (classification === 'land') assert.ok(height >= 0.3 - 1e-9, `${eraId} ${water} ${id}`)
        else if (classification === 'marsh') assert.ok(height >= 0 && height < 0.3, `${eraId} ${water} ${id}`)
        else assert.equal(height, 0, `${eraId} ${water} ${id}`)
      }
    }
  }
})

test('the water lies level and a bank climbs from it at the bank slope', () => {
  // A transect from the Grand Canal at Rialto onto the c. 700 island to its north-east.
  const points = Array.from({ length: 200 }, (_, i) => [rialto[0] + i * 0.00001, rialto[1] + i * 0.00001])
  const heights = points.map(point => reliefHeight('c700', 'working', point))
  assert.equal(heights[0], 0)
  // Each step moves 0.00001° east and north.
  const metres = Math.hypot(0.00001 * 111320 * Math.cos(45.44 * Math.PI / 180), 0.00001 * 111320)
  for (let i = 1; i < heights.length; i++) {
    assert.ok(Math.abs(heights[i] - heights[i - 1]) <= bankSlope * metres * 1.01, `step ${i}`)
  }
  assert.ok(Math.max(...heights) > 0, 'the transect reaches raised ground')
})

test('a relief tile matches the heights of its pixels within a pixel of bank, and its water stays level', () => {
  const z = 14
  const [x, y] = tileOf(rialto, z)
  const size = 64
  const tile = reliefTile('c700', 'working', z, x, y, size)
  const pixelMetres = 40075016.686 * Math.cos(45.44 * Math.PI / 180) / 2 ** z / size
  let raised = 0
  for (let row = 0; row < size; row += 3) {
    for (let column = 0; column < size; column += 3) {
      const exact = reliefHeight('c700', 'working', pixelCentre(z, x, y, column, row, size))
      const drawn = tile[row * size + column]
      if (exact === 0) assert.equal(drawn, 0, `water at ${column}, ${row}`)
      // The raster measures banks in pixel steps, which reach at most about 8% further than straight lines.
      else assert.ok(Math.abs(drawn - exact) <= bankSlope * pixelMetres * 1.5 + exact * 0.09, `${column}, ${row}: ${drawn} ${exact}`)
      if (exact > 0) raised++
    }
  }
  assert.ok(raised > 0, 'the tile holds raised ground')
})

test('neighbouring tiles meet without a step', () => {
  const z = 14
  const [x, y] = tileOf(rialto, z)
  // Full tiles, where a bank spans several pixels.
  const size = 512
  const west = reliefTile('c700', 'working', z, x, y, size)
  const east = reliefTile('c700', 'working', z, x + 1, y, size)
  const pixelMetres = 40075016.686 * Math.cos(45.44 * Math.PI / 180) / 2 ** z / size
  for (let row = 0; row < size; row++) {
    assert.ok(Math.abs(west[row * size + size - 1] - east[row * size]) <= bankSlope * pixelMetres * Math.SQRT2 + 1e-6, `row ${row}`)
  }
})

test('the bank pass lowers ground towards its lowest neighbour and never raises it', () => {
  const width = 5
  const heights = new Float32Array(width * width).fill(10)
  heights[2 * width + 2] = 0
  bankDown(heights, width, 1)
  assert.equal(heights[2 * width + 2], 0)
  assert.equal(heights[2 * width + 3], 1)
  // The heights are 32-bit floats.
  assert.ok(Math.abs(heights[3 * width + 3] - Math.SQRT2) < 1e-6)
  assert.ok(Math.abs(heights[0] - 2 * Math.SQRT2) < 1e-6)
  assert.ok(heights.every(height => height <= 10))
})

test('terrarium pixels decode to their heights', () => {
  const heights = Float32Array.from([0, 0.5, 12.25, 49])
  const rgba = encodeTerrarium(heights)
  for (const [i, height] of heights.entries()) {
    const decoded = rgba[i * 4] * 256 + rgba[i * 4 + 1] + rgba[i * 4 + 2] / 256 - 32768
    assert.ok(Math.abs(decoded - height) < 1 / 256, String(height))
    assert.equal(rgba[i * 4 + 3], 255)
  }
})

test('the 3D view before 900 stands on relief that replaces the painted banks', () => {
  const restore = { createImageBitmap: globalThis.createImageBitmap, ImageData: globalThis.ImageData }
  Object.assign(globalThis, { createImageBitmap: () => {}, ImageData: class {} })
  try {
    for (const eraId of reliefEditions) {
      const plain = earlyStyle(eraId, { water: 'high' })
      const style = withRelief(plain, eraId, { water: 'high' })
      assert.deepEqual(style.terrain, { source: 'early-relief', exaggeration: 1 })
      const source = /** @type {import('maplibre-gl').RasterDEMSourceSpecification} */ (style.sources['early-relief'])
      assert.equal(source.type, 'raster-dem')
      assert.equal(source.encoding, 'terrarium')
      assert.match(source.tiles[0], new RegExp(`^early-relief://${eraId}/high/`))
      assert.deepEqual(style.sources['early-relief-shade'], source)
      const ids = style.layers.map(({ id }) => id)
      assert.ok(!ids.some(id => id.startsWith('early-bank-')), eraId)
      const shade = ids.indexOf('early-relief-shade')
      assert.ok(shade > ids.indexOf('early-ground'), `${eraId} shades the ground`)
      const firstSite = style.layers.findIndex(layer => 'source' in layer && layer.source === 'early-sites')
      assert.ok(firstSite < 0 || shade < firstSite, `${eraId} keeps the sites above the shading`)
    }
    // The later editions, the plan view, the inspection views and the 1500 terrain reference stay flat.
    for (const [eraId, options] of [['c1200', {}], ['c1346', {}], ['c700', { flat: true }], ['c700', { grade: 'position' }],
      ['c700', { terrainReference: true }]]) {
      const plain = earlyStyle(eraId, options)
      assert.equal(withRelief(plain, eraId, options), plain, `${eraId} ${JSON.stringify(options)}`)
    }
  } finally {
    Object.assign(globalThis, restore)
  }
})

test('a landmark stands on the relief at its anchor, and its group carries the ground for its shadow', () => {
  const hall = [12.39982, 45.54632]
  const ground = reliefHeight('c540', 'working', hall)
  assert.ok(ground > 0, 'the Altinum hall stands on raised ground')
  const landmark = { id: 'hall', coordinate: hall, bearing: 0, build: () => new Group() }
  const lifted = onRelief(landmark, 'c540', 'working')
  const model = lifted.build(false)
  assert.equal(model.userData.ground, ground)
  assert.equal(model.children[0].position.z, ground)
  // On the water a landmark keeps its own build.
  const inCanal = { ...landmark, coordinate: rialto }
  assert.equal(onRelief(inCanal, 'c700', 'working'), inCanal)
})

test('an extrusion\'s shadow falls on the ground at the mean of its outer ring', () => {
  const ring = [[12.3995, 45.5460], [12.4001, 45.5460], [12.4001, 45.5466], [12.3995, 45.5466]]
  const mean = [12.3998, 45.5463]
  assert.equal(footprintGround('c540', 'working')(ring), reliefHeight('c540', 'working', mean))
})

test('the edition notes before 900 say how far the relief is exaggerated, in both languages', async () => {
  const { earlyEditions } = await import('../src/early-editions.js')
  const { earlyEditionNotes } = await import('../src/early-reader.js')
  for (const [locale, phrase] of [['en', `exaggerated ${reliefExaggeration} times`], ['it', `esagerate ${reliefExaggeration} volte`]]) {
    for (const era of earlyEditions(/** @type {'en' | 'it'} */ (locale))) {
      const notes = earlyEditionNotes(era, locale)
      assert.equal(notes.includes(phrase), reliefEditions.includes(era.id), `${locale} ${era.id}`)
    }
  }
})
