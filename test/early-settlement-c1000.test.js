import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { editionInputs, outputPath } from '../scripts/early-settlement.mjs'
import { editions } from '../src/catalog.js'
import { prepareEarlyBlocks } from '../src/early-block-groups.js'
import { earlyBlockCard } from '../src/early-reader.js'
import { placeSettlement, toLocal } from '../src/early-settlement-placement.js'
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'
import { churchReadings } from '../src/state.js'

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const data = JSON.parse(read('research/data/early-settlement.json'))
const P = data.parameters
const terrain = JSON.parse(read('research/data/early-lagoon/geometry.json'))
const output = JSON.parse(read(outputPath('c1000')))
const of = kind => output.features.filter(({ properties }) => properties.kind === kind)
const groups = of('block-group').map(({ properties }) => properties)
const group = id => groups.find(({ setting }) => setting === id)
const buildings = of('roof-unit')
const rialto = groups.filter(({ area }) => area === 'rivoalto')
const hamlets = rialto.filter(({ setting }) => setting !== 'civitas-strip')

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
const polygonsOf = geometry => geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
const local = geometry => polygonsOf(geometry).map(polygon => polygon.map(ring => ring.map(toLocal)))
const centroid = ring => [0, 1].map(axis => ring.slice(0, -1).reduce((sum, point) => sum + point[axis], 0) / (ring.length - 1))
/** The corners, pulled 1 cm inside, and the middle of a footprint in local metres. */
const probes = feature => {
  const ring = feature.geometry.coordinates[0].map(toLocal)
  const middle = centroid(ring)
  return [...ring.slice(0, -1).map(point => point.map((value, axis) => value + Math.sign(middle[axis] - value) * 0.01)), middle]
}
const sides = ring => ring.slice(1).map((point, i) => Math.hypot(point[0] - ring[i][0], point[1] - ring[i][1]))

test('c. 700 and c. 840 retain their own household groups, yards and site footprints', () => {
  // The outputs of c. 700 and c. 840 without their input hashes, with the Ca’ Foscari courtyard anchor. c. 840
  // keeps off the later land since corrections B, which it reads from a file of its own.
  const pinned = {
    c700: ['c191db4ebe11c5c06fc1b1b9b39206db38c56c2bf1747576a02342f083e64e2e', 'f4b7a4c7f1bc2222d6b2dde0291f86bd7498e4b484e9626a65c167ae3e40f1c8'],
    c840: ['7bd45139071347e002263c46a480ba4918025a1d7a8283310ab6e3eef1f078db', '3841b69e9d73a0e594bc70fc07b5f00b5fa53ef0fcda43085c4569919d149d40'],
  }
  for (const [edition, [content, sites]] of Object.entries(pinned)) {
    const { inputs, ...rest } = JSON.parse(read(outputPath(edition)))
    assert.equal(createHash('sha256').update(JSON.stringify(rest)).digest('hex'), content, edition)
    assert.equal(inputs.earlySites, sites, `${edition}: the site footprints`)
    assert.deepEqual(Object.keys(inputs), ['research/data/early-settlement.json',
      ...(edition === 'c840' ? ['research/data/early-settlement-corrections.json#c840'] : []), 'research/data/early-lagoon/geometry.json',
      'research/data/early-lagoon/rivoalto-archipelago.json', 'earlySites'])
  }
})

test('the Rialto archipelago holds about 1,800 households at c. 1000', () => {
  const placed = rialto.reduce((sum, { households }) => sum + households, 0)
  const { rivoaltoHouseholds } = output.summary
  assert.equal(rivoaltoHouseholds.placed, placed)
  assert.deepEqual(rivoaltoHouseholds.range, [1200, 2400])
  assert.equal(rivoaltoHouseholds.workingValue, 1800)
  assert.ok(placed >= 1200 && placed <= 2400, `${placed}`)
  assert.ok(Math.abs(placed - 1800) <= 90, `${placed} households, not near 1,800`)
  assert.equal(output.method, P.c1000.method)
})

