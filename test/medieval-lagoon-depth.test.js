import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { earlyLandscape } from '../src/early-landscape.js'
import { lagoonModel as model } from '../src/early-lagoon-model.js'

globalThis.location ??= /** @type {any} */ (new URL('https://example.com'))

const mask = JSON.parse(readFileSync(new URL('../research/data/early-lagoon/bathymetry-2002.json', import.meta.url), 'utf8'))
const split = ['c1200', 'c1346', '1500']
// The five patches include the detached basin at the north-eastern edge. Two original cells have no flats wide enough to draw.
const patches = [1, 2, 3, 4, 5]
const whole = new Set(['c1346-lagoon-2', '1500-lagoon-3'])
const flatsOnly = new Set(['c1200-lagoon-4', 'c1346-lagoon-4', '1500-lagoon-4'])

// Local metres from the corner of the map, independent of the terrain code.
const [west, south, east, north] = model.bounds
const perDegree = Math.PI * 6371008.8 / 180
const perLongitude = perDegree * Math.cos(45.445 * Math.PI / 180)
const local = ([lng, lat]) => [(lng - west) * perLongitude, (lat - south) * perDegree]
const polygonsOf = ({ type, coordinates }) => (type === 'Polygon' ? [coordinates] : coordinates).map(rings => rings.map(ring => ring.map(local)))
const ringArea = ring => Math.abs(ring.slice(1).reduce((twice, [x, y], i) => twice + ring[i][0] * y - x * ring[i][1], 0)) / 2
const areaOf = ([outer, ...holes]) => ringArea(outer) - holes.reduce((sum, hole) => sum + ringArea(hole), 0)
const edgesOf = rings => rings.flatMap(ring => ring.slice(1).map((end, i) => [ring[i], end]))
const inside = ([x, y], edges) => {
  let odd = false
  for (const [[x1, y1], [x2, y2]] of edges) if ((y1 > y) !== (y2 > y) && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1) odd = !odd
  return odd
}
const distance = ([x, y], [[x1, y1], [x2, y2]]) => {
  const [dx, dy] = [x2 - x1, y2 - y1]
  const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy || 1)))
  return Math.hypot(x - x1 - t * dx, y - y1 - t * dy)
}
const cellsOf = (era, zone) => model.editions[era].features.filter(feature => feature.zone === zone)
const depth = (era, { surfaceM }) => Math.round(100 * (surfaceM - model.editions[era].levels.working)) / 100

test('the open basin keeps one depth from c. 1160 to 1500, with its channels at the depth of the 2002 template', () => {
  const [flats] = cellsOf('c1160', 'lagoon'), [channels] = cellsOf('c1160', 'lagoon-channels')
  assert.deepEqual([depth('c1160', flats), depth('c1160', channels)], [-0.25, -1.6])
  for (const era of split) {
    for (const cell of cellsOf(era, 'lagoon')) assert.equal(depth(era, cell), whole.has(cell.id) ? -1.6 : -0.25, cell.id)
    for (const cell of cellsOf(era, 'lagoon-channels')) {
      assert.equal(depth(era, cell), -1.6, cell.id)
      assert.deepEqual(cell.classes, ['channel', 'channel', 'channel'], cell.id)
    }
  }
})

test('each basin patch keeps its id and label, its channels take its number, and no salt marsh is added', () => {
  for (const era of split) {
    const flats = cellsOf(era, 'lagoon'), channels = cellsOf(era, 'lagoon-channels')
    assert.deepEqual(flats.map(({ id }) => id), patches.map(n => `${era}-lagoon-${n}`))
    assert.ok(flats.every(({ label }) => label.en === 'Lagoon basin' && label.it === 'Bacino lagunare'))
    assert.deepEqual(channels.map(({ id }) => id),
      patches.filter(n => !whole.has(`${era}-lagoon-${n}`) && !flatsOnly.has(`${era}-lagoon-${n}`)).map(n => `${era}-lagoon-channels-${n}`))
    assert.ok(channels.every(({ label, sourceIds }) => /inferred from the 2002 survey/.test(label.en) && sourceIds.includes('bathymetry2002')))
    assert.equal(cellsOf(era, 'lagoon-marshes').length, 0)
  }
})

