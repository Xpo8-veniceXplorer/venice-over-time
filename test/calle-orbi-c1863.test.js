import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { calleOrbiFrontage } from '../src/calle-orbi-c1863-frontage.js'
import { evidenceEditionIds } from '../src/city-evidence.js'
import { domesticFacadeFor } from '../src/domestic-facades.js'
import { appearanceFieldsFor } from '../src/period-materials.js'
import { featureCard } from '../src/review-reader.js'
import { wallAt } from './support/tile-walls.js'
import { editionSlot } from '../src/evidence-editions.js'

const wallId = 'osm-19269730-cd36371d1833614f'
const edition = 'c1863'
const editionIndex = editionSlot(edition)
const active = (part, index) => part.first <= index && index <= part.last
const section = /<details data-calle-orbi-c1863-evidence>[\s\S]*?<\/details>/
const locales = ['en', 'it']

function tileParts(row) {
  const tile = new URL(`../public/city/tiles/16/35014/${row}.pbf`, import.meta.url)
  const buildings = new VectorTile(new Pbf(readFileSync(tile))).layers.buildings
  return Array.from({ length: buildings.length }, (_, index) => buildings.feature(index).properties)
}

const parts = tileParts(23461)
const house = parts.filter(part => part.building_id === wallId)
const wall = house.find(part => part.tier === 'wall' && active(part, editionIndex))

test('the c. 1863 inspector describes the depicted bridge corner in English and Italian', () => {
  assert.ok(wall)
  assert.equal(wall.height, calleOrbiFrontage.proxyHeight)
  assert.equal(wall.height_grade, 'C')
  assert.deepEqual(appearanceFieldsFor(edition, wallId), [])
  for (const [locale, phrases] of [
    ['en', ['catalogued to 1863', 'round-headed upper openings', 'campo approach',
      'a balcony wraps around the corner onto the canal side', 'B · Depicted', 'D · Unresolved']],
    ['it', ['catalogata al 1863', 'due aperture superiori ad arco a tutto sesto', 'dal campo',
      'un balcone gira l’angolo sul lato del rio', 'B · Raffigurato', 'D · Da verificare']],
  ]) {
    const card = featureCard(edition, 'ordinary-building', locale, wall)
    const evidence = card.match(section)?.[0]
    assert.ok(evidence)
    for (const phrase of [...phrases, 'Ponte de Ruga Giuffa', 'Marciana 138.c.64', '/447/GEO0002960']) {
      assert.ok(evidence.includes(phrase), phrase)
    }
    assert.doesNotMatch(evidence, /GEO0002889|<img/)
  }
})

test('the c. 1863 note belongs to the selected ground wall in that edition alone', () => {
  // From 1846 the 1808 parcels replace the stock walls osm-20223010-5d944044b8bf9c26 and osm-19269730-8d0259e77eb9c94d.
  const vitturi = parts.find(part => part.building_id === 'epfl1808-8604' &&
    part.tier === 'wall' && active(part, editionIndex))
  const malipieroBlock = tileParts(23462).find(part => part.building_id === 'epfl1808-8712' &&
    part.tier === 'wall' && active(part, editionIndex))
  const upper = house.filter(part => part.tier !== 'wall' && active(part, editionIndex))
  assert.ok(vitturi && malipieroBlock)
  assert.deepEqual(upper.map(part => part.tier).sort(), ['ridge', 'roof'])
  for (const locale of locales) {
    for (const pick of [vitturi, malipieroBlock, ...upper, ...house.filter(part => !active(part, editionIndex)),
      { ...wall, base: 1 }]) {
      assert.doesNotMatch(featureCard(edition, 'ordinary-building', locale, pick), section)
    }
    assert.doesNotMatch(featureCard(edition, 'modern-water', locale, wall), section)
    for (const [index, era] of evidenceEditionIds.map(id => /** @type {[number, string]} */ ([editionSlot(id), id]))) {
      if (era === edition) continue
      // In 1500 and c. 1729 the block roof unit at the house anchor replaces the stock wall.
      const eraWall = house.find(part => part.tier === 'wall' && active(part, index)) ??
        (index <= 1 ? wallAt([wall.building_lon, wall.building_lat], index)?.properties : undefined)
      assert.ok(eraWall, era)
      assert.doesNotMatch(featureCard(era, 'ordinary-building', locale, eraWall), section, era)
    }
  }
})

test('the 1846 ground wall retains its grade-C domestic typology and unverified openings and finish', () => {
  const edition1846 = editionSlot('1846')
  const wall1846 = house.find(part => part.tier === 'wall' && active(part, edition1846))
  assert.ok(wall1846)
  const { facade, parcelEdges } = domesticFacadeFor('1846', wall1846)
  assert.equal(facade.grade, 'C')
  assert.equal(facade.value, 'nineteenth-century-domestic-frontage')
  assert.deepEqual(parcelEdges, [
    [60, '3587', 143420200, 96100172, 143420316, 96100344],
    [60, '3587', 143420272, 96100128, 143420336, 96100216],
  ])
  assert.deepEqual(appearanceFieldsFor('1846', wallId), [])
  for (const [locale, grade, limits] of [
    ['en', 'C · Inferred', 'Window positions, storey count, height and finishes at this date remain unverified.'],
    ['it', 'C · Inferito', 'Restano da verificare la posizione delle aperture, il numero di piani, l’altezza e le finiture a questa data.'],
  ]) {
    const card = featureCard('1846', 'ordinary-building', locale, wall1846)
    assert.ok(card.includes(grade), grade)
    assert.ok(card.includes(limits), limits)
    assert.doesNotMatch(card, /data-calle-orbi-c1863-evidence|GEO0002960/)
  }
})

test('the clicked foreground roof explains its schematic form in both languages', () => {
  for (const building_id of [wallId, 'osm-19269730-75ceda47837a2cb0', undefined]) {
    const pick = { building_id, tier: 'roof', schematicRoof: true }
    for (const [locale, text] of [['en', 'slope, ridge and covering'], ['it', 'pendenza, il colmo e il manto']]) {
      const card = featureCard(edition, 'ordinary-building', locale, pick)
      assert.ok(card.includes(text))
      assert.doesNotMatch(card, /data-calle-orbi-c1863-evidence|GEO0002960/)
    }
  }
})
