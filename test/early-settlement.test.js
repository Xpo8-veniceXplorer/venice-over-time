import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { setTimeout } from 'node:timers/promises'
import maplibregl from 'maplibre-gl'
import { buildEditions, editionInputs, editions, outputPath, reportText, serialise } from '../scripts/early-settlement.mjs'
import { earlyBlockLayers, prepareEarlyBlocks } from '../src/early-block-groups.js'
import { earlyBlockRoofGroup, gableTriangles } from '../src/early-block-roofs.js'
import { earlyBlockCard, earlyStory } from '../src/early-reader.js'
import { heldGround, placeSettlement, settlementOwner, toLocal } from '../src/early-settlement-placement.js'
import { earlySiteFeatures } from '../src/early-sites.js'
import { earlyStyle } from '../src/early-style.js'
import { editions as timeline } from '../src/catalog.js'
import { churchReadings, readState, stateURL } from '../src/state.js'
import { installSceneDoubles } from './support/scene-entry.js'

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const data = JSON.parse(read('research/data/early-settlement.json'))
// Each edition's packet and terrain as the generator reads them: c. 1100 keeps both in files of its own.
const inputs = Object.fromEntries(editions.map(edition => [edition, editionInputs(edition)]))
const outputs = Object.fromEntries(editions.map(edition => [edition, JSON.parse(read(outputPath(edition)))]))
const groups = edition => outputs[edition].features.filter(({ properties }) => properties.kind === 'block-group')
const buildings = edition => outputs[edition].features.filter(({ properties }) => properties.kind === 'roof-unit')
const landings = edition => outputs[edition].features.filter(({ properties }) => properties.kind === 'landing')

// Plain geometry, independent of the placement code: even-odd point in ring and segment crossings.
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
const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
const crosses = (a, b, c, d) => cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0
/** Whether two polygons in local metres share any area. */
const meet = (a, b) => a[0].some(point => inPolygon(point, b)) || b[0].some(point => inPolygon(point, a)) ||
  a.some(ring => ring.slice(1).some((point, i) => b.some(other => other.slice(1).some((q, j) => crosses(ring[i], point, other[j], q)))))
const local = geometry => polygonsOf(geometry).map(polygon => polygon.map(ring => ring.map(toLocal)))
/** A footprint widened outward by `metres` on every side, in local metres. Its ring runs a, b, c, d with ab and ad as sides. */
const widened = (feature, metres) => {
  const [a, b, c, d] = feature.geometry.coordinates[0].map(toLocal)
  const unit = (p, q) => [(q[0] - p[0]) / Math.hypot(q[0] - p[0], q[1] - p[1]), (q[1] - p[1]) / Math.hypot(q[0] - p[0], q[1] - p[1])]
  const u = unit(a, b), v = unit(a, d)
  const move = (point, su, sv) => [point[0] + (u[0] * su + v[0] * sv) * metres, point[1] + (u[1] * su + v[1] * sv) * metres]
  const ring = [move(a, -1, -1), move(b, 1, -1), move(c, 1, 1), move(d, -1, 1)]
  return [[...ring, ring[0]]]
}
/** Points across a footprint: corners just inside, edge midpoints, the centre and a 1 m grid. */
const samples = feature => {
  const [a, b, , d] = feature.geometry.coordinates[0].map(toLocal)
  const u = [b[0] - a[0], b[1] - a[1]], v = [d[0] - a[0], d[1] - a[1]]
  const steps = [Math.ceil(Math.hypot(...u)), Math.ceil(Math.hypot(...v))]
  const points = []
  for (let i = 0; i <= steps[0]; i++) {
    for (let j = 0; j <= steps[1]; j++) {
      const s = Math.min(Math.max(i / steps[0], 0.005), 0.995), t = Math.min(Math.max(j / steps[1], 0.005), 0.995)
      points.push([a[0] + u[0] * s + v[0] * t, a[1] + u[1] * s + v[1] * t])
    }
  }
  return points
}
const box = ring => [Math.min(...ring.map(([x]) => x)), Math.min(...ring.map(([, y]) => y)), Math.max(...ring.map(([x]) => x)), Math.max(...ring.map(([, y]) => y))]
const cellsOf = (edition, level) => inputs[edition].terrain.editions[edition].features.map(({ classes, geometry, zone }) =>
  ({ cls: classes[level], zone, polygons: local(geometry).map(polygon => ({ polygon, box: box(polygon[0]) })) }))
