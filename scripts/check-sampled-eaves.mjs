// Compare each sampled wall's rendered height with the original ARPAV record.
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { resolve } from 'node:path'
import { argv, stdout } from 'node:process'
import { fileURLToPath, URL } from 'node:url'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'

const root = fileURLToPath(new URL('../', import.meta.url))
const collection = resolve(argv[2] || resolve(root,'public'))
const {run, packets} = JSON.parse(readFileSync(resolve(collection,'reviews/building-draws.json'),'utf8'))
const source = JSON.parse(gunzipSync(readFileSync(resolve(root,'research/data/ctrn-venice.json.gz'))).toString())
const survey = new Map(source.features.map(f => [String(f.id), f.properties]))
const tiles = new Map()
function wallsAt(lng, lat) {
  const x = Math.floor((lng + 180) / 360 * 65536)
  const y = Math.floor((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) * 32768)
  const path = resolve(collection, 'city/tiles/16', String(x), y + '.pbf')
  if (!tiles.has(path)) {
    const layer = new VectorTile(new Pbf(Uint8Array.from(readFileSync(path)))).layers.buildings
    const walls = []
    for (let i = 0; i < (layer?.length || 0); i++) {
      const properties = layer.feature(i).properties
      if (properties.tier === 'wall') walls.push(properties)
    }
    tiles.set(path, walls)
  }
  return tiles.get(path)
}

// The chooser resolves the 1997 market row to the two market roofs (src/app.js).
const market = JSON.parse(readFileSync(resolve(root,'research/data/district-work/san-polo-market-1997.json'),'utf8'))
const results = []
for (const packet of packets.filter(p => ['today','1997'].includes(p.eraId))) {
  const edition = packet.eraId === 'today' ? 7 : 6
  // A frozen row names the wall now drawn at its anchor (public/reviews/building-draws.json).
  const successors = packet.frozen?.successors ?? {}
  const rows = packet.ordinary.flatMap(([sampled, lng, lat]) =>
    packet.eraId === market.edition && sampled === market.stockId
      ? Object.entries(market.markets).map(([id, { anchor }]) => [sampled, id, ...anchor])
      : [[sampled, Object.hasOwn(successors, sampled) ? successors[sampled] : sampled, lng, lat]])
  for (const [sampled, id, lng, lat] of rows) {
    if (!id) continue
    const wall = wallsAt(lng,lat).find(p => p.building_id === id && p.first <= edition && edition <= p.last)
    if (!wall) throw new Error('Sample wall missing in its edition at its saved anchor: ' + id)
    const row = {area:packet.area, edition:packet.eraId, id, ...(id !== sampled && {sampled}), heightM:wall.height}
    // CTRN survey volumes, and stock walls whose pipeline height is a CTRN eaves record (height_source_id).
    if (wall.height_source === 'arpav-ctrn-edifici' || wall.height_method === 'arpav-ctrn-edifici') {
      const record = survey.get(String(wall.height_source_id))
      if (!Number.isFinite(record?.gronda)) throw new Error('Missing ARPAV eaves: ' + id)
      Object.assign(row, {sourceId:wall.height_source_id, eavesM:record.gronda,
        differenceM:Number((wall.height - record.gronda).toFixed(4))})
    }
    results.push(row)
  }
}
stdout.write(JSON.stringify({run, results}, null, 2) + '\n')
