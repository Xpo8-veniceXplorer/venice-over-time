// Meshes for the period boats: a hull drawn from its gunwale outline, then its fittings (boat-fittings.js), its masts,
// yards and sails (boat-rigs.js) and, on a boat under way, its crew and oars (boat-crew.js). Sizes come from the type's
// record in research/data/boats/<edition>.json. Model space is metres: x runs from the stern to the bow, y across to
// port, z up from the waterline.
import { BufferGeometry, Color, Float32BufferAttribute } from 'three'
import { createBuilder, glossy, rgb } from './boat-mesh.js'
import { crewTriangles } from './boat-crew.js'
import { fittingTriangles } from './boat-fittings.js'
import { rigTriangles } from './boat-rigs.js'

/** @typedef {'flat' | 'gondola' | 'round' | 'galley' | 'ship'} Hull */
/** @typedef {'oar' | 'oar-seated' | 'stand' | 'sit' | 'helm'} Pose */
/**
 * @typedef {object} BoatForm
 * @property {Hull} hull
 * @property {number} lengthM
 * @property {number} beamM
 * @property {number} freeboardM
 * @property {number} [bowRiseM]
 * @property {number} [sternRiseM]
 * @property {number} [asymmetryM] How much wider the port half is than the starboard half amidships, as in the
 *   gondola built from the 1880s.
 * @property {{heightM: number}} [bowIron] The gondola's ferro at the bow.
 * @property {{at: number, radiusM: number, widthM: number}} [paddleBoxes] A paddle steamer's wheel boxes, one each side.
 * @property {{from: number, to: number, widthShare: number, heightM: number, colour: string}[]} [deckhouses]
 * @property {{at: number, heightM: number, rig: 'lateen' | 'square' | 'lug' | 'pole', yardM?: number}[]} [masts]
 * @property {{at: number, heightM: number, diameterM: number, colour: string}[]} [funnels]
 * @property {number} [speedKmh] Its speed under way.
 * @property {{at: number, side: number, pose: Pose, oarSide?: number}[]} [crew] The people aboard when it is under way:
 *   where each stands from the stern (0) to the bow (1), across as a share of the half-beam (port positive), how, and for
 *   a rower the side of the oar (starboard, -1, by default).
 * @property {{hull: string, rig?: string, sail?: string, crew?: string, trim?: string}} colours
 */
/**
 * @typedef {object} BoatOptions
 * @property {boolean} [underWay] A boat under way carries its crew and oars; one moored or at anchor carries neither.
 * @property {'set' | 'furled'} [sails] Whether its sails are set, by default only under way.
 * @property {'high' | 'low'} [detail] The full mesh for near views, or a light one for far views.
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

/** The hull's measures that the fittings, rigs and crew stand on. @param {BoatForm} form @returns {import('./boat-mesh.js').HullFrame} */
export function hullFrame(form) {
  const { open } = hulls[form.hull]
  const floor = form.freeboardM * 0.35
  return {
    length: form.lengthM,
    beam: form.beamM,
    open,
    x: t => (t - 0.5) * form.lengthM,
    half: t => beamShare(form.hull, t) * form.beamM / 2,
    gunwale: t => gunwaleHeight(form, t),
    deck: t => open ? floor : gunwaleHeight(form, t),
  }
}

/**
 * The boat's triangles in metres: a colour, a normal and a finish for each, and their corners at the end of a stroke.
 * @param {BoatForm} form @param {BoatOptions} [options]
 */
export function boatTriangles(form, { underWay = false, sails = underWay ? 'set' : 'furled', detail = 'high' } = {}) {
  const builder = createBuilder()
  const frame = hullFrame(form)
  hullTriangles(builder, form, frame)
  fittingTriangles(builder, form, frame, { detail })
  rigTriangles(builder, form, frame, { sails, detail })
  if (underWay) crewTriangles(builder, form, frame, { detail })
  return builder
}

