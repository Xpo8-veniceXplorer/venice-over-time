import reviews from '../data/city-reviews.json' with { type: 'json' }
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import audit from '../public/reviews/district-audits/dorsoduro-today.json' with { type: 'json' }
import draws from '../public/reviews/building-draws.json' with { type: 'json' }
import { editions, places } from '../src/catalog.js'
import { featureCard, reviewPanel } from '../src/review-reader.js'
import { escape as html } from '../src/template.js'
import { gunzipSync } from 'node:zlib'

const todayHeights = JSON.parse(gunzipSync(readFileSync(new URL('../data/period-city/today-heights.json.gz', import.meta.url))))
// Pipeline heights the current tiles were baked with (today-heights at 182eec9f). The CTRN attachment
// changed today-heights ahead of the re-bake, which replaces these with the values it applies.
const bakedTodayHeights = {
  'osm-20901570-b5e54512343b6fe7': 11.31,
  'osm-18047380-76dd9ba433adeffd': 15.36,
  'osm-1388418100-864005037bdb16e9': 9.5,
  'osm-18047380-8da6cfc79333a1a2': 14.29,
  'osm-18047380-73b22c00a4196bb6': 11.05,
  'osm-19269730-c2048e57cbb75f68': 14.29,
  'osm-23758150-0fbc4444c2cdf5fc': 9.8,
  'osm-18047380-5c68508244977b8b': 15.36,
  'osm-19269730-d1f9d46499b7d838': 4.02,
  'osm-19269850-3e8a9a846e237de6': 11.14,
  'osm-18047380-19b643fceb84c944': 15.36,
  'osm-19269730-3e626733926143bf': 15.36,
  'osm-20804400-d760197d1f806665': 7.54,
  'osm-18047380-5c273b8b958380f1': 14.29,
  'osm-18047380-8141bab32626263f': 14.29,
  'osm-20804400-f5860ee19ae5e5c5': 7.54,
  'osm-1388006700-979ba16b1c8111ed': 13.68,
  'osm-20804300-ce009909eb899176': 15.08,
  'osm-19269850-815914da96d82740': 14.29,
  'osm-918676790-2f18f813e59bda8f': 3.36,
  'osm-19269730-bf649da8be73868b': 10,
  'osm-560545670-99c9ee0f780cf1bd': 14.29,
  'osm-20804300-4e946e77c3432c3c': 15.08,
  'osm-20804400-5650753b79d581ae': 7.03,
  'osm-19269730-130a9657e88e7c10': 10,
  'osm-20901570-34d3636b4141077c': 11.31,
  'osm-18047380-51b18dfb2d0cbed9': 14.29,
  'osm-20804400-33c3f168f391cf50': 7.54,
  'osm-19269730-9f122f0162ee1a8d': 15.36,
  'osm-560545670-2ea2b3ce36aeae39': 14.29,
  'osm-20804210-35988d71ea00de34': 11.31,
  'osm-4381631090-1756d37f46364c4a': 27,
  'osm-23758210-43cd5fb222ca8127': 13.93
}

const packet = draws.packets.find(({ area, eraId }) => area === audit.area && eraId === audit.edition)

