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
 * A roof over a rectangle centred at (x, y) whose length runs at `angle` degrees from east: gabled, with vertical ends, or
 * hipped, with its ends sloping in.
 * @param {LandmarkGeometry} g
 */
function roof(g, x, y, length, width, z, angle, hipped, tone) {
  const [l, w] = [length / 2, width / 2]
  const rise = w * pitch
  const ridge = hipped ? Math.max(0, l - w) : l
  /** @type {[number, number, number][]} */
  const [a, b, c, d, e, f] = [[-l, -w, z], [l, -w, z], [l, w, z], [-l, w, z], [-ridge, 0, z + rise], [ridge, 0, z + rise]]
  const faces = [[a, b, f], [a, f, e], [c, d, e], [c, e, f], [b, c, f], [d, a, e]]
  const turn = angle * Math.PI / 180
  const place = ([u, v, h]) => new Vector3(x + u * Math.cos(turn) - v * Math.sin(turn), y + u * Math.sin(turn) + v * Math.cos(turn), h)
  const centre = new Vector3(x, y, z)
  const positions = faces.flatMap(face => {
    const [p, q, r] = face.map(place)
    const normal = q.clone().sub(p).cross(r.clone().sub(p))
    // Each face looks away from the roof's centre.
    const outward = normal.dot(p.clone().add(q).add(r).divideScalar(3).sub(centre)) >= 0
    return (outward ? [p, q, r] : [p, r, q]).flatMap(point => point.toArray())
  })
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(new Array(positions.length / 3 * 2).fill(0), 2))
  geometry.computeVertexNormals()
  g.add(geometry, tone)
}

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
    // A two-storey drum, its flat gun platform behind a parapet 0.8 m thick.
    prism(g, ring, 0, 9, 'undetermined')
    const inner = ring.map(([x, y]) => /** @type {Point} */ ([x * 0.943, y * 0.943]))
    for (let i = 0; i < ring.length; i++) {
      const j = (i + 1) % ring.length
      prism(g, [ring[i], ring[j], inner[j], inner[i]], 9, 1.2, 'undetermined')
    }
    return g.finish('Sant’Erasmo, Torre Massimiliana')
  }
  if (id === casemateId) {
    // One storey under a pavilion roof in coppi over the casemate's main bar, 17 by 7.5 m between its east and west lobes.
    prism(g, ring, 0, 4, 'brick')
    roof(g, 0, 1, 17, 7.5, 4, -20, true, 'roof')
    return g.finish('Punta Vela, casemate of the Ridotto Nuovo')
  }
  // The church: the porticoes and apse at 5 m and the nave, 12 by 28 m along its axis, to 11 m under a two-pitch roof.
  prism(g, ring, 0, 5, 'undetermined')
  const turn = -46.2 * Math.PI / 180
  const [x, y, l, w] = [-0.14, -0.61, 14, 6]
  /** @type {Point[]} */
  const nave = [[-l, -w], [l, -w], [l, w], [-l, w]].map(([u, v]) => [x + u * Math.cos(turn) - v * Math.sin(turn), y + u * Math.sin(turn) + v * Math.cos(turn)])
  prism(g, nave, 5, 6, 'undetermined')
  roof(g, x, y, 28, 12, 11, -46.2, false, 'roof')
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
