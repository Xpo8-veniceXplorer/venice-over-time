// A boat's fittings on its hull: deckhouses and cabins, funnels, paddle boxes and the gondola's ferro, sized from the
// type's form (src/boat-forms.js). Model space as there.
import { Color } from 'three'
import { rgb } from './boat-mesh.js'

/** @typedef {import('./boat-mesh.js').Builder} Builder */
/** @typedef {import('./boat-mesh.js').HullFrame} HullFrame */
/** @typedef {import('./boat-forms.js').BoatForm} BoatForm */

/**
 * @param {Builder} builder @param {BoatForm} form @param {HullFrame} frame @param {{detail: 'high' | 'low'}} options
 */
export function fittingTriangles(builder, form, frame, { detail }) {
  const high = detail === 'high'
  for (const house of form.deckhouses ?? []) {
    if (form.hull === 'gondola') felze(builder, house, frame, high)
    else deckhouse(builder, form, house, frame, high)
  }
  for (const funnel of form.funnels ?? []) funnelTriangles(builder, funnel, frame, high)
  if (form.paddleBoxes) paddleBoxes(builder, form, form.paddleBoxes, frame, high)
  if (form.bowIron) ferro(builder, form.bowIron.heightM, frame, high)
}

/**
 * A face turned to look away from a point inside the part it belongs to, so that its winding need not be worked out
 * by hand.
 * @param {Builder} builder @param {number[][]} corners @param {number[]} colour @param {number[]} inside
 * @param {{finish?: import('./boat-mesh.js').Finish, normals?: number[][]}} [options]
 */
function faceOut(builder, corners, colour, inside, { finish = 'paint', normals } = {}) {
  const [a, b, c] = corners
  const u = b.map((value, i) => value - a[i])
  const v = c.map((value, i) => value - a[i])
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
  const away = corners.reduce((sum, corner) => sum.map((value, i) => value + corner[i] / corners.length), [0, 0, 0])
    .map((value, i) => value - inside[i])
  const flip = n[0] * away[0] + n[1] * away[1] + n[2] * away[2] < 0
  builder.face(flip ? corners.toReversed() : corners, colour, finish,
    normals ? { normals: flip ? normals.toReversed() : normals } : undefined)
}

/** A colour moved a share of the way to another. @param {number[]} colour @param {number} share @param {string} hex */
const mix = (colour, share, hex) => new Color().fromArray(colour).lerp(new Color(hex), share).toArray()
/** @param {number[]} colour */
const luminance = colour => 0.2126 * colour[0] + 0.7152 * colour[1] + 0.0722 * colour[2]

/**
 * Where a deckhouse stands: stations along its span, the half-width of the house and of the hull at each, and the
 * deck under each.
 * @param {{from: number, to: number, widthShare: number}} house @param {HullFrame} frame @param {number} count
 */
function footprint({ from, to, widthShare }, frame, count) {
  return Array.from({ length: count + 1 }, (_, i) => {
    const t = from + (to - from) * i / count
    const hull = Math.min(frame.half(t, 1), frame.half(t, -1))
    return { t, x: frame.x(t), hull, half: Math.max(0.05, hull * widthShare), deck: frame.deck(t) }
  })
}

/**
 * A deckhouse following the hull's outline along its span, as a castle does at an end, under a roof that overhangs
 * a little; a band of windows along its sides where it stands clear of the ends, and doors in its ends.
 * @param {Builder} builder @param {BoatForm} form
 * @param {{from: number, to: number, widthShare: number, heightM: number, colour: string}} house
 * @param {HullFrame} frame @param {boolean} high
 */
