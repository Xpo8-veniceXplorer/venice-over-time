import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { VectorTile } from '@mapbox/vector-tile'
import maplibregl from 'maplibre-gl'
import Pbf from 'pbf'
import { Box3 } from 'three'
import { coverageFor, evidenceEditionIds, evidenceSources, featureEvidence } from '../src/city-evidence.js'
import { landmarkDefinitions } from '../src/city-landmarks.js'
import { editionSlot } from '../src/evidence-editions.js'

const id = 'vittorio-emanuele-ii-monument'
const proxy = 'osm-19269730-7406b4fccb78317e'
const coordinate = [12.34335032376376, 45.433892834920044]
const read = path => readFileSync(new URL('../public/' + path, import.meta.url))
const mercator = coordinates => maplibregl.MercatorCoordinate.fromLngLat(coordinates)

function containsPoint(triangle, x, y) {
  const [ax, ay, , bx, by, , cx, cy] = triangle
  const a = (bx - ax) * (y - ay) - (by - ay) * (x - ax)
  const b = (cx - bx) * (y - by) - (cy - by) * (x - bx)
  const c = (ax - cx) * (y - cy) - (ay - cy) * (x - cx)
  return [a, b, c].every(value => value > 0) || [a, b, c].every(value => value < 0)
}

test('the Riva monument proxy is absent from every vector tile tier', () => {
  const point = mercator(coordinate)
  for (const zoom of [12, 13, 14, 15, 16]) {
    const x = Math.floor(point.x * 2 ** zoom)
    const y = Math.floor(point.y * 2 ** zoom)
    const layer = new VectorTile(new Pbf(read(`city/tiles/${zoom}/${x}/${y}.pbf`))).layers.buildings
    const tiers = Array.from({ length: layer.length }, (_, index) => layer.feature(index).properties)
      .filter(({ building_id }) => building_id === proxy).map(({ tier }) => tier)
    assert.deepEqual(tiers, [], `zoom ${zoom}`)
  }
})

test('the Riva monument has no ordinary pitched roof at its quay anchor', () => {
  const { origin, quantization, chunks } = JSON.parse(read('roofscape/index.json'))
  const point = mercator(coordinate)
  const reference = mercator(origin)
  const scale = reference.meterInMercatorCoordinateUnits()
  const x = (point.x - reference.x) / scale
  const y = (reference.y - point.y) / scale
  const [chunk, cx, cy] = chunks.find(([, , , west, south, east, north]) =>
    x >= west && x <= east && y >= south && y <= north)
  for (const [first, last, , faces] of JSON.parse(gunzipSync(read(`roofscape/${chunk}.json.gz`)))) {
    for (let offset = 0; offset < faces.length; offset += 9) {
      assert.ok(!containsPoint(faces.slice(offset, offset + 9), (x - cx) * quantization, (y - cy) * quantization),
        `ordinary roof in editions ${first}–${last}`)
    }
  }
})

test('Ferrari’s roofless monument uses the 1887 inauguration and qualified evidence', () => {
  for (const [index, era] of evidenceEditionIds.map(id => /** @type {[number, string]} */ ([editionSlot(id), id]))) {
    const present = index >= 5
    const record = featureEvidence(era, id)
    const landmark = landmarkDefinitions(era).find(site => site.id === id)
    assert.equal(Boolean(landmark), present, era)
    assert.equal(record?.state, present ? 'present' : 'outside-edition', era)
    assert.equal(coverageFor(era, 'castello').featureIds.includes(id), present, era)
    if (!present) continue
    assert.ok(landmark.pickable)
    for (const overview of [false, true]) {
      const model = landmark.build(overview)
      assert.deepEqual(model.children.map(child => child.material.name).sort(),
        ['landmark-bronze', 'landmark-stone', 'landmark-trim'])
      const top = tone => new Box3().setFromObject(model.children.find(child => child.material.name === 'landmark-' + tone)).max.z
      assert.ok(top('bronze') > top('trim') + 2)
      // The 2011 restoration record: a 4.50 m statue on a pedestal, 10.00 m overall.
      assert.ok(Math.abs(new Box3().setFromObject(model).max.z - 10) < 0.05)
      assert.ok(Math.abs(top('trim') - 5.5) < 0.01)
    }
    assert.match(record.note.en, /Ettore Ferrari/)
    assert.match(record.note.it, /1887/)
    // An open-air sculpture has no roof (grade N).
    assert.deepEqual(Object.values(record.attributes).map(({ grade }) => grade), ['B', 'C', 'C', 'N', 'C', 'B'])
    assert.ok(record.sourceIds.every(sourceId => evidenceSources[sourceId]?.url))
    assert.equal(evidenceSources['vittorio-emanuele-osm'].rights.en, 'ODbL 1.0')
  }
})
