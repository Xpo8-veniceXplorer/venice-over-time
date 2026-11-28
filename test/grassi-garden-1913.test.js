import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { VectorTile } from '@mapbox/vector-tile'
import maplibregl from 'maplibre-gl'
import Pbf from 'pbf'
import { grassiGarden1913 as garden } from '../src/grassi-garden-1913.js'
import { featureCard, fixedSampleDisposition } from '../src/review-reader.js'
import { roofscapeBuffers } from '../src/roofscape.js'
import { wallAt } from './support/tile-walls.js'

const file = path => readFileSync(new URL('../public/' + path, import.meta.url))
const anchor = [12.328372, 45.434016]
const palace = [12.32794, 45.43377]

test('draw 29 omits just the theatre wall, cap and ridge in 1913', () => {
  const { packets } = JSON.parse(file('reviews/building-draws.json'))
  const draw = packets.find(row => row.eraId === '1913' && row.area === 'san-marco')
  assert.deepEqual(draw.ordinary[garden.draw - 1], [garden.id, ...anchor])
  const { x, y } = maplibregl.MercatorCoordinate.fromLngLat(anchor)
  for (const z of [12, 13, 14, 15, 16]) {
    const tile = file(`city/tiles/${z}/${Math.floor(x * 2 ** z)}/${Math.floor(y * 2 ** z)}.pbf`)
    const { buildings } = new VectorTile(new Pbf(Uint8Array.from(tile))).layers
    const properties = Array.from({ length: buildings.length }, (_, i) => buildings.feature(i).properties)
    // From 1846 the 1808 parcel epfl1808-11055 stands on the later theatre site. The 1913 omission
    // of draw 29 also cuts the parcel, so the garden at the draw anchor stays open.
    if (z === 16) {
      assert.equal(wallAt(anchor, 4, z, true)?.properties.building_id, 'epfl1808-11055')
      assert.equal(wallAt(anchor, 5, z, true), undefined)
      const neighbour = properties.find(p => p.building_id === 'osm-19269730-3bc6cc183926c8f5' && p.tier === 'wall')
      assert.match(wallAt([neighbour.building_lon, neighbour.building_lat], 5, z).properties.building_id, /^epfl1808-/)
    }
    for (const [id, edition, expected] of [
      [garden.id, 4, []],
      ['epfl1808-11055', 4, ['wall', 'roof', 'ridge']],
      [garden.id, 5, []],
      [garden.id, 6, ['wall', 'roof', 'ridge']],
      // The CTRN eaves now measure this neighbour at 7.21 m, so from 1846 its 1808 parcel replaces it.
      ['osm-19269730-3bc6cc183926c8f5', 5, []],
    ]) {
      const tiers = properties.filter(p => p.building_id === id && p.first <= edition && edition <= p.last)
        .map(p => p.tier)
      // The L-shaped parcel draws its inset ridge cap as two parts. The ridge layer draws from zoom 14.5,
      // so the z12 and z13 tiles omit it.
      assert.deepEqual(id.startsWith('epfl1808-') ? [...new Set(tiers)] : tiers,
        expected.filter(tier => z >= 14 || tier !== 'ridge'), `tile zoom ${z}, edition ${edition}, ${id}`)
    }
  }
})

function roofOver(coordinate, edition, index, chunk) {
  const origin = maplibregl.MercatorCoordinate.fromLngLat(index.origin)
  const point = maplibregl.MercatorCoordinate.fromLngLat(coordinate)
  const [, chunkX, chunkY] = index.chunks.find(row => row[0] === chunk)
  const scale = origin.meterInMercatorCoordinateUnits()
  const x = (point.x - origin.x) / scale - chunkX
  const y = (origin.y - point.y) / scale - chunkY
  const batches = JSON.parse(gunzipSync(file(`roofscape/${chunk}.json.gz`)))
  const { positions } = roofscapeBuffers(batches, edition, index.quantization)
  const edge = (ax, ay, bx, by) => (bx - ax) * (y - ay) - (by - ay) * (x - ax)
  for (let i = 0; i < positions.length; i += 9) {
    const [ax, ay, , bx, by, , cx, cy] = positions.slice(i, i + 9)
    if ((bx - ax) * (cy - ay) === (by - ay) * (cx - ax)) continue
    const edges = [edge(ax, ay, bx, by), edge(bx, by, cx, cy), edge(cx, cy, ax, ay)]
    if (edges.every(value => value >= 0) || edges.every(value => value <= 0)) return true
  }
  return false
}

test('the detailed roof mesh clears draw 29 in 1913 and retains the date and palace controls', () => {
  const index = JSON.parse(file('roofscape/index.json'))
  for (const edition of [0, 1, 2, 3, 4, 5, 6, 7]) {
    assert.equal(roofOver(anchor, edition, index, '-540_-540'), edition !== 5, `site slot ${edition}`)
    // Palazzo Grassi was built in 1748–72, so the 1500 and c. 1729 block roof units leave its site open.
    assert.equal(roofOver(palace, edition, index, '-1080_-540'), edition >= 2, `palace slot ${edition}`)
  }
})

test('the omitted volume has a bilingual record at the frozen ID only in 1913', () => {
  assert.equal(fixedSampleDisposition('1913', garden.id), garden)
  for (const era of ['c1886', '1997', 'today']) assert.equal(fixedSampleDisposition(era, garden.id), undefined)
  for (const locale of ['en', 'it']) {
    const card = featureCard('1913', garden.id, locale)
    for (const content of [garden.id, garden.title[locale], garden.historyUrl[locale], garden.photoplan.url,
      garden.holds[locale], '/reviews/building-draws.json']) assert.ok(card.includes(content), content)
    assert.match(card, locale === 'en' ? /Draw 29/ : /Estrazione n\. 29/)
  }
})
