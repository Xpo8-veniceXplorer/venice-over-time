import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import maplibregl from 'maplibre-gl'
import Pbf from 'pbf'
import { Color, Raycaster, Scene, Vector3 } from 'three'
import { benvenuti1913 } from '../src/benvenuti-1913.js'
import { camerlenghiId } from '../src/camerlenghi-1913.js'
import { evidenceEditionIds } from '../src/city-evidence.js'
import { attachDolfinFrontage } from '../src/dolfin-frontage.js'
import { mosto1913 } from '../src/mosto-1913-frontage.js'
import { appearanceFieldsFor } from '../src/period-materials.js'
import { featureCard } from '../src/review-reader.js'
import { dolfin1913 } from '../src/rialto-right-bank-1913.js'
import { editionSlot } from '../src/evidence-editions.js'

const edition = editionSlot('1913')
const tile = new URL('../public/city/tiles/16/35013/23461.pbf', import.meta.url)
const buildings = new VectorTile(new Pbf(readFileSync(tile))).layers.buildings
const wallFeatures = Array.from({ length: buildings.length }, (_, index) => buildings.feature(index))
  .filter(({ properties: { tier, base, first, last } }) => tier === 'wall' && base === 0 && first <= edition && last >= edition)
const walls = wallFeatures.map(({ properties }) => properties)
const frontages = [
  [mosto1913.wallId, 'Ca’ da Mosto', mosto1913.wallHeight, false],
  ['osm-19269730-821931ceb79590b1', 'Palazzo Dolfin', dolfin1913.wallHeight, true],
  [benvenuti1913.wallId, 'Casa Sernagiotto', 15.5, false],
]
const section = /data-rialto-right-bank-evidence/

function pickedWall(wall) {
  if (wall.building_id === mosto1913.wallId) return { ...wall, mostoFrontage: true }
  if (wall.building_id === dolfin1913.wallId) return { ...wall, dolfinFrontage: true }
  return { ...wall, benvenutiFrontage: true }
}

test('the 1913 wall cards link the dated and comparison photographs in both languages', () => {
  for (const [id, name, height, roof] of frontages) {
    const wall = walls.find(({ building_id }) => building_id === id)
    assert.equal(wall.height, height)
    assert.equal(wall.height_grade, 'C')
    assert.deepEqual(appearanceFieldsFor('1913', id), [])
    for (const [locale, date, depicted, unresolved] of [
      ['en', 'October 1912', 'B · Depicted', 'D · Unresolved'],
      ['it', 'ottobre 1912', 'B · Raffigurato', 'D · Da verificare'],
    ]) {
      const html = featureCard('1913', 'ordinary-building', locale, pickedWall(wall))
      assert.match(html, section)
      for (const value of [name, date, depicted, unresolved]) assert.ok(html.includes(value), value)
      assert.match(html, /A 4 012 \(IF56339\)/)
      assert.match(html, /617a7a43cf8b8968b337e65a/)
      assert.match(html, /fortepan\.hu\/en\/photos\/\?id=11916/)
      assert.equal(html.includes('Giovanni Battista Benvenuti'), id === benvenuti1913.wallId)
      if (id === mosto1913.wallId) {
        assert.match(html, /scaled to the height of the atlas’s joined wall|scalato all’altezza del volume murario accorpato/)
        assert.match(html, /ground-level openings and roof profile remain unresolved|aperture a livello dell’acqua e il profilo del tetto restano da verificare/)
      }
      assert.equal(/Visible roof silhouette|Sagoma visibile del tetto/.test(html), roof)
      assert.equal(/The shades and dimensions are illustrative|Le tinte e le dimensioni sono indicative/.test(html), [dolfin1913.wallId, benvenuti1913.wallId].includes(id))
    }
  }
})

test('the Ca’ da Mosto strip follows the actual canal edge of the joined wall', () => {
  const [feature, ...others] = wallFeatures.filter(({ properties }) => properties.building_id === mosto1913.wallId)
  assert.ok(feature)
  assert.deepEqual(others, [])
  const [ring] = feature.toGeoJSON(35013, 23461, 16).geometry.coordinates
  const [north, south] = mosto1913.edge
  const index = ring.findIndex(([lng, lat]) => lng === south[0] && lat === south[1])
  assert.deepEqual(ring.slice(index, index + 2), [south, north])
})

