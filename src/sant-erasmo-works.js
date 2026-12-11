// The named structures of the sant-erasmo island area, each on its surveyed outline in local metres about its centre, x east
// and y north: the regional building survey (2010) and OpenStreetMap (ODbL). Their forms and grades are in
// src/sant-erasmo-works-evidence.js.
import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three'
import { LandmarkGeometry } from './landmark-geometry.js'
import { prism } from './sant-andrea-fort.js'
import { casemateId, churchId, santErasmoWorkIds, santErasmoWorkStands, tezonGrandeId, torreMassimilianaId } from './sant-erasmo-works-evidence.js'

/** @typedef {[number, number]} Point */
/** @type {Record<string, { anchor: [number, number], ring: Point[] }>} */
const outlines = {
  [tezonGrandeId]: { anchor: [12.385644, 45.456766], ring: [[14.09, -18.16], [8.43, -7.26], [51.49, 15.44], [41.19, 34.84], [-52.21, -14.05],
    [-41.89, -33.54], [1.33, -10.89], [6.86, -21.79]] },
  [torreMassimilianaId]: { anchor: [12.393143, 45.445067], ring: [[10.11, 9.14], [6.04, 12.33], [1.13, 13.84], [-1.65, 13.8], [-4.8, 13.06],
    [-7.91, 11.35], [-10.61, 8.64], [-12.93, 4.81], [-13.58, 5.03], [-14.24, 3.09], [-14.21, -1.84], [-13.39, -5.24], [-12.2, -7.5],
    [-7.27, -12.11], [-3.8, -13.41], [-0.93, -13.96], [2.86, -13.51], [7.07, -12.01], [11.5, -8.02], [12.93, -5.67], [14.25, -0.29],
    [13.25, 5.66], [10.79, 9.87]] },
  [casemateId]: { anchor: [12.426151, 45.472036], ring: [[10.83, -4.02], [11.73, -1.96], [11.58, -0.2], [9.51, 2.15], [-7.43, 7.66],
    [-9.66, 6.71], [-11.02, 4.61], [-10.72, 2.01], [-9.13, 0.24], [-4.54, -1.4], [-5.38, -5.02], [-4.31, -7.26], [-3.26, -7.89],
    [-1.12, -8.23], [0.27, -7.8], [1.54, -6.51], [2.5, -4.04], [7.16, -5.6], [9.24, -5.2]] },
  [churchId]: { anchor: [12.410376, 45.45904], ring: [[12.11, -10.39], [13.73, -7.55], [13.38, -4.7], [14.98, -3.55], [13.7, -2.03],
    [14.75, -0.96], [10.7, 3.34], [11.2, 3.77], [-3.62, 19.2], [-16.16, 7.61], [-8.25, -0.68], [-10.37, -2.66], [-8.92, -4.14],
    [-10.63, -5.88], [2.05, -18.81], [2.62, -18.23], [4.15, -19.95], [8.24, -16.15], [7.01, -14.77], [7.65, -14.2], [5.36, -11.62],
    [4.36, -12.14], [5.9, -10.54], [5.43, -10.0], [5.68, -9.75], [7.88, -11.04], [9.45, -11.33]] },
}

const pitch = Math.tan(22 * Math.PI / 180)

/**
 * Triangles as a mesh part, each turned to look away from `centre`.
 * @param {LandmarkGeometry} g @param {Vector3[][]} faces @param {Vector3} centre
 */
function triangles(g, faces, centre, tone) {
  const positions = faces.flatMap(([p, q, r]) => {
    const normal = q.clone().sub(p).cross(r.clone().sub(p))
    const outward = normal.dot(p.clone().add(q).add(r).divideScalar(3).sub(centre)) >= 0
    return (outward ? [p, q, r] : [p, r, q]).flatMap(point => point.toArray())
  })
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(new Array(positions.length / 3 * 2).fill(0), 2))
  geometry.computeVertexNormals()
  g.add(geometry, tone)
}

/**
 * A roof over a rectangle centred at (x, y) whose length runs at `angle` degrees from east: gabled, with vertical ends, or
 * hipped, with its ends sloping in. `offset` moves the ridge across the roof, as a share of its half-width.
 * @param {LandmarkGeometry} g
 */
function roof(g, x, y, length, width, z, angle, hipped, tone, offset = 0) {
  const [l, w] = [length / 2, width / 2]
  const rise = w * pitch
  const ridge = hipped ? Math.max(0, l - w) : l
  /** @type {[number, number, number][]} */
  const [a, b, c, d, e, f] = [[-l, -w, z], [l, -w, z], [l, w, z], [-l, w, z], [-ridge, offset * w, z + rise], [ridge, offset * w, z + rise]]
  const turn = angle * Math.PI / 180
  const place = ([u, v, h]) => new Vector3(x + u * Math.cos(turn) - v * Math.sin(turn), y + u * Math.sin(turn) + v * Math.cos(turn), h)
  triangles(g, [[a, b, f], [a, f, e], [c, d, e], [c, e, f], [b, c, f], [d, a, e]].map(face => face.map(place)), new Vector3(x, y, z), tone)
}

