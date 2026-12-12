// A boat's masts, yards and sails, sized from the type's form (src/boat-forms.js) after the rig its record names: the
// lug sail of the lagoon barges and the Adriatic coasters, laced to a yard peaked up aft and spread by a boom; the
// lateen of galleys, tartane and the early round ships, a triangle hung from a long yard whose low end comes down
// towards the bow; the square sails of cogs, carracks and ships, one below each yard; and the bare pole masts of
// steamers. A boat under way on open water sets its sails, bellied to leeward; one moored or in a canal carries them
// furled. Model space as there.
import { box, rgb, rod } from './boat-mesh.js'

/** @typedef {import('./boat-mesh.js').Builder} Builder */
/** @typedef {import('./boat-mesh.js').HullFrame} HullFrame */
/** @typedef {import('./boat-forms.js').BoatForm} BoatForm */
/** @typedef {{at: number, heightM: number, rig: 'lateen' | 'square' | 'lug' | 'pole', yardM?: number}} Mast */
/**
 * What the parts of a rig share.
 * @typedef {object} Kit
 * @property {Builder} builder
 * @property {HullFrame} frame
 * @property {boolean} high
 * @property {boolean} set Whether the sails are set, or furled.
 * @property {number[]} spar
 * @property {number[]} sail
 * @property {number[]} rope
 */

// Weathered canvas, for a sail whose record names no colour.
const canvas = '#d4c9ad'
// The tarred hemp of the standing rigging.
const tarred = '#2b2621'
const degrees = Math.PI / 180
// Set sails stand at an angle to the hull and belly out to leeward, here to starboard (-y).
const leeward = -1

/**
 * @param {Builder} builder @param {BoatForm} form @param {HullFrame} frame
 * @param {{sails: 'set' | 'furled', detail: 'high' | 'low'}} options
 */
export function rigTriangles(builder, form, frame, { sails, detail }) {
  const masts = form.masts ?? []
  if (!masts.length) return
  /** @type {Kit} */
  const kit = {
    builder, frame, high: detail === 'high', set: sails === 'set',
    spar: rgb(form.colours.rig ?? '#3b3029'), sail: rgb(form.colours.sail ?? canvas), rope: rgb(tarred),
  }
  const aftmost = masts.reduce((aft, mast) => mast.at < aft.at ? mast : aft)
  for (const mast of masts) {
    // A steamer's pole mast stands bare.
    if (mast.rig === 'pole') pole(kit, mast, 0.5)
    else if (mast.rig === 'lug') lugMast(kit, mast)
    else if (mast.rig === 'lateen') lateenMast(kit, mast)
    // A ship of three masts carries a fore-and-aft spanker on her aftmost, square-rigged one.
    else squareMast(kit, mast, masts.length >= 3 && mast === aftmost && !oldSquare(mast))
  }
  // Ships, cogs, carracks and the larger coasters carry a bowsprit; the lateen rigs and the small luggers none.
  const fore = masts.filter(mast => mast.rig !== 'pole').reduce((/** @type {Mast | undefined} */ first, mast) =>
    !first || mast.at > first.at ? mast : first, undefined)
  if (form.hull === 'round' && form.lengthM >= 18 && fore && masts.some(mast => ['square', 'lug'].includes(mast.rig))) {
    bowsprit(kit, fore)
  }
}

/** @param {Mast} mast */
const mastRadius = mast => Math.max(0.05, 0.011 * mast.heightM)
/** @param {number} yard */
const yardRadius = yard => clamp(0.0075 * yard, 0.035, 0.3)
// A medieval or Renaissance square rig spreads a deep course on a yard more than three fifths of its mast's height,
// with at most a small topsail above; a later ship's courses are shallower, under topsails and topgallants.
/** @param {Mast} mast */
const oldSquare = mast => (mast.yardM ?? 0) / mast.heightM >= 0.6

/** The mast as a tapered pole from the deck to its head, and its cap. @param {Kit} kit @param {Mast} mast @param {number} [taper] */
function pole(kit, mast, taper = 0.6) {
  const { builder, frame, high, spar } = kit
  const [x, deck, r] = [frame.x(mast.at), frame.deck(mast.at), mastRadius(mast)]
  rod(builder, [x, 0, deck], [x, 0, mast.heightM], r, spar, { endRadius: r * taper, sides: high ? 8 : 4 })
  if (high) truck(kit, x, mast.heightM, r * taper)
}

