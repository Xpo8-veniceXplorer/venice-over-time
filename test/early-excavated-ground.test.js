import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { editionInputs, outputPath } from '../scripts/early-settlement.mjs'
import { bounds, localPolygons, polygonContains, polygonMeetsQuad, toLocal } from '../src/early-settlement-placement.js'
import { earlySiteFeatures } from '../src/early-sites.js'

// Metres. The pit PT02_fossa of Rossi et al. (2023, fig. 1) is about 4.9 × 2.3 m and its registered centre is good to
// 3 m, so the pit lies within 6 m of the centre. The fence is good to 5 m (land-and-water-use.json).
const pit = toLocal([12.32479, 45.44368])
const pitCentreM = 3
const pitReachM = 6
const fenceM = 5
const standing = ['c1000', 'c1050', 'c1100', 'c1120', 'c1160']
// The fence is dated 892–1152, most likely 940–1050: a pen belongs at c. 1000 and c. 1050 and is only possible later.
const penAttested = ['c1000', 'c1050']

const ternita = toLocal([12.348995, 45.437191])
// The coordinates are rounded and a footprint's corners average to its centre.
const churchCentreM = 1
// The low end of the 8–20 m of a secondary rio: a sliver of water does not count as an open channel.
const channelWidthM = 8

const inputs = Object.fromEntries(['c700', 'c840', ...standing].map(edition => [edition, editionInputs(edition)]))
const cells = Object.fromEntries(Object.entries(inputs).map(([edition, { terrain }]) => [edition,
  terrain.editions[edition].features.flatMap(({ zone, classes, geometry }) =>
    localPolygons(geometry).map(polygon => ({ zone, classes, polygon, box: bounds(polygon[0]) })))]))
const outputs = Object.fromEntries(Object.keys(inputs).map(edition => [edition,
  JSON.parse(readFileSync(new URL('../' + outputPath(edition), import.meta.url), 'utf8')).features]))

const metres = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const ringOf = ({ geometry }) => geometry.coordinates[0].map(toLocal)
const mean = points => [0, 1].map(axis => points.reduce((sum, point) => sum + point[axis], 0) / points.length)
const cellAt = (list, point) => list.find(({ polygon, box: [w, s, e, n] }) =>
  point[0] >= w && point[0] <= e && point[1] >= s && point[1] <= n && polygonContains(point, polygon))
/** The centre and points about a metre apart on circles out to a radius. */
const disc = ([x, y], radius) => [[x, y], ...Array.from({ length: Math.ceil(radius) }, (_, i) => Math.min(i + 1, radius)).flatMap(r =>
  Array.from({ length: Math.ceil(2 * Math.PI * r) }, (_, k, turn = k / r) => [x + r * Math.cos(turn), y + r * Math.sin(turn)]))]
/** Dry is land at the low and the working water. This low ground may be marsh at high water. */
const assertDry = (edition, points, name) => {
  for (const point of points) {
    const cell = cellAt(cells[edition], point)
    assert.deepEqual(cell?.classes.slice(0, 2), ['land', 'land'], `${edition} ${name} at ${point.map(value => value.toFixed(1))} on ${cell?.zone}`)
  }
}
const pens = edition => outputs[edition].filter(({ properties }) => properties.item === 'bank-pen' && properties.setting === 'priuli-manfrin')
const yards = edition => outputs[edition].filter(({ properties }) => properties.kind === 'open-plot' && properties.setting === 'priuli-manfrin')

test('the excavated pit at Palazzo Priuli Manfrin is dry from c. 1000 to c. 1160, and not yet land at c. 700', () => {
  for (const edition of standing) assertDry(edition, disc(pit, pitReachM), 'pit')
  assert.notEqual(cellAt(cells.c700, pit)?.classes[1], 'land')
})