test('the civitas of 897 runs from the castle to Santa Maria Zobenigo in planned rows at 25–40 households per ha on 9–15 ha', () => {
  const strip = group('civitas-strip')
  assert.ok(strip.households >= 300 && strip.households <= 600 && strip.households === strip.households_target, `${strip.households}`)
  assert.ok(strip.extent_ha >= 9 && strip.extent_ha <= 15, `${strip.extent_ha} ha`)
  assert.ok(strip.density_per_ha >= 25 && strip.density_per_ha <= 40, `${strip.density_per_ha} per ha`)
  assert.ok(strip.roofed_share_pct >= 17 && strip.roofed_share_pct <= 45, `${strip.roofed_share_pct}%`)
  const anchors = data.nuclei.find(({ id }) => id === 'civitas-strip').anchors.map(({ coordinate }) => coordinate)
  assert.deepEqual([anchors[0], anchors.at(-1)], [[12.34034, 45.43421], [12.3328, 45.43262]])
  // Two rows back to back, 1 m apart behind a house of up to 10 m, then a lane, repeated inland.
  const { setbacksM, periodM, frontageM } = P.c1000.plannedRows
  const longest = Math.max(...P.houseFootprintM.drawnLengths)
  assert.equal(setbacksM[1] - setbacksM[0], longest + 1)
  assert.equal(setbacksM[3] - setbacksM[2], longest + 1)
  // A lane of at least 3 m between the pairs.
  assert.ok(setbacksM[2] - setbacksM[1] - longest >= 3 && periodM + setbacksM[0] - setbacksM[3] - longest >= 3)
  // On a straight bank the houses of the front row stand a frontage of 6–8 m apart, tighter than the hamlets' 8–10 m.
  const front = buildings.filter(({ properties }) => properties.setting === 'civitas-strip' && properties.row === 1 &&
    ['house', 'elite'].includes(properties.building)).map(feature => centroid(feature.geometry.coordinates[0].map(toLocal)))
  const nearest = front.map((point, i) => Math.min(...front.filter((_, j) => j !== i).map(other => Math.hypot(other[0] - point[0], other[1] - point[1]))))
  const median = nearest.toSorted((a, b) => a - b)[Math.floor(nearest.length / 2)]
  assert.ok(median >= frontageM.range[0] && median <= frontageM.range[1], `median spacing ${median.toFixed(2)} m`)
  assert.ok(frontageM.range[1] <= P.c1000.frontageM.range[0])
  // The rows go on inland beyond the first two pairs.
  assert.ok(buildings.some(({ properties }) => properties.setting === 'civitas-strip' && properties.row > setbacksM.length))
})

test('the 15–25 hamlets target 40–120 households each, capped at 25 per ha on their own bank', () => {
  assert.ok(hamlets.length >= 15 && hamlets.length <= 25, `${hamlets.length} hamlets`)
  for (const hamlet of hamlets) {
    assert.ok(hamlet.households_target >= 40 && hamlet.households_target <= 120, hamlet.setting)
    if (hamlet.setting === 'ca-foscari') {
      // The courtyard bank runs out at 1.35 ha. An extra household would exceed the density ceiling.
      assert.deepEqual([hamlet.households, hamlet.households_target, hamlet.extent_ha], [33, 45, 1.35])
      assert.equal(hamlet.households, Math.floor(hamlet.extent_ha * P.c1000.densityPerHa.range[1]))
    } else assert.equal(hamlet.households, hamlet.households_target, hamlet.setting)
    assert.ok(hamlet.density_per_ha >= 12 && hamlet.density_per_ha <= 25, `${hamlet.setting} ${hamlet.density_per_ha} per ha`)
    // The extent is counted on a 4 m grid out to the farthest building, so it may pass 5 ha by a row of cells.
    assert.ok(hamlet.extent_ha <= 5.1, `${hamlet.setting} ${hamlet.extent_ha} ha`)
    assert.deepEqual(hamlet.extent_range_ha, [2, 5], hamlet.setting)
  }
  // Torcello alone, since the terrain draws no firm ground at Mazzorbo or Burano, and Murano.
  const torcello = group('torcello')
  assert.ok(torcello.households >= 120 && torcello.households <= 200 && torcello.households === torcello.households_target)
  const murano = group('murano')
  assert.ok(murano.households >= 60 && murano.households <= 150 && murano.households === murano.households_target)
  assert.equal(group('burano'), undefined)
  assert.equal(group('mazzorbo'), undefined)
})

