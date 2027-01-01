import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { gunzipSync, gzipSync } from 'node:zlib'
import maplibregl from 'maplibre-gl'
import { Scene } from 'three'
import { editionTable } from '../src/evidence-editions.js'
import { rialtoCoppiChunk, rialtoCoppiCoordinates } from '../src/rialto-coppi.js'
import { packRoofs, unpackRoofs } from '../src/roof-packing.js'
import { attachRoofscape, chunkRoofMasks, roofscapeBuffers } from '../src/roofscape.js'

const assets = new URL('../public/roofscape/', import.meta.url)
const readChunk = name => JSON.parse(gunzipSync(readFileSync(new URL(name, assets))))
// As the page receives them.
const unpacked = batches => unpackRoofs(JSON.parse(JSON.stringify(packRoofs(batches))))
const plain = batches => batches.map(batch => batch.map(value => value instanceof Int32Array ? Array.from(value) : value))
const same = (a, b) => a.length === b.length && a.every((value, i) => value === b[i])

test('every roof chunk unpacks to exactly the batches it was packed from', () => {
  const names = readdirSync(assets).filter(name => name.endsWith('.json.gz'))
  assert.ok(names.length > 200)
  for (const name of names) {
    const batches = readChunk(name)
    const packed = unpacked(batches)
    assert.equal(packed.length, batches.length)
    for (const [i, [first, last, bin, vertices, lines, ...rest]] of batches.entries()) {
      const batch = packed[i]
      // deepEqual is slow on lists this long.
      assert.ok(same(vertices, batch[3]) && same(lines, batch[4]), name + ' batch ' + i)
      assert.deepEqual([...batch.slice(0, 3), ...batch.slice(5)], [first, last, bin, ...rest])
    }
  }
})

test('packing keeps empty lists, references, far repeats and the largest steps', () => {
  const triangle = (x, y, z) => [x, y, z, x + 16, y, z, x, y + 16, z + 9]
  const spread = Array.from({ length: 100 }, (_, i) => triangle(i * 40, 0 - i, 50)).flat()
  const reference = ['a', 0, 9, 1, 2, null, 7, null, { roof_grade: 'B' }]
  for (const batches of [
    [],
    [[0, 7, 3, [], []]],
    [[0, 0.5, 1, triangle(-30000, 30000, 0), [], [reference]], [1, 7, 1, triangle(-30000, 30000, 12), [0, 0, 5, 9, 9, 5], null, [reference]]],
    // The first corner comes back after 300 others, from another plan.
    [[0, 7, 0, [...spread, 0, 0, 50, 3, 3, 50, 7, 1, 50], [0, 0, 50, 16, 0, 50, 0, 0, 50, 16, 0, 50], 'key']],
  ]) assert.deepEqual(plain(unpacked(batches)), batches)
  assert.throws(() => packRoofs([[0, 7, 0, triangle(0.5, 0, 0), []]]), /whole number/)
  assert.throws(() => packRoofs([[0, 7, 0, triangle(40000, 0, 0), []]]), /out of range/)
})

test('unpacked roofs build the same meshes and roof tiles as the baked batches', () => {
  const batches = readChunk(rialtoCoppiChunk + '.json.gz')
  const packed = unpacked(batches)
  for (const { id, slot } of editionTable) {
    const expected = roofscapeBuffers(batches, slot, 16)
    assert.deepEqual(roofscapeBuffers(packed, slot, 16), expected)
    if (!['1500', 'c1729', 'today'].includes(id)) continue
    const tiles = rialtoCoppiCoordinates(expected.positions, batches, id, slot, 16)
    assert.ok(tiles)
    assert.deepEqual(rialtoCoppiCoordinates(expected.positions, packed, id, slot, 16), tiles)
  }
})

test('the scene draws packed chunks and asks again for one that arrived damaged', async context => {
  const { LngLatBounds, MercatorCoordinate } = maplibregl
  const index = JSON.parse(readFileSync(new URL('index.json', assets), 'utf8'))
  let damaged = true
  context.mock.method(globalThis, 'fetch', async path => {
    const name = path.replace('/roofscape/', '')
    if (name === 'index.json') return new Response(readFileSync(new URL(name, assets)))
    const file = gzipSync(JSON.stringify(packRoofs(readChunk(name))))
    return new Response(damaged ? file.subarray(0, file.length / 2) : file)
  })
  const errors = []
  const map = {
    getZoom: () => 17,
    getCenter: () => ({ lng: 12.33575, lat: 45.43785 }),
    getBounds: () => new LngLatBounds([12.3357, 45.4378], [12.3358, 45.4379]),
    on: () => {}, off: () => {}, triggerRepaint: () => {},
    fire: (_, { error }) => errors.push(error),
  }
  const scene = new Scene()
  const origin = MercatorCoordinate.fromLngLat(index.origin)
  const mount = () => {
    let dispose
    return new Promise(resolve => {
      dispose = attachRoofscape(map, scene, '1846', origin, origin.meterInMercatorCoordinateUnits(), undefined,
        busy => { if (!busy) resolve(() => dispose()) })
    })
  }
  const leave = await mount()
  assert.ok(errors.length > 0)
  assert.equal(scene.children.length, 0)
  leave()

  damaged = false
  const failures = errors.length
  const dispose = await mount()
  assert.equal(errors.length, failures)
  assert.equal(scene.children.length, failures)
  for (const group of scene.children) {
    const [id, x, y] = index.chunks.find(([, x, y]) => Math.abs(x - group.position.x) < 1e-3 && Math.abs(y - group.position.y) < 1e-3)
    const { positions } = roofscapeBuffers(readChunk(id + '.json.gz'), 2, index.quantization, chunkRoofMasks(index.origin, x, y, '1846'))
    assert.deepEqual(group.children[0].geometry.getAttribute('position').array, new Float32Array(positions))
  }
  dispose()
})
