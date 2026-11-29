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

const wallId = 'osm-19269730-13c6cad667f24749'
// The 1808 parcel that replaced the opposite stock wall osm-19269730-6568b2727dc9f9fe from 1846.
const oppositeId = 'epfl1808-8531'
// The stock outline that carries CTRN 2853917's eaves in Today.
const surveyId = 'osm-19269730-13c6cad667f24749'
const section = /<details data-castello-6218-evidence open>[\s\S]*?<\/details>/
const tile = new URL('../public/city/tiles/16/35014/23461.pbf', import.meta.url)
const buildings = new VectorTile(new Pbf(readFileSync(tile))).layers.buildings
const ids = new Set([wallId, oppositeId, surveyId])
const parts = []
for (let i = 0; i < buildings.length; i++) {
  const part = buildings.feature(i)
  if (ids.has(part.properties.building_id)) parts.push(part.toGeoJSON(35014, 23461, 16))
}

function surface(era, tier, id = wallId) {
  const index = evidenceEditionIds.indexOf(era)
  const matches = parts.filter(({ properties: p }) =>
    p.building_id === id && p.tier === tier && p.first <= index && index <= p.last)
  assert.equal(matches.length, 1, `${id} / ${era} / ${tier}`)
  return matches[0]
}

const wall = surface('1846', 'wall')
const opposite = surface('1846', 'wall', oppositeId)
const roof = surface('1846', 'roof')
const ridge = surface('1846', 'ridge')

test('Castello 6218 adds bilingual evidence to the ordinary 1846 ground-wall record', () => {
  assert.equal(wall.properties.height, 5)
  assert.equal(wall.properties.height_grade, 'D')
  assert.equal(domesticFacadeFor('1846', wall.properties), undefined)
  for (const [locale, ...phrases] of [
    ['en', 'B · Depicted', 'C · Inferred', 'D · Unresolved', 'two present-day doorways, 6218 and 6219',
      'three to four years later than 1846', 'does not establish the windows’ state in 1846', '2.5–2.7 m', '1.60 m', 'local affine fit', 'Six withheld corners', 'shutters and blocking remain unresolved', 'relief is left unplaced'],
    ['it', 'B · Raffigurato', 'C · Inferito', 'D · Da verificare', 'due ingressi odierni, 6218 e 6219',
      'successiva al 1846 di tre o quattro anni', 'non dimostra lo stato delle finestre nel 1846', '2,5–2,7 m', '1,60 m', 'registrazione affine locale', 'sei vertici di controllo', 'scuri e delle tamponature', 'rilievo delle finestre in sospeso'],
  ]) {
    const card = featureCard('1846', 'ordinary-building', locale, wall.properties)
    const evidence = card.match(section)?.[0]
    assert.ok(evidence, locale)
    for (const phrase of [...phrases, '1849–50', '3546', '411', 'h2p37f.html', 'h2houseno76.html',
      '10.5281/zenodo.16761169', 'ASVE_MA_003236']) {
      assert.ok(evidence.includes(phrase), `${locale} / ${phrase}`)
    }
    // The kept wall takes the pipeline's grades of its 1808 parcel. Its height stays a placeholder (bake-i3-corrections.json).
    assert.deepEqual(Array.from(card.matchAll(/<summary>([A-D]) · /g), match => match[1]), ['C', 'C', 'D', 'C', 'C', 'C'])
    assert.doesNotMatch(evidence, /<img/)
    for (const part of [opposite, roof, ridge]) {
      assert.doesNotMatch(featureCard('1846', 'ordinary-building', locale, part.properties), section)
    }
    for (const era of ['c1729', 'c1863', 'c1886']) {
      // After 1846 the 1808 parcel at the house anchor replaces the stock wall, and in c. 1729 the block roof unit.
      const other = wallAt([wall.properties.building_lon, wall.properties.building_lat], evidenceEditionIds.indexOf(era))
      assert.ok(other, era)
      assert.doesNotMatch(featureCard(era, 'ordinary-building', locale, other.properties), section, era)
    }
    assert.doesNotMatch(featureCard('today', 'ordinary-building', locale, surface('today', 'wall', surveyId).properties), section)
    for (const properties of [{ ...wall.properties, base: 1 }, { ...wall.properties, first: 3 }]) {
      assert.doesNotMatch(featureCard('1846', 'ordinary-building', locale, properties), section)
    }
  }
})

test('the 1846 click opens the shared wall record and keeps nearby wall and rooftop clicks distinct', async t => {
  const app = installSceneDoubles()
  t.after(() => app.hooks.deregister())
  await app.open('/?era=1846&view=3d&cam=12.34157,45.43817,18.5,62,0')
  for (let i = 0; i < 100 && !app.maps.at(-1)?.getLayer('period-scene'); i++) await setTimeout(10)
  const map = app.maps.at(-1)
  assert.ok(map.getLayer('period-scene'))
  const layerIds = { wall: 'city-buildings', roof: 'city-roofs', ridge: 'city-ridges' }

  function click(...parts) {
    map.foreground = parts.map(part => {
      const { base, height, tier } = part.properties
      return { ...part, layer: { id: layerIds[tier], type: 'fill-extrusion',
        paint: { 'fill-extrusion-base': base, 'fill-extrusion-height': height } } }
    })
    const dialog = app.get('dialog-content')
    dialog.innerHTML = ''
    map.fire('click', { point: app.click, lngLat: map.getCenter() })
    return dialog.innerHTML
  }

  assert.match(click(wall), section)
  const otherWall = click(opposite, wall)
  assert.ok(otherWall.includes(`1846 / ${oppositeId}`))
  assert.doesNotMatch(otherWall, section)
  for (const top of [roof, ridge]) {
    const rooftop = click(top, wall)
    assert.ok(rooftop.includes(`1846 / ${wallId}`))
    assert.match(rooftop, /slope, ridge and covering/)
    assert.doesNotMatch(rooftop, section)
  }
})
