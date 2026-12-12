import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import maplibregl from 'maplibre-gl'
import Pbf from 'pbf'
import { Color, Raycaster, Scene, Vector3 } from 'three'
import { evidenceEditionIds } from '../src/city-evidence.js'
import { featureCard } from '../src/review-reader.js'
import { attachSanSimeonFrontage, sanSimeonPorticoHeight } from '../src/san-simeon-frontage.js'
import { editionSlot } from '../src/evidence-editions.js'

const portico = 'osm-20804300-0bbe2e9068a1bad4'
const rotunda = 'osm-8154422150-df3a776b84ba4d50'
// From 1846 the drum stands as dated stock of the 1718–38 rebuilding, whose site also clears the 1808 church parcel
// epfl1808-15932, and the 1808 parcels replace the stock walls osm-20804300-466aa400f2779f56,
// osm-1388417330-5e41a04c513e187e and osm-18047380-a35b6bb4fae52b1c.
const excluded = [
  'osm-1388427630-ad93f98f5abd95ec',
  'epfl1808-1755',
  'epfl1808-1760',
]
const marker = /data-san-simeon-1913-evidence/
const edition = editionSlot('1913')
const tile = new VectorTile(new Pbf(readFileSync(new URL('../public/city/tiles/16/35011/23461.pbf', import.meta.url))))
const buildings = tile.layers.buildings
const features = Array.from({ length: buildings.length }, (_, i) => buildings.feature(i))
const active = features.filter(({ properties: { first, last } }) => first <= edition && last >= edition)

/** A closed ring rotated to start at the given vertex. The bake may start an unchanged ring at another vertex. */
function startAt(ring, equals) {
  const open = ring.slice(0, -1)
  const index = open.findIndex(equals)
  assert.ok(index >= 0)
  return [...open.slice(index), ...open.slice(0, index), open[index]]
}
const firstVertices = { [portico]: [772, 496], [rotunda]: [1016, 620] }

test('the two church wall controls resolve to distinct bilingual 1913 inspector records', () => {
  for (const [id, modelHeight, firstEdge] of [
    [portico, sanSimeonPorticoHeight, [[772, 496], [868, 416]]],
    [rotunda, 30, [[1016, 620], [1000, 648]]],
  ]) {
    const matches = active.filter(({ properties }) => properties.tier === 'wall' && properties.building_id === id)
    assert.equal(matches.length, 1)
    const [wall] = matches
    const outline = startAt(wall.loadGeometry()[0], ({ x, y }) => x === firstEdge[0][0] && y === firstEdge[0][1])
    assert.deepEqual(outline.slice(0, 2).map(({ x, y }) => [x, y]), firstEdge)
    // The walls keep the dated 1718–38 rebuilding of 1846–c. 1886 in 1913 (i4-followups-recheck.json).
    assert.equal(wall.properties.height_source, 'period-city-persisted')
    assert.equal(wall.properties.event_ids, 'san-simeon-piccolo-rebuilt')
    assert.equal(wall.properties.height_grade, 'C')
    assert.equal(wall.properties.height, modelHeight)
    for (const locale of ['en', 'it']) {
      const html = featureCard('1913', 'ordinary-building', locale, wall.properties)
      assert.match(html, marker)
      const card = html.slice(html.indexOf('data-san-simeon-1913-evidence'))
      assert.match(card, /A 4 011 \(IF56338\)/)
      assert.match(card, /A 4 029 \(IF56356\)/)
      assert.match(card, /musée Albert-Kahn · CC0/)
      assert.match(card, /617a7a43cf8b8968b337e659/)
      assert.match(card, /617a7a43cf8b8968b337e733/)
      assert.ok(card.includes(String(modelHeight).replace('.', locale === 'it' ? ',' : '.') + ' m'))
      for (const grade of locale === 'en' ? ['B · Depicted', 'C · Inferred', 'D · Unresolved'] :
        ['B · Raffigurato', 'C · Inferito', 'D · Da verificare']) assert.ok(card.includes(grade), grade)
      assert.equal(/Dome and lantern in the photographs|Cupola e lanterna nelle fotografie/.test(card), id === rotunda)
      assert.equal(/Visible portico and stairs|Portico e scalinata visibili/.test(card), id === portico)
      assert.equal(/schematic bands|fasce schematiche/.test(card), id === portico)
      assert.equal(/illustrative greys|toni grigi indicativi/.test(card), id === rotunda)
    }
  }
})

