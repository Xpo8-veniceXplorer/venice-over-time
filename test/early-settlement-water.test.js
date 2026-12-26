import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import maplibregl from 'maplibre-gl'
import { buildEditions, editionInputs, editions, outputPath, reportText } from '../scripts/early-settlement.mjs'
import { earlyBlockLayers, prepareEarlyBlocks } from '../src/early-block-groups.js'
import { earlyBlockRoofGroup } from '../src/early-block-roofs.js'
import { fenceTriangles, hullTriangles, rigTriangles } from '../src/early-boats.js'
import { earlyBlockCard } from '../src/early-reader.js'
import { placeSettlement, toLocal } from '../src/early-settlement-placement.js'
import { hullOutline, placeWaterAndYards } from '../src/early-settlement-water.js'
import { earlySiteFeatures } from '../src/early-sites.js'
import { editions as timeline } from '../src/catalog.js'
import { churchReadings } from '../src/state.js'

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const data = JSON.parse(read('research/data/early-settlement.json'))
const W = data.waterAndYards
// Each edition's packet and terrain as the generator reads them: c. 1100 keeps both in files of its own.
const inputs = Object.fromEntries(editions.map(edition => [edition, editionInputs(edition)]))
const outputs = Object.fromEntries(editions.map(edition => [edition, JSON.parse(read(outputPath(edition)))]))
const of = (edition, test) => outputs[edition].features.filter(({ properties }) => test(properties))
const groups = edition => of(edition, ({ kind }) => kind === 'block-group')

// Plain geometry, independent of the placement code.
const inRing = ([x, y], ring) => {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [x1, y1] = ring[i], [x2, y2] = ring[j]
    if ((y1 > y) !== (y2 > y) && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1) inside = !inside
  }
  return inside
}
const inPolygon = (point, polygon) => inRing(point, polygon[0]) && !polygon.slice(1).some(hole => inRing(point, hole))
const polygonsOf = geometry => geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
const local = geometry => polygonsOf(geometry).map(polygon => polygon.map(ring => ring.map(toLocal)))
const box = ring => [Math.min(...ring.map(([x]) => x)), Math.min(...ring.map(([, y]) => y)), Math.max(...ring.map(([x]) => x)), Math.max(...ring.map(([, y]) => y))]
const cellsOf = (edition, level) => inputs[edition].terrain.editions[edition].features.map(({ classes, geometry, zone }) =>
  ({ cls: classes[level], zone, polygons: local(geometry).map(polygon => ({ polygon, box: box(polygon[0]) })) }))
const cellAt = (cells, [x, y]) => cells.find(({ polygons }) => polygons.some(({ polygon, box: [w, s, e, n] }) =>
  x >= w && x <= e && y >= s && y <= n && inPolygon([x, y], polygon)))
const working = Object.fromEntries(editions.map(edition => [edition, cellsOf(edition, 1)]))
/** Points across a convex outline: each vertex pulled 2% toward the centre, the edge midpoints and the centre. */
const across = ring => {
  const points = ring.slice(0, -1)
  const centre = [0, 1].map(axis => points.reduce((sum, point) => sum + point[axis], 0) / points.length)
  const pull = point => [point[0] + (centre[0] - point[0]) * 0.02, point[1] + (centre[1] - point[1]) * 0.02]
  return [centre, ...points.map(pull), ...points.map((point, i) => pull([(point[0] + points[(i + 1) % points.length][0]) / 2,
    (point[1] + points[(i + 1) % points.length][1]) / 2]))]
}
/** Points every half metre along a line. */
const along = line => line.slice(1).flatMap((b, i) => {
  const a = line[i]
  const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2)
  return Array.from({ length: steps + 1 }, (_, k) => [a[0] + (b[0] - a[0]) * k / steps, a[1] + (b[1] - a[1]) * k / steps])
})
const segmentDistance = (p, a, b) => {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t)
}
/** The least distance between two outlines that do not overlap. */
const gap = (a, b) => Math.min(...a.flatMap(p => b.slice(1).map((q, i) => segmentDistance(p, b[i], q))),
  ...b.flatMap(p => a.slice(1).map((q, i) => segmentDistance(p, a[i], q))))
