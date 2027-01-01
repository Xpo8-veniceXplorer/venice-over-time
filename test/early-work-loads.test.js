// The loads of the early daily-life scenes: sound geometry, a size two hands can carry and an origin at the grip.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { workLoadGeometry } from '../src/early-work-loads.js'

// Width, depth and the bottom's offset from the grip, in metres, as the module documents them, and the most triangles.
const sizes = /** @type {const} */ ({
  basket: { width: 0.55, depth: 0.39, bottom: -0.23, budget: 340 },
  fodder: { width: 0.54, depth: 0.3, bottom: -0.11, budget: 340 },
  bale: { width: 0.5, depth: 0.34, bottom: -0.15, budget: 340 },
  fish: { width: 0.55, depth: 0.39, bottom: -0.23, budget: 520 },
  stone: { width: 0.5, depth: 0.11, bottom: -0.146, budget: 32 },
})
const kinds = /** @type {(keyof typeof sizes)[]} */ (Object.keys(sizes))

/** The corners of each triangle. @param {import('three').BufferGeometry} geometry */
function triangles(geometry) {
  const { array } = geometry.getAttribute('position')
  return Array.from({ length: array.length / 9 }, (_, t) =>
    [0, 1, 2].map(corner => Array.from(array.slice(t * 9 + corner * 3, t * 9 + corner * 3 + 3))))
}

/** Connected components of the mesh, grouped by shared corners. @param {number[][][]} faces */
function parts(faces) {
  /** @type {Map<string, string>} */
  const parent = new Map()
  const root = (/** @type {string} */ key) => {
    while (parent.get(key) !== key) key = /** @type {string} */ (parent.get(key))
    return key
  }
  const keyed = faces.map(points => {
    const keys = points.map(point => point.map(value => Math.round(value * 1e5)).join())
    for (const key of keys) if (!parent.has(key)) parent.set(key, key)
    for (const key of keys) parent.set(root(key), root(keys[0]))
    return { points, keys }
  })
  return Map.groupBy(keyed, ({ keys }) => root(keys[0]))
}

for (const kind of kinds) {
  test(`${kind}: finite positions, unit normals and colours for a small triangle budget`, () => {
    const geometry = workLoadGeometry(kind)
    const [position, normal, color] = ['position', 'normal', 'color'].map(name => geometry.getAttribute(name))
    assert.ok(position.count > 0 && position.count % 3 === 0)
    assert.ok(position.count / 3 <= sizes[kind].budget, `${position.count / 3} triangles`)
    for (const attribute of [normal, color]) assert.equal(attribute.count, position.count)
    for (const attribute of [position, normal, color]) assert.ok(attribute.array.every(Number.isFinite))
    for (let i = 0; i < normal.count; i++) {
      assert.ok(Math.abs(Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i)) - 1) < 1e-3, `normal ${i}`)
    }
    assert.ok(color.array.every(value => value >= 0 && value <= 1))
  })

  test(`${kind}: centred on the grip at its documented size`, () => {
    const box = workLoadGeometry(kind).boundingBox
    assert.ok(box)
    const { min, max } = box
    const { width, depth, bottom } = sizes[kind]
    assert.ok(Math.abs(min.x + max.x) < 1e-3 && Math.abs(min.y + max.y) < 1e-3, 'centred')
    assert.ok(Math.abs(max.x - min.x - width) < 0.01, `width ${max.x - min.x}`)
    assert.ok(Math.abs(max.y - min.y - depth) < 0.01, `depth ${max.y - min.y}`)
    assert.ok(Math.abs(min.z - bottom) < 0.005, `bottom ${min.z}`)
    assert.ok(max.z > 0 && max.z < 0.2, `top ${max.z}`)
  })

  // The figures are drawn front faces only, so a part left open or wound inwards would show a hole.
  test(`${kind}: every part is closed and faces outwards`, () => {
    for (const [part, faces] of parts(triangles(workLoadGeometry(kind)))) {
      const edges = new Map()
      let volume = 0
      for (const { points: [a, b, c], keys } of faces) {
        keys.forEach((key, i) => {
          const next = keys[(i + 1) % 3]
          const [edge, turn] = key < next ? [`${key}|${next}`, 1] : [`${next}|${key}`, -1]
          edges.set(edge, (edges.get(edge) ?? 0) + turn)
        })
        volume += (a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2])
          + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6
      }
      assert.ok([...edges.values()].every(turns => turns === 0), 'closed')
      assert.ok(volume > 0, `part at ${part} has volume ${volume}`)
    }
  })
}

test('the basket is open: nothing covers its floor', () => {
  // Look straight down the middle: the highest surface over the centre is the floor, well below the rim.
  const floor = heightAt(triangles(workLoadGeometry('basket')), 0.01, 0.007)
  assert.ok(floor > -0.23 && floor < -0.18, `floor at ${floor}`)
})

