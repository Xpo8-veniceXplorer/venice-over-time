// The people of the lagoon settlements, c. 700 to c. 1160, keep to the anchors that placed them, and the residents keep off
// the marsh at working water. Work there stays.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { clearanceM, groundContext, peopleOutputPath, placePeople, readPeopleRecord, segmentDistance, settlementEditions } from '../scripts/people.mjs'
import { toLngLat, toLocal } from '../scripts/boats.mjs'
import { figureReach } from '../src/figure-forms.js'
import { personPlacement } from '../src/people-evidence.js'

/** Whether a person's reach touches the marsh where they stand or at any quarter metre of their walk. */
const touchesMarsh = ({ x, y, bearing, walkM = 0 }, reach, marsh) => {
  const angle = bearing * Math.PI / 180
  for (let step = 0; step <= Math.abs(walkM) * 4; step++) {
    const d = Math.sign(walkM) * step / 4
    const px = x + d * Math.sin(angle), py = y + d * Math.cos(angle)
    if (marsh(px, py)) return true
    for (let k = 0; k < 12; k++) {
      const a = k * Math.PI / 6, r = reach + clearanceM
      if (marsh(px + r * Math.cos(a), py + r * Math.sin(a))) return true
    }
  }
  return false
}

const inRing = ([x, y], ring) => ring.reduce((inside, [ax, ay], i) => {
  const [bx, by] = ring[(i + 1) % ring.length]
  return (ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax ? !inside : inside
}, false)

// Check the continuous route independently of the bake's quarter-metre steps. Two segments
// either cross or reach their closest point at an end of at least one of them.
const side = ([x, y], [u, v], [px, py]) => (u - x) * (py - y) - (v - y) * (px - x)
function clearsFence([a, b], ring, pad) {
  if (inRing(a, ring)) return false
  for (let i = 1; i < ring.length; i++) {
    const c = ring[i - 1], d = ring[i]
    if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) return false
    if (Math.min(segmentDistance(a, c, d), segmentDistance(b, c, d), segmentDistance(c, a, b), segmentDistance(d, a, b)) < pad) return false
  }
  return true
}

