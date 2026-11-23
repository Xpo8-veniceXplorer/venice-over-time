import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import maplibregl from 'maplibre-gl'
import Pbf from 'pbf'
import { cityStyle } from '../src/city-style.js'

test('the 1808 reference preserves source classes and IDs across its published tile bounds', () => {
  globalThis.location ??= new URL('https://example.com')
  const normal = cityStyle('1846')
  assert.equal(normal.sources.cadastre, undefined)
  const style = cityStyle('1846', { cadastre: true })
  const source = style.sources.cadastre
  assert.equal(source.type, 'vector')
  assert.ok(style.layers.some(({ id }) => id === 'cadastre-fill'))
  assert.ok(style.layers.every(({ type }) => type !== 'fill-extrusion'))
  const expected = JSON.parse(readFileSync(new URL('../public/cadastre/source.json', import.meta.url), 'utf8'))
  assert.deepEqual(source.bounds, expected.bounds)
  const [west, south, east, north] = source.bounds
  const nw = maplibregl.MercatorCoordinate.fromLngLat([west, north])
  const se = maplibregl.MercatorCoordinate.fromLngLat([east, south])
  let tiles = 0
  let tileBytes = 0
  for (let z = source.minzoom; z <= source.maxzoom; z++) {
    const unique = new Map()
    const world = 2 ** z
    for (let x = Math.floor(nw.x * world); x < Math.ceil(se.x * world); x++) {
      for (let y = Math.floor(nw.y * world); y < Math.ceil(se.y * world); y++) {
        const url = source.tiles[0].replace('{z}', z).replace('{x}', x).replace('{y}', y)
        const tilePath = new URL(`../public${new URL(url).pathname}`, import.meta.url)
        const bytes = Uint8Array.from(readFileSync(tilePath))
        const layer = new VectorTile(new Pbf(bytes)).layers.parcels
        tiles++
        tileBytes += bytes.length
        for (let i = 0; i < (layer?.length ?? 0); i++) {
          const feature = layer.feature(i)
          const { id, kind, height } = feature.properties
          assert.equal(feature.type, 3)
          assert.match(id, /^(way|relation)\//)
          assert.equal(height, undefined)
          if (unique.has(id)) assert.equal(unique.get(id), kind)
          unique.set(id, kind)
        }
      }
    }
    const counts = {}
    for (const kind of unique.values()) counts[kind] = (counts[kind] ?? 0) + 1
    assert.equal(unique.size, expected.features)
    assert.deepEqual(counts, expected.counts)
  }
  assert.equal(tiles, expected.tiles)
  assert.equal(tileBytes, expected.tileBytes)
})
