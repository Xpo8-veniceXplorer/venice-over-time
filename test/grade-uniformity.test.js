import assert from 'node:assert/strict'
import test from 'node:test'
import { gradeColors } from '../src/grade-colors.js'
import { gradeOfColour, prevailingGrade } from '../src/grade-uniformity.js'

// MapLibre reports an evaluated colour as channels from 0 to 1, premultiplied by alpha.
const rendered = (hex, a = 1) => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255 * a)
  return { r, g, b, a }
}

test('each grade colour reads back as its grade', () => {
  for (const [grade, colour] of Object.entries(gradeColors)) {
    assert.equal(gradeOfColour(colour), grade)
    assert.equal(gradeOfColour(colour.toUpperCase()), grade)
    assert.equal(gradeOfColour(rendered(colour)), grade)
    assert.equal(gradeOfColour(rendered(colour, 0.5)), grade)
  }
})

test('other colours carry no grade', () => {
  for (const colour of ['#dedcd4', '#746853', rendered('#dedcd4'), undefined, null, [1, 0, 0, 1]])
    assert.equal(gradeOfColour(colour), '')
})

test('one shared grade prevails over every graded entry', () => {
  assert.deepEqual(prevailingGrade(['C', 'C', 'C']), { grade: 'C', all: true })
  assert.deepEqual(prevailingGrade(['D', '', 'D']), { grade: 'D', all: true }, 'an ungraded colour does not break a shared grade')
})

test('a lone feature in another grade leaves the grade prevailing, but not for every entry', () => {
  // The 1500 height view near Rialto: 1529 walls at C and a tower's 3 walls at D.
  const view = [...Array(1529).fill('C'), 'D', 'D', 'D']
  assert.deepEqual(prevailingGrade(view), { grade: 'C', all: false })
  assert.deepEqual(prevailingGrade(['C', 'C', 'C', 'D'], 0.75), { grade: 'C', all: false })
})

test('mixed or missing grades have no prevailing grade', () => {
  assert.equal(prevailingGrade(['C', 'D']), undefined)
  assert.equal(prevailingGrade([...Array(90).fill('C'), ...Array(10).fill('D')]), undefined)
  assert.equal(prevailingGrade(['', '']), undefined)
  assert.equal(prevailingGrade([]), undefined)
})
