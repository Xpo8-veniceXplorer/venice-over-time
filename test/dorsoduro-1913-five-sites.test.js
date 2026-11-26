import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { VectorTile } from '@mapbox/vector-tile'
import maplibregl from 'maplibre-gl'
import Pbf from 'pbf'
import packet from '../public/reviews/district-audits/dorsoduro-1913-five-sites.json' with { type: 'json' }
import frozen from '../public/reviews/building-draws.json' with { type: 'json' }
import { featureCard } from '../src/review-reader.js'

globalThis.location ??= new URL('https://example.org')
const sites = Object.entries(packet.sites)

function readAsset(path) {
  return readFileSync(new URL('../public/' + path, import.meta.url))
}

function tileAt(anchor) {
  const zoom = 16
  const { x, y } = maplibregl.MercatorCoordinate.fromLngLat(anchor)
  const tile = [Math.floor(x * 2 ** zoom), Math.floor(y * 2 ** zoom)]
  const layer = new VectorTile(new Pbf(readAsset(`city/tiles/${zoom}/${tile.join('/')}.pbf`))).layers.buildings
  return Array.from({ length: layer.length }, (_, i) => layer.feature(i).properties)
}

test('the 1913 Dorsoduro sample keeps its IDs and anchors and exposes all five bilingual cards', () => {
  const draw = frozen.packets.find(row => row.area === packet.area && row.eraId === packet.edition)
  assert.deepEqual(sites.map(([, { draw }]) => draw), [2, 15, 18, 19, 24])
  for (const [id, site] of sites) {
    assert.deepEqual(draw.ordinary[site.draw - 1], [id, ...site.anchor])
    for (const locale of ['en', 'it']) {
      const card = featureCard(packet.edition, id, locale)
      assert.equal(card, featureCard(packet.edition, 'ordinary-building', locale, { building_id: id, tier: 'roof' }))
      assert.ok(card.includes(site.title[locale]))
      assert.ok(card.includes('/reviews/district-audits/dorsoduro-1913-five-sites.json'))
      assert.equal((card.match(/<dt>/g) ?? []).length, 6)
      assert.ok(site.sourceIds.every(key => card.includes(packet.sources[key].url)))
    }
  }
  const [heldId] = sites.at(-1)
  const heldCard = featureCard(packet.edition, heldId, 'en')
  assert.match(heldCard, /1982 aerials confirm neighboring roofs/)
  assert.match(heldCard, /14 March 2015/)
  assert.doesNotMatch(featureCard('today', heldId, 'en'), /1913 volume is withheld/)
})

test('the four covered groups and the Sbiaca hold are baked into the ordinary wall and roof data', () => {
  const roofs = ['-1080_-540', '-1080_0', '-540_-1080'].flatMap(chunk =>
    JSON.parse(gunzipSync(readAsset(`roofscape/${chunk}.json.gz`))).filter(([first, last]) => first <= 5 && last >= 5))
  for (const [id, site] of sites) {
    const tile = tileAt(site.anchor).filter(row => row.building_id === id)
    const active = tile.filter(row => row.first <= 5 && row.last >= 5)
    const walls = active.filter(row => row.tier === 'wall')
    const expectedCount = Object.keys(site.coveredCores).length
    assert.equal(walls.length, expectedCount, id)
    assert.ok(tile.some(row => row.tier === 'wall' && row.first <= 4 && row.last >= 4), id)
    for (const wall of walls) {
      assert.deepEqual([wall.building_lon, wall.building_lat], site.anchor)
      assert.equal(wall.height, 5)
      assert.equal(wall.height_grade, 'D')
      assert.equal(wall.footprint_grade, 'D')
    }

    const references = roofs.flatMap(([, , , , , key, extra]) => (typeof key === 'string' ? extra : key) ?? [])
      .filter(reference => reference[0] === id)
    assert.equal(references.length, expectedCount, id)
    assert.ok(references.every(reference => reference[2] > 0 && reference[6] === 5), id)
  }
})
