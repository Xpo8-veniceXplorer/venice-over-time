// Low meshes for the period boats: a hull drawn from its gunwale outline, with its deckhouses, masts and yards
// (sails furled, as every boat is moored or at anchor) and funnels. Sizes come from the type's record in
// research/data/boats/<edition>.json. Model space is metres: x runs from the stern to the bow, y across to port,
// z up from the waterline.
import { BufferGeometry, Color, Float32BufferAttribute } from 'three'

/** @typedef {'flat' | 'gondola' | 'round' | 'galley' | 'ship'} Hull */
/**
 * @typedef {object} BoatForm
 * @property {Hull} hull
 * @property {number} lengthM
 * @property {number} beamM
 * @property {number} freeboardM
 * @property {number} [bowRiseM]
 * @property {number} [sternRiseM]
 * @property {{from: number, to: number, widthShare: number, heightM: number, colour: string}[]} [deckhouses]
 * @property {{at: number, heightM: number, rig: 'lateen' | 'square' | 'lug' | 'pole', yardM?: number}[]} [masts]
 * @property {{at: number, heightM: number, diameterM: number, colour: string}[]} [funnels]
 * @property {{hull: string, rig?: string}} colours
 */

// How each hull narrows towards its ends: the share of the beam left at the stern and the bow, and the share of
// the length over which each end narrows. Open hulls show a floor inside; decked hulls a deck at the gunwale.
const hulls = {
  flat: { stern: [0.75, 0.08], bow: [0.55, 0.15], open: true },
  gondola: { stern: [0, 0.45], bow: [0, 0.45], open: true },
  round: { stern: [0.55, 0.25], bow: [0.1, 0.35], open: false },
  galley: { stern: [0.35, 0.15], bow: [0.05, 0.2], open: false },
  ship: { stern: [0.6, 0.15], bow: [0, 0.3], open: false },
}
const stations = 14

/** The half-beam share at `t`, from the stern (0) to the bow (1). @param {Hull} hull @param {number} t */
export function beamShare(hull, t) {
  const { stern: [sternShare, sternRun], bow: [bowShare, bowRun] } = hulls[hull]
  const ease = (/** @type {number} */ u) => 1 - (1 - Math.min(1, Math.max(0, u))) ** 2
  if (t < sternRun) return sternShare + (1 - sternShare) * ease(t / sternRun)
  if (t > 1 - bowRun) return bowShare + (1 - bowShare) * ease((1 - t) / bowRun)
  return 1
}

/** The gunwale's height above the water at `t`, raised towards a rising bow or stern. @param {BoatForm} form @param {number} t */
export function gunwaleHeight(form, t) {
  const bow = Math.max(0, (t - 0.8) / 0.2) ** 2 * (form.bowRiseM ?? 0)
  const stern = Math.max(0, (0.2 - t) / 0.2) ** 2 * (form.sternRiseM ?? 0)
  return form.freeboardM + bow + stern
}

/**
 * The boat's triangles in metres, with a colour for each vertex.
 * @param {BoatForm} form
 * @returns {{positions: number[], colours: number[]}}
 */