test('no house of c. 1000 stands in a salt pan, lake or mill lake, a never-before-1000 disc or on the Priuli Manfrin bank', () => {
  const closed = ['rivoalto-salt-pans', 'murano-salt-pans', 'rivoalto-lakes', 'san-giorgio-mill-lake']
  const cells = terrain.editions.c1000.features.filter(({ zone }) => closed.includes(zone)).map(({ zone, geometry }) => ({ zone, polygons: local(geometry) }))
  assert.equal(cells.length, closed.length)
  const { file, key } = P.c1000.neverBefore1000
  const discs = JSON.parse(read(file))[key].map(([id, centre, radius]) => ({ id, centre: toLocal(centre), radius }))
  assert.ok(discs.length >= 9)
  const manfrin = P.c1000.neverZones.find(({ id }) => id === 'priuli-manfrin').polygon.map(toLocal)
  // The bank's own gardens and pen stand there; every other plot keeps out.
  for (const feature of [...buildings, ...of('open-plot').filter(({ properties }) => properties.setting !== 'priuli-manfrin')]) {
    for (const point of probes(feature)) {
      for (const { zone, polygons } of cells) assert.ok(!polygons.some(polygon => inPolygon(point, polygon)), `${feature.properties.id} in ${zone}`)
      for (const { id, centre, radius } of discs) assert.ok(Math.hypot(point[0] - centre[0], point[1] - centre[1]) > radius, `${feature.properties.id} in ${id}`)
      assert.ok(!inRing(point, manfrin), `${feature.properties.id} on the Priuli Manfrin bank`)
    }
  }
})

test('7.5% of the houses have two levels, the rest one; roofs are reed thatch on about nine in ten and shingle on the rest, never tile', () => {
  const houses = buildings.filter(({ properties }) => ['house', 'elite'].includes(properties.building))
  const twoLevel = houses.filter(({ properties }) => properties.building === 'elite')
  const share = twoLevel.length / houses.length
  assert.ok(share >= 0.05 && share <= 0.1, `two-level share ${share}`)
  for (const { properties: p } of twoLevel) {
    assert.ok(p.storeys === 2 && p.height === P.c1000.elite.drawnEavesM && p.roof === 'shingle', p.id)
    assert.ok(p.height >= P.c1000.elite.eavesM[0] && p.height <= P.c1000.elite.eavesM[1], p.id)
  }
  assert.ok(houses.filter(({ properties }) => properties.building === 'house').every(({ properties }) => properties.storeys === 1))
  const roofs = buildings.map(({ properties }) => properties.roof)
  assert.deepEqual([...new Set(roofs)].sort(), ['reed-thatch', 'shingle'])
  const thatch = roofs.filter(roof => roof === 'reed-thatch').length / roofs.length
  assert.ok(thatch >= 0.85 && thatch <= 0.95, `thatch share ${thatch}`)
  // The eaves of the two-level houses are the synthesis value, which pairs with its single-storey eaves.
  assert.deepEqual(P.c1000.elite.eavesM, [4.5, 5.5])
  assert.deepEqual(P.storeys.eavesM, [2, 2.8])
})

