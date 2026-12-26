import assert from 'node:assert/strict'
import test from 'node:test'
import { earlyEditionIds } from '../src/early-editions.js'
import { earlyLandscape, earlyLandscapeSources } from '../src/early-landscape.js'
import { bounds, localPolygons, polygonContains, polygonMeetsQuad, toLocal } from '../src/early-settlement-placement.js'
import { earlySiteFeatures } from '../src/early-sites.js'
import { waterLevels } from '../src/state.js'

// The grant of June 1138 puts San Daniele "ex altera ripa nostri episcopatus". It attests a bank opposite the bishopric,
// not a course or a width: those follow the middle reach of the c. 1200 canal and are schematic.
const zone = 'san-pietro-canal'
const dateGrades = { c1120: 'D', c1160: 'C' }
const editions = Object.keys(dateGrades)
// South to north, inside the ends, which are inferred.
const reach = [[12.35791, 45.4325], [12.35835, 45.43335], [12.35851, 45.43472], [12.35778, 45.43593]].map(toLocal)
const sanDaniele = toLocal([12.35677, 45.43509])
const cathedral = toLocal([12.35982, 45.43454])
const churches = ['san-daniele-early-church', 'olivolo-early-cathedral']
// The excavated Olivolo trench and the 20 m of garden soils kept round it (early-settlement-olivolo.test.js).
const trench = { centre: toLocal([12.3602724, 45.4342436]), radius: 20 }
const olivoloChannel = toLocal([12.358, 45.4316])
const canalWidthM = 30

// The ground round both churches, the canal and its two ends.
const [west, south] = toLocal([12.3535, 45.4312])
const [east, north] = toLocal([12.3625, 45.438])
const stepM = 3

const cellsOf = (era, level) => earlyLandscape(era, level).features.flatMap(({ geometry, properties }) =>
  localPolygons(geometry).map(polygon => ({ zone: properties.zone, kind: properties.classification, polygon, box: bounds(polygon[0]) })))
  .filter(({ box: [w, s, e, n] }) => w < east && e > west && s < north && n > south)
const cellAt = (cells, [x, y]) => cells.find(({ polygon, box: [w, s, e, n] }) =>
  x >= w && x <= e && y >= s && y <= n && polygonContains([x, y], polygon))

/** Whether a walk in 3 m steps over the cells it may enter joins two points. */
function joins(cells, from, to, enters) {
  const columns = Math.ceil((east - west) / stepM)
  const rows = Math.ceil((north - south) / stepM)
  const at = ([x, y]) => Math.round((y - south) / stepM) * columns + Math.round((x - west) / stepM)
  const open = index => {
    const point = [west + index % columns * stepM, south + Math.floor(index / columns) * stepM]
    const cell = cellAt(cells, point)
    return Boolean(cell && enters(cell, point))
  }
  const [start, goal] = [at(from), at(to)]
  assert.ok(open(start) && open(goal), 'both ends of the walk are open')
  const seen = new Set([start])
  const queue = [start]
  while (queue.length) {
    const index = queue.pop()
    if (index === goal) return true
    const column = index % columns
    const next = [index - columns, index + columns, ...column ? [index - 1] : [], ...column < columns - 1 ? [index + 1] : []]
    for (const step of next) if (step >= 0 && step < columns * rows && !seen.has(step)) {
      seen.add(step)
      if (open(step)) queue.push(step)
    }
  }
  return false
}

const toSegment = ([x, y], [ax, ay], [bx, by]) => {
  const [dx, dy] = [bx - ax, by - ay]
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)))
  return Math.hypot(x - ax - t * dx, y - ay - t * dy)
}
const toEdge = (point, polygon) => polygonContains(point, polygon) ? 0
  : Math.min(...polygon.flatMap(ring => ring.slice(1).map((end, i) => toSegment(point, ring[i], end))))
/** Metres between two polygons, 0 where they meet. */
function gap(a, b) {
  if (a.some(ring => ring.slice(1).some((end, i) => polygonMeetsQuad(b, [ring[i], end, end, ring[i]])))) return 0
  return Math.min(...a.flat().map(point => toEdge(point, b)), ...b.flat().map(point => toEdge(point, a)))
}

