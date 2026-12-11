import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import maplibregl from 'maplibre-gl'
import Pbf from 'pbf'
import { Color, Raycaster, Scene, Vector3 } from 'three'
import { barbarigoFrontage } from '../src/barbarigo-1913-evidence.js'
import { attachBarbarigoFrontage } from '../src/barbarigo-frontage.js'
import { evidenceEditionIds } from '../src/city-evidence.js'
import { domesticFacadeFor } from '../src/domestic-facades.js'
import { featureCard } from '../src/review-reader.js'
import { editionSlot } from '../src/evidence-editions.js'

const origin = maplibregl.MercatorCoordinate.fromLngLat([12.335, 45.435])
const scale = origin.meterInMercatorCoordinateUnits()
const tile = new URL('../public/city/tiles/16/35012/23462.pbf', import.meta.url)
const buildings = new VectorTile(new Pbf(readFileSync(tile))).layers.buildings
const edition = editionSlot('1913')
const dated = Array.from({ length: buildings.length }, (_, i) => buildings.feature(i))
  .filter(({ properties: p }) => p.first <= edition && p.last >= edition)
const owner = dated.find(({ properties: p }) => p.building_id === barbarigoFrontage.wallId && p.tier === 'wall')
const rings = owner.toGeoJSON(35012, 23462, 16).geometry.coordinates

function local(point, z = 0) {
  const m = maplibregl.MercatorCoordinate.fromLngLat(point)
  return new Vector3((m.x - origin.x) / scale, (origin.y - m.y) / scale, z)
}

function harness(zoom = 18) {
  const scene = new Scene()
  const listeners = new Set()
  return {
    scene, listeners,
    map: {
      getZoom: () => zoom,
      on(event, listener) {
        assert.equal(event, 'zoom')
        listeners.add(listener)
      },
      off(event, listener) {
        assert.equal(event, 'zoom')
        assert.ok(listeners.delete(listener))
      },
    },
    zoomTo(value) {
      zoom = value
      for (const listener of listeners) listener()
    },
  }
}

test('the mesh sits outside only the photographed lower part of the real tile wall', () => {
  const [mouth, inland] = barbarigoFrontage.edge
  assert.ok(rings[0].some((point, i) =>
    point.toString() === inland.toString() && rings[0][i + 1]?.toString() === mouth.toString()))
  assert.equal(domesticFacadeFor('1913', owner.properties), undefined)

  const { map, scene } = harness()
  const remove = attachBarbarigoFrontage(map, scene, '1913', origin, scale)
  try {
    assert.equal(scene.children.length, 1)
    assert.equal(scene.children[0].name, 'barbarigo-1913-frontage')
    const mesh = scene.children[0]
    const a = local(mouth), b = local(inland)
    const edge = b.clone().sub(a)
    const length = edge.length()
    const tangent = edge.clone().normalize()
    const water = new Vector3(tangent.y, -tangent.x, 0)
    const modernMainStart = local([12.3295498, 45.4362143]).sub(a).dot(tangent) / length
    assert.ok(Math.abs(modernMainStart - barbarigoFrontage.mainStart) < .001)
    const position = mesh.geometry.getAttribute('position')
    for (let i = 0; i < position.count; i++) {
      const p = new Vector3().fromBufferAttribute(position, i).sub(a)
      const fraction = p.dot(tangent) / length
      assert.ok(fraction >= .575 - .00001 && fraction <= .985 + .00001)
      assert.ok(p.dot(water) >= .039 && p.dot(water) <= .151)
      assert.ok(p.z >= .06 && p.z < owner.properties.height)
    }

    function look(point, outward = water) {
      const eye = point.clone().addScaledVector(outward, 8)
      const ray = new Raycaster(eye, outward.clone().negate())
      const hit = ray.intersectObject(mesh)[0]
      if (hit) {
        const rgb = mesh.geometry.getAttribute('color')
        return new Color(rgb.getX(hit.face.a), rgb.getY(hit.face.a), rgb.getZ(hit.face.a)).getHexString()
      }
    }
    const at = (u, z) => a.clone().lerp(b, u).setZ(z)
    assert.equal(look(at(.75, 3.05)), '453d36') // Portal lunette
    assert.equal(look(at(.6385, .88)), '453d36') // Water-level oculus
    assert.equal(look(at(.75, 4.33)), 'c8beae') // Balcony slab
    assert.equal(look(at(.61, 3.45)), '998d80') // Grey-brown wall field
    assert.equal(look(at(.35, 2.6)), undefined) // Terrace span on the same edge
    assert.equal(look(at(1.04, 2.6)), undefined) // Inland continuation
    assert.equal(look(at(.75, 2.6), water.clone().negate()), undefined) // Back of the face
    assert.equal(look(at(.75, 5.1)), undefined) // Above the host wall
    const returnCentre = a.clone().lerp(local(rings[0][2]), .5).setZ(2.6)
    assert.equal(look(returnCentre, new Vector3(.54, -.84, 0).normalize()), undefined)
  } finally {
    remove()
  }
})

test('the frontage attaches only in 1913 and releases each scene and zoom subscription', () => {
  const { map, scene, listeners, zoomTo } = harness(15.99)
  for (const id of evidenceEditionIds.filter(id => id !== '1913')) {
    assert.equal(attachBarbarigoFrontage(map, scene, id, origin, scale), undefined)
  }
  assert.equal(scene.children.length, 0)
  assert.equal(listeners.size, 0)
  for (let visit = 0; visit < 2; visit++) {
    const remove = attachBarbarigoFrontage(map, scene, '1913', origin, scale)
    const [mesh] = scene.children
    let geometryDisposals = 0
    let materialDisposals = 0
    mesh.geometry.addEventListener('dispose', () => geometryDisposals++)
    mesh.material.addEventListener('dispose', () => materialDisposals++)
    assert.equal(mesh.visible, false)
    assert.equal(listeners.size, 1)
    zoomTo(16)
    assert.equal(mesh.visible, true)
    zoomTo(15.99)
    assert.equal(mesh.visible, false)
    remove()
    assert.equal(scene.children.length, 0)
    assert.equal(listeners.size, 0)
    assert.equal(geometryDisposals, 1)
    assert.equal(materialDisposals, 1)
  }
})

test('the wall disclosure distinguishes the rendered fragment and illustrative grades in both languages', () => {
  for (const [locale, treatment] of [
    ['en', /visible section along the rio\. The rendered shades and vertical layout are illustrative/],
    ['it', /tratto visibile sul rio\. Le tinte e le quote del disegno sono indicative/],
  ]) {
    const card = featureCard('1913', 'ordinary-building', locale, owner.properties)
    assert.match(card, treatment)
    assert.match(card, /A 4 020 S \(IF56347\)/)
    assert.match(card, /<strong>B · /)
    assert.match(card, /<strong>D · /)
  }
})
