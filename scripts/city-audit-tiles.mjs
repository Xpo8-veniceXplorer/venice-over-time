import { once } from 'node:events'
import { readdirSync, readFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import process from 'node:process'
import { fileURLToPath, URL } from 'node:url'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'

import { verifyCollection } from './release/collection.mjs'

let root = fileURLToPath(new URL('../public/city/tiles', import.meta.url))
if (process.argv[2] === '--collection') {
  const directory = resolve(process.argv[3])
  await verifyCollection(directory)
  root = join(directory, 'city/tiles')
} else if (process.argv[2]) {
  root = resolve(process.argv[2])
}
const zoom = Math.max(...readdirSync(root).filter((dir) => /^\d+$/.test(dir)).map(Number))
if (!Number.isFinite(zoom)) throw new Error('No numeric city tile directories')
const zoomPath = join(root, String(zoom))
const world = 2 ** zoom
const latitude = (y) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / world))) * 180 / Math.PI
const longitude = (x) => x / world * 360 - 180
for (const column of readdirSync(zoomPath)) {
  for (const name of readdirSync(join(zoomPath, column)).filter((candidate) => /^\d+\.pbf$/.test(candidate))) {
    const x = Number(column)
    const y = Number(name.split('.')[0])
    const bounds = [longitude(x), latitude(y + 1), longitude(x + 1), latitude(y)]
    const bytes = Uint8Array.from(readFileSync(join(zoomPath, column, name)))
    const layer = new VectorTile(new Pbf(bytes)).layers.buildings
    if (!layer) continue
    for (let index = 0; index < layer.length; index++) {
      const feature = layer.feature(index)
      const { building_id: id, tier, first, last } = feature.properties
      if (tier !== 'wall') continue
      if (typeof id !== 'string' || !id) throw new Error(`Stable building ID missing at ${zoom}/${x}/${y}:${index}`)
      const { geometry } = feature.toGeoJSON(x, y, zoom)
      const anchor = [feature.properties.building_lon, feature.properties.building_lat]
      const { height, height_method: method, height_source_id: sourceId } = feature.properties
      const fragment = { id, first, last, bounds, geometry, anchor, height, ...(method === 'arpav-ctrn-edifici' && { sourceId }) }
      if (!process.stdout.write(JSON.stringify(fragment) + '\n')) await once(process.stdout, 'drain')
    }
  }
}
