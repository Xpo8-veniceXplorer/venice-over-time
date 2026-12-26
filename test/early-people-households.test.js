// The early crowd stands outside houses, c. 700 to c. 1160: one house for each household, never its shed. The market's
// people keep to the market and the crews to their boats.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import {
  cityTarget, groundContext, inCity, inEditionCity, peopleOutputPath, placePeople, readPeopleRecord, settlementEditions,
} from '../scripts/people.mjs'
import { earlyCrew } from '../src/early-boat-crews.js'
import { personPlacement } from '../src/people-evidence.js'

const dwellings = ['house', 'elite', 'large']

for (const id of settlementEditions) {
  const features = JSON.parse(readFileSync(new URL(`../research/data/early-settlement-${id}.geojson`, import.meta.url), 'utf8'))
    .features.map(({ properties }) => properties)
  const roofs = new Map(features.filter(({ kind }) => kind === 'roof-unit').map(roof => [roof.id, roof]))
  const record = readPeopleRecord(id)

  test(`${id}: each household of each nucleus gives the crowd one house and no shed`, () => {
    const anchors = groundContext(id, record).houses.map(house => roofs.get(house.id))
    assert.deepEqual(anchors.filter(({ building }) => !dwellings.includes(building)), [])
    for (const { setting, households } of features.filter(({ kind }) => kind === 'block-group')) {
      const numbers = anchors.filter(anchor => anchor.setting === setting).map(({ household }) => household)
      assert.equal(numbers.length, households, `${setting}: houses`)
      assert.equal(new Set(numbers).size, households, `${setting}: households`)
    }
  })

  test(`${id}: the generated residents stand by houses, and the market and crew roles stay`, () => {
    const people = JSON.parse(readFileSync(peopleOutputPath(id), 'utf8')).people.map(personPlacement)
    const residents = people.filter(({ rule }) => record.rules[rule]?.anchors === 'houses')
    assert.ok(residents.length > 0)
    const elsewhere = residents.filter(({ anchor }) => !dwellings.includes(roofs.get(anchor)?.building))
    assert.equal(elsewhere.length, 0, `residents away from a house: re-run node scripts/people.mjs ${id}`)

    // The market's porters and passers-by come with its site at c. 1100, c. 1120 and c. 1160, not with a household.
    for (const rule of ['rialto-market', 'marketgoers']) {
      const workers = people.filter(person => person.rule === rule)
      assert.equal(workers.length > 0, ['c1100', 'c1120', 'c1160'].includes(id), rule)
      assert.ok(workers.every(({ anchor }) => anchor === 'rialto-market-block'), rule)
    }
    // Each boat under way brings its own crew.
    const underWay = features.filter(({ item }) => item === 'boat-under-way')
    assert.ok(underWay.length > 0)
    assert.ok(underWay.every(({ item, boat }) => earlyCrew(id, item, boat)?.crew.length > 0))
  })
}

const population = JSON.parse(readFileSync(new URL('../research/data/city-population.json', import.meta.url), 'utf8')).editions
const settlement = id => JSON.parse(readFileSync(new URL(`../research/data/early-settlement-${id}.geojson`, import.meta.url), 'utf8'))

for (const id of settlementEditions) {
  test(`${id}: the crowd follows the Rialto households drawn, at five people each, not the population estimate`, () => {
    const { summary, features } = settlement(id)
    const { workingValue, target } = summary.rivoaltoHouseholds
    const rialto = features.map(({ properties }) => properties).filter(({ kind, area }) => kind === 'block-group' && area === 'rivoalto')
    assert.equal(rialto.reduce((sum, group) => sum + group.households_target, 0), target)
    // The nuclei's rounded shares come within 1% of the archipelago's working value.
    assert.ok(Math.abs(workingValue - target) <= workingValue / 100, `${workingValue} against ${target}`)
    assert.equal(cityTarget(id), Math.round(13000 * workingValue * 5 / population.today.population))
    assert.notEqual(cityTarget(id), Math.round(13000 * population[id].population / population.today.population))

    const { reason, sourceIds } = readPeopleRecord(id).rules.houses.position
    assert.match(reason.en, /visual assumption \(D\), not an estimate of the city’s population/)
    assert.match(reason.it, /ipotesi visiva \(D\), non una stima della popolazione della città/)
    assert.deepEqual(sourceIds, ['buringh-medieval-cities'])
  })

  test(`${id}: every Rialto household counts in the city, and no other lagoon household does`, () => {
    const features = settlement(id).features.map(({ properties }) => properties)
    const areas = new Map(features.filter(({ kind }) => kind === 'block-group').map(({ setting, area }) => [setting, area]))
    const settings = new Map(features.filter(({ kind }) => kind === 'roof-unit').map(roof => [roof.id, roof.setting]))
    const { houses } = groundContext(id, readPeopleRecord(id))
    const wrong = houses.filter(({ id: house, x, y }) => inEditionCity(id, house, x, y) !== (areas.get(settings.get(house)) === 'rivoalto'))
    assert.deepEqual(wrong, [])
    assert.ok(houses.some(({ id: house, x, y }) => settings.get(house) === 'olivolo' && !inCity(x, y)), 'the modern outline cuts Olivolo')
  })
}

test('421 and c. 540 draw no one, and the editions from c. 1200 keep their share of the population table', () => {
  assert.deepEqual(['421', 'c540'].map(cityTarget), [0, 0])
  for (const id of ['c1200', 'c1346', '1500', 'today']) {
    assert.equal(cityTarget(id), Math.round(13000 * population[id].population / population.today.population), id)
  }
})

test('Olivolo residents beyond the modern outline fill the city’s target, and Torcello’s keep their own sample', () => {
  const { activities, rules } = readPeopleRecord('c700')
  const { houses } = groundContext('c700', readPeopleRecord('c700'))
  const settings = new Map(settlement('c700').features.map(({ properties }) => [properties.id, properties.setting]))
  const place = chosen => placePeople({ edition: 'c700', activities: { resident: activities.resident },
    rules: { houses: { ...rules.houses, count: [0, 1, 4] } } }, { open: () => true, wells: [], plots: [], houses: chosen })
  const olivolo = place(houses.filter(({ id, x, y }) => settings.get(id) === 'olivolo' && !inCity(x, y)))
  assert.equal(olivolo.city.placed, cityTarget('c700'))
  assert.equal(olivolo.people.length, olivolo.city.placed)
  const homes = houses.filter(({ id }) => settings.get(id) === 'torcello')
  const torcello = place(homes)
  assert.equal(torcello.city.placed, 0)
  assert.equal(torcello.people.length, homes.length)
})
