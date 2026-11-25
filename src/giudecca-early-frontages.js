import { ExtrudeGeometry, Path, Shape } from 'three'
import data from '../data/giudecca-early-frontages.json' with { type: 'json' }
import { LandmarkGeometry } from './landmark-geometry.js'

/** @typedef {import('./period-materials.js').Appearance} Appearance */
/** @typedef {{ edition: string, title: { en: string, it: string }, scope: { en: string, it: string },
 * appearance: Pick<Appearance, 'wall' | 'colour' | 'facade'> }} Frontage */

export const giudeccaEarlyFrontageSources = data.sources
const frontages = /** @type {Record<string, Frontage>} */ (/** @type {unknown} */ (data.frontages))

export function giudeccaEarlyFrontage(eraId, id) {
  const record = Object.hasOwn(frontages, id) ? frontages[id] : undefined
  return record?.edition === eraId ? record : undefined
}

function opening(x, bottom, width, shoulder) {
  const arch = new Path()
  const radius = width / 2
  arch.moveTo(x - radius, bottom)
  arch.lineTo(x - radius, shoulder)
  arch.absarc(x, shoulder, radius, Math.PI, 0, true)
  arch.lineTo(x + radius, bottom)
  arch.closePath()
  return arch
}

/** @param {LandmarkGeometry} g @param {Path[]} holes */
function facingPanel(g, width, bottom, top, y, depth, holes) {
  const face = new Shape()
  face.moveTo(-width / 2, bottom)
  face.lineTo(width / 2, bottom)
  face.lineTo(width / 2, top)
  face.lineTo(-width / 2, top)
  face.closePath()
  face.holes = holes
  // Extrusion extends inward from local +Y.
  g.add(new ExtrudeGeometry(face, { depth, bevelEnabled: false, curveSegments: 8 })
    .rotateX(Math.PI / 2).translate(0, y, 0), 'facade')
}

function bellTower(overview) {
  const g = new LandmarkGeometry(overview)
  // The present footprint controls the anchor. The backing closes the
  // tower, with detail confined to the face visible from the woodcut viewpoint.
  g.box(0, -0.18, 0, 4, 3.94, 17.4, 'undetermined')
  facingPanel(g, 4, 0, 17.4, 2.15, 0.36, [-0.76, 0.76].flatMap(x => [
    opening(x, 5.35, 0.64, 12.3),
    opening(x, 13.5, 0.98, 15.45),
  ]))
  g.box(0, 1.795, 13.45, 3.01, 0.04, 2.6, 'ink')
  g.box(0, 2.08, 17.05, 4.18, 0.24, 0.28, 'facade')
  g.box(0, 0, 17.4, 4.13, 4.39, 0.32, 'undetermined')
  g.round(0, 0, 17.72, 1.73, 0.06, 7.2, 'undetermined', 12)
  return g.finish('Sant’Eufemia bell tower in the 1500 woodcut')
}

/** @type {{id: string, coordinate: [number, number], bearing: number, checkExtrusions: boolean, build: (overview: boolean) => import('three').Group}} */
export const eufemiaBellTower1500 = {
  id: 'sant-eufemia-bell-tower',
  coordinate: [12.3238051, 45.4269166],
  bearing: 201,
  checkExtrusions: true,
  build: bellTower,
}

/** @param {LandmarkGeometry} g */
export function redentoreEntranceDetails(g) {
  const facing = 'facade'
  facingPanel(g, 16.25, 1.6, 22.35, 36.615, 1.23, [
    opening(0, 2.15, 4.9, 9.35),
    ...[-5.05, 5.05].map(x => opening(x, 4.22, 1.42, 6.86)),
  ])
  g.archedPanel(0, 36.29, 2.15, 4.9, 9.65)
  g.gable(0, 37.03, 12.47, 5.92, 0.64, 1.58, facing)
  g.box(0, 37.03, 12.12, 6.14, 0.75, 0.42, facing)
  for (const x of [-2.64, 2.64]) g.box(x, 36.94, 2.16, 0.36, 0.55, 9.96, facing)
  g.arch(0, 36.89, 9.35, 4.9, 2.45, 0.24, 0.5, facing)

  for (const x of [-5.05, 5.05]) {
    g.archedPanel(x, 36.29, 4.22, 1.42, 3.35)
    for (const dx of [-0.84, 0.84]) g.box(x + dx, 36.88, 4.18, 0.26, 0.44, 3.16, facing)
    g.arch(x, 36.88, 7.01, 1.42, 0.68, 0.24, 0.42, facing)
    g.box(x, 36.92, 4.03, 2.02, 0.49, 0.21, facing)
    g.box(x, 36.96, 7.77, 2.07, 0.57, 0.22, facing)
    g.arch(x, 36.96, 7.94, 1.79, 0.34, 0.17, 0.45, facing)
  }
}
