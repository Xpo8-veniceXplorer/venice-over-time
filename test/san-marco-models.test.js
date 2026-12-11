import assert from 'node:assert/strict'
import { test } from 'node:test'
import { featureFilter } from '@maplibre/maplibre-gl-style-spec'
import { Raycaster, Vector3 } from 'three'
import { cityStyle } from '../src/city-style.js'
import { featureEvidence } from '../src/city-evidence.js'
import { landmarkDefinitions } from '../src/city-landmarks.js'
import { dogesPalaceWingIds } from '../src/doges-palace.js'
import { roofscapeBuffers } from '../src/roofscape.js'
import { dogesPalaceId, modelWallIds, monumentIds } from '../src/san-marco-models.js'

globalThis.location ??= new URL('https://example.com')

const cityEditions = ['1500', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']
const palace = (/** @type {string} */ era, overview = false) => {
  const model = landmarkDefinitions(era).find(({ id }) => id === dogesPalaceId)?.build(overview)
  model?.updateMatrixWorld(true)
  return model
}
/** The first surface a horizontal ray meets from outside a front. */
const hit = (model, origin, direction) => new Raycaster(new Vector3(...origin), new Vector3(...direction))
  .intersectObject(model)[0]

test('the Doge’s Palace stands as a model in every city edition', () => {
  for (const era of cityEditions) {
    const model = palace(era)
    assert.ok(model, era)
    assert.equal(/Sospiri/.test(model.name), era !== '1500', `${era}: Ponte dei Sospiri`)
  }
})

test('the palace’s arcade and loggia are open and its upper wall is solid on both Gothic fronts', () => {
  const model = palace('today')
  // Basin front: rays run north from the Molo. Piazzetta front: rays run east from the Piazzetta.
  const fronts = [
    { length: 73.62, bays: 17, ray: (u, z) => hit(model, [u, -10, z], [0, 1, 0]), depth: point => point.y },
    { length: 77.47, bays: 18, ray: (u, z) => hit(model, [-10, u, z], [1, 0, 0]), depth: point => point.x },
  ]
  for (const { length, bays, ray, depth } of fronts) {
    const pitch = length / bays
    const fine = pitch / 2
    for (const bay of [3, 8, 12]) {
      // Between the columns the portico and the loggia run back to the inner wall, 5.3 m in.
      assert.ok(depth(ray((bay + 0.5) * pitch, 2).point) > 5, `portico bay ${bay}`)
      assert.ok(depth(ray((2 * bay + 0.5) * fine, 9.4).point) > 5, `loggia bay ${bay}`)
      // A column stands at the face, and the upper wall rises flush with it.
      assert.ok(depth(ray(bay * pitch, 2).point) < 1, `column ${bay}`)
      assert.ok(depth(ray((bay + 0.25) * pitch, 23.5).point) < 0.3, `upper wall ${bay}`)
    }
  }
})

test('the Ponte dei Sospiri crosses the Rio di Palazzo from c. 1729 and the canal front waits for its rebuilding', () => {
  const across = model => hit(model, [80.5, 10, 9], [0, 1, 0])
  assert.equal(across(palace('1500')), undefined)
  for (const era of ['c1729', 'today']) {
    const bridge = across(palace(era))
    assert.ok(bridge && bridge.point.y > 21 && bridge.point.y < 23, era)
  }
  // The canal front's windows are drawn once its rebuilding was done.
  const windows = model => model.children.find(({ material }) => material.name === 'landmark-ink')
    .geometry.attributes.position.count
  assert.ok(windows(palace('c1729')) > windows(palace('1500')))
})

test('the models replace the tile pieces in the walls, window grids and chimneys of every edition', () => {
  for (const era of cityEditions) {
    const layer = cityStyle(era).layers.find(({ id }) => id === 'city-buildings')
    const walls = featureFilter(/** @type {import('@maplibre/maplibre-gl-style-spec').FilterSpecification} */ (layer.filter))
    const feature = id => ({ type: 3, properties: { building_id: id, tier: 'wall', first: 0, last: 7 } })
    for (const id of modelWallIds) assert.equal(walls.filter({ zoom: 17 }, feature(id)), false, `${era} ${id}`)
    assert.equal(walls.filter({ zoom: 17 }, feature('osm-1388040650-35c7af70dd15ecc1')), true, era)
  }
  for (const id of dogesPalaceWingIds) assert.ok(monumentIds.includes(id))
})

test('roof triangles inside the Basilica take lead and those above its drums give way to the domes', () => {
  // One square metre at three heights in a 16-unit quantization, and the same square outside the ring.
  const square = (x, z) => [x, 0, z, x + 16, 0, z, x, 16, z]
  const batch = [0, 7, 0, [...square(0, 160), ...square(0, 640), ...square(320, 640)], []]
  const ring = [[-1, -1], [5, -1], [5, 5], [-1, 5]]
  const plain = roofscapeBuffers([batch], 7, 16)
  const masked = roofscapeBuffers([batch], 7, 16, { ring, dropAbove: 29.5, colour: '#777e82' })
  assert.equal(plain.positions.length, 27)
  assert.equal(masked.positions.length, 18)
  assert.deepEqual(masked.positions.slice(9), plain.positions.slice(18))
  assert.notDeepEqual(masked.colors.slice(0, 3), plain.colors.slice(0, 3))
  assert.deepEqual(masked.colors.slice(9), plain.colors.slice(18))
})

test('the palace’s evidence grades every attribute from a cited source in every city edition', () => {
  for (const era of cityEditions) {
    const record = featureEvidence(era, dogesPalaceId)
    assert.ok(record, era)
    for (const [attribute, { grade, sourceIds, note }] of Object.entries(record.attributes)) {
      assert.match(grade, /^[ABC]$/, `${era} ${attribute}`)
      assert.ok(sourceIds.length && note.en && note.it, `${era} ${attribute}`)
    }
  }
  assert.equal(featureEvidence('1500', dogesPalaceId).attributes.appearance.grade, 'B')
  assert.equal(featureEvidence('today', dogesPalaceId).attributes.footprint.grade, 'B')
})
