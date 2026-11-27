import { ExtrudeGeometry, Path, Shape } from 'three'
import { LandmarkGeometry } from './landmark-geometry.js'
import { frari1913Edition, frari1913Id } from './frari-1913-evidence.js'

export { frari1913Edition, frari1913Id }

const width = 9.40
const depth = 9.06
const shaft = 50.45
const terrace = 56.60

/** @template {Path} T @param {T} path @returns {T} */
function arch(path, x, base, radius, spring) {
  path.moveTo(x - radius, base)
  path.lineTo(x + radius, base)
  path.lineTo(x + radius, spring)
  path.absarc(x, spring, radius, 0, Math.PI, false)
  path.closePath()
  return path
}

function wall(length, base, top, x = 0) {
  const shape = new Shape()
  shape.moveTo(x - length / 2, base)
  shape.lineTo(x + length / 2, base)
  shape.lineTo(x + length / 2, top)
  shape.lineTo(x - length / 2, top)
  shape.closePath()
  return shape
}

function buildFrari(overview) {
  // Keep the principal openings and the slender finial at the usual city zoom.
  const g = new LandmarkGeometry()
  const recess = 0.27
  const belfrySill = shaft + 0.37
  const cornice = terrace - 0.68
  const panel = (shape, edge, turn, thickness, tone) => {
    const geometry = new ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false, curveSegments: 6 })
    g.add(geometry.rotateX(Math.PI / 2).translate(0, edge, 0).rotateZ(turn), tone)
  }
  g.box(0, 0, 0, width - recess * 2 + 0.02, depth - recess * 2 + 0.02, shaft, 'recess')
  g.box(0, 0, shaft, width, depth, belfrySill - shaft, 'trim')
  g.box(0, 0, cornice, width + 0.21, depth + 0.21, 0.28, 'brick')
  g.box(0, 0, cornice + 0.28, width + 0.36, depth + 0.36, 0.40, 'trim')

  for (let face = 0; face < 4; face++) {
    const turn = face * Math.PI / 2
    const [length, edge] = face % 2 ? [depth, width / 2] : [width, depth / 2]
    const shaftFace = wall(length, 0, shaft)
    for (const [base, spring] of [[2.4, 16.3], [20.2, 32.6], [36.6, 46.6]]) {
      for (const x of [-1.62, 1.62]) shaftFace.holes.push(arch(new Path(), x, base, 1.24, spring))
    }
    panel(shaftFace, edge, turn, recess, 'brick')

    const belfryFace = wall(length, shaft, cornice)
    for (const x of [-2.02, 0, 2.02]) {
      belfryFace.holes.push(arch(new Path(), x, belfrySill, 0.84, 53.59))
      const rim = arch(new Shape(), x, belfrySill - 0.10, 0.98, 53.59)
      rim.holes.push(arch(new Path(), x, belfrySill, 0.84, 53.59))
      panel(rim, edge + 0.035, turn, 0.11, 'trim')
    }
    panel(belfryFace, edge, turn, 0.64, 'brick')

    const railEdge = edge - 0.11
    const railLength = length - 0.22
    panel(wall(railLength + 0.22, terrace, terrace + 0.18), railEdge + 0.14, turn, 0.28, 'trim')
    panel(wall(railLength + 0.22, terrace + 0.84, terrace + 1), railEdge + 0.14, turn, 0.28, 'trim')
    const divisions = overview ? 9 : 15
    for (let i = 0; i < divisions; i++) {
      const x = railLength * (i / divisions - 0.5)
      const half = i === 0 ? 0.16 : overview ? 0.12 : 0.083
      const baluster = wall(2 * half, terrace + 0.18, terrace + 0.84, x)
      panel(baluster, railEdge + half, turn, 2 * half, 'trim')
    }
  }
  for (const z of [19.2, 35.6]) g.box(0, 0, z - 0.13, width + 0.08, depth + 0.08, 0.26, 'trim')

  const octagon = Math.PI / 8
  g.round(0, 0, terrace, 4.05, 4.05, 5.1, 'brick', 8, octagon)
  g.round(0, 0, 61.7, 4.08, 4.65, 0.3, 'brick', 8, octagon)
  g.round(0, 0, 62, 4.65, 1.27, 2.0, 'covering', 8, octagon)
  g.round(0, 0, 64, 1.27, 0.28, 1.6, 'covering', 8, octagon)
  g.round(0, 0, 65.6, 0.27, 0.13, 1.15, 'finial', 8)
  g.box(0, 0, 66.75, 0.24, 0.24, 2.85, 'finial')
  g.box(0, 0, 68.35, 1.42, 0.18, 0.17, 'finial')
  return g.finish('Frari campanile', {
    brick: '#9d846b', trim: '#eee0c5', recess: '#8b6f5d', covering: '#70635b', finial: '#514843',
  })
}

/** @type {ReturnType<typeof import('./city-landmarks.js').landmarkDefinitions>[number]} */
export const frari1913Landmark = {
  id: frari1913Id, coordinate: [12.32644375, 45.4366691], bearing: -40.94,
  checkExtrusions: true, build: buildFrari,
}
