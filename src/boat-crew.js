// The people aboard a boat under way and their oars, from the type's form (src/boat-forms.js): each figure where the
// record places it, a rower's oar resting on its forcola or tholepin, and the oar and the rower's body at the end of
// the stroke as the builder's stroke corners, so they swing as the boat moves. Model space as there.
//
// A standing rower rows the Venetian way (voga alla veneta): facing the bow, pushing one long oar that rests in a
// forcola on the gunwale a little ahead, the blade forward and outboard in the water beside the hull; the push leans
// the rower into the oar and sweeps the blade aft and out. A seated rower faces aft and pulls one oar or a pair over
// tholepins. A paddler sits low facing the bow and draws a paddle aft beside the hull, with nothing to rest it on.
import { Color } from 'three'
import { rgb, rod } from './boat-mesh.js'

/** @typedef {import('./boat-mesh.js').Builder} Builder */
/** @typedef {import('./boat-mesh.js').HullFrame} HullFrame */
/** @typedef {import('./boat-forms.js').BoatForm} BoatForm */
/** @typedef {{at: number, side: number, pose: import('./boat-forms.js').Pose, oarSide?: number}} Person */
/**
 * A person's joints in one pose, and the directions their parts are drawn across.
 * @typedef {object} Body
 * @property {Record<string, number[]>} at
 * @property {number[]} across The upper body's left.
 * @property {number[]} legsAcross The legs' left.
 */
/**
 * An oar in one pose: its handle's end, the root and tip of its blade, and the way the blade faces.
 * @typedef {{handle: number[], root: number[], tip: number[], width: number[]}} Oar
 */
/**
 * @typedef {{clothes: number[], legs: number[], hair: number[], cap?: number[], sash?: number[], skin: number[], shoes: number[],
 *   oar: number[], post: number[]}} Tones
 */

// A grown man of about 1.72 m: the pelvis's height standing, the bones of the legs and arms, the shoulders' half-width.
const pelvisHeight = 0.95
const [thigh, shin] = [0.43, 0.42]
const [upperArm, forearm] = [0.29, 0.31]
const shoulder = 0.175
const ankle = 0.08

/**
 * @param {Builder} builder @param {BoatForm} form @param {HullFrame} frame @param {{detail: 'high' | 'low'}} options
 */
export function crewTriangles(builder, form, frame, { detail }) {
  // Far off a person is under a pixel; the crew and their oars are drawn only near.
  if (detail !== 'high' || !form.crew?.length) return
  const clothes = rgb(form.colours.crew ?? '#34302b')
  // No record names a hat: a figure wears a cap or a sash only where its record gives the colour, and otherwise goes
  // bareheaded.
  const { cap, sash } = form.colours
  /** @type {Tones} */
  const tones = {
    clothes,
    legs: mix(clothes, 0.45, '#1e1c1a'),
    hair: rgb('#2a221c'),
    cap: cap ? rgb(cap) : undefined,
    sash: sash ? rgb(sash) : undefined,
    skin: rgb('#b0866a'),
    shoes: rgb('#28211b'),
    oar: rgb('#a3825a'),
    post: rgb('#5a3c27'),
  }
  // A motor boat is steered by a wheel; anything with sails or oars, by a tiller.
  const sails = (form.masts ?? []).some(mast => mast.rig !== 'pole')
  const rowed = form.crew.some(person => person.pose === 'oar' || person.pose === 'oar-seated' || person.pose === 'paddle')
  const wheel = Boolean(form.funnels?.length) || (!sails && !rowed)
  for (const person of form.crew) {
    if (person.pose === 'oar') standingRower(builder, form, frame, person, tones)
    else if (person.pose === 'oar-seated') seatedRower(builder, form, frame, person, tones)
    else if (person.pose === 'paddle') paddler(builder, frame, person, tones)
    else if (person.pose === 'sit') sitter(builder, frame, person, tones)
    else if (person.pose === 'helm') helmsman(builder, frame, person, tones, wheel)
    else stander(builder, frame, person, tones)
  }
}

/** Where a person stands across the hull. @param {HullFrame} frame @param {Person} person */
function place(frame, person) {
  return [frame.x(person.at), person.side * frame.half(person.at, Math.sign(person.side) || 1)]
}

/** The floor or deck under a point. @param {HullFrame} frame @param {number} x */
const ground = (frame, x) => frame.deck(clamp(x / frame.length + 0.5, 0, 1))
/**
 * The sole of a foot at `x` of a person standing at `at`: on the slope of a deck, but not up or down the step between
 * an open hull's floor and its end decks.
 * @param {HullFrame} frame @param {number} x @param {number} at
 */
const sole = (frame, x, at) => clamp(ground(frame, x), frame.deck(at) - 0.12, frame.deck(at) + 0.12)
/** The height a seated person sits at, on a thwart in an open boat or a bench or hatch on deck. @param {HullFrame} frame @param {number} t */
const seat = (frame, t) => frame.deck(t) + clamp(0.6 * (frame.gunwale(t) - frame.deck(t)), 0.15, 0.42)