const ringOf = feature => feature.geometry.coordinates[0].map(toLocal)
const crosses = (a, b, c, d) => {
  const cross = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])
  return cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0
}
/** Whether two outlines in local metres share any area. */
const meet = (a, b) => a.some(point => inRing(point, b)) || b.some(point => inRing(point, a)) ||
  a.slice(1).some((p, i) => b.slice(1).some((q, j) => crosses(a[i], p, b[j], q)))

test('every moored boat floats or lies drawn up on the marsh beside its landing, ships keep to the deep channels and boats under way to open water', () => {
  for (const edition of editions) {
    const landings = new Map(of(edition, ({ kind }) => kind === 'landing').map(feature => [feature.properties.id, feature]))
    const perLanding = new Map()
    for (const feature of of(edition, ({ kind }) => kind === 'boat' || kind === 'ship')) {
      const p = feature.properties
      const ring = ringOf(feature)
      for (const point of across(ring)) {
        const cell = cellAt(working[edition], point)
        if (p.drawn_up) assert.ok(cell?.cls === 'marsh', `${edition} ${p.id} drawn up on the marsh`)
        else assert.ok(['channel', 'mudflat'].includes(cell?.cls), `${edition} ${p.id} floats`)
        if (p.kind === 'ship') assert.ok(cell.cls === 'channel' && !W.ships.excludeZones.includes(cell.zone), `${edition} ${p.id} in a deep channel`)
      }
      if (p.item === 'boat') {
        const landing = landings.get(p.landing)
        assert.ok(landing, `${edition} ${p.id} has its landing`)
        assert.ok(gap(ring, ringOf(landing)) <= 1, `${edition} ${p.id} lies beside ${p.landing}`)
        perLanding.set(p.landing, (perLanding.get(p.landing) ?? 0) + 1)
      } else assert.equal(p.landing, undefined, p.id)
      const type = [...W.boats.types, ...W.ships.types].find(({ id }) => id === p.boat)
      assert.ok(type && type.lengthM === p.length && type.beamM === p.beam && type.freeboardM === p.height, p.id)
    }
    assert.ok([...perLanding.values()].every(count => count <= W.boats.perLandingMax), edition)
  }
})

test('the 996 lease dates people from Poveglia while reed fences remain conjectural', () => {
  const island = data.nuclei.find(nucleus => nucleus.id === 'poveglia')
  assert.equal(island.editions.c840.state, 'absent')
  assert.equal(island.editions.c1000.state, 'label')
  assert.equal(island.firstSecureDate.earliest, 996)
  for (const id of editions) {
    const fence = outputs[id].waterYards.fence
    assert.equal(fence.grades.date, 'D', id)
    assert.ok(fence.sources.some(key => outputs[id].sources[key].url.endsWith('/documenti-veneziani-venezia-30/')), id)
    for (const locale of ['en', 'it']) {
      assert.match(fence.note[locale], /996.*Poveglia.*San Zaccaria/, id)
      assert.match(fence.reasoning.date[locale], /1058.*1196.*grisiole.*Ammiana.*Costanziaco/, id)
    }
  }
})