test('the split basin leaves no gap, overlap or sliver', () => {
  const extent = areaOf([[[west, south], [east, south], [east, north], [west, north], [west, south]].map(local)])
  for (const era of split) {
    const total = model.editions[era].features.flatMap(({ geometry }) => polygonsOf(geometry)).reduce((sum, rings) => sum + areaOf(rings), 0)
    assert.ok(Math.abs(total - extent) < 1, `${era}: ${total - extent} m²`)
    for (const { id, geometry } of [...cellsOf(era, 'lagoon'), ...cellsOf(era, 'lagoon-channels')]) {
      for (const rings of polygonsOf(geometry)) {
        // This small patch between the Giudecca channel and the Rivoalto flats predates the split.
        if (id === '1500-lagoon-3') {
          assert.equal(geometry.type, 'Polygon')
          assert.equal(Math.round(areaOf(rings)), 169)
          continue
        }
        // Somewhere in the piece a circle fits, 18 m across less the step of the search.
        const edges = edgesOf(rings), xs = rings[0].map(([x]) => x), ys = rings[0].map(([, y]) => y)
        const [x0, y0, x1, y1] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
        let fits = false
        for (let i = 1; i < 60 && !fits; i++) for (let j = 1; j < 60 && !fits; j++) {
          const point = [x0 + (x1 - x0) * i / 60, y0 + (y1 - y0) * j / 60]
          fits = inside(point, edges) && edges.every(edge => distance(point, edge) >= 8)
        }
        assert.ok(fits, `${id} has a sliver at ${rings[0][0]}`)
      }
    }
  }
})

test('inside the basin the channels are the 2002 mask and the flats the rest, each point in one cell', () => {
  const channelEdges = edgesOf(polygonsOf(mask.channels).flat())
  const [width, height] = local([east, north])
  for (const era of split) {
    const cells = [...cellsOf(era, 'lagoon'), ...cellsOf(era, 'lagoon-channels')]
      .filter(({ id }) => !whole.has(id)).map(({ zone, geometry }) => ({ zone, edges: edgesOf(polygonsOf(geometry).flat()) }))
    const counts = { lagoon: 0, 'lagoon-channels': 0 }
    let moved = 0
    for (let x = 75; x < width; x += 150) for (let y = 75; y < height; y += 150) {
      const owners = cells.filter(({ edges }) => inside([x, y], edges))
      assert.ok(owners.length <= 1, `${era} ${x}, ${y}`)
      if (!owners.length) continue
      counts[owners[0].zone]++
      if (inside([x, y], channelEdges) !== (owners[0].zone === 'lagoon-channels')) moved++
    }
    assert.ok(counts.lagoon > 2000 && counts['lagoon-channels'] > 200, JSON.stringify(counts))
    // Only the narrow strips that joined the class beside them differ from the mask.
    assert.ok(moved <= 3, `${era}: ${moved} points`)
  }
})

test('the reader grades the undated channel template D in all three editions and explains it', () => {
  for (const era of split) {
    const { features } = earlyLandscape(era, 'working')
    const channels = features.filter(({ properties }) => properties.zone === 'lagoon-channels')
    assert.ok(channels.length)
    for (const { id, properties: { grades, note } } of channels) {
      assert.deepEqual(grades, { position: 'D', footprint: 'D', height: 'D', roof: 'N', appearance: 'D', date: 'D' }, id)
      assert.ok(note?.en && note.it, id)
    }
    for (const { id, properties } of features.filter(({ properties }) => properties.zone === 'lagoon')) {
      assert.equal(properties.grades.footprint, 'D', id)
      assert.equal(properties.grades.height, 'D', id)
    }
  }
})
