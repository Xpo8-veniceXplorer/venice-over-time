// Bake the city shoreline from the pinned water tiles: node scripts/shore-tiles.mjs
// Adjacent water polygons share seams across open water. An edge is shore only
// where one side is water and the other is not, so seams never get a kerb.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { log } from 'node:console'
import { fileURLToPath, URL } from 'node:url'
import { dirname, join } from 'node:path'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { fromGeojsonVt } from '@maplibre/vt-pbf'
import { cityModelBounds } from '../src/lagoon-coverage.js'
import { giudeccaWaterTile } from '../src/giudecca-water.js'

const root = fileURLToPath(new URL('../public/', import.meta.url))
const extent = 4096
// About 1.5 m at z14: wide enough to step over hairline gaps between seams.
const probe = 4
const piece = 48

/** @param {{x: number, y: number}} point @param {{x: number, y: number}[]} ring */
function crossings(point, ring) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i]
    const b = ring[j]
    if ((a.y > point.y) !== (b.y > point.y) && point.x < (b.x - a.x) * (point.y - a.y) / (b.y - a.y) + a.x) inside = !inside
  }
  return inside
}

/** @param {{x: number, y: number}[][][]} polygons */
function waterTest(polygons) {
  return (/** @type {{x: number, y: number}} */ point) =>
    polygons.some(rings => rings.reduce((inside, ring) => crossings(point, ring) !== inside, false))
}

/** @param {string} file */
function shoreTile(file) {
  if (!existsSync(file)) return []
  const layer = new VectorTile(new Pbf(readFileSync(file))).layers.water
  if (!layer) return []
  const polygons = Array.from({ length: layer.length }, (_, i) => layer.feature(i).loadGeometry())
  const water = waterTest(polygons)
  const lines = []
  for (const rings of polygons) {
    for (const ring of rings) {
      let run = []
      const close = () => {
        if (run.length > 1) lines.push(run)
        run = []
      }
      for (let i = 0; i < ring.length - 1; i++) {
        const a = ring[i]
        const b = ring[i + 1]
        const length = Math.hypot(b.x - a.x, b.y - a.y)
        if (!length) continue
        const nx = (a.y - b.y) / length
        const ny = (b.x - a.x) / length
        const steps = Math.max(1, Math.ceil(length / piece))
        for (let step = 0; step < steps; step++) {
          const start = { x: a.x + (b.x - a.x) * step / steps, y: a.y + (b.y - a.y) * step / steps }
          const end = { x: a.x + (b.x - a.x) * (step + 1) / steps, y: a.y + (b.y - a.y) * (step + 1) / steps }
          const middle = { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 }
          const inTile = middle.x >= 0 && middle.x < extent && middle.y >= 0 && middle.y < extent
          const left = water({ x: middle.x + nx * probe, y: middle.y + ny * probe })
          const right = water({ x: middle.x - nx * probe, y: middle.y - ny * probe })
          if (!inTile || left === right) {
            close()
            continue
          }
          if (!run.length) run.push([Math.round(start.x), Math.round(start.y)])
          run.push([Math.round(end.x), Math.round(end.y)])
        }
      }
      close()
    }
  }
  return lines
}

/** @param {number} z */
function tileRange(z) {
  const n = 2 ** z
  const column = (/** @type {number} */ lng) => Math.floor((lng + 180) / 360 * n)
  const row = (/** @type {number} */ lat) => Math.floor((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) * n / 2)
  const [west, south, east, north] = cityModelBounds
  return { columns: [column(west), column(east)], rows: [row(north), row(south)] }
}

for (const [name, dated] of [['shore', false], ['shore-1997', true]]) {
  const output = join(root, 'city', name)
  rmSync(output, { recursive: true, force: true })
  let count = 0
  for (let z = 12; z <= 14; z++) {
    const { columns, rows } = tileRange(z)
    for (let x = columns[0]; x <= columns[1]; x++) {
      for (let y = rows[0]; y <= rows[1]; y++) {
        const tile = `${z}/${x}/${y}.pbf`
        const source = dated && giudeccaWaterTile(z, x, y) ? join(root, 'city', 'giudecca-1997-water', tile) : join(root, 'modern', tile)
        const lines = shoreTile(source)
        const features = lines.length ? [{ type: 2, geometry: lines, tags: {} }] : []
        const path = join(output, tile)
        mkdirSync(dirname(path), { recursive: true })
        writeFileSync(path, fromGeojsonVt({ shore: /** @type {any} */ ({ features }) }, { extent, version: 2 }))
        count++
      }
    }
  }
  log(name, count, 'tiles')
}
