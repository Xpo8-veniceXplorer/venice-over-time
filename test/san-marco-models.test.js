import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { test } from 'node:test'
import { featureFilter } from '@maplibre/maplibre-gl-style-spec'
import { Raycaster, Vector3 } from 'three'
import { cityStyle } from '../src/city-style.js'
import { featureEvidence } from '../src/city-evidence.js'
import { landmarkDefinitions } from '../src/city-landmarks.js'
import { dogesPalaceWingIds } from '../src/doges-palace.js'
import { chunkRoofMasks, roofscapeBuffers } from '../src/roofscape.js'
import { appearanceFor } from '../src/period-materials.js'
import { basilicaDomeIds, basilicaId, dogesPalaceId, insideRing, loggettaId, modelWallIds, monumentIds, piazzettaColumnsId, roofMasks } from '../src/san-marco-models.js'

globalThis.location ??= new URL('https://example.com')

const cityEditions = ['1500', 'c1600', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']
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
    // The Ponte dei Sospiri is drawn from 1603, so not in 1500 or c. 1600.
    assert.equal(/Sospiri/.test(model.name), !['1500', 'c1600'].includes(era), `${era}: Ponte dei Sospiri`)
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
  for (const era of ['1500', 'c1600']) assert.equal(across(palace(era)), undefined, era)
  for (const era of ['c1729', '1997']) {
    const bridge = across(palace(era))
    assert.ok(bridge && bridge.point.y > 21 && bridge.point.y < 23, era)
  }
  // The mapped passage (OpenFreeMap feature 1388032252) runs from y = 39.65 to 43.5–44 m in the palace frame.
  for (const overview of [true, false]) {
    const model = palace('today', overview)
    assert.ok(Math.abs(across(model).point.y - 39.65) < 0.2, 'southern face of the passage')
    assert.ok(Math.abs(hit(model, [80.5, 60, 9], [0, -1, 0]).point.y - 43.8) < 0.2, 'northern face')
    assert.equal(hit(model, [80.5, 10, 4], [0, 1, 0]), undefined, 'open canal underneath')
  }
  // The canal front's windows are drawn once its rebuilding was done.
  const windows = model => model.children.find(({ material }) => material.name === 'landmark-ink')
    .geometry.attributes.position.count
  assert.ok(windows(palace('c1729')) > windows(palace('1500')))
  // By 1600 the canal front was finished (1483–1565), so c. 1600 draws its windows too.
  assert.ok(windows(palace('c1600')) > windows(palace('1500')))
})

test('the palace’s lattice and windows lie on the face of both Gothic fronts', () => {
  const model = palace('today')
  // Sweep the upper wall above the windows: the white lattice shows along the whole front, on the wall's face.
  for (const [ray, length] of [[u => hit(model, [u, -10, 24.5], [0, 1, 0]), 73.62], [u => hit(model, [-10, u, 24.5], [1, 0, 0]), 77.47]]) {
    let lattice = 0
    for (let u = 2; u < length - 2; u += 0.1) {
      const surface = ray(u)
      if (surface.object.material.name === 'landmark-trim') lattice++
      assert.ok(Math.min(surface.point.x, surface.point.y) > -0.1 || surface.object.material.name !== 'landmark-wall', `wall at ${u}`)
    }
    assert.ok(lattice > 100, `${lattice} lattice hits`)
  }
})

