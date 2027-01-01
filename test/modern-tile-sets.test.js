import assert from 'node:assert/strict'
import { cpSync, existsSync, globSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { modernTileLayers, trimModernTile, writeModernTileSets } from '../scripts/modern-tile-sets.mjs'
import { rows, rowsFor } from '../scripts/rights-check.mjs'
import { cityStyle } from '../src/city-style.js'
import { addDistrictTraces } from '../src/district-tracings.js'
import { evidenceAttributes } from '../src/city-evidence.js'
import { editionSlot, evidenceEditionIds } from '../src/evidence-editions.js'
import { giudeccaWaterURL } from '../src/giudecca-water.js'
import { lagoonReferenceStyle } from '../src/lagoon-coverage.js'
import { modernStyle } from '../src/modern.js'

globalThis.location ??= new URL('https://example.com')

const modern = new URL('../public/modern/', import.meta.url)
const tiles = globSync('{9,1[0-4]}/*/*.pbf', { cwd: modern })
const decode = bytes => new VectorTile(new Pbf(Uint8Array.from(bytes))).layers
const sorted = names => [...new Set(names)].sort()

/** The base map layers a style draws, each from the set its source's address names. @param {import('maplibre-gl').StyleSpecification} style */
function drawn(style) {
  return style.layers.flatMap(layer => {
    const source = 'source' in layer && style.sources[/** @type {string} */ (layer.source)]
    const address = source && source.type === 'vector' && source.tiles[0].match(/\/modern\/(city\/)?\{z\}\/\{x\}\/\{y\}\.pbf$/)
    return address ? [{ set: address[1] ? 'city' : 'flat', name: layer['source-layer'], layer: layer.id, source: layer.source }] : []
  })
}

// Every style the atlas builds: each city edition plain, by evidence grade, over the cadastre and under the tracings,
// then the flat map in both its reaches and the reference under the historical surveys.
const styles = [
  ...evidenceEditionIds.flatMap(id => [
    ...['', ...evidenceAttributes].map(grade => [`${id} ${grade}`, cityStyle(id, { grade })]),
    [id + ' cadastre', cityStyle(id, { cadastre: true })],
    [id + ' tracings', addDistrictTraces(cityStyle(id, { tracings: true }), editionSlot(id))],
  ]),
  ['flat', modernStyle()], ['flat lagoon', modernStyle({ lagoon: true })], ['survey reference', lagoonReferenceStyle()],
]

test('every style draws only the layers its set of base tiles carries, and the sets carry no others', () => {
  const used = { flat: [], city: [] }
  for (const [label, style] of styles) {
    for (const { set, name, layer, source } of drawn(style)) {
      // The dated Giudecca tiles that stand in for some of 1997's carry this layer of their own.
      if (source === 'giudecca-water' && name === 'quays') continue
      assert.ok(modernTileLayers[set].includes(name), `${label}: ${layer} draws ${name}, which the ${set} tiles lack`)
      used[set].push(name)
    }
    assert.ok(label.startsWith('flat') || drawn(style).every(({ set }) => set === 'city'), label)
  }
  assert.deepEqual(sorted(used.city), modernTileLayers.city)
  assert.deepEqual(sorted(used.flat), modernTileLayers.flat)
})

test('the scene asks the base tiles only for layers the city’s set carries', () => {
  // Queries by style layer are covered by the styles above. These name a source layer in code, where no style shows it.
  const code = globSync('src/**/*.js', { cwd: new URL('..', import.meta.url) })
    .map(file => readFileSync(new URL('../' + file, import.meta.url), 'utf8')).join('\n')
  const named = [...code.matchAll(/(?:querySourceFeatures\(|\bsource:)\s*'(?:venice|giudecca-water)',\s*(?:\{\s*)?sourceLayer:\s*'(\w+)'/g)].map(([, name]) => name)
  assert.deepEqual(sorted(named), ['transportation'])
  for (const name of named) assert.ok(modernTileLayers.city.includes(name), name)
  // A query on the base tiles that names its layer in another way would escape the check above.
  const queries = code.match(/querySourceFeatures\(\s*['"`](?:venice|giudecca-water)['"`]/g)
  assert.equal(queries.length, [...code.matchAll(/querySourceFeatures\(\s*'(?:venice|giudecca-water)',\s*\{\s*sourceLayer:\s*'\w+'/g)].length)
})

test('each set keeps its layers of all the committed tiles unchanged', () => {
  /** A tile's layers by name, each with its exact bytes. @param {Uint8Array} bytes */
  const layers = bytes => new Pbf(bytes).readFields((_, found, pbf) => {
    const layer = Buffer.from(pbf.readBytes())
    found[Object.keys(decode(Buffer.concat([Buffer.from([26]), varint(layer.length), layer])))[0]] = layer
  }, {})
  const varint = value => { const pbf = new Pbf(); pbf.writeVarint(value); return Buffer.from(pbf.finish()) }
  assert.equal(tiles.length, 305)
  for (const path of tiles) {
    const whole = readFileSync(new URL(path, modern))
    const before = layers(whole)
    for (const [set, names] of Object.entries(modernTileLayers)) {
      const after = trimModernTile(whole, names)
      assert.deepEqual(layers(after), Object.fromEntries(Object.entries(before).filter(([name]) => names.includes(name))), `${path} ${set}`)
      assert.deepEqual(Object.keys(decode(after)), Object.keys(before).filter(name => names.includes(name)), `${path} ${set}`)
    }
  }
})

test('the build writes both sets, the same on every run, and stops at a tile it cannot read', () => {
  const key = '14/8753/5865.pbf'
  const build = () => {
    const directory = mkdtempSync(join(tmpdir(), 'modern-tile-sets-'))
    for (const path of [key, 'font/0-255.pbf', 'CREDITS.txt']) cpSync(new URL(path, modern), join(directory, path))
    return directory
  }
  const [first, second] = [build(), build()]
  for (const directory of [first, second]) writeModernTileSets(directory)
  for (const [path, set] of [[key, 'flat'], ['city/' + key, 'city']]) {
    const written = readFileSync(join(first, path))
    // The Rialto's tile has no park.
    assert.deepEqual(Object.keys(decode(written)).sort(), modernTileLayers[set].filter(name => name !== 'park'))
    assert.deepEqual(written, readFileSync(join(second, path)))
    assert.equal(rowsFor('modern/' + path).length, 1)
    assert.match(rows[rowsFor('modern/' + path)[0]][0], /modern\/city/)
  }
  // The label glyphs beside the tiles are .pbf files too, and stay whole.
  assert.deepEqual(readFileSync(join(first, 'font/0-255.pbf')), readFileSync(new URL('font/0-255.pbf', modern)))
  assert.ok(!existsSync(join(first, 'city/font')))

  const whole = readFileSync(new URL(key, modern))
  for (const broken of [whole.subarray(0, -5), Buffer.from('<!doctype html>'), Buffer.from([0x1f, 0x8b, 8, 0]), Buffer.alloc(0)]) {
    const directory = build()
    writeFileSync(join(directory, key), broken)
    assert.throws(() => writeModernTileSets(directory), /Cannot cut modern\/14\/8753\/5865\.pbf/)
  }
})

test('1997 swaps the dated Giudecca water for the city’s tiles at the address its style gives', () => {
  const { 'giudecca-water': source } = cityStyle('1997').sources
  assert.ok(source.type === 'vector')
  const at = key => new URL(giudeccaWaterURL(source.tiles[0].replace('{z}/{x}/{y}.pbf', key))).pathname
  const asked = tiles.filter(key => Number(key.split('/')[0]) >= source.minzoom)
  const swapped = asked.filter(key => at(key) === '/city/giudecca-1997-water/' + key)
  assert.deepEqual(swapped.sort(), globSync('**/*.pbf', { cwd: new URL('../public/city/giudecca-1997-water/', import.meta.url) }).sort())
  for (const key of asked) if (!swapped.includes(key)) assert.equal(at(key), '/modern/city/' + key)
})
