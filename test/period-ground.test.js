import assert from 'node:assert/strict'
import test from 'node:test'
import { createPropertyExpression, latest } from '@maplibre/maplibre-gl-style-spec'
import { cityStyle } from '../src/city-style.js'
import { earlyStyle } from '../src/early-style.js'
import { clipPolygon } from '../src/ground-relief.js'
import { earlyGroundPlan, groundColour, groundPlan, groundTexels, groundTriangles, herringbone, patternImage, tileSides, trachyteCourses } from '../src/period-ground.js'

globalThis.location ??= /** @type {any} */ (new URL('https://atlas.test/'))
const editions = ['1500', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']

/** The mean colour of a material's panel. */
function mean(material) {
  const { data } = groundTexels(material)
  const sum = [0, 0, 0]
  for (let i = 0; i < data.length; i += 4) for (let c = 0; c < 3; c++) sum[c] += data[i + c]
  return sum.map(value => value / (data.length / 4))
}

test('the herringbone repeats exactly across its panel, so the texture has no seam', () => {
  const panel = groundTexels('brick').metres
  for (let i = 0; i < 500; i++) {
    // Off the lattice's own corners, where a point lies exactly on a joint.
    const [x, y] = [(0.0123 + i * 0.6180339) % panel, (0.0071 + i * 0.4142135) % panel]
    const brick = herringbone(x, y)
    assert.deepEqual(herringbone(x + panel, y).key, brick.key, `${x} ${y}`)
    assert.deepEqual(herringbone(x, y + panel).key, brick.key, `${x} ${y}`)
    assert.ok(brick.along >= 0 && brick.along < 4 && brick.across >= 0 && brick.across < 1, `${x} ${y}`)
  }
})

test('each brick of the herringbone is four widths long and one wide', () => {
  // Walk along the length of one flat brick: the key holds for four widths, then changes.
  const width = 0.065
  const start = herringbone(0.3, 0.3)
  const step = Math.SQRT1_2 * width / 50
  const keys = new Set()
  for (let i = -300; i <= 300; i++) {
    const t = i * step
    const point = herringbone(0.3 + t, 0.3 + t)
    if (String(point.key) === String(start.key)) keys.add(i)
  }
  const span = (Math.max(...keys) - Math.min(...keys) + 1) * step * Math.SQRT2 / width
  assert.ok(Math.abs(span - (start.upright ? 1 : 4)) < 0.1, String(span))
})

test('the trachyte courses close their panel with slabs of a believable length', () => {
  const panel = groundTexels('trachyte').metres
  for (const slabs of trachyteCourses()) {
    for (let i = 1; i < slabs.length; i++) assert.equal(slabs[i][0], slabs[i - 1][1])
    assert.ok(Math.abs(slabs.at(-1)[1] - slabs[0][0] - panel) < 1e-9)
    // The last slab of a course takes up the remainder, up to 0.4 m more than the longest cut.
    for (const [start, end] of slabs) assert.ok(end - start >= 0.4 && end - start <= 1.5, String(end - start))
  }
  // Running courses: no two neighbouring courses start their slabs at the same place.
  const starts = trachyteCourses().map(slabs => slabs[0][0])
  for (let i = 1; i < starts.length; i++) assert.notEqual(starts[i], starts[i - 1])
})

test('the materials keep their colours: warm brick, grey trachyte, sandy earth', () => {
  const [br, bg, bb] = mean('brick')
  assert.ok(br > bg + 25 && bg > bb, `brick ${[br, bg, bb]}`)
  const [tr, tg, tb] = mean('trachyte')
  assert.ok(Math.abs(tr - tb) < 15 && tr > 130 && tr < 180, `trachyte ${[tr, tg, tb]}`)
  const [er, eg, eb] = mean('earth')
  assert.ok(er > eg && eg > eb && er - eb > 25, `earth ${[er, eg, eb]}`)
  // The medieval ground is trodden earth near the pale settled ground it covers (#c4baa9).
  const [mr, mg, mb] = mean('trodden')
  assert.ok(mr > mg && mg > mb && Math.abs(mr - 0xc4) < 20 && Math.abs(mb - 0xa9) < 25, `trodden ${[mr, mg, mb]}`)
  for (const material of ['brick', 'trachyte', 'earth', 'trodden', 'macro']) {
    const { data, size } = groundTexels(material)
    assert.equal(data.length, size * size * 4, material)
    // Power-of-two panels, so the GPU can mipmap them.
    assert.equal(Math.log2(size) % 1, 0, material)
    for (let i = 3; i < data.length; i += 4) assert.equal(data[i], 255, material)
  }
})

test('the pattern of a dated layer names each feature’s ground as the map evaluates it', () => {
  for (const eraId of editions) {
    for (const layer of cityStyle(eraId).layers) {
      const pattern = layer.type === 'fill' && layer.paint?.['fill-pattern']
      if (!pattern || typeof pattern === 'string') continue
      const expression = createPropertyExpression(pattern, latest.paint_fill['fill-pattern'])
      for (const kind of ['land', 'reclaimed', 'garden', 'rail', 'giudecca-c1863-group', 'giudecca-c1863-water', 'other']) {
        for (const zoom of [13, 18]) {
          const properties = { kind, first: 0, last: 9 }
          assert.equal(patternImage(pattern, properties, zoom),
            /** @type {any} */ (expression).value.evaluate({ zoom }, { type: 3, properties }).name, `${eraId} ${layer.id} ${kind}`)
        }
      }
    }
  }
})

test('features keep their ground: paving and earth as textures, anything else its own colour', () => {
  assert.deepEqual(groundColour('city-ground-brick'), [-1, 0, 0])
  assert.deepEqual(groundColour('city-ground-trachyte-far'), [-1, 0, 0])
  assert.deepEqual(groundColour('city-ground-earth'), [-2, 0, 0])
  assert.deepEqual(groundColour('city-solid-#ff8000'), [1, 128 / 255, 0])
})

test('the true-size ground lies under the water and over every dated layer that paves its features', () => {
  for (const eraId of editions) {
    const style = cityStyle(eraId)
    const ids = style.layers.map(layer => layer.id)
    const plan = groundPlan(style.layers)
    // Under the water, and under the bare island ground inside the city rectangle.
    assert.equal(plan.base, 'city-ground-islands', eraId)
    assert.ok(ids.indexOf(plan.base) < ids.indexOf('city-water'), eraId)
    const overlaid = plan.overlays.map(({ layer }) => layer)
    for (const { layer, before } of plan.overlays) {
      // Each draws right above its layer, under anything drawn after it.
      assert.equal(ids.indexOf(before), ids.indexOf(layer === 'city-piazza-paving' && ids.includes(layer + '-pattern') ? layer + '-pattern' : layer) + 1, `${eraId} ${layer}`)
    }
    // Every fill that paves part of its features (each fill painting open ground does: test/city-ground.test.js).
    for (const layer of style.layers) {
      if (layer.type !== 'fill' || ['city-ground', 'city-ground-far'].includes(layer.id)) continue
      if (JSON.stringify(layer.paint?.['fill-pattern'] ?? '').includes('city-ground-')) assert.ok(overlaid.includes(layer.id), `${eraId} ${layer.id}`)
    }
    assert.ok(!overlaid.includes('city-overhangs'), eraId)
    // The city's dated layers carry island paved ground and Today's island campi beyond the rectangle.
    assert.ok(plan.overlays.every(({ cityOnly }) => !cityOnly), eraId)
    assert.equal(overlaid.includes('city-island-paving'), eraId === 'today', eraId)
    assert.equal(overlaid.includes('city-piazza-paving'), eraId !== 'c1729', eraId)
    // Today's bridges fade out for their 3D decks, so its overlay lays only the piers' paving.
    for (const { layer, groundOnly } of plan.overlays) assert.equal(groundOnly === true, layer === 'city-present-bridges', `${eraId} ${layer}`)
  }
  for (const options of [{ grade: 'appearance' }, { cadastre: true }, { tracings: true }]) {
    assert.deepEqual(groundPlan(cityStyle('1500', options).layers), { base: undefined, overlays: [] })
  }
})

/** The early style as the browser builds it, with its texture sprite available. */
function withTextures(run) {
  const saved = [globalThis.OffscreenCanvas, globalThis.createImageBitmap]
  globalThis.OffscreenCanvas = /** @type {any} */ (class {})
  globalThis.createImageBitmap = async () => /** @type {any} */ ({})
  try {
    return run()
  } finally {
    [globalThis.OffscreenCanvas, globalThis.createImageBitmap] = saved
  }
}

test('the medieval city lays trodden earth over its open ground and open sites, near and far', () => {
  for (const eraId of ['c1200', 'c1346']) {
    const style = withTextures(() => earlyStyle(eraId))
    const ids = style.layers.map(layer => layer.id)
    const plan = earlyGroundPlan(style.layers)
    assert.deepEqual(plan.map(({ layer }) => layer), ['early-texture-ground', 'early-site-texture-ground'], eraId)
    for (const { layer, before, fill, casters, cityOnly } of plan) {
      assert.equal(fill, 'earth')
      // The island settlements around the city keep their own ground.
      assert.equal(cityOnly, true)
      assert.deepEqual(casters, [layer + '-far', layer])
      assert.equal(ids.indexOf(before), ids.indexOf(layer) + 1)
      // The waterways and footprints that return above the ground textures still draw over it.
      assert.ok(ids.indexOf(before) <= ids.indexOf('early-site-water'), `${eraId} ${layer}`)
    }
    // A city edition's plan leaves the medieval style alone, and the inspection modes keep their palette.
    assert.deepEqual(groundPlan(style.layers), { base: undefined, overlays: [] })
    assert.deepEqual(earlyGroundPlan(withTextures(() => earlyStyle(eraId, { grade: 'appearance' })).layers), [])
  }
  // The earlier settlements keep their own settled ground.
  for (const eraId of ['421', 'c540', 'c700', 'c840']) assert.deepEqual(earlyGroundPlan(withTextures(() => earlyStyle(eraId)).layers), [], eraId)
})

test('an overlay keeps each tiled feature to its own tile, as the map clips its fills', () => {
  // The Arsenale divider of 1500 reaches into the neighbouring tile's buffer over the basin.
  const tile = { z: 16, x: 35015, y: 23459 }
  const sides = tileSides(tile)
  const n = 2 ** tile.z
  const west = tile.x / n * 360 - 180
  const east = (tile.x + 1) / n * 360 - 180
  const latitude = row => Math.atan(Math.sinh(Math.PI * (1 - 2 * row / n))) * 180 / Math.PI
  const [north, south] = [latitude(tile.y), latitude(tile.y + 1)]
  const margin = (east - west) * 0.05
  const buffered = [[west - margin, south - margin], [east + margin, south - margin], [east + margin, north + margin], [west - margin, north + margin]]
  const clipped = sides.reduce(clipPolygon, buffered)
  for (const [lng, lat] of clipped) {
    assert.ok(lng >= west - 1e-12 && lng <= east + 1e-12 && lat >= south - 1e-12 && lat <= north + 1e-12, `${lng} ${lat}`)
  }
  const xs = clipped.map(([lng]) => lng)
  const ys = clipped.map(([, lat]) => lat)
  assert.deepEqual([Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)].map(value => value.toFixed(10)),
    [west, east, south, north].map(value => value.toFixed(10)))
  // A ring wholly in the buffer drops out.
  assert.equal(sides.reduce(clipPolygon, [[east + margin / 4, south], [east + margin / 2, south], [east + margin / 2, north]]).length, 0)
})

test('a clipped ring that repeats its closing corner still triangulates its own holes', () => {
  // Clipping can close a ring on its first corner; triangulation drops that repeat.
  const outer = [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]]
  const hole = [[4, 4], [4, 6], [6, 6], [6, 4]]
  const corners = groundTriangles([outer, hole])
  let area = 0
  for (let i = 0; i < corners.length; i += 3) {
    const [[ax, ay], [bx, by], [cx, cy]] = corners.slice(i, i + 3)
    area += Math.abs((bx - ax) * (cy - ay) - (cx - ax) * (by - ay)) / 2
  }
  assert.equal(area, 100 - 4)
  // Every corner is a corner of the polygon.
  const known = new Set([...outer, ...hole].map(String))
  for (const corner of corners) assert.ok(known.has(String(corner)), String(corner))
})