test('boats moor at the landings, 15–40 boats are under way round Rialto and 5–12 ships moor there, with Torcello’s own', () => {
  const W = data.waterAndYards
  const [rialtoWay, torcelloWay] = W.underWay.c1000
  const moving = of('boat').filter(({ properties }) => properties.item === 'boat-under-way').map(({ properties }) => properties.setting)
  const atTorcello = moving.filter(setting => setting === 'torcello').length
  assert.ok(moving.length - atTorcello >= rialtoWay.range[0] && moving.length - atTorcello <= rialtoWay.range[1], `${moving.length - atTorcello} round Rialto`)
  assert.ok(atTorcello >= torcelloWay.range[0] && atTorcello <= torcelloWay.range[1], `${atTorcello} at Torcello`)
  const ships = of('ship').map(({ properties }) => properties.setting)
  const torcelloShips = ships.filter(setting => setting === 'torcello').length
  assert.ok(ships.length - torcelloShips >= 5 && ships.length - torcelloShips <= 12, `${ships.length - torcelloShips} ships round Rialto`)
  assert.ok(torcelloShips >= 3 && torcelloShips <= 8, `${torcelloShips} ships at Torcello`)
  assert.ok(of('boat').filter(({ properties }) => properties.item === 'boat').length > 1000)
})

// The church research's names at c. 1000, and the site feature that draws each. c. 1000 draws one plan of the first San
// Marco, Dorigo's, whatever reading the link carries.
const churchFeatures = {
  'first San Marco with the palace chapel': () => 'ducal-first-dorigo',
  'San Zaccaria': () => 'san-zaccaria-early-church',
  'San Servolo': () => 'san-servolo-early-church',
  'San Lorenzo': () => 'san-lorenzo-early-church',
  'San Pietro di Olivolo': () => 'olivolo-early-cathedral',
  'San Teodoro': () => 'san-teodoro-early-church',
  'San Severo': () => 'san-severo-early-church',
  'San Moisè': () => 'san-moise-early-church',
  'San Gregorio': () => 'san-gregorio-early-church',
  'San Zulian': () => 'san-zulian-early-church',
  'San Silvestro': () => 'san-silvestro-early-church',
  'Santa Maria Zobenigo': () => 'santa-maria-zobenigo-early-church',
  'San Giorgio Maggiore': () => 'san-giorgio-maggiore-early-church',
  'San Paternian': () => 'san-paternian-early-church',
  'Santi Apostoli': () => 'santi-apostoli-early-church',
  'San Bartolomeo (San Demetrio)': () => 'san-bartolomeo-early-church',
  'Santa Maria Formosa': () => 'santa-maria-formosa-early-church',
  'San Zan Degolà': () => 'san-zan-degola-early-church',
  'San Samuele': () => 'san-samuele-early-church',
}

