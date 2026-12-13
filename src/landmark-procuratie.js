import { LandmarkGeometry } from './landmark-geometry.js'
import { procuratieTodayId } from './piazza-today.js'
import { procuratie1500Id } from './san-marco-1500-landmarks.js'

export { procuratie1500Id }

/** @type {[number, number]} */
export const procuratie1500Anchor = [12.338031, 45.434306]
export const procuratie1500Bearing = -31.6

function arcade(g, count, width, foot, spring, lintel, column, depth, steps) {
  const pitch = width / count
  const radius = (pitch - column * 1.15) / 2
  for (let i = 0; i <= count; i++) {
    const x = -width / 2 + i * pitch
    g.round(x, 0, foot, column * 0.53, column * 0.43, spring - foot, 'trim', 8)
    g.box(x, 0, spring - 0.18, column * 1.15, depth, 0.18, 'trim')
  }
  for (let bay = 0; bay < count; bay++) {
    const center = -width / 2 + (bay + 0.5) * pitch
    const points = [[center - pitch / 2, lintel], [center - pitch / 2, spring]]
    for (let step = steps; step >= 0; step--) {
      const angle = Math.PI * step / steps
      points.push([center + radius * Math.cos(angle), spring + radius * Math.sin(angle)])
    }
    points.push([center + pitch / 2, spring], [center + pitch / 2, lintel])
    g.profile(points, 0, depth, 'trim')
  }
}

export function medievalProcuratie(overview = false) {
  const g = new LandmarkGeometry()
  const width = 160
  // Modern Piazza edge as a positional proxy. Local y points into the loggia.
  // Bay counts, heights and depth are schematic; the recessed wall is neutral.
  const steps = overview ? 6 : 12
  arcade(g, 34, width, 0, 2.75, 5.15, 0.62, 0.65, steps)
  g.box(0, 2.55, 5.15, width + 0.8, 5.9, 0.55, 'wall')
  arcade(g, 68, width, 5.7, 7.85, 9.3, 0.3, 0.36, steps)
  g.box(0, 0, 5.7, width + 0.3, 0.45, 0.65, 'trim')
  g.box(0, 2.65, 9.3, width + 0.3, 5.7, 0.45, 'wall')
  g.box(0, 0, 9.3, width + 0.3, 0.52, 0.45, 'trim')
  g.box(0, 5.3, 0, width, 0.6, 9.3, 'wall')
  for (let i = 0; i < 68; i++) {
    g.box((-33.5 + i) * width / 68, 0, 9.75, 0.88, 0.46, 0.65, 'trim')
  }
  return g.finish('Medieval Procuratie · north arcade and loggia')
}

// The two north-front tile edges run from 166.7 m to 11.9 m west of the
// tower in its local frame. The stock walls and their roofs stay in place.
// The face sits about a metre ahead of them, like the Ala Napoleonica relief.
function northFront(overview) {
  const g = new LandmarkGeometry()
  const width = 154
  const bays = 50
  const pitch = width / bays
  arcade(g, bays, width, 0, 3.7, 5.55, 0.54, 0.6, overview ? 6 : 12)
  g.box(0, 0.6, 0, width, 0.14, 5.55, 'ink')
  g.box(0, 0.54, 5.55, width, 1.14, 12.45)
  for (const z of [5.55, 11.55, 17.6]) g.box(0, 0.34, z, width, 1.56, 0.4, 'trim')
  for (const z of [6.9, 12.9]) {
    for (let i = 0; i < bays * 2; i++) {
      const x = (i + 0.5 - bays) * pitch / 2
      g.archedPanel(x, -0.05, z, 1.08, 3.36)
      if (!overview) g.box(x, -0.14, z - 0.18, 1.32, 0.28, 0.18, 'trim')
    }
  }
  return g.finish('Procuratie Vecchie · north arcade')
}

/** @type {ReturnType<typeof import('./city-landmarks.js').landmarkDefinitions>[number]} */
export const procuratieToday = {
  id: procuratieTodayId, coordinate: [12.337999, 45.43428], bearing: -31.6, checkExtrusions: true, build: northFront,
}
