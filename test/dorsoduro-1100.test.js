import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { localPolygons, polygonContains, polygonMeetsQuad, toLocal } from '../src/early-settlement-placement.js'
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'
import { appearanceFor } from '../src/period-materials.js'
import { churchReadings } from '../src/state.js'
import evidence from '../research/data/early-1120.json' with { type: 'json' }
import packet from '../research/data/early-settlement-1100.json' with { type: 'json' }

const ids = ['san-barnaba', 'san-basilio', 'angelo-raffaele', 'san-nicolo-dei-mendicoli', 'san-trovaso', 'san-vidal']
// The agreement of 1041 names San Trovaso. The fire of 1106 is the first record of the other five churches.
const inferredChurches = ids.filter(id => id !== 'san-trovaso')
const edition = packet.parameters.c1100
const groups = packet.newNuclei.filter(({ id }) => ids.includes(id))
const coreOf = id => edition.neverZones.find(zone => zone.id === id + '-church-core').polygon.map(toLocal)
const buildingsIn = (era, reading, core) => earlySiteFeatures(era, reading).features
  .filter(({ properties, geometry }) => properties.kind === 'building' &&
    localPolygons(geometry).some(polygon => polygonMeetsQuad(polygon, core.slice(0, -1))))
  .map(({ properties }) => properties.id)

test('the six c. 1100 settlements are inferences from the fire of 5 April 1106', () => {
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
    const [cx, cy] = toLocal(locator.coordinate)
    const corners = coreOf(id)
    for (const [x, y] of corners) {
      assert.ok(Math.abs(Math.abs(x - cx) - 12) < 0.01, id)
      assert.ok(Math.abs(Math.abs(y - cy) - 12) < 0.01, id)
    }
  }
})

for (const id of inferredChurches) {
  const church = id + '-early-church'

  test(`${church} stands once at c. 1100 on its c. 1120 footprint, inside its reserve`, () => {
    const core = coreOf(id)
    for (const reading of churchReadings) {
      const drawn = era => earlySiteFeatures(era, reading).features.filter(({ properties }) => properties.id === church)
      const [at1100, at1120] = [drawn('c1100'), drawn('c1120')]
      assert.equal(at1100.length, 1, reading)
      assert.equal(at1120.length, 1, reading)
      assert.deepEqual(at1100[0].geometry, at1120[0].geometry, reading)
      assert.equal(at1100[0].properties.height, at1120[0].properties.height, reading)
      assert.ok(at1100[0].geometry.coordinates[0].every(point => polygonContains(toLocal(point), [core])), reading)
      assert.deepEqual(buildingsIn('c1100', reading, core), [church], reading)
    }
  })

  test(`${church} is inferred at c. 1100 from the fire of 1106, with no rebuilding`, () => {
    const { properties, sources } = earlySiteRecord(church, 'c1100') ?? {}
    assert.ok(properties, 'drawn at c. 1100')
    const { grades, note, sourceIds } = properties
    assert.deepEqual(grades, { position: 'C', footprint: 'C', height: 'D', roof: 'D', appearance: 'D', date: 'C' })
    assert.ok(sourceIds.includes('annales-venetici-breves'))
    for (const source of sourceIds) assert.ok(sources[source], source)
    for (const text of [note.en, note.it]) {
      assert.match(text, /1106/)
      assert.match(text, /1100/)
    }
    assert.match(note.en, /\binfer/i)
    assert.match(note.it, /inferenz|ipotizz|ipotesi|dedu|presum/i)
    assert.doesNotMatch(note.en, /\b(?:was|were) rebuilt|rebuilt (?:after|by|in)\b|\bdate B\b/i)
    assert.doesNotMatch(note.it, /\b(?:fu|venne|è stata) ricostruita|ricostruita (?:dopo|entro|nel)\b|\bdata B\b/i)
    const { wall, roof } = appearanceFor('c1100', church)
    assert.deepEqual([wall.value, wall.grade, roof.value, roof.grade], ['unspecified', 'D', 'unspecified', 'D'])
  })

  test(`${church} keeps its own record at c. 1120, dated by the fire`, () => {
    const at1100 = earlySiteRecord(church, 'c1100')
    const at1120 = earlySiteRecord(church, 'c1120')
    // The annals’ “Sancti Nicolay de Dorsoduro” is only probably the Mendicoli church.
    assert.equal(at1120.properties.grades.date, id === 'san-nicolo-dei-mendicoli' ? 'C' : 'B')
    for (const locale of ['en', 'it']) assert.notEqual(at1120.properties.note[locale], at1100?.properties.note[locale], locale)
  })

  test(`${church} is absent at c. 1000 and c. 1050, with no other building on its site`, () => {
    for (const era of ['c1000', 'c1050']) for (const reading of churchReadings) {
      assert.ok(!earlySiteFeatures(era, reading).features.some(({ properties }) => properties.id === church), `${era} ${reading}`)
      assert.deepEqual(buildingsIn(era, reading, coreOf(id)), [], `${era} ${reading}`)
    }
  })
}

test('San Trovaso is a locator at c. 1050 and one church, with its own date, at c. 1100', () => {
  const trovaso = era => earlySiteFeatures(era).features.filter(({ properties }) => properties.id.includes('san-trovaso'))
  assert.deepEqual(trovaso('c1050').map(({ properties }) => properties.kind), ['locator'])
  assert.deepEqual(trovaso('c1100').map(({ properties }) => [properties.id, properties.grades.date]), [['san-trovaso-early-church', 'B']])
})

test('Sant’Agnese is a church at c. 1100 without a settlement of its own', () => {
  assert.equal(earlySiteFeatures('c1100').features.filter(({ properties }) => properties.id === 'sant-agnese-early-church').length, 1)
  assert.ok(!Object.hasOwn(packet.nuclei, 'sant-agnese'))
  assert.ok(!packet.newNuclei.some(({ id }) => id === 'sant-agnese'))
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
    const core = coreOf(id)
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
