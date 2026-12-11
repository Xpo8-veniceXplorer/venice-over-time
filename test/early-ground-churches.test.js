import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import ducal from '../research/data/early-ducal.json' with { type: 'json' }
import rivoalto from '../research/data/early-rivoalto.json' with { type: 'json' }
import settlement from '../research/data/early-settlement.json' with { type: 'json' }
import { earlyLandscape } from '../src/early-landscape.js'
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'
import { appearanceFor } from '../src/period-materials.js'
import { churchReadings } from '../src/state.js'

const metresPerDegree = Math.PI * 6371008.8 / 180
const metresPerLongitude = metresPerDegree * Math.cos(45.445 * Math.PI / 180)
const polygonsOf = geometry => geometry.type === 'MultiPolygon' ? geometry.coordinates : [geometry.coordinates]
const inRing = ([x, y], ring) => {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [x1, y1] = ring[i], [x2, y2] = ring[j]
    if ((y1 > y) !== (y2 > y) && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1) inside = !inside
  }
  return inside
}
const inPolygon = (point, [outer, ...holes]) => inRing(point, outer) && !holes.some(hole => inRing(point, hole))
const ringArea = ring => Math.abs(ring.slice(1).reduce((sum, [x2, y2], i) => sum + ring[i][0] * y2 - x2 * ring[i][1], 0)) / 2 *
  metresPerLongitude * metresPerDegree
const polygonHectares = ([outer, ...holes]) => (ringArea(outer) - holes.reduce((sum, hole) => sum + ringArea(hole), 0)) / 1e4
const cells = edition => earlyLandscape(edition, 'working').features
const cellAt = (edition, point) => cells(edition).find(({ geometry }) => polygonsOf(geometry).some(polygon => inPolygon(point, polygon)))
const hectares = (edition, zones) => cells(edition).filter(({ properties }) => zones.includes(properties.zone))
  .reduce((sum, { geometry }) => sum + polygonsOf(geometry).reduce((part, polygon) => part + polygonHectares(polygon), 0), 0)
const anchor = (nucleus, index = 0) => settlement.nuclei.find(({ id }) => id === nucleus).anchors[index].coordinate
const exCinema = rivoalto.features.find(({ properties }) => properties.id === 'ex-cinema-reclamation')
const centroid = ([ring]) => [0, 1].map(axis => ring.slice(0, -1).reduce((sum, point) => sum + point[axis], 0) / (ring.length - 1))

test('the ground stands where dated burials, works and houses put people at c. 700 and c. 840', () => {
  // San Geminiano's burials and the San Moisè works of the 7th century, on what the cores show was water.
  for (const [edition, point] of [['c700', anchor('san-geminiano')], ['c700', centroid(exCinema.geometry.coordinates)],
    ['c840', anchor('san-geminiano')], ['c700', anchor('torcello')], ['c700', anchor('torcello', 1)],
    ['c840', anchor('torcello')], ['c840', anchor('torcello', 1)]]) {
    const cell = cellAt(edition, point)
    assert.equal(cell?.properties.classification, 'land', `${edition} ${point}`)
  }
  // San Geminiano's patch holds the 5–15 households of its burying community on 1–2 ha.
  const sanMarco = cells('c700').find(({ properties }) => properties.zone === 'san-marco-settlement-ground')
  const geminiano = polygonsOf(sanMarco.geometry).find(polygon => inPolygon(anchor('san-geminiano'), polygon))
  const patch = polygonHectares(geminiano)
  assert.ok(patch >= 1 && patch <= 2, `San Geminiano ${patch.toFixed(2)} ha`)
  // Torcello: the houses take 2–4 ha of the dry low island at c. 700 and 5–10 ha at c. 840, all their households.
  for (const [edition, [least, most]] of [['c700', [2, 4]], ['c840', [5, 10]]]) {
    const outputs = JSON.parse(readFileSync(new URL(`../research/data/early-settlement-${edition}.geojson`, import.meta.url), 'utf8'))
    const { properties: torcello } = outputs.features.find(({ properties }) => properties.id === `${edition}-settlement-torcello`)
    assert.ok(torcello.extent_ha >= least && torcello.extent_ha <= most, `Torcello ${edition} ${torcello.extent_ha} ha`)
    assert.equal(torcello.households, torcello.households_target, edition)
    assert.ok(hectares(edition, ['torcello-shore', 'torcello-port']) >= torcello.extent_ha, edition)
  }
  // The made ground of the ducal core at c. 840 stays within the 2–6 ha the island geography gives, and keeps
  // the c. 700 ground.
  const ducalGround = hectares('c840', ['san-marco-settlement-ground'])
  assert.ok(ducalGround >= 2 && ducalGround <= 6, `ducal ground ${ducalGround.toFixed(2)} ha`)
  assert.ok(ducalGround > hectares('c700', ['san-marco-settlement-ground']))
})

