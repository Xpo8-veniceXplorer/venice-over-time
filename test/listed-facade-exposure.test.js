import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { VectorTile } from '@mapbox/vector-tile'
import maplibregl from 'maplibre-gl'
import Pbf from 'pbf'
import { Scene } from 'three'
import periodEdges from '../research/data/domestic-period-edges.json' with { type: 'json' }
import retirements from '../research/data/domestic-facade-retirements.json' with { type: 'json' }
import { domesticFacadeEditions, domesticFacadeFor, domesticParcelFacade } from '../src/domestic-facades.js'
import { evidenceCards } from '../src/evidence-cards/index.js'
import { hasBespokeFrontage } from '../src/facade-types.js'
import { attachOrdinaryFacades } from '../src/ordinary-facades.js'
import { appearanceFor } from '../src/period-materials.js'
import { featureCard } from '../src/review-reader.js'
import { listedEdgeExposure, listedEdges, retirementRecord } from '../scripts/listed-facade-exposure.mjs'
import { keptClass } from './support/bake-overrides.js'
import { wallAt } from './support/tile-walls.js'

globalThis.location ??= new URL('https://example.org')

const results = listedEdgeExposure()

/** @param {{x: number, y: number}} tile */
function tileFeatures({ x, y }) {
  const layer = new VectorTile(new Pbf(readFileSync(new URL(`../public/city/tiles/16/${x}/${y}.pbf`, import.meta.url))))
    .layers.buildings
  return Array.from({ length: layer.length }, (_, i) => ({ ...layer.feature(i).toGeoJSON(x, y, 16), tile: { x, y, z: 16 } }))
}

/** @param {ReturnType<typeof tileFeatures>} features @param {string} id @param {number} edition */
function wallFor(features, id, edition) {
  return features.find(({ properties: p }) => p.building_id === id && p.tier === 'wall' &&
    p.first <= edition && p.last >= edition)
}

test('the retirement record matches the listed edges that the shipped tiles no longer expose', () => {
  assert.deepEqual(retirementRecord(results), retirements)
  assert.deepEqual(retirements.conflicts, [])
})

test('no listed edge in any edition lies inside the current geometry', () => {
  for (const { kind, wall, edition, edge, status } of results) {
    const offered = kind !== 'parcel' || Boolean(domesticParcelFacade(domesticFacadeEditions.indexOf(edition), wall)
      ?.parcelEdges.some(([, , ...listed]) => listed.join() === edge.join()))
    assert.equal(offered, status === 'exposed', `${edition} ${wall} ${edge} ${status}`)
  }
  // The 1846–1913 parcels made 543 of the 1,060 parcel edge–editions interior, partial, narrow or cut, or replaced
  // the wall that the edges alone kept.
  const counts = Object.fromEntries(['1846', 'c1863', 'c1886', '1913'].map(edition => [edition,
    results.filter(row => row.kind === 'parcel' && row.edition === edition && row.status !== 'exposed').length]))
  assert.deepEqual(counts, { '1846': 135, c1863: 135, c1886: 135, '1913': 138 })
  // A clear segment that the renderer clips in every tile copy is not exposed.
  const [clipped] = listedEdgeExposure([{ kind: 'parcel', wall: 'osm-176512910-b8eaaf018f5ede51', edition: '1846',
    edge: [143417316, 96104452, 143417408, 96104422] }])
  assert.equal(clipped.status, 'not-drawn')
  // Near a tile edge the diagnosis reads the copy that keeps the neighbour beyond the edge.
  const [boundary] = listedEdgeExposure([{ kind: 'parcel', wall: 'epfl1808-1387', edition: '1846',
    edge: [143409212, 96097270, 143409214, 96097201] }])
  assert.deepEqual([boundary.status, boundary.coveredBy], ['interior', ['epfl1808-1385']])
})

