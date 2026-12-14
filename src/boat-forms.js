// Meshes for the period boats: a hull built from its sections, then its fittings (boat-fittings.js), its masts, yards
// and sails (boat-rigs.js) and, on a boat under way, its crew and oars (boat-crew.js). Sizes come from the type's
// record in research/data/boats/<edition>.json. Model space is metres: x runs from the stern to the bow, y across to
// port, z up from the waterline. Nothing is drawn below the waterline.
import { BufferGeometry, Color, Float32BufferAttribute } from 'three'
import { box, createBuilder, glossy, rgb, rod } from './boat-mesh.js'
import { crewTriangles } from './boat-crew.js'
import { fittingTriangles } from './boat-fittings.js'
import { rigTriangles } from './boat-rigs.js'

/** @typedef {'flat' | 'gondola' | 'round' | 'galley' | 'ship'} Hull */
/** @typedef {'oar' | 'oar-seated' | 'paddle' | 'stand' | 'sit' | 'helm'} Pose */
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
 * @property {{hull: string, rig?: string, sail?: string, crew?: string, cap?: string, sash?: string, trim?: string}} colours
 */
/**
 * @typedef {object} BoatOptions
 * @property {boolean} [underWay] A boat under way carries its crew and oars; one moored or at anchor carries neither.
 * @property {'set' | 'furled'} [sails] Whether its sails are set, by default only under way.
 * @property {'high' | 'low'} [detail] The full mesh for near views, or a light one for far views.
 */
/** @typedef {import('./boat-mesh.js').Builder} Builder */

/**
 * How a hull is shaped.
 * @typedef {object} HullShape
 * @property {number[][]} plan For the stern and the bow, the share of the half-beam left at the end and the share of
 *   the length over which the end narrows, and how full the narrowing end stays (2 round, 1 straight).
 * @property {number[]} sheer The share of the length over which the gunwale rises to the stern and to the bow, and how
 *   sharply.
 * @property {number[][]} ends For the stern and the bow, where the bottom starts to rise towards the end, the share of
 *   the end's height left standing as its transom, sternpost or stem, and how sharply the bottom rises.
 * @property {(form: BoatForm) => number} draught The bottom's depth below the water amidships.
 * @property {(eta: number, form: BoatForm) => number} section The share of the half-beam at a share of the height
 *   from the bottom (0) to the gunwale (1).
 * @property {number} flare How much finer the lower sections grow towards the ends.
 * @property {number[]} [decks] An open hull's decked ends: where its stern deck ends and its foredeck starts.
 * @property {number} [beak] The share of the length a galley's spur runs beyond its stem.
 */

/** A flat bottom whose sides flare out from the chine to the gunwale. @param {number} chine */
const flared = chine => (/** @type {number} */ eta) => chine + (1 - chine) * eta ** 0.85
/** A round bilge up to `turn`, then sides that lean in by `tumble`. @param {number} eta @param {number} turn @param {number} tumble */
const bilge = (eta, turn, tumble) => eta < turn ? Math.sin(Math.PI / 2 * eta / turn) ** 0.5
  : 1 - tumble * ((eta - turn) / (1 - turn)) ** 2

