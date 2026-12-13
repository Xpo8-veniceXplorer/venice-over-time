import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { featureFilter } from '@maplibre/maplibre-gl-style-spec'
import maplibregl from 'maplibre-gl'
import { Box3, Raycaster, Vector3 } from 'three'
import { landmarkDefinitions } from '../src/city-landmarks.js'
import { evidenceEditionIds, evidenceSources, featureEvidence } from '../src/city-evidence.js'
import { cityStyle } from '../src/city-style.js'
import { editionSlot } from '../src/evidence-editions.js'
import { clockTowerTodayTiles } from '../src/piazza-today.js'
import { chunkRoofMasks, roofscapeBuffers } from '../src/roofscape.js'
import { featureCard } from '../src/review-reader.js'

const towerId = 'san-marco-clock-tower-today'
const procuratieId = 'san-marco-procuratie-vecchie-today'
const model = (id, overview) => landmarkDefinitions('today').find(site => site.id === id).build(overview)
const face = (group, x, z) => new Raycaster(new Vector3(x, -10, z), new Vector3(0, 1, 0)).intersectObject(group)[0]

test('Today has an open Mercerie passage, a blue dial, flanking wings and raised bell strikers', () => {
  for (const overview of [true, false]) {
    const tower = model(towerId, overview)
    assert.equal(face(tower, 0, 3), undefined)
    assert.ok(face(tower, 2.5, 3))
    assert.equal(face(tower, 0, 11).object.material.name, 'landmark-dial-blue')
    for (const side of [-1, 1]) {
      assert.ok(face(tower, side * 6, 8))
      assert.equal(face(tower, side * 1.43, 24.75).object.material.name, 'landmark-bronze')
    }
    const early = landmarkDefinitions('1500').find(site => site.id === 'san-marco-clock-tower-core-1500')
    assert.equal(new Box3().setFromObject(early.build(overview)).max.z, 24)
    assert.equal(face(early.build(overview), 6, 8), undefined)
  }
})

test('the north frontage has a recessed arcade and paired openings on both upper floors', () => {
  for (const overview of [true, false]) {
    const front = model(procuratieId, overview)
    const pitch = 154 / 50
    for (const i of [-25, 0, 24]) {
      const pier = face(front, i * pitch, 2)
      const bay = face(front, (i + 0.5) * pitch, 2)
      assert.equal(pier.object.material.name, 'landmark-trim')
      assert.equal(bay.object.material.name, 'landmark-ink')
      assert.ok(bay.distance - pier.distance > 0.5)
      for (const z of [8, 14]) {
        for (const offset of [0.25, 0.75]) assert.equal(face(front, (i + offset) * pitch, z).object.material.name, 'landmark-ink')
        assert.notEqual(face(front, (i + 0.5) * pitch, z).object.material.name, 'landmark-ink')
      }
    }
  }
})

test('Today Piazza additions have sourced bilingual cards confined to their edition', () => {
  for (const [id, en, it] of [[towerId, /Clock Tower/, /Torre dell’Orologio/], [procuratieId, /north arcade/, /portico nord/]]) {
    for (const era of evidenceEditionIds) {
      assert.equal(landmarkDefinitions(era).some(site => site.id === id), era === 'today')
      assert.equal(Boolean(featureEvidence(era, id)), era === 'today')
    }
    const record = featureEvidence('today', id)
    for (const { grade, sourceIds, note } of Object.values(record.attributes)) {
      assert.equal(grade, 'C')
      assert.ok(sourceIds.length && sourceIds.every(key => evidenceSources[key]?.url))
      assert.ok(note.en && note.it)
    }
    assert.match(featureCard('today', id, 'en', { id }), en)
    assert.match(featureCard('today', id, 'it', { id }), it)
  }
})

test('Today carries forward the sixteen Salute drum windows as an inference', () => {
  const id = 'santa-maria-della-salute'
  for (const overview of [true, false]) {
    const church = model(id, overview)
    for (let i = 0; i < 16; i++) {
      const angle = (2 * i + 1) * Math.PI / 16
      const radial = new Vector3(Math.cos(angle), Math.sin(angle), 0)
      const start = new Vector3(0, 12, 27).addScaledVector(radial, 14)
        .addScaledVector(new Vector3(-radial.y, radial.x, 0), 0.1)
      const opening = new Raycaster(start, radial.negate()).intersectObject(church)[0]
      assert.equal(opening.object.material.name, 'landmark-ink')
      assert.ok(opening.distance > 1.4)
    }
  }
  const record = featureEvidence('today', id)
  assert.equal(record.attributes.appearance.grade, 'C')
  assert.ok(record.sourceIds.includes('salute-baedeker-1913'))
  assert.match(record.attributes.appearance.note.en, /sixteen/)
  assert.match(record.attributes.appearance.note.it, /sedici/)
})

test('the Today model supplants both stock facades and the roof over the terrace, leaving 1997 unchanged', () => {
  globalThis.location ??= new URL('https://example.org')
  for (const [era, options, kept] of [['today', {}, false], ['today', { tracings: true }, true], ['1997', {}, true]]) {
    const layers = cityStyle(era, options).layers
    for (const [layer, tier] of [['city-buildings', 'wall'], ['city-roofs', 'roof'], ['city-ridges', 'ridge']]) {
      const filter = featureFilter(layers.find(item => item.id === layer).filter)
      for (const building_id of clockTowerTodayTiles) {
        assert.equal(filter.filter({ zoom: 15 }, { type: 3, properties: { building_id, tier, first: 6, last: 7 } }), kept)
      }
    }
  }
  const { MercatorCoordinate } = maplibregl
  const index = JSON.parse(readFileSync(new URL('../public/roofscape/index.json', import.meta.url)))
  const [chunk, x, y] = index.chunks.find(([key]) => key === '0_-540')
  const data = JSON.parse(gunzipSync(readFileSync(new URL(`../public/roofscape/${chunk}.json.gz`, import.meta.url))))
  const origin = MercatorCoordinate.fromLngLat(index.origin)
  const focus = MercatorCoordinate.fromLngLat(landmarkDefinitions('today').find(site => site.id === towerId).coordinate)
  const dx = (focus.x - origin.x) / origin.meterInMercatorCoordinateUnits() - x
  const dy = (origin.y - focus.y) / origin.meterInMercatorCoordinateUnits() - y
  for (const era of ['today', '1997']) {
    const masks = chunkRoofMasks(index.origin, x, y, era)
    const buffers = roofscapeBuffers(data, editionSlot(era), index.quantization, masks)
    for (const array of [buffers.positions, buffers.ridges]) {
      const covered = array.some((z, i) => i % 3 === 2 && z > 24 && Math.hypot(array[i - 2] - dx, array[i - 1] - dy) < 3)
      assert.equal(covered, era === '1997', era)
    }
  }
})
