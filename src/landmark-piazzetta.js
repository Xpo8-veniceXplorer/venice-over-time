import { LandmarkGeometry, palette } from './landmark-geometry.js'

// The columns of San Marco and San Todaro on the Piazzetta, in metres from the midpoint between them (east, north).
// OpenStreetMap places the lion's column, on the palace side, 21 m east-north-east of San Todaro's.
const columns = [
  { x: 9.85, y: 3.56, shaft: 'shaft-grey', figure: 'lion' },
  { x: -9.85, y: -3.56, shaft: 'shaft-red', figure: 'theodore' },
]
// Display colours of the Troad stone of San Marco's shaft and the red Egyptian stone of San Todaro's, and the marble
// of the saint. No cited source gives their colours, so they are illustrative.
const columnColours = { ...palette, 'shaft-grey': 0x8f8e88, 'shaft-red': 0x9a675b, statue: 0xd9d1c2 }

function column(g, { x, y, shaft, figure }) {
  // Stepped Istrian stone base, the monolithic shaft, the capital and the figure on its plinth.
  for (const [width, base] of [[4.4, 0], [3.6, 0.4], [2.8, 0.8]]) g.box(x, y, base, width, width, 0.4, 'stone')
  g.box(x, y, 1.2, 1.7, 1.7, 1.2, 'stone')
  g.round(x, y, 2.4, 0.62, 0.55, 10.0, shaft, 16)
  g.box(x, y, 12.4, 1.5, 1.5, 1.1, 'trim')
  g.box(x, y, 13.5, 1.7, 1.7, 0.45, 'trim')
  if (figure === 'lion') {
    // The winged lion faces east (local +x).
    g.box(x, y, 14.0, 2.6, 0.9, 0.5, 'bronze')
    g.box(x + 0.1, y, 14.5, 2.4, 0.95, 0.7, 'bronze')
    g.box(x + 1.35, y, 14.9, 0.9, 0.85, 0.95, 'bronze')
    for (const side of [-1, 1]) g.beam([x - 0.2, y + side * 0.45, 15.1], [x - 1.1, y + side * 0.9, 16.6], 0.9, 0.12, 'bronze')
  } else {
    // Saint Theodore stands on the dragon with his spear.
    g.box(x, y, 14.0, 1.6, 0.7, 0.45, 'statue')
    g.box(x, y, 14.45, 0.75, 0.55, 1.8, 'statue')
    g.box(x, y, 16.25, 0.4, 0.4, 0.45, 'statue')
    g.beam([x + 0.5, y, 14.3], [x + 0.5, y, 17.4], 0.08, 0.08, 'statue')
  }
}

/** Both columns, from the midpoint between them. @param {boolean} overview */
export function piazzettaColumns(overview = false) {
  const g = new LandmarkGeometry(overview)
  for (const item of columns) column(g, item)
  return g.finish('Columns of San Marco and San Todaro', columnColours)
}

// The Loggetta stands against the east face of the Campanile, in the tower's frame: x runs east from the tower's
// centre and its east face is at 5.9 m. OpenStreetMap maps it 14.6 m wide with its podium reaching 15.6 m.
const back = 5.9
const face = 11.3
const left = -7.6
const right = 7.0
const middle = (left + right) / 2
const width = right - left
const order = 6.6

/** @param {number} year @param {boolean} overview */
export function loggetta(year, overview = false) {
  const g = new LandmarkGeometry(overview)
  const steps = overview ? 6 : 12
  // Until the rebuilding of 1912 the side walls were brick; since then they are faced with marble.
  const sides = year >= 1912 ? 'stone' : 'brick'
  g.box((back + face) / 2, middle, 0, face - back, width - 0.4, order, sides)
  g.box(face - 0.4, middle, 0, 0.8, width, order, 'stone')
  // Attic with its reliefs, and the crowning balustrade.
  g.box((back + face) / 2 + 0.15, middle, order, face - back + 0.3, width, 2.3, 'trim')
  g.box((back + face) / 2 + 0.15, middle, order + 2.3, face - back + 0.3, width, 0.7, 'stone')
  const pitch = width / 3
  for (let bay = 0; bay < 3; bay++) {
    const y = left + (bay + 0.5) * pitch
    // Three open arches; in 1663 the side arches became portals.
    const half = 1.15
    const spring = 4.2
    const arch = [[y - half, 0], [y + half, 0], ...Array.from({ length: steps + 1 }, (_, i) => {
      const angle = Math.PI * i / steps
      return [y + half * Math.cos(angle), spring + half * Math.sin(angle)]
    })]
    if (bay === 1 || year < 1663) g.profile(arch, -(face + 0.05), 0.12, 'ink', 'ink', Math.PI / 2)
    else {
      g.profile(arch, -(face + 0.02), 0.06, 'trim', 'trim', Math.PI / 2)
      g.box(face + 0.06, y, 0, 0.08, 1.6, 3.2, 'ink')
    }
  }
  // Paired composite columns on pedestals between the bays, with a bronze statue in a niche between each pair.
  for (let pier = 0; pier <= 3; pier++) {
    const y = left + pier * pitch + (pier === 0 ? 0.7 : pier === 3 ? -0.7 : 0)
    g.box(face + 0.45, y, 0, 0.8, 1.9, 1.0, 'stone')
    for (const side of [-1, 1]) g.round(face + 0.45, y + side * 0.6, 1.0, 0.27, 0.24, 4.6, 'trim', 10)
    if (!overview) g.box(face + 0.06, y, 2.0, 0.08, 0.6, 2.6, 'bronze')
  }
  g.box(face + 0.4, middle, 5.6, 0.9, width, 1.0, 'trim')
  // The balustraded podium of 1663, closed from 1735–37 by Antonio Gai's bronze gate.
  if (year < 1663) return g.finish('Loggetta')
  g.box((face + 15.6) / 2, middle, 0, 15.6 - face, width - 1.2, 1.0, 'stone')
  for (const [from, to] of [[left + 0.6, middle - 0.9], [middle + 0.9, right - 0.6]]) {
    g.box(15.45, (from + to) / 2, 1.0, 0.3, to - from, 0.95, 'trim')
  }
  for (const y of [left + 0.75, right - 0.75]) g.box((face + 15.6) / 2, y, 1.0, 15.6 - face, 0.3, 0.95, 'trim')
  if (year >= 1737) g.box(15.45, middle, 1.0, 0.12, 1.8, 1.4, 'bronze')
  return g.finish(year >= 1912 ? 'Loggetta, rebuilt in 1912' : 'Loggetta')
}
