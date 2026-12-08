import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { VectorTile } from '@mapbox/vector-tile'
import { featureFilter } from '@maplibre/maplibre-gl-style-spec'
import Pbf from 'pbf'
import { Box3, Raycaster, Vector3 } from 'three'
import { cityStyle } from '../src/city-style.js'
import { landmarkDefinitions } from '../src/city-landmarks.js'
import { frari1913Id } from '../src/frari-1913.js'
import { featureCard } from '../src/review-reader.js'

globalThis.location ??= new URL('https://example.com')
const assets = new URL('../public/', import.meta.url)
const outer = 'osm-1575710792-f6fa751025c864d2'
const neighbor = 'osm-18047380-b0c96d9fb5c3140d'
const { buildings } = new VectorTile(new Pbf(readFileSync(new URL('city/tiles/16/35011/23462.pbf', assets)))).layers
const features = Array.from({ length: buildings.length }, (_, i) => buildings.feature(i))
const stock = features.filter(({ properties }) => [frari1913Id, outer].includes(properties.building_id))

function visible(era, zoom, candidates, options) {
  return cityStyle(era, options).layers.filter(layer => layer.type === 'fill-extrusion' &&
    layer.source === 'buildings' && zoom >= (layer.minzoom ?? 0) && zoom < (layer.maxzoom ?? 24)).flatMap(layer => {
    const { filter } = featureFilter(layer.filter)
    return candidates.filter(feature => filter({ zoom }, feature))
  })
}

test('the two 1913 stock parts leave source anchors but no overlapping extrusions', () => {
  assert.deepEqual(stock.filter(({ properties: { first, last } }) => first <= 5 && last >= 5)
    .map(({ properties: p }) => [p.building_id, p.tier, p.first, p.last, p.landmark_anchor]), [
    [frari1913Id, 'wall', 5, 5, frari1913Id], [outer, 'wall', 5, 5, frari1913Id],
  ])
  for (const zoom of [14.8, 16, 18]) {
    assert.deepEqual(visible('1913', zoom, stock), [])
    assert.deepEqual(visible('1913', zoom, stock, { grade: 'height' }), [])
    // From 1500 the church parcel carries the components back with their Today heights: the tagged
    // 61 m crown and the outer shaft at its 55 m extract height, no longer capped at 38 m.
    // From 1500 to c. 1886 the bell tower follows the citywide tower rule (research/data/period-city/bell-towers.json): the tagged
    // part stands at its eaves, 60 m, under its 1 m pyramidal cap with overview spire tiers, and the outer part ends flat
    // at 55 m. 1997 and Today keep the generated roof.
    for (const era of ['1500', 'c1886']) {
      const drawn = visible(era, zoom, stock).map(({ properties: p }) => [p.building_id, p.tier, p.height])
      assert.deepEqual(drawn.filter(([, tier]) => tier !== 'spire-overview'), [[frari1913Id, 'wall', 60], [outer, 'wall', 55]])
      assert.ok(drawn.every(([id, tier, height]) => tier !== 'spire-overview' || (id === frari1913Id && height > 60 && height <= 61)))
    }
    for (const era of ['1997', 'today']) {
      assert.deepEqual(visible(era, zoom, stock).map(({ properties: p }) => [p.building_id, p.tier, p.height]), [
        [frari1913Id, 'wall', 61], [outer, 'wall', 55], [frari1913Id, 'roof', 61.95], [outer, 'roof', 55.95],
      ])
    }
  }
  const { packets } = JSON.parse(readFileSync(new URL('reviews/building-draws.json', assets)))
  const packet = packets.find(({ eraId, area }) => eraId === '1913' && area === 'san-polo')
  const draw = packet.ordinary
  assert.deepEqual(draw[19], [frari1913Id, 12.326444, 45.436668])
  assert.deepEqual(draw[15], [neighbor, 12.325824, 45.436323])
  // The 1808 parcels replace the neighbouring stock wall in 1913. The frozen draw names its successor.
  assert.deepEqual(visible('1913', 18, features.filter(({ properties }) => properties.building_id === neighbor)), [])
  const successor = packet.frozen.successors[neighbor]
  const nearby = visible('1913', 18, features.filter(({ properties }) => properties.building_id === successor))
  assert.ok(nearby.some(({ properties }) => properties.tier === 'wall' && properties.height_source === 'epfl-1808-parcels'))
})