test('the close 1913 face mesh follows the photographed wall segments of the production tile', () => {
  const origin = maplibregl.MercatorCoordinate.fromLngLat([12.335, 45.435])
  const scale = origin.meterInMercatorCoordinateUnits()
  const scene = new Scene()
  let zoom = 15.9
  let listener
  const map = {
    getZoom: () => zoom,
    on(event, update) {
      assert.equal(event, 'zoom')
      listener = update
    },
    off(event, update) {
      assert.equal(event, 'zoom')
      assert.equal(listener, update)
      listener = undefined
    },
  }
  for (const era of evidenceEditionIds.filter(id => id !== '1913')) {
    assert.equal(attachSanSimeonFrontage(map, scene, era, origin, scale), undefined)
    assert.equal(listener, undefined)
    assert.equal(scene.children.length, 0)
  }
  const remove = attachSanSimeonFrontage(map, scene, '1913', origin, scale)
  try {
    assert.equal(scene.children.length, 1)
    const [mesh] = scene.children
    assert.equal(mesh.name, 'san-simeon-1913-frontage')
    assert.equal(mesh.visible, false)
    zoom = 17.9
    listener()
    assert.equal(mesh.visible, true)

    const wall = id => active.find(({ properties }) => properties.building_id === id && properties.tier === 'wall')
    function ring(feature) {
      const coordinates = feature.toGeoJSON(35011, 23461, 16).geometry.coordinates[0]
      const first = feature.properties.tier === 'wall' && firstVertices[feature.properties.building_id]
      const tile = feature.loadGeometry()[0]
      const start = first ? tile.findIndex(({ x, y }) => x === first[0] && y === first[1]) : 0
      return startAt(coordinates, (_, index) => index === start).map(point => {
        const p = maplibregl.MercatorCoordinate.fromLngLat(point)
        return new Vector3((p.x - origin.x) / scale, (origin.y - p.y) / scale)
      })
    }
    const porticoRing = ring(wall(portico))
    const rotundaRing = ring(wall(rotunda))
    const position = mesh.geometry.getAttribute('position')
    const colour = mesh.geometry.getAttribute('color')
    function edge(ring, i) {
      const a = ring[i]
      const b = ring[i + 1]
      const tangent = b.clone().sub(a).normalize()
      return { a, b, tangent, outward: new Vector3(-tangent.y, tangent.x, 0), length: a.distanceTo(b) }
    }
    function look(ring, i, u, z, fromOutside = true) {
      const { a, b, outward } = edge(ring, i)
      if (!fromOutside) outward.negate()
      const point = a.clone().lerp(b, u).setZ(z)
      const ray = new Raycaster(point.addScaledVector(outward, .15), outward.negate(), 0, .16)
      const hit = ray.intersectObject(mesh)[0]
      if (!hit) return
      const vertex = hit.face.a
      return new Color(colour.getX(vertex), colour.getY(vertex), colour.getZ(vertex)).getHexString()
    }
    // The portico face is drawn for a 15 m wall and scaled to the wall; the drum band starts above the portico roof.
    const rise = sanSimeonPorticoHeight / 15
    const allowed = [[porticoRing, 0, 0, 1, .08 * rise, 14.75 * rise], [porticoRing, 1, 0, .5, .08 * rise, 11.45 * rise],
      [porticoRing, 3, .5, 1, .08 * rise, 11.45 * rise],
      ...[7, 8, 9, 10, 11, 12].map(i => [rotundaRing, i, 0, 1, 17.5 + sanSimeonPorticoHeight - 15, 29.9])]
    const used = new Set()
    for (let i = 0; i < position.count; i += 3) {
      const vertices = [0, 1, 2].map(offset => new Vector3().fromBufferAttribute(position, i + offset))
      const index = allowed.findIndex(([ring, i, left, right, low, high]) => {
        const { a, tangent, outward, length } = edge(ring, i)
        return vertices.every(vertex => {
          const relative = vertex.clone().sub(a)
          const u = relative.dot(tangent) / length
          return Math.abs(relative.dot(outward) - .06) < .0002 &&
            u >= left - .0002 && u <= right + .0002 && vertex.z >= low - .0002 && vertex.z <= high + .0002
        })
      })
      assert.notEqual(index, -1, `triangle ${i / 3} is outside the documented planes`)
      used.add(index)
    }
    assert.equal(used.size, allowed.length)
    assert.equal(look(porticoRing, 0, .5, .2 * rise), 'bbb5a7')
    assert.equal(look(porticoRing, 0, .5, .3 * rise), 'a29c90')
    assert.equal(look(porticoRing, 0, .25, 13.1 * rise), 'cec7b7')
    assert.equal(look(porticoRing, 0, .5, .2 * rise, false), undefined)
    assert.equal(look(porticoRing, 0, .5, 6 * rise), undefined) // Recesses
    assert.equal(look(porticoRing, 1, .25, 11.25 * rise), 'cec7b7')
    assert.equal(look(porticoRing, 1, .75, 11.25 * rise), undefined)
    assert.equal(look(porticoRing, 2, .5, 11.25 * rise), undefined) // Back
    assert.equal(look(porticoRing, 3, .25, 11.25 * rise), undefined)
    assert.equal(look(porticoRing, 3, .75, 11.25 * rise), 'cec7b7')
    assert.equal(look(rotundaRing, 9, .5, 29.6), 'cec7b7')
    assert.ok(look(rotundaRing, 9, .5, 23))
    assert.notEqual(look(rotundaRing, 9, .5, 23), look(rotundaRing, 10, .5, 23))
    assert.equal(look(rotundaRing, 9, .5, 13), undefined) // Lower wall behind the portico
    assert.equal(look(rotundaRing, 9, .5, sanSimeonPorticoHeight + 1.5), undefined) // Behind the portico roof
    assert.equal(look(rotundaRing, 4, .5, 23), undefined) // Back
    for (const feature of active.filter(({ properties }) => excluded.includes(properties.building_id) ||
      ([portico, rotunda].includes(properties.building_id) && properties.tier !== 'wall'))) {
      const control = ring(feature)
      const z = (feature.properties.height + feature.properties.base) / 2
      for (let i = 0; i < control.length - 1; i++) assert.equal(look(control, i, .5, z), undefined)
    }
    assert.equal(colour.count, position.count)
    zoom = 15.9
    listener()
    assert.equal(mesh.visible, false)
  } finally {
    remove()
  }
  assert.equal(scene.children.length, 0)
  assert.equal(listener, undefined)
})

