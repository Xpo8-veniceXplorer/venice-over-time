import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { evidenceEditionIds } from '../src/city-evidence.js'
import { featureCard } from '../src/review-reader.js'
import { insideFootprint } from '../src/state.js'

const wallId = 'osm-19269990-5ddc7c024f31b27e'
const wing = [12.346311, 45.438365]
const west = [12.345970, 45.438102]
const edition = 'c1886'
const tile = [35015, 23461, 16]
const { buildings } = new VectorTile(new Pbf(Uint8Array.from(readFileSync(new URL(
  '../public/city/tiles/16/35015/23461.pbf', import.meta.url,
))))).layers
const features = Array.from({ length: buildings.length }, (_, index) => buildings.feature(index).toGeoJSON(...tile))
const active = (era, { properties }) => {
  const index = evidenceEditionIds.indexOf(era)
  return properties.first <= index && properties.last >= index
}
const section = /<details data-santa-giustina-evidence open>[\s\S]*?<\/details>/

function wallAt(era, point, id) {
  const walls = features.filter(feature => {
    if (feature.properties.tier !== 'wall' || !active(era, feature)) return false
    const { coordinates, type } = feature.geometry
    const polygons = type === 'Polygon' ? [coordinates] : coordinates
    return polygons.some(([outer, ...holes]) => insideFootprint(point, outer) &&
      !holes.some(ring => insideFootprint(point, ring)))
  })
  assert.deepEqual(walls.map(wall => wall.properties.building_id), [id], era + ' / ' + point.join(','))
  return walls[0].properties
}

const { packets } = JSON.parse(readFileSync(new URL('../public/reviews/building-draws.json', import.meta.url)))
const draw = packets.find(packet => packet.eraId === edition && packet.area === 'castello')

test('both c. 1886 Santa Giustina wall anchors show the same independently graded bilingual record', () => {
  assert.deepEqual(draw.ordinary[39], [wallId, ...wing])
  assert.equal(draw.mandatory.includes(wallId), false)
  for (const [locale, documented, inferred, unresolved] of [
    ['en', /1872 Giuseppe Tassini.*naval educational establishment.*surviving west front.*1640/,
      /1722 engraving.*15 May 2012.*dressed stonework.*central round-arched portal.*two rectangular side openings.*north wing beside Calle del Te Deum, about 40 m.*at block scale/,
      /north wing’s elevation and roof remain unresolved.*exact crown.*grilles, glazing, door leaves and surface finish around 1886/],
    ['it', /1872 Giuseppe Tassini.*casa di educazione della Marina.*facciata occidentale superstite.*1640/,
      /incisione del 1722.*15 maggio 2012.*pietra lavorata.*portale centrale a tutto sesto.*due aperture laterali rettangolari.*ala nord presso Calle del Te Deum, a circa 40 m.*alla scala dell’isolato/,
      /prospetto e la copertura dell’ala nord restano da verificare.*1886 circa.*profilo esatto del coronamento.*inferriate, i vetri, i battenti del portale e la finitura/],
  ]) {
    const cards = [wing, west].map(anchor => featureCard(edition, 'ordinary-building', locale, wallAt(edition, anchor, wallId)))
    assert.equal(cards[0], cards[1], locale)
    assert.ok(cards[0].includes(edition + ' / ' + wallId))
    const evidence = cards[0].match(section)?.[0]
    assert.ok(evidence, locale)
    for (const [grade, pattern] of [['B', documented], ['C', inferred], ['D', unresolved]]) {
      const paragraph = evidence.split(`<p><strong>${grade}</strong> · `)[1]?.split('</p>')[0]
      assert.match(paragraph, pattern, locale + ' / ' + grade)
    }
    for (const link of ['/page/n355/mode/1up', '/item/O597513/', '?curid=19501622', '19befcbb-a930-46eb-856c-74d1c25c7da8']) {
      assert.ok(evidence.includes(link), link)
    }
  }
})

test('the reader keeps other Castello walls and earlier and later editions outside the Santa Giustina record', () => {
  const [westBank7, westBank34] = [draw.ordinary[6], draw.ordinary[33]]
  assert.equal(westBank7[0], 'osm-19269990-01fd4c31393aa771')
  assert.equal(westBank34[0], 'osm-66393180-f754c59b5e1a2824')
  const roof = features.find(feature => feature.properties.building_id === wallId &&
    feature.properties.tier === 'roof' && active(edition, feature))
  // The 1808 parcels replace both drawn stock walls in c. 1886, as the frozen draw records, and the
  // Santa Giustina stock wall in the other 1846–1913 editions.
  assert.deepEqual([westBank7, westBank34].map(([id]) => draw.frozen.successors[id]), ['epfl1808-9182', 'epfl1808-9160'])
  const controls = [
    ...[westBank7, westBank34].map(([id, ...point]) => [edition, wallAt(edition, point, draw.frozen.successors[id])]),
    [edition, roof.properties],
    ['c1863', wallAt('c1863', wing, 'epfl1808-15778')],
    ['1913', wallAt('1913', wing, 'epfl1808-15778')],
    ['today', wallAt('today', wing, wallId)],
    ['today', wallAt('today', west, 'ctrn-2855144-a41552e70e166b21')],
  ]
  for (const locale of ['en', 'it']) {
    for (const [era, properties] of controls) {
      const card = featureCard(era, 'ordinary-building', locale, properties)
      assert.ok(card.includes(era + ' / ' + properties.building_id), locale)
      assert.doesNotMatch(card, section, era + ' / ' + locale)
    }
    const arsenale = featureCard(edition, 'arsenale', locale)
    assert.match(arsenale, /2001701052/)
    assert.doesNotMatch(arsenale, section)
  }
})
