import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import maplibregl from 'maplibre-gl'
import Pbf from 'pbf'
import { Color, Raycaster, Scene, Vector3 } from 'three'
import { editions, places } from '../src/catalog.js'
import { evidenceEditionIds } from '../src/city-evidence.js'
import { domesticFacadeFor } from '../src/domestic-facades.js'
import { attachQueriniFrontage } from '../src/querini-frontage.js'
import { featureCard } from '../src/review-reader.js'
import { readState } from '../src/state.js'
import { wallAt } from './support/tile-walls.js'
import { editionSlot } from '../src/evidence-editions.js'

const wallId = 'osm-19269730-e441812e00ec301d'
// The 1808 parcel that replaced the eastern stock wall osm-19269730-07c98251e629bd3b from 1846.
const eastId = 'epfl1808-8628'
const edition = '1913'
const editionIndex = editionSlot(edition)
const active = (part, index) => part.first <= index && part.last >= index
const section = /<details data-querini-1913-evidence>[\s\S]*?<\/details>/
const tile = new URL('../public/city/tiles/16/35014/23462.pbf', import.meta.url)
const buildings = new VectorTile(new Pbf(readFileSync(tile))).layers.buildings
const features = Array.from({ length: buildings.length }, (_, index) => buildings.feature(index))
const parts = features.map(feature => feature.properties)
const ownerParts = parts.filter(part => part.building_id === wallId)
const datedParts = ownerParts.filter(part => active(part, editionIndex))
const walls = datedParts.filter(part => part.tier === 'wall')
const [owner] = walls

test('the 1913 Querini wall describes the square-facing fragment and holds the canal face in both languages', () => {
  assert.equal(walls.length, 1)
  assert.equal(owner.base, 0)
  assert.equal(owner.wall_height, 5)
  assert.equal(owner.appearance_grade, 'D')
  assert.equal(owner.ordinary_review, 'block')
  for (const [locale, phrases] of [
    ['en', ['south façade facing the square', 'October 1912', 'guides the 3D treatment', 'two upper shuttered windows',
      'The rendered shades and opening positions are illustrative',
      '1808 parcel evidence concerns the west wall along Rio del Mondo Novo',
      'canal wall’s openings and finishes remain unknown', 'B · Depicted', 'D · Unresolved']],
    ['it', ['prospetto sud sulla piazzetta', 'ottobre 1912', 'guida il modello 3D', 'due finestre con imposte al piano superiore',
      'Le tinte e le posizioni delle aperture nel modello sono indicative',
      'riscontro catastale del 1808 riguarda il muro ovest sul Rio del Mondo Novo',
      'aperture e le finiture del muro sul rio', 'B · Raffigurato', 'D · Da verificare']],
  ]) {
    const card = featureCard(edition, 'ordinary-building', locale, owner)
    const evidence = card.match(section)?.[0]
    assert.ok(evidence)
    for (const phrase of [...phrases, 'Castello 5258', 'A 4 028 (IF56355)', 'musée Albert-Kahn · CC0',
      '617a7a43cf8b8968b337e732', 'panoramio_(110).jpg', 'Priv_bridge_on_clo_querini.jpg']) {
      assert.ok(evidence.includes(phrase), phrase)
    }
  }
})

