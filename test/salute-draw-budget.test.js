import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Color, Raycaster, Vector3 } from 'three'
import { landmarkDefinitions } from '../src/city-landmarks.js'
import { evidenceSources, featureEvidence } from '../src/city-evidence.js'
import { salute } from '../src/landmark-churches.js'
import { finishLandmarkMesh } from '../src/engraving.js'
import { grandCanalMouthSurfaceColour } from '../src/grand-canal-mouth.js'
import { reconstructionNotes } from '../src/reconstruction-notes.js'

const saluteId = 'santa-maria-della-salute'

function drumHit(model, angle, offset, z) {
  const radial = new Vector3(Math.cos(angle), Math.sin(angle), 0)
  const tangent = new Vector3(-radial.y, radial.x, 0)
  const origin = new Vector3(0, 12, z).addScaledVector(radial, 14).addScaledVector(tangent, offset)
  return new Raycaster(origin, radial.negate()).intersectObject(model)[0]
}

function facesOutsideDrum(model) {
  return Object.fromEntries(model.children.map(mesh => {
    const { array } = mesh.geometry.getAttribute('position')
    const faces = []
    for (let i = 0; i < array.length; i += 9) {
      const inDrum = [i, i + 3, i + 6].every(j =>
        Math.hypot(array[j], array[j + 1] - 12) < 13.7 && array[j + 2] >= 23.29 && array[j + 2] <= 32.56)
      if (!inDrum) faces.push(...array.slice(i, i + 9))
    }
    return [mesh.material.name, faces]
  }))
}

test('1913 Salute has sixteen recessed round heads, paired between eight buttresses at both detail levels', () => {
  const definition = era => landmarkDefinitions(era).find(site => site.id === saluteId)
  for (const overview of [false, true]) {
    const model = definition('1913').build(overview)
    const earlier = definition('c1886').build(overview)
    const later = definition('1997').build(overview)
    for (let i = 0; i < 16; i++) {
      const angle = (2 * i + 1) * Math.PI / 16
      const opening = drumHit(model, angle, 0.1, 27)
      assert.equal(opening.object.material.name, 'landmark-ink')
      assert.ok(opening.distance > 1.4)
      assert.equal(drumHit(model, angle, 0.1, 31.15).object.material.name, 'landmark-ink')
      assert.equal(drumHit(model, angle, 0.9, 31.15).object.material.name, 'landmark-stone')
      assert.equal(drumHit(model, angle, 0.1, 31.5).object.material.name, 'landmark-stone')
      assert.equal(drumHit(model, angle, 0.1, 23.8).object.material.name, 'landmark-stone')
      assert.notEqual(drumHit(model, angle - Math.PI / 16, 0.04, 27).object.material.name, 'landmark-ink')
      assert.notEqual(drumHit(earlier, angle, 0.1, 27).object.material.name, 'landmark-ink')
      assert.notEqual(drumHit(later, angle, 0.1, 27).object.material.name, 'landmark-ink')
    }
    assert.deepEqual(definition('1913').coordinate, definition('c1886').coordinate)
    assert.equal(definition('1913').bearing, definition('c1886').bearing)
    assert.deepEqual(new Box3().setFromObject(model), new Box3().setFromObject(earlier))
    assert.deepEqual(facesOutsideDrum(model), facesOutsideDrum(earlier))
  }
})

test('Salute cites the guide and photo only for the 1913 drum while retaining the section and dated events', () => {
  const record = featureEvidence('1913', saluteId)
  const previous = featureEvidence('c1886', saluteId)
  const next = featureEvidence('1997', saluteId)
  const sources = ['salute-baedeker-1913', 'salute-photochrom-2001701070']
  assert.equal(record.attributes.appearance.grade, 'B')
  assert.deepEqual(record.attributes.appearance.sourceIds, sources)
  assert.equal(evidenceSources[sources[0]].record, 'p. 408')
  assert.equal(evidenceSources[sources[1]].depiction.en, 'c. 1890–1900')
  assert.ok(record.sourceIds.includes('salute-diedo-section'))
  assert.deepEqual(record.events, previous.events)
  assert.deepEqual(record.events, next.events)
  assert.deepEqual(record.attributes.date, previous.attributes.date)
  assert.deepEqual(record.attributes.date, next.attributes.date)
  for (const era of ['c1886', '1997']) {
    assert.ok(sources.every(id => !featureEvidence(era, saluteId).sourceIds.includes(id)))
    assert.doesNotMatch(reconstructionNotes(era, saluteId, 'en').place, /sixteen/)
  }
  assert.match(reconstructionNotes('1913', saluteId, 'en').place, /sixteen round-headed.*recess depth\. Glazing/)
  assert.match(reconstructionNotes('1913', saluteId, 'it').place, /sedici finestre a tutto sesto.*imbotti schematiche.*le vetrate/)
})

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
