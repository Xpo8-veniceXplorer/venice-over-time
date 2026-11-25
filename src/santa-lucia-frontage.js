import { LandmarkGeometry } from './landmark-geometry.js'
import { santaLuciaFrontageId } from './santa-lucia-frontage-evidence.js'

// Canal-side range in Wagner & Debes, placed relative to the Scalzi church
// and the iron bridge landing. The wall line and dimensions are schematic.
export const santaLuciaFrontage = {
  id: santaLuciaFrontageId,
  coordinate: /** @type {[number, number]} */ ([12.32166, 45.44087]),
  bearing: -55,
  pickable: true,
  checkExtrusions: true,
  build: buildFrontage,
}

function buildFrontage() {
  const g = new LandmarkGeometry()
  const wallTop = 10.5
  const front = -.4
  const spring = 3.2
  const arcadeTop = 6.1
  // The seven wide entrances are visible in Bertoja's 1866 photograph.
  // Singley's oblique view also shows smaller openings at the ends.
  const bays = [
    [-29.2, 2.1], [-22.8, 4.6], [-15.2, 4.6], [-7.6, 4.6], [0, 4.6],
    [7.6, 4.6], [15.2, 4.6], [22.8, 4.6], [29.2, 2.1],
  ]

  g.box(0, 3.4, 0, 64, 1, wallTop, 'wall')
  g.box(0, 1.3, arcadeTop, 64, 4.2, wallTop - arcadeTop, 'wall')
  g.box(0, 1.3, 6, 64.6, 4.8, .25, 'trim')
  g.box(0, 1.3, wallTop - .32, 64.6, 4.8, .32, 'trim')

  let edge = -32
  for (const [x, span] of bays) {
    const radius = span / 2
    const left = x - radius
    const right = x + radius
    g.box((edge + left) / 2, 1.3, 0, left - edge, 4.2, arcadeTop, 'wall')
    g.archedPanel(x, .05, .3, span, spring + radius - .3)

    // Fill the spandrel above the arch, leaving a shallow recessed opening.
    const cap = [[left, arcadeTop], [right, arcadeTop]]
    for (let i = 0; i <= 12; i++) {
      const angle = i * Math.PI / 12
      cap.push([x + radius * Math.cos(angle), spring + radius * Math.sin(angle)])
    }
    g.profile(cap, 1.3, 4.2, 'wall')
    g.arch(x, front, spring, span, radius, .16, .3, 'trim')
    for (const side of [-1, 1]) {
      g.box(x + side * (radius + .08), front, .3, .16, .3, spring - .3, 'trim')
    }
    edge = right
  }
  g.box((edge + 32) / 2, 1.3, 0, 32 - edge, 4.2, arcadeTop, 'wall')
  g.box(0, 1.55, 0, 64, 4.7, .3, 'trim')

  for (const x of [-40, 40]) {
    g.box(x, 1.3, 0, 16, 5.4, 15, 'wall')
    g.box(x, 1.3, 6, 16, 5.8, .25, 'trim')
    g.box(x, 1.3, 14.7, 16, 5.8, .3, 'trim')
  }
  return g.finish('Santa Lucia passenger frontage')
}
