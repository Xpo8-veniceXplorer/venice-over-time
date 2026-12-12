import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3 } from 'three'
import { editions, earlyEditionIds } from '../src/catalog.js'
import { landmarkDefinitions } from '../src/city-landmarks.js'
import { earlySceneLandmarks } from '../src/early-reconstruction.js'
import { earlySiteFeatures } from '../src/early-sites.js'
import { arcadeModelsFor, arcadeReading } from '../src/grand-canal-arcades.js'
import { appearanceFor, periodMaterials } from '../src/period-materials.js'
import { churchReadings } from '../src/state.js'

const timeline = editions('en')

function earlyScene(era, reading) {
  const { features } = earlySiteFeatures(era, reading, arcadeReading)
  return { features, landmarks: earlySceneLandmarks(era, features, reading, arcadeReading) }
}

function earlySceneVariants(era) {
  const readings = era === 'c840' ? churchReadings : [undefined]
  return readings.map(reading => ({ reading, ...earlyScene(era, reading) }))
}

function landmarkFor(era, id) {
  const landmarks = earlyEditionIds.includes(era) ? earlyScene(era).landmarks : landmarkDefinitions(era)
  return landmarks.find(landmark => landmark.id === id)
}

function hasPart(model, tone) {
  return model.children.some(({ material }) => material.name === `landmark-${tone}`)
}

function assertNoEarlyMaterial(material, firstYear) {
  assert.ok(periodMaterials[material].firstYear >= firstYear, material)
  for (const { id: era } of timeline.filter(({ year }) => year < firstYear)) {
    for (const { features, landmarks, reading } of earlySceneVariants(era)) {
      const edition = reading ? `${era} / ${reading}` : era
      for (const { properties: { id, material: authored } } of features) {
        assert.notEqual(authored, material, `${edition} / ${id}: authored material`)
      }
      const ids = new Set([undefined, ...features.map(({ properties }) => properties.id), ...landmarks.map(({ id }) => id)])
      for (const id of ids) {
        for (const [field, { value }] of Object.entries(appearanceFor(era, id))) {
          assert.notEqual(value, material, `${edition} / ${id ?? 'default'} / ${field}`)
        }
      }
    }
  }
}

test('Istrian stone is absent from trim, quays and column bases before the second half of the thirteenth century', () => {
  assertNoEarlyMaterial('istrian-stone', 1250)
  assert.equal(appearanceFor('c1346').trim.value, 'istrian-stone')
})

test('marmorino finishes stay out of editions before the fifteenth century', () => {
  assertNoEarlyMaterial('marmorino', 1400)
})

test('c. 1200 has no Gothic pointed or ogee openings', () => {
  const era = 'c1200'
  const { features, landmarks } = earlyScene(era)
  const gothicOpening = /gothic|pointed|ogee/i
  const ids = new Set([undefined, ...features.map(({ properties }) => properties.id), ...landmarks.map(({ id }) => id)])
  for (const id of ids) {
    assert.doesNotMatch(appearanceFor(era, id).facade.value, gothicOpening, `${era} / ${id ?? 'default'}: façade`)
    if (id) assert.doesNotMatch(id, gothicOpening, `${era} / ${id}: model`)
  }
  for (const [id, arcade] of Object.entries(arcadeModelsFor(era))) {
    assert.ok(!arcade.cuspedLoggia, `${id}: the loggia arches stay round`)
  }
})

test('the c. 1346 Doge’s Palace basin works have no finished lozenge wall', () => {
  const era = 'c1346', id = 'ducal-gothic-basin-works'
  const { features } = earlySiteFeatures(era)
  const footprint = features.find(({ properties }) => properties.id === id)
  assert.ok(footprint?.properties.height > 0 && footprint.properties.height < 10, 'the extruded base stays low')
  assert.equal(appearanceFor(era, id).facade.value, 'none')
  const basin = landmarkFor(era, id)
  assert.ok(basin)
  for (const overview of [false, true]) {
    const model = basin.build(overview)
    const { max } = new Box3().setFromObject(model)
    assert.ok(max.z < 10, `overview=${overview}: the arcade has no upper wall (${max.z} m)`)
    assert.ok(!hasPart(model, 'facade'), `overview=${overview}: no applied wall facing`)
  }
})

