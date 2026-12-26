import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { editionInputs, outputPath } from '../scripts/early-settlement.mjs'
import { lineDistance } from '../scripts/people.mjs'
import { editions } from '../src/catalog.js'
import { bounds, corners, localPolygons, polygonContains, polygonMeetsQuad, toLocal } from '../src/early-settlement-placement.js'
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'

const read = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'))
const id = 'santa-ternita-early-church'
// Domenico Justo sells half his property at Santa Ternita in February 1130: the earliest record of the place.
const firstRecord = 1130
// The generic church, on the centre and long axis of the larger outline of parcel BV.
const church = { centre: [12.348995, 45.437191], bearing: 124.5, length: 18, width: 13 }
// The larger outline of parcel BV in the 1808 register (EPFL geometry 15777, way/11206). It locates and orients the church only:
// its walls are not medieval, and its ground need not all be dry at c. 1160.
const laterOutline = [[12.3492217, 45.4371687], [12.3488924, 45.4373287], [12.3488846, 45.4373325], [12.348777, 45.43721],
  [12.3490952, 45.4370591], [12.3492217, 45.4371687]]
const centreToleranceM = 1
// The dry ground and the open space round the church walls, in metres.
const clearanceM = 2

const metres = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
/** A drawn footprint's corners, pulled 1 cm inside so that a shared edge does not count as an overlap. */
const quadOf = ({ geometry }) => {
  const quad = geometry.coordinates[0].slice(0, 4).map(toLocal)
  const middle = [0, 1].map(axis => quad.reduce((sum, point) => sum + point[axis], 0) / 4)
  return quad.map(point => point.map((value, axis) => value + (middle[axis] - value) / metres(point, middle) * 0.01))
}
const terrainCells = () => editionInputs('c1160').terrain.editions.c1160.features.flatMap(({ zone, classes, geometry }) =>
  localPolygons(geometry).map(polygon => ({ zone, classes, polygon, box: bounds(polygon[0]) })))
