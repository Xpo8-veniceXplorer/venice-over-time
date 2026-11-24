import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { evidenceEditionIds } from '../src/city-evidence.js'
import { featureCard } from '../src/review-reader.js'

const portico = 'osm-20804300-0bbe2e9068a1bad4'
const rotunda = 'osm-8154422150-df3a776b84ba4d50'
const excluded = [
  'osm-1388427630-ad93f98f5abd95ec',
  'osm-20804300-466aa400f2779f56',
  'osm-1388417330-5e41a04c513e187e',
  'osm-18047380-a35b6bb4fae52b1c',
]
const marker = /data-san-simeon-1913-evidence/
const edition = evidenceEditionIds.indexOf('1913')
const tile = new VectorTile(new Pbf(readFileSync(new URL('../public/city/tiles/16/35011/23461.pbf', import.meta.url))))
const buildings = tile.layers.buildings
const features = Array.from({ length: buildings.length }, (_, i) => buildings.feature(i))
const active = features.filter(({ properties: { first, last } }) => first <= edition && last >= edition)

test('the two church wall controls resolve to distinct bilingual 1913 inspector records', () => {
  for (const [id, modelHeight, firstEdge] of [
    [portico, 15, [[772, 496], [868, 416]]],
    [rotunda, 30, [[1016, 620], [1000, 648]]],
  ]) {
    const matches = active.filter(({ properties }) => properties.tier === 'wall' && properties.building_id === id)
    assert.equal(matches.length, 1)
    const [wall] = matches
    assert.deepEqual(wall.loadGeometry()[0].slice(0, 2).map(({ x, y }) => [x, y]), firstEdge)
    assert.equal(wall.properties.height_source, 'atlas-modern-massing')
    assert.equal(wall.properties.height_grade, 'D')
    assert.equal(wall.properties.height, modelHeight)
    for (const locale of ['en', 'it']) {
      const html = featureCard('1913', 'ordinary-building', locale, wall.properties)
      assert.match(html, marker)
      const card = html.slice(html.indexOf('data-san-simeon-1913-evidence'))
      assert.match(card, /A 4 011 \(IF56338\)/)
      assert.match(card, /A 4 029 \(IF56356\)/)
      assert.match(card, /musée Albert-Kahn · CC0/)
      assert.match(card, /617a7a43cf8b8968b337e659/)
      assert.match(card, /617a7a43cf8b8968b337e733/)
      assert.match(card, new RegExp(modelHeight + ' m'))
      for (const grade of locale === 'en' ? ['B · Depicted', 'C · Inferred', 'D · Unresolved'] :
        ['B · Raffigurato', 'C · Inferito', 'D · Da verificare']) assert.ok(card.includes(grade), grade)
      assert.equal(/Dome and lantern in the photographs|Cupola e lanterna nelle fotografie/.test(card), id === rotunda)
      assert.equal(/Visible portico and stairs|Portico e scalinata visibili/.test(card), id === portico)
    }
  }
})

test('adjacent buildings, roof tiers and other editions lack the church inspector evidence', () => {
  const wall = active.find(({ properties }) => properties.tier === 'wall' && properties.building_id === rotunda).properties
  const excludedTiers = active.filter(({ properties }) => properties.tier !== 'wall' &&
    [portico, rotunda].includes(properties.building_id))
  assert.deepEqual(excludedTiers.map(({ properties }) => properties.tier).sort(), ['ridge', 'roof', 'roof'])
  const neighbours = active.filter(({ properties }) => properties.tier === 'wall' && excluded.includes(properties.building_id))
  assert.equal(neighbours.length, excluded.length)
  for (const locale of ['en', 'it']) {
    for (const feature of [...neighbours, ...excludedTiers]) {
      assert.doesNotMatch(featureCard('1913', 'ordinary-building', locale, feature.properties), marker)
    }
    assert.doesNotMatch(featureCard('1913', 'ordinary-building', locale, { ...wall, base: 1 }), marker)
    assert.doesNotMatch(featureCard('1913', 'ordinary-building', locale, { ...wall, first: edition + 1 }), marker)
    assert.doesNotMatch(featureCard('1913', 'ordinary-building', locale, { ...wall, last: edition - 1 }), marker)
    assert.doesNotMatch(featureCard('1913', 'modern-water', locale, wall), marker)
    for (const era of evidenceEditionIds.filter(id => id !== '1913')) {
      for (const { properties } of features.filter(({ properties }) =>
        properties.tier === 'wall' && [portico, rotunda].includes(properties.building_id))) {
        assert.doesNotMatch(featureCard(era, 'ordinary-building', locale, properties), marker)
      }
    }
  }
})
