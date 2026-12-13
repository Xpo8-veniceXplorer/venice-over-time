import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { region } from '../src/early-settlement-placement.js'

const read = name => JSON.parse(readFileSync(new URL('../research/data/' + name, import.meta.url), 'utf8'))
const metres = ([lng, lat]) => [(lng - 12.33) * 111195 * Math.cos(45.437 * Math.PI / 180), (lat - 45.437) * 111195]
const centre = ring => [(ring[0][0] + ring[2][0]) / 2, (ring[0][1] + ring[2][1]) / 2]
const key = ({ setting, household }) => setting + '/' + household

function inside(x, y, ring) {
  let odd = false
  for (let i = 1; i < ring.length; i++) {
    const [a, b] = ring[i - 1], [c, d] = ring[i]
    if ((b > y) !== (d > y) && x < a + (c - a) * (y - b) / (d - b)) odd = !odd
  }
  return odd
}

test('a yard can cross a shared land edge but not a thin strip of marsh', () => {
  const strip = (a, b) => [[[a, 0], [b, 0], [b, 2], [a, 2], [a, 0]]]
  const yard = right => region([strip(0, 2.1), strip(right, 5)]).containsSegment([1, 1], [4, 1])
  assert.ok(yard(2.1))
  assert.ok(!yard(2.2))
})

for (const edition of ['c700', 'c840', 'c1000', 'c1100', 'c1120']) {
  test(`${edition} sheds stand behind their own houses, within 25 m across firm ground`, () => {
    const { features } = read(`early-settlement-${edition}.geojson`)
    const terrain = read(['c1100', 'c1120'].includes(edition) ? `early-lagoon/geometry-${edition}.json` : 'early-lagoon/geometry.json')
    const land = terrain.editions[edition].features.filter(cell => cell.classes[1] === 'land')
      .flatMap(({ geometry }) => geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates)
      .map(polygon => polygon.map(ring => ring.map(metres)))
    if (edition === 'c1000') {
      // The former ca-foscari-shed-004 crossed 35 cm of non-land between half-metre probes.
      assert.ok(!region(land).containsSegment(metres([12.3264392, 45.4343065]), metres([12.32631835, 45.43431675])))
    }
    const houses = new Map(features.filter(({ properties }) => ['house', 'elite', 'large'].includes(properties.building))
      .map(({ properties, geometry }) => [key(properties), geometry.coordinates[0].map(metres)]))
    const sheds = features.filter(({ properties }) => properties.building === 'shed')
    assert.ok(sheds.length > 0)
    for (const { properties, geometry } of sheds) {
      const house = houses.get(key(properties))
      const { id } = properties
      assert.ok(properties.household && house, `${id} has no household`)
      const [x, y] = centre(house), [sx, sy] = centre(geometry.coordinates[0].map(metres))
      const dx = sx - x, dy = sy - y, distance = Math.hypot(dx, dy)
      // The first side of the exported house runs from the bank end towards the yard.
      assert.ok(dx * (house[1][0] - house[0][0]) + dy * (house[1][1] - house[0][1]) > 0, `${id} in front`)
      assert.ok(distance <= 25.02, `${id} is ${distance.toFixed(2)} m from its house`) // Coordinates rounded to 1e-7°.
      for (let step = 1; step < distance; step++) {
        const a = x + dx * step / distance, b = y + dy * step / distance
        assert.ok(land.some(([outer, ...holes]) => inside(a, b, outer) && !holes.some(hole => inside(a, b, hole))),
          `${id} separated from its house by water or marsh`)
      }
    }
  })
}