const near = (actual, expected, tolerance, message) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${message}: ${actual} for ${expected}`)

/** The church of c. 1160 in local metres: its closed ring, and its rectangle by centre, long side and half-sizes. */
function drawnChurch() {
  const found = earlySiteFeatures('c1160').features.filter(({ properties }) => properties.id === id)
  assert.equal(found.length, 1, 'c1160 draws the church once')
  const [{ geometry, properties }] = found
  assert.equal(properties.kind, 'building')
  assert.ok(properties.height > 0, 'the church has a volume')
  assert.ok(geometry.type === 'Polygon', `drawn as a ${geometry.type}`)
  assert.equal(geometry.coordinates.length, 1, 'no holes')
  const ring = geometry.coordinates[0].map(toLocal)
  assert.equal(ring.length, 5)
  assert.deepEqual(ring[4], ring[0])
  const sides = ring.slice(1).map(([x, y], i) => [x - ring[i][0], y - ring[i][1]])
  const lengths = sides.map(side => Math.hypot(...side))
  const long = lengths[0] > lengths[1] ? 0 : 1
  return {
    ring, sides, lengths, long,
    rect: {
      centre: [0, 1].map(axis => ring.slice(0, 4).reduce((sum, corner) => sum + corner[axis], 0) / 4),
      u: sides[long].map(value => value / lengths[long]),
      halfLength: lengths[long] / 2,
      halfWidth: lengths[1 - long] / 2,
    },
  }
}

test('c. 1160 draws Santa Ternita as the generic church on the centre and axis of the larger outline of parcel BV', () => {
  const { ring, sides, lengths, long, rect } = drawnChurch()
  const away = metres(rect.centre, toLocal(church.centre))
  assert.ok(away <= centreToleranceM, `centred ${away.toFixed(1)} m from its site`)
  for (const i of [0, 1]) near(lengths[i], lengths[i + 2], 0.1, `opposite sides ${i}`)
  near((sides[0][0] * sides[1][0] + sides[0][1] * sides[1][1]) / (lengths[0] * lengths[1]), 0, 0.01, 'right angle')
  near(lengths[long], church.length, 0.2, 'length')
  near(lengths[1 - long], church.width, 0.2, 'width')
  const [east, north] = sides[long]
  near((Math.atan2(east, north) * 180 / Math.PI + 180) % 180, church.bearing, 1, 'bearing')
  const outline = laterOutline.map(toLocal)
  for (const corner of ring) assert.ok(polygonContains(corner, [outline]), `corner ${corner} outside way/11206`)
})

test('Santa Ternita rests on the deed of 1130 and the later parcel, neither of which measures the church', () => {
  const { properties, sources } = /** @type {any} */ (earlySiteRecord(id, 'c1160'))
  const { position, footprint, height, roof, appearance } = properties.grades
  assert.deepEqual({ position, footprint, height, roof, appearance },
    { position: 'C', footprint: 'C', height: 'D', roof: 'D', appearance: 'D' })
  assert.equal(properties.grades.date, 'C', 'the deed dates the place, the church is inferred')
  const cited = properties.sourceIds.map(source => {
    assert.match(sources[source]?.url ?? '', /^https?:\/\//, source)
    return sources[source]
  })
  assert.ok(cited.some(({ url }) => url.includes('le-espressioni-d-arte-gli-edifici')), 'Dorigo, for the deed')
  assert.ok(cited.some(({ url, title }) => url.endsWith('zenodo.16761169') && /\bBV\b|way\/11206/.test(title)), 'the 1808 register, for parcel BV')
  assert.match(properties.note.en, /actual plan, wall height, materials and roof are unknown/)
  assert.match(properties.note.it, /Pianta effettiva, altezza dei muri, materiali e tetto sono ignoti/)
})

test('the c. 1160 packet places Santa Ternita where the church is drawn', () => {
  const { locator, c1160 } = read('research/data/early-1160.json').parishes.find(row => row.id === 'santa-ternita')
  assert.equal(c1160, 'yes-c')
  const away = metres(toLocal(locator.coordinate), toLocal(church.centre))
  assert.ok(away <= centreToleranceM, `the locator is ${away.toFixed(1)} m from the church`)
})

test('the church and the 2 m round it are dry at c. 1160 at the low and the working water', () => {
  const cells = terrainCells()
  const quad = corners(drawnChurch().rect, clearanceM)
  const [a, b, , d] = quad
  // A grid at most 0.5 m apart over the widened footprint, its edges included.
  const [along, across] = [b, d].map(end => Math.ceil(metres(a, end) / 0.5))
  for (let i = 0; i <= along; i++) for (let k = 0; k <= across; k++) {
    const point = [0, 1].map(axis => a[axis] + (b[axis] - a[axis]) * i / along + (d[axis] - a[axis]) * k / across)
    const [x, y] = point
    const cell = cells.find(({ polygon, box: [w, s, e, n] }) => x >= w && x <= e && y >= s && y <= n && polygonContains(point, polygon))
    // This low ground may be marsh at high water.
    assert.deepEqual(cell?.classes.slice(0, 2), ['land', 'land'], `${x.toFixed(1)}, ${y.toFixed(1)} on ${cell?.zone}`)
  }
})

test('the Olivolo channel is still drawn at c. 1160 and keeps 2 m or more from the church', () => {
  const channel = terrainCells().filter(({ zone }) => zone === 'olivolo-channel')
  assert.ok(channel.length)
  for (const { classes } of channel) assert.equal(classes[1], 'channel')
  const quad = corners(drawnChurch().rect, clearanceM)
  assert.ok(!channel.some(({ polygon }) => polygonMeetsQuad(polygon, quad)))
})

test('Santa Ternita has a hamlet of conjectural houses, clear of the water and of every other building', () => {
  const { features, profiles } = read(outputPath('c1160'))
  const hamlet = features.filter(({ properties }) => properties.setting === 'santa-ternita')
  const groups = hamlet.filter(({ properties }) => properties.kind === 'block-group')
  assert.equal(groups.length, 1, 'one hamlet')
  assert.ok(groups[0].properties.households > 0, 'households placed')
  const units = hamlet.filter(({ properties }) => properties.kind === 'roof-unit')
  assert.equal(units.length, groups[0].properties.buildings)
  assert.ok(units.some(({ properties }) => ['house', 'elite'].includes(properties.building)), 'houses, not only sheds')
  // None stands for the stone house of 1130, whose place is unknown.
  assert.ok(units.every(({ properties }) => properties.conjectural))
  for (const key of ['footprint', 'height', 'roof']) assert.equal(profiles['santa-ternita'].grades[key], 'D', key)

  const water = terrainCells().filter(({ classes }) => ['channel', 'mudflat'].includes(classes[1]))
  const others = [...features.filter(({ properties }) => properties.kind === 'roof-unit'),
    ...earlySiteFeatures('c1160').features.filter(({ geometry, properties }) => properties.kind === 'building' && /Polygon$/.test(geometry.type))]
    .flatMap(({ geometry, properties }) => localPolygons(geometry).map(polygon => ({ id: properties.id, polygon, box: bounds(polygon[0]) })))
  for (const unit of units) {
    const quad = quadOf(unit)
    const [west, south, east, north] = bounds(quad)
    const meets = ({ polygon, box: [w, s, e, n] }) => w <= east && e >= west && s <= north && n >= south && polygonMeetsQuad(polygon, quad)
    assert.deepEqual(water.filter(meets).map(({ zone }) => zone), [], unit.properties.id)
    assert.deepEqual(others.filter(other => other.id !== unit.properties.id && meets(other)).map(({ id }) => id), [], unit.properties.id)
  }
})

test('no ordinary building or other site building stands on Santa Ternita', () => {
  const { rect, ring } = drawnChurch()
  const walls = corners(rect)
  const envelope = corners(rect, clearanceM)
  // A square buffer reaches 2√2 m at its corners. For disjoint rings the closest
  // pair always includes a vertex, on either the church or its neighbour.
  const tooClose = ({ geometry }) => localPolygons(geometry).some(polygon => {
    if (!polygonMeetsQuad(polygon, envelope)) return false
    return polygonMeetsQuad(polygon, walls) || polygon.some(edge =>
      edge.some(point => lineDistance(point, ring) < clearanceM) ||
      walls.some(point => lineDistance(point, edge) < clearanceM))
  })
  // Block groups are the extents of the hamlets, not something built.
  const ordinary = read(outputPath('c1160')).features.filter(({ geometry, properties }) => geometry.type === 'Polygon' && properties.kind !== 'block-group')
  assert.ok(ordinary.some(({ properties }) => properties.kind === 'roof-unit'))
  assert.deepEqual(ordinary.filter(tooClose).map(({ properties }) => properties.id), [])
  const sites = earlySiteFeatures('c1160').features.filter(({ geometry, properties }) =>
    properties.kind === 'building' && properties.id !== id && /Polygon$/.test(geometry.type))
  assert.ok(sites.length)
  assert.deepEqual(sites.filter(tooClose).map(({ properties }) => properties.id), [])
})

test('no edition before the deed of 1130 draws Santa Ternita or its hamlet', () => {
  const earlier = editions('en').filter(({ year }) => year < firstRecord).map(edition => edition.id)
  assert.ok(earlier.includes('c1120'))
  for (const era of earlier) {
    // Any kind of feature counts, a marker as well as a building.
    const drawn = earlySiteFeatures(era).features.filter(({ properties }) => properties.id === id || /Santa Ternita/.test(properties.label?.en ?? ''))
    assert.deepEqual(drawn.map(({ properties }) => properties.id), [], era)
  }
  assert.equal(read('research/data/early-1120.json').parishes.find(row => row.id === 'santa-ternita').c1120, 'unknown')
  assert.ok(!read(outputPath('c1120')).features.some(({ properties }) => properties.setting === 'santa-ternita'), 'c1120 houses')
})
