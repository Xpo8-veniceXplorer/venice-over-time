import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { setTimeout } from 'node:timers/promises'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { evidenceEditionIds } from '../src/city-evidence.js'
import { giustinianRecanatiGate as gate } from '../src/giustinian-recanati-1913.js'
import { giustinianGateFor } from '../src/giustinian-recanati-gate.js'
import { gradeColors } from '../src/grade-colors.js'
import { featureCard } from '../src/review-reader.js'
import { installSceneDoubles } from './support/scene-entry.js'
import { editionSlot } from '../src/evidence-editions.js'

const { id, edition } = gate
const editionIndex = editionSlot(edition)
const tile = new URL('../public/city/tiles/16/35011/23463.pbf', import.meta.url)
const layer = new VectorTile(new Pbf(readFileSync(tile))).layers.buildings
const parts = Array.from({ length: layer.length }, (_, index) => layer.feature(index))
const active = parts.filter(({ properties: { first, last } }) => first <= editionIndex && last >= editionIndex)
const owner = active.filter(({ properties }) => properties.building_id === gate.wallId)
const title = /Palazzo Giustinian Recanati/

test('the plate record is registered to the actual 1913 wall edge and only the dedicated pick', () => {
  const walls = owner.filter(({ properties }) => properties.tier === 'wall')
  assert.equal(walls.length, 1)
  assert.equal(walls[0].properties.base, 0)
  const face = walls[0].toGeoJSON(35011, 23463, 16).geometry.coordinates[0].slice(0, 2)
  assert.deepEqual(face, gate.face)
  assert.equal(owner.some(({ properties }) => properties.tier === 'roof'), true)
  const opposite = active.find(({ properties }) => properties.tier === 'wall' &&
    // The 1808 parcel that replaced the opposite stock wall osm-18047380-b6718732df5a2a8e from 1846.
    properties.building_id === 'epfl1808-4879')
  assert.ok(opposite)

  for (const [locale, phrases] of [
    ['en', ['October 1912', 'B · Depicted', 'C · Inferred', 'D · Unresolved', 'visible part of its stair', 'tread depths and elevations', 'exact colours']],
    ['it', ['ottobre 1912', 'B · Raffigurato', 'C · Inferito', 'D · Da verificare', 'parte visibile della scala', 'quote dei gradini', 'tinte esatte']],
  ]) {
    const card = featureCard(edition, id, locale)
    assert.match(card, title)
    for (const phrase of [...phrases, 'A 71 253 (IF59413)', 'Ponte Trevisan', 'CC0', '617a7a43cf8b8968b337f6e4']) {
      assert.ok(card.includes(phrase), phrase)
    }
    for (const { properties } of [...owner, opposite]) {
      assert.doesNotMatch(featureCard(edition, 'ordinary-building', locale, properties), title)
    }
    for (const era of evidenceEditionIds.filter(era => era !== edition)) {
      assert.equal(giustinianGateFor(era), undefined)
      assert.doesNotMatch(featureCard(era, id, locale), title)
    }
  }
})

test('the ordinary 1913 entry draws and picks the gate and steps beside the bridge', async t => {
  const app = installSceneDoubles()
  t.after(() => app.hooks.deregister())
  const camera = '&cam=12.32419634,45.43066661,18,60,150'
  const open = async (era, mode = '') => {
    const previousLoads = app.maps.at(-1)?.styleLoads ?? 0
    await app.open('/?era=' + era + '&view=3d' + camera + mode)
    for (let i = 0; i < 100 && !(app.maps.at(-1)?.styleLoads > previousLoads); i++) await setTimeout(10)
    assert.ok(app.maps.at(-1)?.styleLoads > previousLoads)
    return app.maps.at(-1)
  }
  const step = [12.324203, 45.430677]
  const gateOpening = [12.3241976, 45.4306682]
  const bridge = [12.324375, 45.430704]
  const adjacentWall = [12.32426, 45.4306475]
  const roof = [12.324188, 45.430659]
  const modelIn = scene => scene.children.find(object => title.test(object.name))

  const map = await open(edition)
  const renderer = app.draw(step)
  const model = modelIn(renderer.scene)
  assert.ok(model)
  assert.deepEqual(model.children.map(part => part.material.name).sort(), ['landmark-ink', 'landmark-stone', 'landmark-trim'])
  const stone = model.children.find(part => part.material.name === 'landmark-stone')
  const position = stone.geometry.getAttribute('position')
  const normal = stone.geometry.getAttribute('normal')
  const treadHeights = new Set()
  for (let i = 0; i < position.count; i++) {
    if (normal.getZ(i) > .99) treadHeights.add(position.getZ(i))
  }
  assert.equal(treadHeights.size, 6)
  assert.ok(Math.min(...treadHeights) > 0)
  assert.equal(stone.material.isMeshStandardMaterial, true)
  const period = map.getLayer('period-scene')
  for (const coordinate of [step, gateOpening]) {
    app.draw(coordinate)
    assert.equal(period.pickCityLandmark(app.click, map)?.properties.id, id)
    map.fire('click', { point: app.click, lngLat: map.getCenter() })
    assert.match(app.get('dialog-content').innerHTML, /A 71 253 \(IF59413\)/)
  }
  for (const coordinate of [bridge, adjacentWall, roof]) {
    app.draw(coordinate)
    assert.notEqual(period.pickCityLandmark(app.click, map)?.properties.id, id)
  }

  await open(edition, '&inspect=appearance')
  const overlay = modelIn(app.draw(step).scene)
  assert.ok(overlay)
  assert.ok(overlay.children.every(part => part.material.color.getHexString() === gradeColors.B.slice(1)))
  assert.equal(map.getLayer('period-scene').pickCityLandmark(app.click, map)?.properties.id, id)

  await open(edition, '&inspect=cadastre')
  assert.equal(map.getLayer('period-scene'), undefined)
  await open('c1886')
  assert.equal(modelIn(app.draw(step).scene), undefined)
  assert.equal(map.getLayer('period-scene').pickCityLandmark(app.click, map), undefined)
  await open('1997')
  assert.equal(modelIn(app.draw(step).scene), undefined)
  assert.equal(map.getLayer('period-scene').pickCityLandmark(app.click, map), undefined)
})
