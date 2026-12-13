import assert from 'node:assert/strict'
import test from 'node:test'
import { quayDepth } from '../src/ground-relief.js'
import { landmarkDefinitions } from '../src/city-landmarks.js'

function triangles(edition, overview) {
  const bridge = landmarkDefinitions(edition).find(({ id }) => id === 'ponte-di-rialto')
  const model = bridge.build(overview)
  const rows = []
  for (const { geometry, material } of model.children) {
    const position = geometry.getAttribute('position')
    const normal = geometry.getAttribute('normal')
    for (let i = 0; i < position.count; i += 3) {
      const vertices = Array.from({ length: 3 }, (_, offset) =>
        [position.getX(i + offset), position.getY(i + offset), position.getZ(i + offset)])
      rows.push({ role: material.name, vertices, up: normal.getZ(i) })
    }
  }
  return rows
}

test('Today separates Rialto crest roof slopes from the stone gable ends without changing geometry', () => {
  for (const overview of [false, true]) {
    const historical = triangles('c1729', overview)
    const modern = triangles('today', overview)
    // Compare the crest relative to the water in each model.
    for (const row of modern) for (const point of row.vertices) point[2] += quayDepth
    const key = ({ vertices }) => JSON.stringify(vertices.map(p => p.map(v => v.toFixed(4))))
    const crest = row => row.vertices.every(([, , z]) => z >= 16.64)
    assert.deepEqual(modern.filter(crest).map(key).sort(), historical.filter(crest).map(key).sort())
    const priorRoles = new Map(historical.map(row => [key(row), row.role]))
    const reassigned = modern.filter(crest).filter(row =>
      row.role === 'landmark-roof' && row.role !== priorRoles.get(key(row)))
    assert.equal(reassigned.length, 8)
    assert.ok(reassigned.every(row => row.role === 'landmark-roof' &&
      priorRoles.get(key(row)) === 'landmark-trim' && row.up > 0.5))
    const crestEnds = modern.filter(row => row.vertices.every(([x, , z]) =>
      Math.abs(x) <= 3.625 && z >= 16.649) && Math.abs(row.up) < 1e-6)
    assert.equal(crestEnds.length, 4)
    assert.ok(crestEnds.every(row => row.role === 'landmark-trim'))
    assert.ok(triangles('1500', overview).every(row => row.role === 'landmark-wood' || row.role === 'landmark-roof'))
  }
})

test('the 24 modern shops have ridges along their rows and stepped eaves', () => {
  for (const overview of [false, true]) {
    const slopes = triangles('today', overview).filter(row => row.role === 'landmark-roof' && row.up > 0.5 &&
      row.vertices.every(([x]) => Math.abs(x) > 3.4))
    assert.equal(slopes.length, 24 * 4)
    for (const row of [-1, 1]) for (const side of [-1, 1]) {
      const roofs = slopes.filter(({ vertices: [[x, y]] }) => Math.sign(y) === row && Math.sign(x) === side)
      const heights = []
      for (let i = 0; i < 6; i++) {
        const start = 3.415 + 3.25 * i
        const faces = roofs.filter(({ vertices }) => vertices.every(([x]) => x * side >= start - 0.001 && x * side <= start + 3.251))
        assert.equal(faces.length, 4)
        const ridge = faces.flatMap(face => face.vertices).filter(([, y]) => Math.abs(y * row - 5.73) < 0.001)
        assert.equal(new Set(ridge.map(([x]) => x)).size, 2)
        assert.equal(new Set(ridge.map(([, , z]) => z)).size, 1)
        heights.push(ridge[0][2])
      }
      assert.ok(heights.every((z, i) => !i || z < heights[i - 1]))
    }
  }
})

test('Today colors Rialto stair tops charcoal and keeps the step faces pale', () => {
  for (const overview of [false, true]) {
    const historical = triangles('c1729', overview)
    const modern = triangles('today', overview)
    assert.ok(historical.every(row => row.role !== 'landmark-tread'))
    const treads = modern.filter(row => row.role === 'landmark-tread')
    assert.equal(treads.length, 2 * 2 * 52)
    assert.ok(treads.every(row => row.up === 1))
    const deck = modern.filter(row => row.role === 'landmark-stone' && row.up > 0.8 &&
      row.vertices.some(([, y]) => y === -11.875) && row.vertices.some(([, y]) => y === 11.875))
    const risers = modern.filter(row => row.role === 'landmark-trim' &&
      row.vertices.every(([x, y]) => x === row.vertices[0][0] && Math.abs(y) === 11.625))
    assert.equal(risers.length, 4 * 104)
    assert.ok(deck.length > 0)
    for (const { vertices } of treads) {
      const xs = vertices.map(([x]) => x)
      const top = vertices[0][2]
      const riser = risers.find(face => face.vertices.every(([x]) => x === Math.max(...xs)) &&
        Math.max(...face.vertices.map(v => v[2])) === top)
      assert.ok(riser)
      const bottom = Math.min(...riser.vertices.map(v => v[2]))
      for (const face of deck) {
        const [start, , end] = [...face.vertices].sort((a, b) => a[0] - b[0])
        const left = Math.max(start[0], Math.min(...xs))
        const right = Math.min(end[0], Math.max(...xs))
        if (left > right) continue
        for (const x of [left, right]) {
          const z = start[2] + (end[2] - start[2]) * (x - start[0]) / (end[0] - start[0])
          assert.ok(bottom < z && z < top, `Deck must sit inside the pavement at x=${x}`)
        }
      }
    }
  }
})