test('reed fish fences stand wholly on the tidal flats, never on land or in or across a channel', () => {
  for (const edition of editions) {
    const fences = of(edition, ({ kind }) => kind === 'fence')
    for (const feature of fences) {
      const line = feature.geometry.coordinates.map(toLocal)
      for (const point of along(line)) assert.equal(cellAt(working[edition], point)?.cls, 'mudflat', `${edition} ${feature.properties.id}`)
      // Each end is rounded to 1e-7 degrees, about a centimetre.
      const length = Math.hypot(line[1][0] - line[0][0], line[1][1] - line[0][1])
      assert.ok(W.fishFences.lengthsM.some(value => Math.abs(value - length) < 0.02) && feature.properties.length === Math.round(length), feature.properties.id)
    }
    // Apart, so they read as separate enclosures.
    const centres = fences.map(({ geometry }) => geometry.coordinates.map(toLocal)).map(([a, b]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2])
    for (const [i, a] of centres.entries()) {
      // Less the centimetre each rounded end may move.
      for (const b of centres.slice(i + 1)) assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) >= W.fishFences.placement.spacingM - 0.02, edition)
    }
  }
  assert.ok(of('c840', ({ kind }) => kind === 'fence').length > 0)
})

test('gardens, the vineyard and pens stand on firm ground inside their nucleus, clear of the sites, the buildings and each other', () => {
  for (const edition of editions) {
    // An edition may place a nucleus from anchors of its own.
    const anchors = new Map(inputs[edition].data.nuclei.map(({ id, anchors: points, editions: states }) =>
      [id, (states[edition]?.anchors ?? points ?? []).map(({ coordinate }) => toLocal(coordinate))]))
    // A market's stalls stand in its block and take no part in the houses' placement.
    const drawn = groups(edition).filter(({ properties }) => !properties.stalls).map(({ properties }) => properties.setting)
    const axis = JSON.parse(read('research/data/early-lagoon/rivoalto-archipelago.json')).grandCanalAxis.map(toLocal)
    const segments = axis.slice(1).map((point, i) => [axis[i], point])
    const distance = (point, id) => Math.min(...anchors.get(id).map(at => segments.some(([a, b]) => crosses(point, at, a, b))
      ? Infinity : Math.hypot(point[0] - at[0], point[1] - at[1])))
    const reach = new Map(groups(edition).map(({ properties }) => [properties.setting, properties.reach_m]))
    const sites = []
    for (const reading of churchReadings) {
      for (const { geometry, properties } of earlySiteFeatures(edition, reading).features) {
        // A settled ground, such as the Murano bank at c. 1160, is where the houses and their yards stand.
        if (properties.settled) continue
        if (geometry.type === 'Polygon' || geometry.type === 'MultiPolygon') for (const [outer] of local(geometry)) sites.push([properties.id, outer])
      }
    }
    const E = inputs[edition].data.parameters[edition]
    // The shared zones without houses before 1000, less those an edition lets lapse (c. 1120).
    const lapsed = E.lapsedZones?.ids ?? []
    for (const { id, polygon } of [...data.parameters.neverZones.filter(({ id }) => !lapsed.includes(id)), ...(E.neverZones ?? [])]) {
      sites.push([id, polygon.map(toLocal)])
    }
    // At c. 1000 the discs of the lagoon model where no house stood before 1000, and at c. 1100 those of either date.
    const discs = (E.neverBefore1000 ? JSON.parse(read(E.neverBefore1000.file))[E.neverBefore1000.key] : [])
      .map(([id, centre, radius]) => ({ id, centre: toLocal(centre), radius }))
    // The gardens and pen of a bank without houses have a test of their own (early-settlement-c1000.test.js).
    const plots = of(edition, ({ kind, item }) => kind === 'open-plot' && !item.startsWith('bank-'))
    const others = of(edition, ({ kind }) => ['roof-unit', 'landing', 'open-plot'].includes(kind)).map(feature => ({ id: feature.properties.id, ring: ringOf(feature) }))
    for (const feature of plots) {
      const p = feature.properties
      const ring = ringOf(feature)
      assert.ok(['garden', 'vineyard', 'pen'].includes(p.use) && p.use === p.item, p.id)
      for (const point of across(ring)) assert.equal(cellAt(working[edition], point)?.cls, 'land', `${edition} ${p.id} on firm ground`)
      for (const corner of ring) assert.ok(distance(corner, p.setting) <= reach.get(p.setting), `${edition} ${p.id} within its nucleus`)
      const centre = across(ring)[0]
      assert.equal(drawn.reduce((best, id) => distance(centre, id) < distance(centre, best) ? id : best), p.setting, `${edition} ${p.id} nearest its nucleus`)
      // 2 m from every site and zone: a corner pushed out 1.9 m along both sides still misses them.
      const [w, s, e, n] = box(ring)
      for (const [id, outer] of sites) {
        const [ow, os, oe, on] = box(outer)
        if (ow > e + 2 || oe < w - 2 || os > n + 2 || on < s - 2) continue
        assert.ok(!meet(ring, outer) && gap(ring, outer) >= 1.9, `${edition} ${p.id} keeps clear of ${id}`)
      }
      for (const { id, centre: [x, y], radius } of discs) {
        assert.ok(along(ring).every(([px, py]) => Math.hypot(px - x, py - y) > radius + 1.9), `${edition} ${p.id} keeps clear of ${id}`)
      }
      for (const other of others) {
        if (other.id === p.id) continue
        const [ow, os, oe, on] = box(other.ring)
        if (ow > e + 1 || oe < w - 1 || os > n + 1 || on < s - 1) continue
        assert.ok(!meet(ring, other.ring) && gap(ring, other.ring) >= 0.9, `${edition} ${p.id} keeps clear of ${other.id}`)
      }
    }
    assert.ok(plots.length > 0, edition)
  }
})

