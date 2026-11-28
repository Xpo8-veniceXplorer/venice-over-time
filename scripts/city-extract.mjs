import { readFileSync, readdirSync } from 'node:fs'
import { log } from 'node:console'
import { argv } from 'node:process'
import { URL } from 'node:url'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'

const zoom = 14
const root = new URL('../public/modern/14/', import.meta.url)
const layerName = 'building'
const buildings = []
const includeTileMetadata = argv.includes('--with-tile-metadata')
const columns = readdirSync(root).map(Number).filter(x => x >= 8750 && x <= 8755)

for (const x of includeTileMetadata ? columns.sort((a, b) => a - b) : columns) {
  for (const y of [5864, 5865, 5866]) {
    const bytes = Uint8Array.from(readFileSync(new URL(`${x}/${y}.pbf`, root)))
    const tile = new VectorTile(new Pbf(bytes))
    const layer = tile.layers[layerName]
    if (!layer) continue
    for (let i = 0; i < layer.length; i += 1) {
      const feature = layer.feature(i)
      const { id, geometry } = feature.toGeoJSON(x, y, zoom)
      const { render_height: height, render_min_height: minHeight } = feature.properties
      const building = { id, geometry, height }
      buildings.push(includeTileMetadata ? { ...building, tile: [x, y, zoom], minHeight } : building)
    }
  }
}

log(JSON.stringify({ building: buildings }))
