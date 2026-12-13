import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { polygonMeetsQuad, toLocal } from '../src/early-settlement-placement.js'
import evidence from '../research/data/early-1120.json' with { type: 'json' }
import packet from '../research/data/early-settlement-1100.json' with { type: 'json' }

const ids = ['san-barnaba', 'san-basilio', 'angelo-raffaele', 'san-trovaso', 'san-vidal']
const edition = packet.parameters.c1100
const groups = packet.newNuclei.filter(({ id }) => ids.includes(id))

test('the five c. 1100 settlements are inferences from the fire of 5 April 1106', () => {
  assert.deepEqual(groups.map(({ id }) => id).sort(), ids.toSorted())
  assert.deepEqual(edition.lapsedZones.ids, ['west-dorsoduro'])
  for (const id of ids) {
    const group = groups.find(group => group.id === id)
    const { locator } = evidence.parishes.find(parish => parish.id === id)
    assert.ok(evidence.fires.lists['1106-04-05'].includes(id))
    assert.ok(group.sourceIds.includes('annales-venetici-breves'))
    assert.equal(group.firstSecureDate.earliest, 1106)
    assert.equal(group.editions.c1100.dateGrade, 'C')
    assert.equal(group.editions.c1100.households.grade, 'D')
    assert.deepEqual(group.anchors[0].coordinate, locator.coordinate)
    assert.equal(group.anchors[0].sourceId, locator.sourceId)
    const core = edition.neverZones.find(zone => zone.id === id + '-church-core')
    const [cx, cy] = toLocal(locator.coordinate)
    const corners = core.polygon.map(toLocal)
    for (const [x, y] of corners) {
      assert.ok(Math.abs(Math.abs(x - cx) - 12) < 0.01, id)
      assert.ok(Math.abs(Math.abs(y - cy) - 12) < 0.01, id)
    }
  }
})

test('the c. 1100 houses stay near the church sites and leave each core clear', () => {
  const { features } = JSON.parse(readFileSync(new URL('../research/data/early-settlement-c1100.geojson', import.meta.url), 'utf8'))
  for (const { id, coordinate, editions } of groups) {
    const drawn = features.filter(({ properties }) => properties.setting === id)
    const blocks = drawn.filter(({ properties }) => properties.kind === 'block-group')
    assert.equal(blocks.length, 1, id)
    const { households, disc_ground_ha: available } = blocks[0].properties
    assert.equal(available, editions.c1100.extentHa.value, id)
    assert.equal(households, Math.round(available * edition.densityPerHa.value), id)
    assert.equal(households, editions.c1100.households.value, id)
    const roofs = drawn.filter(({ properties }) => properties.kind === 'roof-unit')
    assert.equal(roofs.filter(({ properties }) => ['house', 'elite'].includes(properties.building)).length, households)
    const [cx, cy] = toLocal(coordinate)
    const core = edition.neverZones.find(zone => zone.id === id + '-church-core').polygon.map(toLocal)
    for (const { geometry, properties } of drawn.filter(({ properties }) => ['roof-unit', 'open-plot', 'landing'].includes(properties.kind))) {
      const ring = geometry.coordinates[0].slice(0, -1).map(toLocal)
      assert.ok(!polygonMeetsQuad([core], ring), properties.id)
      if (properties.kind !== 'roof-unit') continue
      const [x, y] = [0, 1].map(axis => ring.reduce((sum, point) => sum + point[axis], 0) / ring.length)
      assert.ok(Math.hypot(x - cx, y - cy) <= 80.01, properties.id)
      assert.equal(properties.conjectural, true)
    }
  }
})