test('the 1500 Fondaco dei Tedeschi has no frescoes', () => {
  const era = '1500', id = 'fondaco-dei-tedeschi'
  assert.equal(appearanceFor(era, id).facade.value, 'none')
  const fondaco = landmarkFor(era, id)
  assert.ok(fondaco)
  for (const overview of [false, true]) {
    const model = fondaco.build(overview)
    assert.ok(hasPart(model, 'brick'), 'the predecessor has brick walls')
    assert.ok(!hasPart(model, 'facade'), 'the predecessor has no painted façade mesh')
    for (const { geometry } of model.children) {
      assert.ok(!geometry.userData.surfaceRanges?.some(({ surface }) => /fresco/i.test(surface ?? '')),
        'the predecessor has no painted fresco surface')
    }
  }
})

test('the stone Rialto bridge stays out of editions before 1591', () => {
  const id = 'ponte-di-rialto'
  for (const { id: era } of timeline.filter(({ year }) => year < 1591)) {
    assert.notEqual(appearanceFor(era, id).facade.value, 'rialto-stone-bridge', era)
    if (earlyEditionIds.includes(era)) {
      const { features, landmarks } = earlyScene(era)
      const crossing = features.filter(({ properties }) => properties.id === id ||
        (properties.site === 'medieval-rialto' && /bridge|span|arch|decks|leaves|piles/.test(properties.id)))
      for (const { properties } of crossing) assert.equal(properties.material, 'timber', `${era} / ${properties.id}`)
      assert.ok(!landmarks.some(({ id }) => /rialto.*stone|stone.*rialto/.test(id)), era)
      if (era === 'c1346') assert.ok(crossing.some(({ properties }) => properties.id === 'medieval-rialto-timber-decks'))
      continue
    }
    for (const overview of [false, true]) {
      const model = landmarkFor(era, id).build(overview)
      assert.ok(hasPart(model, 'wood') && !hasPart(model, 'stone'), `${era}, overview=${overview}: timber crossing`)
    }
  }
})

test('the timber Rialto bridge stays out of editions from 1591 onward', () => {
  const id = 'ponte-di-rialto'
  for (const { id: era } of timeline.filter(({ year }) => year >= 1591)) {
    assert.notEqual(appearanceFor(era, id).facade.value, 'rialto-timber-bridge', era)
    for (const overview of [false, true]) {
      const model = landmarkFor(era, id).build(overview)
      assert.ok(hasPart(model, 'stone') && !hasPart(model, 'wood'), `${era}, overview=${overview}: stone crossing`)
    }
  }
})

test('San Marco keeps its low masonry domes in c. 1200 and gains tall lead domes by c. 1346', () => {
  const id = 'ducal-basilica'
  assert.notEqual(appearanceFor('c1200', id).roof.value, 'lead')
  assert.equal(appearanceFor('c1346', id).roof.value, 'lead')
  for (const overview of [false, true]) {
    const low = landmarkFor('c1200', id).build(overview)
    const raised = landmarkFor('c1346', id).build(overview)
    assert.ok(hasPart(low, 'brick') && !hasPart(low, 'lead'), `overview=${overview}: low masonry domes`)
    assert.ok(hasPart(raised, 'lead'), `overview=${overview}: raised lead domes`)
    assert.ok(new Box3().setFromObject(low).max.z < 30 && new Box3().setFromObject(raised).max.z > 35,
      `overview=${overview}: the two dome silhouettes stay distinct`)
  }
  for (const reading of churchReadings) {
    const id = `ducal-first-${reading}`
    const firstChurch = earlyScene('c840', reading).landmarks.find(model => model.id === id)
    assert.notEqual(appearanceFor('c840', id).roof.value, 'lead', id)
    assert.ok(!hasPart(firstChurch.build(false), 'lead'), id)
  }
})