test('each nucleus draws its boats, fences, gardens and pens from the households drawn, or reports those it could not place', () => {
  const built = buildEditions()
  for (const edition of editions) {
    const report = reportText(edition, built[edition]).split('\n')
    for (const { properties: g } of groups(edition)) {
      const mine = item => of(edition, p => p.block_id === g.id && p.item === item).length
      const targets = {
        boats: Math.round(g.households / W.boats.householdsPerBoat.value),
        ships: inputs[edition].data.waterAndYards.ships[edition]?.at?.[g.setting] ?? 0,
        fences: Math.round(g.households / W.fishFences.householdsPerFence.value),
        gardens: Math.round(g.households * W.gardens.perHousehold.value),
        vineyards: W.vineyard[edition]?.nucleus === g.setting ? 1 : 0,
        pens: Math.round(g.households / W.pens.householdsPerPen.value),
      }
      const items = { boats: 'boat', ships: 'ship', fences: 'fence', gardens: 'garden', vineyards: 'vineyard', pens: 'pen' }
      for (const [key, item] of Object.entries(items)) {
        assert.equal(g[key + '_target'], targets[key], `${g.id} ${key}`)
        assert.equal(g[key], mine(item), `${g.id} ${key}`)
        assert.ok(g[key] <= g[key + '_target'], `${g.id} ${key}`)
      }
      assert.equal(g.under_way, mine('boat-under-way'), g.id)
      // The line after the nucleus's own names what it could not place.
      const line = report[report.findIndex(text => text.trim().startsWith(g.setting + ' ')) + 1]
      assert.equal(/NOT PLACED/.test(line), Object.keys(items).some(key => g[key] < g[key + '_target']), line)
    }
    const { waterAndYards: summary } = outputs[edition].summary
    assert.equal(summary.underWay.placed, of(edition, ({ item }) => item === 'boat-under-way').length)
    // c. 1000 has two groups under way, round Rialto and at Torcello.
    const own = inputs[edition].data.waterAndYards
    assert.equal(summary.underWay.target, [own.underWay[edition] ?? []].flat().reduce((sum, { value }) => sum + value, 0))
    assert.ok(summary.underWay.placed <= summary.underWay.target)
    assert.deepEqual(summary.shipsRange, own.ships[edition]?.range ?? [0, 0])
    assert.equal(summary.boats.placed, of(edition, ({ item }) => item === 'boat').length)
  }
  // Ships and boats under way are drawn only where the land-and-water theme gives a value: Torcello at c. 700, Rialto at c. 840.
  assert.deepEqual(Object.keys(W.ships.c700.at), ['torcello'])
  assert.equal(W.underWay.c840.area, 'rivoalto')
  assert.ok(of('c840', ({ item }) => item === 'ship').every(({ properties }) => ['olivolo', 'ducal-centre-houses'].includes(properties.setting)))
})