const classAt = (cells, [x, y]) => cells.find(({ polygons }) => polygons.some(({ polygon, box: [w, s, e, n] }) =>
  x >= w && x <= e && y >= s && y <= n && inPolygon([x, y], polygon)))

test('a settlement holds only ground reachable from one of its anchors without crossing the Grand Canal', () => {
  const canal = [[0, -100], [0, 0], [0, 100]]
  const west = { id: 'west', anchors: [[-2, 0]] }
  const east = { id: 'east', anchors: [[20, 3], [8, 0]] }
  const owner = settlementOwner([west, east], canal, 20)
  assert.deepEqual(owner([1, 0]), { nucleus: east, distance: 7 })
  assert.equal(owner([-1, 0]).nucleus, west)
  assert.equal(settlementOwner([west], canal, 20)([1, 0]).nucleus, undefined)
  assert.equal(owner([41, 3]).nucleus, undefined)
  const holds = heldGround({
    land: [[[[-10, -10], [10, -10], [10, 10], [-10, 10], [-10, -10]]]],
    canalAxis: canal, nuclei: [west], report: [{ id: west.id, extentRadiusM: 10 }],
  })
  assert.equal(holds([-1, 1]), true)
  assert.equal(holds([1, 1]), false)
})

test('all seven editions keep houses, sheds, yards and landings on their settlement’s side of the Grand Canal', () => {
  const axis = JSON.parse(read('research/data/early-lagoon/rivoalto-archipelago.json')).grandCanalAxis.map(toLocal)
  const segments = axis.slice(1).map((point, i) => [axis[i], point])
  for (const era of editions) {
    const groups = new Map(inputs[era].data.nuclei.map(({ id, anchors, editions }) =>
      [id, (editions[era]?.anchors ?? anchors ?? []).map(({ coordinate }) => toLocal(coordinate))]))
    assert.deepEqual(groups.get('ca-foscari'), [toLocal([12.32641, 45.43455])])
    for (const { properties: p, geometry } of outputs[era].features) {
      if (!['roof-unit', 'landing', 'open-plot'].includes(p.kind) || p.building === 'stall' || p.item?.startsWith('bank-')) continue
      const [a, , c] = geometry.coordinates[0].map(toLocal)
      const middle = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]
      const anchors = groups.get(p.setting)
      assert.ok(anchors.some(at => !segments.some(([u, v]) => crosses(at, middle, u, v))), p.id)
    }
  }
})

let built
const build = () => (built ??= buildEditions())

test('the checked-in conjectural houses are exactly what the generator writes, run after run', () => {
  const first = build()
  const second = buildEditions()
  for (const edition of editions) {
    const text = serialise(first[edition].collection)
    assert.equal(text, read(outputPath(edition)), `${edition}: re-run node scripts/early-settlement.mjs`)
    assert.equal(serialise(second[edition].collection), text, `${edition}: the same inputs give the same output`)
  }
})

