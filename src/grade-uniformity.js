// The inspector legend explains a view whose buildings all show one grade colour.
import { gradeColors } from './grade-colors.js'

const gradeByColour = new Map(Object.entries(gradeColors).map(([grade, colour]) => [colour.toLowerCase(), grade]))

/** The grade a rendered colour stands for, or '' for any other colour, such as the grey of "not applicable".
 * Takes '#rrggbb' or a MapLibre colour {r, g, b, a} with channels from 0 to 1, premultiplied by alpha. */
export function gradeOfColour(colour) {
  if (typeof colour === 'string') return gradeByColour.get(colour.toLowerCase()) ?? ''
  if (typeof colour?.r !== 'number') return ''
  const alpha = colour.a || 1
  const hex = '#' + [colour.r, colour.g, colour.b]
    .map(channel => Math.round(channel / alpha * 255).toString(16).padStart(2, '0')).join('')
  return gradeByColour.get(hex) ?? ''
}

/** The grade held by at least `share` of the graded entries, and whether every graded entry holds it.
 * Undefined when no grade prevails or nothing is graded. A lone tower in another grade leaves the
 * map one colour, so the legend still explains it. @param {string[]} grades */
export function prevailingGrade(grades, share = 0.95) {
  const graded = grades.filter(Boolean)
  const counts = new Map()
  for (const grade of graded) counts.set(grade, (counts.get(grade) ?? 0) + 1)
  const [grade, count] = [...counts].sort((a, b) => b[1] - a[1])[0] ?? []
  if (!grade || count < share * graded.length) return undefined
  return { grade, all: count === graded.length }
}
