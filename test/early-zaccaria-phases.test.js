import assert from 'node:assert/strict'
import test from 'node:test'
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'
import { churchReadings } from '../src/state.js'

const id = 'san-zaccaria-early-church'
const before = ['c840', 'c1000', 'c1050', 'c1100']
const after = ['c1120', 'c1160']
// The inferred position of the church before the fire of 1106, under the old nuns' church.
const marker = [12.343603, 45.43464]
const planFile = 'sanzacc11.png'
const body = { length: 31.4, width: 19.1 }
const apse = 4.7

const metresPerDegree = Math.PI * 6371008.8 / 180
const metresPerLongitude = metresPerDegree * Math.cos(marker[1] * Math.PI / 180)
/** Metres east and north of the marker. */
const local = ([lng, lat]) => [(lng - marker[0]) * metresPerLongitude, (lat - marker[1]) * metresPerDegree]
const near = (actual, expected, tolerance, message) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${message}: ${actual.toFixed(2)} for ${expected}`)

const church = (era, reading) => {
  const found = earlySiteFeatures(era, reading).features.filter(({ properties }) =>
    properties.kind === 'building' && (properties.site === 'san-zaccaria' || properties.id.startsWith('san-zaccaria')))
  assert.deepEqual(found.map(({ properties }) => properties.id), [id], `${era} ${reading ?? ''}`)
  return found[0]
}
const ringOf = era => {
  const { geometry } = church(era)
  assert.equal(geometry.type, 'Polygon', era)
  assert.equal(geometry.coordinates.length, 1, `${era} has no hole`)
  return geometry.coordinates[0].map(local)
}
const edges = ring => ring.slice(1).map((end, i) => [ring[i], end])
const lengthOf = ([[x1, y1], [x2, y2]]) => Math.hypot(x2 - x1, y2 - y1)

/** The outline in metres along its longest wall, eastwards from the west end, and across it. */
function alongAxis(ring) {
  const [[x1, y1], [x2, y2]] = edges(ring).toSorted((a, b) => lengthOf(b) - lengthOf(a))[0]
  const sign = Math.sign(x2 - x1)
  const size = Math.hypot(x2 - x1, y2 - y1)
  const [ux, uy] = [sign * (x2 - x1) / size, sign * (y2 - y1) / size]
  const turned = ring.map(([x, y]) => [x * ux + y * uy, y * ux - x * uy])
  const west = Math.min(...turned.map(([along]) => along))
  return { axis: [ux, uy], outline: turned.map(([along, across]) => [along - west, across]), marker: [-west, 0] }
}
/** Where a line across the outline, `along` metres from its west end, meets its walls. */
const crossings = (outline, along) => edges(outline).filter(([[a], [b]]) => (a > along) !== (b > along))
  .map(([[a, c], [b, d]]) => c + (d - c) * (along - a) / (b - a)).toSorted((a, b) => a - b)

test('each edition draws San Zaccaria once, as one building', () => {
  for (const era of [...before, ...after]) {
    for (const reading of churchReadings) assert.ok(church(era, reading).properties.height > 0, `${era} ${reading}`)
  }
})

test('the church before the fire keeps one inferred 24 × 12 m footprint centred on the marker', () => {
  const { geometry } = church('c840')
  for (const era of before) assert.deepEqual(church(era).geometry, geometry, era)

  const ring = ringOf('c840')
  assert.equal(ring.length, 5)
  const middle = [0, 1].map(axis => ring.slice(0, 4).reduce((sum, corner) => sum + corner[axis], 0) / 4)
  assert.ok(Math.hypot(...middle) <= 0.5, `centre ${Math.hypot(...middle).toFixed(2)} m from the marker`)
  const [north, east, south, west] = edges(ring).map(lengthOf).toSorted((a, b) => b - a)
  for (const side of [north, east]) near(side, 24, 0.2, 'long side')
  for (const side of [south, west]) near(side, 12, 0.2, 'short side')
})

test('the church after the fire has its own larger footprint with only an east apse projecting', () => {
  const { geometry } = church('c1120')
  assert.deepEqual(church('c1160').geometry, geometry)
  assert.notDeepEqual(geometry, church('c1100').geometry)

  const { axis, outline, marker: earlier } = alongAxis(ringOf('c1120'))
  // The long walls of the old nuns' church run within about 2° of east.
  assert.ok(Math.abs(Math.atan2(axis[1], axis[0])) * 180 / Math.PI <= 5, 'the long walls run east')
  near(Math.max(...outline.map(([along]) => along)), body.length + apse, 0.4, 'length with the apse')

  const [south, north] = crossings(outline, body.length / 2)
  for (const along of [0.5, body.length / 4, body.length / 2, body.length * 3 / 4, body.length - 0.5]) {
    const walls = crossings(outline, along)
    assert.equal(walls.length, 2, `one body ${along} m from the west end`)
    near(walls[1] - walls[0], body.width, 0.3, `width ${along} m from the west end`)
  }
  // East of the body one apse, narrower than the body and clear of its corners, stands on the main axis.
  for (const along of [body.length + 0.5, body.length + apse / 2]) {
    const walls = crossings(outline, along)
    assert.equal(walls.length, 2, `one apse ${along} m from the west end`)
    assert.ok(walls[0] > south + 1 && walls[1] < north - 1, 'the side aisles end at the body')
    near((walls[0] + walls[1]) / 2, (south + north) / 2, 1, 'apse axis')
  }

  // The new body covers the inferred position of the church before it.
  const walls = crossings(outline, earlier[0])
  assert.ok(earlier[0] > 0 && earlier[0] < body.length && walls[0] < earlier[1] && walls[1] > earlier[1], 'the marker is inside')
})

test('only the later church cites the plan and its study, and every outline stays an inference', () => {
  for (const era of [...before, ...after]) {
    const { properties, sources } = /** @type {any} */ (earlySiteRecord(id, era))
    const cited = properties.sourceIds.map(source => sources[source])
    assert.ok(cited.every(source => source?.url && source.rights), era)
    const later = after.includes(era)
    // The plan shows the church built after 1106, so it gives the earlier one no size.
    assert.equal(cited.some(({ url }) => url.endsWith(planFile)), later, `${era} plan`)
    if (later) assert.ok(properties.sourceIds.includes('trevisan-2016'), `${era} study`)

    const { grades } = properties
    assert.deepEqual([grades.position, grades.footprint], ['C', 'C'], era)
    assert.match(grades.height, /^[CD]$/, era)
    assert.notEqual(grades.date, 'A', era)
  }
})
