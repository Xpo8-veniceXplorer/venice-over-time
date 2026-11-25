import assert from 'node:assert/strict'
import test from 'node:test'
import { Raycaster, Vector3 } from 'three'
import { evidenceEditionIds, featureEvidence } from '../src/city-evidence.js'
import { landmarkDefinitions } from '../src/city-landmarks.js'
import { domesticFacadeFor, domesticIdsFor } from '../src/domestic-facades.js'
import { finishLandmarkMesh } from '../src/engraving.js'
import { giudeccaEarlyFrontage } from '../src/giudecca-early-frontages.js'
import { redentore } from '../src/landmark-churches.js'
import { periodAppearanceSources, periodMaterials } from '../src/period-materials.js'
import { featureCard } from '../src/review-reader.js'

const towerId = 'sant-eufemia-bell-tower'
const churchId = 'il-redentore'
const selected = (edition, id) => landmarkDefinitions(edition).find(model => model.id === id)
const front = (model, x, z) =>
  new Raycaster(new Vector3(x, 50, z), new Vector3(0, -1, 0)).intersectObject(model)[0]

function finish(model, edition, id) {
  for (const mesh of model.children) finishLandmarkMesh(mesh, edition, id, undefined)
  return model.children.find(({ material }) => material.name === 'landmark-facade')?.material
}

test('the 1500 landmark draws two blind arches and two belfry openings on the depicted face', () => {
  const definition = selected('1500', towerId)
  assert.ok(definition.checkExtrusions)
  for (const overview of [false, true]) {
    const tower = definition.build(overview)
    const facing = finish(tower, '1500', towerId)
    assert.equal(facing.color.getHexString(), '9b7966')
    assert.equal(facing.roughness, periodMaterials.masonry.roughness)

    for (const z of [9, 14.5]) {
      for (const x of [-0.76, 0.76]) assert.ok(front(tower, x, z).point.y < 1.85, 'recess')
      assert.ok(front(tower, 0, z).point.y > 2.1, 'central pier')
    }
    const back = new Raycaster(new Vector3(0, -10, 14.5), new Vector3(0, 1, 0)).intersectObject(tower)[0]
    assert.equal(back.object.material.name, 'landmark-undetermined')
  }
  assert.equal(featureEvidence('1500', towerId).attributes.appearance.grade, 'B')
  assert.equal(featureEvidence('1500', towerId).attributes.height.grade, 'D')
  assert.equal(selected('1500', churchId), undefined)
})

test('the c. 1729 Redentore draws the entrance relief and preserves the church away from the front', () => {
  for (const overview of [false, true]) {
    const church = selected('c1729', churchId).build(overview)
    const ordinary = redentore(overview)
    const facing = finish(church, 'c1729', churchId)
    finish(ordinary, 'c1729', churchId)
    assert.equal(facing.color.getHexString(), 'd8cdb4')
    assert.equal(facing.roughness, periodMaterials['istrian-stone'].roughness)
    assert.ok(front(church, 0, 12.9).point.y > 37.1, 'small entrance pediment')
    for (const x of [-5.05, 5.05]) {
      assert.ok(front(church, x, 5.9).point.y < 36.5, 'niche shadow behind the face')
      if (!overview) assert.ok(front(church, x + 0.84, 5.9).point.y > 36.8, 'projecting niche frame')
    }

    const unaffectedPart = (model, tone) => model.children.find(mesh => mesh.material.name === 'landmark-' + tone)
    for (const tone of ['brick', 'lead', 'roof']) {
      const a = unaffectedPart(church, tone)
      const b = unaffectedPart(ordinary, tone)
      assert.equal(a.material.color.getHex(), b.material.color.getHex(), tone)
      assert.deepEqual(a.geometry.attributes.position.array, b.geometry.attributes.position.array, tone)
    }
  }
})

test('the new bilingual cards report form, material, illustrative colour and evidence links', () => {
  for (const [era, id, labels] of [
    ['1500', towerId, [['Masonry', 'Bell-tower face', 'Illustrative masonry colour'], ['Muratura', 'Prospetto di campanile', 'Tinta indicativa']]],
    ['c1729', churchId, [['Istrian stone', 'Palladian temple front', 'displayed tint is illustrative'], ['Pietra d’Istria', 'Fronte di tempio palladiano', 'tinta visualizzata è indicativa']]],
  ]) {
    const evidence = giudeccaEarlyFrontage(era, id)
    assert.equal(evidence.appearance.facade.grade, 'B')
    assert.equal(evidence.appearance.wall.grade, 'C')
    assert.equal(evidence.appearance.colour.grade, 'C')
    for (const [index, locale] of ['en', 'it'].entries()) {
      const card = featureCard(era, id, locale, { id })
      for (const label of labels[index]) assert.ok(card.includes(label), label)
      for (const field of Object.values(evidence.appearance)) {
        for (const sourceId of field.sourceIds) {
          assert.ok(card.includes(periodAppearanceSources[sourceId].url), sourceId)
        }
      }
    }
  }
})

test('only the two selected faces receive the new treatment', () => {
  for (const era of evidenceEditionIds) {
    if (era !== '1500') {
      assert.equal(selected(era, towerId), undefined)
      assert.equal(featureEvidence(era, towerId), undefined)
    }
    if (era !== 'c1729') {
      assert.equal(giudeccaEarlyFrontage(era, churchId), undefined)
      assert.ok(!selected(era, churchId)?.build(false).children.some(mesh => mesh.material.name === 'landmark-facade'))
      assert.doesNotMatch(featureCard(era, churchId, 'en', { id: churchId }), /giudecca-redentore-carlevarijs|Palladian temple front/)
    }
  }

  // San Biagio, Sant’Eufemia west bank, the church compound by Montorio, Cordami and Corte Grande.
  for (const id of ['osm-1388412270-311173ca3e88306d', 'osm-1388412270-e41d0b0cb6aeb89e',
    'osm-23827960-19f089917a19ee06', 'osm-23827960-b034838e25ad699a', 'osm-6180461582-1e4cc4a8b67a2072',
    'osm-23827960-7a22b2ae1ba13e08', 'osm-23827960-5880163fee413048']) {
    for (const era of ['1500', 'c1729']) {
      const properties = { building_id: id, tier: 'wall', base: 0, height: 9, first: 0, last: 5, height_source: 'atlas-modern-massing' }
      assert.equal(giudeccaEarlyFrontage(era, id), undefined, id)
      assert.equal(domesticFacadeFor(era, properties), undefined, id)
      assert.ok(!domesticIdsFor(era).includes(id), id)
      assert.doesNotMatch(featureCard(era, 'ordinary-building', 'en', properties), /Palladian temple front|Bell-tower face/)
    }
  }
})
