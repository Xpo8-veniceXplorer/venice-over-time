import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { evidenceEditionIds } from '../src/city-evidence.js'
import { featureCard } from '../src/review-reader.js'
import { tileFeatures, wallAt } from './support/tile-walls.js'

const bridgeheadId = 'osm-20804300-2f35176fd10fb478'
const eastWallId = 'osm-18047380-f9e49c6daa65d342'
const inlandWallId = 'osm-20804300-e914268fea54670d'
const marker = /data-ponte-croce-chimney-evidence/

function wallInTile(tile, id) {
  const bytes = Uint8Array.from(readFileSync(new URL(`../public/city/tiles/16/${tile}.pbf`, import.meta.url)))
  const { buildings } = new VectorTile(new Pbf(bytes)).layers
  for (let i = 0; i < buildings.length; i++) {
    const p = buildings.feature(i).properties
    if (p.building_id === id && p.tier === 'wall' && p.base === 0 && p.first <= 1 && p.last >= 1) return p
  }
  assert.fail(`Missing c. 1729 base wall ${id} in tile ${tile}`)
}

test('both Ponte della Croce bridgehead tile fragments show the localized evidence', () => {
  for (const tile of ['35010/23461', '35011/23461']) {
    const wall = wallInTile(tile, bridgeheadId)
    for (const [locale, profile, parcels, offsets, hold] of [
      ['en', /narrow chimney with a slightly wider cap/, /12306 is the leading candidate.*12305 remains plausible/, /27\.15 m and 28\.57 m/, /roof, mounting point and dimensions remain unresolved/],
      ['it', /comignolo stretto con una sommità un poco più larga/, /12306 è la candidata principale.*12305 resta plausibile/, /27,15 m e 28,57 m/, /Restano da accertare il tetto, il punto di appoggio e le dimensioni/],
    ]) {
      const card = featureCard('c1729', 'ordinary-building', locale, wall)
      const note = card.match(/<details data-ponte-croce-chimney-evidence>.*?<\/details>/s)?.[0]
      assert.ok(note)
      for (const expected of [
        profile, parcels, offsets, hold, /1726–27/, /col\.rct\.uk\/collection\/407267/,
        /6a01d71595738e168c9290b490c4b1bb408067a7\/1740_Catastici/, /zenodo\.16761169/, /2006629148/,
      ]) assert.match(note, expected)
    }
  }
})

test('the Ponte della Croce note is limited to the ordinary c. 1729 base wall', () => {
  const wall = wallInTile('35010/23461', bridgeheadId)
  // A c. 1729 block roof unit replaces the eastern stock wall. Take the wall drawn at its anchor.
  const east = tileFeatures(16, 35011, 23461).find(({ properties: p }) => p.building_id === eastWallId && p.tier === 'wall')
  const eastWall = wallAt([east.properties.building_lon, east.properties.building_lat], 1).properties
  const inlandWall = wallInTile('35011/23460', inlandWallId)
  for (const locale of ['en', 'it']) {
    for (const era of evidenceEditionIds.filter(id => id !== 'c1729')) {
      assert.doesNotMatch(featureCard(era, 'ordinary-building', locale, wall), marker)
    }
    for (const properties of [
      eastWall, inlandWall, { ...wall, tier: 'roof' }, { ...wall, base: 2 },
      { ...wall, first: 2 }, { ...wall, last: 0 },
    ]) assert.doesNotMatch(featureCard('c1729', 'ordinary-building', locale, properties), marker)
    assert.doesNotMatch(featureCard('c1729', 'san-simeon-piccolo', locale, wall), marker)
  }
})
