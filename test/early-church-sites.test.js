import assert from 'node:assert/strict'
import test from 'node:test'
import { earlySiteFeatures } from '../src/early-sites.js'

const metresPerDegree = 111320
const metresPerLongitude = metresPerDegree * Math.cos(45.44 * Math.PI / 180)
const metres = ([x1, y1], [x2, y2]) => [(x2 - x1) * metresPerLongitude, (y2 - y1) * metresPerDegree]

// Centres, long-axis bearings clockwise from north, and the centres the churches were first drawn on.
// Only the Carità may move, by up to 4 m, to clear the ground beside it.
const churches = [
  { id: 'san-zan-degola-early-church', eras: ['c1000', 'c1050', 'c1100', 'c1120', 'c1160'],
    centre: [12.327928, 45.441573], bearing: 100.5, tolerance: 1, previous: [12.3279, 45.4416] },
  { id: 'santa-maria-della-carita-early-church', eras: ['c1160'],
    centre: [12.3283, 45.43129], bearing: 123, tolerance: 4, previous: [12.3280772, 45.43137] },
  { id: 'san-giovanni-grisostomo-early-church', eras: ['c1160'],
    centre: [12.33696, 45.4392], bearing: 85, tolerance: 1, previous: [12.33725, 45.43916] },
]

for (const { id, eras, centre, bearing, tolerance, previous } of churches) {
  test(`${id} stands on its corrected centre and axis in ${eras.join(', ')}`, () => {
    const shapes = eras.map(era => {
      const found = earlySiteFeatures(era).features.filter(({ properties }) => properties.id === id)
      assert.equal(found.length, 1, `${era} draws the church once`)
      return found[0].geometry
    })
    for (const [i, shape] of shapes.entries()) assert.deepEqual(shape, shapes[0], eras[i])

    assert.equal(shapes[0].type, 'Polygon')
    const ring = shapes[0].coordinates[0]
    assert.equal(ring.length, 5)
    const middle = [0, 1].map(axis => ring.slice(0, 4).reduce((sum, corner) => sum + corner[axis], 0) / 4)
    const offset = Math.hypot(...metres(centre, middle))
    assert.ok(offset <= tolerance, `centre ${offset.toFixed(1)} m from the corrected one`)
    const moved = Math.hypot(...metres(previous, middle))
    assert.ok(moved > tolerance, `centre only ${moved.toFixed(1)} m from the previous one`)

    const [first, second] = [0, 1].map(i => metres(ring[i], ring[i + 1]))
    const [east, north] = Math.hypot(...first) > Math.hypot(...second) ? first : second
    const actual = (Math.atan2(east, north) * 180 / Math.PI + 180) % 180
    assert.ok(Math.abs(actual - bearing) <= 1, `bearing ${actual.toFixed(1)}° for ${bearing}°`)
  })
}
