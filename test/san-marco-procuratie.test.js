import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { Box3, Raycaster, Vector3 } from 'three'
import { coverageFor, evidenceEditionIds, featureEvidence } from '../src/city-evidence.js'
import { landmarkDefinitions } from '../src/city-landmarks.js'
import { procuratie1500Id } from '../src/landmark-procuratie.js'
import { featureCard } from '../src/review-reader.js'
import { mandatoryAuditIds } from '../scripts/evidence-audit.mjs'

test('the medieval Procuratie definition and evidence match only the 1500 edition', () => {
  const entry = landmarkDefinitions('1500').find(({ id }) => id === procuratie1500Id)
  assert.ok(entry)
  assert.deepEqual(entry.coordinate, [12.338031, 45.434306])
  for (const era of ['c1200', 'c1346', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']) {
    assert.ok(!landmarkDefinitions(era).some(({ id }) => id === procuratie1500Id), era)
    assert.equal(featureEvidence(era, procuratie1500Id), undefined, era)
  }
  assert.equal(featureEvidence('1500', procuratie1500Id + '-other'), undefined)
  const { attributes } = featureEvidence('1500', procuratie1500Id)
  assert.equal(attributes.appearance.grade, 'B')
  assert.equal(attributes.height.grade, 'D')
  assert.equal(attributes.footprint.grade, 'C')
  assert.equal(attributes.roof.grade, 'C')
  for (const [locale, label] of [['en', 'north arcade and loggia'], ['it', 'portico e loggia del fronte nord']]) {
    const card = featureCard('1500', procuratie1500Id, locale, { id: procuratie1500Id })
    assert.ok(card.includes(label))
    assert.ok(card.includes('1500 / ' + procuratie1500Id))
    assert.ok(card.includes('gallerieaccademia.it/opera/processione-in-piazza-san-marco/'))
    assert.ok(card.includes('clevelandart.org/art/1949.565'))
    assert.ok(card.includes('treccani.it/enciclopedia/le-espressioni-d-arte-gli-edifici_'))
    assert.ok(card.includes('torreorologio.visitmuve.it/en/il-museo/building-and-history/'))
    assert.ok(!card.includes('<img'))
  }
})

test('the public San Marco audit requires the medieval north arcade only in 1500', () => {
  const { packets } = JSON.parse(readFileSync(new URL('../public/reviews/building-draws.json', import.meta.url), 'utf8'))
  for (const eraId of evidenceEditionIds) {
    // c. 1600 takes its draws when its review is prepared, so its mandatory list is checked directly.
    const mandatory = packets.find(packet => packet.area === 'san-marco' && packet.eraId === eraId)?.mandatory ??
      mandatoryAuditIds(eraId, 'san-marco')
    assert.equal(mandatory.includes(procuratie1500Id), eraId === '1500', eraId)
    assert.equal(coverageFor(eraId, 'san-marco').featureIds.includes(procuratie1500Id), eraId === '1500', eraId)
  }
})

test('both levels have open bays, with a crenellated cap, in both landmark detail modes', () => {
  const { build } = landmarkDefinitions('1500').find(({ id }) => id === procuratie1500Id)
  for (const overview of [true, false]) {
    const model = build(overview)
    model.updateMatrixWorld(true)
    const box = new Box3().setFromObject(model)
    assert.ok(Math.abs(box.max.z - 10.4) < 0.0001)
    assert.ok(box.max.y < 6, 'the model is a frontage with shallow recession')
    assert.ok(box.max.x - box.min.x > 160 && box.max.x - box.min.x < 162)
    function hitsFront(x, z) {
      const ray = new Raycaster(new Vector3(x, -10, z), new Vector3(0, 1, 0), 0, 11)
      return ray.intersectObject(model).length > 0
    }
    const groundBay = 160 / 68
    const upperBay = 160 / 136
    assert.ok(!hitsFront(groundBay, 2), 'open ground bay')
    assert.ok(hitsFront(0.08, 2), 'ground pier')
    assert.ok(hitsFront(groundBay, 5.05), 'ground arch spandrel')
    assert.ok(!hitsFront(upperBay, 7.7), 'first upper bay')
    assert.ok(!hitsFront(3 * upperBay, 7.7), 'paired upper bay')
    assert.ok(hitsFront(0.08, 7.7), 'slender upper support')
    assert.ok(hitsFront(upperBay + 0.08, 10), 'merlon')
    assert.ok(!hitsFront(0.08, 10), 'gap between merlons')
  }
})
