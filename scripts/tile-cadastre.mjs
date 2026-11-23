/* global fetch */
// Run from the repository root: node scripts/tile-cadastre.mjs
import { Buffer } from 'node:buffer'
import { log } from 'node:console'
import { createHash } from 'node:crypto'
import { chmodSync, mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath, URL } from 'node:url'
import { GeoJSONVT } from '@maplibre/geojson-vt'
import { fromGeojsonVt } from '@maplibre/vt-pbf'
import maplibregl from 'maplibre-gl'
import { cadastre1808 } from '../src/cadastre-1808.js'

const source = 'https://raw.githubusercontent.com/epfl-timemachine/venice-1808-landregister/15dafe2f9d72bbcc4b6bec59f54ea1b95fa5c717/venice_1808_landregister_geometries.geojson'
const sha256 = '144775c748b0bac22b7388ad603f8c5d0dc9513f31e99f2b46a4215fb5aacc8d'

const response = await fetch(source)
if (!response.ok) throw new Error(`1808 cadastre download failed: ${response.status}`)
const bytes = Buffer.from(await response.arrayBuffer())
if (createHash('sha256').update(bytes).digest('hex') !== sha256)
  throw new Error('1808 cadastre checksum mismatch')
const input = JSON.parse(bytes.toString('utf8'))
if (input.type !== 'FeatureCollection' || input.crs?.properties.name !== 'urn:ogc:def:crs:OGC:1.3:CRS84')
  throw new Error('Expected cadastral polygons in longitude, latitude order (CRS84)')

const seen = new Set()
const counts = {}
const bounds = [Infinity, Infinity, -Infinity, -Infinity]
const features = input.features.map(({ geometry, properties }) => {
  const { id, parcel_number: parcel, geometry_type: kind = null, parish_standardised: parish, geometry_id } = properties
  if (geometry.type !== 'Polygon' || !id || seen.has(id)) throw new Error(`Unexpected cadastral feature ${id}`)
  for (const ring of geometry.coordinates) {
    for (const [longitude, latitude] of ring) {
      if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) throw new Error(`Invalid coordinates for ${id}`)
      bounds[0] = Math.min(bounds[0], longitude)
      bounds[1] = Math.min(bounds[1], latitude)
      bounds[2] = Math.max(bounds[2], longitude)
      bounds[3] = Math.max(bounds[3], latitude)
    }
  }
  seen.add(id)
  const type = kind ?? 'unclassified'
  counts[type] = (counts[type] ?? 0) + 1
  return {
    type: 'Feature',
    geometry,
    properties: {
      id,
      kind: type,
      ...(parcel && { parcel }),
      ...(parish && { parish }),
      ...(geometry_id && { geometry_id }),
    },
  }
})

const { minzoom, maxzoom } = cadastre1808
if (bounds.some((value, i) => value !== cadastre1808.bounds[i])) throw new Error('Unexpected cadastral extent')
const extent = 4096
const index = new GeoJSONVT({ type: 'FeatureCollection', features }, { maxZoom: maxzoom, extent, buffer: 64, tolerance: 1 })
const nw = maplibregl.MercatorCoordinate.fromLngLat([bounds[0], bounds[3]])
const se = maplibregl.MercatorCoordinate.fromLngLat([bounds[2], bounds[1]])
const root = fileURLToPath(new URL('../public/cadastre/', import.meta.url))
mkdirSync(root, { recursive: true })
const staging = mkdtempSync(join(root, '.tiles-'))
let tiles = 0
let tileBytes = 0

try {
  for (let z = minzoom; z <= maxzoom; z++) {
    const world = 2 ** z
    for (let x = Math.floor(nw.x * world); x < Math.ceil(se.x * world); x++) {
      const column = join(staging, String(z), String(x))
      mkdirSync(column, { recursive: true })
      for (let y = Math.floor(nw.y * world); y < Math.ceil(se.y * world); y++) {
        const tile = index.getTile(z, x, y) ?? { features: [] }
        const buffer = fromGeojsonVt({ parcels: tile }, { extent, version: 2 })
        writeFileSync(join(column, `${y}.pbf`), buffer)
        tiles++
        tileBytes += buffer.length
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

writeFileSync(join(root, 'source.json'), JSON.stringify({
  ...cadastre1808,
  source,
  sha256,
  crs: 'OGC:CRS84',
  survey: 1808,
  features: seen.size,
  counts,
  tiles,
  tileBytes,
}, null, 2) + '\n')
log(`Encoded ${tiles} cadastre tiles (${Math.round(tileBytes / 1024)} KiB)`)