/** The cap on a masthead. @param {Kit} kit @param {number} x @param {number} z @param {number} r */
function truck(kit, x, z, r) {
  const s = r * 1.5
  box(kit.builder, [x - s, -s, z - 2.5 * s], [x + s, s, z + s], shade(kit.spar, 0.7), 'timber')
}

/**
 * The lug sail ("vela al terzo"): a yard slung a little below the masthead about a third of its length from its fore
 * end and peaked up aft, the sail laced between it and a boom low over the deck.
 * @param {Kit} kit @param {Mast} mast
 */
function lugMast(kit, mast) {
  const { frame, high, set } = kit
  const [x, deck, r] = [frame.x(mast.at), frame.deck(mast.at), mastRadius(mast)]
  const above = mast.heightM - deck
  const yard = mast.yardM ?? 0.7 * above
  const ry = yardRadius(yard)
  pole(kit, mast)
  const peak = 32 * degrees
  const sling = deck + 0.84 * above
  const boomZ = deck + clamp(0.1 * above, 0.7, 1.6)
  const turn = swing(x, set ? 14 * degrees : 0, leeward * (r + ry))
  const throat = turn([x + 0.28 * yard * Math.cos(peak), 0, sling - 0.28 * yard * Math.sin(peak)])
  const head = turn([x - 0.72 * yard * Math.cos(peak), 0, sling + 0.72 * yard * Math.sin(peak)])
  const tack = turn([x + 0.1 * yard, 0, boomZ])
  const clew = turn([x - 0.86 * yard, 0, boomZ + 0.04 * yard])
  sparBetween(kit, tack, clew, ry * 0.85)
  if (set) {
    sparBetween(kit, throat, head, ry)
    sheet(kit, [throat, head, clew, tack], [Math.sin(14 * degrees), leeward * Math.cos(14 * degrees), 0], 0.08 * yard, [4, 3])
  } else {
    furl(kit, throat, head, ry, clamp(0.025 * yard, 0.1, 0.5), -1)
  }
  if (high) shrouds(kit, mast, sling - 0.15 * yard * Math.sin(peak), 1)
}

/**
 * The lateen: a long yard slung at or below the masthead, its fore end hauled down towards the bow and its peak
 * rising high aft, with a triangular sail from the yard down to a clew aft.
 * @param {Kit} kit @param {Mast} mast
 */
function lateenMast(kit, mast) {
  const { frame, high, set } = kit
  const [x, deck, r] = [frame.x(mast.at), frame.deck(mast.at), mastRadius(mast)]
  const above = mast.heightM - deck
  const yard = mast.yardM ?? above
  const ry = yardRadius(yard)
  pole(kit, mast)
  // The yard is slung 55% of its length from its fore end, steep enough for that end to come down near the deck,
  // and lower on the mast when it is short for it.
  const fore = 0.55 * yard
  const tackZ = deck + clamp(0.12 * above, 1.2, 3)
  const top = mast.heightM - 0.04 * above
  const sin = clamp((top - tackZ) / fore, Math.sin(15 * degrees), Math.sin(55 * degrees))
  const cos = Math.sqrt(1 - sin * sin)
  const sling = Math.min(top, tackZ + fore * sin)
  const turn = swing(x, set ? 10 * degrees : 0, leeward * (r + ry))
  const tack = turn([x + fore * cos, 0, sling - fore * sin])
  const peak = turn([x - (yard - fore) * cos, 0, sling + (yard - fore) * sin])
  if (set) {
    sparBetween(kit, tack, peak, ry)
    const clewX = x - (yard - fore) * cos - 0.1 * yard
    const clewT = clamp(mast.at + (clewX - x) / frame.length, 0, 1)
    const clew = turn([clewX, 0, frame.deck(clewT) + clamp(0.08 * above, 0.9, 2.2)])
    sheet(kit, [tack, peak, clew], [Math.sin(10 * degrees), leeward * Math.cos(10 * degrees), 0], 0.07 * yard, 4)
  } else {
    furl(kit, tack, peak, ry, clamp(0.02 * yard, 0.1, 0.55), -1)
  }
  if (high) shrouds(kit, mast, sling - 0.6, 2)
}

/**
 * Square sails, each hung from its yard and sheeted to the yard below or, for the course, to the ship's side, the
 * yards braced round and the sails bellied forward. A medieval mast carries a round top at its head; a later one is
 * built up of a lower mast, topmast and topgallant mast, with tops and crosstrees at the joins.
 * @param {Kit} kit @param {Mast} mast @param {boolean} spanker Whether the mast carries a spanker instead of a course.
 */
