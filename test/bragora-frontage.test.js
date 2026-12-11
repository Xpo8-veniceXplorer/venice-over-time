import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { VectorTile } from '@mapbox/vector-tile'
import maplibregl from 'maplibre-gl'
import Pbf from 'pbf'
import { BufferGeometry, Float32BufferAttribute, Mesh, Raycaster, Scene, Vector3 } from 'three'
import { attachBragoraFrontage, bragora1913 } from '../src/bragora-1913-frontage.js'
import { evidenceEditionIds } from '../src/city-evidence.js'
import { featureCard } from '../src/review-reader.js'
import { editionSlot } from '../src/evidence-editions.js'

const wallId = 'osm-19269730-85198f5bbbd31cdc'
// The 1808 parcel that replaced the neighbouring stock palace osm-19269730-eafcd965bbf33646 from 1846.
const palaceId = 'epfl1808-9491'
const marker = /data-bragora-frontage-evidence/
const edition = editionSlot('1913')
const tile = new VectorTile(new Pbf(readFileSync(new URL('../public/city/tiles/16/35015/23462.pbf', import.meta.url))))
const buildings = tile.layers.buildings
const wallFeatures = Array.from({ length: buildings.length }, (_, i) => buildings.feature(i))
  .filter(({ properties: { tier, first, last } }) => tier === 'wall' && first <= edition && last >= edition)
const walls = wallFeatures.map(({ properties }) => properties)

test('the selected 1913 block shows evidence for the photographed frontage in both languages', () => {
  const wall = walls.find(({ building_id }) => building_id === wallId)
  assert.equal(wall.height, 5)
  assert.equal(wall.height, bragora1913.height)
  assert.equal(wall.height_grade, 'D')
  for (const [locale, date, grades] of [
    ['en', /October 1912/, ['B · Depicted', 'C · Inferred', 'D · Unresolved']],
    ['it', /ottobre 1912/, ['B · Raffigurato', 'C · Inferito', 'D · Da verificare']],
  ]) {
    const card = featureCard('1913', 'ordinary-building', locale, wall)
    assert.match(card, marker)
    assert.match(card, date)
    assert.match(card, /Campo Bandiera e Moro/)
    assert.match(card, /5 m/)
    assert.match(card, /approximate positions and dimensions|posizioni e dimensioni indicative/)
    assert.match(card, /northern part of the west elevation|tratto nord del prospetto ovest/)
    assert.match(card, /southern part of the west elevation|tratto sud del prospetto ovest/)
    assert.match(card, /A 4 010 \(IF56337\)/)
    assert.match(card, /place-bandiera-et-moro\/617a7a43cf8b8968b337e658/)
    assert.match(card, /musée Albert-Kahn · CC0/)
    assert.doesNotMatch(card, /data-appearance-evidence/)
    for (const grade of grades) assert.ok(card.includes(grade), grade)
  }
})

const { MercatorCoordinate } = maplibregl
const origin = MercatorCoordinate.fromLngLat([12.335, 45.435])
const scale = origin.meterInMercatorCoordinateUnits()