function deckhouse(builder, form, house, frame, high) {
  const colour = rgb(house.colour)
  const stations = footprint(house, frame, high ? 6 : 2)
  const height = house.heightM
  const base = (/** @type {{deck: number}} */ s) => s.deck - 0.05
  const top = (/** @type {{deck: number}} */ s) => s.deck + height
  const [aft, fore] = [stations[0], stations.at(-1) ?? stations[0]]
  const middle = stations[Math.floor(stations.length / 2)]
  const inside = [(aft.x + fore.x) / 2, 0, middle.deck + height / 2]
  for (let i = 0; i < stations.length - 1; i++) {
    const [a, b] = [stations[i], stations[i + 1]]
    for (const side of [1, -1]) {
      faceOut(builder, [[a.x, side * a.half, top(a)], [a.x, side * a.half, base(a)], [b.x, side * b.half, base(b)],
        [b.x, side * b.half, top(b)]], colour, [(a.x + b.x) / 2, 0, inside[2]])
    }
  }
  for (const end of [aft, fore]) {
    faceOut(builder, [[end.x, -end.half, base(end)], [end.x, end.half, base(end)], [end.x, end.half, top(end)], [end.x, -end.half, top(end)]], colour, inside)
  }

  // The roof: a slab overhanging the walls, within the hull's beam and length.
  const roof = luminance(colour) > 0.3 ? mix(colour, 0.25, '#77736b') : mix(colour, 0.2, '#14110f')
  const overhang = high ? Math.min(0.12, 0.05 * height) : 0
  const thick = high ? Math.min(0.15, 0.06 * height) : 0
  const ends = [frame.x(0), frame.x(1)]
  const edge = stations.map((s, i) => {
    const x = Math.min(ends[1], Math.max(ends[0], s.x + (i === 0 ? -overhang : i === stations.length - 1 ? overhang : 0)))
    return { x, half: Math.min(s.half + overhang, Math.max(s.half, s.hull)), z: top(s) }
  })
  for (let i = 0; i < edge.length - 1; i++) {
    const [a, b] = [edge[i], edge[i + 1]]
    const centre = [(a.x + b.x) / 2, 0, (a.z + b.z) / 2 + thick / 2 - 1]
    faceOut(builder, [[a.x, -a.half, a.z + thick], [b.x, -b.half, b.z + thick], [b.x, b.half, b.z + thick], [a.x, a.half, a.z + thick]], roof, centre)
    if (!thick) continue
    for (const side of [1, -1]) {
      faceOut(builder, [[a.x, side * a.half, a.z + thick], [a.x, side * a.half, a.z], [b.x, side * b.half, b.z],
        [b.x, side * b.half, b.z + thick]], roof, [(a.x + b.x) / 2, 0, (a.z + b.z) / 2])
    }
  }
  if (thick) {
    for (const end of [edge[0], edge.at(-1) ?? edge[0]]) {
      faceOut(builder, [[end.x, end.half, end.z], [end.x, end.half, end.z + thick], [end.x, -end.half, end.z + thick], [end.x, -end.half, end.z]], roof, inside)
    }
  }
  if (!high) return

  // Windows: a band along each side on every storey, panes in a row or, on a long house, one continuous band.
  const glass = luminance(colour) > 0.15 ? rgb('#2b3338') : rgb('#5a6670')
  const door = luminance(colour) > 0.15 ? mix(colour, 0.55, '#2a221c') : mix(colour, 0.35, '#6b5640')
  const length = fore.x - aft.x
  const clearOfEnds = house.from > 0.03 && house.to < 0.97
  // A house as wide as the hull has no room for windows proud of its sides.
  const proud = stations.every(s => s.half + 0.012 <= s.hull)
  if (form.hull !== 'round' && clearOfEnds && proud && length > 1.5) {
    const storeys = Math.max(1, Math.round(height / 2.6))
    const storey = height / storeys
    const pitch = Math.max(1.1, 0.55 * storey)
    const count = Math.round(length / pitch)
    const at = (/** @type {number} */ x) => {
      const u = (x - aft.x) / length
      const i = Math.min(stations.length - 2, Math.floor(u * (stations.length - 1)))
      const share = u * (stations.length - 1) - i
      const [a, b] = [stations[i], stations[i + 1]]
      return { half: a.half + (b.half - a.half) * share + 0.012, deck: a.deck + (b.deck - a.deck) * share }
    }
    // A continuous band runs along each length of wall, so that it follows the house's outline.
    const panes = count > 18 ? stations.slice(1).map((s, i) => [Math.max(stations[i].x, aft.x + 0.3), Math.min(s.x, fore.x - 0.3)])
      : Array.from({ length: count }, (_, k) => {
        const centre = aft.x + (k + 0.5) * length / count
        return [centre - 0.28 * length / count, centre + 0.28 * length / count]
      })
    for (let level = 0; level < storeys; level++) {
      const [low, high] = [level * storey + 0.42 * storey, level * storey + 0.8 * storey]
      for (const [x0, x1] of panes) {
        const [a, b] = [at(x0), at(x1)]
        for (const side of [1, -1]) {
          faceOut(builder, [[x0, side * a.half, a.deck + high], [x0, side * a.half, a.deck + low], [x1, side * b.half, b.deck + low],
            [x1, side * b.half, b.deck + high]], glass, [(x0 + x1) / 2, 0, a.deck + low])
        }
      }
    }
  }
  // Doors in the ends that face the deck.
  const doorHeight = Math.min(1.9, 0.85 * height)
  for (const [end, facing, open] of /** @type {[typeof aft, number, boolean][]} */ ([[aft, -1, house.from > 0.03], [fore, 1, house.to < 0.97]])) {
    const width = Math.min(0.8, 0.35 * end.half * 2)
    if (!open || end.half < 0.35 || height < 1.1) continue
    const x = end.x + facing * 0.012
    faceOut(builder, [[x, -width / 2, end.deck], [x, width / 2, end.deck], [x, width / 2, end.deck + doorHeight],
      [x, -width / 2, end.deck + doorHeight]], door, inside)
  }
}

