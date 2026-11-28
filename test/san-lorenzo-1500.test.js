import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Box3, Raycaster, Vector3 } from 'three'
import { editions } from '../src/catalog.js'
import { featureCard } from '../src/review-reader.js'
import { sanLorenzo1500 } from '../src/san-lorenzo-evidence.js'
import { landmarkDefinitions } from '../src/city-landmarks.js'
import { coverageFor, featureEvidence } from '../src/city-evidence.js'
import draws from '../public/reviews/building-draws.json' with { type: 'json' }

const bridgeFor = era => landmarkDefinitions(era).find(({ id }) => id === sanLorenzo1500.id)

test('the San Lorenzo crossing and evidence belong to the 1500 normal scene', () => {
  const id = sanLorenzo1500.id
  assert.equal(bridgeFor('1500').id, id)
  assert.ok(coverageFor('1500', 'castello').featureIds.includes(id))
  assert.equal(featureEvidence('1500', id).attributes.date.grade, 'B')
  // An open bridge deck has no roof (docs/citywide-3d-delivery-plan.md, grade N).
  const { roof } = featureEvidence('1500', id).attributes
  assert.equal(roof.grade, 'N')
  assert.match(roof.note.en, /no roof/)
  assert.ok(roof.sourceIds.length)
  for (const packet of draws.packets) {
    assert.equal(packet.mandatory.includes(id), packet.area === 'castello' && packet.eraId === '1500')
  }
  for (const { id: edition } of editions('en')) {
    if (edition === '1500') continue
    assert.equal(bridgeFor(edition), undefined)
    assert.equal(featureCard(edition, id, 'en'), '')
    assert.equal(featureCard(edition, id, 'it'), '')
  }
  for (const [locale, title] of [['en', 'Three-arched crossing'], ['it', 'Attraversamento a tre arcate']]) {
    const card = featureCard('1500', id, locale)
    assert.ok(card.includes(title))
    assert.ok(card.includes('1500 / ' + id))
    assert.deepEqual([...card.matchAll(/<strong>([A-DN])<\/strong>/g)].map(([, grade]) => grade), ['B', 'C', 'C', 'N', 'D'])
    assert.ok(card.includes(featureEvidence('1500', id).attributes.roof.note[locale]))
    for (const { url, rights } of sanLorenzo1500.sources) {
      assert.ok(card.includes(url))
      assert.ok(card.includes(rights[locale]))
    }
  }
})

test('both bridge meshes leave three open passages through the masonry', () => {
  for (const overview of [false, true]) {
    const bridge = bridgeFor('1500').build(overview)
    const { min, max } = new Box3().setFromObject(bridge)
    assert.ok(Math.abs(min.x + 9.8) < 1e-5 && Math.abs(max.x - 9.5) < 1e-5)
    assert.equal(bridge.children.length, overview ? 2 : 4)
    const crosses = (x, z) => new Raycaster(new Vector3(x, -8, z), new Vector3(0, 1, 0))
      .intersectObject(bridge, true).length > 0
    for (const x of [-5.3, 0, 5.3]) assert.equal(crosses(x, 0.45), false)
    for (const x of [-7.8, -4, 4, 7.8]) assert.equal(crosses(x, 0.45), true)
    assert.equal(crosses(0, 2.9), true)
    const deckAt = (x, y) => new Raycaster(new Vector3(x, y, 5), new Vector3(0, 0, -1))
      .intersectObject(bridge, true)[0]?.point.z
    for (const y of [-2.5, 0, 2.5]) {
      for (const x of [-9.79, 9.49]) {
        const height = deckAt(x, y)
        assert.ok(height > 0 && height < 0.01, `landing at ${x}, ${y} meets the bank`)
      }
    }
    bridge.traverse(object => {
      if (!object.isMesh) return
      object.geometry.dispose()
      object.material.dispose()
    })
  }
})
