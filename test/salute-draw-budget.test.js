import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Color } from 'three'
import { salute } from '../src/landmark-churches.js'
import { finishLandmarkMesh } from '../src/engraving.js'
import { grandCanalMouthSurfaceColour } from '../src/grand-canal-mouth.js'

test('Salute batches painted surfaces without losing colours, lighting or geometry', () => {
  for (const overview of [false, true]) {
    const painted = salute(overview, true)
    const ordinary = salute(overview, false)
    assert.equal(painted.children.length, ordinary.children.length)
    assert.ok(painted.children.length <= 7)
    const seen = new Set()
    for (const mesh of painted.children) {
      const original = ordinary.children.find(part => part.material.name === mesh.material.name)
      const positions = geometry => {
        const p = geometry.getAttribute('position')
        return Array.from({ length: p.count / 3 }, (_, i) =>
          Array.from(p.array.slice(i * 9, i * 9 + 9)).join(',')).sort()
      }
      assert.deepEqual(positions(mesh.geometry), positions(original.geometry))
      assert.equal(mesh.geometry.groups.length, 0)
      finishLandmarkMesh(mesh, 'c1729', 'santa-maria-della-salute', undefined)
      finishLandmarkMesh(original, 'c1729', 'santa-maria-della-salute', undefined)
      assert.equal(mesh.material.roughness, original.material.roughness)
      assert.equal(mesh.material.metalness, original.material.metalness)
      for (const { surface, start, count } of mesh.geometry.userData.surfaceRanges ?? []) {
        const expected = surface ? new Color(grandCanalMouthSurfaceColour('c1729', 'santa-maria-della-salute', surface)) : original.material.color
        if (surface) seen.add(surface)
        const colours = mesh.geometry.getAttribute('color')
        for (let i = start; i < start + count; i++) {
          assert.ok(Math.abs(colours.getX(i) - expected.r) < 1e-7)
          assert.ok(Math.abs(colours.getY(i) - expected.g) < 1e-7)
          assert.ok(Math.abs(colours.getZ(i) - expected.b) < 1e-7)
        }
      }
      finishLandmarkMesh(mesh, 'c1729', 'santa-maria-della-salute', () => 'B')
      assert.equal(mesh.material.vertexColors, false)
    }
    assert.deepEqual([...seen].sort(), ['entrance-pediment', 'principal-dome-shell', 'principal-drum-wall', 'secondary-dome-shell'])
  }
})