/** A roof of one pitch from every wall of an outline to an apex `rise` above it. @param {LandmarkGeometry} g @param {Point[]} ring @param {Point} apex */
function tent(g, ring, z, apex, rise, tone) {
  const [ax, ay] = apex
  const top = new Vector3(ax, ay, z + rise)
  triangles(g, ring.map(([x, y], i) => [new Vector3(x, y, z), new Vector3(...ring[(i + 1) % ring.length], z), top]), new Vector3(ax, ay, z), tone)
}

/** A band round an outline, from the ring scaled by `inner` to the ring scaled by `outer` about its centre. @param {LandmarkGeometry} g @param {Point[]} ring */
function band(g, ring, inner, outer, z, height, tone) {
  for (let i = 0; i < ring.length; i++) {
    const [p, q] = [ring[i], ring[(i + 1) % ring.length]]
    prism(g, [[p[0] * outer, p[1] * outer], [q[0] * outer, q[1] * outer], [q[0] * inner, q[1] * inner], [p[0] * inner, p[1] * inner]], z, height, tone)
  }
}

// The tones of the Torre's model: the landmark palette and, for its cover of earth and grass, which has no period material, a
// turf green.
const torreTones = { brick: 0x9d846b, stone: 0xddd0b7, undetermined: 0x9a8b7c, turf: 0x7f8a5c }
// The church's axis, from its surveyed outline: u along the nave, v across it.
const churchAxis = -46.2
/** @param {number} u @param {number} v @returns {Point} */
const church = (u, v) => {
  const turn = churchAxis * Math.PI / 180
  return [u * Math.cos(turn) - v * Math.sin(turn), u * Math.sin(turn) + v * Math.cos(turn)]
}
/** A rectangle from u0 to u1 and v0 to v1 in the church's axis. @returns {Point[]} */
const churchRectangle = (u0, u1, v0, v1) => [church(u0, v0), church(u1, v0), church(u1, v1), church(u0, v1)]

/** @param {string} id @param {boolean} overview */
function build(id, overview) {
  const g = new LandmarkGeometry(overview)
  const { ring } = outlines[id]
  if (id === tezonGrandeId) {
    // The hall, about 105 by 22 m along 27.7°, under a gable; the annex on its south side keeps the eaves.
    prism(g, ring, 0, 7, 'undetermined')
    roof(g, -0.355, 0.6725, 105.4, 22.05, 7, 27.7, false, 'roof')
    return g.finish('Lazzaretto Nuovo, Tezon Grande')
  }
  if (id === torreMassimilianaId) {
    // A two-storey drum of brick and Istrian stone, its rampant barrel vaults under a cover of earth and grass within a low
    // earth bank, with a stone band at the platform and the stair turret, under its small dome, where the outline bulges west.
    prism(g, ring, 0, 9, 'brick', 'turf')
    band(g, ring, 1, 1.012, 8.4, 0.6, 'stone')
    band(g, ring, 0.943, 1, 9, 0.8, 'turf')
    g.round(-12.5, 3.9, 0, 1.5, 1.5, 11, 'brick')
    g.dome(-12.5, 3.9, 11, 1.5, 1, 'undetermined')
    return g.finish('Sant’Erasmo, Torre Massimiliana', torreTones)
  }
  if (id === casemateId) {
    // One storey under a pavilion roof in coppi whose pitches run from every wall, lobes included, to one apex 2 m above.
    prism(g, ring, 0, 4, 'brick')
    tent(g, ring, 4, [0.2, 1.15], 2, 'roof')
    return g.finish('Punta Vela, casemate of the Ridotto Nuovo')
  }
  // The church: the nave, 27.2 by 16.4 m on the outline's main body, to 9 m eaves under two joined pitches; the south-east
  // side body, 18 by 5.1 m, under two staggered pitches whose ridge stands towards the nave; the apse at the side body's height.
  prism(g, ring, 0, 4.5, 'wall')
  prism(g, churchRectangle(-16.3, 10.9, -6.4, 10), 4.5, 4.5, 'wall')
  roof(g, ...church(-2.7, 1.8), 27.2, 16.4, 9, churchAxis, false, 'roof')
  roof(g, ...church(5.9, -8.95), 18, 5.1, 4.5, churchAxis, false, 'roof', 0.5)
  return g.finish('Sant’Erasmo, parish church of 1928–29')
}

/**
 * The structures an edition draws, as landmark definitions (src/city-landmarks.js).
 * @param {string} eraId
 * @returns {{ id: string, coordinate: [number, number], bearing: number, build: (overview: boolean) => import('three').Group }[]}
 */
export function santErasmoWorks(eraId) {
  return santErasmoWorkIds.filter(id => santErasmoWorkStands(eraId, id))
    .map(id => ({ id, coordinate: outlines[id].anchor, bearing: 0, build: overview => build(id, overview) }))
}
