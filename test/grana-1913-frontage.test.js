import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import maplibregl from 'maplibre-gl'
import Pbf from 'pbf'
import { Color, Raycaster, Scene, Vector3 } from 'three'
import { attachGranaFrontage, grana1913Frontage } from '../src/grana-1913-frontage.js'
import { featureCard } from '../src/review-reader.js'

const { MercatorCoordinate } = maplibregl
const { edge, id, wallId } = grana1913Frontage

function shippedWall(z) {
  const x = 35015 >> (16 - z)
  const y = 23462 >> (16 - z)
  const tile = readFileSync(new URL(`../public/city/tiles/${z}/${x}/${y}.pbf`, import.meta.url))
  const layer = new VectorTile(new Pbf(tile)).layers.buildings
  for (let i = 0; i < layer.length; i++) {
    const feature = layer.feature(i)
    const p = feature.properties
    if (p.building_id === wallId && p.tier === 'wall' && p.first <= 5 && p.last >= 5)
      return feature.toGeoJSON(x, y, z)
  }
}

test('the five Grana bays fit A1 in the released overview and detail tiles', () => {
  for (const z of [14, 15, 16]) {
    const wall = shippedWall(z)
    assert.equal(wall.properties.height, 5)
    assert.equal(wall.properties.base, 0)
    const ring = wall.geometry.coordinates[0]
    assert.ok(ring.slice(1).some((point, i) => JSON.stringify([ring[i], point]) === JSON.stringify(edge)), String(z))
  }

  const scene = new Scene()
  const origin = MercatorCoordinate.fromLngLat([12.335, 45.435])
  const scale = origin.meterInMercatorCoordinateUnits()
  let onZoom
  const map = {
    zoom: 13.9,
    getZoom() { return this.zoom },
    on(event, callback) { assert.equal(event, 'zoom'); onZoom = callback },
    off(event, callback) { assert.equal(event, 'zoom'); assert.equal(callback, onZoom); onZoom = undefined },
  }
  for (const edition of ['c1886', '1997', 'today'])
    assert.equal(attachGranaFrontage(map, scene, edition, origin, scale), undefined)
  assert.equal(scene.children.length, 0)
  const detach = attachGranaFrontage(map, scene, '1913', origin, scale)
  const [bays] = scene.children
  const [face] = bays.children
  assert.equal(face.userData.facadeId, id)
  assert.equal(face.material.visible, false)
  assert.equal(bays.visible, false)

  const [a, b] = edge.map(p => MercatorCoordinate.fromLngLat(p))
  const corner = new Vector3((a.x - origin.x) / scale, (origin.y - a.y) / scale, 0)
  const along = new Vector3((b.x - a.x) / scale, (a.y - b.y) / scale, 0)
  const outward = new Vector3(-along.y, along.x, 0).normalize()
  const ray = new Raycaster()
  function sight(mesh, u, z, side = 1) {
    const position = corner.clone().addScaledVector(along, u).addScaledVector(outward, side * 5).setZ(z)
    ray.set(position, outward.clone().multiplyScalar(-side))
    return ray.intersectObject(mesh, false)[0]
  }
  const color = bays.geometry.getAttribute('color')
  function tone(u, z) {
    const vertex = sight(bays, u, z)?.face.a
    return vertex === undefined ? undefined :
      new Color(color.getX(vertex), color.getY(vertex), color.getZ(vertex)).getHexString()
  }
  for (const zoom of [14.9, 18]) {
    map.zoom = zoom
    onZoom()
    assert.equal(bays.visible, true)
    for (const [u, fill] of [[.89, '736d5e'], [.685, '736d5e'], [.525, '736d5e'], [.355, '383531'], [.10, '383531']]) {
      assert.equal(tone(u, 3.6), fill)
      assert.equal(tone(u - .02, 3.6), fill)
      assert.equal(tone(u + .02, 3.6), fill)
      assert.equal(tone(u, 4.34), 'c1b69d')
    }
    for (const u of [.03, .23, .44, .60, .79, .97]) {
      assert.equal(tone(u, 3.6), undefined)
      assert.ok(sight(face, u, 3.6), 'spaces between and beyond the bays select A1')
    }
    assert.equal(sight(face, .5, 3.6, -1), undefined, 'back of the wall')
    assert.equal(sight(face, .5, 1.9), undefined, 'lower wall and threshold')
    assert.equal(sight(face, .5, 5.01), undefined, 'roof')
    assert.equal(sight(face, -.02, 3.6), undefined, 'bridge-side corner')
    assert.equal(sight(face, 1.02, 3.6), undefined, 'far seam')
  }
  detach()
  assert.equal(scene.children.length, 0)
  assert.equal(onZoom, undefined)
})

test('the Grana card attaches the bilingual grades and sources only to the selected 1913 face', () => {
  const { properties: wall } = shippedWall(16)
  const selected = { ...wall, facade_id: id }
  for (const [locale, details] of [
    ['en', ['Southwest house front', 'three appear shuttered and closed', 'two darker openings',
      'B · Depicted', 'C · Inferred', 'D · Placeholder', 'threshold behind the parapet']],
    ['it', ['Prospetto sud-ovest della casa', 'tre sembrano avere gli scuri chiusi', 'due aperture più scure',
      'B · Raffigurato', 'C · Inferito', 'D · Segnaposto', 'soglia dietro il parapetto']],
  ]) {
    const card = featureCard('1913', 'ordinary-building', locale, selected)
    for (const detail of [...details, id, 'IF56344', 'CC0 1.0', 'Salizada_del_Pignater_Venice_07.jpg'])
      assert.ok(card.includes(detail), detail)
    for (const [era, props] of [
      ['1913', wall], ['1913', { ...selected, tier: 'roof' }], ['1913', { ...selected, tier: 'ridge' }],
      ['1913', { ...selected, building_id: 'osm-19269730-0054734c40442e74' }],
      ['c1886', selected], ['1997', selected],
    ]) assert.ok(!featureCard(era, 'ordinary-building', locale, props).includes(id), era)
  }
})