test('adjacent buildings, roof tiers and other editions lack the church inspector evidence', () => {
  const wall = active.find(({ properties }) => properties.tier === 'wall' && properties.building_id === rotunda).properties
  const excludedTiers = active.filter(({ properties }) => properties.tier !== 'wall' &&
    [portico, rotunda].includes(properties.building_id))
  assert.deepEqual(excludedTiers.map(({ properties }) => properties.tier).sort(), ['ridge', 'roof', 'roof'])
  const neighbours = active.filter(({ properties }) => properties.tier === 'wall' && excluded.includes(properties.building_id))
  // A parcel can reach the tile as more than one wall part.
  assert.equal(new Set(neighbours.map(({ properties }) => properties.building_id)).size, excluded.length)
  for (const locale of ['en', 'it']) {
    for (const feature of [...neighbours, ...excludedTiers]) {
      assert.doesNotMatch(featureCard('1913', 'ordinary-building', locale, feature.properties), marker)
    }
    assert.doesNotMatch(featureCard('1913', 'ordinary-building', locale, { ...wall, base: 1 }), marker)
    assert.doesNotMatch(featureCard('1913', 'ordinary-building', locale, { ...wall, first: edition + 1 }), marker)
    assert.doesNotMatch(featureCard('1913', 'ordinary-building', locale, { ...wall, last: edition - 1 }), marker)
    assert.doesNotMatch(featureCard('1913', 'modern-water', locale, wall), marker)
    for (const era of evidenceEditionIds.filter(id => id !== '1913')) {
      for (const { properties } of features.filter(({ properties }) =>
        properties.tier === 'wall' && [portico, rotunda].includes(properties.building_id))) {
        assert.doesNotMatch(featureCard(era, 'ordinary-building', locale, properties), marker)
      }
    }
  }
})
