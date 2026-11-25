import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Raycaster, Vector3 } from 'three'
import { landmarkDefinitions } from '../src/city-landmarks.js'
import { evidenceEditionIds, featureEvidence } from '../src/city-evidence.js'
import { featureCard } from '../src/review-reader.js'

const id = 'railway-1846'

test('the ordinary 1846 railway model carries tracks over open masonry and timber spans', () => {
  for (const edition of evidenceEditionIds) {
    assert.equal(landmarkDefinitions(edition).some(site => site.id === id), edition === '1846', edition)
  }
  const { build } = landmarkDefinitions('1846').find(site => site.id === id)
  for (const overview of [false, true]) {
    const mesh = build(overview)
    const across = (x, z) => new Raycaster(new Vector3(x, -20, z), new Vector3(0, 1, 0)).intersectObject(mesh)
    assert.deepEqual(across(0, 2.5), [])
    assert.match(across(0, 3.45)[0].object.material.name, /wood$/)
    const rail = new Raycaster(new Vector3(0, 1.7 + 0.72, 10), new Vector3(0, 0, -1)).intersectObject(mesh)[0]
    assert.match(rail.object.material.name, /iron$/)
    assert.deepEqual(across(-43, 2.5), [])
    assert.match(across(-43, 3.1)[0].object.material.name, /brick$/)
    assert.match(across(-49, 0.7)[0].object.material.name, /trim$/)
    assert.match(across(-43, 4.0)[0].object.material.name, /trim$/)
  }
})

test('the 1846 feature card cites both languages and distinguishes the three bridge phases', () => {
  const record = featureEvidence('1846', id)
  const old = featureEvidence('c1863', id)
  assert.equal(record.attributes.appearance.grade, 'B')
  assert.equal(record.attributes.position.grade, 'C')
  assert.ok(!old.sourceIds.includes('novi-1846-railway-materials'))
  for (const [lang, details] of [['en', /larch deck over a 10 m boat passage/], ['it', /impalcato in larice sopra un passaggio navigabile di 10 m/]]) {
    const card = featureCard('1846', id, lang)
    assert.match(card, details)
    assert.match(card, /1933/)
    assert.match(card, /(?:1970s|anni Settanta)/)
    assert.match(card, /polioramapittore10unse\/page\/n298/)
    assert.match(card, /sim_illustrated-london-news_1846-01-31_8_196/)
  }
})