test('c. 1000 draws the nineteen churches of the church research, fourteen secure and five probable, and no bell tower', () => {
  const note = read('research/notes/early/pre1000/churches-and-elite.md').split('\n')
  const row = edition => note.find(line => line.startsWith(`| ${edition} |`)).split('|').map(cell => cell.trim())
  const names = cell => cell.replace(/^\d+: /, '').split(', ')
  const secure = names(row('c. 1000')[2]).flatMap(name => name === 'the five above' ? names(row('c. 840')[2]) : [name])
  const probable = names(row('c. 1000')[3])
  assert.deepEqual([secure.length, probable.length], [14, 5])
  assert.deepEqual([...secure, ...probable].toSorted(), Object.keys(churchFeatures).toSorted())
  const ground = terrain.editions.c1000.features.filter(({ classes }) => classes[1] === 'land').flatMap(({ geometry }) => local(geometry))
  const fresh = new Set(earlySiteFeatures('c1000').features.filter(({ properties }) => !earlySiteRecord(properties.id, 'c840')).map(({ properties }) => properties.id))
  for (const reading of churchReadings) {
    const features = earlySiteFeatures('c1000', reading).features
    for (const [name, idFor] of Object.entries(churchFeatures)) {
      const feature = features.find(({ properties }) => properties.id === idFor(reading))
      assert.ok(feature, `${name} ${reading}`)
      const { grades, site, kind, label, note: text, sourceIds } = feature.properties
      assert.equal(grades.position, 'C', name)
      // A dated record before 1000 names each secure church but San Paternian, read only through a later summary. San
      // Teodoro's record is its fire of 976; that it stands at c. 1000 is inferred.
      assert.equal(grades.date, secure.includes(name) && !['San Paternian', 'San Teodoro'].includes(name) ? 'B' : 'C', name)
      for (const locale of ['en', 'it']) assert.ok(label[locale] && text[locale], `${name} ${locale}`)
      const { sources } = earlySiteRecord(idFor(reading), 'c1000', reading)
      assert.ok(sourceIds.every(id => sources[id]?.url.startsWith('https://') && sources[id].rights), name)
      if (site === 'ducal-centre' || kind === 'locator') continue
      assert.equal(kind, 'building', name)
      assert.ok(feature.properties.height > 0, name)
      // The churches outside the detailed sites take D for height, roof and appearance, as at c. 840.
      assert.equal(grades.footprint, 'C', name)
      if (fresh.has(feature.properties.id)) {
        // The generic early church: 12–14 m wide and 15–20 m long with its porch, on firm ground at the working water.
        const ring = feature.geometry.coordinates[0].map(toLocal)
        const [width, length] = sides(ring).slice(0, 2).sort((a, b) => a - b)
        assert.ok(width >= 12 && width <= 14 && length >= 15 && length <= 20, `${name} ${width.toFixed(1)} × ${length.toFixed(1)} m`)
        for (const point of probes(feature)) assert.ok(ground.some(polygon => inPolygon(point, polygon)), `${name} ${point}`)
      }
    }
    // Nothing else stands as a building in the Rialto group: no tower, no other church.
    const churchIds = new Set(Object.values(churchFeatures).map(idFor => idFor(reading)))
    const rialtoBuildings = features.map(({ properties }) => properties)
      .filter(({ kind, id }) => kind === 'building' && id !== 'murano-santa-maria-early-church')
    assert.deepEqual(rialtoBuildings.filter(({ id }) => !churchIds.has(id)).map(({ id }) => id), [], reading)
    assert.deepEqual(features.filter(({ properties }) => /campanile|belfry|bell/.test(properties.id) && properties.id !== 'ducal-campanile-base')
      .map(({ properties }) => properties.id), [], reading)
  }
  // San Paternian’s 1808 site is marsh in the c. 1000 terrain, so it is a label without a volume.
  const paternian = earlySiteRecord('san-paternian-early-church', 'c1000').properties
  assert.deepEqual([paternian.kind, paternian.height], ['locator', 0])
})

test('the nineteen churches are seven c. 840 volumes carried on, ten new volumes, San Paternian’s label and San Marco’s plan', () => {
  const features = new Map(earlySiteFeatures('c1000').features.map(({ properties }) => [properties.id, properties]))
  const ids = Object.values(churchFeatures).map(idFor => idFor())
  assert.equal(new Set(ids).size, 19)
  const breakdown = { extended: [], new: [], locator: [], ducal: [] }
  for (const id of ids) {
    const { kind, site } = features.get(id)
    const group = site === 'ducal-centre' ? 'ducal' : kind === 'locator' ? 'locator' : earlySiteRecord(id, 'c840') ? 'extended' : 'new'
    breakdown[group].push(id)
    if (group === 'extended' || group === 'new') assert.equal(kind, 'building', id)
  }
  assert.deepEqual(breakdown.extended.toSorted(), ['olivolo-early-cathedral', 'san-gregorio-early-church', 'san-lorenzo-early-church',
    'san-moise-early-church', 'san-servolo-early-church', 'san-severo-early-church', 'san-zaccaria-early-church'])
  assert.deepEqual(breakdown.new.toSorted(), ['san-bartolomeo-early-church', 'san-giorgio-maggiore-early-church', 'san-samuele-early-church',
    'san-silvestro-early-church', 'san-teodoro-early-church', 'san-zan-degola-early-church', 'san-zulian-early-church',
    'santa-maria-formosa-early-church', 'santa-maria-zobenigo-early-church', 'santi-apostoli-early-church'])
  assert.deepEqual(breakdown.locator, ['san-paternian-early-church'])
  assert.deepEqual(breakdown.ducal, ['ducal-first-dorigo'])
  assert.equal(features.get('ducal-first-dorigo').kind, 'surface')
  // Outside the Rialto nineteen, Murano’s Santa Maria is a new volume too.
  const murano = features.get('murano-santa-maria-early-church')
  assert.ok(!ids.includes(murano.id) && murano.kind === 'building' && !earlySiteRecord(murano.id, 'c840'))
  assert.deepEqual([...features.values()].filter(({ kind }) => kind === 'building').map(({ id }) => id).toSorted(),
    [...breakdown.extended, ...breakdown.new, murano.id].toSorted())
})

