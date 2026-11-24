import test from 'node:test'
import assert from 'node:assert/strict'
import maplibregl from 'maplibre-gl'
import { Raycaster, Scene, Vector3 } from 'three'
import { editions, places } from '../src/catalog.js'
import { domesticFacadeFor } from '../src/domestic-facades.js'
import { attachParadisoFrontage } from '../src/paradiso-frontage.js'
import { paradisoHouse, paradisoLink } from '../src/paradiso-house.js'
import { featureCard, reviewPanel } from '../src/review-reader.js'
import { readState } from '../src/state.js'

const properties = {
  building_id: paradisoHouse.wallId, tier: 'wall', base: 0, first: 0, last: 4, height: 15,
  height_source: 'atlas-modern-massing',
}

test('the localized links resolve to the same dated wall and map camera as the exact card', () => {
  for (const locale of ['en', 'it']) {
    const eras = editions(locale)
    const link = new URL(paradisoLink(locale, true), 'https://atlas.invalid')
    assert.equal(link.pathname, locale === 'it' ? '/it/' : '/')
    const state = readState(link.search, eras, places)
    assert.equal(state.era, '1846')
    assert.equal(state.view, '3d')
    assert.equal(state.inspection, 'appearance')
    assert.equal(state.building, paradisoHouse.wallId)
    assert.deepEqual(state.camera, { center: [12.33988, 45.43758], zoom: 18, pitch: 41, bearing: 229 })
    const card = featureCard('1846', 'ordinary-building', locale, properties)
    assert.ok(card.includes(paradisoHouse.title[locale]))
    assert.ok(card.includes(paradisoHouse.id))
    assert.match(card, /723.*1838–1846/)
    assert.match(card, /1849–50/)
    assert.match(card, /h1p5f\.html/)
    assert.match(card, /h1p5t\.html/)
    assert.match(card, /B · .*1849–50/)
    assert.match(card, /C · .*1846/)
    assert.match(card, /D · .*indicativi|D · .*illustrative/)
    assert.match(card, /h1p65f\.html/)
    assert.match(card, /h1note\.html/)
    assert.match(card, /ASVE_MA_003236/)
    assert.ok(card.includes(paradisoLink(locale).replaceAll('&', '&amp;')))
    assert.match(card, locale === 'it' ? /tinte del modello sono indicativi/ : /Model contrast and colours are illustrative/)
    const normalState = readState(new URL(paradisoLink(locale), link).search, eras, places)
    assert.equal(normalState.inspection, '')
    assert.deepEqual(normalState.camera, state.camera)
    const era = eras.find(({ id }) => id === '1846')
    const place = places.find(({ id }) => id === state.place)
    assert.ok(reviewPanel(era, place, places, '', locale).includes(link.search.replaceAll('&', '&amp;')))
  }
  for (const era of ['c1729', 'c1863']) {
    assert.ok(!featureCard(era, 'ordinary-building', 'en', properties).includes(paradisoHouse.id))
  }
  assert.ok(!featureCard('1846', 'ordinary-building', 'en', { ...properties, tier: 'roof' }).includes(paradisoHouse.id))
  assert.ok(!featureCard('1846', 'ordinary-building', 'en', { ...properties, building_id: 'neighbour' }).includes(paradisoHouse.id))
  assert.equal(domesticFacadeFor('1846', properties), undefined)
})

test('four openings face the canal and fade on the 1846 wall only', () => {
  let zoom = Number(paradisoHouse.far.split(',')[2])
  const listeners = new Map()
  const map = {
    getZoom: () => zoom,
    on: (event, callback) => listeners.set(event, callback),
    off: (event, callback) => {
      assert.equal(listeners.get(event), callback)
      listeners.delete(event)
    },
  }
  const scene = new Scene()
  const { MercatorCoordinate } = maplibregl
  const origin = MercatorCoordinate.fromLngLat([12.335, 45.435])
  const scale = origin.meterInMercatorCoordinateUnits()
  for (const edition of ['c1729', 'c1863']) {
    assert.equal(attachParadisoFrontage(map, scene, edition, origin, scale), undefined)
    assert.equal(scene.children.length, 0)
  }

  const dispose = attachParadisoFrontage(map, scene, '1846', origin, scale)
  const [mesh] = scene.children
  assert.equal(mesh.name, paradisoHouse.id)
  assert.equal(mesh.visible, false)
  zoom = 17.2
  listeners.get('zoom')()
  assert.equal(mesh.visible, true)
  assert.ok(Math.abs(mesh.material.opacity - .5) < 1e-10)
  zoom = Number(paradisoHouse.near.split(',')[2])
  listeners.get('zoom')()
  assert.equal(mesh.material.opacity, 1)

  const [a, b] = paradisoHouse.edge.map(coordinate => {
    const point = MercatorCoordinate.fromLngLat(coordinate)
    return new Vector3((point.x - origin.x) / scale, (origin.y - point.y) / scale, 0)
  })
  const length = a.distanceTo(b)
  const normal = new Vector3(b.y - a.y, a.x - b.x, 0).normalize()
  const positions = mesh.geometry.getAttribute('position')
  const groups = positions.count / 4
  const widths = []
  for (let index = 0; index < 4; index++) {
    const along = []
    for (let i = index * groups; i < (index + 1) * groups; i++) {
      const point = new Vector3().fromBufferAttribute(positions, i).sub(a)
      assert.ok(point.z >= 8 && point.z <= 11)
      assert.ok(point.dot(normal) > 0 && point.dot(normal) < .15)
      along.push(point.dot(b.clone().sub(a)) / length)
    }
    const left = Math.min(...along)
    const right = Math.max(...along)
    assert.ok(left > 0 && right < length)
    widths.push(right - left)
    const opening = a.clone().lerp(b, (left + right) / (2 * length)).setZ(9.2)
    const frontRay = new Raycaster(opening.clone().addScaledVector(normal, 2), normal.clone().negate())
    assert.ok(frontRay.intersectObject(mesh).length >= 2)
    const backRay = new Raycaster(opening.clone().addScaledVector(normal, -2), normal)
    assert.equal(backRay.intersectObject(mesh).length, 0)
  }
  assert.ok(widths.slice(0, 3).every(width => Math.abs(width - widths[0]) < .001))
  assert.ok(widths[3] > widths[0] * 1.2)

  const disposed = new Set()
  mesh.geometry.addEventListener('dispose', () => disposed.add('geometry'))
  mesh.material.addEventListener('dispose', () => disposed.add('material'))
  dispose()
  assert.deepEqual(disposed, new Set(['geometry', 'material']))
  assert.equal(listeners.size, 0)
  assert.equal(scene.children.length, 0)
})