test('no conjectural house stands in water or marsh at the working water, and high water hides those on natural marsh then', () => {
  for (const edition of editions) {
    const working = cellsOf(edition, 1)
    const high = cellsOf(edition, 2)
    // A settled site ground, such as the Murano bank at c. 1160, is drawn dry at every water level with the houses on it.
    const settled = earlySiteFeatures(edition).features.filter(({ properties }) => properties.settled).flatMap(({ geometry }) => local(geometry))
    for (const feature of buildings(edition)) {
      const points = samples(feature)
      const wet = points.filter(point => classAt(working, point)?.cls !== 'land')
      assert.deepEqual(wet, [], `${edition} ${feature.properties.id}`)
      // The corners themselves too: marsh may clip a corner by a few centimetres, inside the sampled grid's edge. Made
      // ground, raised and kept by its builders, keeps its houses at high water, as the built ground of c. 1200 does.
      const marsh = [...points, ...feature.geometry.coordinates[0].slice(0, 4).map(toLocal)]
        .some(point => classAt(high, point)?.cls !== 'land' && classAt(working, point)?.zone !== 'rivoalto-made-ground' &&
          !settled.some(polygon => inPolygon(point, polygon)))
      assert.equal(Boolean(feature.properties.marsh_at_high), marsh, `${edition} ${feature.properties.id} at high water`)
    }
    // A landing reaches out from the bank, off the firm ground. Its ring starts at the outer end: a–b and c–d are the
    // long sides, d–a is the tip and b–c the end at the bank, on the side of its house.
    const houses = new Map(buildings(edition).map(feature => [feature.properties.id, feature]))
    for (const feature of landings(edition)) {
      const [a, b, c, d] = feature.geometry.coordinates[0].map(toLocal)
      const tip = [(d[0] + a[0]) / 2, (d[1] + a[1]) / 2], bank = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2]
      const [p, , q] = houses.get(feature.properties.house).geometry.coordinates[0].map(toLocal)
      const house = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
      const fromHouse = point => Math.hypot(point[0] - house[0], point[1] - house[1])
      assert.ok(fromHouse(tip) > fromHouse(bank) + 3, `${edition} ${feature.properties.id} runs out from its house`)
      const cell = classAt(working, tip)
      assert.ok(cell && cell.cls !== 'land', `${edition} ${feature.properties.id} ends off the firm ground`)
    }
  }
})

test('conjectural houses and landings keep 2 m clear of every detailed site and the never-before-1000 zones', () => {
  for (const edition of editions) {
    const sites = new Map()
    for (const reading of churchReadings) {
      for (const { geometry, properties } of earlySiteFeatures(edition, reading).features) {
        // A court inside a site, such as the castrum's, belongs to the site. A settled ground, such as the Murano bank at
        // c. 1160, is where the houses stand.
        if ((geometry.type === 'Polygon' || geometry.type === 'MultiPolygon') && !properties.settled) {
          sites.set(properties.id, local(geometry).map(([outer]) => [outer]))
        }
      }
    }
    for (const nucleus of inputs[edition].data.nuclei) {
      for (const reference of [nucleus.detailedSite, nucleus.excludeFootprints].filter(Boolean)) {
        const packet = JSON.parse(read(reference.file))
        for (const id of reference.featureIds) {
          sites.set(id, local(packet.features.find(({ properties }) => properties.id === id).geometry).map(([outer]) => [outer]))
        }
      }
    }
    if (edition === 'c840') assert.ok(sites.has('ducal-first-forlati'), 'every reading of the first San Marco')
    // At c. 1000 also the edition's own zones and the discs of the lagoon model where no house stood before 1000.
    const E = inputs[edition].data.parameters[edition]
    const discs = E.neverBefore1000 ? JSON.parse(read(E.neverBefore1000.file))[E.neverBefore1000.key] : []
    // The shared zones, less those an edition lets lapse (c. 1120), and the edition's own.
    const lapsed = E.lapsedZones?.ids ?? []
    const zones = [...data.parameters.neverZones.filter(({ id }) => !lapsed.includes(id)), ...(E.neverZones ?? [])]
      .map(({ id, polygon }) => [id, [[polygon.map(toLocal)]]])
    const precinct = inputs[edition].terrain.editions[edition].features.filter(({ zone }) => zone === 'torcello-cathedral-ground')
      .map(({ id, geometry }) => [id, local(geometry)])
    for (const feature of [...buildings(edition), ...landings(edition)]) {
      const clear = widened(feature, 1.9)
      // A market's stalls stand inside its own block.
      const block = inputs[edition].data.nuclei.find(({ id }) => id === feature.properties.setting)?.editions[edition]?.market?.blockId
      for (const [id, polygons] of [...sites, ...zones, ...precinct]) {
        if (id === block) continue
        assert.ok(!polygons.some(polygon => meet(clear, polygon)), `${edition} ${feature.properties.id} meets ${id}`)
      }
      // Each disc: every point along the widened outline stands outside it.
      for (const [id, centre, radius] of discs) {
        const [x, y] = toLocal(centre)
        const ring = clear[0]
        const near = ring.slice(1).flatMap((b, i) => Array.from({ length: 41 }, (_, k) =>
          [ring[i][0] + (b[0] - ring[i][0]) * k / 40, ring[i][1] + (b[1] - ring[i][1]) * k / 40]))
        assert.ok(near.every(([px, py]) => Math.hypot(px - x, py - y) > radius), `${edition} ${feature.properties.id} meets ${id}`)
      }
    }
  }
})

