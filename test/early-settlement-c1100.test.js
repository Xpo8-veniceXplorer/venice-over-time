import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { editionInputs, outputPath } from '../scripts/early-settlement.mjs'
import { earlyDucalLandmarks } from '../src/early-ducal.js'
import { earlyLandscape } from '../src/early-landscape.js'
import { drawsEarlyRoof, earlyRoofForm, roofMeshVolumes, towerMeshVolumes } from '../src/early-roof-forms.js'
import { earlySceneLandmarks } from '../src/early-reconstruction.js'
import { toLocal } from '../src/early-settlement-placement.js'
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'
import { appearanceFor } from '../src/period-materials.js'

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const packet = JSON.parse(read('research/data/early-1000-1100.json'))
const packet1120 = JSON.parse(read('research/data/early-1120.json'))
const { data, terrain } = editionInputs('c1100')
const E = data.parameters.c1100
const output = JSON.parse(read(outputPath('c1100')))
const before = JSON.parse(read(outputPath('c1000')))
const of = (collection, kind) => collection.features.filter(({ properties }) => properties.kind === kind)
const groups = of(output, 'block-group').map(({ properties }) => properties)
const group = id => groups.find(({ setting }) => setting === id)
const buildings = of(output, 'roof-unit')
const houses = buildings.filter(({ properties }) => ['house', 'elite'].includes(properties.building))
const stalls = buildings.filter(({ properties }) => properties.building === 'stall' && properties.setting === 'rialto-market')
const sites = new Map(earlySiteFeatures('c1100').features.map(feature => [feature.properties.id, feature]))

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

// A footprint meets a later-land ring where a corner of either lies inside the other or two of their sides cross, so an
// edge that runs across the ring between two corners counts too.
const edgesOfRing = ring => ring.slice(1).map((point, i) => [ring[i], point])
const turn = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]))
const crossing = ([a, b], [c, d]) => turn(a, b, c) !== turn(a, b, d) && turn(c, d, a) !== turn(c, d, b)
const boxOf = ring => [Math.min(...ring.map(([x]) => x)), Math.min(...ring.map(([, y]) => y)), Math.max(...ring.map(([x]) => x)), Math.max(...ring.map(([, y]) => y))]
const laterRings = JSON.parse(read('research/data/period-city/medieval-edges.json')).zones.filter(({ kind }) => kind === 'later-land')
  .flatMap(({ geometry }) => (geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates).map(([outer]) => outer.map(toLocal)))
  .map(ring => ({ ring, box: boxOf(ring) }))
const onLaterLand = feature => {
  const ring = feature.geometry.coordinates[0].map(toLocal)
  const box = boxOf(ring)
  return laterRings.some(later => later.box[0] <= box[2] && box[0] <= later.box[2] && later.box[1] <= box[3] && box[1] <= later.box[3] &&
    (ring.some(point => inRing(point, later.ring)) || later.ring.some(point => inRing(point, ring)) ||
      edgesOfRing(ring).some(edge => edgesOfRing(later.ring).some(other => crossing(edge, other)))))
}
const meets = (a, b) => a.some(point => inRing(point, b)) || b.some(point => inRing(point, a)) ||
  edgesOfRing(a).some(edge => edgesOfRing(b).some(other => crossing(edge, other)))
const toSegment = ([x, y], [[ax, ay], [bx, by]]) => {
  const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)))
  return Math.hypot(ax + t * (bx - ax) - x, ay + t * (by - ay) - y)
}
/** The gap between two footprints in metres, 0 where they meet. */
const gap = (a, b) => meets(a, b) ? 0 : Math.min(...a.flatMap(point => edgesOfRing(b).map(edge => toSegment(point, edge))),
  ...b.flatMap(point => edgesOfRing(a).map(edge => toSegment(point, edge))))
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
const rialtoHouseholds = collection => of(collection, 'block-group').filter(({ properties }) => properties.area === 'rivoalto')
  .reduce((sum, { properties }) => sum + properties.households, 0)

test('the Rialto archipelago draws every household of its nuclei at c. 1100, more than at c. 1000', () => {
  const { rivoaltoHouseholds } = output.summary
  assert.equal(rivoaltoHouseholds.placed, rialtoHouseholds(output))
  assert.equal(rivoaltoHouseholds.placed, rivoaltoHouseholds.target)
  assert.equal(rivoaltoHouseholds.workingValue, rivoaltoHouseholds.target)
  assert.ok(rialtoHouseholds(output) > rialtoHouseholds(before), `${rialtoHouseholds(before)} → ${rialtoHouseholds(output)}`)
  assert.equal(output.method, 'research/notes/early/settlement-1100.md')
  // c. 1100 reads its packet and terrain from files of its own.
  assert.deepEqual(Object.keys(output.inputs), ['research/data/early-settlement.json', 'research/data/early-settlement-1100.json',
    'research/data/early-settlement-corrections.json#c1100', 'research/data/early-lagoon/geometry-c1100.json', 'research/data/early-lagoon/rivoalto-archipelago-c1100.json',
    'research/data/early-lagoon/rivoalto-archipelago.json', 'earlySites'])
})