/**
 * The Venetian rower, standing and facing the bow just aft of the forcola on the gunwale at the oar's side. The oar
 * runs from the hands, in front of the body, over the forcola and on forward and outboard into the water beside the
 * hull. At the catch the rower stands upright with the arms bent and the oar at a shallow angle to the keel; the push
 * carries the hands forward and in, turning the oar about the forcola so that the blade sweeps aft and outboard, and
 * leans the rower onto the leading foot with the arms out.
 * @param {Builder} builder @param {BoatForm} form @param {HullFrame} frame @param {Person} person @param {Tones} tones
 */
function standingRower(builder, form, frame, person, tones) {
  const oarSide = person.oarSide ?? -1
  const [x, placed] = place(frame, person)
  // A rower stands within 0.3 m of the oar's gunwale, near enough to hold the oar close along the hull.
  const edge = oarSide * frame.half(person.at, oarSide)
  const y = Math.abs(edge - placed) > 0.3 ? edge - oarSide * 0.3 : placed
  // A gondola's oar is about 4.2 m; others scale with the boat, up to a length one rower can swing close along a hull.
  const length = clamp(2.2 + 0.19 * form.lengthM, 3.4, 4.5)
  const blade = { half: clamp(0.019 * length, 0.065, 0.1), length: 0.24 * length }
  const handle = 0.3
  const tipZ = 0.95 * blade.half
  const feet = ground(frame, x)
  const waist = feet + 1.06
  // The oar's length in plan, from the hands at the waist to the blade's tip at the water.
  const plan = Math.sqrt(Math.max(0.25, 1 - ((waist - tipZ) / (length - handle)) ** 2)) * (length - handle)
  const station = (/** @type {number} */ along) => clamp(along / frame.length + 0.5, 0, 1)
  /**
   * The forcola `ahead` of the rower, and the oar at the catch: held just in front of the body, towards the oar's side
   * but inboard of the forcola, and running from the hands over it. Distances across are towards the oar's side.
   * @param {number} ahead
   */
  const catchAt = ahead => {
    const t = station(x + ahead)
    const across = frame.half(t, oarSide) + 0.04
    const hands = Math.min(oarSide * y + 0.35, across - 0.1)
    return {
      t, grip: [x + 0.15, oarSide * hands], notch: [x + ahead, oarSide * across, 0],
      turn: Math.atan2(across - hands, ahead - 0.15), inboard: Math.hypot(across - hands, ahead - 0.15),
    }
  }
  /**
   * The oar turned to `turn` about its forcola: how far it reaches anywhere below 2 m beyond the gunwale it lies beside
   * or, where that is further in, the one at the forcola, as ahead of a narrowing bow; how far its blade's tip does;
   * and whether it keeps outside the hull's side wherever it is lower than the gunwale.
   * @param {ReturnType<typeof catchAt>} oar @param {number} turn
   */
  const outboard = ({ notch, inboard, t: at }, turn) => {
    let [most, tip, clear] = [-Infinity, 0, true]
    for (let k = 0; k <= 12; k++) {
      const s = (plan - inboard) * k / 12
      const t = station(notch[0] + s * Math.cos(turn))
      const z = waist - (waist - tipZ) * (inboard + s) / plan
      const out = Math.abs(notch[1]) + s * Math.sin(turn)
      tip = out - Math.max(frame.half(t, oarSide), frame.half(at, oarSide))
      if (z < 2) most = Math.max(most, tip)
      if (z < frame.gunwale(t) + 0.1 && out < frame.half(t, oarSide) + 0.05) clear = false
    }
    return { most, tip, clear }
  }
  // The forcola stands as close ahead of the rower, from 0.4 m to a metre, as lets the oar at the catch lie along the
  // hull clear of its side with the blade's tip within about 0.7 m of it; failing that, where the tip lies closest.
  const furthest = Math.max(0.4, Math.min(1, frame.x(0.97) - x))
  let [oar, best] = [catchAt(0.4), Infinity]
  for (let ahead = 0.4; ahead <= furthest + 1e-9; ahead += 0.05) {
    const candidate = catchAt(ahead)
    const { tip, clear } = outboard(candidate, candidate.turn)
    const score = clear ? tip : tip + 10
    if (score < best) [oar, best] = [candidate, score]
    if (clear && tip <= 0.7) break
  }
  const { t, grip, notch, turn: angle, inboard } = oar
  // The push turns the oar through up to 30°, carrying the hands forward and in and the blade aft and out, as far as
  // keeps it within 1.4 m of the gunwale and clear of the hull and carries the hands no more than 0.5 m forward.
  const degree = Math.PI / 180
  const hands = (/** @type {number} */ turn) => [notch[0] - inboard * Math.cos(turn), notch[1] - oarSide * inboard * Math.sin(turn)]
  let turned = angle
  while (turned < angle + 30 * degree) {
    const next = turned + degree
    const { most, clear } = outboard(oar, next)
    if (most > 1.4 || !clear || hands(next)[0] - grip[0] > 0.5) break
    turned = next
  }
  const pushed = hands(turned)
  // The forcola stands as high as brings the hands to the rower's waist.
  const share = 1.08 * inboard / (length - handle - 1.08 * inboard)
  const wanted = (waist + tipZ * share) / (1 + share)
  notch[2] = clamp(wanted, frame.gunwale(t) + 0.25, frame.gunwale(t) + 0.9)
  forcola(builder, frame, t, notch, oarSide, tones.post)

  const rest = oarLine(notch, grip, length - handle, tipZ)
  const stroke = oarLine(notch, pushed, length - handle, tipZ)
  const pose = (/** @type {ReturnType<typeof oarLine>} */ line) => oarPose(line, handle, blade)
  drawOar(builder, pose(rest), pose(stroke), tones.oar, 0.032)

  // The foot away from the oar leads; the hand nearer the forcola holds the oar further along it.
  const lead = -oarSide
  const foot = (/** @type {number} */ forward, /** @type {number} */ across) => {
    const point = [x + forward, y + across]
    return [...point, sole(frame, point[0], person.at) + ankle]
  }
  const feetAt = lead > 0 ? [foot(0.26, 0.11), foot(-0.2, -0.12)] : [foot(-0.2, 0.12), foot(0.26, -0.11)]
  const handsOn = (/** @type {ReturnType<typeof oarLine>} */ line) => {
    const [outer, inner] = [plus(line.grip, scale(line.direction, 0.16)), plus(line.grip, scale(line.direction, -0.16))]
    return oarSide < 0 ? [inner, outer] : [outer, inner]
  }
  const pelvis = (/** @type {number} */ forward, /** @type {number} */ across, /** @type {number} */ drop) =>
    [x + forward, y + across, feet + pelvisHeight - drop]
  const restBody = body({ pelvis: pelvis(0, 0, 0.02), heading: 0, lean: 0.05, turn: oarSide * 0.2, feet: feetAt, hands: handsOn(rest), reach: true })
  // The push carries the rower's weight forward onto the leading foot and across after the hands.
  const strokeBody = body({ pelvis: pelvis(0.12, (pushed[1] - grip[1]) / 2, 0.06), heading: 0, lean: 0.3, turn: oarSide * 0.15, feet: feetAt,
    hands: handsOn(stroke), reach: true })
  drawBody(builder, restBody, strokeBody, tones)
}