/** @param {import('./boat-mesh.js').Builder} builder @param {BoatForm} form @param {import('./boat-mesh.js').HullFrame} frame */
function hullTriangles(builder, form, frame) {
  const { hull, freeboardM: freeboard } = form
  const hullColour = rgb(form.colours.hull)
  const inside = new Color(form.colours.hull).multiplyScalar(0.7).toArray()
  const deck = new Color(form.colours.hull).lerp(new Color('#b9a582'), 0.45).toArray()
  const { x } = frame
  const ts = Array.from({ length: stations + 1 }, (_, i) => i / stations)
  const half = ts.map(t => frame.half(t))
  const top = ts.map(t => frame.gunwale(t))
  // The sides narrow a little to the waterline, as a hull flares out above it.
  const { open } = hulls[hull]
  const floor = freeboard * 0.35
  for (let i = 0; i < stations; i++) {
    const [a, b] = [i, i + 1]
    for (const side of [1, -1]) {
      const rim = (/** @type {number} */ j) => [x(ts[j]), side * half[j], top[j]]
      const water = (/** @type {number} */ j) => [x(ts[j]), side * half[j] * 0.85, 0]
      const corners = [water(a), water(b), rim(b), rim(a)]
      builder.face(side > 0 ? corners.toReversed() : corners, hullColour)
      if (open) {
        const bottom = (/** @type {number} */ j) => [x(ts[j]), side * half[j] * 0.8, floor]
        const lining = [rim(a), rim(b), bottom(b), bottom(a)]
        builder.face(side > 0 ? lining.toReversed() : lining, inside)
      }
    }
    if (open) builder.face([[x(ts[a]), -half[a] * 0.8, floor], [x(ts[b]), -half[b] * 0.8, floor], [x(ts[b]), half[b] * 0.8, floor], [x(ts[a]), half[a] * 0.8, floor]], inside)
    else builder.face([[x(ts[a]), -half[a], top[a]], [x(ts[b]), -half[b], top[b]], [x(ts[b]), half[b], top[b]], [x(ts[a]), half[a], top[a]]], deck)
  }
  // A blunt end is closed by a transom.
  for (const [j, sign] of [[0, -1], [stations, 1]]) {
    if (half[j] <= 0) continue
    const transom = [[x(ts[j]), -half[j] * 0.85, 0], [x(ts[j]), half[j] * 0.85, 0], [x(ts[j]), half[j], top[j]], [x(ts[j]), -half[j], top[j]]]
    builder.face(sign > 0 ? transom : transom.toReversed(), hullColour)
  }
}

/**
 * The boat as a geometry: vertex colours, a group for the matte finishes and one for the glossy, and, when its oars
 * swing, a morph target holding the end of the stroke.
 * @param {BoatForm} form @param {BoatOptions} [options]
 */
export function boatGeometry(form, options) {
  const built = boatTriangles(form, options)
  // Order the triangles matte first, glossy second, so each finish is one draw group.
  const order = built.finishes.map((finish, i) => ({ i, gloss: glossy.has(finish) ? 1 : 0 }))
    .sort((a, b) => a.gloss - b.gloss || a.i - b.i)
  const pick = (/** @type {number[]} */ values) => {
    const out = new Float32Array(values.length)
    order.forEach(({ i }, k) => out.set(values.slice(i * 9, i * 9 + 9), k * 9))
    return out
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(pick(built.positions), 3))
  geometry.setAttribute('normal', new Float32BufferAttribute(pick(built.normals), 3))
  geometry.setAttribute('color', new Float32BufferAttribute(pick(built.colours), 3))
  const matte = order.filter(({ gloss }) => !gloss).length
  geometry.addGroup(0, matte * 3, 0)
  if (order.length > matte) geometry.addGroup(matte * 3, (order.length - matte) * 3, 1)
  if (built.animated) {
    geometry.morphAttributes.position = [new Float32BufferAttribute(pick(built.stroke), 3)]
    geometry.morphTargetsRelative = false
  }
  return geometry
}
