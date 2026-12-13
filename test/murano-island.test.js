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

test('before 1997 Murano draws block groups and dated buildings, not single modern outlines, and nothing on the Sacche', () => {
  for (const era of eras.slice(0, 6)) {
    const edition = eras.indexOf(era)
    const entry = input.editions[era]
    const drawn = walls.filter(p => p.first <= edition && edition <= p.last)
    // Every wall is a block group's (review round 1, S1 and S2), in the city's block source with a period façade type.
    assert.deepEqual(drawn.filter(p => !String(p.building_id).startsWith('island-block-murano-')).map(p => p.building_id), [], era)
    // The tiles drop the ridge bearing, which only the roofscape reads (scripts/tile-city.mjs).
    assert.ok(drawn.every(p => p.height_source === 'period-city-blocks' && ['casa', 'palazzo', 'none'].includes(p.facade_type)), era)
    assert.ok(drawn.filter(p => p.facade_type === 'casa').length >= 100, `${era}: ${drawn.length}`)
    // The tiles keep the anchor to six decimals, a few centimetres from the bake's own point.
    const outside = drawn.filter(p => !entry.blockGroups.some((/** @type {any} */ group) =>
      inside([p.building_lon, p.building_lat], group.geometry) || edgeDistance([p.building_lon, p.building_lat], group.geometry) < 0.1))
    assert.deepEqual(outside.map(p => p.building_id), [], era)
    for (const surface of entry.surfaces.filter((/** @type {any} */ { kind }) => kind === 'water')) {
      assert.deepEqual(drawn.filter(p => inside([p.building_lon, p.building_lat], surface.geometry)).map(p => p.building_id), [], `${era} ${surface.id}`)
    }
  }
  // San Pietro Martire, being rebuilt in 1500, is marked but not drawn; it stands from c. 1729.
  const pietro = [12.352602, 45.455067]
  for (const [era, standing] of [['1500', false], ['c1729', true]]) {
    const edition = eras.indexOf(era)
    assert.equal(walls.some(p => p.first <= edition && edition <= p.last && p.building_id === 'island-block-murano-san-pietro-martire'), standing, era)
  }
  assert.ok(input.editions['1500'].surfaces.some((/** @type {any} */ { kind, geometry }) => kind === 'site-locator' && inside(pietro, geometry)))
  // In 1997 the stock stands inside the extent or by ID, less every outline the raster does not hatch.
  const drawn = walls.filter(p => p.first <= 6 && 6 <= p.last)
  const entry = input.editions['1997']
  for (const id of entry.remove) assert.ok(!drawn.some(p => p.building_id === id), id)
  assert.ok(entry.remove.includes('island-ctrn-6a77a51b-af2c-4e52-a349-d3390798cdf4'))
  assert.ok(drawn.some(p => p.building_lon < 12.3470 && p.building_lat > 45.4550 && p.building_lat < 45.4585))
})

test('the stone lighthouse stands from 1997 at 35 m on its outline, and the iron one of 1912 is held', () => {
  for (const era of eras) {
    const tower = landmarkDefinitions(era).find(({ id }) => id === 'murano-lighthouse')
    assert.equal(Boolean(tower), era === '1997' || era === 'today', era)
    if (tower) assert.ok(Math.abs(bounds(tower.build(false)).max.z - 35) < 0.01, era)
    const card = featureEvidence(era, 'murano-lighthouse')
    assert.equal(Boolean(card), Boolean(tower), era)
  }
  // The Today stock outline, a 2.76 m pavilion of the small-building median, gives way to the model.
  const edition = eras.indexOf('1997')
  assert.ok(!walls.some(p => p.first <= edition && edition <= p.last && p.building_id === 'island-ctrn-3419252e-66e1-4c17-8485-ef7af05410d8'))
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
    // The tower is 45 m to its roof; in 1500 the woodcut’s spire rises from a drum over the belfry to 48.75 m.
    const top = bounds(tower.build(false)).max.z
    if (era === '1500') assert.ok(top > 48 && top < 49, `${era} ${top}`)
    else assert.ok(Math.abs(top - 45) < 0.01, `${era} ${top}`)
  }
  for (const era of ['c840', 'c1200', 'c1346']) assert.ok(!landmarkDefinitions(era).some(({ id }) => id.startsWith('murano-donato')), era)
})

