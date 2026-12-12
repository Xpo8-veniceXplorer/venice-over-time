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
    'research/data/early-lagoon/rivoalto-archipelago-c1120.json', 'earlySites'])
  assert.equal(JSON.parse(read('research/data/early-settlement-1120.json')).inherits, 'c1100')
})

test('each nucleus of c. 1100 keeps its households at c. 1120, all of them drawn where c. 1100 drew them all', () => {
  const was = new Map(groupsOf(before).map(properties => [properties.setting, properties]))
  for (const [id, old] of was) {
    const now = group(id)
    assert.ok(now, id)
    assert.equal(now.households_target, old.households_target, id)
    assert.equal(now.households, old.households, id)
  }
  // The civitas and the church hamlets keep their densities: 25–40 and 8–20 households per ha.
  assert.ok(group('civitas-strip').density_per_ha >= 25 && group('civitas-strip').density_per_ha <= 40)
  for (const properties of groups.filter(({ area, setting, stalls: market }) => area === 'rivoalto' && setting !== 'civitas-strip' && market === undefined)) {
    assert.ok(properties.density_per_ha >= 8 && properties.density_per_ha <= 20, `${properties.setting} ${properties.density_per_ha} per ha`)
    assert.equal(properties.households, properties.households_target, properties.setting)
  }
})

