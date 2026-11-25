import assert from 'node:assert/strict'
import test from 'node:test'
import { domesticFacadeFor, domesticIdsFor } from '../src/domestic-facades.js'
import { featureCard } from '../src/review-reader.js'
import { santaSofiaFrontageHolds } from '../src/santa-sofia-frontage-evidence.js'

const stockWall = { tier: 'wall', base: 0, height: 5, first: 0, last: 6, height_source: 'atlas-modern-massing' }
const marker = /data-santa-sofia-hold/
const candidates = Object.keys(santaSofiaFrontageHolds)

test('Santa Sofia holds describe measured comparisons in both normal 3D card languages', () => {
  assert.equal(candidates.length, 4)
  for (const [locale, heading, court, passage] of [
    ['en', 'appearance on hold', '54.46 m²', '33.44 m²'],
    ['it', 'aspetto da verificare', '54,46 m²', '33,44 m²'],
  ]) {
    const cards = candidates.map(building_id => featureCard('1500', 'ordinary-building', locale, { ...stockWall, building_id }))
    for (const card of cards) {
      assert.match(card, marker)
      assert.ok(card.includes(heading))
      assert.match(card, /clevelandart\.org\/art\/1949\.565/)
      assert.match(card, /zenodo\.16761169/)
    }
    assert.ok(cards[0].includes(court))
    assert.ok(cards[2].includes(passage))
    assert.match(cards[1], /1774/)
    assert.match(cards[3], /1751.*1784/)
  }
})

test('Santa Sofia cards apply only to the selected 1500 ground-level walls', () => {
  const activeDomestics = domesticIdsFor('1500')
  for (const building_id of candidates) {
    const wall = { ...stockWall, building_id }
    assert.ok(!activeDomestics.includes(building_id))
    assert.equal(domesticFacadeFor('1500', wall), undefined)
    for (const edition of ['c1729', '1846', 'today']) {
      assert.doesNotMatch(featureCard(edition, 'ordinary-building', 'en', wall), marker)
    }
    for (const props of [{ tier: 'roof' }, { base: 2 }, { first: 1 }, { last: -1 }]) {
      assert.doesNotMatch(featureCard('1500', 'ordinary-building', 'en', { ...wall, ...props }), marker)
    }
  }
  for (const building_id of [
    'osm-20223010-a8d044378d2eff43', 'osm-19269990-5addf4bbbcbb274a',
    'osm-19269730-3932bd28c91840fd', 'osm-19269730-cb6b657f785ee5e4',
    'osm-20901570-46c4b63645867ef4',
  ]) {
    assert.doesNotMatch(featureCard('1500', 'ordinary-building', 'en', { ...stockWall, building_id }), marker)
  }
  assert.ok(activeDomestics.includes('osm-20901570-46c4b63645867ef4'))
})
