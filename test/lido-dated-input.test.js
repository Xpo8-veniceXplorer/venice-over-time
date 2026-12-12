import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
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
const excelsior = 'island-ctrn-c44d9675-c3ae-474c-b8fb-2f3f8648a818'
const hungaria = 'island-ctrn-8d90cdac-66cf-41e8-9529-b75a78ca3f83'
/** The area in m² of a Polygon or MultiPolygon in degrees, in the Lido's metric frame (scripts/island-lido.py). */
const area = (/** @type {any} */ geometry) => (geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates)
  .flatMap((/** @type {number[][][]} */ polygon) => polygon.map((ring, index) => (index ? -1 : 1) * Math.abs(ring.reduce((sum, [x, y], i) => {
    const [u, v] = ring[(i + 1) % ring.length]
    return sum + (x * v - u * y) * 78100 * 111100
  }, 0)) / 2)).reduce((sum, part) => sum + part, 0)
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

test('the Grand Hotel des Bains, built in 1899–1900, is absent in c. 1886, traced from the plan in 1913 and on its outline in 1997', () => {
  assert.ok(!ids('c1886').has(desBains))
  // In 1913 it is the block Baedeker’s plan keys b, one whole wall of six 3.1 m storeys for five hotel storeys of 3.71 m.
  assert.ok(!ids('1913').has(desBains))
  const traced = units('1913', 'grand-hotel-des-bains')
  assert.ok(traced.length > 0)
  assert.ok(traced.every(wall => Math.abs(wall.height - 18.6) < 0.05 && wall.footprint_grade === 'C' && wall.date_grade === 'B'),
    JSON.stringify(traced.map(wall => [wall.height, wall.footprint_grade, wall.date_grade])))
  const hotel = standing('1997').filter(wall => wall.building_id === desBains)
  assert.ok(hotel.length > 0)
  assert.ok(hotel.every(wall => wall.height === 18.6), JSON.stringify(hotel.map(wall => wall.height)))
})

test('the Excelsior has a height of its own in 1913 and 1997, not the 2008 proxy of a low part of its outline', () => {
  for (const era of ['1913', '1997']) {
    const own = lido.editions[era].heights[excelsior]
    assert.ok(own, era)
    // Five storeys at the calibrated 3.71 m at least; the proxy’s 6.54 m is two.
    assert.ok(own.metres >= 18.5, `${era} ${own.metres}`)
    assert.equal(own.grade, 'C', era)
    assert.ok(/Excelsior/.test(own.note.en) && /Excelsior/.test(own.note.it), era)
    const listed = lido.editions[era].sources.map((/** @type {{id: string}} */ source) => source.id)
    assert.ok(own.sources.length > 0 && own.sources.every((/** @type {string} */ id) => listed.includes(id)), era)
  }
})

test('in 1913 the Grand Hotel des Bains is the block the plan keys b, not its outline of 1924–1926', () => {
  const entry = lido.editions['1913']
  assert.ok(!entry.keep.includes(desBains) && !(desBains in entry.heights))
  const group = entry.blockGroups.find((/** @type {{id: string}} */ { id }) => id === 'grand-hotel-des-bains')
  assert.ok(group)
  assert.equal(group.whole, true)
  assert.equal(group.grades.footprint, 'C')
  assert.equal(group.grades.date, 'B')
  assert.ok(['baedeker-1913-plan', 'nicoletto-2024'].every(id => group.sources.some((/** @type {{id: string}} */ source) => source.id === id)))
  // The printed range is much smaller than the survey outline, whose western wings lie over the plan’s park.
  const stock = JSON.parse(gunzipSync(readFileSync(new URL('../research/data/period-city/island-stock.geojson.gz', import.meta.url))).toString())
  const outline = stock.features.filter((/** @type {any} */ item) => item.properties.id.startsWith(desBains))
    .reduce((/** @type {number} */ sum, /** @type {any} */ item) => sum + area(item.geometry), 0)
  assert.ok(outline > 5000 && area(group.geometry) < 0.7 * outline, `${area(group.geometry)} of ${outline}`)
  // 1997 keeps the form of 1924–1926 on its outline.
  assert.ok(lido.editions['1997'].keep.includes(desBains))
})

test('in 1997 the Hungaria keeps the 20 m of its dated description, and the edition note says so', () => {
  const own = lido.editions['1997'].heights[hungaria]
  assert.equal(own?.metres, 20)
  assert.ok(own.sources.includes('nicoletto-2024'))
  for (const lang of ['en', 'it']) assert.match(lido.editions['1997'].note[lang], /Hungaria[^.;]*20 m/, lang)
})

test('the named hotels stand at their own heights, with cards headed by a dated height', () => {
  const heightOf = (/** @type {string} */ era, /** @type {string} */ id) => [...new Set(standing(era).filter(wall => wall.building_id === id).map(wall => wall.height))]
  for (const era of ['1913', '1997']) assert.deepEqual(heightOf(era, excelsior), [18.6], era)
  assert.deepEqual(heightOf('1997', hungaria), [20])
  const [hotel] = standing('1997').filter(wall => wall.building_id === hungaria)
  assert.match(featureCard('1997', 'ordinary-building', 'en', hotel), /Building with a height from a dated source/)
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
  const [house] = standing('1846').filter(wall => ![smeChurch, malamoccoChurch, malamoccoTower].includes(wall.building_id))
  assert.match(featureCard('1846', 'ordinary-building', 'en', house), /carried back from its Today outline and height/)
  // The older tower of 1500 is held; Levi's seventeenth-century tower stands at 19 m from c. 1729.
  assert.ok(!ids('1500').has(malamoccoTower))
  for (const era of ['c1729', '1846', 'c1886', '1913', '1997']) assert.deepEqual(heightOf(era, malamoccoTower), [19], era)
})

test('from 1846 to 1997 each named outline has a note of its own, citing the edition’s sources, for its card', () => {
  for (const era of ['1846', 'c1863', 'c1886', '1913', '1997']) {
    const { keep, heights, sources } = lido.editions[era]
    const listed = sources.map((/** @type {{id: string}} */ source) => source.id)
    for (const id of new Set([...keep, malamoccoChurch, malamoccoTower])) {
      assert.ok(heights[id]?.note.en && heights[id].note.it, `${era} ${id}`)
      assert.ok(heights[id].sources.length > 0 && heights[id].sources.every((/** @type {string} */ source) => listed.includes(source)), `${era} ${id}`)
    }
  }
})

test('1913 keeps a modern outline only where a dated source identifies the building, and traces the rest from the plan', () => {
  // Every single outline is identified: no built extent admits unidentified outlines, Malamocco's included.
  assert.ok(!('builtExtent' in lido.editions['1913']))
  assert.deepEqual([...ids('1913')].sort(), [...lido.editions['1913'].keep].sort())
  assert.ok(ids('1913').has(malamoccoChurch) && ids('1913').has(malamoccoTower))
  assert.ok(units('1913', 'malamocco-village').length > 100)
  // The plan's lost buildings are whole traced groups, the Stabilimento and the Colonia among them, dated B by the plan,
  // and so is the Des Bains, whose survey outline is its later form.
  for (const group of ['plan-buildings', 'bathing-cabins', 'stabilimento-dei-bagni', 'colonia-bagni-marini', 'grand-hotel-des-bains']) {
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
  // placeholder. No source dates a pool before 1997, so the pools are not water.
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