test('the Basilica’s portals stand in front of their mapped recesses across their doors', () => {
  const model = landmarkDefinitions('today').find(({ id }) => id === basilicaId).build(false)
  model.updateMatrixWorld(true)
  // The back of each recess in the mapped outline (OpenStreetMap way 138800932 in the model's frame), south to north.
  const backs = [[[-26.26, -18.91], [-25.17, -16.61], [-25.28, -13.96], [-26.26, -12.81]], [[-24.99, -11.43], [-25.27, -4.81]],
    [[-26.19, -1.93], [-25.09, 0.37], [-25.6, 6.18], [-26.98, 7.45]], [[-25.77, 10.16], [-25.65, 16.66]],
    [[-27.03, 17.93], [-25.88, 18.9], [-25.93, 23.28], [-27.31, 24.55]]]
  const back = (line, y) => {
    for (let i = 1; i < line.length; i++) {
      const [[x0, y0], [x1, y1]] = [line[i - 1], line[i]]
      if (y >= y0 && y <= y1) return x0 + (x1 - x0) * (y - y0) / (y1 - y0)
    }
    throw new RangeError(`${y} is outside the recess`)
  }
  for (const [i, [y, half]] of [[-15.95, 1.375], [-8.1, 1.55], [2.8, 2.25], [13.45, 1.525], [21.1, 1.15]].entries()) {
    for (const edge of [y - half * 0.95, y, y + half * 0.95]) {
      const door = hit(model, [-40, edge, 1.5], [1, 0, 0])
      assert.equal(door.object.material.name, 'landmark-ink', `portal at ${edge}`)
      assert.ok(door.point.x < back(backs[i], edge) - 0.05, `portal at ${edge} stands at ${door.point.x}`)
    }
  }
})

test('roof masks apply in order: the Loggetta goes, the upper west front gives way to the barrels, the domes above the drums', () => {
  const square = (x, z) => [x, 0, z, x + 16, 0, z, x, 16, z]
  const inner = [[-1, -1], [2, -1], [2, 2], [-1, 2]]
  const outer = [[-1, -1], [9, -1], [9, 9], [-1, 9]]
  const masks = [{ ring: inner, dropAbove: 25.5, colour: '#777e82' }, { ring: outer, dropAbove: 29.5, colour: '#777e82' }]
  const kept = roofscapeBuffers([[0, 7, 0, [...square(0, 27 * 16), ...square(80, 27 * 16)], []]], 7, 16, masks)
  // At 27 m the inner ring drops the face, while the outer ring keeps the one outside the inner ring.
  assert.equal(kept.positions.length, 9)
  assert.equal(kept.positions[0], 5)
  assert.deepEqual(roofMasks.map(({ dropAbove }) => dropAbove), [-Infinity, 25.5, 29.5])

  // A dropped face does not claim the evidence range of the next one.
  const references = [['a', 0, 9, 0, 0, null, 5], ['b', 9, 9, 0, 0, null, 6]]
  const referenced = roofscapeBuffers([[0, 7, 0, [...square(0, 40 * 16), ...square(160, 40 * 16)], [], references]], 7, 16,
    [{ ring: inner, dropAbove: 29.5, colour: '#777e82' }])
  assert.deepEqual(referenced.ordinaryReviews.map(({ id, start, end }) => [id, start, end]), [['b', 0, 1]])
})

test('the shipped San Marco roofs lose the old dome caps, upper west front roof and Loggetta roof', () => {
  const index = JSON.parse(readFileSync(new URL('../public/roofscape/index.json', import.meta.url), 'utf8'))
  // Faces each mask removes, by edition: the Loggetta's roof (tiled only in 1997 and Today), the upper west front's
  // and the dome caps.
  const expected = { 0: [false, true, true], 6: [true, true, true], 7: [true, true, true] }
  for (const [edition, removes] of Object.entries(expected).map(([key, value]) => [Number(key), value])) {
    const removed = [0, 0, 0]
    for (const [name, x, y] of index.chunks.filter(([id]) => ['0_-540', '0_0'].includes(id))) {
      const data = JSON.parse(gunzipSync(readFileSync(new URL(`../public/roofscape/${name}.json.gz`, import.meta.url))).toString())
      const masks = chunkRoofMasks(index.origin, x, y)
      const rings = roofMasks.map(({ ring }) => masks.find(mask => mask.dropAbove === roofMasks.find(item => item.ring === ring).dropAbove))
      const faces = positions => {
        const found = []
        for (let i = 0; i < positions.length; i += 9) {
          const [cx, cy, cz] = [0, 1, 2].map(axis => (positions[i + axis] + positions[i + 3 + axis] + positions[i + 6 + axis]) / 3)
          found.push({ z: cz, mask: rings.findIndex(mask => mask && insideRing(cx, cy, mask.ring)) })
        }
        return found
      }
      const before = faces(roofscapeBuffers(data, edition, index.quantization).positions)
      const after = faces(roofscapeBuffers(data, edition, index.quantization, masks).positions)
      for (const { z, mask } of after) {
        assert.ok(mask < 0 || z <= roofMasks[mask].dropAbove, `${name} edition ${edition}: roof at ${z.toFixed(1)} m stays inside a model`)
      }
      for (const [i] of roofMasks.entries()) {
        removed[i] += before.filter(({ z, mask }) => mask === i && z > roofMasks[i].dropAbove).length
      }
    }
    assert.deepEqual(removed.map(count => count > 0), removes, `edition ${edition}: ${removed} faces removed`)
  }
})

