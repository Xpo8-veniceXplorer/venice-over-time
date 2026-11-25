import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { evidenceEditionIds } from '../src/city-evidence.js'
import { featureCard } from '../src/review-reader.js'

const wallId = 'osm-19269730-e441812e00ec301d'
const eastId = 'osm-19269730-07c98251e629bd3b'
const edition = '1913'
const editionIndex = evidenceEditionIds.indexOf(edition)
const active = (part, index) => part.first <= index && part.last >= index
const section = /<details data-querini-1913-evidence>[\s\S]*?<\/details>/
const tile = new URL('../public/city/tiles/16/35014/23462.pbf', import.meta.url)
const buildings = new VectorTile(new Pbf(readFileSync(tile))).layers.buildings
const parts = Array.from({ length: buildings.length }, (_, index) => buildings.feature(index).properties)
const ownerParts = parts.filter(part => part.building_id === wallId)
const datedParts = ownerParts.filter(part => active(part, editionIndex))
const walls = datedParts.filter(part => part.tier === 'wall')
const [owner] = walls

test('the 1913 Querini wall describes the square-facing fragment and holds the canal face in both languages', () => {
  assert.equal(walls.length, 1)
  assert.equal(owner.base, 0)
  assert.equal(owner.wall_height, 5)
  assert.equal(owner.appearance_grade, 'D')
  assert.equal(owner.ordinary_review, 'block')
  for (const [locale, phrases] of [
    ['en', ['south façade facing the square', 'October 1912', 'two upper shuttered windows',
      '1808 parcel evidence concerns the west wall along Rio del Mondo Novo',
      'canal wall’s openings and finishes remain unknown', 'B · Depicted', 'D · Unresolved']],
    ['it', ['prospetto sud sulla piazzetta', 'ottobre 1912', 'due finestre con imposte al piano superiore',
      'riscontro catastale del 1808 riguarda il muro ovest sul Rio del Mondo Novo',
      'aperture e le finiture del muro sul rio', 'B · Raffigurato', 'D · Da verificare']],
  ]) {
    const card = featureCard(edition, 'ordinary-building', locale, owner)
    const evidence = card.match(section)?.[0]
    assert.ok(evidence)
    for (const phrase of [...phrases, 'Castello 5258', 'A 4 028 (IF56355)', 'musée Albert-Kahn · CC0',
      '617a7a43cf8b8968b337e732', 'panoramio_(110).jpg', 'Priv_bridge_on_clo_querini.jpg']) {
      assert.ok(evidence.includes(phrase), phrase)
    }
  }
})

test('the Querini note stays off nearby walls, roof tiers, inactive picks and other editions', () => {
  const east = parts.find(part => part.building_id === eastId && part.tier === 'wall' && active(part, editionIndex))
  assert.ok(east)
  const upper = datedParts.filter(part => part.tier !== 'wall')
  assert.deepEqual(upper.map(part => part.tier).sort(), ['ridge', 'roof'])
  for (const locale of ['en', 'it']) {
    for (const pick of [east, ...upper, ...ownerParts.filter(part => !active(part, editionIndex)),
      { ...owner, base: 1 }]) {
      assert.doesNotMatch(featureCard(edition, 'ordinary-building', locale, pick), section)
    }
    assert.doesNotMatch(featureCard(edition, 'modern-water', locale, owner), section)
    for (const [index, era] of evidenceEditionIds.entries()) {
      if (era === edition) continue
      const wall = ownerParts.find(part => part.tier === 'wall' && active(part, index))
      assert.ok(wall, era)
      assert.doesNotMatch(featureCard(era, 'ordinary-building', locale, wall), section, era)
      assert.doesNotMatch(featureCard(era, 'ordinary-building', locale, owner), section, era)
    }
  }
})
