import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { toLocal } from '../scripts/boats.mjs'
import { cityTarget, clearanceM, groundContext, placePeople, readPeopleRecord, segmentDistance, shippedPeople } from '../scripts/people.mjs'
import { personEvidence, personPlacement } from '../src/people-evidence.js'

const record = readPeopleRecord('c1050')
const ground = groundContext('c1050', record)
const { people, city } = placePeople(record, ground)
const pair = people.filter(person => person.rule === 'gradenigo')

test('c. 1050 has one conjectural delivery at the inherited shops within the Rialto household target', () => {
  assert.equal(city.placed, cityTarget('c1050'))
  assert.deepEqual(pair.map(person => person.activity), ['shopkeeper', 'carrier'])
  assert.ok(!record.rules['rialto-market'] && !record.rules.marketgoers)
  for (const row of shippedPeople(pair)) {
    const person = personEvidence(record, personPlacement(row))
    assert.equal(person.anchor, 'gradenigo-shops')
    assert.equal(person.conjectural, true)
    assert.equal(person.walkM, 0)
    assert.deepEqual(record.activities[person.activity].years, [1050, 1050])
    for (const attribute of [person.attributes.date, person.attributes.position]) {
      assert.equal(attribute.grade, 'C')
      assert.ok(attribute.sourceIds.includes('gradenigo-1051'))
      assert.match(attribute.reason.en, /July 1051/)
      assert.match(attribute.reason.it, /luglio 1051/)
    }
  }
})

test('the pair faces inward behind the fifth stall, with the whole exchange clear of water, walls and other routes', () => {
  const settlement = JSON.parse(readFileSync(new URL('../research/data/early-settlement-c1050.geojson', import.meta.url), 'utf8'))
  const stall = settlement.features.find(({ properties }) => properties.id === 'c1050-gradenigo-canal-front-stall-005')
  // The first edge runs inland from the canal. The next two corners bound the rear wall.
  const [front, a, b] = stall.geometry.coordinates[0].map(toLocal)
  const centre = toLocal(record.rules.gradenigo.sites[0].coordinate)
  const radius = 1
  for (const { x, y, bearing, reach } of pair) {
    const depth = ((x - a[0]) * (a[0] - front[0]) + (y - a[1]) * (a[1] - front[1])) / Math.hypot(a[0] - front[0], a[1] - front[1])
    assert.ok(depth > 2 && segmentDistance([x, y], a, b) < 3)
    const angle = bearing * Math.PI / 180
    assert.ok(Math.hypot(x + 0.54 * Math.sin(angle) - centre[0], y + 0.54 * Math.cos(angle) - centre[1]) < 0.01)
    assert.ok(Math.hypot(x - centre[0], y - centre[1]) + reach <= radius)
  }
  const [keeper, carrier] = pair
  assert.ok(Math.hypot(keeper.x - carrier.x, keeper.y - carrier.y) >= keeper.reach + carrier.reach + clearanceM)
  assert.ok(ground.open(centre[0], centre[1], radius))
  for (let x = -radius; x <= radius; x += 0.25) {
    for (let y = -radius; y <= radius; y += 0.25) assert.ok(!ground.marsh(centre[0] + x, centre[1] + y))
  }
  for (const person of people) {
    if (pair.includes(person)) continue
    const { x, y, bearing, walkM = 0, reach } = person
    const angle = bearing * Math.PI / 180
    const end = [x + walkM * Math.sin(angle), y + walkM * Math.cos(angle)]
    assert.ok(segmentDistance(centre, [x, y], end) >= radius + reach + clearanceM, person.id)
  }
})
