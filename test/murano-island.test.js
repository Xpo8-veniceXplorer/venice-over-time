import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'
import { Box3, Vector3 } from 'three'
import { landmarkDefinitions } from '../src/city-landmarks.js'
import { featureEvidence, evidenceSources } from '../src/city-evidence.js'
import { muranoCampanileId, muranoDonatoId, muranoDonatoStates } from '../src/murano-donato-editions.js'
import { insideRing, tileFeatures } from './support/tile-walls.js'

const input = JSON.parse(readFileSync(new URL('../research/data/islands/murano.json', import.meta.url), 'utf8'))
const eras = ['1500', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']
/** @param {[number, number]} point @param {{coordinates: number[][][][]}} geometry */
const inside = (point, geometry) => geometry.coordinates.some(([shell, ...holes]) =>
  insideRing(point, shell) && !holes.some(hole => insideRing(point, hole)))
/** Metres from a point to the nearest edge of a geometry, near Venice. @param {number[]} point @param {{coordinates: number[][][][]}} geometry */
function edgeDistance([px, py], geometry) {
  let best = Infinity
  for (const ring of geometry.coordinates.flat()) {
    for (let i = 1; i < ring.length; i++) {
      const [ax, ay] = [(ring[i - 1][0] - px) * 78100, (ring[i - 1][1] - py) * 111100]
      const [bx, by] = [(ring[i][0] - px) * 78100, (ring[i][1] - py) * 111100]
      const length = (bx - ax) ** 2 + (by - ay) ** 2
      const t = length ? Math.max(0, Math.min(1, -(ax * (bx - ax) + ay * (by - ay)) / length)) : 0
      best = Math.min(best, Math.hypot(ax + t * (bx - ax), ay + t * (by - ay)))
    }
  }
  return best
}
// Murano's walls in the z14 tiles over the island, with the editions each stands in.
const walls = readdirSync(new URL('../public/city/tiles/14/', import.meta.url)).flatMap(x =>
  readdirSync(new URL(`../public/city/tiles/14/${x}/`, import.meta.url)).flatMap(file => tileFeatures(14, Number(x), Number(file.slice(0, -4)))))
  .map(feature => feature.properties).filter(p => p.tier === 'wall' && p.island_area === 'murano')

/** @param {import('three').Object3D} model */
function bounds(model) {
  model.updateMatrixWorld(true)
  return new Box3().setFromObject(model)
}

test('Murano’s ordinary walls stand in each edition only inside its dated extent, and none on the Sacche before their fills', () => {
  for (const era of eras.slice(0, 7)) {
    const edition = eras.indexOf(era)
    const entry = input.editions[era]
    const drawn = walls.filter(p => p.first <= edition && edition <= p.last)
    assert.ok(drawn.length > (era === '1500' || era === 'c1729' ? 150 : 300), `${era}: ${drawn.length}`)
    // The tiles keep the anchor to six decimals, a few centimetres from the bake's own point.
    const outside = drawn.filter(p => !entry.keep?.includes(p.building_id) && !inside([p.building_lon, p.building_lat], entry.builtExtent) &&
      edgeDistance([p.building_lon, p.building_lat], entry.builtExtent) > 0.1)
    assert.deepEqual([...new Set(outside.map(p => p.building_id))], [], era)
    for (const surface of entry.surfaces ?? []) {
      assert.deepEqual(drawn.filter(p => inside([p.building_lon, p.building_lat], surface.geometry)).map(p => p.building_id), [], `${era} ${surface.id}`)
    }
    for (const id of entry.remove) assert.ok(!drawn.some(p => p.building_id === id), `${era} ${id}`)
  }
  // Sacca San Mattia and Sacca Serenella are water until 1913, and built over in 1997.
  for (const point of [[12.3510, 45.4630], [12.3457, 45.4561]]) {
    for (const era of eras.slice(0, 6)) assert.ok(input.editions[era].surfaces.some(({ kind, geometry }) => kind === 'water' && inside(point, geometry)), era)
  }
  assert.ok(walls.some(p => p.first <= 6 && 6 <= p.last && p.building_lon < 12.3470 && p.building_lat > 45.4550 && p.building_lat < 45.4585))
})

test('Santi Maria e Donato and its bell tower stand in every edition from 1500 in their dated states', () => {
  for (const era of eras) {
    const state = muranoDonatoStates[/** @type {keyof typeof muranoDonatoStates} */ (era)]
    if (era !== 'today') assert.equal(input.editions[era].landmarks['murano-donato'], state, era)
    const sites = landmarkDefinitions(era)
    const church = sites.find(({ id }) => id === muranoDonatoId)
    const tower = sites.find(({ id }) => id === muranoCampanileId)
    assert.ok(church && tower, era)
    const nave = bounds(church.build(false))
    // Rahtgens' and Forcellini's west elevations: the gable at 17.1 m; the south range reaches 5.3 m past the south
    // aisle before the restoration (local x is south).
    assert.ok(Math.abs(nave.max.z - 17.1) < 0.01, `${era} ${nave.max.z}`)
    assert.equal(nave.max.x > 17, state === 'pre-restoration', `${era} ${nave.max.x}`)
    // The Cappella Filomena of 1838 beside the south aisle, 18.6–24.7 m west of the apse, only in 1846 and c. 1863.
    const filomena = new Box3(new Vector3(12.5, -25, 0), new Vector3(16.5, -18.4, 10))
    let chapel = false
    church.build(false).traverse(object => {
      const position = object.geometry?.getAttribute('position')
      for (let i = 0; position && i < position.count; i++) {
        chapel ||= filomena.containsPoint(new Vector3().fromBufferAttribute(position, i))
      }
    })
    assert.equal(chapel, era === '1846' || era === 'c1863', era)
    // The tower is 45 m to its roof; in 1500 the woodcut’s spire stands straight on the belfry.
    const top = bounds(tower.build(false)).max.z
    if (era === '1500') assert.ok(top > 48 && top < 49, `${era} ${top}`)
    else assert.ok(Math.abs(top - 45) < 0.01, `${era} ${top}`)
  }
  for (const era of ['c840', 'c1200', 'c1346']) assert.ok(!landmarkDefinitions(era).some(({ id }) => id.startsWith('murano-donato')), era)
})

test('each site clearance in the Murano input holds every vertex of its model in every edition', () => {
  for (const era of eras) {
    for (const { id, coordinate, bearing, build } of landmarkDefinitions(era).filter(({ id }) => id.startsWith('murano-donato'))) {
      const [ring] = input.sites[id].clearance.coordinates[0]
      const turn = bearing * Math.PI / 180
      const scale = 6378137 * Math.cos(coordinate[1] * Math.PI / 180)
      const north = Math.log(Math.tan(Math.PI / 4 + coordinate[1] * Math.PI / 360))
      const model = build(false)
      model.updateMatrixWorld(true)
      const vertex = new Vector3()
      let checked = 0
      model.traverse(object => {
        const position = object.geometry?.getAttribute('position')
        for (let i = 0; position && i < position.count; i++) {
          vertex.fromBufferAttribute(position, i).applyMatrix4(object.matrixWorld)
          const east = vertex.x * Math.cos(turn) + vertex.y * Math.sin(turn)
          const up = -vertex.x * Math.sin(turn) + vertex.y * Math.cos(turn)
          const point = /** @type {[number, number]} */ ([coordinate[0] + east / scale * 180 / Math.PI,
            (2 * Math.atan(Math.exp(north + up / scale)) - Math.PI / 2) * 180 / Math.PI])
          assert.ok(insideRing(point, ring), `${era} ${id} ${vertex.x} ${vertex.y}`)
          checked++
        }
      })
      assert.ok(checked > 1000, `${era} ${id}`)
    }
  }
})

test('the detailed site carries six grades with sources in every edition, A only at Forcellini’s survey and no D', () => {
  for (const era of eras) {
    for (const id of [muranoDonatoId, muranoCampanileId]) {
      const record = featureEvidence(era, id)
      assert.ok(record, `${era} ${id}`)
      assert.equal(record.area, 'murano')
      for (const attribute of ['position', 'footprint', 'height', 'roof', 'appearance', 'date']) {
        const { grade, sourceIds, note } = record.attributes[attribute]
        assert.ok(['A', 'B', 'C'].includes(grade), `${era} ${id} ${attribute} ${grade}`)
        assert.ok(sourceIds.length && sourceIds.every(source => evidenceSources[source]), `${era} ${id} ${attribute}`)
        assert.ok(note.en && note.it, `${era} ${id} ${attribute}`)
        assert.equal(grade === 'A', era === 'c1863' && id === muranoDonatoId && attribute !== 'position' &&
          attribute !== 'footprint' && attribute !== 'appearance', `${era} ${id} ${attribute}`)
      }
    }
  }
  assert.equal(featureEvidence('1500', muranoCampanileId)?.attributes.roof.grade, 'B')
})
