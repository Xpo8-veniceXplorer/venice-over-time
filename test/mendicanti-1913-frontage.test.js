import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { setTimeout } from 'node:timers/promises'
import { VectorTile } from '@mapbox/vector-tile'
import maplibregl from 'maplibre-gl'
import Pbf from 'pbf'
import { Matrix4, OrthographicCamera, Raycaster, Vector3 } from 'three'
import { mendicantiFrontage } from '../src/mendicanti-1913-frontage.js'
import { featureCard } from '../src/review-reader.js'
import { installSceneDoubles } from './support/scene-entry.js'

const { edge, id, proxyHeight, span, wallId } = mendicantiFrontage
const tile = { x: 35014, y: 23461, z: 16 }
const buildings = new VectorTile(new Pbf(readFileSync(new URL(
  '../public/city/tiles/16/35014/23461.pbf', import.meta.url,
)))).layers.buildings
const features = Array.from({ length: buildings.length }, (_, i) => ({
  ...buildings.feature(i).toGeoJSON(tile.x, tile.y, tile.z), tile,
}))
const active = features.filter(({ properties: p }) => p.first <= 5 && p.last >= 5)
const getFeature = (id, tier) => active.find(({ properties: p }) => p.building_id === id && p.tier === tier)
const wall = getFeature(wallId, 'wall')
const roof = getFeature(wallId, 'roof')
// From 1846 the 1808 parcels replace the neighbouring stock walls osm-66393180-b66dcab765ddf6af,
// osm-66393180-263c8552c09a902a and osm-18041640-4e239554adcdb8fb.
const gable = getFeature('epfl1808-8457', 'wall')
const bridgeNeighbor = getFeature('epfl1808-8464', 'wall')
const dandolo = getFeature('epfl1808-9014', 'wall')

test('the Mendicanti house card gives separate grades for the depicted strip and its proxy', () => {
  const ring = wall.geometry.coordinates[0]
  const { base, height, first, last } = wall.properties
  // The 1913 frontage wall takes the height of the 1808 parcel beneath it in its own run, under its card's record. In
  // 1500 the block roof units replace the stock wall, which c. 1729–c. 1886 keep for its listed façade at the same
  // height, and the 1997 height pipeline gives the next edition its own run.
  assert.deepEqual([base, height, first, last, wall.properties.height_grade], [0, proxyHeight, 5, 5, 'C'])
  assert.ok(ring.slice(1).some((point, i) => point.join() === edge[0].join() && ring[i].join() === edge[1].join()))
  const selection = { ...wall.properties, facade_id: id }
  for (const [locale, grades, words] of [
    ['en', ['B · Depicted', 'C · Inferred'],
      ['Cannaregio bank', 'October 1912', 'arched water door', 'Flip the digitized plate horizontally', 'Ponte Rosso', 'Ponte Cavallo', 'parcel 3460', 'stands at the 15.5 m', 'illustrative tints']],
    ['it', ['B · Raffigurato', 'C · Inferito'],
      ['sponda di Cannaregio', 'ottobre 1912', 'porta d’acqua ad arco', 'Ribaltando orizzontalmente', 'Ponte Rosso', 'Ponte Cavallo', 'particella 3460', 'alto 15,5 m', 'tinte indicative']],
  ]) {
    const html = featureCard('1913', 'ordinary-building', locale, selection)
    for (const term of [...grades, ...words, 'IF56348', 'DSC_0577.jpg', '16761169', '447751912/history/2']) {
      assert.ok(html.includes(term), term)
    }
    assert.equal(html.match(new RegExp(grades[0], 'g')).length, 2)
    for (const [edition, feature, properties] of [
      ['1913', 'ordinary-building', wall.properties],
      ['1913', 'ordinary-building', { ...roof.properties, facade_id: id }],
      ['1913', 'ordinary-building', { ...dandolo.properties, facade_id: id }],
      ['1913', 'modern-water', { ...selection, id: 322711379 }],
      ['1997', 'ordinary-building', selection],
      ['c1886', 'ordinary-building', selection],
      ['today', 'ordinary-building', selection],
    ]) assert.doesNotMatch(featureCard(edition, feature, locale, properties), /cannaregio-mendicanti-house-1913/)
  }
})