/** @type {Record<Hull, HullShape>} */
const hulls = {
  // Sandolo, topo, peata and barge: a flat bottom rising to a raked stem, a small transom, flared sides.
  flat: {
    plan: [[0.45, 0.22, 2], [0, 0.4, 1.8]], sheer: [0.25, 0.32, 2], ends: [[0.2, 0.85, 2], [0.6, 0.45, 2]],
    draught: form => 0.3 * form.freeboardM, section: flared(0.72), flare: 0.3, decks: [0.1, 0.88],
  },
  // The gondola's bottom sweeps up out of the water into its long, narrow ends.
  gondola: {
    plan: [[0, 0.46, 1.8], [0, 0.46, 1.7]], sheer: [0.34, 0.34, 2.4], ends: [[0.33, 0.12, 2.2], [0.67, 0.12, 2.2]],
    draught: form => 0.3 * form.freeboardM, section: flared(0.6), flare: 0.2, decks: [0.17, 0.82],
  },
  // A sailing ship's round bilge and curved stem, its sides leaning in above the water the higher they stand.
  round: {
    plan: [[0.55, 0.25, 2], [0, 0.35, 1.7]], sheer: [0.45, 0.45, 2], ends: [[0.12, 0.55, 1.5], [0.8, 0.35, 2]],
    draught: form => 0.3 * form.beamM, section: (eta, form) => bilge(eta, 0.55, Math.min(0.12, 0.03 * form.freeboardM)),
    flare: 0.6,
  },
  // Long, low and fine, with a spur beyond the stem.
  galley: {
    plan: [[0.35, 0.15, 1.8], [0, 0.2, 1.4]], sheer: [0.3, 0.25, 2], ends: [[0.15, 0.5, 2], [0.85, 0.5, 2]],
    draught: form => 0.25 * form.beamM, section: eta => bilge(eta, 0.5, 0), flare: 0.5, beak: 0.06,
  },
  // Steam and motor vessels: upright sides over a round bilge, a near plumb stem and a counter stern.
  ship: {
    plan: [[0.6, 0.15, 2], [0, 0.3, 1.5]], sheer: [0.45, 0.45, 2], ends: [[0.1, 0.6, 2], [0.92, 0.95, 2]],
    draught: form => 0.3 * form.beamM, section: eta => bilge(eta, 0.3, 0), flare: 0.6,
  },
}

/** @param {number} value */
const clamp01 = value => Math.min(1, Math.max(0, value))
/** @param {number} value @param {number} low @param {number} high */
const clamp = (value, low, high) => Math.min(high, Math.max(low, value))

/** The half-beam share at `t`, from the stern (0) to the bow (1). @param {Hull} hull @param {number} t */
export function beamShare(hull, t) {
  const { plan: [[sternShare, sternRun, sternFull], [bowShare, bowRun, bowFull]], beak = 0 } = hulls[hull]
  const end = 1 - beak
  const ease = (/** @type {number} */ u, /** @type {number} */ full) => 1 - (1 - clamp01(u)) ** full
  if (t > end) return 0
  if (t < sternRun) return sternShare + (1 - sternShare) * ease(t / sternRun, sternFull)
  if (t > end - bowRun) return bowShare + (1 - bowShare) * ease((end - t) / bowRun, bowFull)
  return 1
}

/** The gunwale's height above the water at `t`, raised towards a rising bow or stern. @param {BoatForm} form @param {number} t */
export function gunwaleHeight(form, t) {
  const { sheer: [sternRun, bowRun, power], beak = 0 } = hulls[form.hull]
  const end = 1 - beak
  const bow = clamp01((t - end + bowRun) / bowRun) ** power * (form.bowRiseM ?? 0)
  const stern = clamp01((sternRun - t) / sternRun) ** power * (form.sternRiseM ?? 0)
  return form.freeboardM + bow + stern
}

