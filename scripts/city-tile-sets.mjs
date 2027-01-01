// Cuts the baked building tiles (public/city/tiles) into the sets of editions in src/city-tile-sets.js, at build time
// and in the dev server. Each feature keeps its order, geometry and properties byte for byte. Only the tables of keys
// and values it points into are rebuilt.
import { Buffer } from 'node:buffer'
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { URL } from 'node:url'
import Pbf from 'pbf'
import { cityTileSets } from '../src/city-tile-sets.js'
import { editionSlot } from '../src/evidence-editions.js'

const sets = Object.entries(cityTileSets).map(([name, editions]) => ({ name, slots: editions.map(editionSlot) }))

// Field numbers from the vector tile specification, version 2.1.
function readValue(bytes) {
  // Pbf 4 reads doubles using a view starting at byte zero.
  return new Pbf(Uint8Array.from(bytes)).readFields((field, result, pbf) => {
    if (field === 2) result.value = pbf.readFloat()
    else if (field === 3) result.value = pbf.readDouble()
    else if (field === 4) result.value = pbf.readVarint(true)
    else if (field === 5) result.value = pbf.readVarint()
    else if (field === 6) result.value = pbf.readSVarint()
  }, { value: undefined }).value
}

function readFeature(field, feature, pbf) {
  if (field === 1) feature.id = pbf.readVarint()
  else if (field === 2) pbf.readPackedVarint(feature.tags)
  else if (field === 3) feature.type = pbf.readVarint()
  else if (field === 4) feature.geometry = pbf.readBytes()
  else throw new Error('Unknown vector tile feature field: ' + field)
}

function readLayer(field, layer, pbf) {
  if (field === 1) layer.name = pbf.readString()
  else if (field === 2) layer.features.push(pbf.readMessage(readFeature, { tags: [] }))
  else if (field === 3) layer.keys.push(pbf.readString())
  else if (field === 4) layer.values.push(pbf.readBytes())
  else if (field === 5) layer.extent = pbf.readVarint()
  else if (field === 15) layer.version = pbf.readVarint()
  else throw new Error('Unknown vector tile layer field: ' + field)
}

function writeFeature(feature, pbf) {
  if (feature.id !== undefined) pbf.writeVarintField(1, feature.id)
  pbf.writePackedVarint(2, feature.tags)
  pbf.writeVarintField(3, feature.type)
  pbf.writeBytesField(4, feature.geometry)
}

function writeLayer({ layer, features }, pbf) {
  const keys = new Map()
  const values = new Map()
  const place = (table, index) => {
    if (!table.has(index)) table.set(index, table.size)
    return table.get(index)
  }
  pbf.writeVarintField(15, layer.version)
  pbf.writeStringField(1, layer.name)
  for (const feature of features)
    pbf.writeMessage(2, writeFeature, { ...feature, tags: feature.tags.map((index, i) => place(i % 2 ? values : keys, index)) })
  for (const index of keys.keys()) pbf.writeStringField(3, layer.keys[index])
  for (const index of values.keys()) pbf.writeBytesField(4, layer.values[index])
  pbf.writeVarintField(5, layer.extent)
}

/**
 * One tile's buildings for each set: every feature that stands in an edition of the set.
 * A set without buildings here gets an empty layer, as the bake writes, so no request goes missing.
 * @param {Uint8Array} bytes
 * @returns {Record<string, Buffer>}
 */
export function splitCityTile(bytes) {
  const layers = new Pbf(bytes).readFields((field, result, pbf) => {
    if (field !== 3) throw new Error('Unknown vector tile field: ' + field)
    result.push(pbf.readMessage(readLayer, { version: 1, extent: 4096, keys: [], values: [], features: [] }))
  }, [])
  for (const { keys, values, features } of layers) {
    const numbers = new Map()
    const read = (tags, key) => {
      const index = tags.find((_, i) => i % 2 && keys[tags[i - 1]] === key)
      if (!numbers.has(index)) numbers.set(index, index === undefined ? undefined : readValue(values[index]))
      return numbers.get(index)
    }
    for (const feature of features) {
      const first = read(feature.tags, 'first')
      const last = read(feature.tags, 'last')
      feature.sets = new Set(sets.filter(({ slots }) => slots.some(slot => first <= slot && slot <= last)))
      if (!feature.sets.size) throw new Error(`A building stands in no edition: first ${first}, last ${last}`)
    }
  }
  return Object.fromEntries(sets.map(set => {
    const pbf = new Pbf()
    for (const layer of layers) pbf.writeMessage(3, writeLayer, { layer, features: layer.features.filter(feature => feature.sets.has(set)) })
    return [set.name, Buffer.from(pbf.finish())]
  }))
}

/** Write each set beside the baked tiles of a built collection. @param {string} directory its city/tiles */
export function writeCityTileSets(directory) {
  // A build for one test can leave the city out.
  if (!existsSync(directory)) return
  for (const path of readdirSync(directory, { recursive: true }).map(String)) {
    if (!path.endsWith('.pbf')) continue
    for (const [set, tile] of Object.entries(splitCityTile(readFileSync(join(directory, path))))) {
      const file = join(directory, set, path)
      mkdirSync(dirname(file), { recursive: true })
      writeFileSync(file, tile)
    }
  }
}

/** Serves the sets while developing. The build writes them before its manifest (vite.config.js). @returns {import('vite').Plugin} */
export function cityTileSetsPlugin() {
  return {
    name: 'city-tile-sets',
    configureServer(server) {
      server.middlewares.use('/city/tiles', (request, response, next) => {
        const [, set, tile] = request.url.match(/^\/([^/]+)\/(\d+\/\d+\/\d+\.pbf)(?:\?|$)/) ?? []
        const file = new URL('../public/city/tiles/' + tile, import.meta.url)
        if (!Object.hasOwn(cityTileSets, set) || !existsSync(file)) return next()
        response.setHeader('Content-Type', 'application/x-protobuf')
        response.end(splitCityTile(readFileSync(file))[set])
      })
    },
  }
}