/**
 * A rower seated facing aft, pulling a pair of oars over tholepins on both gunwales or, rowing to one side, a single
 * oar with both hands. At rest the rower reaches aft for the catch, the blades forward; at the end of the stroke the
 * rower leans back with the hands at the chest and the blades swept aft.
 * @param {Builder} builder @param {BoatForm} form @param {HullFrame} frame @param {Person} person @param {Tones} tones
 */
function seatedRower(builder, form, frame, person, tones) {
  const [x, y] = place(frame, person)
  const pair = person.oarSide === undefined && Math.abs(person.side) < 0.25
  const sides = pair ? [1, -1] : [person.oarSide ?? (Math.sign(person.side) || -1)]
  const seated = seat(frame, person.at)
  const thole = x - 0.3
  const t = clamp(thole / frame.length + 0.5, 0, 1)
  const half = (/** @type {number} */ side) => frame.half(t, side)
  /** @type {number[][][]} Each hand's place at rest and at the end of the stroke. */
  const hands = [[], []]
  for (const side of sides) {
    const pin = [thole, side * Math.max(0, half(side) - 0.03), frame.gunwale(t) + 0.06]
    rod(builder, [pin[0], pin[1], frame.gunwale(t) - 0.02], [pin[0], pin[1], pin[2] + 0.1], 0.02, tones.post, { sides: 4 })
    const reach = pair ? Math.abs(pin[1] - y) + 0.15 : Math.abs(pin[1] - y) + 0.35
    const length = clamp(3.2 * reach, 2.2, 11)
    const blade = { half: clamp(0.016 * length, 0.06, 0.1), length: 0.2 * length }
    const handle = pair ? 0.12 : 0.3
    const grip = pair ? y + side * 0.16 : y + side * 0.05
    const lines = [[x - 0.62, grip], [x - 0.2, grip]].map(plan => oarLine(pin, plan, length - handle, 0.95 * blade.half))
    drawOar(builder, oarPose(lines[0], handle, blade), oarPose(lines[1], handle, blade), tones.oar, clamp(0.008 * length, 0.022, 0.06))
    // His left is to starboard, as he faces aft.
    lines.forEach((line, pose) => {
      if (pair) hands[pose][side < 0 ? 0 : 1] = line.grip
      else {
        const [outer, inner] = [plus(line.grip, scale(line.direction, 0.14)), plus(line.grip, scale(line.direction, -0.14))]
        hands[pose] = side < 0 ? [outer, inner] : [inner, outer]
      }
    })
  }
  const feet = [[x - 0.5, y - 0.12], [x - 0.5, y + 0.12]].map(([fx, fy]) => [fx, fy, sole(frame, fx, person.at) + ankle])
  const pelvis = [x, y, seated + 0.1]
  drawBody(builder, body({ pelvis, heading: Math.PI, lean: 0.42, feet, hands: hands[0], reach: true, seated: true }),
    body({ pelvis, heading: Math.PI, lean: -0.22, feet, hands: hands[1], reach: true, seated: true }), tones)
}

