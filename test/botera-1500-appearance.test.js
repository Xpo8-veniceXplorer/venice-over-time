import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { botera1500Appearance, evidenceEditionIds } from '../src/city-evidence.js'
import { featureCard } from '../src/review-reader.js'

const { wallId } = botera1500Appearance
const layer = new VectorTile(new Pbf(readFileSync(new URL('../public/city/tiles/16/35014/23461.pbf', import.meta.url)))).layers.buildings
const walls = Array.from({ length: layer.length }, (_, i) => layer.feature(i).toGeoJSON(35014, 23461, 16))
const target = walls.find(({ properties: p }) => p.building_id === wallId && p.tier === 'wall' && p.first <= 0 && p.last >= 0)

test('Botera appearance note uses the registered released wall and retains grade D', () => {
  assert.ok(target)
  const ring = target.geometry.coordinates[0]
  const edge = [[12.34228134, 45.43860145], [12.34224379, 45.43849512]]
  assert.ok(ring.some((a, i) => edge.every((point, j) => point.every((v, k) => Math.abs(v - ring[(i + j) % ring.length][k]) < 1e-7))))
  for (const locale of ['en', 'it']) {
    const card = featureCard('1500', 'ordinary-building', locale, { ...target.properties, facade_id: botera1500Appearance.facadeId })
    const appearance = card.split(`<dt>${locale === 'it' ? 'Aspetto' : 'Appearance'}</dt>`)[1].split('</dd>')[0]
    assert.match(appearance, /<summary>D ·/)
    assert.match(appearance, /6281\/A/)
    assert.match(appearance, /B:/)
    assert.match(appearance, /C:/)
    assert.match(appearance, /D:/)
    assert.match(appearance, /0 m²/)
    assert.match(appearance, /137\/131#page=30/)
    assert.match(appearance, /37684/)
  }
})

test('Botera note stays out of other editions, shells, roof picks and generic records', () => {
  for (const locale of ['en', 'it']) {
    for (const era of evidenceEditionIds.filter(era => era !== '1500'))
      assert.doesNotMatch(featureCard(era, 'ordinary-building', locale, { ...target.properties, facade_id: botera1500Appearance.facadeId }), /6281\/A/)
    for (const properties of [
      {},
      { ...target.properties, building_id: 'osm-19269730-d05e8c06d544d808' },
      { ...target.properties, building_id: 'south-arcade-control' },
      { ...target.properties, tier: 'roof' },
    ]) assert.doesNotMatch(featureCard('1500', 'ordinary-building', locale, properties), /6281\/A/)
    const baseline = featureCard('1500', 'ordinary-building', locale, { ...target.properties, building_id: 'control' })
    const candidate = featureCard('1500', 'ordinary-building', locale, { ...target.properties, facade_id: botera1500Appearance.facadeId })
    for (const name of locale === 'it' ? ['Altezza', 'Tetto'] : ['Height', 'Roof']) {
      const attribute = html => html.split(`<dt>${name}</dt>`)[1].split('</dd>')[0]
      assert.equal(attribute(candidate), attribute(baseline))
    }
  }
})

test('actual ordinary surface resolver excludes same-ID other faces, reverse and roof rays', async () => {
  const { pickBoteraSurface } = await import('../src/engraving.js')
  const { Matrix4, Ray, Vector3 } = await import('three')
  const { default: maplibregl } = await import('maplibre-gl')
  const origin = maplibregl.MercatorCoordinate.fromLngLat(botera1500Appearance.endpoints[0])
  const scale = origin.meterInMercatorCoordinateUnits()
  const matrix = new Matrix4().set(scale, 0, 0, origin.x, 0, -scale, 0, origin.y, 0, 0, scale, 0, 0, 0, 0, 1)
  const local = (coordinate, height) => {
    const m = maplibregl.MercatorCoordinate.fromLngLat(coordinate, height)
    return new Vector3((m.x - origin.x) / scale, -(m.y - origin.y) / scale, m.z / scale)
  }
  const wall = { ...target, layer: { id: 'city-buildings', type: 'fill-extrusion', paint: {
    'fill-extrusion-height': 10, 'fill-extrusion-base': 0,
  } } }
  const [a, b] = botera1500Appearance.endpoints.map(point => local(point, 5))
  const center = a.clone().add(b).multiplyScalar(0.5)
  const normal = new Vector3(-(b.y - a.y), b.x - a.x, 0).normalize()
  const rayFrom = offset => new Ray(center.clone().add(offset), offset.clone().negate().normalize())
  const rays = [rayFrom(normal.clone().multiplyScalar(20)), rayFrom(normal.clone().multiplyScalar(-20))]
  const results = rays.map(ray => pickBoteraSurface('1500', ray, [wall], matrix))
  assert.equal(results.filter(Boolean).length, 1)
  const positive = results.find(Boolean)
  for (const locale of ['en', 'it']) assert.match(featureCard('1500', 'ordinary-building', locale, positive), /6281\/A/)
  const roofRay = new Ray(center.clone().setZ(30), new Vector3(0, 0, -1))
  const otherCenter = local(target.geometry.coordinates[0][3], 5)
  const otherRay = new Ray(otherCenter.clone().add(new Vector3(20, 0, 0)), new Vector3(-1, 0, 0))
  for (const ray of [rays[results.findIndex(result => !result)], roofRay, otherRay]) {
    const picked = pickBoteraSurface('1500', ray, [wall], matrix)
    assert.equal(picked, undefined)
    for (const locale of ['en', 'it']) assert.doesNotMatch(featureCard('1500', 'ordinary-building', locale, picked ?? wall.properties), /6281\/A/)
  }
  assert.equal(pickBoteraSurface('1500', rays[results.findIndex(Boolean)], [wall], matrix, { distance: 1 }), undefined)
})
