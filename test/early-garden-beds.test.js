import assert from 'node:assert/strict'
import test from 'node:test'
import maplibregl from 'maplibre-gl'

const size = 256
const names = ['garden', 'garden-far']

/** A canvas that keeps every drawing call. */
class RecordingCanvas {
  calls = []
  getContext() {
    return new Proxy({}, {
      get: (_, name) => (...args) => {
        this.calls.push([name, args])
        if (name === 'createImageData') return { data: new Uint8ClampedArray(args[0] * args[1] * 4) }
      },
      set: () => true,
    })
  }
}

/** The drawing calls of each garden tile, from a fresh copy of the module. */
async function gardenTiles(copy) {
  const saved = [globalThis.OffscreenCanvas, globalThis.createImageBitmap]
  globalThis.OffscreenCanvas = /** @type {any} */ (RecordingCanvas)
  globalThis.createImageBitmap = /** @type {any} */ (async sheet => sheet)
  try {
    await import('../src/early-textures.js?copy=' + copy)
    const load = /** @type {any} */ (maplibregl).config.REGISTERED_PROTOCOLS['early-texture']
    const { data: index } = await load({ url: 'early-texture://lagoon.json' })
    const { data: sheet } = await load({ url: 'early-texture://lagoon.png' })
    return names.map(name => sheet.calls.find(([call, [, x, y]]) =>
      call === 'drawImage' && x === index[name].x && y === index[name].y)[1][0].calls)
  } finally {
    [globalThis.OffscreenCanvas, globalThis.createImageBitmap] = saved
  }
}

const tiles = await gardenTiles(1)
const dots = calls => calls.filter(([call]) => call === 'arc').map(([, args]) => args)

test('the garden is drawn alike each time, in a few fills', async () => {
  const plain = drawn => drawn.map(calls => calls.map(([call, args]) => [call, args.filter(arg => typeof arg === 'number')]))
  assert.deepEqual(plain(await gardenTiles(2)), plain(tiles))
  for (const calls of tiles) {
    assert.ok(calls.filter(([call]) => call === 'fill' || call === 'stroke').length <= 6)
  }
})

test('each plant cut by an edge of the garden tile continues at the opposite edge', () => {
  for (const calls of tiles) {
    const key = (x, y, r) => [x, y, r].map(value => value.toFixed(6)).join()
    const drawn = new Set(dots(calls).map(dot => key(dot[0], dot[1], dot[2])))
    let cut = 0
    for (const [x, y, r] of dots(calls)) {
      // A copy that lies wholly outside the tile shows nothing.
      if (x < -r || x > size + r || y < -r || y > size + r) continue
      const dx = x < r ? size : x > size - r ? -size : 0
      const dy = y < r ? size : y > size - r ? -size : 0
      if (dx) assert.ok(drawn.has(key(x + dx, y, r)), `${x} ${y}`)
      if (dy) assert.ok(drawn.has(key(x, y + dy, r)), `${x} ${y}`)
      if (dx || dy) cut++
    }
    assert.ok(cut > 0)
  }
})

test('the breaks in the garden rows never line up into the edges of blocks', () => {
  for (const calls of tiles) {
    // The last three fills are the leaves, over the soil and its shade.
    const fills = calls.flatMap(([call], i) => call === 'fill' ? [i] : [])
    const leaves = dots(calls.slice(fills.at(-4)))
    const columns = new Array(size / 4).fill(0)
    for (const [x] of leaves) if (x >= 0 && x < size) columns[Math.floor(x / 4)]++
    const mean = leaves.length / columns.length
    assert.ok(Math.min(...columns) > mean * 0.4, `${Math.min(...columns)} of ${mean}`)
  }
})
