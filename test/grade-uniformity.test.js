import assert from 'node:assert/strict'
import test from 'node:test'
import { gradeColors } from '../src/grade-colors.js'
import { gradeOfColour, ordinaryBuildingLayers, uniformGrade } from '../src/grade-uniformity.js'
import { giudecca1997ChurchIds } from '../src/giudecca-evidence.js'

// MapLibre reports an evaluated colour as channels from 0 to 1, premultiplied by alpha.
const rendered = (hex, a = 1) => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255 * a)
  return { r, g, b, a }
}
const grey = rendered('#dedcd4')
// Rendered pieces of the building layers, as the map returns them.
const wall = (id, grade, properties = {}) =>
  ({ layer: 'city-buildings', properties: { building_id: id, ...properties }, colour: grade ? rendered(gradeColors[grade]) : grey })
const house = (id, grade, kind = 'roof-unit', layer = 'early-block-volume') =>
  ({ layer, properties: { id, kind }, colour: rendered(gradeColors[grade]) })
const walls = (count, grade, prefix = grade) => Array.from({ length: count }, (_, i) => wall(prefix + i, grade))

test('each grade colour reads back as its grade', () => {
  for (const [grade, colour] of Object.entries(gradeColors)) {
    assert.equal(gradeOfColour(colour), grade)
    assert.equal(gradeOfColour(colour.toUpperCase()), grade)
    assert.equal(gradeOfColour(rendered(colour)), grade)
    assert.equal(gradeOfColour(rendered(colour, 0.5)), grade)
  }
})

test('other colours carry no grade', () => {
  for (const colour of ['#dedcd4', '#746853', grey, undefined, null, [1, 0, 0, 1]])
    assert.equal(gradeOfColour(colour), '')
})

test('the legend reads the ordinary building layers of every view', () => {
  for (const layer of ['city-buildings', 'city-giudecca-building-walls', 'city-giudecca-building', 'early-block-volume', 'early-block-footprint'])
    assert.ok(ordinaryBuildingLayers.includes(layer), layer)
})

test('one shared grade prevails over every ordinary building', () => {
  assert.deepEqual(uniformGrade(walls(3, 'C')), { grade: 'C', all: true })
  assert.deepEqual(uniformGrade([house('a', 'D'), house('b', 'D', 'roof-unit', 'early-block-footprint')]), { grade: 'D', all: true })
  const giudecca = ['city-giudecca-building-walls', 'city-giudecca-building'].map((layer, i) =>
    ({ layer, properties: { id: 'g' + i }, colour: gradeColors.C }))
  assert.deepEqual(uniformGrade(giudecca), { grade: 'C', all: true })
})

test('a building counts once, however many pieces of it are drawn', () => {
  // 19 tile pieces of one C wall and one D wall: two buildings, one of each grade.
  const pieces = [...Array(19).fill(wall('a', 'C')), wall('b', 'D')]
  assert.equal(uniformGrade(pieces), undefined)
  assert.deepEqual(uniformGrade(Array(5).fill(wall('a', 'C'))), { grade: 'C', all: true })
})

test('a building drawn in two grades holds neither', () => {
  assert.equal(uniformGrade([wall('a', 'C'), wall('a', 'D')]), undefined)
  assert.deepEqual(uniformGrade([...walls(20, 'C'), wall('a', 'C'), wall('a', 'D')]), { grade: 'C', all: false })
})

test('an ungraded ordinary building counts against a shared grade', () => {
  assert.equal(uniformGrade([wall('a', 'C'), wall('b', 'C'), wall('c', '')]), undefined)
  assert.deepEqual(uniformGrade([...walls(20, 'C'), wall('grey', '')]), { grade: 'C', all: false })
})

test('landmark parts, landmark anchors and walls with their own record are not ordinary buildings', () => {
  const view = [house('a', 'C'), house('b', 'C'), house('tower-1', 'D', 'landmark-part'), house('tower-2', 'D', 'landmark-part')]
  assert.deepEqual(uniformGrade(view), { grade: 'C', all: true })
  const city = [wall('a', 'D'), wall('anchor', 'C', { landmark_anchor: 'frari' }), wall('monument', 'C')]
  assert.deepEqual(uniformGrade(city, ['monument']), { grade: 'D', all: true })
})

test('a view without ordinary buildings explains nothing', () => {
  assert.equal(uniformGrade([]), undefined)
  assert.equal(uniformGrade([house('tower', 'C', 'landmark-part')]), undefined)
  assert.equal(uniformGrade([wall('monument', 'C')], ['monument']), undefined)
  assert.equal(uniformGrade([wall('a', ''), wall('b', '')]), undefined)
})

test('a lone building in another grade leaves the grade prevailing, but not for every building', () => {
  assert.deepEqual(uniformGrade([...walls(99, 'C'), wall('tower', 'D')]), { grade: 'C', all: false })
  assert.deepEqual(uniformGrade([...walls(3, 'C'), wall('tower', 'D')], [], 0.75), { grade: 'C', all: false })
  assert.equal(uniformGrade([...walls(90, 'C'), ...walls(10, 'D')]), undefined)
})

test('the 1997 Giudecca churches are not ordinary buildings', () => {
  const santEufemia = 'giudecca-building-osm-410344929'
  assert.ok(giudecca1997ChurchIds.includes(santEufemia))
  // Sant’Eufemia’s 1997 wall alone in view: no ordinary building, so no line.
  const piece = { layer: 'city-giudecca-building-walls', properties: { id: santEufemia }, colour: rendered(gradeColors.B) }
  assert.equal(uniformGrade([piece], giudecca1997ChurchIds), undefined)
})