test('each nucleus draws its working value of households, or fewer with the shortfall reported', () => {
  for (const edition of editions) {
    const report = reportText(edition, build()[edition])
    for (const group of groups(edition)) {
      const p = group.properties
      const entry = inputs[edition].data.nuclei.find(({ id }) => id === p.setting).editions[edition]
      assert.equal(entry.massing, 'default-on', p.id)
      // A hamlet counted from its ground (c. 1160) takes its households from its free disc ground at its density.
      if (entry.yields?.perHa) assert.ok(Math.abs(p.households_target - p.disc_ground_ha * entry.yields.perHa) < 1, p.id)
      else assert.equal(p.households_target, entry.households?.value ?? 0, p.id)
      const mine = buildings(edition).filter(({ properties }) => properties.block_id === p.id)
      const households = new Set(mine.filter(({ properties }) => properties.household).map(({ properties }) => properties.household))
      assert.equal(households.size, p.households, p.id)
      assert.equal(mine.filter(({ properties }) => ['house', 'elite', 'large'].includes(properties.building)).length, p.households, p.id)
      assert.equal(mine.length, p.buildings, p.id)
      // The elite or two-level houses are those households the edition's count or share spreads through the nucleus.
      const elite = entry.elite ?? Math.round(p.households_target * (inputs[edition].data.parameters[edition].elite?.sharePct?.value ?? 0) / 100)
      const spread = household => elite > 0 && Math.floor(household * elite / p.households_target) !== Math.floor((household - 1) * elite / p.households_target)
      for (const { properties } of mine.filter(({ properties }) => ['house', 'elite', 'large'].includes(properties.building))) {
        assert.equal(properties.building === 'elite', spread(properties.household - 1), properties.id)
      }
      assert.ok(p.households <= p.households_target && p.buildings <= p.buildings_target, p.id)
      const line = report.split('\n').find(text => text.trim().startsWith(p.setting + ' '))
      assert.equal(/SHORTFALL/.test(line), p.households < p.households_target || p.buildings < p.buildings_target, line)
    }
    // Every drawn nucleus of the packet has its group, and the summary adds them up.
    const drawn = inputs[edition].data.nuclei.filter(({ editions: states }) => states[edition]?.massing === 'default-on').map(({ id }) => id)
    assert.deepEqual(groups(edition).map(({ properties }) => properties.setting), drawn)
    const { summary } = outputs[edition]
    assert.equal(summary.households.placed, groups(edition).reduce((sum, { properties }) => sum + properties.households, 0))
    assert.equal(summary.buildings.placed, buildings(edition).length)
    assert.equal(summary.landings, landings(edition).length)
  }
})

