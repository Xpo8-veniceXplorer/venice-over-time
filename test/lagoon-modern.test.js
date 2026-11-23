import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import { validateStyleMin } from '@maplibre/maplibre-gl-style-spec'
import maplibregl from 'maplibre-gl'
import Pbf from 'pbf'
import { earlyPlaces } from '../src/early-editions.js'
import { modernBounds, modernStyle } from '../src/modern.js'
import { earlyBounds } from '../src/state.js'

test('only the lagoon modern style expands the OpenFreeMap source', () => {
  globalThis.location ??= new URL('https://example.com')
  const city = modernStyle()
  const lagoon = modernStyle({ lagoon: true })
  const citySource = city.sources.venice
  const source = lagoon.sources.venice
  assert.deepEqual(validateStyleMin(lagoon), [])
  assert.deepEqual(citySource.bounds, [12.275, 45.407, 12.395, 45.462])
  assert.equal(citySource.bounds, modernBounds)
  assert.equal(citySource.minzoom, 11)
  assert.deepEqual(source.bounds, earlyBounds)
  assert.equal(source.minzoom, 9)
  assert.equal(source.maxzoom, 14)
  assert.equal(source.maxzoom, citySource.maxzoom)
  assert.deepEqual(source.tiles, citySource.tiles)
})

test('the lagoon extract covers each source zoom and contains geometry at Altinum and Torcello', () => {
  globalThis.location ??= new URL('https://example.com')
  const source = modernStyle({ lagoon: true }).sources.venice
  const [west, south, east, north] = source.bounds
  const nw = maplibregl.MercatorCoordinate.fromLngLat([west, north])
  const se = maplibregl.MercatorCoordinate.fromLngLat([east, south])
  const comparisonPoints = ['early-altinum', 'early-torcello'].map((id) => {
    const { coordinate } = earlyPlaces.find((place) => place.id === id)
    return maplibregl.MercatorCoordinate.fromLngLat(coordinate)
  })

  for (let z = source.minzoom; z <= source.maxzoom; z++) {
    const world = 2 ** z
    for (let x = Math.floor(nw.x * world); x < Math.ceil(se.x * world); x++) {
      for (let y = Math.floor(nw.y * world); y < Math.ceil(se.y * world); y++) {
        const url = source.tiles[0].replace('{z}', z).replace('{x}', x).replace('{y}', y)
        const path = new URL(url).pathname
        const bytes = Uint8Array.from(readFileSync(new URL(`../public${path}`, import.meta.url)))
        const { layers } = new VectorTile(new Pbf(bytes))
        assert.ok(Object.keys(layers).length, path)
        if (!comparisonPoints.some((point) => Math.floor(point.x * world) === x &&
          Math.floor(point.y * world) === y)) continue

        for (const name of z === source.maxzoom ? ['water', 'transportation', 'building'] : ['water', 'transportation']) {
          const layer = layers[name]
          assert.ok(layer?.length, `${path} ${name}`)
          assert.ok(layer.feature(0).loadGeometry().some((line) => line.length > 1), `${path} ${name}`)
        }
      }
    }
  }
})
