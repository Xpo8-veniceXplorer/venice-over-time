import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import maplibregl from 'maplibre-gl'
import Pbf from 'pbf'
import { Color, Raycaster, Scene, Vector3 } from 'three'
import { attachPontePiccoloFrontage, pontePiccoloFrontage } from '../src/ponte-piccolo-frontage.js'
import { featureCard } from '../src/review-reader.js'

const x = 35012
const y = 23464
const z = 16
const layer = new VectorTile(new Pbf(readFileSync(new URL(
  `../public/city/tiles/${z}/${x}/${y}.pbf`, import.meta.url,
)))).layers.buildings
const features = Array.from({ length: layer.length }, (_, i) => layer.feature(i).toGeoJSON(x, y, z))
const { id, wallId, edge, span, wallHeight } = pontePiccoloFrontage
const matchedWall = features.find(({ properties: p, geometry }) => p.building_id === wallId &&
  p.tier === 'wall' && p.base === 0 && p.first === 7 && geometry.coordinates.some(ring =>
    ring.slice(1).some((p, i) => JSON.stringify([ring[i], p]) === JSON.stringify(edge))))

test('the upper windows and projected sills sit on the shipped north wall with clear roof and neighbor controls', () => {
  assert.ok(matchedWall)
  assert.equal(matchedWall.properties.height, wallHeight)
  const scene = new Scene()
  const { MercatorCoordinate } = maplibregl
  const origin = MercatorCoordinate.fromLngLat([12.335, 45.435])
  const scale = origin.meterInMercatorCoordinateUnits()
  const map = {
    zoom: 16.5,
    getZoom() { return this.zoom },
    on(event, callback) { assert.equal(event, 'zoom'); this.update = callback },
    off(event, callback) { assert.equal(event, 'zoom'); assert.equal(callback, this.update); this.update = undefined },
  }
  for (const era of ['1500', 'c1729', '1997'])
    assert.equal(attachPontePiccoloFrontage(map, scene, era, origin, scale), undefined)
  assert.equal(scene.children.length, 0)

  const detach = attachPontePiccoloFrontage(map, scene, 'today', origin, scale)
  const [mesh] = scene.children
  assert.equal(mesh.userData.facadeId, id)
  assert.equal(mesh.visible, false)
  map.zoom = 17.7
  map.update()
  assert.equal(mesh.visible, true)

  const [a, b] = edge.map(position => MercatorCoordinate.fromLngLat(position))
  const west = new Vector3((a.x - origin.x) / scale, (origin.y - a.y) / scale, 0)
  const along = new Vector3((b.x - a.x) / scale, (a.y - b.y) / scale, 0)
  const outward = new Vector3(-along.y, along.x, 0).normalize()
  const ray = new Raycaster()
  function sight(fraction, height) {
    ray.set(west.clone().addScaledVector(along, fraction)
      .addScaledVector(outward, 5).setZ(height), outward.clone().negate())
    const hit = ray.intersectObject(mesh)[0]
    if (!hit) return
    const rgb = mesh.geometry.attributes.color
    const vertex = hit.face.a
    return [5 - hit.distance, new Color(rgb.getX(vertex), rgb.getY(vertex), rgb.getZ(vertex)).getHexString()]
  }
  const at = t => span[0] + (span[1] - span[0]) * t
  assert.deepEqual(sight(at(.68), 9).slice(1), ['c8a78f'])
  for (const centre of [.10, .23, .36, .52, .86]) {
    assert.equal(sight(at(centre), 9)[1], '28302c')
    assert.equal(sight(at(centre + .053), 9)[1], '3f5149')
    const [depth, colour] = sight(at(centre), 8.43)
    assert.equal(colour, 'd1c5af')
    assert.ok(depth > .25)
  }
  assert.equal(sight(at(.36), 5), undefined, 'lower wall')
  assert.equal(sight(at(.36), 11.1), undefined, 'roof')
  assert.equal(sight(.192, 9), undefined, 'brick neighbor')
  assert.equal(sight(.614, 9), undefined, 'east neighbor')

  detach()
  assert.equal(scene.children.length, 0)
  assert.equal(map.update, undefined)
})

test('the bilingual card requires a Today pick on the modeled upper face', () => {
  const wall = matchedWall.properties
  const selected = { ...wall, facade_id: id }
  const sameBlockRoof = features.find(({ properties: p }) =>
    p.building_id === wallId && p.tier === 'roof' && p.first === 7).properties
  const oldWall = features.find(({ properties: p }) =>
    p.building_id === wallId && p.tier === 'wall' && p.first === 6).properties
  for (const [locale, details] of [
    ['en', ['House no. 317', 'five rectangular upper windows', 'projecting sills', 'September 1997', 'B · Depicted']],
    ['it', ['Casa al civico 317', 'cinque finestre rettangolari', 'davanzali sporgenti', 'settembre 1997', 'B · Raffigurato']],
  ]) {
    const card = featureCard('today', 'ordinary-building', locale, selected)
    for (const detail of [...details, id, 'CC BY-SA 3.0', '13745886987', 'Giudecca_Fondamenta_Ponte_Piccolo_a_Venezia.jpg'])
      assert.ok(card.includes(detail), detail)
    for (const [era, props] of [
      ['today', wall], ['today', { ...sameBlockRoof, facade_id: id }],
      ['today', { ...selected, building_id: 'osm-20804210-ed3b75f5efc83c8a' }],
      ['1997', { ...oldWall, facade_id: id }], ['1500', selected], ['c1729', selected],
    ]) assert.ok(!featureCard(era, 'ordinary-building', locale, props).includes(id), era)
  }
})
