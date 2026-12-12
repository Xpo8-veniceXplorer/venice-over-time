import { LandmarkGeometry } from './landmark-geometry.js'
import { clockTower1500Id } from './san-marco-1500-landmarks.js'
import { clockTowerTodayId } from './piazza-today.js'

// The front strip stops on either side of the open passage. Its asymmetrical
// ends meet the two neighbouring walls in the Today tiles.
function clockWings(g, steps) {
  for (const [left, right] of [[-11.9, -3.1], [3.1, 10.7]]) {
    const width = right - left
    const x = (left + right) / 2
    g.box(x, -3, 0, width, 2.5, 14)
    for (const z of [5.7, 9.9, 13.7]) g.box(x, -3.1, z, width, 2.85, 0.3, 'trim')
    for (const side of [-1, 1]) {
      const bay = x + side * width / 4
      const span = width / 2 - 0.85
      g.archedPanel(bay, -4.28, 0, span, 3.4 + span / 2)
      g.arch(bay, -4.42, 3.4, span, span / 2, 0.18, 0.18, 'trim', steps)
      for (const z of [6.55, 10.65]) g.archedPanel(bay, -4.28, z, 1.35, 2.55)
    }
  }
}

function centralClockTower(overview, today = false) {
  // Keep the arch, dial and terrace legible at both city detail levels.
  const g = new LandmarkGeometry()
  const steps = overview ? 8 : 16
  const width = 6.2
  const depth = 9
  const spring = 5.4
  const radius = 1.65
  const opening = [[-width / 2, 0], [-radius, 0]]
  for (let i = 0; i <= steps; i++) {
    const angle = Math.PI * (1 - i / steps)
    opening.push([radius * Math.cos(angle), spring + radius * Math.sin(angle)])
  }
  opening.push([radius, 0], [width / 2, 0], [width / 2, 8.2], [-width / 2, 8.2])
  g.profile(opening, 0, depth)
  g.arch(0, -depth / 2, spring, 2 * radius, radius, 0.24, 0.22, 'trim', steps)

  // MUVE describes four orders, ending in the terrace. The tier levels
  // and the 24 m overall height are schematic.
  for (const [base, top, span, length] of [[8.2, 13.6, 6.05, 8.8], [13.6, 17.6, 5.7, 8.5], [17.6, 21.2, 5.4, 8.2]]) {
    g.box(0, 0, base, span, length, top - base)
    g.box(0, 0, base, span + 0.35, length + 0.35, 0.32, 'trim')
  }
  // The Piazza dial represents the astronomical face without fixing its
  // positions, inscriptions or the geometry of the original planetary rings.
  const dialSegments = overview ? 12 : 32
  const dial = /** @type {const} */ ([[2.05, -4.43, 'trim'], [1.87, -4.52, 'dial-blue'], [1.41, -4.59, 'gilt'], [1.32, -4.65, 'dial-blue']])
  for (const [r, y, tone] of dial) {
    const circle = Array.from({ length: dialSegments }, (_, i) => {
      const angle = i * 2 * Math.PI / dialSegments
      return [r * Math.cos(angle), 11 + r * Math.sin(angle)]
    })
    g.profile(circle, y, 0.12, tone)
  }
  g.archedPanel(0, -4.29, 14.25, 1.65, 2.7)

  // MUVE records the nineteenth-century raising of the bell and strikers.
  // The elevation above the parapet is illustrative.
  const lift = today ? 1.8 : 0
  if (today) {
    clockWings(g, steps)
    g.box(0, 0, 21.6, 4, 2.6, lift, 'trim')
    g.box(0, -4.14, 18.2, 4.6, 0.16, 2.5, 'dial-blue')
    for (const side of [-1, 1]) g.box(side * 1.8, -4.3, 14.8, 1.1, 0.2, 1.4, 'ink')
  }
  g.box(0, 0, 21.2, 5.8, 8.6, 0.4, 'trim')
  for (const side of [-1, 1]) {
    g.box(side * 2.73, 0, 21.6, 0.28, 8.25, 0.65)
    g.box(0, side * 4.0, 21.6, 5.5, 0.25, 0.65)
    // Schematic silhouettes of the two documented bronze bell strikers.
    const x = side * 1.43
    g.box(x, 0, 21.6 + lift, 0.66, 0.6, 0.85, 'bronze')
    g.box(x, 0, 22.45 + lift, 0.74, 0.55, 1.05, 'bronze')
    g.round(x, 0, 23.5 + lift, 0.27, 0.2, 0.5, 'bronze', 8)
    g.beam([x, 0, 23.1 + lift], [x - side * 0.68, 0, 23.5 + lift], 0.2, 0.2, 'bronze')
  }
  g.round(0, 0, 22.08 + lift, 0.72, 0.38, 1.33, 'bronze', steps)
  return g.finish(today ? 'Clock Tower · Piazza front' : 'Clock Tower, central body')
}

/** @type {{id: string, coordinate: [number, number], bearing: number, build: (overview: boolean) => import('three').Group}} */
export const clockTower1500 = {
  id: clockTower1500Id,
  coordinate: [12.338939, 45.43474],
  bearing: -31.6,
  build: centralClockTower,
}

export const clockTowerToday = {
  ...clockTower1500,
  id: clockTowerTodayId,
  checkExtrusions: true,
  build: overview => centralClockTower(overview, true),
}
