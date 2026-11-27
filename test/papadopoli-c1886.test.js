import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { evidenceEditionIds } from '../src/city-evidence.js'
import { featureCard } from '../src/review-reader.js'

const wallId = 'osm-20223010-ad2bb690f152cc28'
const marker = /Palazzo Marcello–Pindemonte–Papadopoli/

function c1886Wall() {
  const bytes = Uint8Array.from(readFileSync(new URL('../public/city/tiles/16/35014/23461.pbf', import.meta.url)))
  const { buildings } = new VectorTile(new Pbf(bytes)).layers
  for (let i = 0; i < buildings.length; i++) {
    const p = buildings.feature(i).properties
    if (p.building_id === wallId && p.tier === 'wall' && p.base === 0 && p.first <= 4 && p.last >= 4) return p
  }
  assert.fail(`Missing c. 1886 base wall ${wallId}`)
}

test('draw 48 shows the Ongania plate 56 note in both languages', () => {
  const wall = c1886Wall()
  for (const [locale, observed, open] of [
    ['en', /plate 56 shows tall openings.*projecting balconies/, /exposure date.*remain open/],
    ['it', /tavola 56 di Ongania mostra.*balconi aggettanti/, /Restano da accertare la data della ripresa/],
  ]) {
    const card = featureCard('c1886', 'ordinary-building', locale, wall)
    for (const expected of [marker, observed, open, /gri_33125000913786\/page\/n126/, /O6jAykzH6-sC/]) {
      assert.match(card, expected)
    }
  }
})

test('the draw 48 note is limited to the c. 1886 base wall', () => {
  const wall = c1886Wall()
  for (const locale of ['en', 'it']) {
    for (const era of evidenceEditionIds.filter(id => id !== 'c1886')) {
      assert.doesNotMatch(featureCard(era, 'ordinary-building', locale, wall), marker)
    }
    for (const properties of [
      { ...wall, building_id: 'osm-0-other' }, { ...wall, tier: 'roof' }, { ...wall, base: 15 },
      { ...wall, first: 5 }, { ...wall, last: 3 },
    ]) assert.doesNotMatch(featureCard('c1886', 'ordinary-building', locale, properties), marker)
  }
})
