import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { editionInputs, outputPath } from '../scripts/early-settlement.mjs'
import { toLocal } from '../src/early-settlement-placement.js'
import { earlySiteFeatures } from '../src/early-sites.js'

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const packet = JSON.parse(read('research/data/early-1120.json'))
const H = packet.houses.parameters.c1120
const { data, terrain } = editionInputs('c1120')
const E = data.parameters.c1120
const output = JSON.parse(read(outputPath('c1120')))
const before = JSON.parse(read(outputPath('c1100')))
const of = (collection, kind) => collection.features.filter(({ properties }) => properties.kind === kind)
const groupsOf = collection => of(collection, 'block-group').map(({ properties }) => properties)
const groups = groupsOf(output)
const group = id => groups.find(({ setting }) => setting === id)
const buildings = of(output, 'roof-unit')
const houses = buildings.filter(({ properties }) => ['house', 'elite'].includes(properties.building))
const stalls = buildings.filter(({ properties }) => properties.building === 'stall')
const sites = new Map(earlySiteFeatures('c1120').features.map(feature => [feature.properties.id, feature]))
const rows = new Map(packet.parishes.map(row => [row.id, row]))
const rule = packet.builtGround.c1120.parts.find(({ id }) => id === 'church-discs')

// Plain geometry, independent of the placement code.
const inRing = ([x, y], ring) => {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [x1, y1] = ring[i], [x2, y2] = ring[j]
    if ((y1 > y) !== (y2 > y) && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1) inside = !inside
  }
  return inside
}
const ringOf = feature => feature.geometry.coordinates[0].map(toLocal)
const centroid = ring => [0, 1].map(axis => ring.slice(0, -1).reduce((sum, point) => sum + point[axis], 0) / (ring.length - 1))
const sides = ring => ring.slice(1).map((point, i) => Math.hypot(point[0] - ring[i][0], point[1] - ring[i][1]))
/** The corners, pulled 1 cm inside, and the middle of a footprint in local metres. */
const probes = feature => {
  const ring = ringOf(feature)
  const middle = centroid(ring)
  return [...ring.slice(0, -1).map(point => point.map((value, axis) => value + Math.sign(middle[axis] - value) * 0.01)), middle]
}
const polygonsOf = geometry => geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
const inGeometry = (point, geometry) => polygonsOf(geometry).some(([outer, ...holes]) =>
  inRing(point, outer.map(toLocal)) && !holes.some(hole => inRing(point, hole.map(toLocal))))
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const crosses = ([a, b], [c, d]) => {
  const side = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]))
  return side(a, b, c) !== side(a, b, d) && side(c, d, a) !== side(c, d, b)
}
const edgesOf = ring => ring.slice(1).map((point, i) => [ring[i], point])
/** Whether two rings in local metres share any ground: a corner of one inside the other, or two sides crossing. */
const ringsMeet = (a, b) => a.some(point => inRing(point, b)) || b.some(point => inRing(point, a)) ||
  edgesOf(a).some(edge => edgesOf(b).some(other => crosses(edge, other)))
const rialtoHouseholds = collection => of(collection, 'block-group').filter(({ properties }) => properties.area === 'rivoalto')
  .reduce((sum, { properties }) => sum + properties.households, 0)

test('the Rialto archipelago draws every household of its nuclei at c. 1120, from files of its own built on c. 1100', () => {
  const { rivoaltoHouseholds } = output.summary
  assert.equal(rivoaltoHouseholds.placed, rialtoHouseholds(output))
  assert.equal(rivoaltoHouseholds.placed, rivoaltoHouseholds.target)
  assert.equal(rivoaltoHouseholds.workingValue, rivoaltoHouseholds.target)
  assert.ok(rialtoHouseholds(output) > rialtoHouseholds(before), `${rialtoHouseholds(before)} → ${rialtoHouseholds(output)}`)
  assert.equal(output.method, 'research/notes/early/settlement-1120.md')
  assert.deepEqual(Object.keys(output.inputs), ['research/data/early-settlement.json', 'research/data/early-settlement-1100.json',
    'research/data/early-settlement-1120.json', 'research/data/early-lagoon/geometry-c1120.json',
    'research/data/early-lagoon/rivoalto-archipelago-c1120.json',
    'research/data/early-lagoon/rivoalto-archipelago.json', 'earlySites'])
  assert.equal(JSON.parse(read('research/data/early-settlement-1120.json')).inherits, 'c1100')
})