// The brushwood US 2020 is dated 772–977 (772–906 at 72%), so c. 840 is its first edition. The authors lay it on salt marsh
// or in a reed bed, perhaps just above the mean tide of its time: low wet ground above the working water, not dry land.
test('the brushwood surface at Palazzo Priuli Manfrin lies on low wet ground at c. 840, with no plot or building', () => {
  for (const point of disc(pit, pitReachM)) {
    const cell = cellAt(cells.c840, point)
    const where = `c840 pit at ${point.map(value => value.toFixed(1))} on ${cell?.zone}: ${cell?.classes}`
    assert.ok(['land', 'marsh'].includes(cell?.classes[0]), where)
    assert.equal(cell.classes[1], 'marsh', where)
  }
  for (const edition of ['c700', 'c840']) assert.deepEqual(yards(edition), [], edition)
  // The square round the pit and the error of its centre.
  const [x, y] = pit
  const square = [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(([dx, dy]) => [x + dx * pitReachM, y + dy * pitReachM])
  const drawn = outputs.c840.filter(({ properties }) => ['roof-unit', 'landing', 'open-plot'].includes(properties.kind))
  assert.ok(drawn.length)
  assert.deepEqual(drawn.filter(feature => polygonMeetsQuad([square], ringOf(feature).slice(0, 4))).map(({ properties }) => properties.id), [])
})

test('the pen stands on the excavated pit where the fence is dated, and none is drawn before it', () => {
  for (const edition of ['c700', 'c840']) assert.deepEqual(pens(edition), [], edition)
  for (const edition of penAttested) assert.ok(pens(edition).length, `${edition} has a pen`)
  for (const edition of standing) {
    for (const pen of pens(edition)) {
      const away = metres(mean(ringOf(pen).slice(0, -1)), pit)
      assert.ok(away <= pitCentreM, `${edition} ${pen.properties.id} is centred ${away.toFixed(1)} m from the pit`)
    }
  }
})

test('the pit, pens and gardens lie on dry ground in a zone that no conjectural house or landing enters', () => {
  for (const edition of standing) {
    const { parameters } = inputs[edition].data
    const zone = [...parameters.neverZones, ...(parameters[edition].neverZones ?? [])].find(({ id }) => id === 'priuli-manfrin')
    assert.ok(zone, `${edition} keeps houses off the bank`)
    const ring = zone.polygon.map(toLocal)
    for (const point of disc(pit, fenceM + pitReachM)) assert.ok(polygonContains(point, [ring]), `${edition} zone holds the pit and its fence`)
    for (const yard of yards(edition)) {
      const { id } = yard.properties
      const corners = ringOf(yard).slice(0, -1)
      assertDry(edition, [mean(corners), ...corners.map(corner => corner.map((value, axis) => value + (mean(corners)[axis] - value) * 0.02))], id)
      for (const corner of corners) assert.ok(polygonContains(corner, [ring]), `${edition} zone holds ${id}`)
    }
    const built = outputs[edition].filter(({ properties }) => ['roof-unit', 'landing'].includes(properties.kind))
    assert.ok(built.length, edition)
    assert.deepEqual(built.filter(feature => polygonMeetsQuad([ring], ringOf(feature).slice(0, 4))).map(({ properties }) => properties.id), [], edition)
  }
})

test('Santa Ternita stands on dry ground at c. 1160, clear of the Olivolo channel', () => {
  const church = earlySiteFeatures('c1160').features.find(({ properties }) => properties.id === 'santa-ternita-early-church')
  assert.ok(church, 'the church is drawn')
  // A locator is its own footprint.
  const footprint = church.geometry.type === 'Point' ? [toLocal(church.geometry.coordinates)] : ringOf(church).slice(0, -1)
  const away = metres(mean(footprint), ternita)
  assert.ok(away <= churchCentreM, `centred ${away.toFixed(1)} m from its site`)
  // The margin the settlement keeps round every drawn site, along the walls as well as at the corners.
  const margin = inputs.c1160.data.parameters.placement.siteMarginM
  const walls = footprint.flatMap((a, i) => {
    const b = footprint[(i + 1) % footprint.length]
    const steps = Math.max(1, Math.ceil(metres(a, b)))
    return Array.from({ length: steps }, (_, k) => a.map((value, axis) => value + (b[axis] - value) * k / steps))
  })
  assertDry('c1160', [ternita, ...walls.flatMap(point => disc(point, margin))], 'Santa Ternita')
})

test('a channel stays open past Santa Ternita at c. 1160, between the settled banks at San Lorenzo and Olivolo', () => {
  const { parishes } = JSON.parse(readFileSync(new URL('../research/data/early-1160.json', import.meta.url), 'utf8'))
  const [west, east] = ['san-lorenzo', 'san-pietro-di-castello'].map(id => toLocal(parishes.find(row => row.id === id).locator.coordinate))
  assertDry('c1160', [west, east], 'settled bank')
  // Water joined from 250 m north of the church to 300 m south of it, inside the two banks, cuts every dry way across.
  const [north, south] = [ternita[1] + 250, ternita[1] - 300]
  // The salt pans and lakes are closed water.
  const water = cells.c1160.filter(({ zone, classes, box: [w, s, e, n] }) => classes[0] === 'channel' && classes[1] === 'channel' &&
    !/(?:salt-pans|lakes)$/.test(zone) && w <= east[0] && e >= west[0] && s <= north && n >= south)
  const step = channelWidthM / 2
  const at = (column, row) => [west[0] + column * step, north - row * step]
  const open = (column, row) => {
    const [x, y] = at(column, row)
    return [[0, 0], ...Array.from({ length: 8 }, (_, k) => [Math.cos(k * Math.PI / 4), Math.sin(k * Math.PI / 4)])]
      .every(([dx, dy]) => cellAt(water, [x + dx * channelWidthM / 2, y + dy * channelWidthM / 2]))
  }
  const columns = Math.floor((east[0] - west[0]) / step), rows = Math.ceil((north - south) / step)
  const queue = Array.from({ length: columns + 1 }, (_, column) => [column, 0]).filter(place => open(...place))
  assert.ok(queue.length, 'the channel enters from the north')
  const seen = new Set(queue.map(String))
  let reached = 0
  for (const [column, row] of queue) {
    reached = Math.max(reached, row)
    if (reached === rows) break
    for (const next of [[column, row + 1], [column - 1, row], [column + 1, row], [column, row - 1]]) {
      if (next[0] < 0 || next[0] > columns || next[1] < 0 || seen.has(String(next))) continue
      seen.add(String(next))
      if (open(...next)) queue.push(next)
    }
  }
  assert.equal(reached, rows, `the channel closes ${reached * step} m south of its entry`)
})
