import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'
import maplibregl from 'maplibre-gl'
import { Box3, Mesh } from 'three'
import { featureEvidence } from '../src/city-evidence.js'
import { landmarkDefinitions } from '../src/city-landmarks.js'
import { sanMartinoLean, sanMartinoTower, sanMartinoTowerId, sanMartinoId } from '../src/burano-torcello-sites.js'
import { insideRing, tileFeatures } from './support/tile-walls.js'

const input = JSON.parse(readFileSync(new URL('../research/data/islands/burano-torcello.json', import.meta.url), 'utf8'))
const eras = ['1500', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']
const siteIds = Object.keys(input.sites)
const walls = readdirSync(new URL('../public/city/tiles/14/', import.meta.url)).flatMap(x =>
  readdirSync(new URL(`../public/city/tiles/14/${x}/`, import.meta.url)).flatMap(file =>
    tileFeatures(14, Number(x), Number(file.slice(0, -4))).map(feature => ({ feature, x: Number(x), y: Number(file.slice(0, -4)) }))))
  .filter(({ feature }) => feature.properties.tier === 'wall' && feature.properties.island_area === 'burano-torcello')
  .map(({ feature, x, y }) => ({ ...feature.properties, rings: () => {
    const { geometry } = feature.toGeoJSON(x, y, 14)
    return geometry.type === 'Polygon' ? geometry.coordinates : geometry.coordinates.flat()
  } }))
const metres = (/** @type {number[]} */ [a, b], /** @type {number[]} */ [c, d]) => Math.hypot((a - c) * 78100, (b - d) * 111100)

/** A site's model vertices in longitude, latitude and height, placed as src/engraving.js places a landmark. */
function vertices(site, overview = false) {
  const anchor = maplibregl.MercatorCoordinate.fromLngLat(site.coordinate)
  const scale = anchor.meterInMercatorCoordinateUnits()
  const turn = site.bearing * Math.PI / 180
  const points = []
  site.build(overview).traverse(part => {
    if (!(part instanceof Mesh)) return
    const position = part.geometry.attributes.position
    for (let i = 0; i < position.count; i++) {
      const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)]
      const east = x * Math.cos(turn) + y * Math.sin(turn)
      const north = -x * Math.sin(turn) + y * Math.cos(turn)
      const { lng, lat } = new maplibregl.MercatorCoordinate(anchor.x + east * scale, anchor.y - north * scale, 0).toLngLat()
      points.push([lng, lat, z])
    }
  })
  return points
}

test('before 1997 the area draws only its dated landmarks and holds every ordinary building, as the register does', () => {
  const failures = []
  for (const wall of walls) {
    for (let slot = wall.first; slot <= Math.min(wall.last, 5); slot++) {
      if (!input.editions[eras[slot]].keep.includes(wall.building_id)) failures.push(`${wall.building_id}/${eras[slot]}`)
    }
  }
  assert.deepEqual(failures, [])
  // Santa Caterina of Mazzorbo, rebuilt in 1283–1291, stands from 1500; the Cappuccine church of 1533 from c. 1729.
  const standing = id => walls.filter(wall => wall.building_id === id).map(wall => eras[wall.first])
  assert.ok(standing('island-ctrn-cde82aba-f223-4e7f-9ee2-2fdc1f3f5ff8').includes('1500'))
  assert.ok(standing('island-ctrn-1db151eb-2212-4ff3-9bb1-04bd96691831').includes('c1729'))
})

test('1997 draws the islands checked on the 1994–1998 orthophoto, with De Carlo’s housing and without the cleared Mazzorbo site', () => {
  const in1997 = walls.filter(wall => wall.first <= 6 && wall.last >= 6)
  assert.ok(new Set(in1997.map(wall => wall.building_id)).size > 500)
  // De Carlo’s housing on Mazzorbo, built 1986–1995 (first houses summer 1985), stands from 1997 and in no earlier edition.
  const housing = walls.filter(wall => metres([wall.building_lon, wall.building_lat], [12.4106, 45.4869]) < 70)
  assert.ok(housing.length > 10)
  assert.deepEqual(housing.filter(wall => wall.first < 6).map(wall => wall.building_id), [])
  assert.ok(housing.some(wall => wall.first === 6))
  const cleared = walls.filter(wall => wall.building_id === 'island-ctrn-8022a886-1839-44e9-bb18-92ab327fc58d')
  assert.ok(cleared.length && cleared.every(wall => wall.first === 7))
  // The small islands the orthophoto check did not reach stay held.
  assert.deepEqual(in1997.filter(wall => metres([wall.building_lon, wall.building_lat], [12.4336, 45.47764]) < 150).map(wall => wall.building_id), [])
})