test('the c. 1120 groups replace the six pre-fire estimates once and keep the other c. 1100 households', () => {
  const was = new Map(groupsOf(before).map(properties => [properties.setting, properties]))
  for (const [id, old] of was) {
    const now = group(id)
    assert.ok(now, id)
    if (old.disc_ground_ha !== undefined) {
      assert.equal(groups.filter(p => p.setting === id).length, 1, id)
      assert.equal(now.households, Math.round(now.disc_ground_ha * 14), id)
      continue
    }
    assert.equal(now.households_target, old.households_target, id)
    assert.equal(now.households, old.households, id)
  }
  assert.ok(group('rialto-nova').density_per_ha <= 20)
  // The civitas and the church hamlets keep their densities: 25–40 and 8–20 households per ha.
  assert.ok(group('civitas-strip').density_per_ha >= 25 && group('civitas-strip').density_per_ha <= 40)
  for (const properties of groups.filter(({ area, setting, stalls: market }) => area === 'rivoalto' && setting !== 'civitas-strip' && market === undefined)) {
    assert.ok(properties.density_per_ha >= 8 && properties.density_per_ha <= 20, `${properties.setting} ${properties.density_per_ha} per ha`)
    assert.equal(properties.households, properties.households_target, properties.setting)
  }
})

test('a church hamlet assessed at c. 1120 stands at 14 households per ha on the land of its disc that no older hamlet holds', () => {
  // The nuclei placed before the new hamlets, and how far from its anchors each has a building.
  const older = data.nuclei.filter(({ editions }) => editions.c1120?.massing === 'default-on' && !editions.c1120.yields && !editions.c1120.market)
    .map(nucleus => ({ id: nucleus.id, anchors: (nucleus.editions.c1120.anchors ?? nucleus.anchors).map(({ coordinate }) => toLocal(coordinate)) }))
  const axis = edgesOf(JSON.parse(read('research/data/early-lagoon/rivoalto-archipelago.json')).grandCanalAxis.map(toLocal))
  const reachOf = (point, { anchors }) => Math.min(...anchors.map(anchor =>
    axis.some(segment => crosses([point, anchor], segment)) ? Infinity : distance(point, anchor)))
  const holderReach = new Map(older.map(nucleus => [nucleus.id,
    Math.max(0, ...buildings.filter(({ properties }) => properties.setting === nucleus.id).map(building => reachOf(centroid(ringOf(building)), nucleus)))]))
  const fresh = groups.filter(group => group.disc_ground_ha !== undefined)
  assert.equal(fresh.length, 14)
  for (const hamlet of fresh) {
    // Each sits on a church disc of c. 1120: new there, or carried back to c. 1100 by corrections B.
    assert.ok([...rule.newAtC1120, ...rule.carriedToC1100].includes(hamlet.setting), hamlet.setting)
    // The households follow the ground the generator reports for the hamlet: its disc, less the ground older nuclei hold.
    assert.equal(hamlet.households_target, Math.round(hamlet.disc_ground_ha * 14), hamlet.setting)
    assert.equal(hamlet.households, hamlet.households_target, hamlet.setting)
    assert.deepEqual(hamlet.households_range, [Math.round(hamlet.disc_ground_ha * 8), Math.round(hamlet.disc_ground_ha * 20)], hamlet.setting)
    // Every building of the hamlet has its middle within the church's 80 m disc, and off the ground the older nuclei hold:
    // farther from the nearest older nucleus's anchors than that nucleus's farthest building, at least to which it holds.
    const church = toLocal(rows.get(hamlet.setting).locator.coordinate)
    for (const building of buildings.filter(({ properties }) => properties.setting === hamlet.setting)) {
      const middle = centroid(ringOf(building))
      assert.ok(distance(middle, church) <= 80, `${building.properties.id} in the disc`)
      const holder = older.reduce((best, nucleus) => reachOf(middle, nucleus) < reachOf(middle, best) ? nucleus : best)
      assert.ok(reachOf(middle, holder) > holderReach.get(holder.id), `${building.properties.id} on ground ${holder.id} holds`)
    }
  }
  // Where an older hamlet holds the whole disc, no hamlet is added: San Provolo, San Basso, San Marcuola and San Lio, and
  // San Geminiano and San Salvador, whose churches already anchor the civitas and the Rialto rise.
  for (const id of ['san-provolo', 'san-basso', 'san-marcuola', 'san-lio', 'san-geminiano', 'san-salvador']) assert.equal(group(id), undefined, id)
  // No houses at San Cipriano, San Servolo, in the market block or in the vineyard (packet.households.noHousesAt).
  assert.deepEqual(packet.households.noHousesAt, ['san-cipriano-di-murano', 'san-servolo', 'rialto-market-block', 'san-silvestro-vineyard'])
  for (const id of ['san-cipriano-di-murano', 'san-servolo']) {
    assert.equal(group(id), undefined, id)
    const at = toLocal(rows.get(id).locator.coordinate)
    for (const feature of buildings) assert.ok(distance(centroid(ringOf(feature)), at) > 80, `${feature.properties.id} near ${id}`)
  }
  // The total follows the ground.
  assert.equal(E.archipelagoHouseholds.value, rialtoHouseholds(output))
})