test('a wall kept only for retired listed edges gives way to its 1808 parcel', () => {
  // Pass the shipped wall variants to the script the bake runs, as the bake does before integration.
  const walls = new Map()
  for (const { wall, edge } of retirements.retired) {
    for (const { properties } of tileFeatures({ x: Math.floor(edge[0] / 4096), y: Math.floor(edge[1] / 4096) }))
      if (properties.building_id === wall && properties.tier === 'wall') walls.set(JSON.stringify(properties), properties)
  }
  const directory = mkdtempSync(join(tmpdir(), 'bespoke-'))
  const input = join(directory, 'walls.json')
  writeFileSync(input, JSON.stringify([...walls.values()]))
  const script = fileURLToPath(new URL('../scripts/period-city-bespoke.mjs', import.meta.url))
  // The bake passes its edition table (scripts/period_city/slots.py) as [edition, slot] pairs.
  const table = JSON.stringify(domesticFacadeEditions.map((edition, slot) => [edition, slot]))
  const keep = JSON.parse(execFileSync(process.execPath, [script, input, table], { encoding: 'utf8' }))
  rmSync(directory, { recursive: true })
  let replaced = 0
  for (const { wall, edge, editions, reason } of retirements.retired) {
    for (const edition of editions) {
      const index = domesticFacadeEditions.indexOf(edition)
      if (reason === 'no-wall') {
        // Nothing else keeps the wall, so the 1808 parcel stands in its place.
        assert.equal(keptClass(index, wall), undefined, `${edition} ${wall}`)
        assert.equal(wallFor(tileFeatures({ x: Math.floor(edge[0] / 4096), y: Math.floor(edge[1] / 4096) }), wall, index),
          undefined, `${edition} ${wall}`)
        replaced++
      } else {
        // A wall still drawn stays for another class, such as a carried-back church, or the keep list names a
        // reason of its own: an exposed listed edge, a card, an audit record or a frontage.
        const kept = keptClass(index, wall)
        assert.ok(kept, `${edition} ${wall}`)
        if (kept === 'bespoke') assert.ok(keep[edition]?.[wall]?.length, `${edition} ${wall}`)
      }
    }
  }
  assert.ok(replaced > 400)
})

test('a retired edge keeps its record, and the wall it alone kept takes the 1808 parcel', () => {
  const id = 'osm-18041640-658bf7b8c57bcc26'
  const edge = [143416772, 96100600, 143416896, 96100643]
  assert.ok(periodEdges[id].some(([, parcel, ...listed]) => parcel === '1818' && listed.join() === edge.join()))
  assert.ok(retirements.retired.some(row => row.wall === id && row.parcel === '1818' && row.reason === 'no-wall' &&
    row.editions.join() === '1846,c1863,c1886,1913'))
  const features = tileFeatures({ x: 35013, y: 23462 })
  assert.equal(wallFor(features, id, 2), undefined)
  const { properties: today } = wallFor(features, id, 7)
  const parcel = wallAt([today.building_lon, today.building_lat], 2).properties
  assert.match(parcel.building_id, /^epfl1808-/)
  assert.equal(domesticFacadeFor('1846', parcel), undefined)
  for (const locale of ['en', 'it']) {
    const card = featureCard('1846', 'ordinary-building', locale, parcel)
    assert.doesNotMatch(card, /19th-century domestic frontage|Fronte residenziale ottocentesco/)
  }
})

test('bespoke frontages keep their listed edges, cards and modules', () => {
  for (const { wall, edition } of results.filter(({ wall, edition }) => hasBespokeFrontage(edition, wall)))
    assert.ok(!retirements.retired.some(row => row.wall === wall && row.editions.includes(edition)), `${edition} ${wall}`)
  // Cecchini's c. 1863 plate depicts the Calle dei Orbi corner. Its card needs the matched parcel edge.
  const card = evidenceCards.find(({ id }) => id === 'castello-calle-orbi-c1863-corner')
  const wallId = card?.match.building
  assert.ok(listedEdges().some(({ wall, edition }) => wall === wallId && edition === 'c1863'))
  const features = [...tileFeatures({ x: 35014, y: 23461 }), ...tileFeatures({ x: 35014, y: 23462 })]
  const wall = wallFor(features, String(wallId), 3)
  assert.ok(domesticFacadeFor('c1863', wall.properties)?.parcelEdges?.length)
  for (const locale of ['en', 'it'])
    assert.match(featureCard('c1863', 'ordinary-building', locale, wall.properties), /Cecchini/)
  const origin = maplibregl.MercatorCoordinate.fromLngLat([12.335, 45.435])
  const bounds = new maplibregl.LngLatBounds([12.34115, 45.43683], [12.34213, 45.43736])
  const map = {
    getZoom: () => 18, getBounds: () => bounds, getSource: () => ({}), querySourceFeatures: () => features,
    triggerRepaint() {}, on() {}, off() {},
  }
  const scene = new Scene()
  const dispose = attachOrdinaryFacades(/** @type {any} */ (map), scene, 'c1863', origin,
    origin.meterInMercatorCoordinateUnits(), appearanceFor)
  assert.equal(scene.children.filter(({ name }) => name === 'calle-orbi-c1863-frontage').length, 1)
  dispose()
})