for (const id of settlementEditions) {
  test(`${id}: every person keeps to a house, plot or site the edition draws`, () => {
    const record = readPeopleRecord(id)
    const drawn = new Map(JSON.parse(readFileSync(new URL(`../research/data/early-settlement-${id}.geojson`, import.meta.url), 'utf8'))
      .features.map(feature => [feature.properties.id, feature]))
    const plots = [...drawn.values()].filter(f => f.properties.kind === 'open-plot').map(({ geometry, properties }) => {
      const ring = geometry.coordinates[0].map(toLocal)
      const xs = ring.map(([x]) => x), ys = ring.map(([, y]) => y)
      return { ring, id: properties.id, west: Math.min(...xs), east: Math.max(...xs), south: Math.min(...ys), north: Math.max(...ys) }
    })
    for (const person of JSON.parse(readFileSync(peopleOutputPath(id), 'utf8')).people.map(personPlacement)) {
      if (person.rule === 'figure') continue
      const rule = record.rules[person.rule]
      const stale = `${person.id} at ${person.anchor}: re-run node scripts/people.mjs ${id}`
      assert.ok(rule, stale)
      const [x, y] = toLocal(person.coordinate)
      const angle = person.bearing * Math.PI / 180
      const path = [[x, y], [x + person.walkM * Math.sin(angle), y + person.walkM * Math.cos(angle)]]
      const within = ([cx, cy], radius) => path.every(([px, py]) => Math.hypot(px - cx, py - cy) <= radius + 0.01)
      if (['houses', 'plots'].includes(rule.anchors)) {
        const feature = drawn.get(person.anchor)
        assert.equal(feature?.properties.kind, rule.anchors === 'houses' ? 'roof-unit' : 'open-plot', stale)
        const ring = feature.geometry.coordinates[0].map(toLocal)
        if (rule.anchors === 'houses') {
          assert.ok(feature.properties.household > 0 && feature.properties.building !== 'shed', stale)
          assert.ok(within([0, 1].map(axis => ring.reduce((sum, point) => sum + point[axis], 0) / ring.length), rule.radiusM), stale)
          const pad = figureReach(record.activities[person.activity].form) + clearanceM
          const radius = Math.abs(person.walkM) + pad
          for (const plot of plots) {
            if (x + radius < plot.west || x - radius > plot.east || y + radius < plot.south || y - radius > plot.north) continue
            assert.ok(clearsFence(path, plot.ring, pad), `${person.id} reaches ${plot.id}: ${stale}`)
          }
        } else {
          assert.ok(rule.uses.includes(feature.properties.use ?? feature.properties.item), stale)
          const reach = figureReach(record.activities[person.activity].form)
          for (const [dx, dy] of [[0, 0], [reach, 0], [-reach, 0], [0, reach], [0, -reach]]) assert.ok(inRing([x + dx, y + dy], ring), stale)
        }
      } else {
        const site = rule.sites?.find(({ id: siteId }) => siteId === person.anchor)
        assert.ok(site, stale)
        assert.ok(within(toLocal(site.coordinate), site.radiusM ?? rule.radiusM), stale)
      }
    }
  })

  test(`${id}: no resident stands or walks on the marsh at working water`, () => {
    const record = readPeopleRecord(id)
    const { marsh } = groundContext(id, record)
    const residents = JSON.parse(readFileSync(peopleOutputPath(id), 'utf8')).people.map(personPlacement)
      .filter(({ rule }) => record.rules[rule]?.anchors === 'houses')
    assert.ok(residents.some(({ walkM }) => walkM), id + ' has no resident who walks')
    const wet = residents.filter(({ coordinate, bearing, walkM, activity }) => {
      const [x, y] = toLocal(coordinate)
      return touchesMarsh({ x, y, bearing, walkM }, figureReach(record.activities[activity].form), marsh)
    })
    assert.deepEqual(wet.map(person => person.id), [], `residents on the marsh: re-run node scripts/people.mjs ${id}`)
  })
}

test('residents beside a marsh stay on the dry side, and a worker recorded on it stays there', () => {
  const { resident, gardener } = readPeopleRecord('c700').activities
  const record = {
    edition: 'c700',
    activities: { resident, worker: gardener },
    figures: [{ id: 'work', activity: 'worker', coordinate: toLngLat([7, 0]), bearing: 0 }],
    rules: { houses: { anchors: 'houses', radiusM: 8, count: [4, 4, 4], mix: { resident: 1 }, facing: 'any' } },
  }
  // A row of houses 5.5 m by 8 m, 20 m apart, with the marsh edge 2 m east of their walls. No one stands inside a house.
  const marsh = x => x > 4.75
  const houses = Array.from({ length: 20 }, (_, k) => ({ id: 'house-' + k, x: 0, y: 20 * k }))
  const open = (x, y, reach) => houses.every(house =>
    Math.hypot(Math.max(0, Math.abs(x - house.x) - 2.75), Math.max(0, Math.abs(y - house.y) - 4)) >= reach + clearanceM)
  const place = wet => placePeople(record, { open, wells: [], plots: [], houses, marsh: wet })
  // Without the marsh some residents use that ground, so keeping off it is the rule's doing.
  assert.ok(place(() => false).people.some(person => person.rule === 'houses' && touchesMarsh(person, person.reach, marsh)))
  const { people, stats } = place(marsh)
  const residents = people.filter(({ rule }) => rule === 'houses')
  assert.equal(stats.houses.placed, stats.houses.target)
  assert.ok(residents.some(({ walkM }) => walkM))
  assert.deepEqual(residents.filter(person => touchesMarsh(person, person.reach, marsh)), [])
  const worker = people.find(({ id }) => id === 'work')
  assert.ok(marsh(worker.x) && worker.nudgedM === 0)
})