test('the Priuli Manfrin bank holds two gardens and a pen of its own and no house', () => {
  const zone = P.c1000.neverZones.find(({ id }) => id === 'priuli-manfrin').polygon.map(toLocal)
  const bank = terrain.editions.c1000.features.find(({ zone }) => zone === 'priuli-manfrin-bank')
  assert.deepEqual(bank.classes, ['land', 'land', 'marsh'])
  const plots = of('open-plot').filter(({ properties }) => properties.setting === 'priuli-manfrin')
  assert.deepEqual(plots.map(({ properties }) => [properties.use, properties.item]).toSorted(),
    [['garden', 'bank-garden'], ['garden', 'bank-garden'], ['pen', 'bank-pen']])
  for (const plot of plots) {
    const { id, marsh_at_high: marsh, conjectural } = plot.properties
    assert.ok(conjectural && marsh, id)
    for (const point of probes(plot)) {
      assert.ok(inRing(point, zone), `${id} in the zone`)
      assert.ok(local(bank.geometry).some(polygon => inPolygon(point, polygon)), `${id} on the bank`)
    }
  }
  // No house, shed or landing, and no plot of a nucleus, stands in the zone.
  for (const feature of [...buildings, ...of('landing'), ...of('open-plot').filter(({ properties }) => properties.setting !== 'priuli-manfrin')]) {
    assert.ok(probes(feature).every(point => !inRing(point, zone)), feature.properties.id)
  }
  // Their record gives the excavation's place and dates, as inference, in both languages.
  for (const item of ['bank-garden', 'bank-pen']) {
    const record = output.waterYards[item]
    assert.equal(record.grades.position, 'C', item)
    assert.equal(record.grades.date, 'C', item)
    assert.ok(record.sources.includes('rossi-2023'), item)
    assert.match(record.note.en, /inferred/)
    assert.match(record.note.it, /dedotti/)
  }
  assert.ok(output.profiles['priuli-manfrin'].label.en.includes('Priuli Manfrin'))
  prepareEarlyBlocks(output)
  const pen = plots.find(({ properties }) => properties.use === 'pen').properties.id
  for (const [locale, words] of [['en', /Conjectural animal pen · The Cannaregio canal bank at Palazzo Priuli Manfrin[\s\S]*on a bank without houses[\s\S]*inferred/],
    ['it', /Recinto per animali congetturale · La riva del canale di Cannaregio a Palazzo Priuli Manfrin[\s\S]*su una riva senza case[\s\S]*dedotti/]]) {
    assert.match(earlyBlockCard(pen, editions(locale).find(({ id }) => id === 'c1000'), locale), words, locale)
  }
})

test('the Ca’ Foscari card gives the courtyard bank’s capacity and area in both languages', () => {
  prepareEarlyBlocks(output)
  for (const locale of ['en', 'it']) {
    const card = earlyBlockCard(group('ca-foscari').id, editions(locale).find(({ id }) => id === 'c1000'), locale)
    assert.match(card, locale === 'en' ? /33 of 45 households drawn/ : /33 nuclei familiari su 45/)
    assert.match(card, locale === 'en' ? /1\.35 ha of firm ground/ : /1,35 ha di terreno solido/)
    assert.match(card, locale === 'en' ? /own side of the Grand Canal/ : /stessa riva del Canal Grande/)
  }
})