/**
 * A paddler seated low facing the bow, working a single-bladed paddle of 1.4 m on the oar's side with nothing to rest
 * it on. At the catch the blade dips into the water ahead of the hips, just outboard of the gunwale, the shaft leaning
 * in to the upper hand over the boat's middle; the pull draws the blade aft past the hips.
 * @param {Builder} builder @param {HullFrame} frame @param {Person} person @param {Tones} tones
 */
function paddler(builder, frame, person, tones) {
  const side = person.oarSide ?? -1
  const [x, y] = place(frame, person)
  const seated = seat(frame, person.at)
  const [length, blade] = [1.4, { half: 0.08, length: 0.45 }]
  /** The paddle with its blade's tip at the water `ahead` of the hips. @param {number} ahead @returns {Oar} */
  const paddle = ahead => {
    const t = clamp((x + ahead) / frame.length + 0.5, 0, 1)
    const tip = [x + ahead, side * (frame.half(t, side) + 0.12), 0.02]
    const along = unit(minus([x + ahead / 2, side * 0.1 * frame.half(t, side), seated + 0.75], tip))
    return {
      handle: plus(tip, scale(along, length)), root: plus(tip, scale(along, blade.length)), tip,
      width: scale(unit(cross(along, [1, 0, 0])), blade.half),
    }
  }
  const [rest, stroke] = [paddle(0.55), paddle(-0.15)]
  drawOar(builder, rest, stroke, tones.oar, 0.025)
  // The upper hand on the grip, the lower hand on the shaft above the blade; the lower is the one on the paddle's side.
  const handsOn = (/** @type {Oar} */ oar) => {
    const upper = plus(oar.handle, scale(unit(minus(oar.tip, oar.handle)), 0.04))
    const lower = plus(oar.root, scale(unit(minus(oar.handle, oar.root)), 0.3))
    return side < 0 ? [upper, lower] : [lower, upper]
  }
  const feet = [[x + 0.45, y + 0.12], [x + 0.45, y - 0.12]].map(([fx, fy]) => [fx, fy, sole(frame, fx, person.at) + ankle])
  const pelvis = [x, y, seated + 0.1]
  // The catch turns the shoulders to bring the lower hand forward on the paddle's side; the pull turns them back.
  drawBody(builder, body({ pelvis, heading: 0, lean: 0.3, turn: -side * 0.3, feet, hands: handsOn(rest), reach: true, seated: true }),
    body({ pelvis, heading: 0, lean: 0.05, turn: side * 0.15, feet, hands: handsOn(stroke), reach: true, seated: true }), tones)
}

/** A sailor or passenger standing, facing the bow. @param {Builder} builder @param {HullFrame} frame @param {Person} person @param {Tones} tones */
function stander(builder, frame, person, tones) {
  const [x, y] = place(frame, person)
  const feet = ground(frame, x)
  const hands = [[x + 0.04, y + 0.24, feet + 0.82], [x + 0.04, y - 0.24, feet + 0.82]]
  drawBody(builder, body({ pelvis: [x, y, feet + pelvisHeight], heading: 0, lean: 0, feet: standing(frame, person), hands }), undefined, tones)
}

/** A passenger seated facing the bow, hands in the lap. @param {Builder} builder @param {HullFrame} frame @param {Person} person @param {Tones} tones */
function sitter(builder, frame, person, tones) {
  const [x, y] = place(frame, person)
  const seated = seat(frame, person.at)
  const feet = [[x + 0.45, y + 0.12], [x + 0.45, y - 0.12]].map(([fx, fy]) => [fx, fy, sole(frame, fx, person.at) + ankle])
  const hands = [[x + 0.3, y + 0.13, seated + 0.2], [x + 0.3, y - 0.13, seated + 0.2]]
  drawBody(builder, body({ pelvis: [x, y, seated + 0.1], heading: 0, lean: -0.05, feet, hands, seated: true }), undefined, tones)
}

/**
 * The helmsman at the stern, facing the bow: one hand on a tiller from the rudder head, or both on a small wheel on a
 * post before him.
 * @param {Builder} builder @param {HullFrame} frame @param {Person} person @param {Tones} tones @param {boolean} wheel
 */