/**
 * A gondola's felze: a cabin in dark cloth with upright sides, a rounded roof, small windows each side and a door
 * forward. A peota's cabin takes the same form.
 * @param {Builder} builder @param {{from: number, to: number, widthShare: number, heightM: number, colour: string}} house
 * @param {HullFrame} frame @param {boolean} high
 */
function felze(builder, house, frame, high) {
  const cloth = rgb(house.colour)
  const stations = footprint(house, frame, 4)
  const half = Math.min(...stations.map(s => s.half))
  const base = Math.min(...stations.map(s => s.deck))
  const top = Math.max(...stations.map(s => s.deck)) + house.heightM
  const eaves = base + 0.6 * house.heightM
  const [x0, x1] = [frame.x(house.from), frame.x(house.to)]
  const segments = high ? 6 : 2
  // The roof's arch across the cabin, from the port eaves over to the starboard eaves.
  const arch = Array.from({ length: segments + 1 }, (_, k) => {
    const angle = Math.PI * k / segments
    const [c, s] = [Math.cos(angle), Math.sin(angle)]
    const n = [0, c / half, s / (top - eaves)]
    const size = Math.hypot(...n)
    return { y: half * c, z: eaves + (top - eaves) * s, normal: n.map(value => value / size) }
  })
  const inside = [(x0 + x1) / 2, 0, (base + eaves) / 2]
  for (let k = 0; k < segments; k++) {
    const [a, b] = [arch[k], arch[k + 1]]
    faceOut(builder, [[x0, a.y, a.z], [x1, a.y, a.z], [x1, b.y, b.z], [x0, b.y, b.z]], cloth, inside,
      { finish: 'cloth', normals: [a.normal, a.normal, b.normal, b.normal] })
  }
  for (const side of [1, -1]) {
    faceOut(builder, [[x0, side * half, eaves], [x0, side * half, base], [x1, side * half, base], [x1, side * half, eaves]], cloth, inside, { finish: 'cloth' })
  }
  for (const x of [x0, x1]) faceOut(builder, [[x, -half, base], [x, half, base], ...arch.map(({ y, z }) => [x, y, z])], cloth, inside, { finish: 'cloth' })
  if (!high) return

  // Two small windows each side with their frames, and the door in the forward end.
  const glass = rgb('#4f5961')
  const wood = mix(cloth, 0.45, '#4a3423')
  const length = x1 - x0
  const [low, high_] = [base + 0.3 * (eaves - base) + 0.18, eaves - 0.04]
  for (const centre of [x0 + 0.3 * length, x0 + 0.7 * length]) {
    const w = Math.min(0.16, 0.12 * length)
    for (const side of [1, -1]) {
      const y = side * (half + 0.006)
      const frameCorners = [[centre - w - 0.03, y, high_ + 0.03], [centre - w - 0.03, y, low - 0.03], [centre + w + 0.03, y, low - 0.03], [centre + w + 0.03, y, high_ + 0.03]]
      const pane = [[centre - w, y + side * 0.004, high_], [centre - w, y + side * 0.004, low], [centre + w, y + side * 0.004, low], [centre + w, y + side * 0.004, high_]]
      faceOut(builder, frameCorners, wood, inside)
      faceOut(builder, pane, glass, inside)
    }
  }
  const door = Math.min(0.24, 0.3 * half)
  faceOut(builder, [[x1 + 0.008, -door, base + 0.1], [x1 + 0.008, door, base + 0.1], [x1 + 0.008, door, eaves + 0.15], [x1 + 0.008, -door, eaves + 0.15]], wood, inside)
  faceOut(builder, [[x1 + 0.012, -door * 0.6, eaves - 0.25], [x1 + 0.012, door * 0.6, eaves - 0.25], [x1 + 0.012, door * 0.6, eaves + 0.08], [x1 + 0.012, -door * 0.6, eaves + 0.08]], glass, inside)
}

/**
 * A round funnel with a dark band at its top and the soot of its mouth.
 * @param {Builder} builder @param {{at: number, heightM: number, diameterM: number, colour: string}} funnel
 * @param {HullFrame} frame @param {boolean} high
 */
