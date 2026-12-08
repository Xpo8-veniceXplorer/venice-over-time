import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'

const root = new URL('../research/data/period-city/', import.meta.url)
const read = name => readFileSync(new URL(name, root))
const summary = JSON.parse(read('blocks-summary.json').toString())
const { events } = JSON.parse(read('events.json').toString())
const eventIds = new Set(events.map(event => event.id))
const attributes = ['appearance', 'date', 'footprint', 'height', 'position', 'roof']
const editions = ['1500', 'c1729']
const exports = editions.map(edition => read(`blocks-${edition}.geojson.gz`))
const collections = exports.map(bytes => JSON.parse(gunzipSync(bytes).toString()))

for (const [slot, edition] of editions.entries()) {
  test(`${edition} blocks use the period parcel schema and resolve their parents and sources`, () => {
    const compressed = exports[slot]
    const { type, features, sources } = collections[slot]
    assert.equal(type, 'FeatureCollection')
    assert.equal(compressed.readUInt32LE(4), 0)
    assert.equal(compressed.length, summary[edition].gzipBytes)
    assert.ok(compressed.length < 8_000_000)
    const ids = features.map(({ properties }) => properties.id)
    assert.deepEqual(ids, [...new Set(ids)].sort())
    const blocks = new Map(features.filter(({ properties }) => properties.kind === 'block-group')
      .map(({ properties }) => [properties.id, properties]))
    const roofCounts = new Map()
    const heightSources = new Map()

    const counts = Object.fromEntries(Object.keys(summary[edition].byArea).map(area => [
      area, { blockGroups: 0, roofUnits: 0, traceMatches: 0 },
    ]))
    for (const { type, properties: p, geometry } of features) {
      assert.equal(type, 'Feature')
      assert.ok(['Polygon', 'MultiPolygon'].includes(geometry.type))
      assert.ok(geometry.coordinates.length > 0)
      assert.equal(p.first, slot)
      assert.equal(p.last, slot)
      assert.ok(p.height > (p.base ?? 0))
      assert.ok(Number.isInteger(p.storeys) && p.storeys >= 1)
      assert.equal(p.roof, 'pitched')
      assert.ok(p.ridge_deg >= 0 && p.ridge_deg < 180)
      assert.ok(p.type && Object.hasOwn(counts, p.area))
      assert.deepEqual(Object.keys(p.grades).sort(), attributes)
      assert.deepEqual(Object.keys(p.sources).sort(), attributes)
      for (const attr of attributes) {
        assert.equal(p.grades[attr], 'C')
        assert.ok(p.sources[attr].length > 0 && p.sources[attr].every(id => sources[id]?.url))
      }
      assert.ok(p.note.en && p.note.it)
      assert.deepEqual(p.events, [...new Set(p.events)].sort())
      assert.ok(p.events.every(id => eventIds.has(id)))
      const block = blocks.get(p.block_id)
      assert.equal(p.area, block?.area)
      if (p.kind === 'block-group') {
        assert.equal(p.block_id, p.id)
        counts[p.area].blockGroups++
        if (p.traces.length > 0) counts[p.area].traceMatches++
        if ('catastici1740_entries' in p) {
          assert.equal(slot, 1)
          assert.ok(Number.isInteger(p.catastici1740_entries) && p.catastici1740_entries > 0)
          assert.ok(p.sources.date.includes('catastici-1740-study'))
        }
      } else {
        assert.equal(p.kind, 'roof-unit')
        assert.ok(p.id.startsWith('roof-epfl1808-'))
        assert.ok(p.note.en.includes('subdivision follows 1808 parcels; period subdivision unknown'))
        assert.ok(!('catastici1740_entries' in p))
        roofCounts.set(p.block_id, (roofCounts.get(p.block_id) ?? 0) + 1)
        heightSources.set(p.block_id, new Set([...heightSources.get(p.block_id) ?? [], ...p.sources.height]))
        counts[p.area].roofUnits++
      }
    }
    for (const p of blocks.values()) {
      if ('catastici1740_entries' in p) assert.ok(roofCounts.get(p.id) > 1)
      // A group height summarizes its roof units, so it cites every source behind their heights.
      for (const id of heightSources.get(p.id) ?? []) assert.ok(p.sources.height.includes(id), `${p.id}: ${id}`)
    }
    assert.equal(blocks.size, summary[edition].blockGroups)
    assert.equal(features.length - blocks.size, summary[edition].roofUnits)
    assert.deepEqual(counts, summary[edition].byArea)
    assert.equal(counts.giudecca.blockGroups, 2)
  })
}

test('the same 1808 group ID survives the pre-demolition states in both editions', () => {
  const demolition = 'santa-lucia-church-demolished'
  const ids = collections.map(({ features }) => new Set(features
    .filter(({ properties: p }) => p.kind === 'block-group' && p.events.includes(demolition))
    .map(({ properties: p }) => p.id)))
  assert.ok([...ids[0]].some(id => ids[1].has(id)))
})