/** The hull's surfaces as functions of the station `t` and the height `z`. @param {BoatForm} form */
function hullModel(form) {
  const shape = hulls[form.hull]
  const { lengthM: length, beamM: beam, freeboardM: freeboard } = form
  const end = 1 - (shape.beak ?? 0)
  const draught = shape.draught(form)
  const [[sternStart, sternFace, sternPower], [bowStart, bowFace, bowPower]] = shape.ends
  const x = (/** @type {number} */ t) => (t - 0.5) * length
  const gunwale = (/** @type {number} */ t) => gunwaleHeight(form, t)
  // The bottom, below the water amidships, rises towards each end to the foot of its stem or transom.
  const bottom = (/** @type {number} */ t) => {
    if (t < sternStart) return -draught + (gunwale(0) * (1 - sternFace) + draught) * ((sternStart - t) / sternStart) ** sternPower
    if (t > bowStart) return -draught + (gunwale(end) * (1 - bowFace) + draught) * clamp01((t - bowStart) / (end - bowStart)) ** bowPower
    return -draught
  }
  /** The outer side's y at station `t` and height `z`, to port (side 1) or starboard (-1). @param {number} t @param {number} z @param {number} side */
  const width = (t, z, side) => {
    const share = beamShare(form.hull, t)
    const half = share * beam / 2 * (1 + side * (form.asymmetryM ?? 0) / beam)
    const [low, high] = [bottom(t), gunwale(t)]
    const eta = high > low ? clamp01((z - low) / (high - low)) : 1
    return side * half * shape.section(eta, form) * (1 - shape.flare * (1 - share) * (1 - eta) ** 1.5)
  }
  const floor = (/** @type {number} */ t) => Math.max(0.3 * freeboard, bottom(t) + 0.15 * (gunwale(t) - bottom(t)))
  const bulwark = clamp(0.3 * freeboard, 0.12, 1.1)
  const rim = clamp(0.08 * freeboard, 0.02, 0.08)
  const decked = (/** @type {number} */ t) => !shape.decks || t <= shape.decks[0] || t >= shape.decks[1]
  // A decked hull's deck lies a bulwark below the rail; an open hull's end decks lie just under its gunwale.
  const deckHeight = (/** @type {number} */ t) => gunwale(t) - (shape.decks ? rim : bulwark)
  const deck = (/** @type {number} */ t) => decked(t) ? deckHeight(t) : floor(t)
  return { shape, end, x, gunwale, bottom, width, floor, deck, deckHeight, decked, cap: clamp(0.035 * beam, 0.04, 0.3) }
}

/** The hull's measures that the fittings, rigs and crew stand on. @param {BoatForm} form @returns {import('./boat-mesh.js').HullFrame} */
export function hullFrame(form) {
  const { shape, x, gunwale, width, deck } = hullModel(form)
  return {
    length: form.lengthM,
    beam: form.beamM,
    open: Boolean(shape.decks),
    x,
    half: (t, side = 1) => Math.abs(width(t, gunwale(t), side)),
    gunwale,
    deck,
  }
}

/**
 * The boat's triangles in metres: a colour, a normal and a finish for each, and their corners at the end of a stroke.
 * @param {BoatForm} form @param {BoatOptions} [options]
 */
export function boatTriangles(form, { underWay = false, sails = underWay ? 'set' : 'furled', detail = 'high' } = {}) {
  const builder = createBuilder()
  const frame = hullFrame(form)
  hullTriangles(builder, form, detail)
  fittingTriangles(builder, form, frame, { detail })
  rigTriangles(builder, form, frame, { sails, detail })
  if (underWay) crewTriangles(builder, form, frame, { detail })
  return builder
}

/** A colour moved a share of the way to another. @param {number[]} colour @param {number} share @param {string} hex */
const mix = (colour, share, hex) => new Color().fromArray(colour).lerp(new Color(hex), share).toArray()
/** @param {number[]} colour @param {number} scale */
const shade = (colour, scale) => colour.map(value => value * scale)

/** The hull's tones: its paint, the rubbing strake and rail, the wet band, the lining, floor and deck. @param {BoatForm} form */
function hullColours(form) {
  const hull = rgb(form.colours.hull)
  const light = 0.2126 * hull[0] + 0.7152 * hull[1] + 0.0722 * hull[2] > 0.3
  const gondola = form.hull === 'gondola'
  return {
    hull,
    // A rail of weathered timber on a dark hull, a darker band on a light one, unless the record names its colour.
    trim: form.colours.trim ? rgb(form.colours.trim) : light ? shade(hull, 0.45) : mix(hull, 0.16, '#8c7b63'),
    wet: shade(mix(hull, 0.35, '#1d2a20'), 0.55),
    lining: gondola ? shade(hull, 0.9) : shade(mix(hull, 0.35, '#5a4634'), 0.8),
    floor: gondola ? mix(hull, 0.35, '#3b2f26') : mix(hull, 0.6, '#6f5a43'),
    // Planked decks, weathered towards the hull's own tone on steam and motor vessels, many of them steel.
    deck: mix(hull, form.hull === 'ship' ? 0.55 : 0.75, '#a08a6a'),
    bulwark: light ? shade(hull, 0.85) : mix(hull, 0.3, '#7a6a55'),
    timber: mix(hull, 0.6, '#7d664c'),
  }
}