test('Dorsoduro Today roof records preserve the fixed order, dates and limits', () => {
  assert.equal(audit.frozenDraw.run, draws.run)
  assert.equal(audit.frozenDraw.population, packet.population)
  assert.equal(audit.frozenDraw.inventoryComplete, false)
  assert.deepEqual(audit.mandatory.map(row => row.id), packet.mandatory)
  assert.deepEqual(audit.counts, { observed: 8, partial: 52, held: 15 })
  const records = [...audit.previousOrdinary, ...audit.ordinary]
  assert.deepEqual(records.map(row => [row.id, ...row.anchor]), packet.ordinary)
  assert.deepEqual(records.map(row => row.draw), Array.from({ length: 79 }, (_, i) => i + 1))
  const counts = { observed: 0, partial: 0, held: 0 }
  for (const row of [...records, ...audit.mandatory, ...Object.values(audit.comparisons)]) {
    assert.ok(row.sourceIds.length)
    for (const id of row.sourceIds) assert.match(audit.sources[id].url, /^https:\/\//)
  }
  for (const row of audit.ordinary) {
    counts[row.disposition]++
    const dates = row.sourceIds.map(id => audit.sources[id]).map(source => source.date ?? source.year)
    assert.ok(dates.includes(2014))
    assert.ok(dates.includes(row.draw === 61 ? '2025-02-20' : '2025-03-30'))
  }
  assert.deepEqual(counts, audit.counts)
  assert.equal(audit.sources['santa-marta-court'].date, '2019-12-19')
  assert.deepEqual(Object.values(audit.comparisons).flatMap(group => group.draws).sort((a, b) => a - b), [20, 26, 44, 67, 72])
})

test('Dorsoduro Today cards expose exact dated roof findings only for the selected edition', () => {
  for (const row of [...audit.previousOrdinary, ...audit.ordinary]) {
    for (const locale of ['en', 'it']) {
      const properties = { building_id: row.id, tier: 'roof' }
      const card = featureCard('today', 'ordinary-building', locale, properties)
      assert.ok(card.includes(`data-dorsoduro-today-draw="${row.draw}"`))
      assert.ok(card.includes(row.id))
      assert.ok(card.includes(html(row.note[locale])))
      assert.ok(card.includes('href="/reviews/district-audits/dorsoduro-today.json" download'))
      if (row.comparison) assert.ok(card.includes(html(audit.comparisons[row.comparison].measurements[locale])))
      assert.ok(!featureCard('1997', 'ordinary-building', locale, properties).includes('data-dorsoduro-today-draw'))
    }
  }
})

test('Dorsoduro Today presents the revised Cubo chronology and one district summary in both languages', () => {
  const cubo = audit.ordinary.find(row => row.draw === 26)
  const gesuati = audit.ordinary.find(row => row.draw === 44)
  const changeset = 'https://www.openstreetmap.org/changeset/152080675'
  for (const locale of ['en', 'it']) {
    const card = featureCard('today', 'ordinary-building', locale, { building_id: cubo.id })
    const datesAndSizes = locale === 'it'
      ? ['26 agosto 2012', '31 maggio 2024', '31,84 m²', '421,39 m²', '23,65 m']
      : ['26 August 2012', '31 May 2024', '31.84 m²', '421.39 m²', '23.65 m']
    for (const value of [...datesAndSizes, changeset]) assert.ok(card.includes(value))
    const gesuatiCard = featureCard('today', 'ordinary-building', locale, { building_id: gesuati.id })
    assert.doesNotMatch(gesuatiCard, /· ·/)
    const era = editions(locale).find(edition => edition.id === 'today')
    const panel = reviewPanel(era, places[0], places, '', locale)
    // The panel shows the row's current research note once and keeps the fixed-area audit download.
    assert.equal(panel.split(html(reviews['dorsoduro/today'].research.note[locale])).length, 2)
    assert.ok(panel.includes('href="/reviews/district-audits/dorsoduro-today.json" download'))
  }
})

test('Dorsoduro Today anchor tiles retain 75 active IDs and the mapped Santa Marta court', () => {
  const layers = new Map()
  let parts = 0
  let survey = 0
  for (const row of audit.ordinary) {
    const { tile } = row.wall
    if (!layers.has(tile)) {
      const layer = new VectorTile(new Pbf(readFileSync(new URL(`../public/city/tiles/${tile}.pbf`, import.meta.url)))).layers.buildings
      layers.set(tile, Array.from({ length: layer.length }, (_, i) => layer.feature(i)))
    }
    const active = layers.get(tile).filter(({ properties: p }) => p.building_id === row.id && p.first <= 7 && p.last >= 7)
    const walls = active.filter(({ properties: p }) => p.tier === 'wall')
    assert.equal(walls.length, row.wall.parts, `draw ${row.draw}`)
    parts += walls.length
    if (row.height.grade === 'C') survey++
    for (const { properties: p } of walls) {
      // The Today height pipeline replaces the placeholder heights the audit recorded at grade D.
      if (p.height_source === 'period-city-today') {
        assert.equal(row.height.grade, 'D', `draw ${row.draw}`)
        assert.equal(p.height, bakedTodayHeights[row.id], `draw ${row.draw}`)
        assert.ok(todayHeights[row.id], `draw ${row.draw}`)
        assert.equal(p.height_grade, 'C', `draw ${row.draw}`)
        continue
      }
      assert.equal(p.height, row.height.wallTopM, `draw ${row.draw}`)
      if (row.height.grade === 'C') assert.equal(Number(p.height_source_id), row.height.idedi)
    }
    if (row.frozenTiersM && walls.every(({ properties: p }) => p.height_source !== 'period-city-today')) {
      const tiers = Object.fromEntries(active.map(({ properties: p }) => [p.tier, Number(p.height.toFixed(4))]))
      assert.deepEqual(tiers, row.frozenTiersM)
    }
    if (row.draw === 26) {
      const [z, x, y] = tile.split('/').map(Number)
      for (const tier of active) assert.equal(tier.toGeoJSON(x, y, z).geometry.coordinates.length, 2)
    }
  }
  assert.equal(parts, 99)
  assert.equal(layers.size, 12)
  assert.equal(survey, 42)
})