test('a church hamlet new at c. 1120 stands at 14 households per ha on the land of its disc that no older hamlet holds', () => {
  const fresh = groups.filter(({ setting }) => !groupsOf(before).some(old => old.setting === setting) && group(setting).stalls === undefined)
  assert.ok(fresh.length >= 10, `${fresh.length} new hamlets`)
  for (const hamlet of fresh) {
    assert.ok(rule.newAtC1120.includes(hamlet.setting), hamlet.setting)
    // The households follow the ground the generator reports for the hamlet: its disc, less the ground older nuclei hold.
    assert.equal(hamlet.households_target, Math.round(hamlet.disc_ground_ha * 14), hamlet.setting)
    assert.equal(hamlet.households, hamlet.households_target, hamlet.setting)
    assert.deepEqual(hamlet.households_range, [Math.round(hamlet.disc_ground_ha * 8), Math.round(hamlet.disc_ground_ha * 20)], hamlet.setting)
    // Every building of the hamlet takes a slot within the church's 80 m disc: its middle stands within a house's length of it.
    const church = toLocal(rows.get(hamlet.setting).locator.coordinate)
    for (const building of buildings.filter(({ properties }) => properties.setting === hamlet.setting)) {
      assert.ok(distance(centroid(ringOf(building)), church) <= 90, `${building.properties.id} in the disc`)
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

test('10% of the houses have an upper floor and 5% at most are masonry, each in the first row on the bank, roofed in thatch or shingle', () => {
  const twoLevel = houses.filter(({ properties }) => properties.building === 'elite')
  const upper = twoLevel.length / houses.length
  assert.ok(upper >= 0.05 && upper <= 0.15, `upper floors ${upper}`)
  const masonry = houses.filter(({ properties }) => properties.wall !== 'wattle-and-daub')
  const share = masonry.length / houses.length
  assert.ok(share >= 0.03 && share <= 0.08, `masonry ${share}`)
  assert.deepEqual(E.masonry.sharePct.range, H.masonrySharePct.value)
  assert.deepEqual(E.elite.sharePct.range, H.upperFloorSharePct.value)
  assert.equal(E.masonry.atBank, true)
  for (const { properties: p } of masonry) {
    assert.ok(['reused-roman-brick', 'altinella-brick'].includes(p.wall), p.id)
    assert.ok(p.building === 'elite' && p.storeys === 2 && p.roof === 'shingle', p.id)
    // The deed of 1115: a stone upper building on the bank, with timber buildings behind it on the plot.
    assert.equal(p.row, 1, `${p.id} at the bank front`)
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

test('the market block keeps its one-storey stalls, and the Gradenigo front of 1051 stands on the canal, its overlapped stalls dropped', () => {
  const block = sites.get('rialto-market-block')
  const ring = ringOf(block)
  const front = stalls.filter(({ properties }) => properties.setting === 'gradenigo-canal-front')
  const rows1100 = stalls.filter(({ properties }) => properties.setting === 'rialto-market')
  const spec = H.marketCanalFront
  assert.equal(front.length, spec.stalls)
  assert.equal(group('rialto-market').stalls_displaced, spec.stalls)
  // The rows of c. 1100 lose the stalls the front stands over: together they hold as many stalls as at c. 1100.
  const stalls1100 = of(before, 'roof-unit').filter(({ properties }) => properties.building === 'stall').length
  assert.equal(rows1100.length + group('rialto-market').stalls_displaced, stalls1100)
  assert.equal(rows1100.length + front.length, stalls1100)
  for (const stall of front) {
    const p = stall.properties
    // The output rounds lengths to a decimetre.
    assert.ok(Math.abs(p.width - spec.stallM.width) < 0.06 && Math.abs(p.length - spec.stallM.depth) < 0.06, p.id)
    assert.deepEqual([p.storeys, p.height, p.wall, p.roof, p.pitch], [2, spec.eavesM.withUpperFloor, spec.wall, spec.roof, spec.pitchDeg], p.id)
    assert.ok(probes(stall).every(point => inRing(point, ring)), `${p.id} in the block`)
  }
  for (const stall of rows1100) assert.equal(stall.properties.storeys, 1, stall.properties.id)
  // No stall of the old rows overlaps the front: its middle and its corners drawn a tenth of the way in lie outside every
  // stall of the front, which they may only touch.
  const inner = feature => {
    const ring = ringOf(feature)
    const middle = centroid(ring)
    return [middle, ...ring.slice(0, -1).map(point => point.map((value, axis) => value + (middle[axis] - value) * 0.1))]
  }
  for (const stall of rows1100) for (const other of front) assert.ok(!inner(stall).some(point => inRing(point, ringOf(other))), stall.properties.id)
  // The front runs along the block's side nearer the Grand Canal, filled from one end: ten stalls of 2.6 m make 26 m of
  // the deed's 78 feet, 27.1 m.
  const centres = front.map(stall => centroid(ringOf(stall)))
  const length = Math.max(...centres.flatMap(a => centres.map(b => distance(a, b)))) + spec.stallM.width
  assert.ok(Math.abs(length - spec.stalls * spec.stallM.width) < 0.1 && length <= spec.frontageM, `${length.toFixed(1)} m`)
  const water = terrain.editions.c1120.features.filter(({ zone }) => zone === 'rivoalto-channel')
  const nearCanal = point => {
    for (let r = 0; r <= 80; r += 2) {
      for (let k = 0; k < 16; k++) {
        const at = [point[0] + r * Math.cos(k * Math.PI / 8), point[1] + r * Math.sin(k * Math.PI / 8)]
        if (water.some(({ geometry }) => inGeometry(at, geometry))) return r
      }
    }
    return Infinity
  }
  const blockCentre = centroid(ring)
  assert.ok(centres.every(point => nearCanal(point) < nearCanal(blockCentre)), 'the front lies on the canal side of the block')
  // The front keeps the grades of the c. 1050 packet: C, with date B from the deed of 1051.
  const grades = output.profiles['gradenigo-canal-front'].grades
  for (const attribute of ['position', 'footprint', 'height', 'roof', 'appearance']) assert.equal(grades[attribute], 'C', attribute)
  assert.equal(grades.date, 'B')
  assert.match(output.profiles['gradenigo-canal-front'].reasoning.date.en, /July 1051/)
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

test('c. 1120 draws each of the 48 selected churches, with its fire date in its record and its date graded from its status', () => {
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
  assert.equal(sites.get('san-basso-early-church').properties.kind, 'locator')
  assert.equal(rule.selectedIds.filter(id => sites.get(featureOf(id)).properties.kind === 'building').length, 47)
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
  for (const id of rule.newAtC1120.map(featureOf).filter(id => sites.get(id).properties.kind === 'building')) {
    const { properties } = sites.get(id)
    assert.deepEqual([properties.height, properties.grades.footprint, properties.grades.height, properties.grades.roof], [7, 'C', 'D', 'D'], id)
    const [width, length] = sides(ringOf(sites.get(id))).slice(0, 2).toSorted((a, b) => a - b)
    assert.ok(width >= 12.5 && width <= 13.5 && length >= 17.5 && length <= 18.5, `${id} ${width.toFixed(1)} × ${length.toFixed(1)} m`)
  }
  // The held rows draw nothing: Santa Scolastica, San Secondo, San Giacomo in Paludo; and no Carità.
  for (const id of [...rule.notSelected, 'santa-maria-della-carita']) assert.ok(![...sites.keys()].some(key => key.startsWith(id)), id)
  // No two church volumes overlap one another or the detailed sites.
  const volumes = [...sites.values()].filter(({ properties, geometry }) => properties.kind === 'building' && geometry.type === 'Polygon')
  for (const id of rule.newAtC1120.map(featureOf).filter(id => sites.get(id).properties.kind === 'building')) {
    for (const other of volumes) {
      if (other.properties.id === id) continue
      assert.ok(!probes(sites.get(id)).some(point => inGeometry(point, other.geometry)), `${id} meets ${other.properties.id}`)
    }
  }
})
