import assert from 'node:assert/strict'
import test from 'node:test'
import maplibregl from 'maplibre-gl'
import { Scene } from 'three'
import { attachDucalPresence } from '../src/ducal-presence.js'
import { earlySiteFeatures } from '../src/early-sites.js'

const origin = maplibregl.MercatorCoordinate.fromLngLat([12.335, 45.435])
const scale = origin.meterInMercatorCoordinateUnits()

test('San Marco ink follows the selected plans and only the tower documented in 1001', () => {
  for (const era of ['c1000', 'c1100', 'c1120']) {
    const { features } = earlySiteFeatures(era)
    const plan = id => features.find(({ properties }) => properties.id === id).geometry.coordinates
    const towers = plan('ducal-castrum-towers')
    const eastern = towers.find(([ring]) => ring.every(([lng]) => lng > 12.3405))
    const rings = [...plan('ducal-castrum'), ...plan('ducal-castrum-hall'), ...eastern]
    if (era === 'c1000') rings.push(...plan('ducal-first-dorigo'))
    const ground = ([lng]) => lng - 12
    const scene = new Scene()
    attachDucalPresence({}, scene, origin, scale, features, ground)
    assert.equal(scene.children.length, 1)
    const [{ geometry, material }] = scene.children
    assert.equal(material.depthWrite, false)
    assert.equal(geometry.index.count, 6 * (rings.flat().length - rings.length))
    const expected = rings.flat().map(point => {
      const p = maplibregl.MercatorCoordinate.fromLngLat(point)
      return [(p.x - origin.x) / scale, (origin.y - p.y) / scale, ground(point)].map(Math.fround)
    })
    const { position, strokeEnd } = geometry.attributes
    const actual = []
    for (let i = 0; i < position.count; i += 2) {
      const at = j => [position.getX(j), position.getY(j), position.getZ(j)]
      assert.deepEqual(at(i), at(i + 1), 'both ends stay at the ground level of their corner')
      assert.deepEqual([strokeEnd.getX(i), strokeEnd.getX(i + 1)], [0, 1])
      actual.push(at(i))
    }
    assert.deepEqual(actual.sort(), expected.sort(), era)
  }
})

test('the cue vanishes overhead and shrinks at lagoon scale', () => {
  let pitch = 0
  let zoom = 17
  const map = { getPitch: () => pitch, getZoom: () => zoom, getCanvas: () => ({ clientHeight: 600 }) }
  const scene = new Scene()
  attachDucalPresence(map, scene, origin, scale, earlySiteFeatures('c1000').features)
  const [ink] = scene.children
  const rise = () => {
    ink.onBeforeRender()
    return ink.material.uniforms.rise.value
  }
  assert.equal(rise(), 0)
  pitch = 55
  const detail = rise()
  assert.ok(detail > 0)
  zoom = 20
  assert.equal(rise(), detail)
  zoom = 13
  assert.ok(rise() < detail / 10)
})

test('no cue accompanies earlier reconstructions or the Ziani palace', () => {
  for (const era of ['421', 'c540', 'c700', 'c840', 'c1200', 'c1346']) {
    const scene = new Scene()
    attachDucalPresence({}, scene, origin, scale, earlySiteFeatures(era).features)
    assert.equal(scene.children.length, 0, era)
  }
})

test('the English and Italian notes explain what the fading strokes mean', async () => {
  const { earlyEditionNotes } = await import('../src/early-reader.js')
  const { editions } = await import('../src/catalog.js')
  for (const locale of ['en', 'it']) {
    const eras = editions(locale)
    const notes = id => earlyEditionNotes(eras.find(era => era.id === id), locale)
    const phrase = locale === 'it' ? /linee sfumate.*altezza.*torre orientale/ : /fading lines.*height.*eastern tower/
    for (const id of ['c1000', 'c1100', 'c1120']) assert.match(notes(id), phrase)
    for (const id of ['c840', 'c1200']) assert.doesNotMatch(notes(id), phrase)
  }
})