test('no salt pan is drawn before 958, and at c. 1000 the settlement counts the terrain’s complexes and draws none of its own', () => {
  assert.equal(W.saltPans.firstRecordYear, 958)
  assert.equal(W.saltPans.drawn, false)
  const years = Object.fromEntries(timeline('en').map(era => [era.id, era.year]))
  for (const edition of editions) {
    // The c. 1000 terrain draws one complex at the edge of the Rialto group and three at Murano; c. 1050 and c. 1100 keep
    // them, and c. 1120 replaces the Luprio complex with that of 1106 in Castello, which c. 1160 keeps.
    if (['c1000', 'c1050', 'c1100', 'c1120', 'c1160'].includes(edition)) assert.equal(outputs[edition].summary.waterAndYards.saltPans, 4)
    else {
      assert.ok(years[edition] < W.saltPans.firstRecordYear, edition)
      assert.equal(outputs[edition].summary.waterAndYards.saltPans, 0)
    }
    assert.deepEqual(of(edition, properties => Object.values(properties).some(value => typeof value === 'string' && /salt/i.test(value))), [], edition)
  }
})

test('the placement moors boats at the landings, keeps fences on the flats and puts gardens and pens behind the houses', () => {
  // An island in a tidal flat, with a deep channel along its south side.
  const square = (x0, y0, x1, y1) => [[[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]]
  const island = square(0, 10, 80, 60)
  const channel = square(-150, -150, 230, 0)
  const flat = [square(-150, 0, 230, 200)[0], [[0, 10], [0, 60], [80, 60], [80, 10], [0, 10]]]
  const settlement = placeSettlement({
    edition: 'test', land: [island], highLand: [island], water: [channel, flat], exclusions: [],
    nuclei: [{ id: 'island', anchors: [[40, 35]], households: 12, huts: 0, elite: 0, large: 0, extentHa: 0.4, extentMaxHa: 0.4, radiusM: 50,
      densityMaxPerHa: 200 }],
    rules: {
      frontageM: 9, setbacksM: [2, 13, 24], rowPenaltyM: 15, gapM: 1, siteMarginM: 2, sampleM: 2, maxReachM: 300, maxDepthM: 600,
      buildingsPerHousehold: 1, landing: { widthM: 2.2, reachM: 4 },
      types: { house: { type: 'house', width: 5, length: 9, eaves: 2.4, storeys: 1, wall: 'wattle-and-daub' } },
      houseWidthsM: [5], houseLengthsM: [9], eavesM: [2.4], shingleShare: 0.1, pitch: { thatch: 50, shingle: 40 },
    },
  })
  const households = settlement.report[0].households.placed
  const input = {
    edition: 'test', land: [island], highLand: [island], water: [channel, flat], shipWater: [channel], mudflat: [flat], lowWater: [channel, flat], marsh: [], shore: [island],
    exclusions: [], nuclei: [{ id: 'island', anchors: [[40, 35]], households, reachM: 80 }],
    buildings: settlement.buildings, landings: settlement.landings,
    rules: {
      siteMarginM: 2,
      boats: { householdsPerBoat: 1.5, perLandingMax: 2, offBankM: 0.8, gapM: 0.4,
        types: [{ id: 'logboat', lengthM: 6.4, beamM: 0.7, freeboardM: 0.3, share: 1 }] },
      ships: { count: { island: 1 }, types: [{ id: 'coaster', lengthM: 11, beamM: 3.6, freeboardM: 1, mastM: 8 }], offBankM: [2.5, 6], gapM: 1.5,
        sampleM: 6, reachM: 400 },
      underWay: [{ count: 2, nuclei: ['island'], offshoreM: [8, 12], clearM: 2, spacingM: 40, sampleM: 15, reachM: 400 }],
      fences: { householdsPerFence: 4, lengthsM: [20, 30], offshoreM: [5], spacingM: 25, keepClearM: 6, beyondReachM: 150, sampleM: 10 },
      gardens: { perHousehold: 1, widthsM: [6], lengthsM: [6] },
      pens: { householdsPerPen: 4, footprintM: [4, 5] },
      yards: { gapM: 1, depthM: 30, stepM: 2 },
    },
  }
  const placed = placeWaterAndYards(input)
  assert.deepEqual(placed, placeWaterAndYards(input), 'the same input gives the same result')
  const corners = ({ centre: [cx, cy], u: [ux, uy], halfLength: l, halfWidth: w }) =>
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => [cx + ux * l * s - uy * w * t, cy + uy * l * s + ux * w * t])
  const onIsland = ([x, y]) => x > 0 && x < 80 && y > 10 && y < 60
  const [row] = placed.report
  assert.ok(households >= 8 && settlement.landings.length > 0)
  assert.equal(row.boats.target, Math.round(households / 1.5))
  assert.ok(row.boats.placed > 0)
  for (const boat of placed.boats) {
    assert.ok(corners(boat.rect).every(point => !onIsland(point)), boat.id)
    if (boat.mooring === 'landing') {
      const landing = settlement.landings.find(({ id }) => id === boat.landing)
      assert.ok(Math.hypot(boat.rect.centre[0] - landing.rect.centre[0], boat.rect.centre[1] - landing.rect.centre[1]) < 8, boat.id)
    }
    if (boat.kind === 'ship') assert.ok(corners(boat.rect).every(([, y]) => y < 0), `${boat.id} lies in the channel`)
  }
  assert.equal(placed.boats.filter(({ kind }) => kind === 'ship').length, 1)
  assert.ok(placed.fences.length > 0 && placed.fences.length <= Math.round(households / 4))
  for (const fence of placed.fences) {
    // On the flat: off the island and north of the channel.
    for (const point of corners(fence.rect)) assert.ok(!onIsland(point) && point[1] > 0, fence.id)
  }
  assert.equal(row.gardens.target, households)
  assert.ok(row.gardens.placed > 0 && row.pens.placed > 0)
  for (const plot of placed.plots) {
    assert.ok(corners(plot.rect).every(onIsland), plot.id)
    // Behind its house: further from the bank the house faces than the house itself.
    const house = settlement.buildings.find(({ household, type }) => household === plot.household && type === 'house')
    const depth = rect => (rect.centre[0] - house.slot.point[0]) * house.slot.inward[0] + (rect.centre[1] - house.slot.point[1]) * house.slot.inward[1]
    if (house) assert.ok(depth(plot.rect) > depth(house.rect), plot.id)
  }
})

