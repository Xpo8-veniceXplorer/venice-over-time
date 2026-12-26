import assert from 'node:assert/strict'
import test from 'node:test'
import { earlySiteFeatures } from '../src/early-sites.js'
import { dogesPalaceAnchor, dogesPalaceBearing } from '../src/san-marco-models.js'

// Metres from the corner of the Molo and the Piazzetta: x runs east along the basin front, y north along the Piazzetta.
// Galli measured the old castle's south wall from this corner in 1889, so the later palace's anchor checks the plan.
const metresPerDegree = 6371008.8 * Math.PI / 180
const turn = dogesPalaceBearing * Math.PI / 180
const fromMolo = ([lng, lat]) => {
  const east = (lng - dogesPalaceAnchor[0]) * metresPerDegree * Math.cos(dogesPalaceAnchor[1] * Math.PI / 180)
  const north = (lat - dogesPalaceAnchor[1]) * metresPerDegree
  return [east * Math.cos(turn) - north * Math.sin(turn), east * Math.sin(turn) + north * Math.cos(turn)]
}
const bounds = ring => {
  const [xs, ys] = [0, 1].map(axis => ring.map(point => point[axis]))
  return { west: Math.min(...xs), east: Math.max(...xs), south: Math.min(...ys), north: Math.max(...ys) }
}
const near = (actual, expected, tolerance, label) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: ${actual.toFixed(2)} m, expected ${expected} m`)

const eras = ['c840', 'c1000', 'c1050', 'c1100', 'c1120', 'c1160']
const editions = new Map(eras.map(era => {
  const sites = new Map(earlySiteFeatures(era).features.map(feature => [feature.properties.id, feature.geometry]))
  const polygons = id => {
    const { type, coordinates } = sites.get(id)
    return (type === 'Polygon' ? [coordinates] : coordinates).map(rings => rings.map(ring => ring.map(fromMolo)))
  }
  return [era, { sites, polygons }]
}))

const inRing = ([x, y], ring) => ring.slice(1).reduce((inside, [x2, y2], i) => {
  const [x1, y1] = ring[i]
  return (y1 > y) !== (y2 > y) && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1 ? !inside : inside
}, false)
const inPlan = (point, polygons) => polygons.some(rings => inRing(point, rings[0]) && !rings.slice(1).some(ring => inRing(point, ring)))
// Coordinates are rounded to about 1 cm, so a point counts only where the 10 cm round it agree.
const around = ([x, y]) => [[x, y], [x - .1, y], [x + .1, y], [x, y - .1], [x, y + .1]]
const within = (point, polygons) => around(point).every(p => inPlan(p, polygons))
const outside = (point, polygons) => !around(point).some(p => inPlan(p, polygons))

test('the old castle keeps the walls and corner tower Galli measured from the Molo in every edition', () => {
  for (const [era, { polygons }] of editions) {
    const enclosure = polygons('ducal-castrum')
    assert.equal(enclosure.length, 1, `${era} enclosure is one piece`)
    assert.equal(enclosure[0].length, 2, `${era} walls close round one court`)
    const [outer, court] = enclosure[0].map(bounds)
    near(outer.south, 25.7, .15, `${era} Molo to the south wall`)
    // The wall behind the portico, whose depth the later palace's model sets at 5.3 m.
    near(outer.west, 5.3, .15, `${era} Piazzetta front to the west wall`)
    near(court.west - outer.west, 1.5, .05, `${era} west wall`)
    near(court.south - outer.south, 1.5, .05, `${era} south wall`)
    // The north and east walls are conjectural, so only their presence is checked.
    assert.ok(court.east < outer.east && court.north < outer.north, `${era} north and east walls`)

    const towers = polygons('ducal-castrum-towers').map(([ring]) => bounds(ring))
    const tower = towers.reduce((a, b) => a.west + a.south < b.west + b.south ? a : b)
    near(tower.east - tower.west, 6.5, .05, `${era} south-west tower, east to west`)
    near(tower.north - tower.south, 4.5, .05, `${era} south-west tower, south to north`)
    for (const side of ['west', 'south']) {
      assert.ok(tower[side] >= outer[side] - .05 && tower[side] <= court[side] + .05, `${era} tower stands inside the ${side} wall`)
    }

    const hall = bounds(polygons('ducal-castrum-hall')[0][0])
    assert.ok(hall.west >= court.west - .05 && hall.east <= court.east + .05 &&
      hall.south >= court.south - .05 && hall.north <= court.north + .05, `${era} hall stands inside the court`)
    for (const { west, east, south, north } of towers) {
      assert.ok(hall.west >= east - .05 || hall.east <= west + .05 || hall.south >= north - .05 || hall.north <= south + .05,
        `${era} hall keeps clear of the towers`)
    }
  }
})

test('the castle changes only where the Contarini church takes its northern strip', () => {
  const plan = (era, id) => editions.get(era).sites.get(id)
  for (const id of ['ducal-castrum', 'ducal-castrum-towers', 'ducal-castrum-hall']) {
    for (const era of ['c1000', 'c1050']) assert.deepEqual(plan(era, id), plan('c840', id), `${era} ${id}`)
    for (const era of ['c1120', 'c1160']) assert.deepEqual(plan(era, id), plan('c1100', id), `${era} ${id}`)

    const [before, after] = ['c1050', 'c1100'].map(era => editions.get(era).polygons(id))
    const church = editions.get('c1100').polygons('ducal-basilica')
    const boxes = [...before, ...after].map(([ring]) => bounds(ring))
    const east = Math.max(...boxes.map(box => box.east)), north = Math.max(...boxes.map(box => box.north))
    let taken = 0
    for (let x = Math.min(...boxes.map(box => box.west)) + .13; x < east; x += .25) {
      for (let y = Math.min(...boxes.map(box => box.south)) + .13; y < north; y += .25) {
        const point = [x, y]
        const at = `${id} at ${x.toFixed(1)}, ${y.toFixed(1)} m from the Molo`
        if (within(point, after)) {
          assert.ok(!within(point, church), `${at} lies under the church`)
          assert.ok(!outside(point, before), `${at} is new`)
        } else if (within(point, before) && outside(point, after)) {
          assert.ok(!outside(point, church), `${at} is lost clear of the church`)
          taken++
        }
      }
    }
    if (id === 'ducal-castrum') assert.ok(taken > 0, 'the church takes part of the north wall')
    if (id === 'ducal-castrum-hall') assert.equal(taken, 0, 'the church leaves the hall whole')
  }
})
