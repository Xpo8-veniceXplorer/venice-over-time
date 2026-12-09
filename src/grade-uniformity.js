// The inspector legend explains a view whose ordinary buildings all show one grade colour.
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

/** The layers that draw ordinary buildings: the city's walls and the 1997 Giudecca buildings,
 * and the medieval houses in 3D and in plan. A view queries those it has. */
export const ordinaryBuildingLayers = ['city-buildings', 'city-giudecca-building-walls', 'city-giudecca-building',
  'early-block-volume', 'early-block-footprint']

/** The ordinary building a rendered piece belongs to, or '' for a landmark part, a landmark's anchor wall,
 * a wall with a record of its own or one of the 1997 Giudecca churches, which the caller lists with them. */
function ordinaryId({ layer, properties }, recorded) {
  if (layer.startsWith('early-block')) return properties.kind === 'roof-unit' ? properties.id : ''
  if (layer !== 'city-buildings') return recorded.has(properties.id) ? '' : properties.id
  return properties.landmark_anchor || recorded.has(properties.building_id) ? '' : properties.building_id
}

/** The grade held by at least `share` of the ordinary buildings in view, and whether every one holds it.
 * MapLibre returns a piece of a building for each tile and part it spans, so each building counts once,
 * and holds a grade only when all its pieces show it. A building in no grade colour counts against the share.
 * Undefined when no grade prevails or no ordinary building is in view. A lone tower in another grade leaves
 * the map one colour, so the legend still explains it.
 * @param {{layer: string, properties: Record<string, any>, colour: unknown}[]} pieces
 * @param {string[]} recorded ids of the edition's walls with a record of their own, and of the Giudecca churches */
export function uniformGrade(pieces, recorded = [], share = 0.95) {
  const skip = new Set(recorded)
  const buildings = new Map()
  for (const piece of pieces) {
    const id = ordinaryId(piece, skip)
    if (!id) continue
    const grade = gradeOfColour(piece.colour)
    buildings.set(id, buildings.has(id) && buildings.get(id) !== grade ? '' : grade)
  }
  const counts = new Map()
  for (const grade of buildings.values()) if (grade) counts.set(grade, (counts.get(grade) ?? 0) + 1)
  const [grade, count] = [...counts].sort((a, b) => b[1] - a[1])[0] ?? []
  if (!grade || count < share * buildings.size) return undefined
  return { grade, all: count === buildings.size }
}