function squareMast(kit, mast, spanker) {
  const { builder, frame, high, set, spar } = kit
  const [x, deck, r] = [frame.x(mast.at), frame.deck(mast.at), mastRadius(mast)]
  const above = mast.heightM - deck
  const yard = mast.yardM ?? 0.55 * mast.heightM
  const old = oldSquare(mast)
  /** @type {number[][]} The height of each yard as a share of the mast above the deck, and its length as a share. */
  const tiers = old ? (mast.heightM >= 22 ? [[0.6, 1], [0.9, 0.45]] : [[0.74, 1]])
    : above >= 20 ? [[0.4, 1], [0.66, 0.8], [0.88, 0.55]] : above >= 12 ? [[0.5, 1], [0.84, 0.75]] : [[0.8, 1]]
  // Where each piece of the mast ends, as a share of the mast above the deck.
  const heads = old || !high ? [1] : tiers.length === 3 ? [0.5, 0.78, 1] : tiers.length === 2 ? [0.62, 1] : [1]
  const z = (/** @type {number} */ share) => deck + share * above
  const radiusAt = (/** @type {number} */ share) => r * (1 - 0.6 * share)
  heads.forEach((head, k) => {
    const from = k ? heads[k - 1] - 0.04 : 0
    rod(builder, [x, 0, z(from)], [x, 0, z(head)], radiusAt(from), spar, { endRadius: radiusAt(head), sides: high ? 8 : 4 })
    if (!high) return
    if (k < heads.length - 1) {
      // A top on the lower masthead, crosstrees higher up.
      const [across, along] = k ? [0.12 * yard, 0.07 * yard] : [0.2 * yard, 0.12 * yard]
      box(builder, [x - along, -across / 2, z(head) - 0.015 * above], [x + along * 0.6, across / 2, z(head)], shade(spar, 0.8), 'timber')
    } else {
      truck(kit, x, z(head), radiusAt(head))
    }
  })
  if (high && old) {
    // The round top of a cog or carrack, a little above the course yard.
    const at = z(tiers[0][0] + 0.08)
    const radius = clamp(0.06 * yard, 0.5, 1.3)
    rod(builder, [x, 0, at], [x, 0, at + clamp(0.05 * above, 0.6, 1.2)], radius, shade(spar, 0.8), { sides: 8 })
    disc(kit, [x, 0, at + 0.1], radius * 0.98, shade(spar, 0.6), 8)
  }

  const brace = set ? 20 * degrees : 0
  const yards = tiers.map(([height, share]) => ({ z: z(height), length: share * yard, ry: yardRadius(share * yard) }))
  yards.forEach((spread, k) => {
    const offset = radiusAt(tiers[k][0]) + spread.ry
    const turn = swing(x, brace, 0, offset)
    const half = spread.length / 2
    const [port, starboard] = [turn([x, half, spread.z]), turn([x, -half, spread.z])]
    // The mizzen of a ship with a spanker sets no course; every other yard carries its sail, furled along its top.
    const bare = spanker && k === 0
    if (!set && !bare) furl(kit, port, starboard, spread.ry, clamp(0.014 * spread.length, 0.06, 0.35), 1)
    else sparBetween(kit, port, starboard, spread.ry)
    if (!set || bare) return
    const sail = swing(x, brace, 0, offset + spread.ry)
    const below = yards[k - 1]
    const footZ = below ? below.z + below.ry : deck + clamp(0.13 * above, 1.2, 4)
    const foot = below ? 0.48 * below.length : 0.525 * spread.length
    const top = spread.z - spread.ry
    sheet(kit, [sail([x, half * 0.96, top]), sail([x, -half * 0.96, top]), sail([x, -foot, footZ]), sail([x, foot, footZ])],
      [Math.cos(brace), Math.sin(brace), 0], 0.1 * spread.length, [3, 3])
  })
  if (spanker) spankerSail(kit, mast, yard)
  if (high) {
    const lower = heads.length > 1 ? z(heads[0]) : z(tiers[0][0])
    shrouds(kit, mast, lower, 3)
    if (heads.length > 1) backstays(kit, mast, z(heads[1]))
    stays(kit, mast, lower)
  }
}

