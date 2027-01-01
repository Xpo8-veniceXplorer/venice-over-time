import assert from 'node:assert/strict'
import test from 'node:test'
import { Group } from 'three'
import { earlyLandscape } from '../src/early-landscape.js'
import { earlyStyle } from '../src/early-style.js'
import {
  bankDown, bankSlope, encodeTerrarium, footprintGround, onRelief, reliefCells, reliefEditions, reliefExaggeration,
  reliefHeight, reliefSampler, reliefTile, withRelief,
} from '../src/early-relief.js'

globalThis.location ??= /** @type {any} */ (new URL('https://example.com'))

const scenarios = /** @type {const} */ (['low', 'working', 'high'])
const tileOf = ([lng, lat], z) => [
  Math.floor((lng + 180) / 360 * 2 ** z),
  Math.floor((1 - Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) / Math.PI) / 2 * 2 ** z),
]
/** The longitude and latitude where MapLibre places a pixel of a height tile: pixel i at i / size of the tile. */
function pixelPoint(z, x, y, column, row, size) {
  const mx = (x + column / size) / 2 ** z
  const my = (y + row / size) / 2 ** z
  return [mx * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * my))) * 180 / Math.PI]
}
const rialto = [12.3358, 45.4381]

test('lagoon terrain and buildings share one vertical scale at every water level', () => {
  assert.equal(reliefExaggeration, 1)
  for (const eraId of reliefEditions) {
    for (const water of scenarios) {
      const heights = new Map(reliefCells(eraId, water).map(({ id, height }) => [id, height]))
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

test('the ducal centre rises 90 cm above working water in the terrain tiles', () => {
  for (const era of ['c840', 'c1000', 'c1100', 'c1120']) {
    const height = reliefHeight(era, 'working', [12.3397, 45.4345])
    assert.ok(Math.abs(height - 0.9) < 0.001, `${era} San Marco stands ${height} m above water`)
  }
})

test('the water lies level and a bank climbs from it at the bank slope', () => {
  // A transect from the Grand Canal at Rialto onto the c. 700 island to its north-east.
  const points = Array.from({ length: 200 }, (_, i) => [rialto[0] + i * 0.00001, rialto[1] + i * 0.00001])
  const heights = points.map(point => reliefHeight('c700', 'working', point))
  assert.equal(heights[0], 0)
  // Each step moves 0.00001° east and north; the heights blend pixels, so a bank climbs at most
  // the slope along each axis.
  const [east, north] = [0.00001 * 111320 * Math.cos(45.44 * Math.PI / 180), 0.00001 * 111320]
  for (let i = 1; i < heights.length; i++) {
    assert.ok(Math.abs(heights[i] - heights[i - 1]) <= bankSlope * (east + north) * 1.01, `step ${i}`)
  }
  assert.ok(Math.max(...heights) > 0, 'the transect reaches raised ground')
})

/** Whether a point lies in a landscape cell, by the even-odd rule over all its rings. */
function includesPoint({ type, coordinates }, [x, y]) {
  let result = false
  for (const ring of (type === 'MultiPolygon' ? coordinates : [coordinates]).flat()) {
    for (let i = 1; i < ring.length; i++) {
      const [x1, y1] = ring[i - 1]
      const [x2, y2] = ring[i]
      if ((y1 > y) !== (y2 > y) && x < x1 + (y - y1) * (x2 - x1) / (y2 - y1)) result = !result
    }
  }
  return result
}

test('a relief tile keeps its water level, never rises above a cell and climbs no faster than a bank', () => {
  const z = 14
  const [x, y] = tileOf(rialto, z)
  const size = 64
  const tile = reliefTile('c700', 'working', z, x, y, size)
  const pixelMetres = 40075016.686 * Math.cos(45.44 * Math.PI / 180) / 2 ** z / size
  const heights = new Map(reliefCells('c700', 'working').map(({ id, height }) => [id, height]))
  const cells = earlyLandscape('c700', 'working').features
  let water = 0
  for (let row = 0; row < size; row += 3) {
    for (let column = 0; column < size; column += 3) {
      const cell = cells.find(({ geometry }) => includesPoint(geometry, pixelPoint(z, x, y, column, row, size)))
      const drawn = tile[row * size + column]
      assert.ok(drawn <= heights.get(cell.id) + 1e-4, `${column}, ${row} rises above ${cell.id}`)
      if (heights.get(cell.id) === 0) {
        assert.equal(drawn, 0, `${column}, ${row} in ${cell.id}`)
        water++
      }
    }
  }
  assert.ok(water > 0 && tile.some(height => height > 0), 'the tile holds water and raised ground')
  for (let row = 0; row < size; row++) {
    for (let column = 1; column < size; column++) {
      assert.ok(Math.abs(tile[row * size + column] - tile[row * size + column - 1]) <= bankSlope * pixelMetres * 1.01)
    }
  }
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

test('the lagoon notes explain the vertical scale in both languages', async () => {
  const { earlyEditions } = await import('../src/early-editions.js')
  const { earlyEditionNotes } = await import('../src/early-reader.js')
  for (const [locale, phrase] of [['en', 'same vertical scale'], ['it', 'stessa scala verticale']]) {
    for (const era of earlyEditions(/** @type {'en' | 'it'} */ (locale))) {
      const notes = earlyEditionNotes(era, locale)
      assert.equal(notes.includes(phrase), reliefEditions.includes(era.id), `${locale} ${era.id}`)
    }
  }
})

/** The height MapLibre draws at a point: its zoom 14 tiles, with pixel i of a tile at i / 512 of the tile, read between pixels. */
function drawnHeight(eraId, water, [lng, lat]) {
  const scale = 2 ** 14 * 512
  const fx = (lng + 180) / 360 * scale
  const fy = (1 - Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) / Math.PI) / 2 * scale
  const pixel = (px, py) => reliefTile(eraId, water, 14, Math.floor(px / 512), Math.floor(py / 512))[(py % 512) * 512 + px % 512]
  const [x, y] = [Math.floor(fx), Math.floor(fy)]
  const [tx, ty] = [fx - x, fy - y]
  const top = pixel(x, y) * (1 - tx) + pixel(x + 1, y) * tx
  const bottom = pixel(x, y + 1) * (1 - tx) + pixel(x + 1, y + 1) * tx
  return top * (1 - ty) + bottom * ty
}

test('a scene\'s sampler reads the drawn heights in degrees and in Mercator units, across the tiles\' edges', () => {
  const ground = reliefSampler('c1160', 'high')
  const [column, row] = tileOf(rialto, 14)
  let raised = 0
  for (const [x, y] of [[0.5, 0.5], [0.99999, 0.5], [1.4, 0.3], [0.7, 0.99999], [-0.3, 0.4], [0.5, 0.5]]) {
    const [mx, my] = [(column + x) / 2 ** 14, (row + y) / 2 ** 14]
    const lngLat = [mx * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * my))) * 180 / Math.PI]
    const drawn = drawnHeight('c1160', 'high', lngLat)
    raised += Number(drawn > 0)
    assert.ok(Math.abs(ground(lngLat) - drawn) < 1e-6, `${x}, ${y}`)
    assert.ok(Math.abs(ground.mercator(mx, my) - drawn) < 1e-6, `${x}, ${y} in Mercator units`)
  }
  assert.ok(raised > 1, 'the points reach raised ground')
})

test('an extrusion\'s shadow and a landmark stand on the heights MapLibre draws', async () => {
  const { earlySiteFeatures } = await import('../src/early-sites.js')
  const houses = earlySiteFeatures('c540').features.find(({ properties }) => properties.id === 'torcello-north-timber-houses')
  const polygons = houses.geometry.type === 'Polygon' ? [houses.geometry.coordinates] : houses.geometry.coordinates
  for (const [ring] of polygons) {
    // MapLibre leaves out the point that closes the ring.
    const points = ring.slice(0, -1)
    const mean = [0, 1].map(axis => points.reduce((sum, point) => sum + point[axis], 0) / points.length)
    assert.ok(Math.abs(footprintGround('c540', 'working')(ring) - drawnHeight('c540', 'working', mean)) < 0.01, String(mean))
  }
  const hall = [12.39982, 45.54632]
  assert.ok(Math.abs(reliefHeight('c540', 'working', hall) - drawnHeight('c540', 'working', hall)) < 0.01)
})

test('beyond the model\'s frame the ground lies at the water', () => {
  // The zoom 11 tile on the western frame at Rialto's latitude holds the c. 840 mainland.
  const z = 11
  const [x, y] = tileOf([12.24, 45.45], z)
  const size = 128
  const tile = reliefTile('c840', 'working', z, x, y, size)
  let inside = 0
  // MapLibre blends neighbouring pixels, so the ground reaches the water by the frame when the
  // first pixel at or past it is still at the water.
  const pixelDegrees = 360 / 2 ** z / size
  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      const [lng] = pixelPoint(z, x, y, column, row, size)
      if (lng < 12.24 + pixelDegrees) assert.equal(tile[row * size + column], 0, `${column}, ${row}`)
      else inside = Math.max(inside, tile[row * size + column])
    }
  }
  assert.ok(inside > 0, 'the mainland inside the frame stands up')
})
