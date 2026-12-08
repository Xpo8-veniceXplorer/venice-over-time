import reviews from '../research/data/city-reviews.json' with { type: 'json' }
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

const todayHeights = JSON.parse(gunzipSync(readFileSync(new URL('../research/data/period-city/today-heights.json.gz', import.meta.url))))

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

test('Dorsoduro Today anchor tiles keep the 33 stock IDs, freeze the 42 survey walls and map the Santa Marta court', () => {
  const layers = new Map()
  const successors = packet.frozen.successors
  let parts = 0
  let survey = 0
  let frozen = 0
  for (const row of audit.ordinary) {
    const { tile } = row.wall
    if (!layers.has(tile)) {
      const layer = new VectorTile(new Pbf(readFileSync(new URL(`../public/city/tiles/${tile}.pbf`, import.meta.url)))).layers.buildings
      layers.set(tile, Array.from({ length: layer.length }, (_, i) => layer.feature(i)))
    }
    const active = layers.get(tile).filter(({ properties: p }) => p.building_id === row.id && p.first <= 7 && p.last >= 7)
    const walls = active.filter(({ properties: p }) => p.tier === 'wall')
    if (row.height.grade === 'C') survey++
    // The CTRN survey walls gave way to the stock outlines that carry their eaves. The frozen draw opens the
    // wall now drawn at the anchor, which takes its Today pipeline height unless it keeps its own massing.
    if (Object.hasOwn(successors, row.id)) {
      assert.ok(row.id.startsWith('ctrn-'), `draw ${row.draw}`)
      assert.equal(walls.length, 0, `draw ${row.draw}`)
      const successor = layers.get(tile).find(({ properties: p }) => p.building_id === successors[row.id] &&
        p.tier === 'wall' && p.first <= 7 && p.last >= 7)
      assert.ok(successor?.properties.building_id.startsWith('osm-'), `draw ${row.draw}`)
      // A kept wall publishes a pipeline height only where it agrees within 0.5 m (scripts/period_city/bake.py).
      if (successor.properties.height_source === 'period-city-today' && successor.properties.height_method !== 'osm-render-height') {
        assert.ok(Math.abs(successor.properties.height - todayHeights[successors[row.id]].height) <= 0.5, `draw ${row.draw}`)
      }
      frozen++
      continue
    }
    // The audit counted the parts that CTRN survey walls cut. The whole outline now draws in fewer.
    assert.ok(walls.length >= 1 && walls.length <= row.wall.parts, `draw ${row.draw}`)
    parts += walls.length
    for (const { properties: p } of walls) {
      // The Today height pipeline replaces the placeholder heights the audit recorded at grade D.
      if (p.height_source === 'period-city-today') {
        assert.equal(row.height.grade, 'D', `draw ${row.draw}`)
        // The re-bake applies the Today heights of the CTRN attachment (PR #256).
        assert.ok(Math.abs(p.height - todayHeights[row.id].height) < 0.006, `draw ${row.draw}`)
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
  assert.equal(parts, 33)
  assert.equal(layers.size, 12)
  assert.equal(survey, 42)
  assert.equal(frozen, 42)
})