/**
 * A ship's spanker: a gaff and a boom aft of the mizzen, with a four-sided sail between them.
 * @param {Kit} kit @param {Mast} mast @param {number} yard
 */
function spankerSail(kit, mast, yard) {
  const { frame, set } = kit
  const [x, deck, r] = [frame.x(mast.at), frame.deck(mast.at), mastRadius(mast)]
  const above = mast.heightM - deck
  const angle = 12 * degrees
  const turn = swing(x, set ? angle : 0, leeward * r * 0.6, -r)
  const [gaff, boom] = [0.42 * yard, 0.75 * yard]
  const rise = 30 * degrees
  const throat = turn([x, 0, deck + 0.47 * above])
  const peak = turn([x - gaff * Math.cos(rise), 0, deck + 0.47 * above + gaff * Math.sin(rise)])
  const tack = turn([x, 0, deck + clamp(0.1 * above, 1.4, 3)])
  const clew = turn([x - boom, 0, deck + clamp(0.1 * above, 1.4, 3) + 0.4])
  const ry = yardRadius(boom) * 0.8
  sparBetween(kit, throat, peak, ry)
  if (set) {
    sparBetween(kit, tack, clew, ry)
    sheet(kit, [throat, peak, clew, tack], [Math.sin(angle), leeward * Math.cos(angle), 0], 0.07 * boom, [3, 3])
  } else {
    furl(kit, tack, clew, ry, clamp(0.016 * boom, 0.08, 0.4), 1)
  }
}

/**
 * The bowsprit over the stem, steeved up, with its stay to the foremast; and on a ship, a jib from its end to the
 * foremast, set or stowed along it.
 * @param {Kit} kit @param {Mast} fore
 */
function bowsprit(kit, fore) {
  const { frame, high, set } = kit
  const old = fore.rig === 'square' && oldSquare(fore)
  const lug = fore.rig === 'lug'
  const steeve = (old ? 30 : lug ? 10 : 22) * degrees
  const outboard = (old ? 0.18 : lug ? 0.28 : 0.3) * frame.length
  const radius = mastRadius(fore) * 0.8
  const stem = [frame.x(1), 0, frame.gunwale(1) + radius]
  const direction = [Math.cos(steeve), 0, Math.sin(steeve)]
  // Its heel rests on the foredeck, short of the stem.
  const inboard = clamp((stem[2] - frame.deck(0.94) - radius) / Math.sin(steeve), 0.3, 0.1 * frame.length)
  const heel = plus(stem, scale(direction, -inboard))
  const tip = plus(stem, scale(direction, outboard))
  rod(kit.builder, heel, tip, radius, kit.spar, { endRadius: radius * 0.45, sides: high ? 6 : 3 })

  const [x, deck] = [frame.x(fore.at), frame.deck(fore.at)]
  const above = fore.heightM - deck
  const masthead = [x, 0, deck + 0.8 * above]
  const tack = plus(stem, scale(direction, 0.95 * outboard))
  if (high) rod(kit.builder, tip, masthead, ropeRadius(fore), kit.rope, { sides: 3 })
  // A cog's or carrack's bowsprit only led its bowlines and stays; the jib came later. No record gives the lug-rigged
  // coasters one. On a ship it is one of several headsails, its head short of the masthead.
  if (old || fore.rig !== 'square') return
  const head = lerp(tack, masthead, 0.75)
  if (set) {
    const clewX = x + 0.28 * (tack[0] - x)
    const clewT = clamp(fore.at + (clewX - x) / frame.length, 0, 1)
    const clew = [clewX, leeward * 0.3 * frame.half(clewT), frame.deck(clewT) + clamp(0.1 * above, 1.2, 3)]
    sheet(kit, [tack, head, clew], [0, leeward, 0], 0.07 * Math.hypot(...minus(head, tack)), 3)
  } else if (high) {
    // The jib stowed along the bowsprit.
    const lift = [0, 0, radius * 0.8]
    furl(kit, plus(stem, plus(scale(direction, 0.35 * outboard), lift)), plus(tack, lift), 0, clamp(0.01 * outboard, 0.06, 0.25), 1)
  }
}

/**
 * Shrouds from a masthead down to each side, spreading aft along the rail.
 * @param {Kit} kit @param {Mast} mast @param {number} from The height they start from. @param {number} count Each side.
 */
