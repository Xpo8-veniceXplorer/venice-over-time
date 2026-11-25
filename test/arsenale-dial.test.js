import assert from 'node:assert/strict'
import test from 'node:test'
import { Raycaster, Vector3 } from 'three'
import { evidenceEditionIds, evidenceSources, featureEvidence } from '../src/city-evidence.js'
import { landmarkDefinitions } from '../src/city-landmarks.js'
import { featureCard } from '../src/review-reader.js'

const landmark = eraId => landmarkDefinitions(eraId).find(({ id }) => id === 'arsenale')

function face(model, x, z, side = -1) {
  const hits = new Raycaster(new Vector3(x, side * 8, z), new Vector3(0, -side, 0)).intersectObject(model)
  return hits[0]?.object.material.name
}

test('the c. 1886 detail puts the dial within the west tower campo face', () => {
  const { build } = landmark('c1886')
  const detail = build(false)
  assert.equal(face(detail, -10, 12.6), 'landmark-trim')
  assert.equal(face(detail, -8.9, 12.6), 'landmark-trim')
  assert.equal(face(detail, -8.9, 13.7), 'landmark-brick', 'outside the round edge')
  assert.equal(face(detail, -10, 10.65), 'landmark-brick', 'replaces the former front panel')
  assert.equal(face(detail, -10, 12.6, 1), 'landmark-brick', 'opposite face')
  assert.equal(face(detail, -10, 10.65, 1), 'landmark-ink', 'opposite panel')
  assert.equal(face(detail, 10, 9.15), 'landmark-ink', 'east tower panel')
  assert.equal(face(build(true), -10, 12.6), 'landmark-brick', 'overview omits small trim')

  for (const eraId of evidenceEditionIds.filter(id => id !== 'c1886')) {
    const model = landmark(eraId).build(false)
    assert.equal(face(model, -10, 12.6), 'landmark-brick', eraId)
    assert.equal(face(model, -10, 10.65), eraId === '1913' ? 'landmark-iron' : 'landmark-ink', eraId)
  }
})

test('the Arsenale card grades and sources only the c. 1886 dial observation', () => {
  const { arsenaleDial: dial, attributes } = featureEvidence('c1886', 'arsenale')
  assert.equal(dial.grade, 'B')
  assert.equal(attributes.appearance.grade, 'C')
  assert.deepEqual(dial.sourceIds, ['arsenale-ponti', 'arsenale-naya', 'arsenale-photochrom'])

  for (const [locale, grade, limits] of [
    ['en', 'B · Depicted', /schematic.*hands, mechanism and installation date remain unresolved/],
    ['it', 'B · Raffigurato', /schematiche.*lancette, il meccanismo e la data di installazione/],
  ]) {
    const card = featureCard('c1886', 'arsenale', locale, { id: 'arsenale' })
    const section = card.match(/<details data-arsenale-dial-evidence open>[\s\S]+?<\/details>/)?.[0]
    assert.ok(section?.includes(grade), locale)
    assert.ok(section.includes(dial.title[locale]))
    assert.match(section, limits)
    for (const id of dial.sourceIds) assert.ok(section.includes(evidenceSources[id].url), id)
    for (const eraId of evidenceEditionIds.filter(id => id !== 'c1886')) {
      assert.ok(!featureCard(eraId, 'arsenale', locale).includes('data-arsenale-dial-evidence'), eraId)
    }
  }
})
