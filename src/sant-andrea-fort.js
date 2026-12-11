// The Sant'Andrea fort in each edition, drawing only the parts each dated source shows (src/sant-andrea-fort-evidence.js).
// Plans are in local metres about the keep's centre, x east and y north: the keep and the two wings of the sea front are
// the outlines of the regional building survey (2010) and OpenStreetMap, ways 140952584, 959080482 and 959080483 (ODbL).
import { ExtrudeGeometry, Shape, Vector2 } from 'three'
import { LandmarkGeometry } from './landmark-geometry.js'
import { santAndreaFortAnchor, santAndreaFortId, santAndreaFortState } from './sant-andrea-fort-evidence.js'

/** @typedef {[number, number]} Point */
/** @type {Point[]} */
const keep = [[13.85, -1.97], [12.65, -0.72], [12.99, 0.36], [10.6, 1.42], [-1.42, 14.25], [-6.26, 16.41], [-15.99, 7.26], [-13.83, 1.97],
  [-4.84, -7.68], [-4.23, -7.09], [-1.59, -12.13], [0.1, -12.5], [1.36, -13.86], [0.11, -15.03], [2.97, -18.06], [17.76, -3.83], [14.85, -0.97]]
// The left bastion: the curved front north of the keep, then the straight runs to the north-east.
/** @type {Point[]} */
const leftWing = [[16.69, 41.88], [11.72, 9.11], [11.81, 0.88], [12.99, 0.36], [12.65, -0.72], [13.51, -1.61], [14.91, -0.1], [19.33, 14.99],
  [21.29, 25.01], [22.7, 35.72], [23.37, 45.21], [23.06, 63.77], [73.35, 112.05], [56.05, 172.07], [51.6, 167.79], [67.66, 113.81],
  [16.65, 67.07], [17.01, 55.28]]
// The right bastion: the long run south-west of the keep.
/** @type {Point[]} */
const rightWing = [[-29.5, -19.3], [-19.65, -18.17], [0.48, -13.8], [-1.59, -12.13], [-2.42, -10.82], [-9.05, -10.45], [-24.08, -12.92],
  [-41.04, -14.13], [-49.89, -14.07], [-65.34, -12.57], [-107.83, -55.8], [-106.53, -57.15], [-107.54, -58.14], [-107.91, -60.08],
  [-109.32, -61.3], [-130.8, -50.65], [-132.15, -53.9], [-110.64, -64.79], [-63.47, -18.51], [-50.03, -19.73], [-41.37, -19.95]]
// The seaward faces of the wings and the keep's face on the water.
/** @type {Point[]} */
const leftFront = [[14.91, -0.1], [19.33, 14.99], [21.29, 25.01], [22.7, 35.72], [23.37, 45.21], [23.06, 63.77], [73.35, 112.05], [56.05, 172.07]]
/** @type {Point[]} */
const rightFront = [[0.48, -13.8], [-19.65, -18.17], [-29.5, -19.3], [-41.37, -19.95], [-50.03, -19.73], [-63.47, -18.51], [-110.64, -64.79]]
/** @type {[Point, Point]} */
const gateFace = [[2.97, -18.06], [17.76, -3.83]]
/** @type {[Point, Point][]} */
const keepFaces = [gateFace, [[10.6, 1.42], [-1.42, 14.25]], [[-6.26, 16.41], [-15.99, 7.26]], [[-13.83, 1.97], [-4.84, -7.68]]]

// Heights scaled from the photograph published in 1910 (src/sant-andrea-fort-evidence.js).
const RAMPART = 4.5
const KEEP = 13

/** An outline extruded from z to z + height. @param {LandmarkGeometry} g @param {Point[]} ring */
function prism(g, ring, z, height, tone, upperTone = tone) {
  const geometry = new ExtrudeGeometry(new Shape(ring.map(([x, y]) => new Vector2(x, y))), { depth: height, bevelEnabled: false })
  g.add(geometry.translate(0, 0, z), tone, upperTone)
}