function shrouds(kit, mast, from, count) {
  const { builder, frame, rope } = kit
  const [x, deck, r] = [frame.x(mast.at), frame.deck(mast.at), mastRadius(mast)]
  for (const side of [1, -1]) {
    for (let k = 0; k < count; k++) {
      const t = clamp(mast.at - (0.03 + 0.035 * k) * (from - deck) / frame.length, 0, 1)
      const foot = [frame.x(t), side * Math.max(0, frame.half(t, side) - 0.08), frame.gunwale(t)]
      rod(builder, [x, side * r * 0.7, from], foot, ropeRadius(mast), rope, { sides: 3 })
    }
  }
}

/** Backstays from the topmast head to the rail well aft. @param {Kit} kit @param {Mast} mast @param {number} from */
function backstays(kit, mast, from) {
  const { builder, frame, rope } = kit
  const [x, deck] = [frame.x(mast.at), frame.deck(mast.at)]
  const t = clamp(mast.at - 0.22 * (from - deck) / frame.length, 0, 1)
  for (const side of [1, -1]) {
    const foot = [frame.x(t), side * Math.max(0, frame.half(t, side) - 0.08), frame.gunwale(t)]
    rod(builder, [x, 0, from], foot, ropeRadius(mast) * 0.8, rope, { sides: 3 })
  }
}

/**
 * A square-rigged mast's stay forward, from its lower masthead to the foot of the mast ahead or to the stem.
 * @param {Kit} kit @param {Mast} mast @param {number} from
 */
function stays(kit, mast, from) {
  const { builder, frame, rope } = kit
  const x = frame.x(mast.at)
  const ahead = clamp(mast.at + 0.6 * (from - frame.deck(mast.at)) / frame.length, 0, 1)
  const foot = [Math.min(frame.x(ahead), frame.x(1)), 0, frame.gunwale(ahead) + 0.3]
  rod(builder, [x, 0, from], foot, ropeRadius(mast), rope, { sides: 3 })
}

/** @param {Mast} mast */
const ropeRadius = mast => clamp(0.0012 * mast.heightM, 0.012, 0.04)

/**
 * A spar between two points, thickest in its middle.
 * @param {Kit} kit @param {number[]} a @param {number[]} b @param {number} radius
 */
function sparBetween(kit, a, b, radius) {
  const { builder, high, spar } = kit
  if (!high) {
    rod(builder, a, b, radius, spar, { sides: 3 })
    return
  }
  const middle = scale(plus(a, b), 0.5)
  rod(builder, a, middle, radius * 0.6, spar, { endRadius: radius, sides: 6 })
  rod(builder, middle, b, radius, spar, { endRadius: radius * 0.6, sides: 6 })
}

/**
 * A furled sail: a bundle of canvas along a yard or boom, fattest in the middle, with the spar drawn through it when
 * near. Far off the bundle alone stands for both.
 * @param {Kit} kit @param {number[]} a @param {number[]} b @param {number} spar The spar's radius, 0 for none.
 * @param {number} radius The bundle's radius in its middle.
 * @param {number} hang Whether the bundle hangs under the spar (-1), lies on top of it (1) or around it (0).
 */
function furl(kit, a, b, spar, radius, hang) {
  const { builder, high, sail } = kit
  if (spar && high) sparBetween(kit, a, b, spar)
  // Hanging off a sloping spar, the bundle sits below it square to its length.
  const along = unit(minus(b, a))
  const down = unit(minus([0, 0, -1], scale(along, -along[2])))
  const shift = scale(down, -hang * (spar + 0.6 * radius))
  const [from, to] = [plus(a, shift), plus(b, shift)]
  const middle = scale(plus(from, to), 0.5)
  const tone = shade(sail, 0.9)
  if (!high) {
    rod(builder, from, to, radius * 0.8, tone, { sides: 4, finish: 'sail' })
    return
  }
  const end = radius * 0.35
  const [near, far] = [plus(from, scale(along, 0.04 * Math.hypot(...minus(b, a)))), plus(to, scale(along, -0.04 * Math.hypot(...minus(b, a))))]
  rod(builder, near, middle, end, tone, { endRadius: radius, sides: 6, finish: 'sail' })
  rod(builder, middle, far, radius, tone, { endRadius: end, sides: 6, finish: 'sail' })
}

