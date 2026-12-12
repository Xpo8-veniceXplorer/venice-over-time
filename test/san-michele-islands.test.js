import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { evidenceSources, featureEvidence, revisionIds } from '../src/city-evidence.js'
import { featureCard } from '../src/review-reader.js'

globalThis.location ??= /** @type {any} */ (new URL('https://example.org'))

const id = 'san-michele-lagoon-before-cemetery'
const emiliani = ['osm-8150536582-54b7228d737b5d5e', 'osm-8150536652-d7357b9f75e0f0ff']
// The ranges south of the first cloister, dated 1501–1575.
const southRanges = ['osm-1388412070-5c35bf531d87dd6e', 'osm-8150536480-d37aade982150070', 'osm-8150536480-2dfc58108e3464f0',
  'osm-1388412070-c6ecb7d12b08444f', 'osm-1388004650-a040e49b9bc9869d', 'osm-1388004650-673db107a0a2c1d2',
  'osm-1388004650-845c3439e3918ad1', 'osm-8156659820-213b481d5c404eee']
const church = [12.347029, 45.449101]
const cristoforo = [12.34625, 45.44775]
const metres = ([a, b], [c, d]) => Math.hypot((a - c) * 78100, (b - d) * 111100)

function insideRing([x, y], ring) {
  let inside = false
  for (let i = 1; i < ring.length; i++) {
    const [ax, ay] = ring[i - 1]
    const [bx, by] = ring[i]
    if ((ay > y) !== (by > y) && x < ax + (y - ay) * (bx - ax) / (by - ay)) inside = !inside
  }
  return inside
}
const insidePolygon = (point, [outer, ...holes]) => insideRing(point, outer) && !holes.some(hole => insideRing(point, hole))

/** San Michele's stock walls by edition slot: ID and centre. */
function walls() {
  const bySlot = Array.from({ length: 8 }, () => new Map())
  for (const [x, y] of [[35015, 23458], [35015, 23459], [35015, 23460], [35016, 23458], [35016, 23459], [35016, 23460]]) {
    const layer = new VectorTile(new Pbf(Uint8Array.from(readFileSync(new URL(`../public/city/tiles/16/${x}/${y}.pbf`, import.meta.url))))).layers.buildings
    for (let i = 0; i < (layer?.length ?? 0); i++) {
      const feature = layer.feature(i)
      const { tier, first, last, building_id: building } = feature.properties
      if (tier !== 'wall') continue
      const points = feature.toGeoJSON(x, y, 16).geometry.coordinates.flat(3)
      const centre = [0, 1].map(axis => points.filter((_, index) => index % 2 === axis).reduce((sum, value) => sum + value, 0) / (points.length / 2))
      if (centre[0] < 12.3425 || centre[0] > 12.353 || centre[1] < 45.444 || centre[1] > 45.4505) continue
      // The baked editions by slot; c. 1600 (slot 0.5) is checked separately against them.
      for (let slot = Math.ceil(first); slot <= last; slot++) bySlot[slot].set(building, centre)
    }
  }
  return bySlot
}

test('1500 and c. 1729 draw San Michele and San Cristoforo as two islets in the lagoon', () => {
  const { features } = JSON.parse(readFileSync(new URL('../public/city/revisions.geojson', import.meta.url), 'utf8'))
  const water = features.find(feature => feature.properties.id === id)
  assert.deepEqual(water.properties, { id, kind: 'water', first: 0, last: 1 })
  const polygons = water.geometry.type === 'Polygon' ? [water.geometry.coordinates] : water.geometry.coordinates
  const wet = point => polygons.some(polygon => insidePolygon(point, polygon))
  // The monastery, the San Cristoforo disc, and the channel and later ground around them.
  assert.equal(wet(church), false)
  assert.equal(wet(cristoforo), false)
  for (const lagoon of [[12.34650, 45.44835], [12.3475, 45.4465], [12.3460, 45.4455], [12.3500, 45.4470]]) assert.equal(wet(lagoon), true, String(lagoon))
})

test('the monastery’s walls stand whole in 1500 and c. 1729, its later ranges and chapel from c. 1729, and the cemetery from 1846', () => {
  const bySlot = walls()
  const [w1500, w1729, w1846] = bySlot
  // Every wall standing in 1500 or c. 1729 lies within the monastery's precinct at the north corner.
  for (const slot of [w1500, w1729]) {
    assert.ok(slot.size >= 10, String(slot.size))
    for (const [building, centre] of slot) assert.ok(metres(centre, church) < 110, building)
    for (const [building, centre] of slot) assert.ok(metres(centre, cristoforo) > 60, building)
  }
  for (const building of [...emiliani, ...southRanges]) {
    assert.equal(w1500.has(building), false, building)
    assert.equal(w1729.has(building), true, building)
  }
  assert.deepEqual([...w1729.keys()].filter(building => !w1500.has(building)).sort(), [...emiliani, ...southRanges].sort())
  // From 1846 the lagoon is gone: the monastery stands on and the cemetery's stock stands beyond the precinct.
  assert.ok([...w1729.keys()].every(building => w1846.has(building)))
  assert.ok([...w1846.values()].some(centre => metres(centre, church) > 110))
})

test('the inspector grades the two islets in both languages and names the woodcut', () => {
  for (const era of ['1500', 'c1729']) {
    const evidence = featureEvidence(era, id)
    assert.equal(evidence.area, 'cannaregio')
    const grades = Object.fromEntries(Object.entries(evidence.attributes).map(([key, value]) => [key, value.grade]))
    assert.deepEqual(grades, { position: 'C', footprint: 'D', height: 'N', roof: 'N', appearance: 'C', date: 'C' })
    assert.match(evidence.note.en, /woodcut draws two islands/)
    assert.match(evidence.note.en, /Cappella Emiliani, begun in 1528, stand from c\. 1729/)
    assert.match(evidence.note.en, /1501–1575/)
    for (const source of ['1500', 'san-michele-city-leaflet', 'isola-san-michele-history', 'san-michele-cemetery-history']) assert.ok(evidence.sourceIds.includes(source), source)
    for (const locale of ['en', 'it']) {
      const card = featureCard(era, id, locale, { id })
      for (const source of evidence.sourceIds) assert.ok(card.includes(`href="${evidenceSources[source].url}"`), source)
    }
  }
  assert.deepEqual(['1500', 'c1729', '1846'].map(era => revisionIds(era).includes(id)), [true, true, false])
})
