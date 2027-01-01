import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import maplibregl from 'maplibre-gl'
import Pbf from 'pbf'
import { cityStyle } from '../src/city-style.js'
import { cityTileSet } from '../src/city-tile-sets.js'
import { editionTable } from '../src/evidence-editions.js'

const slots = editionTable.map(({ slot }) => slot)

test('city building tiles cover the style bounds and retain dated extrusion data', () => {
  globalThis.location ??= new URL('https://example.com')
  const source = cityStyle('today').sources.buildings
  assert.equal(source.type, 'vector')
  const [west, south, east, north] = source.bounds
  const nw = maplibregl.MercatorCoordinate.fromLngLat([west, north])
  const se = maplibregl.MercatorCoordinate.fromLngLat([east, south])
  const tiers = new Set()
  let hasDatedVolume = false
  for (let z = source.minzoom; z <= source.maxzoom; z++) {
    const world = 2 ** z
    for (let x = Math.floor(nw.x * world); x < Math.ceil(se.x * world); x++) {
      for (let y = Math.floor(nw.y * world); y < Math.ceil(se.y * world); y++) {
        const url = source.tiles[0].replace('{z}', z).replace('{x}', x).replace('{y}', y)
        // The build cuts each tile set from the baked tiles (scripts/city-tile-sets.mjs).
        const tilePath = new URL(`../public${new URL(url).pathname.replace('/' + cityTileSet('today') + '/', '/')}`, import.meta.url)
        // Pbf 4 reads doubles using a view starting at byte zero.
        const bytes = Uint8Array.from(readFileSync(tilePath))
        const tile = new VectorTile(new Pbf(bytes))
        if (z !== source.maxzoom || !tile.layers.buildings) continue
        const layer = tile.layers.buildings
        assert.equal(layer.version, 2)
        for (let i = 0; i < layer.length; i++) {
          const feature = layer.feature(i)
          const { tier, first, last, height, base, tone } = feature.properties
          assert.equal(feature.type, 3)
          assert.ok(slots.includes(first) && slots.includes(last) && first <= last)
          assert.ok(Number.isFinite(base) && Number.isFinite(height) && height > base)
          assert.ok(Number.isInteger(tone) && 0 <= tone && tone <= 5)
          if (!tiers.has(tier)) {
            assert.ok(feature.loadGeometry().some((ring) => ring.length >= 4))
            tiers.add(tier)
          }
          hasDatedVolume ||= first > 0 || last < 7
        }
      }
    }
  }
  assert.deepEqual(tiers, new Set(['wall', 'roof', 'ridge', 'spire-overview', 'belfry-overview', 'belfry-detail']))
  assert.ok(hasDatedVolume)
})
