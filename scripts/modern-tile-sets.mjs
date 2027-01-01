// Cuts the base map's tiles (public/modern/{z}/{x}/{y}.pbf) into the layers each map draws, at build time and in the
// dev server. The 3D city draws four of a tile's layers, so it has its own set in modern/city. The flat map's tiles
// keep their address and lose only the layers no map draws, such as house numbers and shops. Each layer that stays is
// copied byte for byte.
import { Buffer } from 'node:buffer'
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { URL } from 'node:url'
import Pbf from 'pbf'

/** The layers in each set of tiles. A style or query may name no other (test/modern-tile-sets.test.js). */
export const modernTileLayers = {
  flat: ['building', 'landcover', 'landuse', 'park', 'place', 'transportation', 'transportation_name', 'water', 'waterway'],
  city: ['landcover', 'landuse', 'transportation', 'water'],
}

/**
 * A vector tile with only the named layers.
 * @param {Uint8Array} bytes
 * @param {string[]} names
 */
export function trimModernTile(bytes, names) {
  const kept = new Pbf()
  const tile = new Pbf(bytes)
  // Field numbers from the vector tile specification, version 2.1.
  tile.readFields((field, _, pbf) => {
    if (field !== 3) throw new Error('Unknown vector tile field: ' + field)
    const layer = pbf.readBytes()
    const { name } = new Pbf(layer).readFields((key, found, inner) => { if (key === 1) found.name = inner.readString() }, { name: '' })
    if (!name) throw new Error('Vector tile layer without a name')
    if (names.includes(name)) kept.writeBytesField(3, layer)
  }, undefined)
  // Pbf reads past the end of a file that was cut short without complaint.
  if (tile.pos !== bytes.length) throw new Error('Vector tile cut short')
  const result = Buffer.from(kept.finish())
  if (!result.length) throw new Error('Vector tile without any of the layers ' + names.join(', '))
  return result
}

/** Replace the flat map's tiles in a built collection, and write the city's beside them. @param {string} directory its modern folder */
export function writeModernTileSets(directory) {
  for (const path of readdirSync(directory, { recursive: true }).map(String)) {
    if (!/^\d+[\\/].*\.pbf$/.test(path)) continue
    const bytes = readFileSync(join(directory, path))
    const city = join(directory, 'city', path)
    try {
      mkdirSync(dirname(city), { recursive: true })
      writeFileSync(city, trimModernTile(bytes, modernTileLayers.city))
      writeFileSync(join(directory, path), trimModernTile(bytes, modernTileLayers.flat))
    } catch (cause) {
      throw new Error(`Cannot cut modern/${path}: ${cause.message}`, { cause })
    }
  }
}

/** @returns {import('vite').Plugin} */
export function modernTileSetsPlugin() {
  return {
    name: 'modern-tile-sets',
    writeBundle: {
      // Before the collection's manifest lists and hashes the files (vite.config.js).
      order: 'pre',
      sequential: true,
      handler(options) {
        writeModernTileSets(join(options.dir, 'modern'))
      },
    },
    configureServer(server) {
      server.middlewares.use('/modern', (request, response, next) => {
        const [, city, tile] = request.url.match(/^\/(city\/)?(\d+\/\d+\/\d+\.pbf)(?:\?|$)/) ?? []
        const file = new URL('../public/modern/' + tile, import.meta.url)
        if (!tile || !existsSync(file)) return next()
        response.setHeader('Content-Type', 'application/x-protobuf')
        response.end(trimModernTile(readFileSync(file), modernTileLayers[city ? 'city' : 'flat']))
      })
    },
  }
}
