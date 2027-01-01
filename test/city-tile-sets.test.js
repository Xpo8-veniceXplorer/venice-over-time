import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import { featureFilter } from '@maplibre/maplibre-gl-style-spec'
import Pbf from 'pbf'
import { splitCityTile } from '../scripts/city-tile-sets.mjs'
import { cityStyle } from '../src/city-style.js'
import { cityTileSet, cityTileSets } from '../src/city-tile-sets.js'
import { evidenceEditionIds } from '../src/evidence-editions.js'

globalThis.location ??= new URL('https://example.com')

const baked = key => readFileSync(new URL(`../public/city/tiles/${key}.pbf`, import.meta.url))

/** A tile's buildings in order, each with the exact bytes of its geometry. @param {Uint8Array} bytes */
function buildings(bytes) {
  // Pbf 4 reads doubles using a view starting at byte zero.
  const layer = new VectorTile(new Pbf(Uint8Array.from(bytes))).layers.buildings
  return Array.from({ length: layer?.length ?? 0 }, (_, index) => {
    const { type, properties, _pbf: pbf, _geometry: start } = /** @type {any} */ (layer.feature(index))
    pbf.pos = start
    return { type, properties, geometry: Buffer.from(pbf.readBytes()).toString('base64') }
  })
}

test('every city edition belongs to one tile set, and its style asks for that set', () => {
  assert.deepEqual(Object.values(cityTileSets).flat().sort(), [...evidenceEditionIds].sort())
  for (const id of evidenceEditionIds) {
    const { buildings: source } = cityStyle(id).sources
    assert.ok(source.type === 'vector' && source.tiles[0].endsWith(`/city/tiles/${cityTileSet(id)}/{z}/{x}/{y}.pbf`), id)
  }
  // scripts/city-audit-tiles.mjs reads the numbered directories as zooms.
  for (const set of Object.keys(cityTileSets)) assert.doesNotMatch(set, /^\d+$/)
})

test('each edition’s layers draw the same buildings, in the same order, from its set as from the baked tiles', () => {
  for (const key of ['12/2189/1465', '15/17506/11731', '16/35013/23461']) {
    const whole = buildings(baked(key))
    const cut = Object.fromEntries(Object.entries(splitCityTile(baked(key))).map(([set, bytes]) => [set, buildings(bytes)]))
    for (const id of evidenceEditionIds) {
      const part = cut[cityTileSet(id)]
      assert.ok(part.length < whole.length, `${key} ${id}`)
      for (const options of [{}, { grade: 'height' }, { tracings: true }]) {
        for (const layer of cityStyle(id, options).layers) {
          if (!('source' in layer) || layer.source !== 'buildings') continue
          const { filter } = featureFilter(layer.filter)
          const drawn = features => features.filter(feature => filter({ zoom: 16 }, /** @type {any} */ (feature)))
          assert.deepEqual(drawn(part), drawn(whole), `${key} ${id} ${layer.id}`)
        }
      }
    }
  }
})

test('a set without buildings in a tile keeps the baked empty layer', () => {
  const key = '16/35013/23461'
  const { e1500 } = splitCityTile(baked(key))
  const [beyond] = Object.values(splitCityTile(baked('16/34998/23448')))
  assert.equal(new VectorTile(new Pbf(e1500)).layers.buildings.version, 2)
  assert.deepEqual(buildings(beyond), [])
  assert.ok(beyond.length > 0)
})
