import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Raycaster, Vector3 } from 'three'
import { editions } from '../src/catalog.js'
import { landmarkDefinitions } from '../src/city-landmarks.js'
import { earlySiteFeatures } from '../src/early-sites.js'
import { earlySceneLandmarks } from '../src/early-reconstruction.js'
import { earlyStyle } from '../src/early-style.js'
import { appearanceFor } from '../src/period-materials.js'
import { churchReadings } from '../src/state.js'

const timeline = editions('en')
const waterLevels = ['low', 'working', 'high']

test('Venetian well-heads stay out of c. 840 Rialto and editions before the fourteenth century', () => {
  // The 1038 mention is of a well. Gelichi, Ferri and Moine date the Venetian
  // filter cistern to the fourteenth century or later. See research/notes/early/early-700-840.md.
  const wellHead = /well[-_ ]?heads?|ver[ae][- ]d[ae][- ]pozz[oi]|(?:venetian|filter)[- ]cistern/i
  for (const { id: era } of timeline.filter(({ year }) => year < 1300)) {
    for (const reading of era === 'c840' ? churchReadings : [undefined]) {
      const { features } = earlySiteFeatures(era, reading)
      const labels = features.flatMap(({ properties }) => [properties.id, properties.kind, ...Object.values(properties.label)])
      const meshes = earlySceneLandmarks(era, features, reading).flatMap(({ id, build }) => [id, build(false).name])
      const found = [...labels, ...meshes].filter(label => wellHead.test(label))
      assert.deepEqual(found, [], reading ? `${era} / ${reading}: Rialto and the lagoon` : era)
    }
  }
})

test('c. 840 Dorsoduro stays intertidal or submerged at all three water levels', () => {
  for (const water of waterLevels) {
    const sources = earlyStyle('c840', { water }).sources
    const shore = sources['early-landscape'].data.features.filter(({ properties }) => properties.zone.startsWith('dorsoduro'))
    assert.ok(shore.length, `${water}: Dorsoduro shoreline is present`)
    for (const { id, properties } of shore) {
      assert.ok(['marsh', 'mudflat', 'channel'].includes(properties.classification),
        `${water}: ${id} is ${properties.classification}`)
    }
    const reclaimed = sources['early-sites'].data.features.filter(({ properties }) =>
      /dorsoduro/.test(`${properties.site} ${properties.id}`) && properties.kind === 'land')
    assert.deepEqual(reclaimed.map(({ properties }) => properties.id), [], `${water}: added Dorsoduro land`)
  }
})

test('the c. 1346 Piazzetta keeps the Ziani wing and its rounded arcade', () => {
  const era = 'c1346'
  const { features } = earlySiteFeatures(era)
  const landmarks = earlySceneLandmarks(era, features)
  const piazzetta = 'ducal-ziani-piazzetta'
  assert.ok(features.some(({ properties }) => properties.id === piazzetta && properties.height > 0))
  assert.deepEqual([...features.map(({ properties }) => properties.id), ...landmarks.map(({ id }) => id)]
    .filter(id => /piazzetta/.test(id) && /gothic|pointed|ogee/.test(id)), [])

  const wing = landmarks.find(({ id }) => id === piazzetta).build(false)
  // Sample a lower arch just in front of the west façade. The rounded crown
  // loses less than 10 cm across the first 50 cm to either side of its apex.
  const crown = y => new Raycaster(new Vector3(-8.05, y, 8), new Vector3(0, 0, -1))
    .intersectObject(wing)[0]?.point.z
  const apex = crown(-84)
  assert.ok(apex > 6.7 && apex < 6.9)
  for (const side of [-0.5, 0.5]) {
    const drop = apex - crown(-84 + side)
    assert.ok(drop > 0 && drop < 0.1, `Ziani arch crown drops ${drop} m at ${side} m`)
  }
  const basin = landmarks.find(({ id }) => id === 'ducal-gothic-basin-works')
  assert.ok(new Box3().setFromObject(basin.build(false)).max.y < -100, 'pointed works stay on the basin frontage')
})

test('the San Marco campanile has a plank roof only in 1500 and a spire in c. 1200 and c. 1346', () => {
  for (const { id: era, year } of timeline) {
    const early = year < 1500
    const { features } = earlySiteFeatures(era)
    const landmarks = early ? earlySceneLandmarks(era, features) : landmarkDefinitions(era)
    const id = early ? 'ducal-campanile' : 'campanile-di-san-marco'
    const tower = landmarks.find(landmark => landmark.id === id)
    // c. 1160 draws the finished shaft of 1148–1156 as a plain volume, flat-topped, without the head of the tower.
    if (era === 'c1160') {
      assert.equal(tower, undefined, era)
      assert.ok(features.some(({ properties }) => properties.id === id), era)
      continue
    }
    if (year < 1200) {
      assert.equal(tower, undefined, era)
      assert.ok(!features.some(({ properties }) => properties.id === id), era)
      continue
    }
    assert.ok(tower, era)
    assert.equal(appearanceFor(era, id).roof.value === 'timber', era === '1500', `${era}: roof material`)
    for (const overview of [false, true]) {
      const model = tower.build(overview)
      const parts = model.children.map(({ material }) => material.name)
      const context = `${era}, overview=${overview}`
      assert.equal(parts.includes('landmark-wood'), era === '1500', `${context}: plank roof mesh`)
      if (era !== '1500') {
        const spire = model.children.find(({ material }) => material.name === (early ? 'landmark-gilt' : 'landmark-lead'))
        assert.ok(spire, `${context}: spire mesh`)
        const { min, max } = new Box3().setFromObject(spire)
        assert.ok(max.z - min.z > 15 && max.z > 80, `${context}: spire above the belfry`)
      }
    }
  }
})

test('c. 1000 draws the San Marco campanile only as its base, no bell tower anywhere and no Venetian well-head', () => {
  const wellHead = /well[-_ ]?heads?|ver[ae][- ]d[ae][- ]pozz[oi]|(?:venetian|filter)[- ]cistern/i
  for (const reading of churchReadings) {
    const { features } = earlySiteFeatures('c1000', reading)
    const ids = features.map(({ properties }) => properties.id)
    assert.ok(!ids.includes('ducal-campanile'), reading)
    assert.deepEqual(ids.filter(id => /campanile|belfry|bell/.test(id)), ['ducal-campanile-base'], reading)
    const base = features.find(({ properties }) => properties.id === 'ducal-campanile-base').properties
    assert.equal(base.height, 0)
    assert.deepEqual(earlySceneLandmarks('c1000', features, reading).map(({ id }) => id), [], reading)
    const labels = features.flatMap(({ properties }) => [properties.id, properties.kind, ...Object.values(properties.label)])
    assert.deepEqual(labels.filter(label => wellHead.test(label)), [], reading)
  }
})