test('the normal 3D overlay fits the two arched rows on the registered Dolfin wall edge', () => {
  const feature = wallFeatures.find(({ properties }) => properties.building_id === dolfin1913.wallId)
  const ring = feature.toGeoJSON(35013, 23461, 16).geometry.coordinates[0]
  const [start, end] = dolfin1913.edge
  const index = ring.findIndex(([lng, lat]) => lng === end[0] && lat === end[1])
  assert.deepEqual(ring.slice(index, index + 2), [end, start])

  const { MercatorCoordinate } = maplibregl
  const origin = MercatorCoordinate.fromLngLat(start)
  const b = MercatorCoordinate.fromLngLat(end)
  const scale = origin.meterInMercatorCoordinateUnits()
  const edge = new Vector3((b.x - origin.x) / scale, (origin.y - b.y) / scale, 0)
  const outward = new Vector3(edge.y, -edge.x, 0).normalize()
  const scene = new Scene()
  const listeners = new Set()
  let zoom = 15.9
  const map = {
    getZoom: () => zoom,
    on: (type, fn) => { assert.equal(type, 'zoom'); listeners.add(fn) },
    off: (type, fn) => { assert.equal(type, 'zoom'); assert.ok(listeners.delete(fn)) },
  }
  for (const era of evidenceEditionIds.filter(id => id !== '1913')) {
    assert.equal(attachDolfinFrontage(map, scene, era, origin, scale), undefined)
  }
  assert.equal(scene.children.length, 0)
  assert.equal(listeners.size, 0)
  const remove = attachDolfinFrontage(map, scene, '1913', origin, scale)
  assert.equal(scene.children.length, 1)
  const [mesh] = scene.children
  assert.equal(mesh.visible, false)
  zoom = 18
  for (const update of listeners) update()
  assert.equal(mesh.visible, true)

  // Cast from the canal at the emitted faces and read their actual vertex colours.
  function swatch(u, z, side = 1) {
    const from = edge.clone().multiplyScalar(u).addScaledVector(outward, side * 2)
    from.z = z
    const [hit] = new Raycaster(from, outward.clone().multiplyScalar(-side)).intersectObject(mesh)
    return hit && new Color().fromBufferAttribute(mesh.geometry.attributes.color, hit.face.a).getHexString()
  }
  // The rows are drawn for a 5 m wall and scaled to the wall's height.
  const rise = dolfin1913.wallHeight / 5
  const field = swatch(.35, 3 * rise)
  const shadow = swatch(.49, 3 * rise)
  assert.ok(new Color(`#${shadow}`).r < new Color(`#${field}`).r)
  assert.ok(new Color(`#${swatch(.055, 3 * rise)}`).r > new Color(`#${field}`).r)
  for (const u of [.23, .49, .66, .81]) {
    assert.equal(swatch(u, 1.4 * rise), shadow)
    assert.equal(swatch(u, 3.1 * rise), shadow)
    assert.equal(swatch(u, 2.4 * rise), field)
  }
  assert.equal(swatch(.49, 4.05 * rise), shadow)
  assert.equal(swatch(.507, 4.05 * rise), field)
  for (const [u, z, side] of [[.02, 3 * rise], [.96, 3 * rise], [.49, .1], [.49, feature.properties.height], [.49, 3 * rise, -1]]) {
    assert.equal(swatch(u, z, side), undefined)
  }
  remove()
  assert.equal(scene.children.length, 0)
  assert.equal(listeners.size, 0)
})

test('other editions, roof picks and neighbouring walls keep their original evidence', () => {
  for (const locale of ['en', 'it']) {
    for (const id of [dolfin1913.wallId, benvenuti1913.wallId, mosto1913.wallId]) {
      const wall = walls.find(({ building_id }) => building_id === id)
      assert.doesNotMatch(featureCard('1913', 'ordinary-building', locale, wall), section)
    }
    for (const [id] of frontages) {
      const wall = pickedWall(walls.find(({ building_id }) => building_id === id))
      for (const pick of [{ ...wall, tier: 'roof' }, { ...wall, tier: 'ridge' },
        { ...wall, base: 5 }, { ...wall, first: edition + 1 }]) {
        assert.doesNotMatch(featureCard('1913', 'ordinary-building', locale, pick), section)
      }
      for (const era of evidenceEditionIds.filter(id => id !== '1913')) {
        assert.doesNotMatch(featureCard(era, 'ordinary-building', locale, wall), section)
      }
    }
    for (const id of [
      camerlenghiId,
      // From 1846 the 1808 parcels replace the stock walls named after each house.
      'epfl1808-7875', // Ca’ Zago, formerly osm-19269730-cb6b657f785ee5e4
      'epfl1808-7855', // Across Campiello del Remer, formerly osm-4492681122-e94c03d0634ccd76
      'epfl1808-7854', // Palazzo Remer, formerly osm-4492680682-030777197ace4277
      'epfl1808-7832', // Palazzo Civran, formerly osm-20223010-acec60adca61cc28
      'epfl1808-7825', // Casa Perducci, formerly osm-19269990-4106f75f65e8a11a
      'osm-20658890-61c0d28e6ef70ec8', // Ca’ Ruzzini
    ]) {
      const wall = walls.find(({ building_id }) => building_id === id)
      assert.ok(wall)
      assert.doesNotMatch(featureCard('1913', 'ordinary-building', locale, wall), section)
    }
  }
})
