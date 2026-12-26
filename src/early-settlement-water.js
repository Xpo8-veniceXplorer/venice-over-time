// Boats, reed fish fences, gardens and stock pens of c. 700, c. 840 and c. 1000, placed round the conjectural houses
// of src/early-settlement-placement.js. scripts/early-settlement.mjs feeds both and writes their output to
// research/data/early-settlement-<edition>.geojson. The app reads only that output, never this module.
//
// Gardens and pens stand behind the houses on the firm ground of their nucleus, on the same bank as their house.
// Moored boats lie beside the landings, wholly on water. Ships moor along deep channels, never in the creeks. Fish
// fences run along marsh and island edges on the tidal flats, never in a channel. Boats under way keep off the banks.
import { bankSamples, bounds, corners, draw, polygonMeetsQuad, rectsMeet, region, settlementOwner, solid, spatialIndex } from './early-settlement-placement.js'

/** @typedef {import('./early-settlement-placement.js').Polygon} Polygon */
/** @typedef {import('./early-settlement-placement.js').Rect} Rect */
/** @typedef {{id: string, lengthM: number, beamM: number, freeboardM: number, mastM?: number, share?: number}} HullType */
/** @typedef {{id: string, anchors: number[][], households: number, reachM: number}} WaterNucleus */
/** @typedef {{id: string, nucleus: string, type: string, household: number | null, rect: Rect, marshAtHigh: boolean,
 *   slot: {point: number[], inward: number[], setback: number}}} PlacedBuilding */
/** @typedef {{id: string, nucleus: string, house: string, rect: Rect}} PlacedLanding */
/**
 * @typedef {{siteMarginM: number, groundCheckM?: number, boatClearM?: number,
 *   boats: {householdsPerBoat: number, perLandingMax: number, offBankM: number, gapM: number, types: HullType[]},
 *   ships: {count: Record<string, number>, types: HullType[], offBankM: number[], gapM: number, sampleM: number, reachM: number},
 *   underWay: {count: number, nuclei: string[], offshoreM: number[], clearM: number, spacingM: number, sampleM: number, reachM: number}[],
 *   underWayLaterLand?: string[],
 *   fences: {householdsPerFence: number, lengthsM: number[], offshoreM: number[], spacingM: number, keepClearM: number,
 *     beyondReachM: number, sampleM: number},
 *   gardens: {perHousehold: number, widthsM: number[], lengthsM: number[]},
 *   pens: {householdsPerPen: number, footprintM: number[]},
 *   vineyard?: {nucleus: string, footprintM: number[]},
 *   yards: {gapM: number, depthM: number, stepM: number}}} WaterRules
 */

/**
 * A hull's outline, the bow first along `u`, pointed at both ends. A boat keeps its full beam from half the way to the
 * stern to 0.4 of the way to the bow. A ship (`fullBow`) keeps it from 0.4 of the way to the stern to half the way to the
 * bow, so its bow is the fuller end. That form is inferred, not measured: Pulak and others call the bow of Yenikapı 5
 * presumably fuller (https://doi.org/10.1111/1095-9270.12083), and no Venetian wreck records it. Both shares are drawing
 * values (D).
 * @param {Rect & {fullBow?: boolean}} rect
 */
export function hullOutline({ centre: [cx, cy], u: [ux, uy], halfLength: l, halfWidth: w, fullBow = false }) {
  const at = (s, t) => [cx + ux * s - uy * t, cy + uy * s + ux * t]
  const [fore, aft] = fullBow ? [0.5, -0.4] : [0.4, -0.5]
  return [at(l, 0), at(fore * l, w), at(aft * l, w), at(-l, 0), at(aft * l, -w), at(fore * l, -w)]
}

// The clear channel round a ship, in metres. src/early-relief.js draws the ground on a grid of about 3.35 m and blends each
// height into the next, so a bank or dry flat stands above the water this far into the channel and would heel a hull there.
const shipClearM = 3.4

/** How many items `count` households call for at one item per `per` households, or `per` items each. */
const share = (count, per) => Math.round(count / per)

/**
 * Place the boats, fish fences, gardens, vineyards and pens of one edition.
 * @param {{edition: string, land: Polygon[], highLand: Polygon[], water: Polygon[], shipWater: Polygon[], mudflat: Polygon[],
 *   lowWater: Polygon[], marsh: Polygon[], shore: Polygon[], exclusions: {id: string, polygon: Polygon}[], nuclei: WaterNucleus[], buildings: PlacedBuilding[],
 *   landings: PlacedLanding[], canalAxis?: number[][], rules: WaterRules}} input
 */
