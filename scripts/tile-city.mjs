// Run: node scripts/tile-city.mjs <buildings.geojson>
// The input FeatureCollection's bbox also defines the MapLibre vector source bounds.
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { log } from 'node:console'
import { join } from 'node:path'
import { argv } from 'node:process'
import { fileURLToPath, URL } from 'node:url'
import { GeoJSONVT } from '@maplibre/geojson-vt'
import { fromGeojsonVt } from '@maplibre/vt-pbf'
import maplibregl from 'maplibre-gl'

const minZoom = 12
const maxZoom = 16
const extent = 4096
const input = argv[2]
if (!input) throw new Error('Usage: node scripts/tile-city.mjs <buildings.geojson>')

const buildings = JSON.parse(readFileSync(input, 'utf8'))
const { bbox } = buildings
if (buildings.type !== 'FeatureCollection' || !Array.isArray(buildings.features) || !buildings.features.length ||
    !Array.isArray(bbox) || bbox.length !== 4 || !bbox.every(Number.isFinite) ||
    bbox[0] >= bbox[2] || bbox[1] >= bbox[3]) {
  throw new Error('Expected a nonempty building FeatureCollection with a [west, south, east, north] bbox')
}

const northwest = maplibregl.MercatorCoordinate.fromLngLat([bbox[0], bbox[3]])
const southeast = maplibregl.MercatorCoordinate.fromLngLat([bbox[2], bbox[1]])
const index = new GeoJSONVT(buildings, { maxZoom, extent, buffer: 64, tolerance: 1.5 })
const root = fileURLToPath(new URL('../public/city/', import.meta.url))
mkdirSync(root, { recursive: true })
const staging = mkdtempSync(join(root, '.tiles-'))
let count = 0
let bytes = 0

try {
  for (let z = minZoom; z <= maxZoom; z++) {
    const world = 2 ** z
    for (let x = Math.floor(northwest.x * world); x < Math.ceil(southeast.x * world); x++) {
      const column = join(staging, String(z), String(x))
      mkdirSync(column, { recursive: true })
      for (let y = Math.floor(northwest.y * world); y < Math.ceil(southeast.y * world); y++) {
        const tile = index.getTile(z, x, y) ?? { features: [] }
        // Resolve dated evidence after clipping so an edition split leaves
        // the spatial index and simplification of every other wall intact.
        const features = tile.features.flatMap(feature => {
          const { ordinary_variants, ...tags } = feature.tags
          return ordinary_variants
            ? ordinary_variants.map(variant => ({ ...feature, tags: { ...tags, ...variant } }))
            : [feature]
        })
        const buffer = fromGeojsonVt({ buildings: { features } }, { extent, version: 2 })
        writeFileSync(join(column, `${y}.pbf`), buffer)
        bytes += buffer.length
        count++
      }
    }
  }
  chmodSync(staging, 0o755)
  const destination = join(root, 'tiles')
  rmSync(destination, { recursive: true, force: true })
  renameSync(staging, destination)
} finally {
  rmSync(staging, { recursive: true, force: true })
}

log(`Encoded ${count} city building tiles (${Math.round(bytes / 1024)} KiB)`)
