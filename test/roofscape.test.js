import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { gunzipSync } from 'node:zlib'
import maplibregl from 'maplibre-gl'
import { Scene } from 'three'
import { camerlenghiId, camerlenghiRise, liftCamerlenghiRoof } from '../src/camerlenghi-1913.js'
import { attachRoofscape, roofscapeBuffers, roofscapeMinZoom } from '../src/roofscape.js'

const { LngLatBounds, MercatorCoordinate } = maplibregl
const assets = new URL('../public/roofscape/', import.meta.url)
const index = JSON.parse(await readFile(new URL('index.json', assets), 'utf8'))
// Today carries the pipeline heights, including tagged bell towers. A roof adds at most 4.4 m of rise
// above the 0.13 m eaves offset, so no roof vertex may rise more than 5 m above the tallest wall.
const todayHeights = JSON.parse(gunzipSync(await readFile(new URL('../data/period-city/today-heights.json.gz', import.meta.url))))
const tallestWall = Math.max(38, ...Object.values(todayHeights).map(row => row.height))
const readChunk = async id => JSON.parse(gunzipSync(await readFile(new URL(id + '.json.gz', assets))))

test('the keyed Camerlenghi roof rises with its 1913 frontage after ordinary roof rebatching', async () => {
  const batches = await readChunk('0_0')
  const palace = batches.filter(batch => batch[5] === camerlenghiId)
  assert.equal(palace.length, 1)
  const [batch] = palace
  assert.deepEqual([batch[3].length, batch[4].length], [22 * 9, 3 * 6])
  const raised = liftCamerlenghiRoof(batches, index.quantization)
  for (const [i, original] of batches.entries()) {
    if (original !== batch) {
      assert.equal(raised[i], original)
      continue
    }
    for (const axis of [3, 4]) {
      assert.deepEqual(raised[i][axis], original[axis].map((value, j) =>
        j % 3 === 2 ? value + camerlenghiRise * index.quantization : value))
    }
    assert.equal(raised[i][5], camerlenghiId)
  }
})

test('dated footprint batches produce bounded and sloped roof meshes', async () => {
  let roofsWithRidges = 0
  let changingChunks = 0
  for (const [id, x, y, west, south, east, north] of index.chunks) {
    const source = await readChunk(id)
    const early = roofscapeBuffers(source, 0, index.quantization)
    const modern = roofscapeBuffers(source, 7, index.quantization)
    if (early.positions.length !== modern.positions.length) changingChunks++
    for (const { positions, colors, ridges } of [early, modern]) {
      assert.equal(positions.length % 9, 0)
      assert.equal(colors.length, positions.length)
      assert.equal(ridges.length % 6, 0)
      if (ridges.length) roofsWithRidges++
      for (let i = 0; i < positions.length; i += 3) {
        assert.ok(positions[i] + x >= west - 0.05 && positions[i] + x <= east + 0.05)
        assert.ok(positions[i + 1] + y >= south - 0.05 && positions[i + 1] + y <= north + 0.05)
        assert.ok(positions[i + 2] > 0 && positions[i + 2] < tallestWall + 5)
      }
    }
  }
  assert.ok(changingChunks > 5)
  assert.ok(roofsWithRidges > 10)

  const chunk = index.chunks.find(([, , , w, s, e, n]) => w < 0 && e > 0 && s < 0 && n > 0)
  const { positions } = roofscapeBuffers(await readChunk(chunk[0]), 0, index.quantization)
  assert.ok(positions.some((z, i) => i % 9 === 2 && z !== positions[i + 3] && z !== positions[i + 6]))
})

test('roofscape loads near the viewport and disposes its groups on removal', async context => {
  const downloads = []
  context.mock.method(globalThis, 'fetch', async path => {
    downloads.push(path)
    const data = await readFile(new URL(path.replace('/roofscape/', ''), assets))
    if (path.endsWith('.gz') && downloads.length % 2 === 0) {
      return new Response(gunzipSync(data), { headers: { 'content-encoding': 'gzip' } })
    }
    return new Response(data)
  })
  let zoom = roofscapeMinZoom - 1
  let moving
  let ready
  const rendered = new Promise(resolve => { ready = resolve })
  const map = {
    getZoom: () => zoom,
    getBounds: () => new LngLatBounds([12.3357, 45.4378], [12.3364, 45.4383]),
    on: (event, cb) => { assert.equal(event, 'moveend'); moving = cb },
    off: (event, cb) => { assert.equal(event, 'moveend'); assert.equal(moving, cb); moving = undefined },
    triggerRepaint: () => ready(),
  }
  const scene = new Scene()
  const origin = MercatorCoordinate.fromLngLat(index.origin)
  let material
  const dispose = attachRoofscape(map, scene, 'c1729', origin, origin.meterInMercatorCoordinateUnits(), value => {
    material = value
  })
  assert.equal(downloads.length, 0)
  zoom = roofscapeMinZoom
  await moving()
  await rendered
  const groups = scene.children.length
  assert.ok(groups > 0 && groups < index.chunks.length)
  assert.ok(scene.children.every(group => group.children.length <= 2))
  assert.equal(downloads.length, groups + 1)

  let discarded = false
  scene.children[0].children[0].geometry.addEventListener('dispose', () => { discarded = true })
  let released = false
  material.addEventListener('dispose', () => { released = true })
  dispose()
  assert.equal(scene.children.length, 0)
  assert.equal(moving, undefined)
  assert.ok(discarded && released)
})
