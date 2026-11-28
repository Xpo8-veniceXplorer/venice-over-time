// Print the pinned z14 water polygons around the city as JSON for the city bake.
// Run from scripts/period_city/bake.py: node scripts/modern-water.mjs
import { readFileSync, readdirSync } from 'node:fs'
import { log } from 'node:console'
import { URL } from 'node:url'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'

const zoom = 14
const root = new URL('../public/modern/14/', import.meta.url)
const water = []
for (const x of readdirSync(root).map(Number).filter(x => x >= 8750 && x <= 8755).sort((a, b) => a - b)) {
  for (const y of [5864, 5865, 5866]) {
    const layer = new VectorTile(new Pbf(Uint8Array.from(readFileSync(new URL(`${x}/${y}.pbf`, root))))).layers.water
    for (let i = 0; i < (layer?.length ?? 0); i++) water.push(layer.feature(i).toGeoJSON(x, y, zoom).geometry)
  }
}
log(JSON.stringify({ water }))