export function placeWaterAndYards({ edition, land: landPolygons, highLand: highPolygons, water: waterPolygons,
  shipWater: shipPolygons, mudflat: mudflatPolygons, lowWater: lowWaterPolygons, marsh: marshPolygons, shore: shorePolygons, exclusions, nuclei, buildings, landings, canalAxis = [], rules }) {
  const land = region(landPolygons)
  const highLand = region(highPolygons)
  const water = region(waterPolygons)
  const shipWater = region(shipPolygons)
  const mudflat = region(mudflatPolygons)
  const marsh = region(marshPolygons)
  // Boats under way keep to water that the low level leaves wet.
  const lowWater = region(lowWaterPolygons)
  const shore = region(shorePolygons)
  const blocked = exclusions.map(({ id, polygon }) => ({ id, polygon, box: bounds(polygon[0]) }))
  const meets = (rect, items) => {
    const quad = corners(rect, rules.siteMarginM)
    const box = bounds(quad)
    return items.some(item => item.box[0] <= box[2] && box[0] <= item.box[2] && item.box[1] <= box[3] && box[1] <= item.box[3] &&
      polygonMeetsQuad(item.polygon, quad))
  }
  const clear = rect => !meets(rect, blocked)
  // Everything placed so far, with what it is, so each kind keeps its own distance from the others.
  /** @type {ReturnType<typeof spatialIndex>} */
  const placed = spatialIndex()
  const occupy = (rect, kind) => placed.add({ rect, kind }, bounds(corners(rect)))
  const free = (rect, gap, gaps = {}) => {
    const reach = Math.max(gap, ...Object.values(gaps))
    return !placed.near(bounds(corners(rect, reach))).some(other => rectsMeet(rect, other.rect, gaps[other.kind] ?? gap))
  }
  for (const building of buildings) occupy(building.rect, 'building')
  for (const landing of landings) occupy(landing.rect, 'landing')

  const distance = (point, anchors) => Math.min(...anchors.map(([x, y]) => Math.hypot(point[0] - x, point[1] - y)))
  const owner = settlementOwner(nuclei, canalAxis, Math.max(...nuclei.map(n => n.reachM)) + rules.fences.beyondReachM)
  const pick = (values, key) => values[Math.floor(draw(key) * values.length)]
  const counters = new Map()
  const nextId = (nucleus, kind) => {
    const key = nucleus + '/' + kind
    counters.set(key, (counters.get(key) ?? 0) + 1)
    return `${edition}-${nucleus}-${kind}-${String(counters.get(key)).padStart(3, '0')}`
  }
  const rows = new Map(nuclei.map(({ id }) => [id, {
    id, boats: { placed: 0, target: 0 }, ships: { placed: 0, target: 0 }, underWay: 0, fences: { placed: 0, target: 0 },
    gardens: { placed: 0, target: 0 }, pens: { placed: 0, target: 0 }, vineyards: { placed: 0, target: 0 },
  }]))

  // Gardens, the vineyard and pens: behind each house on the line it faces, then up to a plot width to either side.
  /** @type {{id: string, nucleus: string, use: 'garden' | 'vineyard' | 'pen', household: number | null, rect: Rect, marshAtHigh: boolean}[]} */
  const plots = []
  const inside = (rect, nucleus) => {
    const { nucleus: nearest } = owner(rect.centre)
    return nearest === nucleus && corners(rect).every(point => distance(point, nucleus.anchors) <= nucleus.reachM)
  }
  const placePlot = (nucleus, house, use, width, length) => {
    const { point: [px, py], inward: [ux, uy], setback } = house.slot
    const start = setback + house.rect.halfLength * 2 + rules.yards.gapM + length / 2
    for (let depth = start; depth <= start + rules.yards.depthM; depth += rules.yards.stepM) {
      for (const side of [0, 1, -1, 2, -2]) {
        const across = side * (width + rules.yards.gapM) / 2
        /** @type {Rect} */
        const rect = { centre: [px + ux * depth - uy * across, py + uy * depth + ux * across], u: [ux, uy], halfLength: length / 2, halfWidth: width / 2 }
        if (!inside(rect, nucleus) || !free(rect, rules.yards.gapM) || !clear(rect) || !land.containsQuad(corners(rect), true) ||
          !solid(land, rect, rules.groundCheckM)) continue
        // As with a shed, the way from the house to its plot crosses no creek or marsh.
        if (!land.containsSegment(house.rect.centre, rect.centre)) continue
        occupy(rect, use)
        const plot = { id: nextId(nucleus.id, use), nucleus: nucleus.id, use, household: house.household, rect,
          marshAtHigh: !highLand.containsQuad(corners(rect)) || !solid(highLand, rect, rules.groundCheckM) }
        plots.push(plot)
        return plot
      }
    }
  }
  for (const nucleus of nuclei) {
    const row = rows.get(nucleus.id)
    const houses = buildings.filter(building => building.nucleus === nucleus.id && building.household !== null &&
      ['house', 'elite', 'large'].includes(building.type))
    if (rules.vineyard?.nucleus === nucleus.id) {
      row.vineyards.target = 1
      const [width, length] = rules.vineyard.footprintM
      if (houses.some(house => placePlot(nucleus, house, 'vineyard', width, length))) row.vineyards.placed++
    }
    row.gardens.target = share(nucleus.households, 1 / rules.gardens.perHousehold)
    row.pens.target = share(nucleus.households, rules.pens.householdsPerPen)
    // A garden or pen that finds no room behind its house tries again behind the next one.
    let gardensOwed = 0, pensOwed = 0
    for (const [index, house] of houses.entries()) {
      gardensOwed += share(index + 1, 1 / rules.gardens.perHousehold) - share(index, 1 / rules.gardens.perHousehold)
      for (let k = gardensOwed; k > 0 && row.gardens.placed < row.gardens.target; k--) {
        const key = `${edition}-${nucleus.id}-garden|${row.gardens.placed}`
        if (!placePlot(nucleus, house, 'garden', pick(rules.gardens.widthsM, key + '|width'), pick(rules.gardens.lengthsM, key + '|length'))) break
        row.gardens.placed++
        gardensOwed--
      }
      // One pen with the first house and every so many households after it.
      if (index % rules.pens.householdsPerPen === 0) pensOwed++
      if (pensOwed && row.pens.placed < row.pens.target && placePlot(nucleus, house, 'pen', rules.pens.footprintM[0], rules.pens.footprintM[1])) {
        row.pens.placed++
        pensOwed--
      }
    }
  }

  // Moored boats: alongside each landing, or across its head, one a landing first, then a second while the nucleus needs boats.
  /** @type {{id: string, nucleus: string, kind: 'boat' | 'ship', mooring: 'landing' | 'under-way' | 'ship', type: HullType,
   *   landing?: string, rect: Rect & {fullBow?: boolean}, drawnUp?: boolean, marshAtHigh: boolean}[]} */
  const boats = []
  const boatType = key => {
    let value = draw(key)
    for (const type of rules.boats.types) {
      value -= type.share ?? 1 / rules.boats.types.length
      if (value < 0) return type
    }
    return rules.boats.types.at(-1)
  }
  const moorings = (landing, type) => {
    const { centre: [cx, cy], u: [ux, uy], halfLength, halfWidth } = landing.rect
    const bank = [cx + ux * halfLength, cy + uy * halfLength]
    const out = [-ux, -uy]
    const along = [-uy, ux]
    const length = type.lengthM / 2, beam = type.beamM / 2
    const side = draw(landing.id + '|side') < 0.5 ? 1 : -1
    const off = rules.boats.offBankM + length
    const beside = s => ({
      centre: [bank[0] + out[0] * off + along[0] * s * (halfWidth + rules.boats.gapM + beam),
        bank[1] + out[1] * off + along[1] * s * (halfWidth + rules.boats.gapM + beam)],
      u: out, halfLength: length, halfWidth: beam,
    })
    const head = 2 * halfLength + rules.boats.gapM + beam
    return [beside(side), beside(-side), { centre: [bank[0] + out[0] * head, bank[1] + out[1] * head], u: along, halfLength: length, halfWidth: beam }]
  }
  const houseOf = new Map(buildings.map(building => [building.id, building]))
  const room = rules.boatClearM ?? 0
  for (const nucleus of nuclei) {
    const row = rows.get(nucleus.id)
    row.boats.target = share(nucleus.households, rules.boats.householdsPerBoat)
    const own = landings.filter(landing => landing.nucleus === nucleus.id)
    for (let round = 0; round < rules.boats.perLandingMax; round++) {
      for (const landing of own) {
        if (row.boats.placed >= row.boats.target) break
        const id = `${edition}-${nucleus.id}-boat-${String(row.boats.placed + 1).padStart(3, '0')}`
        const type = boatType(id + '|type')
        // The mooring leaves the gap; the check allows half of it, so a boat alongside its landing fits.
        // A landing that faces marsh has its boat drawn up on the marsh beside it, as a boat is at low water.
        // Where an edition asks for it, the hull also keeps `room` of water or marsh on either side and beyond its far end,
        // so no boat lies across a narrow gap between two banks, where the relief rises under it. Its near end stays by the bank.
        const fits = (rect, ground) => free(rect, rules.boats.gapM / 2) && clear(rect) && ground.containsQuad(corners({
          ...rect, centre: [rect.centre[0] + rect.u[0] * room / 2, rect.centre[1] + rect.u[1] * room / 2],
          halfLength: rect.halfLength + room / 2, halfWidth: rect.halfWidth + room,
        }))
        const options = moorings(landing, type)
        let rect = options.find(rect => fits(rect, water))
        const drawnUp = !rect
        rect ??= options.find(rect => fits(rect, marsh))
        if (!rect) continue
        occupy(rect, 'boat')
        row.boats.placed++
        boats.push({ id, nucleus: nucleus.id, kind: 'boat', mooring: 'landing', type, landing: landing.id, rect,
          ...(drawnUp && { drawnUp }), marshAtHigh: houseOf.get(landing.house).marshAtHigh })
      }
    }
  }

  // Ships along the edges of the deep channels nearest their nucleus, parallel to the edge, whether a bank or a flat lies beyond.
  const byId = new Map(nuclei.map(nucleus => [nucleus.id, nucleus]))
  // Samples of the channels' own edges, each with the normal into the channel.
  const shipBanks = Object.keys(rules.ships.count).length ? bankSamples(shipWater, shore, rules.ships.sampleM) : []
  for (const [id, count] of Object.entries(rules.ships.count)) {
    const nucleus = byId.get(id)
    if (!nucleus) continue
    const row = rows.get(id)
    row.ships.target = count
    // Nearest the nucleus's own place, such as the palace or the church, rather than any of its anchors.
    const candidates = shipBanks.map((sample, order) => ({ ...sample, order, distance: distance(sample.point, nucleus.anchors.slice(0, 1)) }))
      .filter(({ distance: d }) => d <= rules.ships.reachM)
      .sort((a, b) => a.distance - b.distance || a.order - b.order)
    for (const { point: [px, py], inward: [ux, uy] } of candidates) {
      if (row.ships.placed >= count) break
      const type = rules.ships.types[row.ships.placed % rules.ships.types.length]
      for (const off of rules.ships.offBankM) {
        const away = off + type.beamM / 2
        /** @type {Rect} */
        const rect = { centre: [px + ux * away, py + uy * away], u: [-uy, ux], halfLength: type.lengthM / 2, halfWidth: type.beamM / 2 }
        if (!shipWater.containsQuad(corners(rect, shipClearM)) || !clear(rect) || !free(rect, rules.ships.gapM)) continue
        occupy(rect, 'ship')
        boats.push({ id: nextId(id, 'ship'), nucleus: id, kind: 'ship', mooring: 'ship', type, rect: { ...rect, fullBow: true }, marshAtHigh: false })
        row.ships.placed++
        break
      }
    }
  }

  // Fish fences on the tidal flats along marsh and island edges, scattered round each nucleus by a fixed draw.
  /** @type {{id: string, nucleus: string, points: number[][], length: number, rect: Rect}[]} */
  const fences = []
  const fenceBanks = bankSamples(shore, mudflat, rules.fences.sampleM).filter(({ faces }) => faces === 'water')
  const keep = rules.fences.keepClearM
  for (const nucleus of nuclei) {
    const row = rows.get(nucleus.id)
    row.fences.target = share(nucleus.households, rules.fences.householdsPerFence)
    if (!row.fences.target) continue
    const candidates = fenceBanks.map((sample, order) => ({ ...sample, order, rank: draw(`${edition}|fence|${nucleus.id}|${order}`) }))
      .filter(({ point }) => {
        const nearest = owner(point)
        return nearest.nucleus === nucleus && nearest.distance <= nucleus.reachM + rules.fences.beyondReachM
      })
      .sort((a, b) => a.rank - b.rank || a.order - b.order)
    for (const { point: [px, py], inward: [ux, uy], order } of candidates) {
      if (row.fences.placed >= row.fences.target) break
      const key = `${edition}|fence|${nucleus.id}|${order}`
      const off = pick(rules.fences.offshoreM, key + '|offshore')
      const first = rules.fences.lengthsM.indexOf(pick(rules.fences.lengthsM, key + '|length'))
      const centre = [px - ux * off, py - uy * off]
      if (fences.some(fence => Math.hypot(fence.rect.centre[0] - centre[0], fence.rect.centre[1] - centre[1]) < rules.fences.spacingM)) continue
      for (const length of rules.fences.lengthsM.slice(0, first + 1).reverse()) {
        /** @type {Rect} */
        const rect = { centre, u: [-uy, ux], halfLength: length / 2, halfWidth: 0.25 }
        if (!mudflat.containsQuad(corners(rect)) || !clear(rect) ||
          !free(rect, 2, { landing: keep, boat: keep, ship: keep, building: keep })) continue
        occupy(rect, 'fence')
        const ends = [-1, 1].map(end => [centre[0] - uy * end * length / 2, centre[1] + ux * end * length / 2])
        fences.push({ id: nextId(nucleus.id, 'fence'), nucleus: nucleus.id, points: ends, length, rect })
        row.fences.placed++
        break
      }
    }
  }

  // Boats under way on the channels and flats near the named nuclei of each group, off the banks and apart.
  // An edition that names its later land here (underWayLaterLand, corrections B) chooses the places as if that land were
  // open, so the boats of the other nuclei stand where they stood before it was excluded. A boat whose place falls on it
  // keeps the place reserved and is refitted at its own nucleus's next free place in the group, or dropped.
  const later = blocked.filter(({ id }) => rules.underWayLaterLand?.includes(id))
  const beforeLater = blocked.filter(item => !later.includes(item))
  const underWay = { placed: 0, target: 0 }
  let dropped = 0
  const moving = []
  for (const group of rules.underWay) {
    underWay.target += group.count
    const listed = group.nuclei.map(id => byId.get(id)).filter(Boolean)
    if (!group.count || !listed.length) continue
    const nearestListed = point => listed.reduce((best, nucleus) => {
      const d = distance(point, nucleus.anchors)
      return d < best.distance ? { nucleus, distance: d } : best
    }, { nucleus: listed[0], distance: Infinity })
    const candidates = bankSamples(shore, water, group.sampleM).map((sample, order) => ({ ...sample, order,
      rank: draw(`${edition}|under-way|${order}`), ...nearestListed(sample.point) }))
      .filter(({ faces, distance: d }) => faces === 'water' && d <= group.reachM)
      .sort((a, b) => a.rank - b.rank || a.order - b.order)
    let placed = 0
    const held = []
    const used = new Set()
    /** The boat a candidate would carry, or undefined where it cannot lie.
     * @param {{point: number[], inward: number[], order: number}} candidate @param {typeof blocked} open */
    const boatAt = ({ point: [px, py], inward: [ux, uy], order }, open) => {
      const key = `${edition}|under-way|${order}`
      const type = boatType(key + '|type')
      const away = pick(group.offshoreM, key + '|offshore') + type.beamM / 2
      const centre = [px - ux * away, py - uy * away]
      if (moving.some(other => Math.hypot(other[0] - centre[0], other[1] - centre[1]) < group.spacingM)) return
      const heading = draw(key + '|heading') < 0.5 ? 1 : -1
      /** @type {Rect} */
      const rect = { centre, u: [-uy * heading, ux * heading], halfLength: type.lengthM / 2, halfWidth: type.beamM / 2 }
      if (!lowWater.containsQuad(corners(rect, group.clearM)) || meets(rect, open) || !free(rect, 3)) return
      return { type, rect, centre }
    }
    const launch = (nucleus, { type, rect, centre }) => {
      occupy(rect, 'boat')
      moving.push(centre)
      boats.push({ id: nextId(nucleus.id, 'under-way'), nucleus: nucleus.id, kind: 'boat', mooring: 'under-way', type, rect, marshAtHigh: false })
      rows.get(nucleus.id).underWay++
      underWay.placed++
    }
    for (const candidate of candidates) {
      if (placed >= group.count) break
      const boat = boatAt(candidate, later.length ? beforeLater : blocked)
      if (!boat) continue
      used.add(candidate.order)
      placed++
      if (later.length && meets(boat.rect, later)) {
        occupy(boat.rect, 'boat')
        moving.push(boat.centre)
        held.push(candidate.nucleus)
        continue
      }
      launch(candidate.nucleus, boat)
    }
    for (const nucleus of held) {
      const refit = candidates.filter(candidate => candidate.nucleus === nucleus && !used.has(candidate.order))
        .map(candidate => ({ candidate, boat: boatAt(candidate, blocked) })).find(({ boat }) => boat)
      if (!refit) {
        dropped++
        continue
      }
      used.add(refit.candidate.order)
      launch(nucleus, refit.boat)
    }
  }
  // Only an edition that names its later land reports the boats it drops.
  return { boats, fences, plots, underWay: later.length ? { ...underWay, dropped } : underWay, report: [...rows.values()] }
}