test('the Rialto archipelago holds about 400 households at c. 840 and about 35 at c. 700', () => {
  const rialto = edition => groups(edition).filter(({ properties }) => properties.area === 'rivoalto')
    .reduce((sum, { properties }) => sum + properties.households, 0)
  assert.equal(outputs.c840.summary.rivoaltoHouseholds.placed, rialto('c840'))
  assert.ok(rialto('c840') >= 300 && rialto('c840') <= 600, `${rialto('c840')}`)
  assert.ok(rialto('c700') >= 30 && rialto('c700') <= 40, `${rialto('c700')}`)
  // The working values of the packet sum to the synthesis values.
  const targets = edition => data.nuclei.filter(({ area, editions: states }) => area === 'rivoalto' && states[edition]?.massing === 'default-on')
    .reduce((sum, { editions: states }) => sum + (states[edition].households?.value ?? 0), 0)
  assert.equal(targets('c840'), 398)
  assert.equal(targets('c700'), data.parameters.c700.archipelagoHouseholds.value)
})

test('houses follow the type: thatch at 50° or shingle at 40°, one storey but the elite houses, no tile', () => {
  for (const edition of editions) {
    // An edition's own packet may give its own house sizes and storeys, as c. 1100's does.
    const { parameters: P } = inputs[edition].data
    const units = buildings(edition)
    const shingle = units.filter(({ properties }) => properties.roof === 'shingle').length / units.length
    assert.ok(shingle > 0.05 && shingle < 0.15, `${edition} shingle share ${shingle}`)
    for (const { properties: p } of units) {
      assert.ok(['reed-thatch', 'shingle'].includes(p.roof), p.id)
      assert.equal(p.pitch, p.roof === 'shingle' ? P.roof.pitchDeg.shingle : P.roof.pitchDeg.thatch, p.id)
      if (p.building === 'house') {
        assert.ok(P.houseFootprintM.drawnWidths.includes(p.width) && P.houseFootprintM.drawnLengths.includes(p.length), p.id)
        assert.ok(p.height >= P.storeys.eavesM[0] && p.height <= P.storeys.eavesM[1] && p.storeys === 1, p.id)
      }
      if (p.building === 'elite') {
        const { elite } = inputs[edition].data.parameters[edition]
        assert.ok(elite, `${edition} draws no two-level house`)
        assert.ok(p.storeys === 2 && p.height >= elite.eavesM[0] && p.height <= elite.eavesM[1] && p.roof === 'shingle', p.id)
      }
    }
  }
})

