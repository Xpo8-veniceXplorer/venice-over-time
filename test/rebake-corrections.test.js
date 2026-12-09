// The pending district-audit and CTRN corrections applied by the November 2026 re-bake (research/notes/city/period-city.md).
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import post1997 from '../research/data/period-city/post-1997.json' with { type: 'json' }
import evidence from '../research/data/period-city/tile-evidence.json' with { type: 'json' }

const root = new URL('../public/city/tiles/16/', import.meta.url)
/** Every z16 tile feature, with its tile, so a wall can be followed across tile seams. */
const features = readdirSync(root).flatMap(x => readdirSync(new URL(x + '/', root)).flatMap(file => {
  const y = Number(file.replace('.pbf', ''))
  // A pooled Node buffer can start at a byte offset that Pbf ignores, so copy the bytes first.
  const layer = new VectorTile(new Pbf(Uint8Array.from(readFileSync(new URL(`${x}/${file}`, root))))).layers.buildings
  return Array.from({ length: layer?.length ?? 0 }, (_, i) => ({ feature: layer.feature(i), tile: [Number(x), y] }))
}))
const editionsOf = id => new Set(features.filter(({ feature: { properties: p } }) => p.building_id === id && p.tier === 'wall')
  .flatMap(({ feature: { properties: p } }) => Array.from({ length: p.last - p.first + 1 }, (_, i) => p.first + i)))
const walls = (id, edition) => features.filter(({ feature: { properties: p } }) =>
  p.building_id === id && p.tier === 'wall' && p.first <= edition && edition <= p.last)

test('Today draws only the five reviewed CTRN outlines as their own volumes', () => {
  const survey = new Set(features.map(({ feature: { properties: p } }) => p.building_id).filter(id => id.startsWith('ctrn-')))
  assert.deepEqual([...survey].sort(), [
    'ctrn-2810851-4bb65067ed8aee12', 'ctrn-2847779-7af0516f14ca3c0f', 'ctrn-2855984-f589220f2e2d7ee2',
    'ctrn-2857613-70523b44da9f93bc', 'ctrn-2857740-0ab06e37dfd93415',
  ])
})

test('stock that the post-1997 inventory dates later stands only in Today, and Teatro Verde draws no roofed volume', () => {
  for (const { id, buildingIds } of post1997.entries.filter(row => row.action === 'omit')) {
    for (const building of buildingIds) {
      const editions = editionsOf(building)
      if (editions.size) assert.deepEqual([...editions], [7], `${id} ${building}`)
    }
  }
  for (const id of ['osm-19222710-6063f4898fab2e71', 'osm-8185499342-911fadc76c9494b7', 'osm-1388417330-4464d93bd89ddd4f']) {
    assert.deepEqual([...editionsOf(id)], [7], id)
  }
  for (const id of ['osm-1187146480-4c6625b99b41efb0', 'osm-1187146480-b3f0c4bd2703d101']) assert.equal(editionsOf(id).size, 0, id)
})

test('the Santa Marta Cubo has a continuous flat roof in 1997 and its court in Today', () => {
  const id = 'osm-23758150-0fbc4444c2cdf5fc'
  const [x1997, xToday] = [6, 7].map(edition => walls(id, edition))
  assert.ok(x1997.length && xToday.length)
  for (const { feature, tile } of x1997) {
    assert.equal(feature.toGeoJSON(tile[0], tile[1], 16).geometry.coordinates.length, 1)
    assert.equal(feature.properties.gable_across_rise, 0)
    assert.equal(feature.properties.event_ids, 'santa-marta-cubo-court-opened')
  }
  assert.ok(evidence.events['santa-marta-cubo-court-opened'], 'the inspector resolves the Cubo event')
  assert.ok(xToday.some(({ feature, tile }) => feature.toGeoJSON(tile[0], tile[1], 16).geometry.coordinates.length > 1))
  assert.ok(!features.some(({ feature: { properties: p } }) => p.building_id === id && p.tier !== 'wall' && p.first <= 6 && 6 <= p.last))
})

test('towers keep their full tagged heights and San Giorgio carries the 1970 model from 1846 into Today', () => {
  for (const [id, height] of [['osm-8154422202-d4c62db875f9a624', 61], ['osm-1575710792-f6fa751025c864d2', 55]]) {
    for (const edition of [6, 7]) {
      const parts = walls(id, edition)
      assert.ok(parts.length && parts.every(({ feature }) => feature.properties.height === height), id)
    }
  }
  // The tower was completed in 1791, so the model stands from 1846 with the event's date (bake-i3-corrections.json).
  for (const edition of [2, 3, 4, 5, 7]) {
    const spire = features.filter(({ feature: { properties: p } }) => p.building_id === 'osm-3978244592-6130e9187370a4aa' &&
      p.first <= edition && edition <= p.last)
    assert.ok(spire.length && spire.every(({ feature: { properties: p } }) => p.height_source === 'san-giorgio-1970-local-model'), String(edition))
    assert.equal(Math.max(...spire.map(({ feature: { properties: p } }) => p.height)), 68.8)
    if (edition <= 5) {
      assert.ok(spire.every(({ feature: { properties: p } }) => p.event_ids === 'san-giorgio-campanile-rebuilt' &&
        // The rebuilding is dated C since the source audit of PR #310 (research/data/period-city/events.json).
        p.date_grade === 'C' && p.appearance_grade === 'D' && p.height_grade === 'D' && p.roof_grade === 'D'), String(edition))
    }
  }
})

test('the Pescheria stands at its 1913 height in 1997', () => {
  for (const id of ['san-polo-pescaria-stalon-1997', 'san-polo-pescaria-wholesale-loggia-1997']) {
    const parts = walls(id, 6)
    assert.ok(parts.length && parts.every(({ feature: { properties: p } }) => p.height === 12 && p.height_grade === 'C' && p.date_grade === 'A'), id)
  }
})

test('the dated constructions and demolitions of the event list reach the 1846–1913 walls', () => {
  // The Cotonificio, built in 1882, stands from c. 1886 and not before.
  const cotonificio = 'osm-23758130-f865ff0d636fcdf3'
  assert.deepEqual([...editionsOf(cotonificio)].sort(), [4, 5, 6, 7])
  assert.ok(walls(cotonificio, 4).length && walls(cotonificio, 4).every(({ feature: { properties: p } }) => p.event_ids === 'cotonificio-veneziano'))
  // A demolished convent no longer carries a modern wall back as its monument (Corpus Domini, before 1846).
  for (const edition of [2, 3, 4, 5]) assert.equal(walls('osm-20804400-a2cf8ea34870f9e1', edition).length, 0, String(edition))
  // The cleared parts of the Servi cut the surviving 1808 parcels from 1846, which cite the demolition.
  const servi = features.filter(({ feature: { properties: p } }) => p.tier === 'wall' && p.first >= 2 && p.last <= 5 &&
    String(p.event_ids ?? '').split(',').includes('santa-maria-dei-servi-demolished'))
  assert.ok(servi.length)
})
