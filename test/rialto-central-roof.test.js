import assert from 'node:assert/strict'
import test from 'node:test'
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
    const key = ({ vertices }) => JSON.stringify(vertices)
    const crest = row => row.vertices.every(([, , z]) => z >= 16.64)
    assert.deepEqual(modern.filter(crest).map(key).sort(), historical.filter(crest).map(key).sort())
    const priorRoles = new Map(historical.map(row => [key(row), row.role]))
    const reassigned = modern.filter(row =>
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

test('Today colors Rialto stair tops charcoal and keeps the step faces pale', () => {
  for (const overview of [false, true]) {
    const historical = triangles('c1729', overview)
    const modern = triangles('today', overview)
    const priorRoles = new Map(historical.map(row => [JSON.stringify(row.vertices), row.role]))
    const treads = modern.filter(row => row.role === 'landmark-tread')
    assert.equal(treads.length, 112)
    assert.ok(treads.every(row => row.up === 1 &&
      priorRoles.get(JSON.stringify(row.vertices)) === 'landmark-trim'))
    const deck = modern.filter(row => row.role === 'landmark-stone' && row.up > 0.8 &&
      row.vertices.some(([, y]) => y === -11.875) && row.vertices.some(([, y]) => y === 11.875))
    const risers = modern.filter(row => row.role === 'landmark-trim' &&
      row.vertices.every(([x, y]) => x === row.vertices[0][0] && Math.abs(y) === 11.625))
    assert.equal(risers.length, 4 * 56)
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