test('lagoon settlement roofs have no tile covering from 421 through c. 840', () => {
  const tile = /^(?:clay-roof-tile|roman-flanged-roof-tile)$/
  for (const { id: era } of timeline.filter(({ year }) => year <= 840)) {
    for (const { features, landmarks, reading } of earlySceneVariants(era)) {
      // Altinum is the mainland Roman city. Tile in a reused foundation is not roof covering.
      const mainland = new Set(features.filter(({ properties }) => properties.site === 'altinum')
        .map(({ properties }) => properties.id))
      const ids = new Set([undefined, ...features.map(({ properties }) => properties.id), ...landmarks.map(({ id }) => id)])
      for (const id of ids) {
        if (mainland.has(id)) continue
        const { roof } = appearanceFor(era, id)
        const context = [era, reading, id ?? 'default'].filter(Boolean).join(' / ')
        assert.doesNotMatch(roof.value, tile, context)
        if (/thatch|shingle/.test(roof.value)) assert.equal(roof.grade, 'C', context)
      }
    }
  }
  assert.equal(appearanceFor('c540', 'altinum-episcopal-church').roof.value, 'roman-flanged-roof-tile')
})

test('the Arsenale has no Porta Magna before about 1460', () => {
  for (const { id: era } of timeline.filter(({ year }) => year < 1460)) {
    const { features, landmarks } = earlyScene(era)
    const ids = [...features.map(({ properties }) => properties.id), ...landmarks.map(({ id }) => id)]
    assert.ok(!ids.some(id => /porta[- ]?magna/.test(id)), era)
    // Only the city model carries the monumental land gate. The medieval
    // shipyard has its own basin and shed features.
    assert.ok(!ids.includes('arsenale'), era)
    if (era === 'c1200' || era === 'c1346') assert.ok(ids.includes('medieval-arsenale-vecchio'), era)
  }
  const arsenale = landmarkFor('1500', 'arsenale')
  for (const overview of [false, true]) {
    assert.ok(new Box3().setFromObject(arsenale.build(overview)).min.x < -30, 'land gate west of the water gate')
  }
})

for (const [name, id, firstYear, firstEdition, predecessor] of [
  ['Accademia bridge', 'ponte-dell-accademia', 1854, 'c1863'],
  // The Trinità stood until 1631, so c. 1600 draws it as 1500 does; the Redentore of 1577–1592 first stands in c. 1600.
  ['Salute', 'santa-maria-della-salute', 1631, 'c1729', { eras: ['1500', 'c1600'], name: /^Santissima Trinità precinct/ }],
  ['Redentore', 'il-redentore', 1577, 'c1600'],
]) {
  test(`the ${name} stays out of editions before ${firstYear}`, () => {
    for (const { id: era } of timeline.filter(({ year }) => year < firstYear)) {
      // A documented predecessor may stand on the site. The later building may not.
      if (predecessor?.eras.includes(era)) assert.match(landmarkFor(era, id).build(true).name, predecessor.name, era)
      else assert.equal(landmarkFor(era, id), undefined, `${era}: ${name} mesh`)
      assert.ok(!earlySiteFeatures(era).features.some(({ properties }) => properties.id === id), `${era}: ${name} footprint`)
    }
    assert.ok(landmarkFor(firstEdition, id), `${firstEdition}: ${name} mesh`)
  })
}

test('the Guglie bridge has no pinnacles before 1823 and all four by 1846', () => {
  const id = 'ponte-delle-guglie'
  for (const { id: era } of timeline.filter(({ year }) => year < 1823)) {
    if (earlyEditionIds.includes(era)) {
      const { features, landmarks } = earlyScene(era)
      const parts = [...features.map(({ properties }) => properties.id), ...landmarks.map(({ id }) => id)]
      assert.deepEqual(parts.filter(id => id.includes('guglie')), era === 'c1346' ? ['medieval-guglie-timber'] : [], era)
      continue
    }
    for (const overview of [false, true]) {
      const model = landmarkFor(era, id).build(overview)
      assert.ok(!hasPart(model, 'stone'), `${era}, overview=${overview}: no stone pinnacles`)
    }
  }
  // The distant overview drops small details, including the pinnacles.
  const model = landmarkFor('1846', id).build(false)
  const stone = model.children.find(({ material }) => material.name === 'landmark-stone')
  assert.ok(stone, '1846: stone pinnacles')
  const vertices = stone.geometry.getAttribute('position')
  const corners = new Set()
  for (let i = 0; i < vertices.count; i++) {
    if (Math.abs(vertices.getX(i)) > 11 && Math.abs(vertices.getY(i)) > 2 && vertices.getZ(i) > 4) {
      corners.add(`${Math.sign(vertices.getX(i))},${Math.sign(vertices.getY(i))}`)
    }
  }
  assert.equal(corners.size, 4, '1846: one pinnacle at each corner')
})