test('the 1913 mesh places only the observed detail on the real square-facing wall at the saved camera zoom', () => {
  const search = '?era=1913&view=3d&cam=12.34078,45.43665,18.00,58.0,8.0&place=ponte-di-rialto'
  for (const locale of ['en', 'it']) {
    const state = readState(search, editions(locale), places)
    assert.equal(state.era, edition)
    assert.equal(state.view, '3d')
    assert.equal(state.inspection, '')
    assert.deepEqual(state.camera, { center: [12.34078, 45.43665], zoom: 18, pitch: 58, bearing: 8 })
  }

  const domestic = domesticFacadeFor(edition, owner)
  assert.equal(domestic.facade.grade, 'C')
  assert.deepEqual(domestic.parcelEdges, [[60, '3609', 35014 * 4096 + 2260, 23462 * 4096 + 260,
    35014 * 4096 + 2264, 23462 * 4096 + 308]])
  const [ring] = features.find(feature => feature.properties === owner).toGeoJSON(35014, 23462, 16).geometry.coordinates
  const origin = maplibregl.MercatorCoordinate.fromLngLat([12.335, 45.435])
  const scale = origin.meterInMercatorCoordinateUnits()
  const local = point => {
    const p = maplibregl.MercatorCoordinate.fromLngLat(point)
    return new Vector3((p.x - origin.x) / scale, (origin.y - p.y) / scale, 0)
  }
  const [east, west, canalSouth, canalNorth] = ring.map(local)
  const tangent = east.clone().sub(west).normalize()
  const square = new Vector3(tangent.y, -tangent.x, 0)
  const scene = new Scene()
  const listeners = new Set()
  let zoom = 18
  const map = {
    getZoom: () => zoom,
    on(event, listener) {
      assert.equal(event, 'zoom')
      listeners.add(listener)
    },
    off(event, listener) {
      assert.equal(event, 'zoom')
      assert.ok(listeners.delete(listener))
    },
  }
  for (const era of evidenceEditionIds.filter(id => id !== edition)) {
    assert.equal(attachQueriniFrontage(map, scene, era, origin, scale), undefined)
  }
  const remove = attachQueriniFrontage(map, scene, edition, origin, scale)
  const [mesh] = scene.children
  const positions = mesh.geometry.getAttribute('position')
  for (let i = 0; i < positions.count; i++) {
    const relative = new Vector3().fromBufferAttribute(positions, i).sub(west)
    assert.ok(relative.dot(tangent) > 0 && relative.dot(tangent) < west.distanceTo(east))
    assert.ok(relative.dot(square) > 0 && relative.dot(square) < .11)
    assert.ok(relative.z > owner.base && relative.z < owner.height)
  }
  const colours = mesh.geometry.getAttribute('color')
  function look(point, outward = square) {
    const ray = new Raycaster(point.clone().addScaledVector(outward, 8), outward.clone().negate(), 0, 8.5)
    const hit = ray.intersectObject(mesh)[0]
    if (hit) return new Color().fromBufferAttribute(colours, hit.face.a).getHexString()
  }
  const at = (u, z) => west.clone().lerp(east, u).setZ(z)
  assert.equal(mesh.visible, true)
  assert.equal(look(at(.34, 3.8)), '393834')
  assert.equal(look(at(.66, 3.8)), '55534b')
  assert.equal(look(at(.78, 3.8)), '393834')
  assert.equal(look(at(.341, 1.6)), '827e74')
  assert.equal(look(at(.35, 1.6)), '393834')
  assert.ok(['a19c92', 'b0aa9d', '97938a'].includes(look(at(.72, 1.6))))
  assert.equal(look(at(.55, 3.8)), 'cdc5b8')
  assert.equal(look(at(.6, owner.height)), undefined)
  assert.equal(look(at(1.05, 3.8)), undefined)
  assert.equal(look(at(.34, 3.8), square.clone().negate()), undefined)
  assert.equal(look(canalSouth.clone().lerp(canalNorth, .5).setZ(2), new Vector3(-1, 0, 0)), undefined)

  zoom = 15.99
  for (const listener of listeners) listener()
  assert.equal(mesh.visible, false)
  remove()
  assert.equal(listeners.size, 0)
  assert.equal(scene.children.length, 0)
})

test('the Querini note stays off nearby walls, roof tiers, inactive picks and other editions', () => {
  const east = parts.find(part => part.building_id === eastId && part.tier === 'wall' && active(part, editionIndex))
  assert.ok(east)
  const upper = datedParts.filter(part => part.tier !== 'wall')
  assert.deepEqual(upper.map(part => part.tier).sort(), ['ridge', 'roof'])
  for (const locale of ['en', 'it']) {
    for (const pick of [east, ...upper, ...ownerParts.filter(part => !active(part, editionIndex)),
      { ...owner, base: 1 }]) {
      assert.doesNotMatch(featureCard(edition, 'ordinary-building', locale, pick), section)
    }
    assert.doesNotMatch(featureCard(edition, 'modern-water', locale, owner), section)
    for (const [index, era] of evidenceEditionIds.map(id => /** @type {[number, string]} */ ([editionSlot(id), id]))) {
      if (era === edition) continue
      // In 1846–c. 1886 the 1808 parcel at the owner's anchor replaces the stock wall.
      const wall = ownerParts.find(part => part.tier === 'wall' && active(part, index)) ??
        wallAt([owner.building_lon, owner.building_lat], index)?.properties
      assert.ok(wall, era)
      assert.doesNotMatch(featureCard(era, 'ordinary-building', locale, wall), section, era)
      assert.doesNotMatch(featureCard(era, 'ordinary-building', locale, owner), section, era)
    }
  }
})