/**
 * The hull: its sides as smooth sections from the waterline to the gunwale, a rail along the gunwale, and inside it
 * the lining and floor of an open hull or the bulwark and deck of a decked one; then its transom, stem and furniture.
 * @param {Builder} builder @param {BoatForm} form @param {'high' | 'low'} detail
 */
function hullTriangles(builder, form, detail) {
  const model = hullModel(form)
  const { shape, end, x, gunwale, bottom, width, floor, deckHeight, cap } = model
  const high = detail === 'high'
  const colours = hullColours(form)
  const gondola = form.hull === 'gondola'
  /** @type {import('./boat-mesh.js').Finish} */
  const paint = gondola ? 'lacquer' : 'paint'
  const open = Boolean(shape.decks)

  // Stations crowd towards the ends, where the hull curves most; an open hull's decks end in a bulkhead, drawn as
  // two stations at the same place.
  const count = high ? (form.lengthM < 16 ? 24 : 32) : 10
  /** @type {{t: number, decked: boolean}[]} */
  let stations = Array.from({ length: count + 1 }, (_, i) => {
    const u = i / count
    const t = end * (0.4 * u + 0.6 * (0.5 - 0.5 * Math.cos(Math.PI * u)))
    return { t, decked: model.decked(t) }
  })
  if (shape.decks) {
    const [aft, fore] = shape.decks
    stations = stations.filter(({ t }) => Math.abs(t - aft) > 0.012 && Math.abs(t - fore) > 0.012)
    stations.push({ t: aft, decked: true }, { t: aft, decked: false }, { t: fore, decked: false }, { t: fore, decked: true })
    stations.sort((a, b) => a.t - b.t || (a.t < 0.5 ? Number(b.decked) - Number(a.decked) : Number(a.decked) - Number(b.decked)))
  }

  // The side's heights at a station: the waterline or the bottom where it has risen out of the water, the top of the
  // wet band, a few between for the curve of the section, the foot of the rubbing strake, and the gunwale.
  const wetHeight = clamp(0.08 * form.freeboardM, 0.03, 0.4)
  const strakeHeight = clamp(0.14 * form.freeboardM, 0.035, 0.4)
  const between = !high || open || form.lengthM < 16 ? 0 : form.freeboardM >= 1.2 ? 3 : 1
  const levels = (/** @type {number} */ t) => {
    const [low, top] = [Math.max(0, bottom(t)), gunwale(t)]
    const strake = Math.max(low, top - strakeHeight)
    const wet = clamp(wetHeight, low, strake)
    const mids = Array.from({ length: between }, (_, k) => wet + (strake - wet) * (k + 1) / (between + 1))
    return high ? [low, wet, ...mids, strake, top] : [low, top]
  }
  const outerSegments = levels(0.5).length - 1

  /** A point on the outer side at a share `s` of its height. @param {number} t @param {number} s @param {number} side */
  const surface = (t, s, side) => {
    const low = Math.max(0, bottom(t))
    const z = low + s * (gunwale(t) - low)
    return [x(t), width(t, z, side), z]
  }
  /** The outer side's outward normal. @param {number} t @param {number} s @param {number} side */
  const normal = (t, s, side) => {
    const h = 1e-4
    const along = minus(surface(Math.min(end, t + h), s, side), surface(Math.max(0, t - h), s, side))
    const up = minus(surface(t, Math.min(1, s + h), side), surface(t, Math.max(0, s - h), side))
    const n = cross(up, along).map(value => value * side)
    const size = Math.hypot(...n)
    return size > 1e-12 ? n.map(value => value / size) : [0, side, 0]
  }

  /**
   * Half the section at a station, from the waterline up the side, over the rail and down inside to the floor or
   * deck, with the outer side's normals.
   * @param {{t: number, decked: boolean}} station @param {number} side
   */
  const section = ({ t, decked }, side) => {
    const top = gunwale(t)
    const low = Math.max(0, bottom(t))
    const span = top - low || 1
    const outer = levels(t).map(z => ({ point: surface(t, (z - low) / span, side), normal: normal(t, (z - low) / span, side) }))
    const inset = (/** @type {number} */ z) => side * Math.max(0, Math.abs(width(t, z, side)) - cap)
    const foot = decked ? deckHeight(t) : floor(t)
    return [...outer.map(({ point }) => point), [x(t), inset(top), top], [x(t), inset(foot), foot]]
      .map((point, k) => ({ point, normal: outer[k]?.normal }))
  }

  const sides = [1, -1].map(side => stations.map(station => section(station, side)))
  // The rail and the decks and floors curve with the sheer, so their normals follow its slope at each station.
  /** @param {(t: number) => number} height @param {number} t */
  const level = (height, t) => {
    const [t0, t1] = [Math.max(0, t - 1e-3), Math.min(end, t + 1e-3)]
    const slope = (height(t1) - height(t0)) / (x(t1) - x(t0))
    const size = Math.hypot(slope, 1)
    return [-slope / size, 0, 1 / size]
  }
  const railNormals = stations.map(({ t }) => level(gunwale, t))
  const footNormals = stations.map(({ t, decked }) => level(decked ? deckHeight : floor, t))
  const floorTone = open ? colours.floor : colours.deck
  for (let i = 0; i < stations.length - 1; i++) {
    const [a, b] = [stations[i], stations[i + 1]]
    const bulkhead = a.t === b.t
    const inside = open && !(a.decked && b.decked)
    for (const [index, side] of [1, -1].entries()) {
      const [A, B] = [sides[index][i], sides[index][i + 1]]
      for (let k = 0; k < A.length - 1; k++) {
        const ring = [A[k], A[k + 1], B[k + 1], B[k]]
        const corners = side > 0 ? ring : [ring[0], ring[3], ring[2], ring[1]]
        const smooth = k < outerSegments
        const rail = k === outerSegments || (high && k === outerSegments - 1)
        let colour = high && k === 0 ? colours.wet : rail ? colours.trim : colours.hull
        let finish = paint
        if (k > outerSegments) {
          colour = bulkhead || inside ? colours.lining : open ? colours.trim : colours.bulwark
          finish = bulkhead || inside || !open ? 'paint' : paint
        }
        const normals = smooth ? corners.map(({ normal }) => normal ?? [0, side, 0])
          : k === outerSegments ? (side > 0 ? [railNormals[i], railNormals[i], railNormals[i + 1], railNormals[i + 1]]
            : [railNormals[i], railNormals[i + 1], railNormals[i + 1], railNormals[i]]) : undefined
        quad(builder, corners.map(({ point }) => point), colour, finish, normals)
      }
    }
    // The floor or deck across, between the feet of the two sides.
    const [portA, portB] = [sides[0][i].at(-1), sides[0][i + 1].at(-1)]
    const [starboardA, starboardB] = [sides[1][i].at(-1), sides[1][i + 1].at(-1)]
    if (!portA || !portB || !starboardA || !starboardB) continue
    const across = bulkhead ? colours.lining : inside ? floorTone : open ? (gondola ? colours.hull : colours.deck) : colours.deck
    const finish = !bulkhead && !inside && gondola ? 'lacquer' : 'timber'
    const [footA, footB] = [footNormals[i], footNormals[i + 1]]
    // Near, an open hull's floor shows its boards, a little lighter and darker in turn.
    const boards = high && inside && !bulkhead ? 4 : 1
    const along = (/** @type {number[]} */ from, /** @type {number[]} */ to, /** @type {number} */ share) => from.map((value, axis) => value + (to[axis] - value) * share)
    for (let k = 0; k < boards; k++) {
      const [u, v] = [k / boards, (k + 1) / boards]
      const tone = boards > 1 ? shade(across, k % 2 ? 0.9 : 1.06) : across
      quad(builder, [along(portA.point, starboardA.point, u), along(portA.point, starboardA.point, v), along(portB.point, starboardB.point, v),
        along(portB.point, starboardB.point, u)], tone, finish, bulkhead ? undefined : [footA, footA, footB, footB])
    }
  }

  // A blunt end is closed by a transom outside and by the bulwark or deck edge inside.
  for (const [index, facing] of [[0, -1], [stations.length - 1, 1]]) {
    const [port, starboard] = [sides[0][index], sides[1][index]]
    if (Math.abs(port[outerSegments].point[1]) < 1e-6) continue
    const outside = [...starboard.slice(0, outerSegments + 1).map(({ point }) => point),
      ...port.slice(0, outerSegments + 1).map(({ point }) => point).toReversed()]
    const rail = [port.at(-1), port.at(-2), starboard.at(-2), starboard.at(-1)].map(entry => entry?.point ?? [0, 0, 0])
    quad(builder, facing < 0 ? outside : outside.toReversed(), colours.hull, paint)
    quad(builder, facing < 0 ? rail : rail.toReversed(), open ? colours.trim : colours.bulwark, paint)
  }

  // A galley's spur runs on from its stem, rising a little.
  if (shape.beak) {
    const root = [x(end), 0, 0.8 * gunwale(end)]
    rod(builder, root, [x(1), 0, 0.95 * gunwale(end)], clamp(0.04 * form.beamM, 0.08, 0.3), colours.trim,
      { endRadius: 0, sides: 4, finish: paint })
  }
  if (!high) return
  // A stem or sternpost stands at a pointed end, a little above the gunwale.
  const post = clamp(0.012 * form.beamM + 0.01, 0.025, 0.14)
  for (const t of [0, end]) {
    if (Math.abs(width(t, gunwale(t), 1)) > 1e-6) continue
    const head = gondola ? 0.04 : clamp(0.06 * form.freeboardM, 0.05, 0.5)
    rod(builder, [x(t), 0, Math.max(0, bottom(t))], [x(t), 0, gunwale(t) + head], post, colours.trim, { sides: 4, finish: paint })
  }
  // The gondola's stern ends in a small upturned tail.
  if (gondola) {
    const top = gunwale(0)
    rod(builder, [x(0), 0, top], [x(0) - 0.06, 0, top + 0.24], 0.035, colours.hull, { endRadius: 0.012, sides: 5, finish: 'lacquer' })
  }
  furniture(builder, form, model, colours)
}

