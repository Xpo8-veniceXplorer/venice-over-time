import assert from 'node:assert/strict'
import test from 'node:test'
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'
import { appearanceFor } from '../src/period-materials.js'

const summary = (era, id) => {
  const { wall, colour, roof, facade } = appearanceFor(era, id)
  return [wall.value, wall.grade, colour.grade, roof.value, roof.grade, facade.value, facade.grade]
}

test('San Zaccaria changes from unknown walls to inferred masonry after the fire of 1106', () => {
  const id = 'san-zaccaria-early-church'
  for (const era of ['c840', 'c1000', 'c1050', 'c1100']) {
    assert.deepEqual(summary(era, id), ['unspecified', 'D', 'D', 'unspecified', 'D', 'none', 'D'], era)
    assert.ok(!appearanceFor(era, id).wall.sourceIds.includes('trevisan-san-zaccaria'), era)
  }
  for (const era of ['c1120', 'c1160']) {
    assert.deepEqual(summary(era, id), ['masonry', 'C', 'D', 'unspecified', 'D', 'none', 'D'], era)
    const appearance = appearanceFor(era, id)
    assert.ok(appearance.wall.sourceIds.includes('trevisan-san-zaccaria'), era)
    // The will of [829] and the possible ninth-century remains belong to the church before the fire.
    for (const { sourceIds } of Object.values(appearance)) {
      assert.ok(!sourceIds.some(source => ['will-equilo-stone', 'lorenzoni-san-zaccaria'].includes(source)), era)
    }
  }
})

test('the stone house sold at Santa Ternita in 1130 gives its church no wall or roof material', () => {
  const id = 'santa-ternita-early-church'
  assert.deepEqual(summary('c1160', id), ['unspecified', 'D', 'D', 'unspecified', 'D', 'none', 'D'])
  const { wall, roof } = appearanceFor('c1160', id)
  assert.match(wall.note?.en ?? '', /1130.*stone house.*does not describe the church/)
  assert.match(wall.note?.it ?? '', /1130.*casa di pietra.*Non descrive la chiesa/)
  assert.doesNotMatch(roof.note?.en ?? '', /timber roof/)
  assert.doesNotMatch(roof.note?.it ?? '', /tetto di legno/)
})

// Ordinary churches whose drawn height is a generic value: no source read gives an elevation for them.
// Olivolo's volume is 8 m high, the others take the generic 7 m. If a source for a height is found, change both values.
/** @type {[id: string, height: number, eras: string[]][]} */
const genericHeights = [
  ['olivolo-early-cathedral', 8, ['c1100', 'c1120']],
  ['san-lorenzo-early-church', 7, ['c1000', 'c1050', 'c1100', 'c1120', 'c1160']],
  ['san-zaccaria-early-church', 7, ['c1000', 'c1050', 'c1100', 'c1120', 'c1160']],
]
for (const [id, height, eras] of genericHeights) {
  for (const era of eras) {
    test(`${id} takes height grade D at ${era}, since its drawn height is generic`, () => {
      const { properties } = earlySiteRecord(id, era)
      assert.deepEqual([properties.height, properties.grades.height, properties.grades.roof], [height, 'D', 'D'], 'reader record')
      const drawn = earlySiteFeatures(era).features.filter(feature => feature.properties.id === id)
      assert.deepEqual(drawn.map(({ properties: p }) => [p.height, p.height_grade, p.roof_grade]), [[height, 'D', 'D']], 'map feature')
    })
  }
}