test('the civitas stands at 25–40 households per ha in its planned rows and keeps its households of c. 1000', () => {
  const strip = group('civitas-strip')
  assert.deepEqual(E.densityPerHa.civitas.range, packet.houses.parameters.c1100.densityPerHa.civitas)
  assert.ok(strip.density_per_ha >= 25 && strip.density_per_ha <= 40, `${strip.density_per_ha} per ha`)
  assert.ok(strip.extent_ha >= 9 && strip.extent_ha <= 15, `${strip.extent_ha} ha`)
  assert.equal(strip.planned_rows, true)
  // The settlement of c. 1000 already counts the strip at the density of c. 1100, so its households do not rise again.
  assert.deepEqual(E.densityPerHa.civitas, data.parameters.c1000.densityPerHa.civitas)
  const { c1000, c1100 } = data.nuclei.find(({ id }) => id === 'civitas-strip').editions
  assert.equal(c1100.households.value, c1000.households.value)
  assert.deepEqual(c1100.households.range, c1000.households.range)
  assert.equal(strip.households_target, c1100.households.value)
  assert.equal(strip.households, strip.households_target)
})

test('the church hamlets and Rialto stand at 8–20 households per ha, each drawing all its households', () => {
  assert.deepEqual(E.densityPerHa.range, packet.houses.parameters.c1100.densityPerHa.hamletsAndRialto)
  const hamlets = groups.filter(({ area, setting }) => area === 'rivoalto' && setting !== 'civitas-strip' && !Object.hasOwn(groups.find(g => g.setting === setting), 'stalls'))
  assert.ok(hamlets.length >= 18, `${hamlets.length} hamlets`)
  for (const hamlet of hamlets) {
    assert.ok(hamlet.density_per_ha >= 8 && hamlet.density_per_ha <= 20, `${hamlet.setting} ${hamlet.density_per_ha} per ha`)
    assert.equal(hamlet.households, hamlet.households_target, hamlet.setting)
  }
  // The two hamlets new at c. 1100 stand round San Stin, named in 1038, and San Benetto, named in 1069.
  for (const id of ['san-stin', 'san-benetto']) {
    assert.ok(group(id)?.households > 0, id)
    assert.equal(of(before, 'block-group').find(({ properties }) => properties.setting === id), undefined, id)
  }
})

test('5–15% of the houses have an upper floor and 3–8% are masonry, of reused Roman brick and altinella brick, never before 1100', () => {
  const twoLevel = houses.filter(({ properties }) => properties.building === 'elite')
  const upper = twoLevel.length / houses.length
  assert.ok(upper >= 0.05 && upper <= 0.15, `upper floors ${upper}`)
  const masonry = houses.filter(({ properties }) => ['reused-roman-brick', 'altinella-brick'].includes(properties.wall))
  const share = masonry.length / houses.length
  assert.ok(share >= 0.03 && share <= 0.08, `masonry ${share}`)
  assert.deepEqual(new Set(masonry.map(({ properties }) => properties.wall)), new Set(['reused-roman-brick', 'altinella-brick']))
  // The masonry houses are among the two-level houses, roofed with shingle; every other house is wattle and daub.
  for (const { properties: p } of masonry) assert.ok(p.building === 'elite' && p.storeys === 2 && p.roof === 'shingle', p.id)
  for (const { properties: p } of houses.filter(feature => !masonry.includes(feature))) assert.equal(p.wall, 'wattle-and-daub', p.id)
  // No clay tile on any building, and no masonry house or altinella brick at c. 1000.
  assert.ok(buildings.every(({ properties }) => ['reed-thatch', 'shingle'].includes(properties.roof)))
  assert.ok(of(before, 'roof-unit').every(({ properties }) => !['reused-roman-brick', 'altinella-brick'].includes(properties.wall)))
  assert.deepEqual(E.masonry.sharePct.range, packet.houses.parameters.c1100.masonrySharePct.value)
  assert.deepEqual(E.elite.sharePct.range, packet.houses.parameters.c1100.upperFloorSharePct.value)
})

test('every house of c. 1100 takes the packet’s sizes: ordinary houses 4–5 × 6–10 m at 2.5–3.2 m eaves, masonry domus maiores 8–12 × 15–20 m', () => {
  const H = packet.houses.parameters.c1100
  const within = (value, [low, high]) => value >= low && value <= high
  const ordinary = buildings.filter(({ properties }) => properties.building === 'house').map(({ properties }) => properties)
  assert.ok(ordinary.length > 1000)
  for (const p of ordinary) {
    assert.ok(within(p.width, [H.ordinaryFootprintM.min[0], H.ordinaryFootprintM.max[0]]), `${p.id} ${p.width} m wide`)
    assert.ok(within(p.length, [H.ordinaryFootprintM.min[1], H.ordinaryFootprintM.max[1]]), `${p.id} ${p.length} m long`)
    assert.ok(within(p.height, H.eavesM.oneStorey) && p.storeys === 1, `${p.id} eaves ${p.height} m`)
  }
  for (const { properties: p } of buildings.filter(({ properties }) => properties.building === 'elite')) {
    assert.ok(within(p.height, H.eavesM.twoStorey) && p.storeys === 2, `${p.id} eaves ${p.height} m`)
    const masonry = p.wall !== 'wattle-and-daub'
    // A masonry house is a domus maior; a timber house with an upper floor is the Torcello type house of 5 × 9 m.
    const [width, length] = masonry ? [H.domusMaiorFootprintM.min, H.domusMaiorFootprintM.max].map(bound => bound) : [[5, 5], [9, 9]]
    if (masonry) {
      assert.ok(within(p.width, [width[0], length[0]]) && within(p.length, [width[1], length[1]]), `${p.id} ${p.width} × ${p.length} m`)
    } else assert.deepEqual([p.width, p.length], [5, 9], p.id)
  }
  // c. 1000 keeps the sizes of the pre-1000 synthesis, which settlement-1000.md gives as its own departure from the packet.
  assert.ok(of(before, 'roof-unit').some(({ properties }) => properties.building === 'house' && properties.height < 2.5))
})