test('the San Marco campanile is a 12 m square base of 888–912 with its own id and no height', () => {
  const features = earlySiteFeatures('c1000').features
  assert.equal(features.find(({ properties }) => properties.id === 'ducal-campanile'), undefined)
  const base = features.find(({ properties }) => properties.id === 'ducal-campanile-base')
  assert.ok(base)
  const { kind, height, grades, site } = base.properties
  assert.deepEqual([kind, height, site], ['surface', 0, 'ducal-centre'])
  assert.deepEqual(grades, { position: 'C', footprint: 'C', height: 'N', roof: 'N', appearance: 'C', date: 'C' })
  for (const side of sides(base.geometry.coordinates[0].map(toLocal))) assert.ok(side >= 11.5 && side <= 12.5, `${side.toFixed(2)} m`)
  // It stands where the campanile of c. 1200 stands.
  const later = earlySiteFeatures('c1200').features.find(({ properties }) => properties.id === 'ducal-campanile')
  assert.deepEqual(base.geometry, later.geometry)
})

test('the forum of 942–959 is open ground between San Bartolomeo and Santi Apostoli, clear of the houses', () => {
  const { properties, geometry } = earlySiteFeatures('c1000').features.find(({ properties }) => properties.id === 'rialto-forum')
  assert.equal(properties.kind, 'land')
  assert.deepEqual(properties.grades, { position: 'C', footprint: 'D', height: 'N', roof: 'N', appearance: 'D', date: 'B' })
  const [, lat] = centroid(geometry.coordinates[0])
  assert.ok(lat > 45.43755 && lat < 45.44049)
  const forum = local(geometry)[0]
  for (const feature of [...buildings, ...of('open-plot')]) {
    for (const point of probes(feature)) assert.ok(!inPolygon(point, forum), feature.properties.id)
  }
})