test('no island wall stands inside a detailed site’s clearance, so the towers lose their Today blocks', () => {
  const inside = walls.filter(wall => wall.rings().some(ring => ring.slice(0, -1).some(([lng, lat]) => siteIds.some(id => {
    const [outer] = input.sites[id].clearance.coordinates
    // A vertex on the clearance's edge is the wall ending where the model begins.
    return insideRing([lng, lat], outer) && Math.min(...outer.slice(1).map((point, k) => segment([lng, lat], outer[k], point))) > 0.5
  }))))
  assert.deepEqual([...new Set(inside.map(wall => wall.building_id))], [])
  for (const id of ['island-ctrn-d5a7b189-3727-43ee-a03b-a26978603fb8', 'island-osm-way-176657615', 'island-ctrn-d3a7529e-b643-46d6-a72a-922f76bc4d30']) {
    assert.ok(!walls.some(wall => wall.building_id === id), id)
  }
})

/** Metres from a point to a segment. */
function segment(point, a, b) {
  const [px, py] = [(point[0] - a[0]) * 78100, (point[1] - a[1]) * 111100]
  const [bx, by] = [(b[0] - a[0]) * 78100, (b[1] - a[1]) * 111100]
  const length = bx ** 2 + by ** 2
  const t = length ? Math.max(0, Math.min(1, (px * bx + py * by) / length)) : 0
  return Math.hypot(px - t * bx, py - t * by)
}

test('each detailed site’s model stands within the clearance the bake cuts for it', () => {
  for (const era of eras) {
    for (const site of landmarkDefinitions(era).filter(({ id }) => siteIds.includes(id))) {
      const [outer] = input.sites[site.id].clearance.coordinates
      // The leaning tower overhangs above the neighbouring roofs, so its clearance holds it up to 15 m.
      const low = vertices(site).filter(([, , z]) => site.id !== sanMartinoTowerId || z <= 15)
      const out = low.filter(([lng, lat]) => !insideRing([lng, lat], outer) &&
        Math.min(...outer.slice(1).map((point, k) => segment([lng, lat], outer[k], point))) > 0.1)
      assert.deepEqual(out.slice(0, 3), [], `${era} ${site.id}`)
    }
  }
})

test('the sites follow their dated states: Torcello in every edition, San Martino rebuilt from c. 1729', () => {
  for (const era of eras) {
    const ids = landmarkDefinitions(era).map(({ id }) => id)
    for (const id of ['torcello-cathedral', 'torcello-bell-tower', 'santa-fosca', sanMartinoTowerId]) assert.ok(ids.includes(id), `${era} ${id}`)
    assert.equal(ids.includes(sanMartinoId), era !== '1500', era)
    // A detailed site after 900 is graded A, B or C in every attribute, with its sources.
    for (const id of ids.filter(id => siteIds.includes(id))) {
      const record = featureEvidence(era, id)
      for (const [attribute, { grade, sourceIds }] of Object.entries(record.attributes)) {
        assert.match(grade, /^[ABC]$/, `${era} ${id} ${attribute}`)
        assert.ok(sourceIds.length, `${era} ${id} ${attribute}`)
      }
    }
  }
})

test('San Martino’s tower leans south by the surveyed tangent from 1913, stands plumb from c. 1729 and has its predecessor in 1500', () => {
  const tower = era => landmarkDefinitions(era).find(({ id }) => id === sanMartinoTowerId)
  const top = era => {
    const points = vertices(tower(era))
    const peak = Math.max(...points.map(([, , z]) => z))
    const foot = maplibregl.MercatorCoordinate.fromLngLat(tower(era).coordinate).toLngLat()
    // The centre of the finial's top.
    const tip = points.filter(([, , z]) => z > peak - 0.2)
    const [lng, lat] = [0, 1].map(k => tip.reduce((sum, point) => sum + point[k], 0) / tip.length)
    return { peak, south: (foot.lat - lat) * 111319.49, west: (foot.lng - lng) * 111319.49 * Math.cos(foot.lat * Math.PI / 180) }
  }
  for (const era of ['1913', '1997', 'today']) {
    const { peak, south, west } = top(era)
    assert.ok(Math.abs(peak - sanMartinoTower.height * Math.cos(Math.atan(sanMartinoLean.south))) < 0.05, `${era} ${peak}`)
    // 0.0643 over the 53 m tower puts the spire about 3.4 m south of the foot and 5 cm west.
    assert.ok(Math.abs(south - sanMartinoTower.height * Math.sin(Math.atan(sanMartinoLean.south))) < 0.1, `${era} ${south}`)
    assert.ok(west > 0 && west < 0.15, `${era} ${west}`)
  }
  for (const era of ['c1729', '1846', 'c1863', 'c1886']) {
    const { south, west } = top(era)
    assert.ok(Math.abs(south) < 0.01 && Math.abs(west) < 0.01, era)
  }
  const finials = era => tower(era).build(false).children.map(({ material }) => material.name)
  assert.ok(!finials('c1729').includes('landmark-bronze') && !finials('c1729').includes('landmark-iron'))
  for (const era of ['1846', 'c1863']) assert.ok(finials(era).includes('landmark-bronze'), era)
  for (const era of ['c1886', '1913', '1997', 'today']) assert.ok(finials(era).includes('landmark-iron'), era)
  const earlier = new Box3().setFromObject(tower('1500').build(false))
  assert.ok(earlier.max.z < 45 && earlier.max.z > 40)
})
