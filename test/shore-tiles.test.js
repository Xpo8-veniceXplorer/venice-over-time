import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { datedGround, shoreLines } from '../scripts/shore-tiles.mjs'

const extent = 4096
const square = (/** @type {number} */ west, /** @type {number} */ north, /** @type {number} */ east, /** @type {number} */ south) =>
  [[{ x: west, y: north }, { x: east, y: north }, { x: east, y: south }, { x: west, y: south }, { x: west, y: north }]]
const points = (/** @type {number[][][]} */ lines) => lines.flat()

test('a dated surface moves the kerb to its own edge', () => {
  const water = [square(1000, 1000, 3000, 3000)]
  const lines = shoreLines(water, [{ rings: square(2000, 900, 3100, 3100), box: [2000, 900, 3100, 3100], water: false }])
  // The dated land covers the east half, so its west edge becomes the shore.
  assert.ok(points(lines).some(([x, y]) => x === 2000 && y > 1000 && y < 3000))
  assert.ok(points(lines).every(([x]) => x <= 2000))
  // A dated canal through land gains kerbs on both banks.
  const canal = shoreLines([], [{ rings: square(1000, 2000, 3000, 2100), box: [1000, 2000, 3000, 2100], water: true }])
  for (const bank of [2000, 2100]) assert.ok(points(canal).some(([, y]) => y === bank), String(bank))
})

test('every kerb keeps the water on its right whatever the ring winding', () => {
  const water = [square(1000, 1000, 3000, 3000)]
  const land = square(2000, 900, 3100, 3100)
  const wet = (/** @type {number} */ x, /** @type {number} */ y) => x > 1000 && x < 2000 && y > 1000 && y < 3000
  for (const rings of [land, land.map(ring => [...ring].reverse())]) {
    const lines = shoreLines(water, [{ rings, box: [2000, 900, 3100, 3100], water: false }])
    assert.ok(lines.length)
    for (const line of lines) {
      for (let i = 0; i + 1 < line.length; i++) {
        const [[ax, ay], [bx, by]] = [line[i], line[i + 1]]
        const length = Math.hypot(bx - ax, by - ay)
        // Right of a→b with y pointing down.
        const [nx, ny] = [(ay - by) / length, (bx - ax) / length]
        const [mx, my] = [(ax + bx) / 2, (ay + by) / 2]
        assert.equal(wet(mx + nx * 3, my + ny * 3), true, JSON.stringify(line))
        assert.equal(wet(mx - nx * 3, my - ny * 3), false, JSON.stringify(line))
      }
    }
  }
})

test('a bank meets the dated edge that ends it', () => {
  // The dated land edge falls inside a 48-unit piece of the north bank.
  const lines = shoreLines([square(1000, 1000, 3000, 3000)], [{ rings: square(1976, 900, 3100, 3100), box: [1976, 900, 3100, 3100], water: false }])
  const north = points(lines).filter(([, y]) => y === 1000).map(([x]) => x)
  const edge = points(lines).filter(([x]) => x === 1976).map(([, y]) => y)
  assert.ok(Math.max(...north) >= 1974, String(Math.max(...north)))
  assert.ok(Math.min(...edge) <= 1002, String(Math.min(...edge)))
})

test('a bank drawn twice keeps the part only one ring draws', () => {
  // A 2-unit base kerb sits at the middle of a 48-unit piece of the dated bank.
  const lines = shoreLines([square(1975, 1000, 1977, 1010)], [{ rings: square(1000, 1000, 3000, 3000), box: [1000, 1000, 3000, 3000], water: true }])
  const covered = new Set()
  for (const line of lines) {
    for (let i = 0; i + 1 < line.length; i++) {
      const [[ax, ay], [bx, by]] = [line[i], line[i + 1]]
      if (ay !== 1000 || by !== 1000) continue
      for (let x = Math.min(ax, bx); x < Math.max(ax, bx); x++) covered.add(x)
    }
  }
  const missing = Array.from({ length: 2000 }, (_, i) => 1000 + i).filter(x => !covered.has(x))
  assert.ok(missing.length <= 4, String(missing))
})