test('10% of the houses have an upper floor and 5% at most are masonry, in the first row on the bank where there is one, roofed in thatch or shingle', () => {
  const twoLevel = houses.filter(({ properties }) => properties.building === 'elite')
  const upper = twoLevel.length / houses.length
  assert.ok(upper >= 0.05 && upper <= 0.15, `upper floors ${upper}`)
  const masonry = houses.filter(({ properties }) => properties.wall !== 'wattle-and-daub')
  const share = masonry.length / houses.length
  assert.ok(share >= 0.03 && share <= 0.08, `masonry ${share}`)
  assert.deepEqual(E.masonry.sharePct.range, H.masonrySharePct.value)
  assert.deepEqual(E.elite.sharePct.range, H.upperFloorSharePct.value)
  assert.equal(E.masonry.atBank, true)
  // Murano's houses stand in inland rows, with none in the first: its masonry houses stand as at c. 1100, as many as then.
  const firstRow = new Set(buildings.filter(({ properties }) => properties.row === 1).map(({ properties }) => properties.setting))
  const masonryAt = (collection, setting) => of(collection, 'roof-unit').filter(({ properties: p }) =>
    p.setting === setting && ['house', 'elite'].includes(p.building) && p.wall !== 'wattle-and-daub').length
  assert.ok(!firstRow.has('murano'))
  assert.ok(masonryAt(before, 'murano') > 0)
  assert.equal(masonryAt(output, 'murano'), masonryAt(before, 'murano'))
  // The reader records of the houses say so in both languages.
  for (const id of ['murano', 'civitas-strip']) {
    assert.match(output.profiles[id].reasoning.appearance.en, /first row on the bank[\s\S]*Murano is the exception: its houses stand in inland rows/, id)
    assert.match(output.profiles[id].reasoning.appearance.it, /prima fila sulla riva[\s\S]*Fa eccezione Murano: le sue case sorgono in file interne/, id)
  }
  for (const { properties: p } of masonry) {
    assert.ok(['reused-roman-brick', 'altinella-brick'].includes(p.wall), p.id)
    assert.ok(p.building === 'elite' && p.storeys === 2 && p.roof === 'shingle', p.id)
    // The deed of 1115: a stone upper building on the bank, with timber buildings behind it on the plot.
    if (firstRow.has(p.setting)) assert.equal(p.row, 1, `${p.id} at the bank front`)
    assert.ok(p.width >= H.domusMaiorFootprintM.min[0] && p.length >= H.domusMaiorFootprintM.min[1], p.id)
  }
  // No curved clay tile on any building: reed thatch and shingle only.
  assert.ok(buildings.every(({ properties }) => ['reed-thatch', 'shingle'].includes(properties.roof)))
  assert.deepEqual(H.roof.tilesOnHouses, false)
  for (const { properties: p } of buildings.filter(({ properties }) => properties.building === 'house')) {
    assert.ok(p.width >= H.ordinaryFootprintM.min[0] && p.width <= H.ordinaryFootprintM.max[0], p.id)
    assert.ok(p.height >= H.eavesM.oneStorey[0] && p.height <= H.eavesM.oneStorey[1], p.id)
  }
})