/**
 * A dark opening on the wall face from a to b, centred at fraction t along it and standing proud of both sides.
 * @param {LandmarkGeometry} g @param {Point} a @param {Point} b
 */
function opening(g, [ax, ay], [bx, by], t, base, width, height, arched) {
  const r = width / 2
  /** @type {Point[]} */
  const points = [[-r, base], [r, base]]
  if (arched) for (let i = 0; i <= 8; i++) points.push([r * Math.cos(Math.PI * i / 8), base + height - r + r * Math.sin(Math.PI * i / 8)])
  else points.push([r, base + height], [-r, base + height])
  const geometry = new ExtrudeGeometry(new Shape(points.map(([u, v]) => new Vector2(u, v))), { depth: 0.5, bevelEnabled: false })
  geometry.rotateX(Math.PI / 2).translate(0, 0.25, 0).rotateZ(Math.atan2(by - ay, bx - ax))
  g.add(geometry.translate(ax + (bx - ax) * t, ay + (by - ay) * t, 0), 'ink')
}

/** Openings every `spacing` metres along a polyline, clear of its corners. @param {LandmarkGeometry} g @param {Point[]} line */
function openingsAlong(g, line, spacing, base, width, height, arched) {
  for (let i = 1; i < line.length; i++) {
    const length = Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])
    const count = Math.floor((length - 2) / spacing)
    for (let k = 0; k < count; k++) {
      opening(g, line[i - 1], line[i], (1 + (k + 0.5) * spacing) / length, base, width, height, arched)
    }
  }
}

/** @param {string} state @param {boolean} overview */
function buildFort(state, overview) {
  const g = new LandmarkGeometry(overview)
  if (state === 'castle-tower') {
    // The fifteenth-century tower at the centre of the later keep.
    g.box(0, 0, 0, 10, 10, 15, 'brick')
    g.box(0, 0, 15, 10.4, 10.4, 0.9, 'brick')
    return g.finish('Sant’Andrea, fifteenth-century castle tower')
  }
  prism(g, keep, 0, KEEP, 'brick')
  prism(g, rightWing, 0, RAMPART, 'stone', 'undetermined')
  if (state !== 'visentini-view') prism(g, leftWing, 0, RAMPART, 'stone', 'undetermined')
  // Visentini's gate front: three arches on the water in the keep's face.
  for (const t of [0.3, 0.5, 0.7]) opening(g, ...gateFace, t, 0, 3.2, 4.6, true)
  if (state === 'visentini-view') {
    // The taller block and the round tower with its cupola above the keep, and the flagstaff.
    g.box(-7, 4, KEEP, 8, 8, 3, 'brick')
    g.round(-12.5, 6.5, KEEP, 2.8, 2.8, 5, 'brick')
    g.dome(-12.5, 6.5, KEEP + 5, 2.8, 1.6)
    g.beam([5, 0, KEEP], [5, 0, 24], 0.35, 0.35)
    return g.finish('Sant’Andrea, keep, gate front and wall in Visentini’s view, 1735–38')
  }
  if (state === 'photographed') {
    // Gun ports at water level along the sea front, and the keep's two storeys of small windows.
    for (const line of [leftFront, rightFront]) openingsAlong(g, line, 9, 0.4, 1.5, 1.5, true)
    for (const face of keepFaces) for (const base of [5.5, 9]) openingsAlong(g, face, 2.4, base, 0.9, 1.1, false)
    return g.finish('Sant’Andrea, keep and sea front as photographed')
  }
  return g.finish('Sant’Andrea, keep, gate front and the two wings of the sea front')
}

/**
 * The fort's landmark in an edition, or undefined where the area's dated input does not draw it.
 * @param {string} eraId
 * @returns {{ id: string, coordinate: [number, number], bearing: number, build: (overview: boolean) => import('three').Group } | undefined}
 */
export function santAndreaFort(eraId) {
  const state = santAndreaFortState(eraId)
  if (!state) return undefined
  return { id: santAndreaFortId, coordinate: santAndreaFortAnchor, bearing: 0, build: overview => buildFort(state, overview) }
}