function helmsman(builder, frame, person, tones, wheel) {
  const [x, y] = place(frame, person)
  const feet = ground(frame, x)
  const pelvis = [x, y, feet + pelvisHeight]
  if (wheel) {
    const centre = [x + 0.5, y, feet + 1.05]
    rod(builder, [x + 0.52, y, feet - 0.02], [x + 0.52, y, centre[2] - 0.02], 0.06, tones.post, { sides: 4 })
    ring(builder, centre, 0.22, tones.post)
    const hands = [[x + 0.47, y + 0.17, centre[2] + 0.06], [x + 0.47, y - 0.17, centre[2] + 0.06]]
    drawBody(builder, body({ pelvis, heading: 0, lean: 0.08, feet: standing(frame, person), hands }), undefined, tones)
    return
  }
  // The tiller comes forward from the rudder head, rising above the stern, to the hand on the side nearer the middle
  // of the hull.
  const inward = y > 0 ? -1 : 1
  const grip = [x + 0.15, y + inward * 0.22, feet + 0.86]
  const stern = frame.x(0) + 0.1
  const head = [stern, 0, Math.max(frame.gunwale(0.02) + 0.05, grip[2] - 0.12)]
  rod(builder, [stern, 0, frame.gunwale(0.02) - 0.1], head, 0.06, tones.post, { endRadius: 0.05, sides: 4 })
  const along = unit(minus(grip, head))
  rod(builder, head, plus(grip, scale(along, 0.12)), 0.045, tones.post, { endRadius: 0.03, sides: 4 })
  const rest = [x + 0.04, y - inward * 0.24, feet + 0.82]
  const hands = inward > 0 ? [grip, rest] : [rest, grip]
  drawBody(builder, body({ pelvis, heading: 0, lean: 0.05, feet: standing(frame, person), hands }), undefined, tones)
}

/** Ankles a little apart, under a person standing facing the bow. @param {HullFrame} frame @param {Person} person */
function standing(frame, person) {
  const [x, y] = place(frame, person)
  return [[x + 0.02, y + 0.1], [x + 0.02, y - 0.1]].map(([fx, fy]) => [fx, fy, sole(frame, fx, person.at) + ankle])
}

/**
 * A straight oar resting at `pivot` and held at `grip` (in plan), long enough from the grip to reach `tipZ` beyond the
 * pivot: where the grip lies and the oar's direction from it towards the blade.
 * @param {number[]} pivot @param {number[]} grip @param {number} length From the grip to the blade's tip.
 * @param {number} tipZ
 */
function oarLine(pivot, grip, length, tipZ) {
  const plan = Math.max(0.05, Math.hypot(grip[0] - pivot[0], grip[1] - pivot[1]))
  const drop = pivot[2] - tipZ
  // The grip rises above the pivot as far as the tip falls below it, in the ratio of the oar's two parts.
  let rise = drop * plan / Math.max(0.35 * length, length - plan)
  for (let k = 0; k < 8; k++) {
    const inboard = Math.hypot(plan, rise)
    rise = drop * inboard / Math.max(0.35 * length, length - inboard)
  }
  const held = [grip[0], grip[1], pivot[2] + rise]
  return { grip: held, direction: unit(minus(pivot, held)), length }
}

/**
 * The oar's handle end, its blade's root and tip, and the blade's breadth, standing upright in the water.
 * @param {ReturnType<typeof oarLine>} line @param {number} handle @param {{half: number, length: number}} blade
 * @returns {Oar}
 */
function oarPose({ grip, direction, length }, handle, blade) {
  const tip = plus(grip, scale(direction, length))
  const face = unit([-direction[1], direction[0], 0])
  return {
    handle: plus(grip, scale(direction, -handle)),
    root: plus(tip, scale(direction, -blade.length)),
    tip,
    width: scale(unit(cross(direction, face)), blade.half),
  }
}

/**
 * The oar's loom as a rod and its blade as a flat plate seen from both sides, at rest and at the end of the stroke.
 * @param {Builder} builder @param {Oar} rest @param {Oar} stroke @param {number[]} colour @param {number} radius
 */
function drawOar(builder, rest, stroke, colour, radius) {
  rod(builder, rest.handle, rest.root, radius, colour, { endRadius: radius * 0.8, sides: 5, strokeFrom: stroke.handle, strokeTo: stroke.root })
  const plate = (/** @type {Oar} */ oar) => [minus(oar.root, scale(oar.width, 0.55)), minus(oar.tip, oar.width), plus(oar.tip, oar.width),
    plus(oar.root, scale(oar.width, 0.55))]
  const [front, end] = [plate(rest), plate(stroke)]
  builder.face(front, colour, 'timber', { stroke: end })
  builder.face(front.toReversed(), colour, 'timber', { stroke: end.toReversed() })
}

