import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import maplibregl from 'maplibre-gl'
import Pbf from 'pbf'
import { Color, Raycaster, Scene, Vector3 } from 'three'
import { evidenceEditionIds } from '../src/city-evidence.js'
import { gradenigo1997 } from '../src/gradenigo-1997-evidence.js'
import { attachGradenigoFrontage } from '../src/gradenigo-1997-frontage.js'
import { featureCard } from '../src/review-reader.js'
import { editionSlot } from '../src/evidence-editions.js'

const { edition, edge, wallId } = gradenigo1997
const era = editionSlot(edition)
const [z, x, y] = [16, 35011, 23461]
const tile = new URL(`../public/city/tiles/${z}/${x}/${y}.pbf`, import.meta.url)
const { buildings } = new VectorTile(new Pbf(readFileSync(tile))).layers
const active = Array.from({ length: buildings.length }, (_, i) => buildings.feature(i))
  .filter(({ properties: p }) => p.first <= era && p.last >= era)
const wall = active.find(({ properties: p }) => p.building_id === wallId && p.tier === 'wall')
const roof = active.find(({ properties: p }) => p.building_id === wallId && p.tier === 'roof')
const neighbour = active.find(({ properties: p }) => p.building_id === 'osm-918676790-7088de5a8250f1ff' && p.tier === 'wall')

test('the 1997 façade detail is on the exposed garden edge of the shipped wall', () => {
  const ring = wall.toGeoJSON(x, y, z).geometry.coordinates[0]
  const northeast = ring.findIndex(point => point[0] === edge[1][0] && point[1] === edge[1][1])
  assert.deepEqual(ring.slice(northeast, northeast + 2), edge.toReversed())
  assert.equal(wall.properties.height, 15)

  const [origin, end] = edge.map(point => maplibregl.MercatorCoordinate.fromLngLat(point))
  const scale = origin.meterInMercatorCoordinateUnits()
  const tangent = new Vector3((end.x - origin.x) / scale, (origin.y - end.y) / scale, 0)
  const outward = new Vector3(tangent.y, -tangent.x, 0).normalize()
  const scene = new Scene()
  let zoom = 15
  let onZoom
  const map = {
    getZoom: () => zoom,
    on(type, fn) { assert.equal(type, 'zoom'); onZoom = fn },
    off(type, fn) { assert.equal(type, 'zoom'); assert.equal(fn, onZoom); onZoom = undefined },
  }
  for (const other of evidenceEditionIds.filter(id => id !== edition)) {
    assert.equal(attachGradenigoFrontage(map, scene, other, origin, scale), undefined)
  }
  assert.equal(scene.children.length, 0)
  const detach = attachGradenigoFrontage(map, scene, edition, origin, scale)
  const [mesh] = scene.children
  assert.equal(mesh.visible, false)
  zoom = 17.5
  onZoom()
  assert.equal(mesh.visible, true)
  assert.equal(mesh.userData.gradenigoFrontage, true)

  function colour(u, height, side = 1) {
    const position = tangent.clone().multiplyScalar(u).addScaledVector(outward, side)
    position.z = height
    const [hit] = new Raycaster(position, outward.clone().multiplyScalar(-side), 0, 1).intersectObject(mesh)
    return hit && new Color().fromBufferAttribute(mesh.geometry.attributes.color, hit.face.a).getHexString()
  }
  const dark = colour(.70, 8.2)
  const pale = colour(.70, 7.21)
  assert.ok(dark && pale && dark !== pale)
  for (const centre of [.70, .87]) {
    assert.equal(colour(centre, 9.45), dark)
    assert.equal(colour(centre + .061, 9.45), undefined)
    assert.equal(colour(centre, 7.21), pale)
    assert.equal(colour(centre - .012, 7.21), dark)
    assert.equal(colour(centre, 11), dark)
    assert.equal(colour(centre + .044, 11), pale)
    assert.equal(colour(centre, 13.65), dark)
  }
  assert.equal(colour(.70, 8.2, -1), undefined)
  assert.equal(colour(.70, 15), undefined)
  assert.equal(colour(.40, 11), undefined)
  assert.equal(colour(.99, 11), undefined)
  detach()
  assert.equal(scene.children.length, 0)
  assert.equal(onZoom, undefined)
})

test('the bilingual frontage card preserves the ordinary grades and excludes the roof and adjoining wall', () => {
  const pick = { ...wall.properties, gradenigoFrontage: true }
  const section = /<details data-gradenigo-frontage-evidence>[\s\S]*?<\/details>/
  for (const [locale, depicted, inferred, unresolved, early, late] of [
    ['en', 'B · Depicted', 'C · Inferred', 'D · Unresolved', 'September 1988', '14 August 2012'],
    ['it', 'B · Raffigurato', 'C · Inferito', 'D · Da verificare', 'settembre 1988', '14 agosto 2012'],
  ]) {
    const html = featureCard(edition, 'ordinary-building', locale, pick)
    const evidence = html.match(section)?.[0]
    assert.ok(evidence)
    for (const value of [depicted, inferred, unresolved, early, late, 'bollack-killian-slides-002995', 'CC BY-SA 3.0']) {
      assert.ok(evidence.includes(value), value)
    }
    const ordinary = featureCard(edition, 'ordinary-building', locale, wall.properties)
    assert.equal(html.replace(section, ''), ordinary)
    for (const properties of [roof.properties, neighbour.properties, { ...wall.properties, first: era + 1 }]) {
      assert.doesNotMatch(featureCard(edition, 'ordinary-building', locale, { ...properties, gradenigoFrontage: true }), section)
    }
    for (const other of evidenceEditionIds.filter(id => id !== edition)) {
      assert.doesNotMatch(featureCard(other, 'ordinary-building', locale, pick), section)
    }
  }
})