test('the market block keeps its one-storey stalls, and the Gradenigo front of 1051 stands on the Grand Canal bank, clear to the water', () => {
  const front = stalls.filter(({ properties }) => properties.setting === 'gradenigo-canal-front')
  const rows1100 = stalls.filter(({ properties }) => properties.setting === 'rialto-market')
  const spec = H.marketCanalFront
  assert.equal(front.length, spec.stalls)
  // The rows of c. 1100 stand as they stood.
  const stalls1100 = of(before, 'roof-unit').filter(({ properties }) => properties.setting === 'rialto-market')
  const front1100 = of(before, 'roof-unit').filter(({ properties }) => properties.setting === 'gradenigo-canal-front')
  assert.deepEqual(front.map(stall => stall.geometry), front1100.map(stall => stall.geometry))
  assert.deepEqual(rows1100.map(({ geometry }) => geometry.coordinates), stalls1100.map(({ geometry }) => geometry.coordinates))
  for (const stall of rows1100) assert.equal(stall.properties.storeys, 1, stall.properties.id)
  for (const stall of front) {
    const p = stall.properties
    // The output rounds lengths to a decimetre.
    assert.ok(Math.abs(p.width - spec.stallM.width) < 0.06 && Math.abs(p.length - spec.stallM.depth) < 0.06, p.id)
    assert.deepEqual([p.storeys, p.height, p.wall, p.roof, p.pitch], [2, spec.eavesM.withUpperFloor, spec.wall, spec.roof, spec.pitchDeg], p.id)
  }
  // Ten stalls of 2.6 m side by side in one straight row make 26 m of the deed's 78 feet, 27.1 m.
  const centres = front.map(stall => centroid(ringOf(stall)))
  const length = Math.max(...centres.flatMap(a => centres.map(b => distance(a, b)))) + spec.stallM.width
  assert.ok(length <= spec.frontageM && Math.abs(length - spec.stalls * spec.stallM.width) < 0.05, `${length.toFixed(2)} m`)
  // Their footprints may touch but never intersect: each, drawn 2% of the way in from its outline, about 3 cm, meets no
  // other, which the rounding of the output to 1e-7° cannot hide.
  const inset = feature => {
    const ring = ringOf(feature)
    const middle = centroid(ring)
    return ring.map(point => point.map((value, axis) => value + (middle[axis] - value) * 0.02))
  }
  for (const [i, stall] of front.entries()) {
    for (const other of front.slice(i + 1)) assert.ok(!ringsMeet(inset(stall), inset(other)), `${stall.properties.id} meets ${other.properties.id}`)
  }
  for (const [i, centre] of centres.slice(1).entries()) assert.ok(Math.abs(distance(centre, centres[i]) - spec.stallM.width) < 0.02, `stall ${i + 2}`)
  // The row starts against the rio of San Giovanni, where the deed of 1051 puts Pietro Gradenigo's three shares, 58½
  // feet on the canal. The terrain draws no rio; the block is Dorigo's first market quadrangle, which the rio closes on
  // its north-west side, so the first stall stands where that side, carried on past the block's corner, meets the bank,
  // and the row runs away from it along the canal.
  const blockRing = ringOf(sites.get('rialto-market-block')).slice(0, 4)
  const sidesOf = blockRing.map((a, i) => [a, blockRing[(i + 1) % 4]])
  const [w, n] = sidesOf.reduce((best, side) => {
    const reach = ([a, b]) => (b[1] + a[1] - b[0] - a[0]) / 2
    return reach(side) > reach(best) ? side : best
  })
  const fromRio = point => Math.abs((n[0] - w[0]) * (point[1] - w[1]) - (n[1] - w[1]) * (point[0] - w[0])) / distance(w, n)
  assert.ok(fromRio(centres[0]) <= spec.stallM.width / 2 + 0.6, `first stall ${fromRio(centres[0]).toFixed(2)} m from the rio's line`)
  // No stall reaches past the rio's line: the row begins on it and keeps to the far side.
  const side = point => Math.sign((n[0] - w[0]) * (centres.at(-1)[1] - w[1]) - (n[1] - w[1]) * (centres.at(-1)[0] - w[0])) *
    ((n[0] - w[0]) * (point[1] - w[1]) - (n[1] - w[1]) * (point[0] - w[0])) / distance(w, n)
  for (const stall of front) for (const corner of ringOf(stall)) assert.ok(side(corner) >= 0, `${stall.properties.id} ${(-side(corner)).toFixed(2)} m past the rio's line`)
  assert.ok(distance(centres[0], n) < distance(centres[0], w), 'beyond the north corner, towards the canal')
  assert.ok(fromRio(centres.at(-1)) > fromRio(centres[0]) + 20, 'the row runs away from the rio')
  // Each stall stands on land with its front to the Grand Canal, its front between half a metre and a metre and a half
  // from the water.
  const land = terrain.editions.c1120.features.filter(({ classes }) => classes[1] === 'land')
  const canal = terrain.editions.c1120.features.filter(({ zone }) => zone === 'rivoalto-channel')
  const wet = point => canal.some(({ geometry }) => inGeometry(point, geometry))
  for (const stall of front) {
    const middle = centroid(ringOf(stall))
    assert.ok(probes(stall).every(point => land.some(({ geometry }) => inGeometry(point, geometry))), `${stall.properties.id} on land`)
    let toWater = Infinity, outward
    for (let k = 0; k < 72; k++) {
      const u = [Math.cos(k * Math.PI / 36), Math.sin(k * Math.PI / 36)]
      for (let r = 0; r < Math.min(toWater, 10); r += 0.05) {
        if (wet([middle[0] + u[0] * r, middle[1] + u[1] * r])) {
          [toWater, outward] = [r, u]
          break
        }
      }
    }
    assert.ok(toWater >= spec.stallM.depth / 2 + 0.45 && toWater <= spec.stallM.depth / 2 + 1.5, `${stall.properties.id} ${toWater.toFixed(2)} m from the canal`)
    // Every point of the stall's outline, not only its middle, keeps half a metre from the water.
    const ring = ringOf(stall).slice(0, 4)
    for (const [i, a] of ring.entries()) {
      const b = ring[(i + 1) % 4]
      for (let s = 0; s <= 1; s += 0.05) {
        const p = [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s]
        for (let k = 0; k < 36; k++) {
          const q = [p[0] + Math.cos(k * Math.PI / 18) * 0.45, p[1] + Math.sin(k * Math.PI / 18) * 0.45]
          assert.ok(!wet(q), `${stall.properties.id} outline within 0.45 m of the canal`)
        }
      }
    }
    // Nothing else stands between the stall and the water, nor on the water for 6 m before it: no house, landing, plot,
    // boat or ship.
    const across = [-outward[1], outward[0]]
    const frontage = [-1, 1, 1, -1, -1].map((s, i) => {
      const reach = [0, 0, 1, 1, 0][i] ? toWater + 6 : spec.stallM.depth / 2
      return [middle[0] + outward[0] * reach + across[0] * s * spec.stallM.width / 2, middle[1] + outward[1] * reach + across[1] * s * spec.stallM.width / 2]
    })
    for (const other of output.features) {
      if (other.geometry.type !== 'Polygon' || other.properties.setting === 'gradenigo-canal-front') continue
      assert.ok(!ringsMeet(ringOf(other), frontage), `${other.properties.id} before ${stall.properties.id}`)
    }
  }
  // The front keeps the grades of the c. 1050 packet: C, with date B from the deed of 1051, and its colour is inferred
  // from timber and shingle (C).
  const grades = output.profiles['gradenigo-canal-front'].grades
  for (const attribute of ['position', 'footprint', 'height', 'roof', 'appearance', 'colour']) assert.equal(grades[attribute], 'C', attribute)
  assert.equal(grades.date, 'B')
  assert.match(output.profiles['gradenigo-canal-front'].reasoning.date.en, /July 1051/)
  // The position is C from the deed, with its reasoning in both languages, and nothing on the record says D.
  const { reasoning, note } = output.profiles['gradenigo-canal-front']
  assert.match(reasoning.position.en, /rio of San Giovanni Confessore[^.]*58½ feet[\s\S]*\(C\)\.$/)
  assert.match(reasoning.position.it, /rio di San Giovanni Confessore[^.]*58½ piedi[\s\S]*\(C\)\.$/)
  for (const locale of ['en', 'it']) assert.doesNotMatch(note[locale] + reasoning.position[locale], /\(D\)|\bD\)/, locale)
  // The market's stalls take their colour from their timber and shingle too, C; their rows and count are conjectural.
  assert.equal(output.profiles['rialto-market'].grades.colour, 'C')
})

