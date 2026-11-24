import { LandmarkGeometry } from './landmark-geometry.js'
import { sanLorenzo1500 } from './san-lorenzo-evidence.js'

// The opening hierarchy is depicted. Dimensions and bilateral symmetry are schematic.
const westLanding = -9.8
const eastLanding = 9.5
const halfWidth = 2.6
const openings = [
  { x: -5.3, span: 2.5, rise: 0.94 },
  { x: 0, span: 6.2, rise: 2.35 },
  { x: 5.3, span: 2.5, rise: 0.94 },
]

function deck(x) {
  return 3.21 * (1 - x / (x < 0 ? westLanding : eastLanding))
}

function buildBridge(overview) {
  const g = new LandmarkGeometry(overview)
  const steps = overview ? 8 : 16
  const spring = 0.06
  const bed = -0.25
  // The scene draws both banks flat at z = 0. Taper the end faces into them.
  const underside = [[westLanding, 0], [-8, 0], [-7.9, bed]]
  for (const { x, span, rise } of openings) {
    underside.push([x - span / 2, bed])
    for (let i = 0; i <= steps; i++) {
      const angle = Math.PI * (1 - i / steps)
      underside.push([x + span / 2 * Math.cos(angle), spring + rise * Math.sin(angle)])
    }
    underside.push([x + span / 2, bed])
  }
  underside.push([7.9, bed], [8, 0], [eastLanding, 0])
  g.profile([...underside, [0, deck(0)]], 0, halfWidth * 2, 'brick', 'stone')
  if (!overview) {
    for (const side of [-1, 1]) {
      const face = side * halfWidth
      for (const { x, span, rise } of openings) {
        g.arch(x, face, spring, span, rise, 0.22, 0.08, 'trim', steps)
      }
      const y = side * (halfWidth - 0.19)
      for (let i = -6; i <= 6; i++) {
        const x = i * 1.5
        const z = deck(x)
        g.box(x, y, z - 0.05, 0.13, 0.2, 0.95, 'wood')
        if (i < 6) g.beam([x, y, z + 0.87], [x + 1.5, y, deck(x + 1.5) + 0.87], 0.19, 0.17, 'wood')
      }
    }
  }
  return g.finish('Ponte San Lorenzo, c. 1500')
}

/** @type {{id: string, coordinate: [number, number], bearing: number, build: (overview: boolean) => import('three').Group}} */
export const sanLorenzoBridge = {
  id: sanLorenzo1500.id,
  coordinate: [12.3443732, 45.43701275],
  bearing: -2.1,
  build: buildBridge,
}
