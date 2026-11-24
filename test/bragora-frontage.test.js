import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { evidenceEditionIds } from '../src/city-evidence.js'
import { featureCard } from '../src/review-reader.js'

const wallId = 'osm-19269730-85198f5bbbd31cdc'
const palaceId = 'osm-19269730-eafcd965bbf33646'
const marker = /data-bragora-frontage-evidence/
const edition = evidenceEditionIds.indexOf('1913')
const tile = new VectorTile(new Pbf(readFileSync(new URL('../public/city/tiles/16/35015/23462.pbf', import.meta.url))))
const buildings = tile.layers.buildings
const walls = Array.from({ length: buildings.length }, (_, i) => buildings.feature(i).properties)
  .filter(({ tier, first, last }) => tier === 'wall' && first <= edition && last >= edition)

test('the selected 1913 block shows evidence for the photographed frontage in both languages', () => {
  const wall = walls.find(({ building_id }) => building_id === wallId)
  assert.equal(wall.height, 5)
  for (const [locale, date, grades] of [
    ['en', /October 1912/, ['B · Depicted', 'C · Inferred', 'D · Unresolved']],
    ['it', /ottobre 1912/, ['B · Raffigurato', 'C · Inferito', 'D · Da verificare']],
  ]) {
    const card = featureCard('1913', 'ordinary-building', locale, wall)
    assert.match(card, marker)
    assert.match(card, date)
    assert.match(card, /Campo Bandiera e Moro/)
    assert.match(card, /5 m/)
    assert.match(card, /northern part of the west elevation|tratto nord del prospetto ovest/)
    assert.match(card, /southern part of the west elevation|tratto sud del prospetto ovest/)
    assert.match(card, /A 4 010 \(IF56337\)/)
    assert.match(card, /place-bandiera-et-moro\/617a7a43cf8b8968b337e658/)
    assert.match(card, /musée Albert-Kahn · CC0/)
    assert.doesNotMatch(card, /data-appearance-evidence/)
    for (const grade of grades) assert.ok(card.includes(grade), grade)
  }
})

test('the Bragora source stays off other editions, roof tiers and the neighbouring palace', () => {
  const wall = walls.find(({ building_id }) => building_id === wallId)
  const palace = walls.find(({ building_id }) => building_id === palaceId)
  assert.ok(palace)
  const excludedPicks = [palace, { ...wall, tier: 'roof' }, { ...wall, base: 5 }, { ...wall, first: edition + 1 }]
  for (const locale of ['en', 'it']) {
    for (const pick of excludedPicks) assert.doesNotMatch(featureCard('1913', 'ordinary-building', locale, pick), marker)
    for (const era of evidenceEditionIds.filter(id => id !== '1913')) {
      assert.doesNotMatch(featureCard(era, 'ordinary-building', locale, wall), marker)
    }
  }
})
