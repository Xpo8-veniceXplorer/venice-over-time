import assert from 'node:assert/strict'
import { test } from 'node:test'
import { featureFilter } from '@maplibre/maplibre-gl-style-spec'
import { Raycaster, Vector3 } from 'three'
import { cityStyle } from '../src/city-style.js'
import { featureEvidence } from '../src/city-evidence.js'
import { landmarkDefinitions } from '../src/city-landmarks.js'
import { dogesPalaceWingIds } from '../src/doges-palace.js'
import { roofscapeBuffers } from '../src/roofscape.js'
import { appearanceFor } from '../src/period-materials.js'
import { basilicaDomeIds, basilicaId, dogesPalaceId, loggettaId, modelWallIds, monumentIds, piazzettaColumnsId } from '../src/san-marco-models.js'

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

test('the Basilica’s five raised lead domes, portals, horses and crowning stand from 1500 to Today', () => {
  for (const era of cityEditions) {
    const model = landmarkDefinitions(era).find(({ id }) => id === basilicaId)?.build(false)
    assert.ok(model, era)
    model.updateMatrixWorld(true)
    const down = (x, y) => hit(model, [x, y, 60], [0, 0, -1])
    // Each outer dome's lantern and cross stand over its centre, the central one highest.
    for (const [x, y, top] of [[-1.4, 2.15, 41], [17.5, 2.85, 45], [17.35, 22.4, 41], [18.0, -17.7, 41], [35.5, 1.9, 41]]) {
      const lantern = down(x, y)
      assert.ok(lantern.point.z > top && lantern.point.z < top + 2, `${era} dome at ${x}, ${y}`)
    }
    // The shell is lead and wider than the drum below it.
    const shell = down(17.5 + 5, 2.85)
    assert.equal(shell.object.material.name, 'landmark-lead')
    assert.ok(shell.point.z > 31, era)
    // The portals open as dark doors in their recesses, 3 m behind the buttresses.
    for (const y of [-15.95, -8.1, 2.8, 13.45, 21.1]) {
      const door = hit(model, [-40, y, 1.5], [1, 0, 0])
      assert.equal(door.object.material.name, 'landmark-ink', `${era} portal at ${y}`)
      assert.ok(door.point.x > -25.6, `${era} portal at ${y}`)
    }
    // The gilded horses stand on the terrace before the central upper arch.
    const horses = hit(model, [-40, 2.8 - 0.8, 15.2], [1, 0, 0])
    assert.equal(horses.object.material.name, 'landmark-gilt', era)
  }
  // The dome pieces of the city tiles give way to the model.
  for (const id of basilicaDomeIds) assert.ok(modelWallIds.includes(id))
})

test('the Basilica’s evidence and marble finish hold, and its body is marble by c. 1346', () => {
  for (const era of cityEditions) {
    const record = featureEvidence(era, basilicaId)
    for (const [attribute, { grade, sourceIds, note }] of Object.entries(record.attributes)) {
      assert.match(grade, /^[ABC]$/, `${era} ${attribute}`)
      assert.ok(sourceIds.length && note.en && note.it, `${era} ${attribute}`)
    }
    assert.equal(appearanceFor(era, basilicaId).wall.value, 'marble')
    assert.equal(appearanceFor(era, basilicaId).roof.value, 'lead')
  }
  assert.equal(featureEvidence('1500', basilicaId).attributes.appearance.grade, 'B')
  assert.equal(appearanceFor('c1346', 'ducal-basilica').wall.value, 'marble')
  assert.equal(appearanceFor('c1200', 'ducal-basilica').wall.value, 'altinella-brick')
})

test('the Piazzetta columns stand in every city edition and the Loggetta from 1549, rebuilt with marble sides in 1912', () => {
  const model = (era, id) => landmarkDefinitions(era).find(landmark => landmark.id === id)?.build(false)
  for (const era of cityEditions) {
    const columns = model(era, piazzettaColumnsId)
    columns.updateMatrixWorld(true)
    // The lion stands over the eastern column and the saint over the western one.
    assert.equal(hit(columns, [9.85, 3.56, 30], [0, 0, -1]).object.material.name, 'landmark-bronze', era)
    assert.equal(hit(columns, [-9.85, -3.56, 30], [0, 0, -1]).object.material.name, 'landmark-statue', era)
    assert.ok(hit(columns, [-9.85, -3.56, 30], [0, 0, -1]).point.z > 16, era)
    assert.equal(featureEvidence(era, piazzettaColumnsId).attributes.roof.grade, 'N')
  }
  assert.equal(model('1500', loggettaId), undefined)
  assert.equal(featureEvidence('1500', loggettaId), undefined)
  for (const era of cityEditions.slice(1)) {
    const loggetta = model(era, loggettaId)
    loggetta.updateMatrixWorld(true)
    // The central arch opens to the east; the side walls are brick until the rebuilding.
    assert.equal(hit(loggetta, [30, -0.3, 2.5], [-1, 0, 0]).object.material.name, 'landmark-ink', era)
    const side = hit(loggetta, [8.6, -20, 3], [0, 1, 0]).object.material.name
    assert.equal(side, ['1913', '1997', 'today'].includes(era) ? 'landmark-stone' : 'landmark-brick', era)
    // Gai's bronze gate closes the podium from 1735–37.
    assert.equal(hit(loggetta, [30, -0.3, 1.5], [-1, 0, 0]).object.material.name === 'landmark-bronze', era !== 'c1729', era)
    assert.ok(featureEvidence(era, loggettaId), era)
  }
  assert.ok(modelWallIds.includes('osm-2526376942-ca5dff331a69e243'))
})