test('the 1913 scene mounts only the west segment and releases it on removal', () => {
  const wall = wallFeatures.find(({ properties }) => properties.building_id === wallId)
  const [ring] = wall.toGeoJSON(35015, 23462, 16).geometry.coordinates
  const west = ring.filter(([lng]) => lng < 12.34692).sort((a, b) => b[1] - a[1])
  assert.deepEqual(bragora1913.edge, west)
  const [north, south] = west.map(coordinate => MercatorCoordinate.fromLngLat(coordinate))
  const anchor = new Vector3((north.x - origin.x) / scale, (origin.y - north.y) / scale, 0)
  const edge = new Vector3((south.x - north.x) / scale, (north.y - south.y) / scale, 0)
  const inward = new Vector3(-edge.y, edge.x, 0).normalize()
  const at = (u, depth, z) => anchor.clone().addScaledVector(edge, u).addScaledVector(inward, depth).setZ(z)

  const scene = new Scene()
  const listeners = new Map()
  let zoom = 16
  const map = { getZoom: () => zoom, on: (event, handler) => listeners.set(event, handler),
    off: (event, handler) => { assert.equal(listeners.get(event), handler); listeners.delete(event) } }
  for (const era of evidenceEditionIds.filter(id => id !== '1913')) {
    assert.equal(attachBragoraFrontage(map, scene, era, origin, scale), undefined)
  }
  assert.equal(scene.children.length, 0)
  const remove = attachBragoraFrontage(map, scene, '1913', origin, scale)
  const [mesh] = scene.children
  assert.equal(mesh.visible, false)
  zoom = 17
  listeners.get('zoom')()
  assert.equal(mesh.visible, true)

  const vertices = mesh.geometry.getAttribute('position')
  for (let i = 0; i < vertices.count; i++) {
    const position = new Vector3().fromBufferAttribute(vertices, i).sub(anchor)
    const u = position.dot(edge) / edge.lengthSq()
    const depth = position.dot(inward)
    assert.ok(u > 0 && u < .641, `outside the photographed part at ${u}`)
    assert.ok(depth > -.11 && depth < 1.121, `outside the wall and roof strip at ${depth}`)
    assert.ok(position.z >= 0)
    if (depth < 0) assert.ok(position.z <= wall.properties.height)
  }

  const wallRay = (u, z) => new Raycaster(at(u, -1, z), inward).intersectObject(mesh)[0]?.distance
  for (const z of [2.35, 3.55, 4.65]) assert.ok(wallRay(.60, z) < .93)
  for (const u of [.30, .455]) assert.ok(wallRay(u, .40) < .93)
  assert.ok(wallRay(.05, .85) > .94, 'the laundry-covered ground wall has no inferred opening')
  assert.equal(wallRay(.80, 2.35), undefined)

  // Compare the added strip and projections to the shipped proxy roof.
  const chunk = JSON.parse(gunzipSync(readFileSync(new URL('../public/roofscape/540_-540.json.gz', import.meta.url))))
  const batch = chunk.find(([first, last, , , , key, refs]) => first === edition && last === edition &&
    (Array.isArray(key) ? key : refs)?.some(([id]) => id === wallId))
  const [, start, count] = (Array.isArray(batch[5]) ? batch[5] : batch[6]).find(([id]) => id === wallId)
  const roofGeometry = new BufferGeometry()
  roofGeometry.setAttribute('position', new Float32BufferAttribute(batch[3].slice(start, start + count)
    .map((value, i) => value / 16 + [540, -540, 0][i % 3]), 3))
  const roof = new Mesh(roofGeometry)
  const top = (object, u) => new Raycaster(at(u, .55, 20), new Vector3(0, 0, -1)).intersectObject(object)[0]?.point.z
  for (const u of [.16, .36, .555]) assert.ok(top(mesh, u) - top(roof, u) > .23, `dormer at ${u}`)
  for (const u of [.06, .28, .47, .62]) {
    const lift = top(mesh, u) - top(roof, u)
    assert.ok(lift > .02 && lift < .07, `roof strip offset at ${u}`)
  }
  assert.equal(top(mesh, .80), undefined)
  roofGeometry.dispose()
  roof.material.dispose()

  let disposed = 0
  mesh.geometry.addEventListener('dispose', () => disposed++)
  mesh.material.addEventListener('dispose', () => disposed++)
  remove()
  assert.equal(disposed, 2)
  assert.equal(listeners.size, 0)
  assert.equal(scene.children.length, 0)
})

test('the Bragora source stays off other editions, roof tiers and the neighbouring palace', () => {
  const wall = walls.find(({ building_id }) => building_id === wallId)
  const palace = walls.find(({ building_id }) => building_id === palaceId)
  assert.ok(palace)
  const excludedPicks = [palace, { ...wall, tier: 'roof' }, { ...wall, base: 5 }, { ...wall, first: edition + 1 }]
  for (const locale of ['en', 'it']) {
    for (const pick of excludedPicks) assert.doesNotMatch(featureCard('1913', 'ordinary-building', locale, pick), marker)
    for (const era of evidenceEditionIds.filter(id => id !== '1913')) {
      assert.doesNotMatch(featureCard(era, 'ordinary-building', locale, wall), marker)
    }
  }
})
