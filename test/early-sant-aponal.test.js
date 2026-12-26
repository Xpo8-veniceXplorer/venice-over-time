import assert from 'node:assert/strict'
import test from 'node:test'
import { editions } from '../src/catalog.js'
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'

// The church is found by its name, under either form, so the test does not fix its identifier.
const named = ({ properties }) => /Sant[’']\s?(Aponal|Apollinare)/i.test(properties.label?.en ?? '')
const eras = ['c1100', 'c1120', 'c1160']
// Buono, vicar of Sant’Apollinare, grants burial ground in May 1060: the earliest record of the church.
const firstRecord = 1060
// The centroid of parcel RM of the 1808 register and the bearing of its long axis, clockwise from north.
const parcel = { centre: [12.3325969, 45.4379776], bearing: 54.9 }
const metresPerDegree = 111320
const metresPerLongitude = metresPerDegree * Math.cos(parcel.centre[1] * Math.PI / 180)
const near = (actual, expected, tolerance, message) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${message}: ${actual} for ${expected}`)

function churchIn(era) {
  const found = earlySiteFeatures(era).features.filter(feature => named(feature) && feature.properties.kind === 'building')
  assert.equal(found.length, 1, `${era} draws Sant’Aponal once`)
  return found[0]
}

for (const era of eras) {
  test(`${era} draws Sant’Aponal as the generic church on the centre and axis of parcel RM`, () => {
    const { geometry, properties } = churchIn(era)
    assert.match(properties.label.it, /Sant[’']\s?(Aponal|Apollinare)/i)
    assert.equal(geometry.type, 'Polygon')
    assert.equal(geometry.coordinates.length, 1, 'no holes')
    const corners = geometry.coordinates[0]
      .map(([x, y]) => [(x - parcel.centre[0]) * metresPerLongitude, (y - parcel.centre[1]) * metresPerDegree])
    assert.equal(corners.length, 5)
    assert.deepEqual(corners[4], corners[0])
    const centre = [0, 1].map(axis => corners.slice(0, 4).reduce((sum, corner) => sum + corner[axis], 0) / 4)
    const distance = Math.hypot(...centre)
    assert.ok(distance <= 10, `centre ${distance.toFixed(1)} m from parcel RM’s`)

    const sides = corners.slice(1).map(([x, y], i) => [x - corners[i][0], y - corners[i][1]])
    const lengths = sides.map(side => Math.hypot(...side))
    for (const i of [0, 1]) near(lengths[i], lengths[i + 2], 0.1, `opposite sides ${i}`)
    near((sides[0][0] * sides[1][0] + sides[0][1] * sides[1][1]) / (lengths[0] * lengths[1]), 0, 0.01, 'right angle')
    const long = lengths[0] > lengths[1] ? 0 : 1
    near(lengths[long], 18, 0.2, 'length')
    near(lengths[1 - long], 13, 0.2, 'width')
    const [east, north] = sides[long]
    near((Math.atan2(east, north) * 180 / Math.PI + 180) % 180, parcel.bearing, 1, 'bearing')
  })

  test(`${era} distinguishes the reported grant of 1060 from the printed deed of 1088`, () => {
    const { id } = churchIn(era).properties
    const { properties, sources } = /** @type {any} */ (earlySiteRecord(id, era))
    for (const locale of ['en', 'it']) assert.match(properties.note[locale], /\b1060\b/, locale)
    for (const locale of ['en', 'it']) assert.match(properties.note[locale], /1088.*Domenico Campulo/, locale)
    assert.equal(properties.grades.date, 'B')
    assert.ok(properties.sourceIds.some(source => sources[source]?.url.endsWith('bsb10004153?page=175')), 'Corner III, p. 155')
    // The plan is the generic one and its place comes from the later parcel, so neither is better than C.
    assert.deepEqual([properties.grades.position, properties.grades.footprint], ['C', 'C'])
    assert.ok(properties.sourceIds.length > 0)
    for (const source of properties.sourceIds) assert.match(sources[source]?.url ?? '', /^https?:\/\//, source)
    // Cecchetti (1870) and Predelli (1905) both report the charter.
    assert.ok(properties.sourceIds.some(source => /Cecchetti|Predelli/.test(JSON.stringify(sources[source]))), 'a report of the charter')
  })
}

test('no edition before 1060 draws Sant’Aponal', () => {
  const earlier = editions('en').filter(({ year }) => year < firstRecord).map(({ id }) => id)
  assert.ok(earlier.includes('c1050'))
  const ids = new Set(eras.map(era => churchIn(era).properties.id))
  for (const era of earlier) {
    // Any kind of feature counts here, whether it carries the name or the identifier.
    const drawn = earlySiteFeatures(era).features.filter(feature => named(feature) || ids.has(feature.properties.id))
    assert.deepEqual(drawn.map(({ properties }) => properties.id), [], era)
  }
})