test('nothing of c. 1120 stands on the later land of the medieval edges, water or marsh at c. 1200 and c. 1346', () => {
  const zones = JSON.parse(read(E.laterLand.file)).zones.filter(({ kind }) => kind === 'later-land')
  assert.ok(zones.some(({ id }) => id === 'bake-arsenale-before-dry-docks'))
  const rings = zones.flatMap(({ id, geometry }) => polygonsOf(geometry).map(([outer]) => ({ id, ring: outer.map(toLocal) })))
  const box = ring => [0, 1].flatMap(axis => [Math.min(...ring.map(point => point[axis])), Math.max(...ring.map(point => point[axis]))])
  const boxes = rings.map(({ ring }) => box(ring))
  for (const feature of output.features.filter(({ geometry }) => geometry.type === 'Polygon')) {
    const ring = ringOf(feature)
    const [x0, x1, y0, y1] = box(ring)
    for (const [i, { id, ring: zone }] of rings.entries()) {
      const [zx0, zx1, zy0, zy1] = boxes[i]
      if (x1 < zx0 || x0 > zx1 || y1 < zy0 || y0 > zy1) continue
      assert.ok(!ringsMeet(ring, zone), `${feature.properties.id} on ${id}`)
    }
  }
})

test('the vineyard and the forum stay open, the mint is a locator, and no continuous strip joins Rialto to San Marco', () => {
  for (const id of ['san-silvestro-vineyard', 'rialto-forum']) {
    const zone = E.neverZones.find(zone => zone.id === id).polygon.map(toLocal)
    for (const feature of output.features.filter(({ geometry }) => geometry.type === 'Polygon')) {
      assert.ok(!probes(feature).some(point => inRing(point, zone)), `${feature.properties.id} on ${id}`)
    }
  }
  const mint = sites.get('rialto-mint').properties
  assert.deepEqual([mint.kind, mint.grades.position, mint.grades.footprint, mint.grades.date], ['locator', 'C', 'N', 'B'])
  assert.equal(sites.get('rialto-mint').geometry.type, 'Point')
  // Buildings joined in a chain, none more than 25 m from the next, centre to centre.
  const centres = buildings.map(feature => ({ setting: feature.properties.setting, point: centroid(ringOf(feature)) }))
  const parent = centres.map((_, i) => i)
  const find = i => parent[i] === i ? i : (parent[i] = find(parent[i]))
  const cells = new Map()
  for (const [i, { point: [x, y] }] of centres.entries()) {
    const key = `${Math.floor(x / 25)},${Math.floor(y / 25)}`
    cells.set(key, [...(cells.get(key) ?? []), i])
  }
  for (const [i, { point: [x, y] }] of centres.entries()) {
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      for (const j of cells.get(`${Math.floor(x / 25) + dx},${Math.floor(y / 25) + dy}`) ?? []) {
        if (Math.hypot(centres[j].point[0] - x, centres[j].point[1] - y) <= 25) parent[find(i)] = find(j)
      }
    }
  }
  const parts = settings => new Set(centres.flatMap(({ setting }, i) => settings.includes(setting) ? [find(i)] : []))
  const sanMarco = parts(['civitas-strip', 'san-zulian'])
  for (const part of parts(['rialto-rise', 'rialto-market', 'gradenigo-canal-front', 'rialto-nova'])) assert.ok(!sanMarco.has(part))
})

