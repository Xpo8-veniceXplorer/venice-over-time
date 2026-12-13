import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { Box3, Mesh, Raycaster, Vector3 } from 'three'
import { coverageFor, evidenceAttributes, featureEvidence } from '../src/city-evidence.js'
import { landmarkDefinitions } from '../src/city-landmarks.js'
import { povegliaTop, povegliaTowerEditions, sanLazzaroCloisterId, sanLazzaroStates, towerTop } from '../src/minor-islands-evidence.js'
import { povegliaTowerId, sanLazzaroChurchId, sanLazzaroTowerId } from '../src/minor-islands-landmarks.js'
import { insideRing, tileFeatures } from './support/tile-walls.js'
import { editionAtSlot } from '../src/evidence-editions.js'

const read = (/** @type {string} */ path) => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'))
const input = read('research/data/islands/minor-islands.json').editions
const eras = ['1500', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']
const parts = [sanLazzaroTowerId, sanLazzaroChurchId, sanLazzaroCloisterId, povegliaTowerId]
const drawn = (/** @type {string} */ era) => landmarkDefinitions(era).map(({ id }) => id).filter(id => parts.includes(id))

test('San Lazzaro’s tower and cloister stand from 1846, its church from 1913, and Poveglia’s tower from c. 1729', () => {
  assert.deepEqual(Object.fromEntries(eras.map(era => [era, drawn(era)])), {
    '1500': [], c1729: [povegliaTowerId], '1846': [sanLazzaroTowerId, sanLazzaroCloisterId, povegliaTowerId], c1863: [sanLazzaroTowerId, sanLazzaroCloisterId, povegliaTowerId],
    c1886: [sanLazzaroTowerId, sanLazzaroCloisterId, povegliaTowerId], '1913': [sanLazzaroTowerId, sanLazzaroChurchId, sanLazzaroCloisterId, povegliaTowerId],
    '1997': [sanLazzaroTowerId, sanLazzaroChurchId, povegliaTowerId], today: [sanLazzaroTowerId, sanLazzaroChurchId, povegliaTowerId],
  })
  // The models follow the landmark states that the bake records from the area’s dated input.
  for (const [era, entry] of Object.entries(input)) {
    assert.equal(sanLazzaroStates[/** @type {keyof typeof sanLazzaroStates} */ (era)], entry.landmarks['san-lazzaro-degli-armeni'], era)
    assert.equal(povegliaTowerEditions.includes(era), entry.landmarks['poveglia-bell-tower'] === 'present', era)
  }
  for (const era of eras) {
    assert.deepEqual(coverageFor(era, 'minor-islands').featureIds.filter(id => parts.includes(id)), drawn(era), era)
    for (const id of drawn(era)) {
      // A detailed site after 900 takes no D, and every attribute cites its sources.
      const { attributes } = featureEvidence(era, id)
      assert.deepEqual(evidenceAttributes.map(attribute => attributes[attribute].grade), ['C', 'C', 'C', 'C', 'C', 'C'], `${era} ${id}`)
      assert.ok(evidenceAttributes.every(attribute => attributes[attribute].sourceIds.length), `${era} ${id}`)
    }
  }
})

test('before Today the models keep their dated silhouettes in neutral tones, and only Today takes the photographed materials', () => {
  const tones = (/** @type {string} */ era, /** @type {string} */ id) => {
    const found = new Set()
    landmarkDefinitions(era).find(model => model.id === id)?.build(false).traverse(part => {
      if (part instanceof Mesh) found.add(part.material.name.replace('landmark-', ''))
    })
    return [...found].sort()
  }
  for (const era of ['c1729', '1846', 'c1863', 'c1886', '1913', '1997']) {
    for (const id of drawn(era)) assert.deepEqual(tones(era, id), ['undetermined'], `${era} ${id}`)
  }
  assert.deepEqual(tones('today', sanLazzaroTowerId), ['brick', 'ink', 'iron', 'lead', 'trim'])
  assert.deepEqual(tones('today', sanLazzaroChurchId), ['facade', 'roof'])
  assert.deepEqual(tones('today', povegliaTowerId), ['brick', 'ink', 'iron', 'trim'])
})

test('both bell towers rise to the top the 2008 surface model measures', () => {
  for (const [id, top] of [[sanLazzaroTowerId, towerTop], [povegliaTowerId, povegliaTop]]) {
    const site = landmarkDefinitions('1846').find(model => model.id === id)
    const { min, max } = new Box3().setFromObject(/** @type {NonNullable<typeof site>} */ (site).build(false))
    assert.ok(Math.abs(max.z - top) < 0.05 && Math.abs(min.z) < 0.01, id)
    // The shafts stay on their mapped outlines, about 6.5 × 5 m and 6.1 × 5.7 m.
    assert.ok(max.x - min.x < 7.2 && max.y - min.y < 7.2, id)
  }
})

test('San Lazzaro’s church stands beside its tower, and the stock gives way to both in every edition that draws them', () => {
  for (const era of ['1913', '1997', 'today']) {
    const [tower, church] = [sanLazzaroTowerId, sanLazzaroChurchId].map(id => landmarkDefinitions(era).find(model => model.id === id))
    assert.ok(tower && church, era)
    // Both share the tower's anchor. Cast down through the church at the tower's corners, turned into the church's frame.
    const model = /** @type {NonNullable<typeof church>} */ (church).build(false)
    const turn = (/** @type {NonNullable<typeof church>} */ (church).bearing - /** @type {NonNullable<typeof tower>} */ (tower).bearing) * Math.PI / 180
    for (const [x, y] of [[-2.52, -2.52], [2.52, -2.52], [2.52, 2.52], [-2.52, 2.52], [0, -2.52]]) {
      const local = new Vector3(x * Math.cos(turn) - y * Math.sin(turn), x * Math.sin(turn) + y * Math.cos(turn), 40)
      assert.deepEqual(new Raycaster(local, new Vector3(0, 0, -1)).intersectObject(model), [], `${era} ${x},${y}`)
    }
  }
})

// Every wall of the z14 tiles, which hold each wall of the model at least once.
const walls = readdirSync(new URL('../public/city/tiles/14/', import.meta.url)).flatMap(x =>
  readdirSync(new URL(`../public/city/tiles/14/${x}/`, import.meta.url)).flatMap(file => tileFeatures(14, Number(x), Number(file.slice(0, -4)))))
  .map(feature => feature.properties).filter(props => props.tier === 'wall' && props.island_area === 'minor-islands')

test('minor islands use illustrative ranges before 1997 and only dated outlines in 1997', () => {
  assert.ok(walls.length)
  for (const [index, era] of eras.slice(0, 7).entries()) {
    const active = walls.filter(({ first, last }) => first <= index && index <= last)
    const ranges = active.filter(wall => wall.building_id.startsWith('island-block-minor-islands-'))
    assert.equal(ranges.length > 0, index < 6, era)
    for (const wall of ranges) {
      assert.ok(input[era].blockGroups.some(group => wall.building_id.startsWith('island-block-minor-islands-' + group.id)))
      assert.equal(wall.footprint_grade, 'D')
      assert.equal(wall.height_source, 'period-city-blocks')
    }
    const stock = active.filter(wall => !ranges.includes(wall))
    const standing = new Set(stock.map(({ building_id }) => building_id))
    assert.deepEqual([...standing].filter(id => !(input[era].keep ?? []).includes(id)), [], era)
    // Each dated wall carries its entry’s grades, D for the height it takes from Today, unless the entry gives it its own
    // height, and with it, for San Lazzaro’s monastery in 1997, its own appearance.
    for (const wall of stock) {
      const own = input[era].heights?.[wall.building_id]
      const grades = { ...input[era].grades, ...(own ? { height: own.grade } : {}), ...(own?.appearance ? { appearance: own.appearance.grade } : {}) }
      for (const attribute of evidenceAttributes) assert.equal(wall[`${attribute}_grade`], grades[attribute], `${era} ${wall.building_id}`)
    }
    // On Sacca Sessola only the short-lived depot is shown before 1997.
    if (index < 6) {
      const sessola = active.filter(({ building_lon, building_lat }) =>
        building_lon > 12.316 && building_lon < 12.325 && building_lat > 45.403 && building_lat < 45.408)
      assert.equal(sessola.length > 0, era === 'c1886', era)
      assert.ok(sessola.every(wall => wall.building_id.startsWith('island-block-minor-islands-sessola-depot')))
    }
  }
  // The church's and the towers' survey footprints give way to their models: the nave piece stands in no edition.
  const in1997 = new Set(walls.filter(({ first, last }) => first <= 6 && 6 <= last).map(({ building_id }) => building_id))
  assert.equal(in1997.size, input['1997'].keep.length - 1)
  assert.ok(!walls.some(({ building_id }) => ['island-ctrn-236b475d-40cd-44fa-8f88-dc618de739df', 'island-ctrn-d5c5e3e2-60dc-47e6-b995-5ec251bbfd6e',
    'island-ctrn-bc197f82-4460-45c7-9147-999d38756887'].includes(building_id)))
})

test('Sacca Sessola, the Tresse fill and the later fills of San Lazzaro, San Servolo and San Clemente are lagoon in the surface revisions until they were made', () => {
  const revisions = read('public/city/revisions.geojson').features.map((/** @type {any} */ { properties }) => properties)
    .filter((/** @type {any} */ { id }) => id.startsWith('minor-islands-'))
  const at = (/** @type {string} */ prefix) => revisions.filter((/** @type {any} */ { id }) => id.startsWith(prefix))
    .map((/** @type {any} */ { kind, first, last }) => `${kind} ${editionAtSlot(first)}–${editionAtSlot(last)}`)
  // c. 1600 is built back from c. 1729 (scripts/period_city/c1600.py), so each c. 1729 surface stands from c. 1600.
  const own = (/** @type {string} */ era) => `water ${era === 'c1729' ? 'c1600' : era}–${era}`
  assert.deepEqual(at('minor-islands-sacca-sessola'), ['water 1500–1500', 'water c1600–c1729', 'water 1846–1846', 'reclaimed c1863–c1863'])
  assert.deepEqual(at('minor-islands-tresse-nuova'), ['water 1500–1500', 'water c1600–c1729', 'water 1846–1846', 'water c1863–c1863', 'water c1886–c1886', 'water 1913–1913'])
  assert.deepEqual(at('minor-islands-san-lazzaro-fills'), eras.slice(0, 6).map(own))
  for (const island of ['san-servolo', 'san-clemente']) {
    assert.deepEqual(at(`minor-islands-${island}-fills`), eras.slice(0, 4).map(own), island)
  }
})

// The registered outline of an island of the area by its OpenStreetMap way.
const islands = read('research/data/production-areas.geojson').features
const outline = (/** @type {number} */ way) =>
  /** @type {number[][]} */ (islands.find((/** @type {any} */ { properties }) => properties.source.endsWith(`/way/${way}`)).geometry.coordinates[0])
/** The kinds of an edition's surfaces that hold a point, outer rings less their holes. */
const covering = (/** @type {string} */ era, /** @type {[number, number]} */ point) => (input[era].surfaces ?? [])
  .filter((/** @type {any} */ { geometry }) => (geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates)
    .some((/** @type {number[][][]} */ [outer, ...holes]) => insideRing(point, outer) && !holes.some(hole => insideRing(point, hole))))
  .map((/** @type {any} */ { kind }) => kind).join()
// Every vertex of an outline, by the surface kinds that hold it.
const held = (/** @type {string} */ era, /** @type {number[][]} */ ring) => [...new Set(ring.map(([x, y]) => covering(era, [x, y])))]

test('the nineteenth-century battery islands are lagoon in 1500 and c. 1729, and from 1846 keep today’s ground as held placeholders', () => {
  // Ex Poveglia, Campalto, Tessera, the Trezze battery, Fisolo and Carbonera.
  for (const way of [23077212, 23077271, 23033444, 157271376, 23077219, 4720054]) {
    for (const era of eras.slice(0, 7)) assert.deepEqual(held(era, outline(way)), [['1500', 'c1729'].includes(era) ? 'water' : ''], `${way} ${era}`)
  }
  // Campana is an octagon of Sanmicheli’s time in 1847 and a nineteenth-century battery in the Comune’s pages, so it stays held.
  for (const era of eras.slice(0, 7)) assert.deepEqual(held(era, outline(93486706)), [''], `Campana ${era}`)
})

test('only detailed models occupy San Lazzaro before the surveyed stock takes over in 1997', () => {
  const island = outline(23074594)
  const onIsland = walls.filter(wall => insideRing([wall.building_lon, wall.building_lat], island))
  assert.ok(onIsland.length)
  assert.deepEqual(onIsland.filter(wall => wall.first < 6).map(wall => wall.building_id), [])
  for (const era of ['1846', 'c1863', 'c1886', '1913']) {
    const cloister = landmarkDefinitions(era).find(site => site.id === sanLazzaroCloisterId)
    assert.ok(cloister)
    assert.ok(insideRing(cloister.coordinate, island))
    assert.deepEqual(covering(era, cloister.coordinate), '')
    const model = cloister.build(false)
    const { min, max } = new Box3().setFromObject(model)
    assert.equal(max.x - min.x, 45.5)
    assert.equal(max.y - min.y, 42)
    const cast = (x, y) => new Raycaster(new Vector3(x, y, 20), new Vector3(0, 0, -1)).intersectObject(model)
    assert.equal(cast(0, 0).length, 0)
    for (const [x, y] of [[-18, 0], [18, 0], [0, -16], [0, 16]]) assert.ok(cast(x, y)[0].point.z > 7.83)
  }
})

test('San Lazzaro’s dated land, part of its detailed site, takes no D and records why its position and outline are C', () => {
  const areas = { '1500': ['7,900', '7,951'], c1729: ['7,900', '7,951'], '1846': ['13,700', '13,738'], c1863: ['13,700', '13,738'],
    c1886: ['13,700', '13,738'], '1913': ['16,970', '17,014'] }
  for (const [era, [dated, drawn]] of Object.entries(areas)) {
    const fill = input[era].surfaces.find((/** @type {any} */ { id }) => id === `san-lazzaro-fills-${era}`)
    assert.deepEqual([fill.grades.position, fill.grades.footprint], ['C', 'C'], era)
    assert.ok(!Object.values(fill.grades).includes('D'), era)
    assert.ok(fill.note.en.includes(`${dated} m²`) && fill.note.en.includes(`${drawn} m²`), era)
    // Italian writes thousands with a point.
    assert.ok(fill.note.it.includes(`${dated.replace(',', '.')} m²`) && fill.note.it.includes(`${drawn.replace(',', '.')} m²`), era)
    assert.doesNotMatch(fill.note.it, /\d,\d{3}/, era)
  }
})

test('the base map’s modern pools and Sacca Sessola’s channel are ground until the orthophotos show them', () => {
  /** A water feature of the modern z14 base map by its OpenStreetMap way, as its outer ring. */
  const water = (/** @type {number} */ id, /** @type {number} */ x, /** @type {number} */ y) => {
    const layer = new VectorTile(new Pbf(Uint8Array.from(readFileSync(new URL(`../public/modern/14/${x}/${y}.pbf`, import.meta.url))))).layers.water
    for (let index = 0; index < layer.length; index++) {
      const feature = layer.feature(index)
      if (feature.properties.id === id) return /** @type {any} */ (feature.toGeoJSON(x, y, 14).geometry).coordinates[0]
    }
    throw new Error(`no water ${id}`)
  }
  const lagoon = { '1500': 'water', c1729: 'water', '1846': 'water' }
  const features = [
    // Santa Cristina’s pool shows in the 1994 and 2000 orthophotos, so 1997 keeps it as water.
    [616959748, 8758, 5860, { '1500': 'land', c1729: 'land', '1846': 'land', c1863: 'land', c1886: 'land', '1913': 'land', '1997': '' }],
    // San Clemente’s pool is lawn in 1994 and 2000; before c. 1886 its site is lagoon over the island’s later fill.
    [396951764, 8753, 5867, { ...lagoon, c1863: 'water', c1886: 'land', '1913': 'land', '1997': 'land' }],
    // Sacca Sessola’s pool and its channel with the side basin are land in 1994 and 2000; the island is lagoon before c. 1863.
    [1293099354, 8752, 5867, { ...lagoon, c1863: 'reclaimed', c1886: 'land', '1913': 'land', '1997': 'land' }],
    [1292917322, 8752, 5867, { ...lagoon, c1863: 'reclaimed', c1886: 'land', '1913': 'land', '1997': 'land' }],
  ]
  for (const [id, x, y, kinds] of /** @type {[number, number, number, Record<string, string>][]} */ (features)) {
    const ring = water(id, x, y)
    for (const era of eras.slice(0, 7)) assert.deepEqual(held(era, ring), [kinds[era]], `${id} ${era}`)
  }
})

test('1997 keeps no outline the orthophotos do not show, and gives San Lazzaro’s monastery its measured height at C', () => {
  // The Ottagono Alberoni rampart, under trees in 1994, and the apsed building at Sacca Sessola’s north quay, first seen in 2012.
  for (const id of ['island-ctrn-b8d364fe-5910-45b4-b2e5-1f34d7c00a7c', 'island-ctrn-e1212def-aa7d-4991-8616-1614bac08a8c']) {
    assert.ok(!input['1997'].keep.includes(id), id)
  }
  const monastery = input['1997'].heights?.['island-ctrn-c0bd0d24-82ff-4ade-8d3a-cfa1319b9f0b']
  assert.ok(monastery && input['1997'].keep.includes('island-ctrn-c0bd0d24-82ff-4ade-8d3a-cfa1319b9f0b'))
  // The 2008 LiDAR eaves proxy that Today grades C.
  assert.deepEqual([monastery.metres, monastery.grade], [7.83, 'C'])
  assert.ok(monastery.note.en && monastery.note.it)
  // The regional catalogue record CRV-A_0001379 describes its levels and roofs, so its appearance is C inside the detailed site.
  assert.equal(monastery.appearance?.grade, 'C')
  assert.match(monastery.appearance.note.en, /CRV-A_0001379/)
  assert.match(monastery.appearance.note.it, /CRV-A_0001379/)
  const listed = input['1997'].sources.map((/** @type {any} */ { id }) => id)
  assert.ok(monastery.sources.length && monastery.sources.every((/** @type {string} */ id) => listed.includes(id)))
})

test('the landmark cards write an approximate edition the Italian way', () => {
  const { height } = featureEvidence('c1729', povegliaTowerId).attributes
  assert.ok(height.note.it.includes('riportato al 1729 circa'), height.note.it)
  assert.ok(!height.note.it.includes('c. 1729'), height.note.it)
})

test('in 1500 and c. 1729 the lagoon covers the whole of the base map’s Ex Poveglia island, not only its OpenStreetMap outline', () => {
  // The base map's island (a hole in lagoon feature 3049430) is larger than way 23077212, so drawing only the outline
  // left a ring of today's land round a pool (minor-islands-1500-independent.json, re-check of 134d5e6c4).
  const tile = new VectorTile(new Pbf(Uint8Array.from(readFileSync(new URL('../public/modern/14/8751/5869.pbf', import.meta.url)))))
  const lagoon = Array.from({ length: tile.layers.water.length }, (_, index) => tile.layers.water.feature(index))
    .find(feature => feature.properties.id === 3049430)
  assert.ok(lagoon)
  const rings = /** @type {any} */ (lagoon.toGeoJSON(8751, 5869, 14).geometry).coordinates
  for (const era of ['1500', 'c1729']) {
    const water = input[era].surfaces.find((/** @type {any} */ item) => item.id === `battery-islands-${era}`)
    const outlines = water.geometry.coordinates.map((/** @type {number[][][]} */ polygon) => polygon[0])
    // Ex Poveglia's outline is the first part of the battery water; its mean vertex lies on the island.
    const centre = /** @type {[number, number]} */ ([0, 1].map(axis => outlines[0].reduce((/** @type {number} */ sum, /** @type {number[]} */ point) => sum + point[axis], 0) / outlines[0].length))
    const island = rings.slice(1).find((/** @type {number[][]} */ ring) => insideRing(centre, ring))
    assert.ok(island, era)
    const outside = island.filter((/** @type {[number, number]} */ point) => !outlines.some((/** @type {number[][]} */ ring) => insideRing(point, ring)))
    assert.deepEqual(outside, [], era)
  }
})
