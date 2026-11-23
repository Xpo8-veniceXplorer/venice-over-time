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
    assert.deepEqual(modern.map(key).sort(), historical.map(key).sort())
    const priorRoles = new Map(historical.map(row => [key(row), row.role]))
    const reassigned = modern.filter(row =>
      row.role === 'landmark-roof' && row.role !== priorRoles.get(key(row)))
    assert.equal(reassigned.length, 8)
    assert.ok(reassigned.every(row => row.role === 'landmark-roof' &&
      priorRoles.get(key(row)) === 'landmark-trim' && row.up > 0.5))
    const crestEnds = modern.filter(row => row.vertices.every(([x, , z]) =>
      Math.abs(x) <= 3.625 && z >= 13.469) && Math.abs(row.up) < 1e-6)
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
    const retainedTrim = new Set(modern.filter(row => row.role === 'landmark-trim')
      .map(row => JSON.stringify(row.vertices)))
    assert.ok(historical.filter(row => row.role === 'landmark-trim' && row.up <= 0)
      .every(row => retainedTrim.has(JSON.stringify(row.vertices))))
  }
})