test('a boat is an open hull on the water, a ship carries a mast and yard, and fences stand upright', () => {
  const outline = hullOutline({ centre: [0, 0], u: [1, 0], halfLength: 3.2, halfWidth: 0.35 })
  assert.deepEqual(outline[0], [3.2, 0])
  assert.deepEqual(outline[3], [-3.2, 0])
  const { hull, lines } = hullTriangles(outline, 0.3)
  const z = hull.filter((_, i) => i % 3 === 2), x = hull.filter((_, i) => i % 3 === 0)
  assert.equal(Math.min(...z), 0)
  assert.equal(Math.max(...z), 0.3)
  assert.ok(Math.abs(Math.max(...x) - 3.2) < 1e-9 && Math.abs(Math.min(...x) + 3.2) < 1e-9)
  assert.equal(hull.length / 9, 6 * 4 + 4)
  assert.equal(lines.length, 6 * 6)
  const rig = rigTriangles(hullOutline({ centre: [0, 0], u: [0, 1], halfLength: 7.5, halfWidth: 2.5 }), 1.3, 10.5)
  const pole = rig.slice(0, rig.length / 2)
  assert.ok(Math.abs(Math.max(...pole.filter((_, i) => i % 3 === 2)) - 10.5) < 1e-9)
  // A 15 m lateen yard at 45 degrees projects about 10.6 m along the keel.
  const ys = rig.slice(pole.length).filter((_, i) => i % 3 === 1)
  assert.ok(Math.abs(Math.max(...ys) - Math.min(...ys) - 15 * Math.SQRT1_2) < 0.15)
  const fence = fenceTriangles([[0, 0], [10, 0], [10, 5]], [1, 2, 3], 0.9)
  assert.equal(fence.length / 9, 4)
  assert.deepEqual([fence[2], fence[5], fence[8]], [1, 2, 2.9])
})