/**
 * What stands inside the hull: a flat boat's thwarts, an open gondola's seat, a galley's gangway and benches, a sailing
 * ship's hatches.
 * @param {Builder} builder @param {BoatForm} form @param {ReturnType<typeof hullModel>} model
 * @param {ReturnType<typeof hullColours>} colours
 */
function furniture(builder, form, model, colours) {
  const { x, gunwale, width, floor, deck, cap } = model
  const houses = form.deckhouses ?? []
  const clear = (/** @type {number} */ t, /** @type {number} */ margin) => houses.every(({ from, to }) => t < from - margin || t > to + margin)
    && (form.masts ?? []).every(mast => Math.abs(mast.at - t) > margin)
  const inner = (/** @type {number} */ t, /** @type {number} */ z, /** @type {number} */ side) => side * Math.max(0, Math.abs(width(t, z, side)) - cap)
  if (form.hull === 'flat') {
    const depth = clamp(0.025 * form.lengthM, 0.15, 0.32)
    for (const t of form.lengthM < 12 ? [0.36, 0.6] : [0.3, 0.5, 0.7]) {
      if (!clear(t, 0.03)) continue
      const z = floor(t) + 0.6 * (gunwale(t) - floor(t))
      plank(builder, x(t) - depth / 2, x(t) + depth / 2, inner(t, z, -1), inner(t, z, 1), z, 0.05, colours.timber)
    }
  } else if (form.hull === 'gondola' && !houses.length) {
    // The passengers' seat with its sloping back, aft of the middle and facing forward.
    const [from, to] = [0.4, 0.47].map(x)
    const z = floor(0.44) + 0.22
    const half = Math.abs(inner(0.44, z, -1)) * 0.82
    const seat = mix(colours.hull, 0.3, '#3a2a22')
    box(builder, [from, -half, floor(0.44)], [to, half, z], seat, 'cloth')
    const back = [[from, -half, z], [from, half, z], [from - 0.12, half, z + 0.32], [from - 0.12, -half, z + 0.32]]
    builder.face(back, seat, 'cloth')
    builder.face(back.toReversed(), seat, 'cloth')
  } else if (form.hull === 'galley') {
    // The gangway down the middle, and the rowers' benches either side of it.
    const [from, to] = [0.12, 0.86]
    const gangway = clamp(0.07 * form.beamM, 0.25, 0.6)
    const raise = 0.35
    box(builder, [x(from), -gangway, deck(from)], [x(to), gangway, deck(0.5) + raise], colours.deck, 'timber')
    const pitch = 1.15
    const benches = Math.floor((to - from) * form.lengthM / pitch)
    for (let k = 0; k < benches; k++) {
      const t = from + (k + 0.5) * (to - from) / benches
      if (!clear(t, 0.01)) continue
      const z = deck(t) + raise
      for (const side of [1, -1]) {
        const [near, far] = [side * gangway, inner(t, gunwale(t), side)]
        plank(builder, x(t) - 0.15, x(t) + 0.15, Math.min(near, far), Math.max(near, far), z, 0.06, colours.timber)
      }
    }
  } else if (form.hull === 'round') {
    for (const t of [0.36, 0.64]) {
      if (!clear(t, 0.06)) continue
      const length = clamp(0.07 * form.lengthM, 0.8, 3)
      const half = 0.17 * form.beamM
      const z = deck(t) + clamp(0.1 * form.freeboardM, 0.15, 0.45)
      box(builder, [x(t) - length / 2, -half, deck(t) - 0.02], [x(t) + length / 2, half, z], shade(colours.deck, 0.7), 'timber')
    }
  }
}