/**
 * A set sail, seen from both sides: a quadrilateral (head first, along its yard, then the foot back) or a triangle,
 * divided into a grid and bellied out towards `toward` by up to `depth`, most in its middle. Far off it is drawn flat.
 * @param {Kit} kit @param {number[][]} corners @param {number[]} toward @param {number} depth
 * @param {number[] | number} grid Columns and rows for a quadrilateral, divisions of each side for a triangle.
 */
function sheet(kit, corners, toward, depth, grid) {
  const { builder, high, sail } = kit
  /** @type {(u: number, v: number) => number[]} */
  let at
  /** @type {number[][][]} */
  const triangles = []
  if (corners.length === 4) {
    const [a, b, c, d] = corners
    // The head runs from a to b at v = 1, the foot from d to c at v = 0.
    at = (u, v) => plus(lerp(lerp(d, c, u), lerp(a, b, u), v), scale(toward, depth * 16 * u * (1 - u) * v * (1 - v)))
    const [columns, rows] = high && Array.isArray(grid) ? grid : [1, 1]
    for (let i = 0; i < columns; i++) {
      for (let j = 0; j < rows; j++) {
        const [u0, u1, v0, v1] = [i / columns, (i + 1) / columns, j / rows, (j + 1) / rows]
        triangles.push([[u0, v0], [u1, v0], [u1, v1]], [[u0, v0], [u1, v1], [u0, v1]])
      }
    }
  } else {
    const [a, b, c] = corners
    // u runs towards b, v towards c; the belly is greatest at the middle and none along the edges.
    at = (u, v) => plus(plus(a, plus(scale(minus(b, a), u), scale(minus(c, a), v))), scale(toward, depth * 27 * u * v * (1 - u - v)))
    const n = high && typeof grid === 'number' ? grid : 1
    for (let i = 0; i < n; i++) {
      for (let j = 0; i + j < n; j++) {
        triangles.push([[i / n, j / n], [(i + 1) / n, j / n], [i / n, (j + 1) / n]])
        if (i + j < n - 1) triangles.push([[(i + 1) / n, j / n], [(i + 1) / n, (j + 1) / n], [i / n, (j + 1) / n]])
      }
    }
  }
  const h = 1e-3
  const normal = (/** @type {number} */ u, /** @type {number} */ v) =>
    unit(cross(minus(at(u + h, v), at(u - h, v)), minus(at(u, v + h), at(u, v - h))))
  for (const triangle of triangles) {
    const points = triangle.map(([u, v]) => at(u, v))
    const normals = triangle.map(([u, v]) => normal(u, v))
    builder.face(points, sail, 'sail', { normals })
    builder.face(points.toReversed(), sail, 'sail', { normals: normals.toReversed().map(n => scale(n, -1)) })
  }
}

/** A flat polygon facing up. @param {Kit} kit @param {number[]} centre @param {number} radius @param {number[]} colour @param {number} sides */
function disc(kit, centre, radius, colour, sides) {
  const corners = Array.from({ length: sides }, (_, k) => {
    const angle = 2 * Math.PI * k / sides
    return plus(centre, [radius * Math.cos(angle), radius * Math.sin(angle), 0])
  })
  kit.builder.face(corners, colour, 'timber')
}

/**
 * Turns a point about the mast's vertical axis at `x`, then moves it across by `across` and forward by `forward`.
 * @param {number} x @param {number} angle @param {number} across @param {number} [forward]
 */
function swing(x, angle, across, forward = 0) {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
  return (/** @type {number[]} */ [px, py, pz]) => {
    const [dx, dy] = [px - x + forward, py]
    return [x + dx * cos - dy * sin, dx * sin + dy * cos + across, pz]
  }
}

/** @param {number} value @param {number} low @param {number} high */
const clamp = (value, low, high) => Math.min(high, Math.max(low, value))
/** @param {number[]} colour @param {number} factor */
const shade = (colour, factor) => colour.map(value => value * factor)
/** @param {number[]} a @param {number[]} b */
const plus = (a, b) => a.map((value, i) => value + b[i])
/** @param {number[]} a @param {number[]} b */
const minus = (a, b) => a.map((value, i) => value - b[i])
/** @param {number[]} a @param {number} factor */
const scale = (a, factor) => a.map(value => value * factor)
/** @param {number[]} a @param {number[]} b @param {number} share */
const lerp = (a, b, share) => a.map((value, i) => value + (b[i] - value) * share)
/** @param {number[]} u @param {number[]} v */
const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
/** @param {number[]} a */
const unit = a => scale(a, 1 / (Math.hypot(...a) || 1))
