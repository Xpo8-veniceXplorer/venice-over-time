import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { setTimeout } from 'node:timers/promises'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import maplibregl from 'maplibre-gl'
import { Box3, MathUtils } from 'three'
import { featureEvidence, evidenceSources } from '../src/city-evidence.js'
import { doganaFor, doganaSeats } from '../src/dogana-c1729.js'
import { editionSlot, evidenceAttributes, evidenceEditionIds } from '../src/evidence-editions.js'
import { grandCanalMouthView } from '../src/grand-canal-mouth.js'
import { featureCard } from '../src/review-reader.js'
import { installSceneDoubles } from './support/scene-entry.js'

const { MercatorCoordinate } = maplibregl
const drawn = ['c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']
const id = 'punta-della-dogana'
const [x, y, z] = [35013, 23463, 16]
const buildings = new VectorTile(new Pbf(readFileSync(new URL(`../public/city/tiles/${z}/${x}/${y}.pbf`, import.meta.url)))).layers.buildings
const walls = Array.from({ length: buildings.length }, (_, index) => buildings.feature(index))
  .filter(({ properties }) => properties.tier === 'wall')

/** Walls drawn in an edition whose outer ring contains the point. */
function wallsUnder(eraId, [lng, lat]) {
  const edition = editionSlot(eraId)
  return walls.filter(({ properties: p }) => p.first <= edition && edition <= p.last).filter(feature => {
    const { geometry } = feature.toGeoJSON(x, y, z)
    const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
    return polygons.some(([ring]) => {
      let inside = false
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, yi] = ring[i]
        const [xj, yj] = ring[j]
        if ((yi > lat) !== (yj > lat) && lng < (xj - xi) * (lat - yi) / (yj - yi) + xi) inside = !inside
      }
      return inside
    })
  })
}

test('the belvedere stands in every edition from c. 1729 to Today and not in 1500 or c. 1600', async t => {
  // The Dogana da Mar was rebuilt in 1676–82, so c. 1600 keeps the earlier customs house (dogana-da-mar-built).
  const before = ['1500', 'c1600']
  for (const era of evidenceEditionIds) assert.equal(Boolean(doganaFor(era)), !before.includes(era), era)
  assert.equal(doganaFor('c1200'), undefined)

  const app = installSceneDoubles()
  t.after(() => app.hooks.deregister())
  const camera = grandCanalMouthView.camera
  const view = '&view=3d&place=santa-maria-della-salute&cam=' + camera.center.concat(camera.zoom, camera.pitch, camera.bearing).join(',')
  const tower = scene => scene.children.find(object => object.name === 'Dogana da Mar belvedere')
  const waitFor = async predicate => {
    for (let i = 0; i < 100 && !predicate(); i++) await setTimeout(10)
    assert.ok(predicate())
  }
  const [first, ...rest] = evidenceEditionIds.filter(era => era !== 'c1600')
  await app.open('/?era=' + first + view)
  await waitFor(() => app.maps.at(-1)?.getLayer('period-scene'))
  const map = app.maps.at(-1)
  assert.equal(tower(app.draw().scene), undefined, first)
  for (const era of rest) {
    const loads = map.styleLoads
    const layer = map.getLayer('period-scene')
    await app.open('/?era=' + era + view)
    await waitFor(() => map.styleLoads > loads && map.getLayer('period-scene') && map.getLayer('period-scene') !== layer)
    assert.ok(tower(app.draw().scene), era)
  }
})

test('each edition’s card is bilingual, graded and cites its own sources', () => {
  const cited = new Map(drawn.map(era => [era, new Set(featureEvidence(era, id).sourceIds)]))
  for (const era of drawn) {
    const record = featureEvidence(era, id)
    assert.equal(record.area, 'dorsoduro')
    assert.equal(record.state, 'present')
    assert.ok(record.note.en && record.note.it && record.note.en !== record.note.it, era)
    for (const attribute of evidenceAttributes) {
      const { grade, sourceIds, note } = record.attributes[attribute]
      assert.match(grade, /^[ABCD]$/, `${era} ${attribute}`)
      assert.ok(sourceIds.length, `${era} ${attribute} cites a source`)
      for (const source of sourceIds) assert.match(evidenceSources[source]?.url ?? '', /^https:\/\//, `${era} ${attribute} ${source}`)
      assert.ok(note.en && note.it && note.en !== note.it, `${era} ${attribute} has both languages`)
    }
    // Every edition cites a dated source that no other edition does.
    const others = new Set(drawn.filter(other => other !== era).flatMap(other => [...cited.get(other)]))
    assert.ok([...cited.get(era)].some(source => !others.has(source)), era)
  }
  for (const [locale, title, photograph] of [['en', 'Dogana da Mar · belvedere and crown', 'Alinari'], ['it', 'Dogana da Mar · belvedere e coronamento', 'Alinari']]) {
    assert.ok(featureCard('c1886', id, locale).includes(title), locale)
    assert.ok(featureCard('c1886', id, locale).includes(photograph), locale)
    assert.ok(!featureCard('1500', id, locale).includes(title), locale)
  }
  // The height grades follow the wall the tower stands on: an estimate from 1846 to 1913, the survey from 1997.
  for (const era of ['1846', 'c1863', 'c1886', '1913']) assert.equal(featureEvidence(era, id).attributes.height.grade, 'D', era)
  for (const era of ['1997', 'today']) assert.equal(featureEvidence(era, id).attributes.height.grade, 'C', era)
})

test('the platform rests on the wall under it in each edition, neither floating nor sunk', () => {
  for (const era of drawn) {
    const tower = doganaFor(era)
    const seat = doganaSeats[/** @type {keyof typeof doganaSeats} */ (era)]
    const model = tower.build(false)
    const box = new Box3().setFromObject(model)
    // The model's foot is its platform; the city tile wall under its anchor stands at the same height.
    const under = wallsUnder(era, tower.coordinate)
    assert.deepEqual(under.map(({ properties }) => properties.building_id), [seat.wallId], era)
    assert.equal(under[0].properties.height, seat.height, era)
    assert.ok(Math.abs(box.min.z - seat.height) < 1e-6, `${era}: base ${box.min.z} on a ${seat.height} m wall`)

    // Every corner of the widest band, turned to the model's bearing, lies over the same wall.
    const anchor = MercatorCoordinate.fromLngLat(tower.coordinate)
    const metre = anchor.meterInMercatorCoordinateUnits()
    const turn = -MathUtils.degToRad(tower.bearing)
    for (const [u, v] of [[box.min.x, box.min.y], [box.max.x, box.min.y], [box.max.x, box.max.y], [box.min.x, box.max.y]]) {
      const east = u * Math.cos(turn) - v * Math.sin(turn)
      const north = u * Math.sin(turn) + v * Math.cos(turn)
      const corner = new MercatorCoordinate(anchor.x + east * metre, anchor.y - north * metre, 0).toLngLat().toArray()
      assert.deepEqual(wallsUnder(era, corner).map(({ properties }) => properties.building_id), [seat.wallId], `${era} corner ${corner}`)
    }
  }
})