export function boatTriangles(form) {
  const { hull, lengthM: length, beamM: beam, freeboardM: freeboard } = form
  const positions = []
  const colours = []
  const rgb = (/** @type {string} */ hex) => new Color(hex).toArray()
  const hullColour = rgb(form.colours.hull)
  const inside = new Color(form.colours.hull).multiplyScalar(0.7).toArray()
  const deck = new Color(form.colours.hull).lerp(new Color('#b9a582'), 0.45).toArray()
  const rig = rgb(form.colours.rig ?? '#3b3029')
  /** @param {number[][]} corners @param {number[]} colour */
  const face = (corners, colour) => {
    for (let k = 1; k < corners.length - 1; k++) {
      for (const point of [corners[0], corners[k], corners[k + 1]]) {
        positions.push(...point)
        colours.push(...colour)
      }
    }
  }
  const x = (/** @type {number} */ t) => (t - 0.5) * length
  const ts = Array.from({ length: stations + 1 }, (_, i) => i / stations)
  const half = ts.map(t => beamShare(hull, t) * beam / 2)
  const top = ts.map(t => gunwaleHeight(form, t))
  // The sides narrow a little to the waterline, as a hull flares out above it.
  const { open } = hulls[hull]
  const floor = freeboard * 0.35
  for (let i = 0; i < stations; i++) {
    const [a, b] = [i, i + 1]
    for (const side of [1, -1]) {
      const rim = (/** @type {number} */ j) => [x(ts[j]), side * half[j], top[j]]
      const water = (/** @type {number} */ j) => [x(ts[j]), side * half[j] * 0.85, 0]
      const corners = [water(a), water(b), rim(b), rim(a)]
      face(side > 0 ? corners.toReversed() : corners, hullColour)
      if (open) {
        const bottom = (/** @type {number} */ j) => [x(ts[j]), side * half[j] * 0.8, floor]
        const lining = [rim(a), rim(b), bottom(b), bottom(a)]
        face(side > 0 ? lining.toReversed() : lining, inside)
      }
    }
    if (open) face([[x(ts[a]), -half[a] * 0.8, floor], [x(ts[b]), -half[b] * 0.8, floor], [x(ts[b]), half[b] * 0.8, floor], [x(ts[a]), half[a] * 0.8, floor]], inside)
    else face([[x(ts[a]), -half[a], top[a]], [x(ts[b]), -half[b], top[b]], [x(ts[b]), half[b], top[b]], [x(ts[a]), half[a], top[a]]], deck)
  }
  // A blunt end is closed by a transom.
  for (const [j, sign] of [[0, -1], [stations, 1]]) {
    if (half[j] <= 0) continue
    const transom = [[x(ts[j]), -half[j] * 0.85, 0], [x(ts[j]), half[j] * 0.85, 0], [x(ts[j]), half[j], top[j]], [x(ts[j]), -half[j], top[j]]]
    face(sign > 0 ? transom : transom.toReversed(), hullColour)
  }

  const deckAt = (/** @type {number} */ t) => open ? floor : gunwaleHeight(form, t)
  for (const house of form.deckhouses ?? []) {
    const span = ts.filter(t => t >= house.from && t <= house.to)
    const narrowest = Math.min(...[house.from, house.to, ...span].map(t => beamShare(hull, t)))
    const width = Math.max(0.2, narrowest * beam * house.widthShare)
    const base = Math.max(deckAt(house.from), deckAt(house.to))
    box([x(house.from), -width / 2, base], [x(house.to), width / 2, base + house.heightM], rgb(house.colour), face)
  }
  for (const mast of form.masts ?? []) {
    const foot = [x(mast.at), 0, deckAt(mast.at)]
    const size = Math.max(0.12, mast.heightM * 0.012)
    spar(foot, [foot[0], 0, mast.heightM], size, rig, face)
    const yard = mast.yardM ?? 0
    // Furled sails make the yards thick.
    const yardSize = Math.max(0.15, size * 1.4)
    if (mast.rig === 'square') {
      for (const [height, share] of mast.heightM > 15 ? [[0.88, 0.75], [0.6, 1]] : [[0.85, 1]]) {
        const z = mast.heightM * height
        spar([foot[0], -yard * share / 2, z], [foot[0], yard * share / 2, z], yardSize, rig, face)
      }
    } else if (mast.rig === 'lateen') {
      // The lateen yard runs fore and aft, its low end forward, slung near the masthead.
      const slope = Math.PI / 6
      const [dx, dz] = [Math.cos(slope) * yard, Math.sin(slope) * yard]
      const z = mast.heightM * 0.85
      spar([foot[0] + dx * 0.45, 0, z - dz * 0.45], [foot[0] - dx * 0.55, 0, z + dz * 0.55], yardSize, rig, face)
    } else if (mast.rig === 'lug') {
      const slope = Math.PI / 9
      const [dx, dz] = [Math.cos(slope) * yard, Math.sin(slope) * yard]
      const z = mast.heightM * 0.8
      spar([foot[0] + dx * 0.3, 0, z - dz * 0.3], [foot[0] - dx * 0.7, 0, z + dz * 0.7], yardSize, rig, face)
    }
  }
  for (const funnel of form.funnels ?? []) {
    const base = deckAt(funnel.at)
    const radius = funnel.diameterM / 2
    const ring = Array.from({ length: 8 }, (_, k) => [Math.cos(k * Math.PI / 4) * radius, Math.sin(k * Math.PI / 4) * radius])
    const colour = rgb(funnel.colour)
    for (let k = 0; k < 8; k++) {
      const [p, q] = [ring[k], ring[(k + 1) % 8]]
      face([[x(funnel.at) + p[0], p[1], base], [x(funnel.at) + q[0], q[1], base],
        [x(funnel.at) + q[0], q[1], base + funnel.heightM], [x(funnel.at) + p[0], p[1], base + funnel.heightM]], colour)
    }
    face(ring.map(([u, v]) => [x(funnel.at) + u, v, base + funnel.heightM]), colour)
  }
  return { positions, colours }
}

/** A box between two opposite corners. @param {number[]} low @param {number[]} high @param {number[]} colour @param {Function} face */
function box([x0, y0, z0], [x1, y1, z1], colour, face) {
  face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], colour)
  face([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], colour)
  face([[x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1]], colour)
  face([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], colour)
  face([[x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1]], colour)
}

/** The four sides of a square spar between two points. @param {number[]} from @param {number[]} to @param {number} size @param {number[]} colour @param {Function} face */
function spar(from, to, size, colour, face) {
  const axis = to.map((value, i) => value - from[i])
  const length = Math.hypot(...axis)
  const a = axis.map(value => value / length)
  const cross = (/** @type {number[]} */ u, /** @type {number[]} */ v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
  const side = cross(a, Math.abs(a[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])
  const p = side.map(value => value / Math.hypot(...side))
  const q = cross(a, p)
  const ring = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([s, t]) => p.map((value, i) => (value * s + q[i] * t) * size / 2))
  const at = (/** @type {number[]} */ point, /** @type {number[]} */ offset) => point.map((value, i) => value + offset[i])
  for (let k = 0; k < 4; k++) {
    const [r0, r1] = [ring[k], ring[(k + 1) % 4]]
    face([at(from, r0), at(from, r1), at(to, r1), at(to, r0)], colour)
  }
}

/** The boat as a geometry with flat normals and vertex colours. @param {BoatForm} form */
export function boatGeometry(form) {
  const { positions, colours } = boatTriangles(form)
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3))
  geometry.computeVertexNormals()
  return geometry
}