test('the placement fills the banks of an island gable end to the water and reports what the ground cannot hold', () => {
  // A 60 × 40 m island in a channel, with a site on its south-west corner.
  const square = (x0, y0, x1, y1) => [[[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]]
  const rules = {
    frontageM: 9, setbacksM: [2, 13, 24], rowPenaltyM: 15, gapM: 1, siteMarginM: 2, sampleM: 2, maxReachM: 300, maxDepthM: 600,
    buildingsPerHousehold: 2, landing: { widthM: 2.2, reachM: 4 },
    types: { house: { type: 'house', width: 5, length: 9, eaves: 2.4, storeys: 1, wall: 'wattle-and-daub' },
      shed: { type: 'shed', width: 3.5, length: 6, eaves: 2.2, storeys: 1, wall: 'timber' } },
    houseWidthsM: [5], houseLengthsM: [9], eavesM: [2.4], shingleShare: 0.1, pitch: { thatch: 50, shingle: 40 },
  }
  const input = households => ({
    edition: 'test', land: [square(0, 0, 60, 40)], highLand: [square(0, 0, 60, 40)], water: [square(-100, -100, 160, 140)],
    exclusions: [{ id: 'site', polygon: square(0, 0, 12, 12) }],
    nuclei: [{ id: 'island', anchors: [[30, 20]], households, huts: 0, elite: 0, large: 0, extentHa: 0.24, extentMaxHa: 0.24,
      radiusM: 50, densityMaxPerHa: 200 }],
    rules,
  })
  const placed = placeSettlement(input(6))
  assert.deepEqual(placed, placeSettlement(input(6)), 'the same input gives the same houses')
  assert.equal(placed.report[0].households.placed, 6)
  assert.equal(placed.report[0].buildings.placed, 12)
  for (const house of placed.buildings.filter(({ type }) => type === 'house')) {
    const [cx, cy] = house.rect.centre
    // The house runs inland from the nearest bank, its front 2 m behind it.
    const distances = [cx, 60 - cx, cy, 40 - cy]
    const bank = distances.indexOf(Math.min(...distances))
    const along = [[1, 0], [-1, 0], [0, 1], [0, -1]][bank]
    assert.ok(Math.abs(Math.abs(house.rect.u[0] * along[0] + house.rect.u[1] * along[1]) - 1) < 1e-9, house.id)
    if (house.row === 0) assert.ok(Math.abs(distances[bank] - 2 - 4.5) < 1e-6, house.id)
    for (const [x, y] of house.quad) assert.ok(!(x <= 14 && y <= 14), `${house.id} keeps clear of the site`)
  }
  assert.ok(placed.landings.length > 0)
  for (const landing of placed.landings) {
    for (const [x, y] of landing.quad) assert.ok(x <= 0.001 || x >= 59.999 || y <= 0.001 || y >= 39.999, landing.id)
  }
  // More households than the island holds: fewer are placed, none off the island.
  const crowded = placeSettlement(input(80))
  assert.ok(crowded.report[0].households.placed < 80)
  for (const { quad } of crowded.buildings) for (const [x, y] of quad) assert.ok(x >= 0 && x <= 60 && y >= 0 && y <= 40)
})

test('a conjectural roof is a gable at its own pitch with overhanging eaves, lifted onto the relief', () => {
  const { roof, gables, lines } = gableTriangles([[[0, 0], [5, 0], [5, 9], [0, 9], [0, 0]]], 2.4, 50, 0.4)
  const heights = roof.filter((_, i) => i % 3 === 2)
  assert.ok(Math.abs(Math.max(...heights) - (2.4 + 2.5 * Math.tan(50 * Math.PI / 180))) < 1e-9)
  assert.ok(Math.abs(Math.min(...heights) - (2.4 - 0.4 * Math.tan(50 * Math.PI / 180))) < 1e-9)
  // The ridge runs along the 9 m side.
  const xs = roof.filter((_, i) => i % 3 === 0), ys = roof.filter((_, i) => i % 3 === 1)
  assert.ok(Math.abs(Math.max(...ys) - Math.min(...ys) - 9.8) < 1e-9 && Math.abs(Math.max(...xs) - Math.min(...xs) - 5.8) < 1e-9)
  assert.equal(gables.length, 18)
  assert.equal(lines.length, 7 * 6)

  const blocks = prepareEarlyBlocks(outputs.c840)
  const origin = maplibregl.MercatorCoordinate.fromLngLat([12.335, 45.435])
  const scale = origin.meterInMercatorCoordinateUnits()
  const flat = earlyBlockRoofGroup(blocks, origin, scale)
  const lifted = earlyBlockRoofGroup(blocks, origin, scale, '', { ground: () => 3 })
  // The roofs, not the ships' masts, which stand on the water.
  const top = group => Math.max(...group.children.filter(child => child.type === 'Mesh' && child.material.name.startsWith('early-block-roof-'))
    .flatMap(mesh => [...mesh.geometry.getAttribute('position').array].filter((_, i) => i % 3 === 2)))
  assert.ok(Math.abs(top(lifted) - top(flat) - 3) < 1e-4)
  assert.ok(flat.getObjectByName('early-block-conjectural-ink'))
  // High water leaves out the houses whose ground is marsh then.
  const ids = group => new Set(group.children.flatMap(child => child.geometry.userData.faceRecords?.ids ?? []))
  const high = ids(earlyBlockRoofGroup(blocks, origin, scale, '', { water: 'high' }))
  const marsh = buildings('c840').filter(({ properties }) => properties.marsh_at_high).map(({ properties }) => properties.id)
  assert.ok(marsh.length && marsh.every(id => !high.has(id)) && ids(flat).has(marsh[0]))
})

test('the conjectural houses are on by default and switch off with the settlement reading', () => {
  const eras = timeline('en')
  for (const era of ['c700', 'c840']) {
    const shown = readState(`?era=${era}&view=3d`, eras, [])
    assert.equal(shown.settlement, '')
    assert.ok(earlyStyle(era).sources['early-blocks'])
    const hidden = readState(`?era=${era}&view=3d&settlement=hidden`, eras, [])
    assert.equal(hidden.settlement, 'hidden')
    assert.equal(new URL(stateURL(hidden, 'https://example.org/')).searchParams.get('settlement'), 'hidden')
    assert.equal(new URL(stateURL(shown, 'https://example.org/')).searchParams.get('settlement'), null)
    assert.equal(earlyStyle(era, { settlement: 'hidden' }).sources['early-blocks'], undefined)
  }
  // Other editions ignore the setting.
  assert.equal(readState('?era=c1200&view=3d&settlement=hidden', eras, []).settlement, '')
  assert.ok(earlyStyle('c1200', { settlement: 'hidden' }).sources['early-blocks'])
  // High water filters out the houses on marsh; the flat map edges them with a dashed line.
  const high = earlyBlockLayers({ flat: false, grade: '', water: '#000', settlement: true, highWater: true })
  assert.deepEqual(high[0].filter.at(-1), ['!=', ['get', 'marsh_at_high'], true])
  const flat = earlyBlockLayers({ flat: true, grade: '', water: '#000', settlement: true })
  assert.ok(flat.some(layer => layer.id === 'early-block-conjectural-edge' && layer.paint['line-dasharray']))
})

test('the reader offers the switch in both languages and each conjectural record shows its count, grades and sources', () => {
  const eras = timeline('en')
  const era = eras.find(({ id }) => id === 'c840')
  const blocks = prepareEarlyBlocks(outputs.c840)
  assert.ok(!buildings('c840').some(({ properties }) => properties.building === 'elite'), 'no upper floor before 900')
  for (const locale of ['en', 'it']) {
    const story = earlyStory(era, undefined, undefined, readState('?era=c840&view=3d', eras, []), locale, '#', { gaps: [], citations: [] })
    assert.match(story, /data-early-settlement/)
    for (const id of ['c840-olivolo-house-001', 'c840-olivolo-landing-001', 'c840-settlement-olivolo', 'c840-olivolo-shed-001']) {
      const card = earlyBlockCard(id, era, locale)
      assert.match(card, locale === 'en' ? /Conjectural/ : /congetturale|Approdo/, id)
      assert.match(card, /<dt>[^<]+<\/dt><dd><b>D<\/b>/, id)
      assert.match(card, /synthesis\.md/, id)
      assert.match(card, locale === 'en' ? /of 60 households drawn/ : /su 60/, id)
    }
  }
  assert.ok(blocks.records.size > 0)
})

test('a click on a conjectural roof opens its house record', async t => {
  const app = installSceneDoubles()
  t.after(() => app.hooks.deregister())
  const dialog = app.get('dialog-content')
  const waitFor = async predicate => {
    for (let i = 0; i < 200 && !predicate(); i++) await setTimeout(10)
    assert.ok(predicate())
  }
  await app.open('/?era=c840&view=3d&cam=12.3599,45.4345,17,0,0&water=working')
  await waitFor(() => app.maps.at(-1)?.getSource('early-blocks')?.data.features.length > 0)
  const map = app.maps.at(-1)
  await waitFor(() => app.draw().scene.getObjectByName('early-block-roofs'))
  const house = map.getSource('early-blocks').data.features.find(({ properties }) => properties.id === 'c840-olivolo-house-001')
  const ring = house.geometry.coordinates[0].slice(0, 4)
  const centre = [0, 1].map(axis => ring.reduce((sum, point) => sum + point[axis], 0) / 4)
  app.draw(centre)
  map.foreground = []
  dialog.innerHTML = ''
  map.fire('click', { point: app.click, lngLat: map.getCenter() })
  await waitFor(() => dialog.innerHTML.includes('c840 / c840-olivolo-house-001'))
  assert.match(dialog.innerHTML, /Conjectural (two-level )?house/)
})
