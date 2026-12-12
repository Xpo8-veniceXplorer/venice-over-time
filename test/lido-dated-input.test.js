import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'
import { landmarkDefinitions } from '../src/city-landmarks.js'
import { featureEvidence } from '../src/city-evidence.js'
import { featureCard } from '../src/review-reader.js'
import { lidoSanNicoloStates } from '../src/lido-san-nicolo.js'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { insideRing, tileFeatures } from './support/tile-walls.js'

const read = (/** @type {string} */ path) => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'))
const eras = ['1500', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']
const lido = read('research/data/islands/lido.json')
const revisions = read('public/city/revisions.geojson').features
const desBains = 'island-ctrn-31ff4c39-5c7a-4b2e-a5ab-ff13da9b0345'
const smeChurch = 'island-ctrn-11126232-749b-45d3-9a40-57ccbe6c9b0d'
const malamoccoChurch = 'island-ctrn-0282c918-7c56-4bfd-b72f-992d5e6a8adc'
const malamoccoTower = 'island-ctrn-945ceb48-5b36-4797-9227-8d904d93b01f'
// The Lido's walls in the z14 tiles, which hold every wall at least once, with their outer rings in degrees.
const walls = readdirSync(new URL('../public/city/tiles/14/', import.meta.url)).flatMap(x =>
  readdirSync(new URL(`../public/city/tiles/14/${x}/`, import.meta.url)).flatMap(file =>
    tileFeatures(14, Number(x), Number(file.slice(0, -4))).map(feature => ({ feature, x: Number(x), y: Number(file.slice(0, -4)) }))))
  .filter(({ feature }) => feature.properties.tier === 'wall' && feature.properties.island_area === 'lido')
  .map(({ feature, x, y }) => {
    const { geometry } = feature.toGeoJSON(x, y, 14)
    return { ...feature.properties, rings: geometry.type === 'Polygon' ? [geometry.coordinates[0]] : geometry.coordinates.map(polygon => polygon[0]) }
  })
const inEdition = (/** @type {string} */ era) => walls.filter(wall => wall.first <= eras.indexOf(era) && eras.indexOf(era) <= wall.last)
// Single outlines, and the block groups' units, which the input draws where the evidence is at block scale.
const standing = (/** @type {string} */ era) => inEdition(era).filter(wall => wall.height_source !== 'period-city-blocks')
const units = (/** @type {string} */ era, /** @type {string} */ group) => inEdition(era).filter(wall => wall.building_id.startsWith(`island-block-lido-${group}`))
const ids = (/** @type {string} */ era) => new Set(standing(era).map(wall => wall.building_id))
/** The outer rings of the snapshot's beaches, airfield, sports grounds and parks over the Lido (public/modern/14). */
function openLand() {
  const rings = []
  for (let x = 8751; x <= 8757; x++) for (let y = 5864; y <= 5871; y++) {
    const url = new URL(`../public/modern/14/${x}/${y}.pbf`, import.meta.url)
    if (!existsSync(url)) continue
    const tile = new VectorTile(new Pbf(new Uint8Array(readFileSync(url))))
    for (const name of ['landcover', 'landuse', 'aeroway']) {
      const layer = tile.layers[name]
      for (let i = 0; layer && i < layer.length; i++) {
        const feature = layer.feature(i)
        const { class: kind, subclass } = feature.properties
        if (!(kind === 'sand' || kind === 'pitch' || kind === 'stadium' || kind === 'aerodrome' || kind === 'apron' ||
          subclass === 'beach' || subclass === 'park' || subclass === 'golf_course')) continue
        const { geometry } = feature.toGeoJSON(x, y, 14)
        if (geometry.type === 'Polygon') rings.push(geometry.coordinates[0])
        else if (geometry.type === 'MultiPolygon') for (const polygon of geometry.coordinates) rings.push(polygon[0])
      }
    }
  }
  return rings
}
const insideAny = (/** @type {any} */ wall, /** @type {[number, number][]} */ ring) => wall.rings.flat().some((/** @type {[number, number]} */ point) => insideRing(point, ring))

test('the Grand Hotel des Bains, built in 1899–1900, is absent in c. 1886 and stands in 1913 at its dated height', () => {
  assert.ok(!ids('c1886').has(desBains))
  const hotel = standing('1913').filter(wall => wall.building_id === desBains)
  assert.ok(hotel.length > 0)
  assert.ok(hotel.every(wall => wall.height === 18.6), JSON.stringify(hotel.map(wall => wall.height)))
})

test('from 1846 to c. 1886 the Lido draws only Malamocco’s old core and Santa Maria Elisabetta’s church', () => {
  const core = lido.editions['1846'].builtExtent.coordinates[0]
  for (const era of ['1846', 'c1863', 'c1886']) {
    const outside = standing(era).filter(wall => wall.building_id !== smeChurch &&
      !wall.rings.flat().some((/** @type {[number, number]} */ point) => insideRing(point, core)))
    assert.deepEqual(outside.map(wall => wall.building_id), [], era)
    assert.ok(ids(era).has(smeChurch), era)
    // Sheds and placeholder heights are held, so every wall carries a carried-back height.
    for (const id of lido.editions[era].remove) assert.ok(!ids(era).has(id), `${era} ${id}`)
  }
})

test('Malamocco is a block group on its old core in 1500, c. 1729 and 1913, with only its dated buildings as outlines', () => {
  const core = lido.editions['1846'].builtExtent.coordinates[0]
  for (const era of ['1500', 'c1729', '1913']) {
    const village = units(era, 'malamocco-village')
    assert.ok(village.length > 100, era)
    // The village's place is inferred (C); its perimeter on today's canals and streets is a placeholder (D).
    assert.ok(village.every(wall => insideAny(wall, core) && wall.position_grade === 'C' && wall.footprint_grade === 'D'), era)
  }
  for (const era of ['1500', 'c1729']) {
    assert.deepEqual([...ids(era)].sort(), [...lido.editions[era].keep].sort(), era)
  }
})

test('churches and the bell tower take their own heights, never the house storey rule', () => {
  const heightOf = (/** @type {string} */ era, /** @type {string} */ id) => [...new Set(standing(era).filter(wall => wall.building_id === id).map(wall => wall.height))]
  for (const era of ['1500', 'c1729']) {
    assert.deepEqual(heightOf(era, malamoccoChurch), [12.5], era)
    assert.ok(standing(era).filter(wall => wall.building_id === malamoccoChurch).every(wall => wall.height_grade === 'C'), era)
  }
  assert.deepEqual(heightOf('c1729', smeChurch), [7.25])
  // Their cards say the height comes from a dated source, not from the storey rule (review round 2, S5).
  const [church] = standing('1500').filter(wall => wall.building_id === malamoccoChurch)
  const card = featureCard('1500', 'ordinary-building', 'en', church)
  assert.match(card, /Building with a height from a dated source/)
  assert.doesNotMatch(card, /height from the storey rule/)
  // A wall whose Today height is carried back says so.
  const [house] = standing('1846').filter(wall => wall.building_id !== smeChurch && wall.building_id !== malamoccoTower)
  assert.match(featureCard('1846', 'ordinary-building', 'en', house), /carried back from its Today outline and height/)
  // The older tower of 1500 is held; Levi's seventeenth-century tower stands at 19 m from c. 1729.
  assert.ok(!ids('1500').has(malamoccoTower))
  for (const era of ['c1729', '1846', 'c1886', '1913', '1997']) assert.deepEqual(heightOf(era, malamoccoTower), [19], era)
})

test('1913 keeps a modern outline only where a dated source identifies the building, and traces the rest from the plan', () => {
  // Every single outline is identified: no built extent admits unidentified outlines, Malamocco's included.
  assert.ok(!('builtExtent' in lido.editions['1913']))
  assert.deepEqual([...ids('1913')].sort(), [...lido.editions['1913'].keep].sort())
  assert.ok(ids('1913').has(malamoccoChurch) && ids('1913').has(malamoccoTower))
  assert.ok(units('1913', 'malamocco-village').length > 100)
  // The plan's lost buildings are whole traced groups, the Stabilimento and the Colonia among them, dated B by the plan.
  for (const group of ['plan-buildings', 'bathing-cabins', 'stabilimento-dei-bagni', 'colonia-bagni-marini']) {
    const drawn = units('1913', group)
    assert.ok(drawn.length > 0, group)
    assert.ok(drawn.every(wall => wall.date_grade === 'B' && wall.first === 5 && wall.last === 5), group)
  }
  assert.ok(units('1913', 'bathing-cabins').every(wall => wall.height === 3.1))
})

test('1997 draws its dated buildings singly and the Landsat scene’s built-up land as block units', () => {
  assert.deepEqual([...ids('1997')].sort(), [...lido.editions['1997'].keep].sort())
  const built = units('1997', 'built-up-1997')
  assert.ok(built.length > 1000)
  assert.ok(built.every(wall => wall.position_grade === 'C' && wall.footprint_grade === 'D'))
  // None stands on the MOSE widening or the San Nicolò jetty, and none before or after 1997.
  assert.ok(built.every(wall => wall.first === 6 && wall.last === 6))
  // None stands on the open land the snapshot maps: beaches, the airfield, sports grounds and parks.
  const open = openLand()
  assert.ok(open.length > 20)
  const onOpen = built.filter(wall => open.some(ring => insideRing([wall.building_lon, wall.building_lat], ring)))
  assert.deepEqual(onOpen.map(wall => wall.building_id), [])
  // Today draws the whole stock, less the survey outlines that San Nicolò's model replaces.
  assert.ok(ids('today').size > 4000)
})

test('the San Nicolò jetty is water before the 1880s and loses its MOSE widening in 1913 and 1997', () => {
  const surface = (/** @type {string} */ id) => revisions.find(({ properties }) => properties.id === `lido-${id}`)
  const jetty = revisions.filter(({ properties }) => properties.id === 'lido-san-nicolo-jetty-before-1878')
  // A run's last slot names its edition: c. 1600 (slot 0.5) is built back from c. 1729 (scripts/period_city/c1600.py).
  assert.deepEqual(jetty.map(({ properties }) => eras[properties.last]).sort(), ['1500', '1846', 'c1729', 'c1863', 'c1886'].sort())
  assert.ok(jetty.every(({ properties }) => properties.kind === 'water' &&
    properties.first === (properties.last === 1 ? 0.5 : properties.last)))
  const widening = revisions.filter(({ properties }) => properties.id === 'lido-san-nicolo-jetty-mose-widening')
  assert.deepEqual(widening.map(({ properties }) => eras[properties.first]).sort(), ['1913', '1997'])
  // Nothing of the MOSE works, begun on 14 May 2003, stands in 1997: no wall reaches the widened root of the jetty.
  const root = /** @type {[number, number][]} */ ([[12.4005, 45.4255], [12.4165, 45.4255], [12.4165, 45.4316], [12.4005, 45.4316], [12.4005, 45.4255]])
  assert.deepEqual(inEdition('1997').filter(wall => insideAny(wall, root)).map(wall => wall.building_id), [])
  assert.equal(surface('alberoni-jetty-before-1839').properties.kind, 'water')
  // No shore is derived from the 1878 map, whose reuse is unconfirmed: the early editions keep today's beach as a
  // placeholder. The pools of the held 1997 stock are not water.
  assert.ok(!revisions.some(({ properties }) => properties.id.startsWith('lido-north-tip-beach')))
  for (const era of ['1500', 'c1729', '1846', 'c1863', 'c1886']) assert.match(lido.editions[era].note.en, /placeholder \(D\)/, era)
  const pools = revisions.filter(({ properties }) => properties.id === 'lido-modern-swimming-pools')
  assert.deepEqual(pools.map(({ properties }) => eras[properties.last]).sort(), eras.slice(0, 7).sort())
})

test('San Nicolò al Lido is drawn in every edition from 1500 in the state the dated input records, with no D grade', () => {
  for (const era of eras) {
    const site = landmarkDefinitions(era).find(({ id }) => id.startsWith('lido-san-nicolo'))
    assert.ok(site, era)
    if (era !== 'today') assert.equal(lido.editions[era].landmarks['san-nicolo'], lidoSanNicoloStates[/** @type {keyof typeof lidoSanNicoloStates} */ (era)], era)
    const record = featureEvidence(era, site.id)
    assert.equal(record.state, 'present', era)
    assert.ok(Object.values(record.attributes).every(({ grade }) => ['A', 'B', 'C'].includes(grade)), era)
  }
  // The c. 1346 ground patch is not carried forward, and 1500 draws the Romanesque basilica, not the church of 1627.
  assert.equal(landmarkDefinitions('1500').find(({ id }) => id.startsWith('lido-san-nicolo'))?.id, 'lido-san-nicolo-1500')
  assert.equal(landmarkDefinitions('c1729').find(({ id }) => id.startsWith('lido-san-nicolo'))?.id, 'lido-san-nicolo')
  for (const era of ['1500', 'today']) {
    const site = landmarkDefinitions(era).find(({ id }) => id.startsWith('lido-san-nicolo'))
    assert.equal(site?.pickable, true, era)
    assert.match(featureEvidence(era, site.id).form.en, /San Nicolò al Lido/, era)
  }
})