/**
 * The forcola: a carved walnut post standing on the gunwale and leaning outboard, its head shaped round the notch the
 * oar rests in, with a horn forward.
 * @param {Builder} builder @param {HullFrame} frame @param {number} t @param {number[]} notch @param {number} side
 * @param {number[]} colour
 */
function forcola(builder, frame, t, notch, side, colour) {
  const [x, y, z] = notch
  const base = [x + 0.03, side * Math.max(0, frame.half(t, side) - 0.02), frame.gunwale(t) - 0.03]
  const neck = [x + 0.05, y, z - 0.07]
  const top = [x + 0.02, y, z + 0.13]
  const fore = [1, 0, 0]
  section(builder, base, neck, fore, [0.055, 0.03], [0.045, 0.028], colour, 'timber', { sides: 4 })
  section(builder, neck, top, fore, [0.05, 0.032], [0.075, 0.032], colour, 'timber', { sides: 4, cap: true })
  section(builder, [x + 0.07, y, z + 0.08], [x + 0.15, y, z + 0.17], fore, [0.025, 0.025], [0.014, 0.014], colour, 'timber', { sides: 3 })
}

/** A wheel's rim, facing aft. @param {Builder} builder @param {number[]} centre @param {number} radius @param {number[]} colour */
function ring(builder, centre, radius, colour) {
  const sides = 8
  const point = (/** @type {number} */ k, /** @type {number} */ r) => {
    const angle = 2 * Math.PI * k / sides
    return plus(centre, [0, r * Math.cos(angle), r * Math.sin(angle)])
  }
  for (let k = 0; k < sides; k++) {
    const quad = [point(k, radius), point(k + 1, radius), point(k + 1, radius * 0.82), point(k, radius * 0.82)]
    builder.face(quad, colour, 'timber')
    builder.face(quad.toReversed(), colour, 'timber')
  }
}

/**
 * Where a person's joints lie in one pose: the upper body leant forward and turned from the pelvis, each leg bent to
 * reach its ankle and each arm to reach its hand. A rower leans further when the hands would be out of reach.
 * @param {object} stance
 * @param {number[]} stance.pelvis
 * @param {number} stance.heading The way the person faces, in radians from the bow towards port.
 * @param {number} stance.lean How far the upper body leans forward, in radians.
 * @param {number} [stance.turn] How far the upper body turns to the left.
 * @param {number[][]} stance.feet The left and right ankles.
 * @param {number[][]} stance.hands The left and right hands.
 * @param {boolean} [stance.reach]
 * @param {boolean} [stance.seated]
 * @returns {Body}
 */
function body({ pelvis, heading, lean, turn = 0, feet, hands, reach = false, seated = false }) {
  const forward = [Math.cos(heading), Math.sin(heading), 0]
  const left = [-Math.sin(heading), Math.cos(heading), 0]
  // A standing person's hips sink as far as the legs need to reach both feet.
  const legReach = 0.985 * (thigh + shin)
  const hipsAt = (/** @type {number[]} */ centre, /** @type {number} */ side) => plus(centre, [left[0] * side * 0.09, left[1] * side * 0.09, -0.05])
  if (!seated) {
    for (const [k, foot] of feet.entries()) {
      const hip = hipsAt(pelvis, k ? -1 : 1)
      const level = Math.hypot(hip[0] - foot[0], hip[1] - foot[1])
      const highest = foot[2] + Math.sqrt(Math.max(0, legReach ** 2 - level ** 2)) + 0.05
      pelvis = [pelvis[0], pelvis[1], Math.min(pelvis[2], highest)]
    }
  }
  const upper = (/** @type {number} */ bend) => {
    const yaw = heading + turn
    const ahead = [Math.cos(yaw), Math.sin(yaw), 0]
    const across = [-Math.sin(yaw), Math.cos(yaw), 0]
    const up = [ahead[0] * Math.sin(bend), ahead[1] * Math.sin(bend), Math.cos(bend)]
    const front = [ahead[0] * Math.cos(bend), ahead[1] * Math.cos(bend), -Math.sin(bend)]
    const point = (/** @type {number} */ f, /** @type {number} */ l, /** @type {number} */ u) =>
      plus(pelvis, plus(scale(front, f), plus(scale(across, l), scale(up, u))))
    return { point, across, up, front }
  }
  let frame = upper(lean)
  const arm = 0.985 * (upperArm + forearm)
  const within = (/** @type {typeof frame} */ f) => [1, -1].every((side, k) => distance(f.point(0, side * shoulder, 0.43), hands[k]) <= arm)
  for (let k = 0; reach && k < 10 && !within(frame); k++) frame = upper(lean += 0.05)
  const { point, across, up, front } = frame
  /** @type {Record<string, number[]>} */
  const at = {
    hips: point(0, 0, -0.1), waist: point(0, 0, 0.07), chest: point(0, 0, 0.47),
    neck: point(0.01, 0, 0.44), throat: point(0.02, 0, 0.58),
    jaw: point(0.02, 0, 0.56), cheek: point(0.02, 0, 0.66), crown: point(0.02, 0, 0.755), top: point(0.015, 0, 0.79),
    band: point(0.025, 0, 0.695), capTop: point(0.01, 0, 0.765), fold: point(0, 0, 0.755), capTip: point(-0.1, 0, 0.735),
    sashFoot: point(0, 0, 0.01), sashTop: point(0, 0, 0.13), knot: point(0, 0.17, 0.06), sashEnd: point(0.01, 0.19, -0.15),
  }
  for (const [k, side] of [[0, 1], [1, -1]]) {
    const name = k ? 'Right' : 'Left'
    const hip = hipsAt(pelvis, side)
    const foot = feet[k]
    at['hip' + name] = hip
    at['knee' + name] = bend(hip, foot, thigh, shin, seated ? plus(forward, [0, 0, 1]) : plus(forward, scale(left, side * 0.15)))
    at['ankle' + name] = foot
    at['heel' + name] = plus(foot, plus(scale(forward, -0.06), [0, 0, -0.045]))
    at['toe' + name] = plus(foot, plus(scale(forward, 0.17), [0, 0, -0.05]))
    const top = point(0, side * shoulder, 0.43)
    const toward = minus(hands[k], top)
    const hand = Math.hypot(...toward) > arm ? plus(top, scale(unit(toward), arm)) : hands[k]
    at['shoulder' + name] = top
    at['elbow' + name] = bend(top, hand, upperArm, forearm, plus(scale(up, -1), plus(scale(front, -0.4), scale(across, side * 0.6))))
    at['hand' + name] = hand
  }
  return { at, across, legsAcross: left }
}

