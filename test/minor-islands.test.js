import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'
import { Box3, Mesh, Raycaster, Vector3 } from 'three'
import { coverageFor, evidenceAttributes, featureEvidence } from '../src/city-evidence.js'
import { landmarkDefinitions } from '../src/city-landmarks.js'
import { povegliaTop, povegliaTowerEditions, sanLazzaroStates, towerTop } from '../src/minor-islands-evidence.js'
import { povegliaTowerId, sanLazzaroChurchId, sanLazzaroTowerId } from '../src/minor-islands-landmarks.js'
import { tileFeatures } from './support/tile-walls.js'
import { editionAtSlot } from '../src/evidence-editions.js'

const read = (/** @type {string} */ path) => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'))
const input = read('research/data/islands/minor-islands.json').editions
const eras = ['1500', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']
const parts = [sanLazzaroTowerId, sanLazzaroChurchId, povegliaTowerId]
const drawn = (/** @type {string} */ era) => landmarkDefinitions(era).map(({ id }) => id).filter(id => parts.includes(id))

test('San Lazzaro’s tower stands from 1846, its church from 1913, and Poveglia’s tower from c. 1729', () => {
  assert.deepEqual(Object.fromEntries(eras.map(era => [era, drawn(era)])), {
    '1500': [], c1729: [povegliaTowerId], '1846': [sanLazzaroTowerId, povegliaTowerId], c1863: [sanLazzaroTowerId, povegliaTowerId],
    c1886: [sanLazzaroTowerId, povegliaTowerId], '1913': [sanLazzaroTowerId, sanLazzaroChurchId, povegliaTowerId],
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

test('before Today the minor islands draw only the outlines their dated input keeps', () => {
  assert.ok(walls.length)
  for (const [index, era] of eras.slice(0, 7).entries()) {
    const active = walls.filter(({ first, last }) => first <= index && index <= last)
    const standing = new Set(active.map(({ building_id }) => building_id))
    assert.deepEqual([...standing].filter(id => !(input[era].keep ?? []).includes(id)), [], era)
    // Each dated wall carries its entry’s grades, D for the height it takes from Today.
    for (const wall of active) {
      for (const attribute of evidenceAttributes) assert.equal(wall[`${attribute}_grade`], input[era].grades[attribute], `${era} ${wall.building_id}`)
    }
    // Sacca Sessola (12.316–12.325° E, 45.403–45.408° N) has no building before 1997.
    if (index < 6) {
      assert.ok(!walls.some(({ first, last, building_lon, building_lat }) => first <= index && index <= last &&
        building_lon > 12.316 && building_lon < 12.325 && building_lat > 45.403 && building_lat < 45.408), era)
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