test('the separate Gradenigo canal frontage of 1051 already has timber upper floors at c. 1100', () => {
  const front = buildings.filter(({ properties }) => properties.setting === 'gradenigo-canal-front')
  assert.equal(front.length, 10)
  assert.match(output.profiles['gradenigo-canal-front'].reasoning.date.en, /July 1051/)
  for (const { properties: p } of front) {
    assert.deepEqual([p.building, p.storeys, p.wall, p.roof], ['stall', 2, 'timber', 'shingle'])
  }
})

test('the Rialto market block of about 89 × 71 m at San Giovanni Elemosinario holds rows of one-storey timber stalls and no house', () => {
  const block = sites.get('rialto-market-block')
  assert.equal(block.properties.kind, 'land')
  assert.deepEqual(block.properties.grades, { position: 'C', footprint: 'C', height: 'N', roof: 'N', appearance: 'C', date: 'B' })
  // The stalls take Dorigo's one storey and the deeds' timber and shingle: no attribute of theirs is D.
  const stallGrades = output.profiles['rialto-market'].grades
  for (const attribute of ['position', 'footprint', 'height', 'roof', 'appearance']) assert.equal(stallGrades[attribute], 'C', attribute)
  const ring = ringOf(block)
  const [a, b] = sides(ring).slice(0, 2).toSorted((x, y) => y - x)
  assert.ok(Math.abs(a - 89) < 1 && Math.abs(b - 71) < 1, `${a.toFixed(1)} × ${b.toFixed(1)} m`)
  // San Giovanni Elemosinario and San Giacomo di Rialto stand in it.
  for (const id of ['san-giovanni-elemosinario-early-church', 'san-giacomo-di-rialto-early-church']) {
    assert.ok(probes(sites.get(id)).every(point => inRing(point, ring)), id)
  }
  const { width, length } = packet.houses.parameters.c1100.marketStallsM
  assert.ok(stalls.length >= 100, `${stalls.length} stalls`)
  for (const stall of stalls) {
    const p = stall.properties
    assert.ok(p.width >= width[0] && p.width <= width[1] && p.length >= length[0] && p.length <= length[1], p.id)
    assert.ok(p.storeys === 1 && p.wall === 'timber' && p.setting === 'rialto-market' && p.roof === 'shingle', p.id)
    assert.ok(p.height >= packet.houses.parameters.c1100.eavesM.oneStorey[0] && p.height <= packet.houses.parameters.c1100.eavesM.oneStorey[1], p.id)
    assert.ok(probes(stall).every(point => inRing(point, ring)), `${p.id} in the block`)
    for (const id of ['san-giovanni-elemosinario-early-church', 'san-giacomo-di-rialto-early-church']) {
      assert.ok(!probes(stall).some(point => inGeometry(point, sites.get(id).geometry)), `${p.id} clear of ${id}`)
    }
  }
  assert.equal(group('rialto-market').stalls, stalls.length)
  // Nothing else of the settlement stands in the block.
  for (const feature of output.features.filter(({ properties }) => properties.kind !== 'block-group' && properties.building !== 'stall')) {
    if (feature.geometry.type !== 'Polygon') continue
    assert.ok(!probes(feature).some(point => inRing(point, ring)), feature.properties.id)
  }
})