test('the models replace the tile pieces in the walls, window grids and chimneys of every edition', () => {
  for (const era of cityEditions) {
    const layer = cityStyle(era).layers.find(({ id }) => id === 'city-buildings')
    const walls = featureFilter(/** @type {import('@maplibre/maplibre-gl-style-spec').FilterSpecification} */ (layer.filter))
    const feature = id => ({ type: 3, properties: { building_id: id, tier: 'wall', first: 0, last: 7 } })
    for (const id of modelWallIds) assert.equal(walls.filter({ zoom: 17 }, feature(id)), false, `${era} ${id}`)
    assert.equal(walls.filter({ zoom: 17 }, feature('osm-1388040650-35c7af70dd15ecc1')), true, era)
    // The Tracings view draws no models, so it keeps the tile pieces. (The Cadastre view draws no buildings.)
    for (const view of [{ tracings: true }]) {
      const reference = cityStyle(era, view).layers.find(({ id }) => id === 'city-buildings')
      const kept = featureFilter(/** @type {import('@maplibre/maplibre-gl-style-spec').FilterSpecification} */ (reference.filter))
      for (const id of modelWallIds) assert.equal(kept.filter({ zoom: 17 }, feature(id)), true, `${era} ${id}`)
    }
  }
  for (const id of dogesPalaceWingIds) assert.ok(monumentIds.includes(id))
})

test('roof triangles inside the Basilica take lead and those above its drums give way to the domes', () => {
  // One square metre at three heights in a 16-unit quantization, and the same square outside the ring.
  const square = (x, z) => [x, 0, z, x + 16, 0, z, x, 16, z]
  const batch = [0, 7, 0, [...square(0, 160), ...square(0, 640), ...square(320, 640)], []]
  const ring = [[-1, -1], [5, -1], [5, 5], [-1, 5]]
  const plain = roofscapeBuffers([batch], 7, 16)
  const masked = roofscapeBuffers([batch], 7, 16, [{ ring, dropAbove: 29.5, colour: '#777e82' }])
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
      assert.equal(hit(model, [-40, y, 1.5], [1, 0, 0]).object.material.name, 'landmark-ink', `${era} portal at ${y}`)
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
    assert.equal(hit(loggetta, [30, -0.3, 1.5], [-1, 0, 0]).object.material.name === 'landmark-bronze', !['c1600', 'c1729'].includes(era), era)
    // The podium and the side portals date from 1663: before them the side arches stand open and nothing stands in front.
    assert.equal(hit(loggetta, [13.5, -0.3, 5], [0, 0, -1])?.object.material.name, era === 'c1600' ? undefined : 'landmark-stone', era)
    assert.equal(hit(loggetta, [30, -5.17, 3.8], [-1, 0, 0]).object.material.name, era === 'c1600' ? 'landmark-ink' : 'landmark-trim', era)
    assert.ok(featureEvidence(era, loggettaId), era)
  }
  assert.ok(modelWallIds.includes('osm-2526376942-ca5dff331a69e243'))
})