test('the 1913 atlas binds the relief to the baked face and picks it from Ponte Rosso', async t => {
  const app = installSceneDoubles()
  t.after(() => app.hooks.deregister())
  const bridge = [12.34077, 45.43889]
  await app.open('/?era=1913&view=3d&cam=12.34077,45.43889,18.2,62,21')
  for (let i = 0; i < 100 && !app.maps.at(-1)?.getLayer('period-scene'); i++) await setTimeout(10)
  const map = app.maps.at(-1)
  const layer = map.getLayer('period-scene')
  assert.ok(layer)
  const scene = app.draw().scene
  const relief = () => scene.children.find(mesh => mesh.userData.facadeId === id)
  assert.equal(relief(), undefined)

  // A tile with the right ID but an unrelated polygon cannot receive the relief.
  map.querySourceFeatures = () => [{ ...wall, geometry: gable.geometry }]
  map.fire('sourcedata', { sourceId: 'buildings', isSourceLoaded: true })
  assert.equal(relief(), undefined)
  map.fire('webglcontextlost')
  map.querySourceFeatures = () => active
  map.fire('webglcontextrestored')
  const mesh = relief()
  assert.ok(mesh)
  assert.equal(mesh.material.depthWrite, true)

  const origin = maplibregl.MercatorCoordinate.fromLngLat([12.335, 45.435])
  const scale = origin.meterInMercatorCoordinateUnits()
  const toLocal = new Matrix4().makeScale(scale, -scale, scale).setPosition(origin.x, origin.y, 0).invert()
  function local(coordinate, z = 0) {
    const m = maplibregl.MercatorCoordinate.fromLngLat(coordinate)
    return new Vector3(m.x, m.y, z * scale).applyMatrix4(toLocal)
  }
  const [a, b] = edge.map(point => local(point))
  const along = b.clone().sub(a)
  const outward = new Vector3(along.y, -along.x, 0).normalize()
  const positions = mesh.geometry.getAttribute('position')
  for (let i = 0; i < positions.count; i++) {
    const v = new Vector3().fromBufferAttribute(positions, i).sub(a)
    const fraction = v.dot(along) / along.lengthSq()
    assert.ok(fraction >= span[0] - .00001 && fraction <= span[1] + .00001)
    assert.ok(v.dot(outward) > .05 && v.dot(outward) < .84)
    assert.ok(v.z >= 0 && v.z < 6.36)
  }

  function at(fraction, z) { return a.clone().addScaledVector(along, fraction).setZ(z) }
  function depth(fraction, z) {
    const ray = new Raycaster(at(fraction, z).addScaledVector(outward, 4), outward.clone().negate())
    return 4 - ray.intersectObject(mesh)[0].distance
  }
  assert.ok(depth(.706, 4.85) > .8, 'projecting balcony slab')
  assert.ok(depth(.710, 4.55) > depth(.710, 4.02) + .2, 'tapered bracket')
  assert.ok(depth(.706, 2.9) > .17 && depth(.748, 2.2) > .17 && depth(.748, 2.9) < .17,
    'arched head narrows upward')
  assert.ok(depth(.925, 3.50) > depth(.925, 3.25) + .03, 'horizontal band')

  function hit(feature) {
    const { base, height, tier } = feature.properties
    return { ...feature, layer: { id: tier === 'roof' ? 'city-roofs' : 'city-buildings', type: 'fill-extrusion',
      paint: { 'fill-extrusion-base': base, 'fill-extrusion-height': height } } }
  }
  function centre(feature, z) {
    const ring = feature.geometry.coordinates[0].slice(0, -1)
    return ring.reduce((sum, point) => sum.addScaledVector(local(point, z), 1 / ring.length), new Vector3())
  }
  function click(from, focus, features) {
    map.foreground = features.map(hit)
    const camera = new OrthographicCamera(-10, 10, 10, -10, .1, 130)
    camera.up.set(0, 0, 1)
    camera.position.copy(from)
    camera.lookAt(focus)
    camera.updateMatrixWorld(true)
    const mainMatrix = camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse).multiply(toLocal)
    map.renderLayers(mainMatrix, camera.projectionMatrix)
    app.get('dialog-content').innerHTML = ''
    map.fire('click', { point: app.click, lngLat: map.getCenter() })
    return app.get('dialog-content').innerHTML
  }
  const fromBridge = local(bridge, 3.2)
  for (const [fraction, z] of [[.706, 1.8], [.725, 4.78]]) {
    assert.match(click(fromBridge, at(fraction, z), [wall, bridgeNeighbor]), /IF56348/)
  }
  // The projecting rail remains selectable when a ray clips its silhouette.
  assert.match(click(fromBridge, at(.709, 5.70).addScaledVector(outward, .8), []), /IF56348/)

  const fromCanal = at(.75, 6).addScaledVector(outward, 8)
  const roofCentre = centre(roof, proxyHeight)
  for (const [name, from, focus, features] of [
    ['unphotographed part of the same edge', fromBridge, at(.37, 2.5), [wall]],
    ['upper wall', fromCanal, at(.72, 9), [wall]],
    ['opposite face', at(.70, 3).addScaledVector(outward, -25), at(.70, 3), [wall]],
    ['roof', roofCentre.clone().add(new Vector3(0, .01, 24)), roofCentre, [roof, wall]],
    // The 1808 parcels around the house are picked from above their own roofs.
    ['northern gable', centre(gable, 3).add(new Vector3(0, .01, 40)), centre(gable, 3), [gable]],
    ['house next to Ponte Rosso', centre(bridgeNeighbor, 2).add(new Vector3(0, .01, 40)), centre(bridgeNeighbor, 2), [bridgeNeighbor]],
    ['east-bank Dandolo', centre(dandolo, 3).add(new Vector3(0, .01, 40)), centre(dandolo, 3), [dandolo]],
  ]) {
    const html = click(from, focus, features)
    assert.ok(html, name)
    assert.doesNotMatch(html, /IF56348/, name)
  }

  map.jumpTo({ zoom: 16 })
  map.fire('zoom')
  assert.equal(relief(), undefined)
  await app.open('/?era=1997&view=3d&cam=12.34077,45.43889,18.2,62,21')
  for (let i = 0; i < 100 && !app.maps.at(-1)?.getLayer('period-scene'); i++) await setTimeout(10)
  const laterMap = app.maps.at(-1)
  assert.ok(laterMap.getLayer('period-scene'))
  laterMap.querySourceFeatures = () => active
  laterMap.fire('sourcedata', { sourceId: 'buildings', isSourceLoaded: true })
  assert.ok(!app.draw().scene.children.some(mesh => mesh.userData.facadeId === id))
})