test('the San Silvestro vineyard stays open ground beside its church, and no continuous strip joins Rialto to San Marco', () => {
  // The vineyard and the forum, whose extents no source gives, are locators; zones of the settlement keep them open.
  for (const id of ['san-silvestro-vineyard', 'rialto-forum']) {
    const { properties, geometry } = sites.get(id)
    assert.deepEqual([properties.kind, geometry.type], ['locator', 'Point'], id)
    assert.deepEqual([properties.grades.footprint, properties.grades.appearance], ['N', 'N'], id)
    const zone = E.neverZones.find(zone => zone.id === id).polygon.map(toLocal)
    assert.ok(inRing(toLocal(geometry.coordinates), zone), `${id} in its zone`)
    for (const feature of output.features.filter(({ geometry: shape }) => shape.type === 'Polygon')) {
      assert.ok(!probes(feature).some(point => inRing(point, zone)), `${feature.properties.id} on ${id}`)
    }
  }
  // Agazzi reports the parcelling of 1098 without a deed read here: date C. The forum keeps the B of John the Deacon.
  assert.equal(sites.get('san-silvestro-vineyard').properties.grades.date, 'C')
  assert.equal(sites.get('rialto-forum').properties.grades.date, 'B')
  const church = centroid(ringOf(sites.get('san-silvestro-early-church')))
  const vineyard = toLocal(sites.get('san-silvestro-vineyard').geometry.coordinates)
  assert.ok(Math.hypot(vineyard[0] - church[0], vineyard[1] - church[1]) < 80)
  // Buildings joined in a chain, none more than 25 m from the next, centre to centre: the civitas and San Zulian stay
  // apart from the Rialto rise and the market, as at c. 1000 (the Merceria became a continuous street only in the 13th century).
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

test('no building of c. 1100 stands in a lake, salt pan or mill lake, or where the packet puts no house at either date', () => {
  const closed = ['rivoalto-salt-pans', 'murano-salt-pans', 'rivoalto-lakes', 'san-giorgio-mill-lake']
  const cells = terrain.editions.c1100.features.filter(({ zone }) => closed.includes(zone))
  assert.equal(cells.length, closed.length)
  const { file, key } = E.neverBefore1000
  const discs = JSON.parse(read(file))[key].map(([id, centre, radius]) => ({ id, centre: toLocal(centre), radius }))
  assert.deepEqual(discs.map(({ id }) => id).toSorted(), ['east-castello', 'giudecca', 'north-cannaregio', 'san-gregorio-marsh', 'west-dorsoduro'])
  for (const feature of [...buildings, ...of(output, 'open-plot').filter(({ properties }) => properties.setting !== 'priuli-manfrin')]) {
    for (const point of probes(feature)) {
      for (const { zone, geometry } of cells) assert.ok(!inGeometry(point, geometry), `${feature.properties.id} in ${zone}`)
      for (const { id, centre, radius } of discs) assert.ok(Math.hypot(point[0] - centre[0], point[1] - centre[1]) > radius, `${feature.properties.id} in ${id}`)
    }
  }
})

const discRule = packet.builtGround.c1100.parts.find(({ id }) => id === 'church-discs')
// The churches the packet marks yes, yes-c or probable at c. 1100, less those it holds.
const selected = packet.parishes.filter(({ id, c1100 }) => discRule.eligibleStatuses.includes(c1100) && !discRule.notSelected?.includes(id))
// The churches carried back from c. 1120: ten the annals burn on 5 April 1106, and San Paternian, whose priest signs in 1097.
const carriedBack = ['san-provolo', 'san-basso', 'san-geminiano', 'sant-angelo', 'san-maurizio', 'san-vidal', 'san-barnaba', 'san-basilio',
  'angelo-raffaele', 'san-nicolo-dei-mendicoli', 'san-paternian']

// Each selected church, and the site record that draws it.
const churchFeatures = {
  'basilica-di-san-marco': 'ducal-basilica', 'san-teodoro': 'san-teodoro-early-church', 'santa-maria-zobenigo': 'santa-maria-zobenigo-early-church',
  'san-gregorio': 'san-gregorio-early-church', 'san-moise': 'san-moise-early-church', 'san-zulian': 'san-zulian-early-church',
  'san-zaccaria': 'san-zaccaria-early-church', 'san-lorenzo': 'san-lorenzo-early-church', 'san-severo': 'san-severo-early-church',
  'san-pietro-di-castello': 'olivolo-early-cathedral', 'san-bartolomeo': 'san-bartolomeo-early-church', 'santi-apostoli': 'santi-apostoli-early-church',
  'san-giorgio-maggiore': 'san-giorgio-maggiore-early-church', 'san-zan-degola': 'san-zan-degola-early-church',
  'murano-santa-maria': 'murano-santa-maria-early-church', 'murano-san-salvatore': 'murano-san-salvatore-early-church', 'san-stin': 'san-stin-early-church',
  'san-giovanni-elemosinario': 'san-giovanni-elemosinario-early-church', 'san-nicolo-al-lido': 'medieval-lido-san-nicolo-church',
  'san-benetto': 'san-benetto-early-church', 'san-silvestro': 'san-silvestro-early-church', 'sant-agostin': 'sant-agostin-early-church',
  'santa-maria-formosa': 'santa-maria-formosa-early-church', 'san-giacomo-di-rialto': 'san-giacomo-di-rialto-early-church',
  'san-cassiano': 'san-cassiano-early-church', 'santa-maria-mater-domini': 'santa-maria-mater-domini-early-church',
  'sant-agata-san-boldo': 'sant-agata-san-boldo-early-church', 'san-samuele': 'san-samuele-early-church',
  'sant-aponal': 'sant-aponal-early-church', 'san-salvador': 'san-salvador-early-church', 'san-marcuola': 'san-marcuola-early-church',
  'san-toma': 'san-toma-early-church', 'san-simeone-profeta': 'san-simeone-profeta-early-church', 'san-trovaso': 'san-trovaso-early-church',
  'san-daniele': 'san-daniele-early-church', 'sant-agnese': 'sant-agnese-early-church',
  ...Object.fromEntries(carriedBack.map(id => [id, id + '-early-church'])),
}

test('the made ground of c. 1100 has one 80 m disc for each of the 47 churches selected, Sant’Aponal among them', () => {
  const { discs } = JSON.parse(read('research/data/early-lagoon/rivoalto-archipelago-c1100.json')).method
  assert.equal(discs.length, 47)
  assert.deepEqual(discs.map(([id]) => id).toSorted(), Object.keys(churchFeatures).toSorted())
  for (const [id, , radius] of discs) assert.equal(radius, 80, id)
  const [, centre] = discs.find(([id]) => id === 'sant-aponal')
  assert.deepEqual(centre, packet.parishes.find(({ id }) => id === 'sant-aponal').locator.coordinate)
})

test('the eleven churches carried back stand at c. 1100 as at c. 1120, dated from their own records', () => {
  const rule1120 = packet1120.builtGround.c1120.parts.find(({ id }) => id === 'church-discs')
  const { discs } = JSON.parse(read('research/data/early-lagoon/rivoalto-archipelago-c1100.json')).method
  const lists = packet1120.fires.lists
  for (const id of carriedBack) {
    assert.ok(rule1120.selectedIds.includes(id) && rule1120.carriedToC1100.includes(id) && !rule1120.newAtC1120.includes(id), id)
    // The annals name ten in the April fire. Only Dandolo adds San Paternian, and its record of 1097 does not need him.
    const paternian = id === 'san-paternian'
    assert.deepEqual([lists['1106-04-05'].includes(id), lists['1106-04-05-dandolo-only'].includes(id)], [!paternian, paternian], id)
    // A priest signed for San Basso in 1093. Which of the two churches he served is inferred.
    const status = paternian ? 'yes' : id === 'san-basso' ? 'yes-c' : 'probable'
    assert.equal(packet.parishes.find(parish => parish.id === id)?.c1100, status, id)
    const { locator } = packet1120.parishes.find(parish => parish.id === id)
    assert.deepEqual(discs.find(([church]) => church === id)?.[1], locator.coordinate, id)

    const church = churchFeatures[id]
    const later = earlySiteFeatures('c1120').features.find(({ properties }) => properties.id === church)
    const feature = sites.get(church)
    assert.ok(feature, church)
    assert.equal(feature.properties.kind, id === 'san-basso' ? 'locator' : 'building', church)
    assert.deepEqual([feature.geometry, feature.properties.kind, feature.properties.height],
      [later.geometry, later.properties.kind, later.properties.height], church)
    assert.deepEqual(feature.properties.grades, { ...later.properties.grades, date: paternian ? 'B' : 'C' }, church)
    for (const locale of ['en', 'it']) {
      assert.match(feature.properties.note[locale], paternian ? /1097/ : /1106/, `${church} ${locale}`)
      assert.notEqual(feature.properties.note[locale], later.properties.note[locale], `${church} ${locale}`)
    }
    // Volumes keep the neutral fabric of c. 1120, not the edition's default wattle and daub.
    if (id !== 'san-basso') {
      for (const part of ['wall', 'roof']) {
        const [now, then] = ['c1100', 'c1120'].map(era => appearanceFor(era, church)[part])
        assert.deepEqual([now.value, now.grade], [then.value, then.grade], `${church} ${part}`)
      }
    }
    // The fire supports a church six years before it, not in the editions of c. 1000 and c. 1050.
    for (const era of ['c1000', 'c1050']) assert.equal(earlySiteRecord(church, era)?.properties.kind, paternian ? 'locator' : undefined, `${church} ${era}`)
  }
})

test('Santa Scolastica is probable at c. 1100 but held, with no disc, marker, volume or hamlet', () => {
  assert.ok(packet1120.fires.lists['1106-04-05'].includes('santa-scolastica'))
  assert.equal(packet.parishes.find(({ id }) => id === 'santa-scolastica')?.c1100, 'probable')
  assert.deepEqual(discRule.notSelected, ['santa-scolastica'])
  const { discs } = JSON.parse(read('research/data/early-lagoon/rivoalto-archipelago-c1100.json')).method
  assert.ok(!discs.some(([id]) => id === 'santa-scolastica'))
  assert.deepEqual([...sites.keys()].filter(id => id.includes('scolastica')), [])
  assert.equal(group('santa-scolastica'), undefined)
})

test('each church reserve of the 1106 fire holds its own church, whole, and no other', () => {
  const reserves = E.neverZones.filter(({ id }) => id.endsWith('-church-core'))
  assert.deepEqual(reserves.map(({ id }) => id.replace('-church-core', '')).toSorted(),
    ['angelo-raffaele', 'san-barnaba', 'san-basilio', 'san-nicolo-dei-mendicoli', 'san-trovaso', 'san-vidal'])
  const churches = [...sites.values()].filter(({ properties }) => properties.kind === 'building')
  for (const { id, polygon, grade } of reserves) {
    assert.deepEqual(grade, { presence: 'C', outline: 'D' }, id)
    const ring = polygon.map(toLocal)
    const inside = churches.filter(({ geometry }) => polygonsOf(geometry).some(([outer]) => meets(outer.map(toLocal), ring)))
    assert.deepEqual(inside.map(({ properties }) => properties.id), [churchFeatures[id.replace('-church-core', '')]], id)
    for (const church of inside) assert.ok(probes(church).every(point => inRing(point, ring)), `${church.properties.id} within ${id}`)
  }
})

test('the settlement keeps off every selected church volume, its buildings and plots by the site margin', () => {
  const placed = output.features.filter(({ geometry }) => geometry.type === 'Polygon')
    .map(({ geometry, properties }) => ({ properties, ring: geometry.coordinates[0].map(toLocal) }))
    .map(feature => ({ ...feature, box: boxOf(feature.ring) }))
  const margin = data.parameters.placement.siteMarginM
  const volumes = Object.values(churchFeatures).map(id => sites.get(id)).filter(feature => feature?.properties.kind === 'building')
  assert.equal(volumes.length, 45)
  const close = []
  for (const { geometry, properties: { id } } of volumes) {
    for (const ring of polygonsOf(geometry).map(([outer]) => outer.map(toLocal))) {
      const [w, s, e, n] = boxOf(ring)
      for (const { properties, ring: other, box } of placed) {
        if (box[0] > e + margin || box[2] < w - margin || box[1] > n + margin || box[3] < s - margin) continue
        const between = gap(ring, other)
        // Landings and hulls need only stay clear. The coordinates are rounded to about 1 cm.
        const least = ['roof-unit', 'open-plot'].includes(properties.kind) ? margin - 0.05 : 0
        if (between === 0 || between < least) close.push(`${properties.id} ${between.toFixed(2)} m from ${id}`)
      }
    }
  }
  assert.deepEqual(close, [])
})

test('c. 1100 draws 45 of the 47 selected churches as volumes and San Basso and San Teodoro as markers, each date graded from its record', () => {
  assert.deepEqual(discRule.eligibleStatuses, ['yes', 'yes-c', 'probable'])
  assert.deepEqual(selected.map(({ id }) => id).toSorted(), Object.keys(churchFeatures).toSorted())
  const land = terrain.editions.c1100.features.filter(({ classes }) => classes[1] === 'land')
  // These records rely on a later account, an identification or continuity from an earlier church.
  const inferred = new Set(['san-moise', 'san-gregorio', 'san-bartolomeo', 'san-nicolo-al-lido'])
  for (const parish of selected) {
    const id = churchFeatures[parish.id]
    const feature = sites.get(id)
    assert.ok(feature, `${parish.id}: ${id}`)
    const { grades, kind, label, note, sourceIds } = feature.properties
    // San Basso, beside San Marco, is a locator: a volume there could not stand level on its own ground. San Teodoro has
    // no separate volume after the Contarini rebuilding.
    assert.equal(kind, ['san-basso', 'san-teodoro'].includes(parish.id) ? 'locator' : 'building', id)
    // A church drawn as a volume in both editions keeps its appearance of c. 1000. San Paternian was only a locator there.
    if (kind === 'building' && earlySiteRecord(id, 'c1000')?.properties.kind === 'building') assert.deepEqual(appearanceFor('c1100', id), appearanceFor('c1000', id), id)
    assert.equal(grades.position === 'A' || grades.position === 'C', true, id)
    const expected = parish.id === 'san-samuele' ? 'A'
      : ['probable', 'yes-c'].includes(parish.c1100) || inferred.has(parish.id) ? 'C' : 'B'
    assert.equal(grades.date, expected, `${id} date`)
    for (const locale of ['en', 'it']) assert.ok(label[locale] && note[locale], `${id} ${locale}`)
    const { sources } = earlySiteRecord(id, 'c1100')
    assert.ok(sourceIds.every(source => sources[source]?.url.startsWith('https://') && sources[source].rights), id)
    const ground = feature.geometry.type === 'Point' ? [toLocal(feature.geometry.coordinates)] : probes(feature)
    assert.ok(ground.every(point => land.some(({ geometry }) => inGeometry(point, geometry))), `${id} on land`)
  }
  // The new churches of c. 1100 are the generic early church of the editions before, at their parish cores.
  const generic = Object.values(churchFeatures).filter(id => id.endsWith('-early-church') && id !== 'san-basso-early-church' &&
    earlySiteRecord(id, 'c1000')?.properties.kind !== 'building')
  for (const id of generic) {
    const { properties } = sites.get(id)
    assert.deepEqual([properties.height, properties.grades.footprint, properties.grades.height, properties.grades.roof], [7, 'C', 'D', 'D'], id)
    const [width, length] = sides(ringOf(sites.get(id))).slice(0, 2).toSorted((a, b) => a - b)
    assert.ok(width >= 12 && width <= 14 && length >= 15 && length <= 20, `${id} ${width.toFixed(1)} × ${length.toFixed(1)} m`)
  }
  // San Servolo, a church of c. 1000 that the packet leaves out, still stands.
  assert.ok(sites.has('san-servolo-early-church'))
  // Only a parish church outside the detailed sites keeps a D, as at c. 1000, for its unknown height, roof and fabric.
  // The market, vineyard, forum, castle, campanile, Torcello and San Nicolò carry none.
  for (const { properties } of sites.values()) {
    for (const [attribute, grade] of Object.entries(properties.grades)) {
      if (grade !== 'D') continue
      const parishChurch = /-early-(church|cathedral)$/.test(properties.id) && !['ducal-centre', 'torcello'].includes(properties.site)
      assert.ok(parishChurch && ['height', 'roof', 'appearance'].includes(attribute), `${properties.id} ${attribute}`)
    }
  }
})

test('the Contarini church of 1094 stands with low brick domes beside the old castle, whose plans keep clear of it, with no grade D', () => {
  assert.ok(!sites.has('ducal-first-dorigo') && !sites.has('ducal-first-dorigo-atrium'), 'the first San Marco is gone')
  const basilica = sites.get('ducal-basilica').properties
  assert.deepEqual(basilica.grades, { position: 'A', footprint: 'C', height: 'C', roof: 'C', appearance: 'C', date: 'B' })
  assert.equal(basilica.height, 19)
  assert.match(basilica.note.en, /Annales Venetici breves.*dedication on 8 October 1094/)
  assert.match(basilica.note.it, /Annales Venetici breves.*dedicazione l’8 ottobre 1094/)
  // The low brick domes and west porch precede the marble front and raised domes.
  assert.deepEqual(earlyDucalLandmarks('c1100').map(({ id }) => id), ['ducal-basilica', 'ducal-basilica-west'])
  const domes = earlyDucalLandmarks('c1100')[0].build(false)
  assert.equal(domes.name, 'Low masonry domes')
  assert.ok(sites.has('ducal-basilica-west') && !sites.has('ducal-basilica-west-marble') && !sites.has('ducal-campanile'))
  // The west porch is a hypothesis, C throughout, and lower than the church it stands against.
  const porch = sites.get('ducal-basilica-west').properties
  assert.equal(porch.kind, 'building')
  assert.deepEqual(porch.grades, { position: 'C', footprint: 'C', height: 'C', roof: 'C', appearance: 'C', date: 'C' })
  assert.ok(porch.height > 0 && porch.height < basilica.height, `${porch.height} m`)
  assert.deepEqual(appearanceFor('c1100', 'ducal-basilica').trim.value, 'altinella-brick')
  // The castle is a plan on the ground, without height, clipped where the church stands.
  for (const id of ['ducal-castrum', 'ducal-castrum-towers', 'ducal-castrum-hall']) {
    const { properties, geometry } = sites.get(id)
    assert.deepEqual([properties.kind, properties.height, properties.grades.height, properties.grades.roof], ['surface', 0, 'N', 'N'], id)
    const church = ringOf(sites.get('ducal-basilica'))
    for (const polygon of polygonsOf(geometry)) {
      for (const point of polygon[0].slice(0, -1).map(toLocal)) {
        // Every vertex of the plan lies outside the church, or on its outline.
        const inside = inRing(point, church)
        const onEdge = church.slice(1).some((b, i) => {
          const a = church[i]
          const t = Math.max(0, Math.min(1, ((point[0] - a[0]) * (b[0] - a[0]) + (point[1] - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2)))
          return Math.hypot(a[0] + t * (b[0] - a[0]) - point[0], a[1] + t * (b[1] - a[1]) - point[1]) < 0.2
        })
        assert.ok(!inside || onEdge, `${id} vertex inside the church`)
      }
    }
  }
  // The campanile is the shaft's base alone; no bell tower but Torcello's, and no Arsenale.
  const base = sites.get('ducal-campanile-base').properties
  assert.deepEqual([base.kind, base.height, base.grades.height, base.grades.roof], ['surface', 0, 'N', 'N'])
  assert.deepEqual([...sites.keys()].filter(id => /campanile|belfry|bell|arsenale/.test(id)), ['torcello-campanile', 'ducal-campanile-base'])
  // Every attribute of the ducal centre and Torcello at c. 1100 is A, B, C or N.
  for (const { properties } of sites.values()) {
    if (!['ducal-centre', 'torcello'].includes(properties.site)) continue
    for (const [attribute, grade] of Object.entries(properties.grades)) assert.notEqual(grade, 'D', `${properties.id} ${attribute}`)
    for (const field of Object.values(appearanceFor('c1100', properties.id))) if (field?.grade) assert.notEqual(field.grade, 'D', properties.id)
  }
})

test('Torcello shows the Orseolo cathedral of 1008 at c. 1100 with the campanile and Santa Fosca, without its first church, roofed in reused Roman tile', () => {
  assert.ok(sites.has('torcello-cathedral-orseolo'))
  assert.ok(!sites.has('torcello-cathedral-first'))
  // Corrections B: both stand by 1100 on their 11th-century datings, in the forms, grades and sources c. 1120 gives them.
  for (const [id, form] of [['torcello-campanile', 'pyramid'], ['torcello-santa-fosca', 'drum']]) {
    const record = /** @type {any} */ (earlySiteRecord(id, 'c1100')).properties
    const later = /** @type {any} */ (earlySiteRecord(id, 'c1120')).properties
    assert.deepEqual([record.grades, record.sourceIds, record.height], [later.grades, later.sourceIds, later.height], id)
    assert.ok(Object.values(record.grades).every(grade => grade === 'C'), id)
    for (const locale of ['en', 'it']) assert.match(record.note[locale], /1100/, id)
    assert.equal(appearanceFor('c1100', id).roof.value, 'roman-flanged-roof-tile', id)
    assert.equal(earlyRoofForm('c1100', id)?.form, form, id)
    assert.ok(towerMeshVolumes('c1100').includes(id), id)
  }
  for (const locale of ['en', 'it']) assert.doesNotMatch(sites.get('torcello-cathedral-orseolo').properties.note[locale], /before 1100|prima del 1100/)
  // Its ground carries cited C grades and the modelled level, as at c. 1050.
  const ground = /** @type {any} */ (earlyLandscape('c1100').features.find(({ properties }) => properties.zone === 'torcello-cathedral-ground')).properties
  assert.deepEqual(ground.grades, { position: 'C', footprint: 'C', height: 'C', roof: 'N', appearance: 'C', date: 'C' })
  for (const locale of ['en', 'it']) {
    assert.ok(ground.note[locale].includes(`+${ground.surfaceM.toFixed(2).replace('.', locale === 'it' ? ',' : '.')} m ZMPS`), locale)
  }

  const { properties } = sites.get('torcello-cathedral-orseolo')
  assert.equal(properties.grades.date, 'C')
  assert.match(properties.note.en, /second phase/)
  assert.equal(appearanceFor('c1100', 'torcello-cathedral-orseolo').roof.value, 'roman-flanged-roof-tile')
  assert.equal(appearanceFor('c1200', 'torcello-cathedral-orseolo').roof.value, 'clay-roof-tile')
  // The style leaves the cathedral out of its extrusions, so c. 1100 needs the basilica mesh that draws its walls and roofs.
  assert.ok(roofMeshVolumes.includes('torcello-cathedral-orseolo'))
  assert.equal(earlyRoofForm('c1100', 'torcello-cathedral-orseolo')?.form, 'basilica')
  assert.ok(drawsEarlyRoof('c1100', 'torcello-cathedral-orseolo'))
  // San Nicolò al Lido stands with its basilica of 1053–1063, and the San Nicolò scene draws its surveyed form.
  assert.ok(sites.has('medieval-lido-san-nicolo-church'))
  assert.ok(earlySceneLandmarks('c1100', [...sites.values()]).some(({ id }) => id === 'medieval-lido-san-nicolo-church'))
  // Its roof covering is graded in each edition, and at c. 1100 the Lido shore holds it without the support patch.
  for (const [era, covering] of [['c1100', 'roman-flanged-roof-tile'], ['c1200', 'clay-roof-tile'], ['c1346', 'clay-roof-tile']]) {
    const { roof } = appearanceFor(era, 'medieval-lido-san-nicolo-church')
    assert.deepEqual([roof.value, roof.grade], [covering, 'C'], era)
  }
  assert.ok(!sites.has('medieval-lido-san-nicolo-church-ground'))
  assert.ok(earlySiteFeatures('c1200').features.some(({ properties }) => properties.id === 'medieval-lido-san-nicolo-church-ground'))
})

test('San Samuele is probable in 1050, attested by 1064 and surrounded by inferred houses before the fire', () => {
  const id = 'san-samuele-early-church'
  for (const era of ['c1000', 'c1050', 'c1100', 'c1120']) {
    const { properties, sources } = earlySiteRecord(id, era)
    assert.equal(properties.grades.date, { c1000: 'C', c1050: 'C', c1100: 'A', c1120: 'B' }[era])
    assert.equal(properties.grades.position, 'C')
    assert.equal(properties.grades.footprint, 'C')
    if (era === 'c1000') continue
    for (const source of ['besta-torcello', 'kehr-torcello']) {
      assert.ok(properties.sourceIds.includes(source) && sources[source].url.startsWith('https://'), source)
    }
    for (const locale of ['en', 'it']) assert.match(properties.note[locale], era === 'c1120' ? /1106/ : /1064/)
  }
  const hamlet = group('san-samuele')
  assert.equal(hamlet.households, Math.round(hamlet.disc_ground_ha * E.densityPerHa.value))
  assert.ok(hamlet.households > 0)
  const cluster = data.nuclei.find(nucleus => nucleus.id === 'san-samuele')
  assert.equal(cluster.firstSecureDate.earliest, 1106)
  assert.equal(cluster.editions.c1100.dateGrade, 'C')
  assert.equal(cluster.editions.c1100.households.grade, 'D')
})

test('San Lorenzo di Ammiana is present at c. 1100, but no conjectural home or church is drawn there', () => {
  const entry = data.nuclei.find(({ id }) => id === 'ammiana').editions.c1100
  assert.deepEqual([entry.state, entry.massing], ['present', 'optional-off'])
  for (const field of ['households', 'extentHa']) assert.ok(!Object.hasOwn(entry, field), field)
  assert.deepEqual([...sites.values()].filter(({ properties }) => properties.site === 'san-lorenzo-di-ammiana' && properties.kind === 'building')
    .map(({ properties }) => properties.id), [])
  assert.deepEqual(output.features.filter(({ properties }) => properties.setting === 'ammiana').map(({ properties }) => properties.id), [])
})

test('corrections B: c. 1100 keeps off the later land with its boats under way at Olivolo, and draws the San Salvatore hamlet', () => {
  assert.equal(E.laterLand.kind, 'later-land')
  for (const feature of output.features.filter(({ geometry }) => geometry.type === 'Polygon')) {
    assert.ok(!onLaterLand(feature), feature.properties.id)
  }
  // The connected-water and bank-clearance tests leave one of the 25 Rialto boats off Olivolo.
  const moving = output.features.filter(({ properties }) => properties.item === 'boat-under-way')
  assert.equal(moving.filter(({ properties }) => properties.setting === 'olivolo').length, 1)
  assert.equal(group('olivolo').under_way, 1)
  assert.deepEqual([moving.length, output.summary.waterAndYards.underWay.dropped], [40, 0])
  assert.equal(group('olivolo').households, group('olivolo').households_target)
  assert.deepEqual([group('murano-san-salvatore').households, group('murano-san-salvatore').households_target], [3, 3])
  // c. 1120 keeps its own San Salvatore entry, and neither it nor c. 1160 reads the correction.
  const entries = editionInputs('c1120').data.nuclei.filter(({ id }) => id === 'murano-san-salvatore')
  assert.deepEqual(entries.map(({ editions, introducedIn }) => [Object.keys(editions), introducedIn]), [[['c1120'], 'c1120']])
  for (const edition of ['c1120', 'c1160']) {
    assert.ok(!editionInputs(edition).own.some(({ path }) => path.startsWith('research/data/early-settlement-corrections.json')), edition)
  }
  // The hall's survival after 976 is inferred, and its card cites John the Deacon in Monticolo's edition.
  const hall = /** @type {any} */ (earlySiteRecord('ducal-castrum-hall', 'c1100'))
  assert.equal(hall.properties.grades.date, 'C')
  for (const id of ['john-deacon-976', 'john-deacon-1001']) assert.match(hall.sources[id].url, /cronachevenezian00mont/, id)
})