// The note's churches by name, and the site feature that draws each at c. 840. The first San Marco has one
// feature for each of the four plan readings.
const churchFeatures = {
  'first San Marco with the palace chapel': reading => `ducal-first-${reading}`,
  'San Zaccaria': () => 'san-zaccaria-early-church',
  'San Servolo': () => 'san-servolo-early-church',
  'San Lorenzo': () => 'san-lorenzo-early-church',
  'San Pietro di Olivolo': () => 'olivolo-early-cathedral',
  'San Moisè': () => 'san-moise-early-church',
  'San Severo': () => 'san-severo-early-church',
  'San Gregorio': () => 'san-gregorio-early-church',
}
const newChurches = ['san-moise-early-church', 'san-severo-early-church', 'san-gregorio-early-church', 'san-servolo-early-church']

test('c. 840 draws the eight churches of the church research: five secure and three probable, no others', () => {
  const note = readFileSync(new URL('../research/notes/early/pre1000/churches-and-elite.md', import.meta.url), 'utf8')
  const row = note.split('\n').find(line => line.startsWith('| c. 840 |')).split('|').map(cell => cell.trim())
  const names = [row[2], row[3]].flatMap(cell => cell.replace(/^\d+: /, '').split(', '))
  assert.equal(names.length, 8)
  assert.deepEqual(names.toSorted(), Object.keys(churchFeatures).toSorted())
  const packetIds = new Set([...rivoalto.features, ...ducal.features].map(({ properties }) => properties.id))
  for (const reading of churchReadings) {
    // Every building the c. 840 Rivoalto and ducal packets draw, but the castrum and the first church's atrium.
    const drawn = earlySiteFeatures('c840', reading).features.map(({ properties }) => properties)
      .filter(({ id, kind }) => packetIds.has(id) && kind === 'building' && !id.startsWith('ducal-castrum') && !id.endsWith('-atrium'))
      .map(({ id }) => id)
    assert.deepEqual(drawn.toSorted(), names.map(name => churchFeatures[name](reading)).toSorted(), reading)
  }
})

test('the new churches of c. 840 are generic early churches on dry ground, graded and sourced', () => {
  const land = cells('c840').filter(({ properties }) => properties.classification === 'land')
  for (const id of newChurches) {
    for (const edition of ['c700', 'c1200']) assert.equal(earlySiteRecord(id, edition), undefined, `${id} ${edition}`)
    const { properties, sources } = earlySiteRecord(id, 'c840')
    assert.equal(properties.kind, 'building')
    assert.ok(properties.height > 0, id)
    // Height and roof are D, allowed before 900; position, footprint and date are C.
    assert.deepEqual(properties.grades, { position: 'C', footprint: 'C', height: 'D', roof: 'D', appearance: 'D', date: 'C' }, id)
    for (const locale of ['en', 'it']) {
      assert.ok(properties.label[locale] && properties.note[locale], `${id} ${locale}`)
      assert.match(properties.note[locale], /13 × 18 m/, `${id} ${locale}`)
    }
    assert.ok(properties.sourceIds.length >= 3 && properties.sourceIds.every(sourceId => /^https?:\/\//.test(sources[sourceId]?.url)), id)
    // The generic plan: 12–14 m wide and 15–20 m long with its porch.
    const { geometry } = earlySiteFeatures('c840').features.find(feature => feature.properties.id === id)
    const [a, b, c] = geometry.coordinates[0]
    const side = (p, q) => Math.hypot((q[0] - p[0]) * metresPerLongitude, (q[1] - p[1]) * metresPerDegree)
    const [width, length] = [side(a, b), side(b, c)].sort((x, y) => x - y)
    assert.ok(width >= 12 && width <= 14 && length >= 15 && length <= 20, `${id} ${width.toFixed(1)} × ${length.toFixed(1)} m`)
    // Each corner, pulled 10 cm towards the centre, and the centre stand on land at the working water.
    const middle = centroid(geometry.coordinates)
    for (const corner of geometry.coordinates[0].slice(0, -1)) {
      const point = corner.map((value, axis) => value + (middle[axis] - value) * 0.02)
      assert.ok(land.some(({ geometry: ground }) => polygonsOf(ground).some(polygon => inPolygon(point, polygon))), `${id} ${point}`)
    }
    // The volume keeps the schematic tone of the other early churches: its material is unknown.
    const { wall, roof, colour } = appearanceFor('c840', id)
    assert.deepEqual([wall.value, wall.grade, roof.value, roof.grade, colour.grade], ['unspecified', 'D', 'unspecified', 'D', 'D'], id)
  }
})