function funnelTriangles(builder, funnel, frame, high) {
  const x = frame.x(funnel.at)
  const base = frame.deck(funnel.at) - 0.05
  const top = frame.deck(funnel.at) + funnel.heightM
  const radius = funnel.diameterM / 2
  const sides = high ? 14 : 6
  const colour = rgb(funnel.colour)
  const band = colour.map(value => value * 0.22)
  const ring = Array.from({ length: sides }, (_, k) => [Math.cos(2 * Math.PI * k / sides), Math.sin(2 * Math.PI * k / sides)])
  const levels = high ? [[base, top - 0.14 * funnel.heightM, colour], [top - 0.14 * funnel.heightM, top, band]] : [[base, top, colour]]
  for (const [z0, z1, tone] of /** @type {[number, number, number[]][]} */ (levels)) {
    for (let k = 0; k < sides; k++) {
      const [p, q] = [ring[k], ring[(k + 1) % sides]]
      faceOut(builder, [[x + p[0] * radius, p[1] * radius, z0], [x + q[0] * radius, q[1] * radius, z0],
        [x + q[0] * radius, q[1] * radius, z1], [x + p[0] * radius, p[1] * radius, z1]], tone, [x, 0, (z0 + z1) / 2],
      { normals: [[p[0], p[1], 0], [q[0], q[1], 0], [q[0], q[1], 0], [p[0], p[1], 0]] })
    }
  }
  faceOut(builder, ring.map(([u, v]) => [x + u * radius, v * radius, top]), rgb('#0e0d0c'), [x, 0, base])
}

/**
 * A paddle steamer's wheel boxes, one each side outboard of the hull: a half drum over the upper half of the wheel,
 * standing on the sponson that fairs into the side fore and aft of it.
 * @param {Builder} builder @param {BoatForm} form @param {{at: number, radiusM: number, widthM: number}} boxes
 * @param {HullFrame} frame @param {boolean} high
 */
function paddleBoxes(builder, form, { at, radiusM: radius, widthM }, frame, high) {
  const colour = rgb(form.colours.trim ?? form.colours.hull)
  const platform = rgb('#8a7458')
  const centre = frame.x(at)
  const deck = frame.deck(at)
  const shaft = Math.max(deck, 0.7 * radius)
  const foot = Math.max(0, deck - 0.3)
  const segments = high ? 12 : 4
  const arch = Array.from({ length: segments + 1 }, (_, k) => {
    const angle = Math.PI * k / segments
    return { x: centre - radius * Math.cos(angle), z: shaft + radius * Math.sin(angle), normal: [-Math.cos(angle), 0, Math.sin(angle)] }
  })
  for (const side of [1, -1]) {
    const inner = side * frame.half(at, side) * 0.98
    const outer = inner + side * widthM
    const inside = [centre, (inner + outer) / 2, shaft]
    for (let k = 0; k < segments; k++) {
      const [a, b] = [arch[k], arch[k + 1]]
      faceOut(builder, [[a.x, inner, a.z], [b.x, inner, b.z], [b.x, outer, b.z], [a.x, outer, a.z]], colour, inside,
        { normals: [a.normal, b.normal, b.normal, a.normal] })
    }
    faceOut(builder, [[centre + radius, outer, foot], [centre - radius, outer, foot], ...arch.map(({ x, z }) => [x, outer, z])], colour, inside)
    for (const facing of [1, -1]) {
      const end = centre + facing * radius
      faceOut(builder, [[end, inner, foot], [end, outer, foot], [end, outer, shaft], [end, inner, shaft]], colour, inside)
      // The sponson tapers into the side fore and aft of the box.
      const far = centre + facing * 2.2 * radius
      const hull = side * frame.half(Math.min(1, Math.max(0, at + facing * 2.2 * radius / frame.length)), side)
      faceOut(builder, [[end, inner, deck], [end, outer, deck], [far, hull, deck]], platform, [end, inner, foot])
      faceOut(builder, [[end, outer, deck], [end, outer, foot], [far, hull, foot], [far, hull, deck]], colour, [end, inner, foot])
    }
  }
}

/**
 * The gondola's ferro: the flat iron at the bow, its neck rising from the stem to the curved blade at the top, six
 * teeth forward and one aft. It is a plate, so each part is drawn from both sides.
 * @param {Builder} builder @param {number} height @param {HullFrame} frame @param {boolean} high
 */
function ferro(builder, height, frame, high) {
  const steel = rgb('#c3c6c9')
  const x0 = frame.x(1) - 0.12 * height
  const z0 = frame.gunwale(1) - 0.18 * height
  const plate = (/** @type {number[][]} */ outline) => {
    const corners = outline.map(([u, v]) => [x0 + u * height, 0, z0 + v * height])
    builder.face(corners, steel, 'metal')
    builder.face(corners.toReversed(), steel, 'metal')
  }
  plate([[0, 0], [0.1, 0], [0.16, 0.7], [0.05, 0.7]])
  plate([[0.05, 0.64], [0.2, 0.67], [0.36, 0.85], [0.34, 1], [0.08, 0.95]])
  if (!high) return
  for (let k = 0; k < 6; k++) {
    const v = 0.08 + k * 0.085
    plate([[0.08, v], [0.3, v + 0.012], [0.3, v + 0.048], [0.09, v + 0.055]])
  }
  plate([[-0.17, 0.3], [0.02, 0.28], [0.02, 0.34], [-0.17, 0.335]])
}