test('the 3D scene draws the boats and fences in their own meshes, each triangle naming its record, and hides those of marsh houses at high water', () => {
  const blocks = prepareEarlyBlocks(outputs.c840)
  const origin = maplibregl.MercatorCoordinate.fromLngLat([12.335, 45.435])
  const scale = origin.meterInMercatorCoordinateUnits()
  const ids = (group, part) => new Set(group.children.filter(child => child.type === 'Mesh' && child.material.name.startsWith(part))
    .flatMap(child => [...child.geometry.userData.faceRecords.faces].map(face => child.geometry.userData.faceRecords.ids[face])))
  const working = earlyBlockRoofGroup(blocks, origin, scale)
  const craft = ids(working, 'early-block-craft-')
  const fences = ids(working, 'early-block-fence-')
  const items = item => of('c840', properties => properties.item === item).map(({ properties }) => properties.id)
  assert.deepEqual([...craft].sort(), [...items('boat'), ...items('boat-under-way'), ...items('ship')].sort())
  assert.deepEqual([...fences].sort(), [...items('fence'), ...items('garden'), ...items('vineyard'), ...items('pen')].sort())
  const high = earlyBlockRoofGroup(blocks, origin, scale, '', { water: 'high' })
  const hidden = of('c840', properties => ['boat', 'open-plot'].includes(properties.kind) && properties.marsh_at_high).map(({ properties }) => properties.id)
  assert.ok(hidden.every(id => !ids(high, 'early-block-craft-').has(id) && !ids(high, 'early-block-fence-').has(id)))
  // In an evidence view each takes the colour of its grade.
  const graded = earlyBlockRoofGroup(blocks, origin, scale, 'position')
  assert.ok(graded.children.some(child => child.type === 'Mesh' && child.material.name === 'early-block-craft-grade-D'))
})

test('a boat, ship, fish fence, garden, vineyard and pen each open a record with its count, grades and sources in both languages', () => {
  const era = timeline('en').find(({ id }) => id === 'c840')
  prepareEarlyBlocks(outputs.c840)
  const first = item => of('c840', properties => properties.item === item)[0].properties.id
  const titles = {
    en: { boat: /Conjectural moored boat/, 'boat-under-way': /Conjectural boat under way/, ship: /Conjectural ship/, fence: /Conjectural reed fish fence/,
      garden: /Conjectural garden/, vineyard: /Conjectural walled vineyard/, pen: /Conjectural animal pen/ },
    it: { boat: /Barca ormeggiata congetturale/, 'boat-under-way': /Barca in navigazione congetturale/, ship: /Nave congetturale/,
      fence: /Chiusura da pesca in canne congetturale/, garden: /Orto congetturale/, vineyard: /Vigna cinta da muro congetturale/,
      pen: /Recinto per animali congetturale/ },
  }
  for (const locale of ['en', 'it']) {
    for (const [item, title] of Object.entries(titles[locale])) {
      const card = earlyBlockCard(first(item), era, locale)
      assert.match(card, title, `${locale} ${item}`)
      assert.match(card, /<dt>[^<]+<\/dt><dd><b>D<\/b>/, `${locale} ${item}`)
      assert.match(card, /land-and-water-use\.md/, `${locale} ${item}`)
      assert.match(card, locale === 'en' ? / drawn / : /Disegnat/, `${locale} ${item}`)
    }
    const fence = earlyBlockCard(first('fence'), era, locale)
    assert.match(fence, locale === 'en' ? /no number of fences or households/ : /Non indica il numero di graticci o di famiglie/)
    assert.match(fence, /1058.*1196.*grisiole/s)
    assert.match(fence, /documenti-veneziani-venezia-30/)
    assert.match(earlyBlockCard('c840-settlement-olivolo', era, locale), locale === 'en' ? /garden/ : /orti/)
  }
})

