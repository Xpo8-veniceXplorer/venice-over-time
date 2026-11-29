// Bake dated water from the pinned native vector tiles. Run from city-geography.py.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { log } from 'node:console'
import { fileURLToPath, URL } from 'node:url'
import { join, dirname } from 'node:path'
import { argv } from 'node:process'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { GeoJSONVT } from '@maplibre/geojson-vt'
import { fromGeojsonVt } from '@maplibre/vt-pbf'
import { giudeccaWaterTile, modernPondIds } from '../src/giudecca-water.js'

const root = fileURLToPath(new URL('../public/', import.meta.url))
const [operation, input] = argv.slice(2)
if (operation === 'read') {
  const output = {}
  for (let z = 11; z <= 14; z++) {
    for (const column of readdirSync(join(root, 'modern', String(z)))) {
      for (const tile of readdirSync(join(root, 'modern', String(z), column))) {
        if (!tile.endsWith('.pbf') || !giudeccaWaterTile(z, Number(column), Number(tile.slice(0, -4)))) continue
        const path = join(String(z), column, tile)
        const layer = new VectorTile(new Pbf(readFileSync(join(root, 'modern', path)))).layers.water
        // The 1997 water leaves out the two modern garden ponds, whose IDs the dated tiles do not keep.
        output[path] = Array.from({ length: layer?.length ?? 0 }, (_, i) => layer.feature(i))
          .filter(feature => !modernPondIds.includes(Number(feature.properties.id)))
          .map(feature => feature.toGeoJSON(Number(column), Number(tile.slice(0, -4)), z).geometry)
      }
    }
  }
  log(JSON.stringify(output))
} else if (operation === 'write') {
  const extent = 4096
  const empty = { features: [] }
  for (const [tile, layers] of Object.entries(JSON.parse(readFileSync(input, 'utf8')))) {
    const [z, x, y] = tile.slice(0, -4).split('/').map(Number)
    const encoded = Object.fromEntries(Object.entries(layers).map(([id, geometries]) => {
      const features = geometries.map(geometry => ({
        type: 'Feature', geometry, properties: id === 'water' ? { dated: true } : {},
      }))
      const index = new GeoJSONVT({ type: 'FeatureCollection', features }, { maxZoom: 14, extent, buffer: 164, tolerance: 0 })
      return [id, index.getTile(z, x, y) ?? empty]
    }))
    const path = join(root, 'city', 'giudecca-1997-water', tile)
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, fromGeojsonVt(encoded, { extent, version: 2 }))
  }
} else {
  throw new Error('Usage: node scripts/giudecca-water.mjs read|write [water.json]')
}