test('a bank that two rings trace is drawn once', () => {
  const lines = shoreLines([square(1000, 1000, 3000, 3000)], [{ rings: square(1000, 1000, 3000, 3000), box: [1000, 1000, 3000, 3000], water: true }])
  const length = lines.reduce((sum, line) => sum + line.slice(1).reduce((part, [x, y], i) => part + Math.hypot(x - line[i][0], y - line[i][1]), 0), 0)
  assert.ok(Math.abs(length - 8000) <= 8, String(length))
})

test('a shore crossing the tile edge reaches the edge', () => {
  // The east bank's last piece has its midpoint outside the tile.
  const lines = shoreLines([square(-200, 1000, extent + 30, 3000)], [])
  const east = points(lines).filter(([x]) => x === extent)
  assert.deepEqual(east.map(([, y]) => y).sort((a, b) => a - b), [1000, 3000])
  assert.ok(points(lines).every(([x, y]) => x >= 0 && x <= extent && y >= 0 && y <= extent))
})

/** @param {string} edition @param {number} x @param {number} y */
function shore(edition, x, y) {
  const layer = new VectorTile(new Pbf(readFileSync(`public/city/shore/${edition}/14/${x}/${y}.pbf`))).layers.shore
  return layer ? layer.feature(0).loadGeometry() : []
}

/** Tile coordinates of a point at z14. @param {number} lng @param {number} lat */
function tilePoint(lng, lat) {
  const n = 2 ** 14
  const tx = (lng + 180) / 360 * n
  const ty = (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * n
  return { x: Math.floor(tx), y: Math.floor(ty), px: (tx % 1) * extent, py: (ty % 1) * extent }
}

/** Distance in tile units from a point to the nearest kerb. @param {{x: number, y: number}[][]} lines */
function nearest(lines, px, py) {
  let best = Infinity
  for (const line of lines) {
    for (let i = 0; i + 1 < line.length; i++) {
      const [p, q] = [line[i], line[i + 1]]
      const length = Math.hypot(q.x - p.x, q.y - p.y) || 1
      const t = Math.max(0, Math.min(1, ((px - p.x) * (q.x - p.x) + (py - p.y) * (q.y - p.y)) / length ** 2))
      best = Math.min(best, Math.hypot(p.x + t * (q.x - p.x) - px, p.y + t * (q.y - p.y) - py))
    }
  }
  return best
}

test('the baked kerb reaches a tile edge from both sides', () => {
  // A Today kerb crossing the edge between z14 columns 8754 and 8755 (about 0.42 m per unit).
  const { x, y, px, py } = tilePoint(12.370605, 45.433801)
  const [west, east] = px > extent / 2 ? [x, x + 1] : [x - 1, x]
  const offset = px > extent / 2 ? px : px + extent
  assert.ok(nearest(shore('today', west, y), offset, py) < 3)
  assert.ok(nearest(shore('today', east, y), offset - extent, py) < 3)
})

test('the restored Rio de San Leonardo has kerbs only while it is open', () => {
  // A point on the canal's south bank, about 115 m west of its mouth.
  const { x, y, px, py } = tilePoint(12.3270, 45.44368)
  for (const [edition, open] of [['1500', true], ['c1729', true], ['1846', false], ['today', false]]) {
    assert.equal(nearest(shore(edition, x, y), px, py) < 8, open, edition)
  }
})

test('timber decks and canopies leave the shore beneath them', () => {
  const revisions = JSON.parse(readFileSync('public/city/revisions.geojson', 'utf8'))
  const overhangs = new Set(revisions.features
    .filter((/** @type {any} */ feature) => ['deck', 'canopy-projection'].includes(feature.properties.kind))
    .map((/** @type {any} */ feature) => feature.properties.id))
  assert.ok(overhangs.size >= 6)
  for (const edition of ['c1886', '1997', 'today']) {
    const ids = datedGround(edition).map(item => item.id)
    assert.ok(ids.length && ids.every(Boolean), edition)
    assert.deepEqual(ids.filter(id => overhangs.has(id)), [], edition)
  }
})