test('a boat drawn up on the marsh is described as drawn up, not moored, and a short count blames no free water or marsh', () => {
  const era = timeline('en').find(({ id }) => id === 'c700')
  prepareEarlyBlocks(outputs.c700)
  const boat = of('c700', properties => properties.id === 'c700-san-geminiano-boat-001')[0].properties
  assert.equal(boat.drawn_up, true)
  const words = {
    en: { title: /Conjectural boat drawn up on the marsh/, describe: /drawn up on the marsh beside the landing of a conjectural house\./,
      count: /boats drawn at the landings of this settlement/, moored: /moored/i },
    it: { title: /Barca congetturale tirata in secco sulla barena/, describe: /tirata in secco sulla barena accanto all’approdo di una casa congetturale\./,
      count: /barche su \d+ agli approdi di questo abitato/, moored: /ormeggiat/ },
  }
  for (const [locale, { title, describe, count, moored }] of Object.entries(words)) {
    const card = earlyBlockCard(boat.id, era, locale)
    const paragraphs = [...card.matchAll(/<(?:h3|p)[^>]*>([^<]*)<\/(?:h3|p)>/g)].map(([, text]) => text)
    // The title, the description and the count; the shared note quotes the sources on boats moored at the landings.
    for (const [index, pattern] of [[0, title], [2, describe]]) {
      assert.match(paragraphs[index], pattern, locale)
      assert.doesNotMatch(paragraphs[index], moored, locale)
    }
    assert.match(card, count, locale)
  }
  // The Grand Canal bend draws 22 of its 30 boats: its 11 landings each hold the most they take, two.
  const c840 = timeline('en').find(({ id }) => id === 'c840')
  prepareEarlyBlocks(outputs.c840)
  const short = of('c840', properties => properties.kind === 'boat' && properties.block_id === 'c840-settlement-grand-canal-bend')[0].properties.id
  assert.match(earlyBlockCard(short, c840, 'en'), /each takes at most two boats, on free water or marsh beside it/)
  assert.match(earlyBlockCard(short, c840, 'it'), /ognuno ne accoglie al massimo due, su acqua libera o barena accanto/)
})

test('in the 3D roof view a boat, ship or fence, which has no roof, takes the neutral colour of the flat map', () => {
  const blocks = prepareEarlyBlocks(outputs.c840)
  const origin = maplibregl.MercatorCoordinate.fromLngLat([12.335, 45.435])
  const scale = origin.meterInMercatorCoordinateUnits()
  const group = earlyBlockRoofGroup(blocks, origin, scale, 'roof')
  const footprint = earlyBlockLayers({ flat: true, grade: 'roof', water: '#000', settlement: true })
    .find(layer => layer.id === 'early-block-footprint').paint['fill-color']
  const neutral = footprint[footprint.indexOf('N') + 1]
  for (const part of ['early-block-craft-grade-N', 'early-block-fence-grade-N']) {
    const mesh = group.children.find(child => child.type === 'Mesh' && child.material.name === part)
    assert.equal('#' + mesh.material.color.getHexString(), neutral, part)
  }
})