/**
 * The joint between two bones of a limb from `root` to `end`, bent towards `pole`.
 * @param {number[]} root @param {number[]} end @param {number} first @param {number} second @param {number[]} pole
 */
function bend(root, end, first, second, pole) {
  const span = minus(end, root)
  const reach = clamp(Math.hypot(...span), Math.abs(first - second) + 1e-3, first + second - 1e-3)
  const axis = unit(span)
  const along = (first * first - second * second + reach * reach) / (2 * reach)
  const out = Math.sqrt(Math.max(0, first * first - along * along))
  let side = minus(pole, scale(axis, dot(pole, axis)))
  if (Math.hypot(...side) < 1e-6) side = Math.abs(axis[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]
  return plus(root, plus(scale(axis, along), scale(unit(side), out)))
}

/**
 * The figure: legs and shoes, hips and a torso in its clothes, arms with bare forearms and hands, the neck, the head
 * with its hair, and a cap and a sash where they have colours. A rower passes the body at the end of the stroke.
 * @param {Builder} builder @param {Body} rest @param {Body | undefined} stroke @param {Tones} tones
 */
function drawBody(builder, rest, stroke, tones) {
  /**
   * @param {string} a @param {string} b @param {number[]} from @param {number[]} to @param {number[]} colour
   * @param {{finish?: import('./boat-mesh.js').Finish, sides?: number, cap?: boolean, legs?: boolean, phase?: number,
   *   front?: number[]}} [options]
   */
  const part = (a, b, from, to, colour, { finish = 'cloth', sides = 5, cap = false, legs = false, phase = 0, front } = {}) => {
    const across = (/** @type {Body} */ pose) => legs ? pose.legsAcross : pose.across
    section(builder, rest.at[a], rest.at[b], across(rest), from, to, colour, finish, {
      sides, cap, phase, front, stroke: stroke && [stroke.at[a], stroke.at[b], across(stroke)],
    })
  }
  for (const name of ['Left', 'Right']) {
    part('hip' + name, 'knee' + name, [0.075, 0.075], [0.055, 0.055], tones.legs, { legs: true })
    part('knee' + name, 'ankle' + name, [0.055, 0.055], [0.04, 0.04], tones.legs, { legs: true })
    part('heel' + name, 'toe' + name, [0.045, 0.045], [0.04, 0.035], tones.shoes, { legs: true, sides: 4, phase: Math.PI / 4, finish: 'cloth' })
    part('shoulder' + name, 'elbow' + name, [0.05, 0.05], [0.042, 0.042], tones.clothes)
    part('elbow' + name, 'hand' + name, [0.04, 0.04], [0.03, 0.03], tones.skin, { finish: 'skin' })
  }
  part('hips', 'waist', [0.17, 0.11], [0.155, 0.1], tones.legs, { sides: 6 })
  part('waist', 'chest', [0.155, 0.1], [0.19, 0.115], tones.clothes, { sides: 6, cap: true })
  if (tones.sash) {
    // Wound round the waist over the shirt and knotted at the left hip, its ends hanging.
    part('sashFoot', 'sashTop', [0.168, 0.11], [0.172, 0.112], tones.sash, { sides: 6 })
    part('knot', 'sashEnd', [0.012, 0.035], [0.01, 0.04], tones.sash, { sides: 4 })
  }
  part('neck', 'throat', [0.05, 0.05], [0.045, 0.045], tones.skin, { finish: 'skin', sides: 4 })
  // Turned so one side faces forward: the face in front, the hair behind.
  const face = Math.PI / 10
  part('jaw', 'cheek', [0.06, 0.07], [0.085, 0.095], tones.hair, { finish: 'skin', phase: face, front: tones.skin })
  part('cheek', 'crown', [0.085, 0.095], [0.06, 0.065], tones.hair, { finish: 'skin', phase: face, front: tones.skin })
  // A soft cap pulled down round the head, its loose top folded over and drooping behind, closed at the fold; bare, the
  // top of the head is hair.
  if (tones.cap) {
    part('band', 'capTop', [0.08, 0.088], [0.068, 0.074], tones.cap, { phase: face, cap: true })
    part('capTip', 'fold', [0.005, 0.005], [0.055, 0.055], tones.cap, { phase: face, cap: true })
  } else {
    part('crown', 'top', [0.06, 0.065], [0.03, 0.035], tones.hair, { finish: 'skin', phase: face, cap: true })
  }
}

/**
 * A part of the body or a carved post between two points, its section an ellipse `width` across and `depth` front to
 * back at each end, its sides smooth, its far end closed when `cap` is set; and its ends at the end of a stroke. A
 * `front` colour paints the sides facing forward, towards `across` × (`to` − `from`).
 * @param {Builder} builder @param {number[]} from @param {number[]} to @param {number[]} across
 * @param {number[]} start Width and depth at `from`. @param {number[]} end Width and depth at `to`.
 * @param {number[]} colour @param {import('./boat-mesh.js').Finish} finish
 * @param {{sides?: number, cap?: boolean, phase?: number, front?: number[], stroke?: (number[])[]}} [options] The
 *   stroke's `from`, `to` and `across`.
 */
function section(builder, from, to, across, start, end, colour, finish, { sides = 5, cap = false, phase = 0, front, stroke } = {}) {
  const rings = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ side) => {
    const axis = unit(minus(b, a))
    let p = minus(side, scale(axis, dot(side, axis)))
    if (Math.hypot(...p) < 1e-6) p = Math.abs(axis[2]) < 0.9 ? cross(axis, [0, 0, 1]) : cross(axis, [1, 0, 0])
    p = unit(p)
    const q = cross(axis, p)
    const angles = Array.from({ length: sides }, (_, k) => phase + 2 * Math.PI * k / sides)
    const corner = (/** @type {number[]} */ centre, /** @type {number[]} */ [w, d], /** @type {number} */ angle) =>
      plus(centre, plus(scale(p, w * Math.cos(angle)), scale(q, d * Math.sin(angle))))
    const [w, d] = [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2]
    return {
      a: angles.map(angle => corner(a, start, angle)),
      b: angles.map(angle => corner(b, end, angle)),
      normals: angles.map(angle => unit(plus(scale(p, d * Math.cos(angle)), scale(q, w * Math.sin(angle))))),
    }
  }
  const shape = rings(from, to, across)
  const moved = stroke && rings(stroke[0], stroke[1], stroke[2])
  for (let k = 0; k < sides; k++) {
    const l = (k + 1) % sides
    const corners = [shape.a[k], shape.a[l], shape.b[l], shape.b[k]]
    const normals = [shape.normals[k], shape.normals[l], shape.normals[l], shape.normals[k]]
    // Forward is -q, at three quarters of a turn: a side whose middle lies in that half takes the front colour.
    const forward = front && Math.sin(phase + 2 * Math.PI * (k + 0.5) / sides) < 0
    builder.face(corners, forward ? front : colour, finish, { normals, stroke: moved && [moved.a[k], moved.a[l], moved.b[l], moved.b[k]] })
  }
  if (cap) builder.face(shape.b, colour, finish, { stroke: moved?.b })
}

/** A colour moved a share of the way to another. @param {number[]} colour @param {number} share @param {string} hex */
const mix = (colour, share, hex) => new Color().fromArray(colour).lerp(new Color(hex), share).toArray()
/** @param {number} value @param {number} low @param {number} high */
const clamp = (value, low, high) => Math.min(high, Math.max(low, value))
/** @param {number[]} a @param {number[]} b */
const plus = (a, b) => a.map((value, i) => value + b[i])
/** @param {number[]} a @param {number[]} b */
const minus = (a, b) => a.map((value, i) => value - b[i])
/** @param {number[]} a @param {number} factor */
const scale = (a, factor) => a.map(value => value * factor)
/** @param {number[]} a @param {number[]} b */
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
/** @param {number[]} a @param {number[]} b */
const distance = (a, b) => Math.hypot(...minus(a, b))
/** @param {number[]} u @param {number[]} v */
const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
/** @param {number[]} a */
const unit = a => scale(a, 1 / (Math.hypot(...a) || 1))
