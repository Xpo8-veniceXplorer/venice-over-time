import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import { GeoJSONVT } from '@maplibre/geojson-vt'
import { featureFilter, validateStyleMin } from '@maplibre/maplibre-gl-style-spec'
import maplibre from 'maplibre-gl'
import Pbf from 'pbf'
import { evidenceAttributes, evidenceEditionIds, featureEvidence } from '../src/city-evidence.js'
import { cityStyle } from '../src/city-style.js'
import { featureCard } from '../src/review-reader.js'

globalThis.location ??= new URL('https://example.org')

const read = path => readFileSync(new URL('../' + path, import.meta.url))
const packet = JSON.parse(read('research/data/district-work/giudecca-1846-scene.json'))
const revisions = JSON.parse(read('public/city/revisions.geojson'))
const layerId = 'city-giudecca-1846-ground'
const probes = new Map([
  ['giudecca-1846-san-biagio-garden', [12.31914501, 45.42821576]],
  ['giudecca-1846-convertite-quay-courts', [12.3220554, 45.42761292]],
  ['giudecca-1846-palada-south-bank-east-range', [12.32788643, 45.42453233]],
])
const expected = new Map([
  ['giudecca-1846-san-biagio-garden', 'CBDNBB'],
  ['giudecca-1846-convertite-quay-courts', 'CBDDDB'],
  ['giudecca-1846-palada-south-bank-east-range', 'CBDDDB'],
])

function tileAt(lonLat, zoom) {
  const point = maplibre.MercatorCoordinate.fromLngLat(lonLat)
  const [x, y] = [point.x * 2 ** zoom, point.y * 2 ** zoom]
  return { x: Math.floor(x), y: Math.floor(y), offset: [x % 1, y % 1] }
}

function inside([x, y], ring) {
  let result = false
  for (let i = 1; i < ring.length; i++) {
    const [ax, ay] = ring[i - 1]
    const [bx, by] = ring[i]
    if ((ay > y) !== (by > y) && x < ax + (y - ay) * (bx - ax) / (by - ay)) result = !result
  }
  return result
}

test('the three Combatti surfaces are flat, inspectable 1846 revisions with six bilingual grades', () => {
  const baked = revisions.features.filter(feature => expected.has(feature.properties.id))
  assert.deepEqual(baked, packet.features)
  assert.equal(baked.length, 3)
  for (const { geometry, properties } of baked) {
    const { id, first, last, kind } = properties
    assert.equal(geometry.type, 'Polygon')
    assert.deepEqual([first, last], [2, 2])
    assert.match(kind, /^giudecca-1846-(garden|group)$/)
    for (const ring of geometry.coordinates) assert.deepEqual(ring[0], ring.at(-1))
    const record = featureEvidence('1846', id)
    assert.equal(record.state, 'present')
    assert.deepEqual(Object.keys(record.attributes), evidenceAttributes)
    assert.equal(Object.values(record.attributes).map(({ grade }) => grade).join(''), expected.get(id))
    for (const attribute of Object.values(record.attributes)) {
      assert.ok(attribute.note.en && attribute.note.it && attribute.note.en !== attribute.note.it)
      assert.ok(attribute.sourceIds.every(source => source.startsWith('giudecca-')))
    }
    assert.equal(record.attributes.position.sourceIds.length, 2)
    for (const lang of ['en', 'it']) {
      const card = featureCard('1846', id, lang)
      assert.ok(card.includes(record.form[lang]))
      assert.match(card, /commons\.wikimedia\.org\/\?curid=12122596[36]/)
      assert.match(card, /openstreetmap\.org\/copyright/)
    }
  }
})

test('the normal 1846 style places the source plans under buildings and keeps reference modes separate', () => {
  const style = cityStyle('1846')
  const layer = style.layers.find(item => item.id === layerId)
  assert.deepEqual(validateStyleMin(style), [])
  assert.equal(layer.source, 'revisions')
  assert.equal(layer.minzoom, 13)
  assert.equal(layer.type, 'fill')
  const layers = style.layers.map(item => item.id)
  assert.ok(layers.indexOf('city-water') < layers.indexOf(layerId))
  assert.ok(layers.indexOf(layerId) < layers.indexOf('city-buildings'))
  for (const edition of evidenceEditionIds.filter(id => id !== '1846')) {
    assert.ok(!cityStyle(edition).layers.some(item => item.id === layerId))
  }
  for (const mode of ['cadastre', 'tracings']) {
    assert.ok(!cityStyle('1846', { [mode]: true }).layers.some(item => item.id === layerId))
  }
  assert.ok(cityStyle('1846', { grade: 'date' }).layers.some(item => item.id === layerId))
  const matches = featureFilter(layer.filter).filter
  const { EXTENT } = maplibre
  const index = new GeoJSONVT(revisions, { extent: EXTENT, maxZoom: 18,
    tolerance: EXTENT * 0.375 / 512, buffer: EXTENT * 128 / 512 })
  for (const [id, point] of probes) for (const zoom of [13, 14, 15, 16, 18]) {
    const { x, y, offset } = tileAt(point, zoom)
    const [feature] = index.getTile(zoom, x, y).features.filter(item => item.tags.id === id)
    assert.ok(matches({ zoom }, { type: feature.type, properties: feature.tags }), `${id} z${zoom}`)
    assert.ok(feature.geometry.some(ring => inside(offset.map(value => value * EXTENT), ring)), `${id} z${zoom}`)
  }
})

test('the 1846 omission removes entire walls and vector roof tiers while retaining the quay wall', () => {
  const zoom = 16
  const tiles = [
    [12.32704132, 45.42412582], [12.32695556, 45.42407356], [12.33050786, 45.42504292],
    [12.32966196, 45.42553889],
  ].map(point => {
    const { x, y } = tileAt(point, zoom)
    const layer = new VectorTile(new Pbf(read(`public/city/tiles/${zoom}/${x}/${y}.pbf`))).layers.buildings
    return Array.from({ length: layer.length }, (_, index) => layer.feature(index).properties)
  }).flat()
  const active = (properties, edition) => properties.first <= edition && edition <= properties.last
  for (const id of packet.omitStock) {
    const found = tiles.filter(properties => properties.building_id === id)
    // The two Palada garden proxies are withheld through c. 1863. The period mask retires one of them in c. 1863 and
    // c. 1886 as well, so it stands again only from 1913 (research/data/period-city/giudecca-period-mask.json).
    const nextEdition = id === 'osm-19269850-a206ae60ff3cfe4c' ? 5 : 4
    assert.ok(found.some(properties => properties.tier === 'wall' && active(properties, nextEdition)), id)
    assert.ok(found.some(properties => properties.tier === 'roof' && active(properties, nextEdition)), id)
    assert.ok(!found.some(properties => active(properties, 2)), id)
  }
  assert.ok(tiles.some(properties => properties.building_id === 'osm-23828290-e5d7a6c83c9af12d' &&
    properties.tier === 'wall' && active(properties, 2)))
})
