import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { camerlenghiId } from '../src/camerlenghi-1913.js'
import { evidenceEditionIds } from '../src/city-evidence.js'
import { appearanceFieldsFor } from '../src/period-materials.js'
import { featureCard } from '../src/review-reader.js'

const edition = evidenceEditionIds.indexOf('1913')
const tile = new URL('../public/city/tiles/16/35013/23461.pbf', import.meta.url)
const buildings = new VectorTile(new Pbf(readFileSync(tile))).layers.buildings
const walls = Array.from({ length: buildings.length }, (_, index) => buildings.feature(index).properties)
  .filter(({ tier, base, first, last }) => tier === 'wall' && base === 0 && first <= edition && last >= edition)
const frontages = [
  ['osm-19269730-c711f427fe6cb9bd', 'Ca’ da Mosto', 5, false],
  ['osm-19269730-821931ceb79590b1', 'Palazzo Dolfin', 5, true],
  ['osm-20223010-6caf6755ebc17357', 'Palazzo Benvenuti', 15, false],
]
const section = /data-rialto-right-bank-evidence/

test('the 1913 wall cards link the dated and comparison photographs in both languages', () => {
  for (const [id, name, height, roof] of frontages) {
    const wall = walls.find(({ building_id }) => building_id === id)
    assert.equal(wall.height, height)
    assert.equal(wall.height_grade, 'D')
    assert.deepEqual(appearanceFieldsFor('1913', id), [])
    for (const [locale, date, depicted, unresolved] of [
      ['en', 'October 1912', 'B · Depicted', 'D · Unresolved'],
      ['it', 'ottobre 1912', 'B · Raffigurato', 'D · Da verificare'],
    ]) {
      const html = featureCard('1913', 'ordinary-building', locale, wall)
      assert.match(html, section)
      for (const value of [name, date, depicted, unresolved]) assert.ok(html.includes(value), value)
      assert.match(html, /A 4 012 \(IF56339\)/)
      assert.match(html, /617a7a43cf8b8968b337e65a/)
      assert.match(html, /Fortepan_6842\.jpg/)
      assert.equal(/Visible roof silhouette|Sagoma visibile del tetto/.test(html), roof)
    }
  }
})

test('other editions, roof picks and neighbouring walls keep their original evidence', () => {
  for (const locale of ['en', 'it']) {
    for (const [id] of frontages) {
      const wall = walls.find(({ building_id }) => building_id === id)
      for (const pick of [{ ...wall, tier: 'roof' }, { ...wall, base: 5 }, { ...wall, first: edition + 1 }]) {
        assert.doesNotMatch(featureCard('1913', 'ordinary-building', locale, pick), section)
      }
      for (const era of evidenceEditionIds.filter(id => id !== '1913')) {
        assert.doesNotMatch(featureCard(era, 'ordinary-building', locale, wall), section)
      }
    }
    for (const id of [
      camerlenghiId,
      'osm-19269730-cb6b657f785ee5e4', // Ca’ Zago
      'osm-4492681122-e94c03d0634ccd76', // Across Campiello del Remer
      'osm-4492680682-030777197ace4277', // Palazzo Remer
      'osm-20223010-acec60adca61cc28', // Palazzo Civran
      'osm-19269990-4106f75f65e8a11a', // Casa Perducci
      'osm-20658890-61c0d28e6ef70ec8', // Ca’ Ruzzini
    ]) {
      const wall = walls.find(({ building_id }) => building_id === id)
      assert.ok(wall)
      assert.doesNotMatch(featureCard('1913', 'ordinary-building', locale, wall), section)
    }
  }
})