test('no building of c. 1120 stands in a lake, salt pan or mill lake, or where the packet puts no house at c. 1100 or c. 1120', () => {
  const closed = ['castello-salt-pans', 'murano-salt-pans', 'rivoalto-lakes', 'san-giorgio-mill-lake']
  const cells = terrain.editions.c1120.features.filter(({ zone }) => closed.includes(zone))
  assert.equal(cells.length, closed.length)
  assert.ok(!terrain.editions.c1120.features.some(({ zone }) => zone === 'rivoalto-salt-pans'), 'no Luprio salt pans')
  const { file, key } = E.neverBefore1000
  const discs = JSON.parse(read(file))[key].map(([id, centre, radius]) => ({ id, centre: toLocal(centre), radius }))
  assert.deepEqual(discs.map(({ id }) => id).toSorted(), ['east-castello', 'giudecca', 'north-cannaregio', 'san-gregorio-marsh', 'west-dorsoduro'])
  for (const feature of [...buildings, ...of(output, 'open-plot').filter(({ properties }) => properties.setting !== 'priuli-manfrin')]) {
    for (const point of probes(feature)) {
      for (const { zone, geometry } of cells) assert.ok(!inGeometry(point, geometry), `${feature.properties.id} in ${zone}`)
      for (const { id, centre, radius } of discs) assert.ok(distance(point, centre) > radius, `${feature.properties.id} in ${id}`)
    }
  }
  // The broader zones of c. 1000 lapse only where the packet's new hamlets stand: west Dorsoduro, Luprio and the Frari ponds.
  assert.deepEqual(E.lapsedZones.ids, ['west-dorsoduro', 'luprio-dorsoduro-marsh', 'frari-san-toma-ponds'])
  // Nothing at New Malamocco: no building of the settlement south of the Lido's San Nicolò.
  assert.ok(buildings.every(feature => centroid(ringOf(feature))[1] > toLocal([12.33, 45.40])[1]), 'no houses at Malamocco')
})