// Each fish is a closed body. Find the layers by height, independent of the triangle count.
const contents = triangles(workLoadGeometry('fish')).slice(triangles(workLoadGeometry('basket')).length)
const bottomOf = faces => Math.min(...faces.flat().map(point => point[2]))
const [mound, ...fish] = [...parts(contents).values()].map(group => group.map(face => face.points))
  .sort((a, b) => bottomOf(a) - bottomOf(b))

/** The height of the highest surface of some triangles over a point, or -Infinity past their edge.
 * @param {number[][][]} faces @param {number} x @param {number} y */
function heightAt(faces, x, y) {
  return Math.max(...faces.map(([a, b, c]) => {
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
    if (Math.abs(area) < 1e-9) return -Infinity
    const s = ((x - a[0]) * (c[1] - a[1]) - (y - a[1]) * (c[0] - a[0])) / area
    const t = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / area
    return s < 0 || t < 0 || s + t > 1 ? -Infinity : a[2] + s * (b[2] - a[2]) + t * (c[2] - a[2])
  }))
}

test('fish: the empty basket exactly, with the fish added and its extents kept', () => {
  const [basket, filled] = [workLoadGeometry('basket'), workLoadGeometry('fish')]
  for (const name of ['position', 'normal', 'color']) {
    const { array } = basket.getAttribute(name)
    assert.deepEqual(filled.getAttribute(name).array.slice(0, array.length), array, name)
  }
  assert.ok(filled.getAttribute('position').count > basket.getAttribute('position').count)
  const [empty, full] = [basket.boundingBox, filled.boundingBox]
  assert.ok(empty && full)
  assert.deepEqual([full.min.x, full.max.x, full.min.y, full.max.y, full.min.z],
    [empty.min.x, empty.max.x, empty.min.y, empty.max.y, empty.min.z])
  assert.ok(full.max.z > empty.max.z + 0.02, `top ${full.max.z}`)
})

test('fish: the heap stays inside the wall and clear of the hands', () => {
  // The inner wall runs straight from the floor to the rim. Its 14 flat sides cut in from the ellipse by up to 2.5%.
  for (const [x, y, z] of contents.flat()) {
    const up = Math.min((z + 0.212) / 0.157, 1)
    assert.ok(up > 0, `under the floor at ${z}`)
    const reach = Math.hypot(x / (0.155 + 0.09 * up), y / (0.115 + 0.075 * up))
    assert.ok(reach < Math.cos(Math.PI / 14), `through the wall at ${x}, ${y}, ${z}`)
  }
  // A palm is an 8 cm cube about the bar at 0.26.
  for (const [x] of fish.flat(2)) assert.ok(Math.abs(x) < 0.17, `fish at ${x}`)
})

test('fish: each one rests on what lies beneath, and the heap shows above the rim', () => {
  assert.equal(fish.length, 7)
  fish.forEach((one, i) => {
    const points = one.flat()
    const bottom = bottomOf(one)
    const below = [mound, ...fish.filter(other => bottomOf(other) < bottom)].flat()
    const [x0, x1, y0, y1] = [0, 1].flatMap(k => [Math.min(...points.map(p => p[k])), Math.max(...points.map(p => p[k]))])
    // Every half centimetre under the fish, how far its support rises past its flat underside, and where they touch.
    let sink = -Infinity
    /** @type {number[][]} */
    const under = []
    /** @type {number[][]} */
    const touching = []
    for (let x = x0; x <= x1; x += 0.005) {
      for (let y = y0; y <= y1; y += 0.005) {
        if (heightAt(one, x, y) <= bottom) continue
        const rise = heightAt(below, x, y) - bottom
        sink = Math.max(sink, rise)
        under.push([x, y])
        if (rise >= 0) touching.push([x, y])
      }
    }
    // It touches, and sinks in by less than half its thickness.
    assert.ok(sink >= 0 && sink < 0.015, `fish ${i} sinks ${sink} into its support`)
    // It would not tip: seen from its middle, the points of contact leave no gap of half a turn.
    const [midX, midY] = [0, 1].map(k => under.reduce((sum, point) => sum + point[k], 0) / under.length)
    const bearings = touching.map(([x, y]) => Math.atan2(y - midY, x - midX)).sort((a, b) => a - b)
    const gaps = bearings.map((bearing, j) => (bearings[j + 1] ?? bearings[0] + Math.PI * 2) - bearing)
    assert.ok(Math.max(...gaps) < Math.PI, `fish ${i} would tip`)
  })
  const rim = -0.044
  for (const one of fish) assert.ok(Math.max(...one.flat().map(point => point[2])) > rim + 0.02)
})

test('fish: the fish are cool greys, unlike the basket', () => {
  const start = workLoadGeometry('basket').getAttribute('color').count
  const color = workLoadGeometry('fish').getAttribute('color')
  for (let i = 0; i < color.count; i++) {
    const [red, blue] = [color.getX(i), color.getZ(i)]
    assert.ok(i < start ? red > blue : blue >= red, `vertex ${i}`)
  }
})