test('the canal between San Daniele and San Pietro is cut only in the editions flanking the grant of 1138', () => {
  const drawn = earlyEditionIds.filter(era => earlyLandscape(era).features.some(({ properties }) => properties.zone === zone))
  assert.deepEqual(drawn, editions)
})

test('the grant supports an opposite bank and the record grades the course as inferred', () => {
  const source = earlyLandscapeSources['corner-fruttuaria']
  assert.ok(source?.url)
  assert.match(source.note.en, /1138.*opposite bank.*no course or dimensions/s)
  assert.match(source.note.it, /1138.*riva opposta.*Non specifica il tracciato né le dimensioni/s)
  for (const era of editions) {
    const records = earlyLandscape(era).features.filter(({ properties }) => properties.zone === zone)
    assert.ok(records.length, era)
    for (const { properties } of records) {
      assert.ok(properties.sourceIds.includes('corner-fruttuaria'), era)
      assert.equal(properties.basis, 'schematic', era)
      assert.equal(properties.grades.position, 'D', `${era} position`)
      assert.equal(properties.grades.date, dateGrades[era], `${era} date`)
    }
  }
})

for (const era of editions) {
  test(`${era}: one narrow canal stays open to the Olivolo channel at every water level`, () => {
    for (const level of waterLevels) {
      const cells = cellsOf(era, level)
      const canal = cells.filter(cell => cell.zone === zone)
      assert.ok(canal.some(({ polygon }) => reach.every(point => polygonContains(point, polygon))), `${level} unbroken`)
      for (const { kind } of canal) assert.equal(kind, 'channel', level)
      assert.ok(joins(cells, reach[0], olivoloChannel, ({ kind }) => kind === 'channel'), `${level} southern mouth`)
      // A full width to either side of the middle is beyond its banks.
      for (const [i, [bx, by]] of reach.slice(1).entries()) {
        const [ax, ay] = reach[i]
        const length = Math.hypot(bx - ax, by - ay)
        for (const side of [-canalWidthM, canalWidthM]) {
          const point = [(ax + bx) / 2 + side * (by - ay) / length, (ay + by) / 2 - side * (bx - ax) / length]
          assert.ok(!canal.some(({ polygon }) => polygonContains(point, polygon)), `${level} too wide at ${point}`)
        }
      }
    }
  })

  test(`${era}: the canal puts San Daniele and the cathedral on opposite banks`, () => {
    for (const level of waterLevels) {
      const cells = cellsOf(era, level)
      // The flats go round the northern end, so the walk keeps to the latitudes of the reach. Both churches lie within them.
      const walks = ({ kind }, [, y]) => kind !== 'channel' && y >= reach[0][1] && y <= reach.at(-1)[1]
      assert.ok(!joins(cells, sanDaniele, cathedral, walks), `${level}: ground joins the banks`)
      // Below high water, which floods the flats, crossing the canal joins them: the canal is what parts them.
      if (level !== 'high') {
        const crosses = (cell, point) => walks(cell, point) || cell.zone === zone
        assert.ok(joins(cells, sanDaniele, cathedral, crosses), `${level}: other water parts them`)
      }
    }
  })

  test(`${era}: the canal keeps clear of both churches, the Olivolo trench and the salt pan`, () => {
    const cells = cellsOf(era, 'working')
    const canal = cells.filter(cell => cell.zone === zone).map(({ polygon }) => polygon)
    assert.ok(canal.length)
    const sites = earlySiteFeatures(era).features
    for (const id of churches) {
      const church = sites.find(({ properties }) => properties.id === id)
      assert.ok(church, id)
      for (const footprint of localPolygons(church.geometry)) for (const water of canal) {
        assert.ok(gap(footprint, water) > canalWidthM, id)
      }
    }
    for (const water of canal) assert.ok(toEdge(trench.centre, water) > trench.radius + canalWidthM, 'trench')
    const pans = cells.filter(cell => cell.zone === 'castello-salt-pans')
    assert.ok(pans.length)
    for (const { polygon } of pans) for (const water of canal) assert.ok(gap(polygon, water) > 5, 'salt pan')
  })
}