// Each church the packet selects at c. 1120, and the site record that draws it.
const special = { 'basilica-di-san-marco': 'ducal-basilica', 'san-pietro-di-castello': 'olivolo-early-cathedral', 'san-nicolo-al-lido': 'medieval-lido-san-nicolo-church' }
const featureOf = id => special[id] ?? `${id}-early-church`
const fires = packet.fires.lists

test('c. 1120 draws each of the 52 selected churches, with its fire date in its record and its date graded from its status', () => {
  const land = terrain.editions.c1120.features.filter(({ classes }) => classes[1] === 'land')
  // Records of 1120 or earlier make a church B; identifications and later records C. Murano's church keeps the B of the
  // charter of 999; San Servolo and San Nicolò al Lido keep their landmark grades, and San Nicolò dei Mendicoli's
  // identification in the fire notice is C.
  const exceptions = { 'murano-santa-maria': 'B', 'san-servolo': 'C', 'san-nicolo-al-lido': 'C', 'san-nicolo-dei-mendicoli': 'C' }
  for (const id of rule.selectedIds) {
    const feature = sites.get(featureOf(id))
    assert.ok(feature, `${id}: ${featureOf(id)}`)
    const { grades, label, note, kind } = feature.properties
    const expected = exceptions[id] ?? (rows.get(id).c1120 === 'yes' ? 'B' : 'C')
    assert.equal(grades.date, expected, `${id} date`)
    for (const locale of ['en', 'it']) assert.ok(label[locale] && note[locale], `${id} ${locale}`)
    if (kind === 'building') assert.ok(probes(feature).every(point => land.some(({ geometry }) => inGeometry(point, geometry))), `${id} on land`)
  }
  // San Basso, beside San Marco, is a locator: a volume there could not stand level on its own ground.
  // San Teodoro has no separate volume after the Contarini rebuilding.
  assert.deepEqual(rule.selectedIds.filter(id => sites.get(featureOf(id)).properties.kind === 'locator').toSorted(), ['san-basso', 'san-teodoro'])
  assert.equal(rule.selectedIds.length, 52)
  assert.equal(rule.selectedIds.filter(id => sites.get(featureOf(id)).properties.kind === 'building').length, 50)
  // Each church named in the fire notices carries its date of fire.
  const dates = { '1106-01-28': /28 January 1106/, '1106-04-05': /5 April 1106/, '1106-04-05-dandolo-only': /5 April 1106/, '1117-01-03': /3 January 1117/,
    '1120-12-17-after-edition': /17 December 1120/ }
  for (const [list, churches] of Object.entries(fires)) {
    for (const id of churches) {
      if (!rule.selectedIds.includes(id)) continue
      assert.match(sites.get(featureOf(id)).properties.note.en, dates[list], id)
    }
  }
  // The new churches are the generic early church: 13 × 18 m, 7 m high, footprint C, height and roof D.
  for (const id of [...rule.newAtC1120, ...rule.carriedToC1100].map(featureOf).filter(id => sites.get(id).properties.kind === 'building')) {
    const { properties } = sites.get(id)
    assert.deepEqual([properties.height, properties.grades.footprint, properties.grades.height, properties.grades.roof], [7, 'C', 'D', 'D'], id)
    const [width, length] = sides(ringOf(sites.get(id))).slice(0, 2).toSorted((a, b) => a - b)
    assert.ok(width >= 12.5 && width <= 13.5 && length >= 17.5 && length <= 18.5, `${id} ${width.toFixed(1)} × ${length.toFixed(1)} m`)
  }
  // The held rows draw nothing: Santa Scolastica, San Secondo, San Giacomo in Paludo; and no Carità.
  for (const id of [...rule.notSelected, 'santa-maria-della-carita']) assert.ok(![...sites.keys()].some(key => key.startsWith(id)), id)
  // No two church volumes overlap one another or the detailed sites.
  const volumes = [...sites.values()].filter(({ properties, geometry }) => properties.kind === 'building' && geometry.type === 'Polygon')
  for (const id of [...rule.newAtC1120, ...rule.carriedToC1100].map(featureOf).filter(id => sites.get(id).properties.kind === 'building')) {
    for (const other of volumes) {
      if (other.properties.id === id) continue
      assert.ok(!probes(sites.get(id)).some(point => inGeometry(point, other.geometry)), `${id} meets ${other.properties.id}`)
    }
  }
})