/** A plank across the hull: its top and its fore and aft edges. @param {Builder} builder @param {number} x0 @param {number} x1 @param {number} y0 @param {number} y1 @param {number} z @param {number} thick @param {number[]} colour */
function plank(builder, x0, x1, y0, y1, z, thick, colour) {
  builder.face([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], colour, 'timber')
  builder.face([[x1, y0, z - thick], [x1, y1, z - thick], [x1, y1, z], [x1, y0, z]], colour, 'timber')
  builder.face([[x0, y1, z - thick], [x0, y0, z - thick], [x0, y0, z], [x0, y1, z]], colour, 'timber')
}

/**
 * A quadrilateral, dropping corners that coincide so that a strip narrowing to a point ends in a triangle.
 * @param {Builder} builder @param {number[][]} corners @param {number[]} colour @param {import('./boat-mesh.js').Finish} finish
 * @param {number[][]} [normals]
 */
function quad(builder, corners, colour, finish, normals) {
  const keep = corners.map((_, i) => i).filter(i => Math.hypot(...minus(corners[i], corners[(i + 1) % corners.length])) > 1e-7)
  if (keep.length < 3) return
  builder.face(keep.map(i => corners[i]), colour, finish, normals ? { normals: keep.map(i => normals[i]) } : undefined)
}

/** @param {number[]} a @param {number[]} b */
const minus = (a, b) => a.map((value, i) => value - b[i])
/** @param {number[]} u @param {number[]} v */
const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]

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