// The tagged part's pyramidal cap and the outer part's flat top before 1913.
const FRARI_CAPS = 24

test('the two stock roof meshes are omitted only in 1913, and are capped or flat before 1913', () => {
  const batches = JSON.parse(gunzipSync(readFileSync(new URL('roofscape/-1080_0.json.gz', assets))))
  function roofTriangles(edition) {
    return batches.filter(([first, last]) => first <= edition && edition <= last).reduce((count, [,,, vertices]) => {
      for (let i = 0; i < vertices.length; i += 9) {
        const [x, y, z] = vertices.slice(i, i + 3)
        if (z >= 38 * 16 && Math.hypot(x - 6598, y - 2970) < 125) count++
      }
      return count
    }, 0)
  }
  // The flat tops of 1500–c. 1886 (bell-towers.json) and the generated roofs of 1997 and Today.
  assert.deepEqual([0, 4, 5, 6, 7].map(roofTriangles), [FRARI_CAPS, FRARI_CAPS, 0, 85, 85])
})

test('the 1913 model has a filled shaft, open belfry, raised terrace and inset crown at both zoom levels', () => {
  const tower = era => landmarkDefinitions(era).find(({ id }) => id === frari1913Id)
  for (const era of ['1500', 'c1886', '1997', 'today']) assert.equal(tower(era), undefined)
  for (const overview of [true, false]) {
    const definition = tower('1913')
    assert.equal(definition.checkExtrusions, true)
    const model = definition.build(overview)
    const bounds = new Box3().setFromObject(model)
    assert.ok(Math.abs(bounds.min.z) < 0.01)
    assert.ok(Math.abs(bounds.max.z - 69.6) < 0.01)
    const ray = (from, direction) => new Raycaster(new Vector3(...from), new Vector3(...direction))
      .intersectObject(model, true)[0]
    for (const x of [-2.02, 0, 2.02]) assert.equal(ray([x, 12, 52.4], [0, -1, 0]), undefined)
    assert.ok(ray([1.01, 12, 52.4], [0, -1, 0]))
    assert.ok(ray([0, 12, 49.5], [0, -1, 0]))
    assert.ok(Math.abs(ray([4.35, 0, 71], [0, 0, -1]).point.z - 56.6) < 0.01)
    const cap = ray([0, 2, 71], [0, 0, -1]).point.z
    assert.ok(cap > 62 && cap < 64)
  }
})

test('the Frari record distinguishes modern levels from the approximate overall height in both languages', () => {
  for (const [locale, expected] of [
    ['en', ['Frari campanile', '50.45 m', '56.60 m', 'c. 70 m', 'overall tower', 'finial height', 'roof covering', 'tilt']],
    ['it', ['Campanile dei Frari', '50,45 m', '56,60 m', 'circa 70 m', 'altezza complessiva', 'coronamento metallico', 'manto di copertura', 'inclinazione']],
  ]) {
    const card = featureCard('1913', frari1913Id, locale, { id: frari1913Id })
    for (const text of [...expected, frari1913Id, '/records/1127517', 'venezia00molm/page/36']) assert.ok(card.includes(text), text)
    assert.equal(featureCard('1997', 'ordinary-building', locale, { building_id: frari1913Id }).includes('/records/1127517'), false)
    assert.equal(featureCard('1913', 'ordinary-building', locale, { building_id: neighbor }).includes('/records/1127517'), false)
  }
})