test('planned rows take a frontage and a pattern of their own, and two-level houses spread through the households', () => {
  // A long island 300 × 120 m in a channel, its south bank straight.
  const square = (x0, y0, x1, y1) => [[[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]]
  const rules = {
    frontageM: 9, setbacksM: [2, 13, 24], rowPenaltyM: 15, gapM: 1, siteMarginM: 2, sampleM: 2, maxReachM: 300, maxDepthM: 600,
    buildingsPerHousehold: 1, landing: { widthM: 2.2, reachM: 4 },
    types: {
      house: { type: 'house', width: 5, length: 9, eaves: 2.4, storeys: 1, wall: 'wattle-and-daub' },
      elite: { type: 'elite', width: 5, length: 9, eaves: 5, storeys: 2, wall: 'wattle-and-daub' },
    },
    houseWidthsM: [5], houseLengthsM: [9], eavesM: [2.4], shingleShare: 0, pitch: { thatch: 50, shingle: 40 },
  }
  const rows = { frontageM: 7, setbacksM: [2, 13, 26, 37], periodM: 48 }
  const placed = placeSettlement({
    edition: 'test', land: [square(0, 0, 300, 120)], highLand: [square(0, 0, 300, 120)], water: [square(-100, -100, 400, 220)],
    exclusions: [],
    nuclei: [{ id: 'strip', anchors: [[150, 0]], households: 20, huts: 0, elite: 2, large: 0, extentHa: 0.5, extentMaxHa: 1,
      radiusM: 50, densityMaxPerHa: 400, rows }],
    rules,
  })
  assert.equal(placed.report[0].households.placed, 20)
  const houses = placed.buildings.toSorted((a, b) => a.household - b.household)
  // The two-level houses are the first household and the one halfway through.
  assert.deepEqual(houses.filter(({ type }) => type === 'elite').map(({ household }) => household), [0, 10])
  assert.ok(houses.every(({ type, roof }) => type === 'elite' ? roof === 'shingle' : roof === 'reed-thatch'))
  // The front row on the south bank: 7 m apart, its front 2 m behind the bank.
  const front = houses.filter(({ row, rect }) => row === 0 && rect.u[1] === 1).map(({ rect }) => rect.centre).toSorted((a, b) => a[0] - b[0])
  assert.ok(front.length >= 2)
  for (const [, y] of front) assert.ok(Math.abs(y - 2 - 4.5) < 1e-6)
  for (let i = 1; i < front.length; i++) assert.ok(Math.abs((front[i][0] - front[i - 1][0]) % 7) < 1e-6 || Math.abs((front[i][0] - front[i - 1][0]) % 7 - 7) < 1e-6)
  // Every house on the south bank stands at a setback of the pattern: two rows back to back, a lane, two more.
  const setbacks = new Set(houses.filter(({ rect }) => rect.u[1] === 1).map(({ rect }) => Math.round(rect.centre[1] - 4.5)))
  for (const setback of setbacks) assert.ok([2, 13, 26, 37, 50, 61].includes(setback), `${setback}`)
})

test('the civitas card puts its back rows down to the plan, while a hamlet short of bank keeps the terrain reason', async () => {
  const { prepareEarlyBlocks } = await import('../src/early-block-groups.js')
  const { earlyBlockCard } = await import('../src/early-reader.js')
  const { editions } = await import('../src/catalog.js')
  const collection = JSON.parse(readFileSync(new URL('../' + outputPath('c1000'), import.meta.url), 'utf8'))
  prepareEarlyBlocks(collection)
  const groups = Object.fromEntries(collection.features.filter(({ properties }) => properties.kind === 'block-group')
    .map(({ properties }) => [properties.setting, properties]))
  assert.equal(groups['civitas-strip'].planned_rows, true)
  assert.equal(groups.olivolo.planned_rows, undefined)
  for (const [locale, planned, terrain] of [['en', /in the planned back rows/, /too little bank/], ['it', /nelle file interne pianificate/, /troppo poca riva/]]) {
    const era = editions(locale).find(({ id }) => id === 'c1000')
    const civitas = earlyBlockCard('c1000-settlement-civitas-strip', era, locale)
    assert.match(civitas, planned, locale)
    assert.doesNotMatch(civitas, terrain, locale)
    assert.match(earlyBlockCard('c1000-settlement-olivolo', era, locale), terrain, locale)
  }
})

test('the c. 1000 summary counts every garden and pen it draws, the Priuli Manfrin bank included', () => {
  const collection = JSON.parse(readFileSync(new URL('../' + outputPath('c1000'), import.meta.url), 'utf8'))
  const drawn = use => collection.features.filter(({ properties }) => properties.kind === 'open-plot' && properties.use === use).length
  const { gardens, pens } = collection.summary.waterAndYards
  assert.equal(gardens.placed, drawn('garden'))
  assert.equal(pens.placed, drawn('pen'))
  assert.ok(collection.features.some(({ properties }) => properties.item === 'bank-garden'))
})

test('c. 840 and c. 1000 keep every house, landing, plot, boat and ship off the later land, from a correction no later edition inherits', () => {
  for (const edition of ['c840', 'c1000']) {
    const { data, own } = editionInputs(edition)
    assert.equal(data.parameters[edition].laterLand.kind, 'later-land', edition)
    assert.ok(own.some(({ path }) => path === `research/data/early-settlement-corrections.json#${edition}`), edition)
    const settlement = JSON.parse(read(outputPath(edition)))
    for (const feature of settlement.features.filter(({ geometry }) => geometry.type === 'Polygon')) {
      assert.ok(!onLaterLand(feature), `${edition} ${feature.properties.id}`)
    }
    // Olivolo keeps every household.
    const olivolo = settlement.features.find(({ properties }) => properties.kind === 'block-group' && properties.setting === 'olivolo').properties
    assert.equal(olivolo.households, olivolo.households_target, edition)
  }
  assert.ok(!editionInputs('c1050').own.some(({ path }) => path.startsWith('research/data/early-settlement-corrections.json')))
})
