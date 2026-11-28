import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { setTimeout } from 'node:timers/promises'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { evidenceEditionIds } from '../src/city-evidence.js'
import { domesticFacadeFor } from '../src/domestic-facades.js'
import { featureCard } from '../src/review-reader.js'
import { installSceneDoubles } from './support/scene-entry.js'
import { wallAt } from './support/tile-walls.js'

const wallId = 'osm-20223010-e6d950de06605680'
const marker = /data-casa-zane-1846-evidence/
const x = 35012, y = 23461, z = 16
const buildings = new VectorTile(new Pbf(readFileSync(new URL(
  `../public/city/tiles/${z}/${x}/${y}.pbf`, import.meta.url,
)))).layers.buildings
const records = Array.from({ length: buildings.length }, (_, i) => buildings.feature(i))

function active(part, era) {
  const edition = evidenceEditionIds.indexOf(era)
  return part.properties.first <= edition && part.properties.last >= edition
}

function partOfHouse(tier, era = '1846') {
  const part = records.find(part => active(part, era) &&
    part.properties.building_id === wallId && part.properties.tier === tier)
  // After 1846 the 1808 parcel at the house anchor replaces the stock wall, and before 1846 the block roof unit.
  const anchor = records.find(part => active(part, '1846') && part.properties.building_id === wallId &&
    part.properties.tier === 'wall').properties
  const successor = part ?? (tier === 'wall' && ['1500', 'c1729', 'c1863', 'c1886', '1913'].includes(era)
    ? wallAt([anchor.building_lon, anchor.building_lat], evidenceEditionIds.indexOf(era)) : undefined)
  assert.ok(successor, `${era} ${tier}`)
  return successor
}

test('Casa degli Zane grades the photographed forms, 1846 continuity and placement separately in both languages', () => {
  const wall = partOfHouse('wall')
  const roof = partOfHouse('roof')
  const ridge = partOfHouse('ridge')
  const neighbour = records.find(part => active(part, '1846') && part.properties.tier === 'wall' &&
    part.properties.building_id !== wallId)
  const ring = wall.loadGeometry()[0].map(point => [x * 4096 + point.x, y * 4096 + point.y])
  const join = ring.findIndex(([gx, gy]) => gx === 143411832 && gy === 96097484)
  assert.ok(join >= 0)
  assert.deepEqual(ring.slice(join, join + 4), [
    [143411832, 96097484], [143411940, 96097564], [143411944, 96097556], [143412040, 96097620],
  ])
  assert.equal(domesticFacadeFor('1846', wall.properties), undefined)

  for (const [locale, phrases] of Object.entries({
    en: ['four Gothic surrounds', 'four crosses and eight roundels', 'inferred to have been present in 1846',
      'placement remains unresolved between the two model segments', 'glazing, doorway, exact finish, hue, stone type and relief depth'],
    it: ['quattro cornici della quadrifora', 'quattro croci e otto tondi', 'nel 1846 è inferita',
      'resta incerta tra i due segmenti', 'vetrate, porta, finitura, colore, tipo di pietra e profondità del rilievo'],
  })) {
    const card = featureCard('1846', 'ordinary-building', locale, wall.properties)
    assert.match(card, marker)
    for (const phrase of [...phrases, 'Santa Croce 2172', '10839', '1849–50', '1851–53',
      'h2p25t.html', 'h2no70.html', 'Daguerreotype-venice.jpg', 'zenodo.16761169']) {
      assert.ok(card.includes(phrase), phrase)
    }
    assert.match(card, /data-casa-zane-1846-evidence[\s\S]*<strong>B · [^<]+<\/strong>[\s\S]*<strong>C · [^<]+<\/strong>[\s\S]*<strong>D ·/)
    for (const part of [roof, ridge, neighbour]) {
      assert.doesNotMatch(featureCard('1846', 'ordinary-building', locale, part.properties), marker)
    }
    for (const era of ['c1729', 'c1863']) {
      assert.doesNotMatch(featureCard(era, 'ordinary-building', locale, partOfHouse('wall', era).properties), marker)
    }
    assert.doesNotMatch(featureCard('1846', 'ordinary-building', locale, { ...wall.properties, first: 3 }), marker)
  }
})

test('the ordinary 1846 map click opens the Casa degli Zane wall note and keeps the roof card distinct', async t => {
  const app = installSceneDoubles()
  t.after(() => app.hooks.deregister())
  await app.open('/?era=1846&view=3d&cam=12.33040,45.43968,16,55,0')
  for (let i = 0; i < 100 && !app.maps.at(-1)?.getLayer('period-scene'); i++) await setTimeout(10)
  const map = app.maps.at(-1)
  assert.ok(map?.getLayer('period-scene'))
  const hit = (tier, id) => ({ ...partOfHouse(tier).toGeoJSON(x, y, z), layer: { id } })
  const wall = hit('wall', 'city-buildings')
  const click = (...features) => {
    map.foreground = features
    app.get('dialog-content').innerHTML = ''
    map.fire('click', { point: app.click, lngLat: map.getCenter() })
    return app.get('dialog-content').innerHTML
  }
  assert.match(click(wall), marker)
  for (const [tier, layer] of [['roof', 'city-roofs'], ['ridge', 'city-ridges']]) {
    const card = click(hit(tier, layer), wall)
    assert.ok(card.includes(wallId))
    assert.doesNotMatch(card, marker)
  }
})
