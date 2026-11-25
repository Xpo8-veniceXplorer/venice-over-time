import assert from 'node:assert/strict'
import test from 'node:test'
import { featureFilter } from '@maplibre/maplibre-gl-style-spec'
import { Box3, Raycaster, Vector3 } from 'three'
import { palmieriHouse, palmieriTowers } from '../src/early-palmieri.js'
import { earlyFeatureCard } from '../src/early-reader.js'
import { earlySceneLandmarks } from '../src/early-reconstruction.js'
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'
import { earlyStyle } from '../src/early-style.js'

const saltStore = 'medieval-santa-croce-public-store'

test('Ca’ Palmieri-Pesaro uses the dated north face, and retains distinct site records', () => {
  const features = earlySiteFeatures('c1346').features
  const layers = earlyStyle('c1346').layers
  const extrusion = featureFilter(layers.find(layer => layer.id === 'early-site-volume').filter)
  for (const id of [palmieriHouse, palmieriTowers, saltStore]) {
    const { properties } = features.find(feature => feature.properties.id === id)
    assert.equal(extrusion.filter({ zoom: 18 }, { type: 3, properties }), id === saltStore)
    assert.equal(properties.roof_grade, id === saltStore ? 'C' : 'D')
    for (const locale of ['en', 'it']) {
      const card = earlyFeatureCard(id, 'c1346', undefined, locale)
      assert.ok(card.includes('c1346 / ' + id))
      assert.match(card, /le-espressioni-d-arte-gli-edifici/)
      if (id === palmieriHouse) {
        assert.match(card, /25 \+ 96 \+ 24/)
        assert.match(card, /15 \+ 6[^<]+6[.,]2 m/)
        assert.match(card, /12 \+ 3[^<]+4[.,]4 m/)
        assert.match(card, locale === 'en' ? /rear outline.+placeholder.+absent in c\. 1200/ : /profilo posteriore.+segnaposto.+assente nel 1200 circa/)
      } else {
        assert.doesNotMatch(card, /25 \+ 96 \+ 24/)
      }
    }
  }
  for (const eraId of ['c1200', '1500']) {
    const controls = earlySiteFeatures(eraId).features
    const models = earlySceneLandmarks(eraId, controls)
    for (const id of [palmieriHouse, palmieriTowers]) {
      assert.equal(earlySiteRecord(id, eraId), undefined)
      assert.ok(!models.some(model => model.id === id))
    }
  }
})

test('the c. 1346 relief preserves Dorigo’s two arch heights and the tower and roof picks', () => {
  const features = earlySiteFeatures('c1346').features
  const models = earlySceneLandmarks('c1346', features)
  const house = models.find(model => model.id === palmieriHouse)
  const towers = models.find(model => model.id === palmieriTowers)
  assert.ok(house.pickable && towers.pickable)
  assert.ok(Math.abs(house.bearing - 177) < 0.2)
  assert.ok(Math.abs(house.coordinate[1] - 45.442152) < 0.000001)

  for (const overview of [false, true]) {
    const face = house.build(overview)
    const ends = towers.build(overview)
    assert.ok(Math.abs(new Box3().setFromObject(face).getSize(new Vector3()).x - 43.04) < 0.01)
    const ray = new Raycaster()
    const pick = (x, y, z, toward) => {
      ray.set(new Vector3(x, y, z), toward)
      const first = ray.intersectObjects([face, ends], true)[0]
      return [first?.object.parent.name, first?.object.material.name]
    }
    const inland = new Vector3(0, 1, 0)
    // Sample the centre of the eastmost bay in each tier, just below and above its crown.
    for (const [bayCount, crown] of [[10, 6.2328], [18, 10.6848]]) {
      const x = (25 - 145 / 2 + 96 / bayCount / 2) * 0.2968
      assert.deepEqual(pick(x, -2, crown - 0.04, inland), [palmieriHouse, 'landmark-trim'])
      assert.deepEqual(pick(x, -2, crown + 0.04, inland), [palmieriHouse, 'landmark-brick'])
    }
    const down = new Vector3(0, 0, -1)
    assert.deepEqual(pick(0, 4, 20, down), [palmieriHouse, 'landmark-roof'])
    assert.deepEqual(pick(-18, 4, 20, down), [palmieriTowers, 'landmark-roof'])
    assert.deepEqual(pick(18, 4, 20, down), [palmieriTowers, 'landmark-roof'])
    for (const { geometry, material } of [...face.children, ...ends.children]) {
      geometry.dispose()
      material.dispose()
    }
  }
})
