// The loads of the early daily-life scenes: sound geometry, a size two hands can carry and an origin at the grip.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { workLoadGeometry } from '../src/early-work-loads.js'

// Width, depth and the bottom's offset from the grip, in metres, as the module documents them.
const sizes = /** @type {const} */ ({
  basket: { width: 0.55, depth: 0.39, bottom: -0.23 },
  fodder: { width: 0.54, depth: 0.3, bottom: -0.11 },
  bale: { width: 0.5, depth: 0.34, bottom: -0.15 },
})
const kinds = /** @type {(keyof typeof sizes)[]} */ (Object.keys(sizes))

/** The corners of each triangle. @param {import('three').BufferGeometry} geometry */
function triangles(geometry) {
  const { array } = geometry.getAttribute('position')
  return Array.from({ length: array.length / 9 }, (_, t) =>
    [0, 1, 2].map(corner => Array.from(array.slice(t * 9 + corner * 3, t * 9 + corner * 3 + 3))))
}

for (const kind of kinds) {
  test(`${kind}: finite positions, unit normals and colours for a small triangle budget`, () => {
    const geometry = workLoadGeometry(kind)
    const [position, normal, color] = ['position', 'normal', 'color'].map(name => geometry.getAttribute(name))
    assert.ok(position.count > 0 && position.count % 3 === 0)
    assert.ok(position.count / 3 <= 340, `${position.count / 3} triangles`)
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
    /** @type {Map<string, string>} */
    const parent = new Map()
    const root = (/** @type {string} */ key) => {
      while (parent.get(key) !== key) key = /** @type {string} */ (parent.get(key))
      return key
    }
    const keyed = triangles(workLoadGeometry(kind)).map(points => {
      const keys = points.map(point => point.map(value => Math.round(value * 1e5)).join())
      for (const key of keys) if (!parent.has(key)) parent.set(key, key)
      for (const key of keys) parent.set(root(key), root(keys[0]))
      return { points, keys }
    })
    /** @type {Map<string, number>} */
    const edges = new Map()
    /** @type {Map<string, number>} */
    const volumes = new Map()
    for (const { points: [a, b, c], keys } of keyed) {
      keys.forEach((key, i) => {
        const next = keys[(i + 1) % 3]
        const [edge, turn] = key < next ? [`${key}|${next}`, 1] : [`${next}|${key}`, -1]
        edges.set(edge, (edges.get(edge) ?? 0) + turn)
      })
      const volume = (a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2])
        + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6
      volumes.set(root(keys[0]), (volumes.get(root(keys[0])) ?? 0) + volume)
    }
    assert.ok([...edges.values()].every(turns => turns === 0), 'closed')
    for (const [part, volume] of volumes) assert.ok(volume > 0, `part at ${part} has volume ${volume}`)
  })
}

test('the basket is open: nothing covers its floor', () => {
  // Look straight down the middle: the highest surface over the centre is the floor, well below the rim.
  const heights = triangles(workLoadGeometry('basket')).filter(points => {
    const turns = points.map(([x, y], i) => {
      const [nextX, nextY] = points[(i + 1) % 3]
      return (x - 0.01) * (nextY - 0.007) - (nextX - 0.01) * (y - 0.007)
    })
    return turns.every(turn => turn > 0) || turns.every(turn => turn < 0)
  }).map(points => Math.max(...points.map(point => point[2])))
  assert.ok(heights.length >= 2)
  assert.ok(Math.max(...heights) < -0.18, `highest ${Math.max(...heights)}`)
})