test('in 1500 the bell tower carries the balustrade, set-back drum and octagonal spire of Rahtgens’ sketch of the woodcut', () => {
  const tower = landmarkDefinitions('1500').find(({ id }) => id === muranoCampanileId)?.build(false)
  assert.ok(tower)
  /** The vertices of one finish, in the tower's own frame. @param {string} tone */
  const points = tone => {
    const mesh = tower.children.find(({ material }) => /** @type {any} */ (material).name === `landmark-${tone}`)
    const position = /** @type {any} */ (mesh)?.geometry.getAttribute('position')
    return Array.from({ length: position?.count ?? 0 }, (_, i) => new Vector3().fromBufferAttribute(position, i))
  }
  const cornice = 35.85
  const roof = points('donato-roof')
  const foot = Math.min(...roof.map(({ z }) => z))
  // The spire's foot is a regular octagon set back from the 8.1 m belfry, under a spire about 9 m tall.
  const corners = [...new Set(roof.filter(({ x, y, z }) => Math.abs(z - foot) < 0.01 && Math.hypot(x, y) > 0.5)
    .map(({ x, y }) => `${x.toFixed(2)} ${y.toFixed(2)}`))].map(key => key.split(' ').map(Number))
  assert.equal(corners.length, 8)
  const reach = Math.hypot(...corners[0])
  assert.ok(corners.every(([x, y]) => Math.abs(Math.hypot(x, y) - reach) < 0.02) && reach < 3.6, `${reach}`)
  assert.ok(Math.max(...roof.map(({ z }) => z)) - foot > 8.5, `${foot}`)
  // A stone balustrade at the tower's edge between the belfry cornice and the spire's foot.
  assert.ok(points('donato-marble').some(({ x, y, z }) => z > cornice + 0.05 && z < foot && (Math.abs(x) > 4 || Math.abs(y) > 3.8)))
  // The drum rises from the cornice to carry the spire, so nothing floats.
  const drum = points('donato-brick').filter(({ x, y }) => Math.abs(Math.hypot(x, y) - reach) < 0.02)
  for (const level of [cornice, foot]) assert.ok(drum.some(({ z }) => Math.abs(z - level) < 0.01), `${level}`)
  const roofCard = featureEvidence('1500', muranoCampanileId)?.attributes.roof
  assert.equal(roofCard?.grade, 'B')
  assert.match(roofCard?.note.en ?? '', /balustrade.*drum.*octagonal/)
  assert.match(roofCard?.note.en ?? '', /Rahtgens’ reading/)
})

test('each site clearance in the Murano input holds every vertex of its model in every edition', () => {
  for (const era of eras) {
    for (const { id, coordinate, bearing, build } of landmarkDefinitions(era).filter(({ id }) => Object.hasOwn(input.sites, id))) {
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

test('the church’s side walls take the restored windows only from the restoration, and the c. 1863 roof grade is its measured form', () => {
  for (const era of eras) {
    const church = landmarkDefinitions(era).find(({ id }) => id === muranoDonatoId)?.build(false)
    const openings = church?.children.find(({ material }) => /** @type {any} */ (material).name === 'landmark-donato-ink')
    const position = /** @type {any} */ (openings)?.geometry.getAttribute('position')
    let side = 0
    for (let i = 0; position && i < position.count; i++) if (Math.abs(position.getX(i)) > 5.5) side++
    assert.equal(side > 0, muranoDonatoStates[/** @type {keyof typeof muranoDonatoStates} */ (era)] === 'restored', `${era} ${side}`)
  }
  const survey = featureEvidence('c1863', muranoDonatoId)
  assert.equal(survey?.attributes.roof.grade, 'A')
  assert.doesNotMatch(survey?.attributes.roof.note.en ?? '', /tile/)
  assert.equal(survey?.attributes.appearance.grade, 'C')
  assert.match(survey?.attributes.appearance.note.en ?? '', /covering .* drawn as tile, from type/)
  assert.match(survey?.note.en ?? '', /surveyed it in 1862.*state of c\. 1863/)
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
