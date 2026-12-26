// The I7 city bake: the follow-ons of the I6 church rule that the re-checks after I6 found, the bell towers on parcels of
// their own, the Zitelle survey volumes and F-GIU2's Giudecca mask (public/reviews/district-audits/bake-i7-corrections.json).
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import evidence from '../research/data/period-city/tile-evidence.json' with { type: 'json' }
import events from '../research/data/period-city/events.json' with { type: 'json' }
import rebuilds from '../research/data/period-city/church-rebuilds.json' with { type: 'json' }
import zitelle from '../research/data/period-city/zitelle-ctrn.json' with { type: 'json' }

const eras = ['1500', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']
const byId = Object.fromEntries(events.events.map(event => [event.id, event]))
const root = new URL('../public/city/tiles/16/', import.meta.url)
const walls = readdirSync(root).flatMap(x => readdirSync(new URL(x + '/', root)).flatMap(file => {
  // A pooled Node buffer can start at a byte offset that Pbf ignores, so copy the bytes first.
  const layer = new VectorTile(new Pbf(Uint8Array.from(readFileSync(new URL(`${x}/${file}`, root))))).layers.buildings
  return Array.from({ length: layer?.length ?? 0 }, (_, i) => layer.feature(i).properties).filter(p => p.tier === 'wall')
}))
const drawn = (id, edition) => walls.filter(p => p.building_id === id && p.first <= edition && edition <= p.last)
const units = (prefix, edition) => walls.filter(p => p.building_id.startsWith(prefix) && p.first <= edition && edition <= p.last)
const grades = wall => ['position', 'footprint', 'height', 'roof', 'appearance', 'date'].map(a => wall[a + '_grade']).join('')
const note = wall => evidence.records[wall.evidence_id].note

test('the Angelo Raffaele towers and the Carmini chancel stand in at their present heights in 1500', () => {
  for (const [id, height] of [['osm-23758210-03849a2de467bf7d', 28.82], ['osm-23758210-8fcc7be92bcb35df', 13.68]]) {
    const [wall] = drawn(id, 0)
    assert.equal(wall.height, height, id)
    assert.equal(grades(wall), 'DDDDDC', id)
    assert.match(note(wall).en, /no source gives the number, position or form of its towers/)
    assert.match(note(wall).en, /Levi \(1890, p\. 16\) dates its bell tower, about 31 m high, to the rebuilding of 1618/)
  }
  const [chancel] = drawn('osm-1388437500-251656516714aac4', 0)
  assert.equal(chancel.event_ids, 'carmini-chancel-rebuilt')
  assert.equal(grades(chancel), 'CDDDDC')
  assert.doesNotMatch(note(chancel).en, /atlas type/)
})

test('San Rocco’s apses keep their own carry-back, and their cards say the restructuring kept them', () => {
  for (const id of Object.keys(rebuilds.events['san-rocco-rebuilt'].keep)) {
    for (const edition of [0, 1]) {
      const [wall] = drawn(id, edition)
      assert.equal(wall.height_source, 'period-city-persisted', id)
      assert.equal(wall.event_ids, undefined, id)
      assert.match(note(wall).en, /the restructuring of 1726–32 kept/, id)
      assert.match(note(wall).it, /la ristrutturazione del 1726–32 conservò/, id)
    }
  }
})

test('a c. 1729 card says when the dated works span the edition', () => {
  for (const [id, event] of [['osm-19270230-c1337699f15b621a', 'santa-fosca-rebuilt'], ['osm-1388437500-a4595043605d1312', 'san-rocco-rebuilt'],
    ['osm-1388006700-23c82af9fe860342', 'san-bartolomeo-rebuilt']]) {
    const { earliest, latest } = byId[event]
    assert.ok(earliest <= 1729 && 1729 <= latest, event)
    const [wall] = drawn(id, 1)
    assert.match(note(wall).en, /^In c\. 1729 .* is drawn/, id)
    assert.match(note(wall).en, /1729/, id)
  }
})

test('the 1808 church parcels and kept walls of a lowered church stand with it at 9 m', () => {
  // San Vidal, San Moisè, San Luca, Santa Maria del Giglio, San Zulian and San Maurizio in 1500
  // (san-marco-1500-independent-final-recheck-i6.json, bakeCorrections[0]).
  for (const [prefix, event] of [['roof-epfl1808-15759-', 'san-vidal-rebuilt'], ['roof-epfl1808-15806-', 'san-moise-rebuilt'],
    ['roof-epfl1808-15756-block-', 'san-luca-rebuilt'], ['roof-epfl1808-15818-', 'santa-maria-del-giglio-restored'],
    ['roof-epfl1808-15888-', 'san-zulian-rebuilt'], ['roof-epfl1808-15822-', 'san-maurizio-rebuilt']]) {
    const found = units(prefix, 0)
    assert.ok(found.length, prefix)
    for (const wall of found) {
      assert.equal(wall.height, 9, wall.building_id)
      assert.ok(wall.event_ids.split(',').includes(event), wall.building_id)
    }
  }
  // San Bartolomeo's kept walls in 1500 and c. 1729, which keep their treatment.
  for (const id of ['osm-20223010-1bb264d8757bf4cf', 'osm-20223010-1c5019a5e44d4f45', 'osm-19269990-7cb61851d9704e0f']) {
    for (const edition of [0, 1]) {
      const [wall] = drawn(id, edition)
      assert.equal(wall.height, 9, id)
      assert.equal(wall.height_source, 'period-city-kept', id)
      assert.equal(wall.event_ids, 'san-bartolomeo-rebuilt', id)
    }
  }
  // A kept wall the 1808 estimate draws lower than the church keeps it, such as those on San Giacomo di Rialto's parcel.
  assert.deepEqual(drawn('osm-19270230-2f0e0b6f4ccef09f', 0).map(wall => wall.height), [6.2])
})

test('San Maurizio distinguishes the 1106 fire from the uncertain rebuilding date and the church consecrated in 1590', () => {
  const [early] = drawn('osm-4316137040-3c3efe51cfcd3574', 0)
  assert.equal(early.height, 9)
  assert.equal(grades(early), 'CDCCCC')
  assert.match(note(early).en, /^In 1500 an earlier church stood.*5 April 1106.*Dandolo.*1105.*age of the church of 1500 is uncertain/)
  assert.match(note(early).it, /5 aprile 1106.*Dandolo.*1105.*età della chiesa del 1500 è incerta/)
  const [later] = drawn('osm-4316137040-3c3efe51cfcd3574', 1)
  assert.equal(later.height, 10.96)
  // I8: the present outline follows San Geminiano's plan, so the stand-in's footprint is D too
  // (san-marco-c1729-independent-final-recheck-i7.json, bakeCorrections[1]).
  assert.equal(grades(later), 'CDDDDC')
  assert.match(note(later).en, /^In c\. 1729 the church rebuilt in the sixteenth century and consecrated in 1590 stood/)
  assert.match(note(later).en, /which the present outline follows/)
  // The church parcel is not drawn beside the stand-in (review round 1). I8: the register's annexed rooms are drawn as
  // their own 1808 roof unit, with the register's reason on the card (bakeCorrections[2]).
  assert.deepEqual(units('roof-epfl1808-15822-', 1), [])
  const [rooms] = units('roof-epfl1808-15824-way-6934-', 1)
  assert.equal(grades(rooms), 'CCCCCC')
  assert.match(note(rooms).en, /sacred rooms annexed to the church with a courtyard/)
  assert.match(note(rooms).en, /drawn as the 1808 roof unit at its storey estimate/)
  const [annex] = units('roof-epfl1808-15824-way-6934-', 0)
  assert.equal(annex.height, 9)
  assert.match(note(annex).en, /sacred rooms annexed to the church with a courtyard/)
  assert.match(note(annex).en, /The 1808 parcel does not establish the earlier church’s form, so the footprint is graded D\./)
  assert.doesNotMatch(note(annex).en, /records the later church/)
})

test('San Salvador, San Lorenzo and San Martino grade D what their sources say the present outline does not show', () => {
  for (const [id, expected, phrase] of [['osm-1388003532-eb887f1b7c9bbaba', 'CDCCCC', /much larger than the old one/],
    ['osm-8145948922-b8f40a98ecf9bc86', 'CDCDCC', /under a dome with a low pointed roof/],
    ['osm-8147499120-57df836c1b4c2155', 'CDCDCC', /through ninety degrees/]]) {
    const [wall] = drawn(id, 0)
    assert.equal(wall.height, 9, id)
    assert.equal(grades(wall), expected, id)
    assert.match(note(wall).en, phrase, id)
  }
})

test('the two San Francesco towers stand in for the older towers that Levi records', () => {
  for (const [id, page] of [['osm-8148715072-00bd6c47ff5b96f4', 35], ['osm-4101059602-c39ff7ebe8f23baa', 36]]) {
    const [wall] = drawn(id, 0)
    assert.equal(grades(wall), 'CDDDDC', id)
    assert.match(note(wall).en, new RegExp(`Levi \\(1890, p\\. ${page}\\)`), id)
    assert.match(note(wall).en, /stands in for it at its present height/, id)
  }
})

test('Santa Maria della Fava stands from 1715, without Massari’s apse of 1750', () => {
  assert.deepEqual([byId['santa-maria-della-fava-rebuilt'].earliest, byId['santa-maria-della-fava-rebuilt'].latest], [1705, 1715])
  const parts = ['osm-1388013470-63df927853c7e429', 'osm-20658830-06d47f12a1508f12', 'osm-20658830-adc210e4c5f1d80f']
  const apse = ['osm-1692766742-295f95a20d6525f0', 'osm-8141200842-9ebf00cea4fee2e7']
  for (const id of [...parts, ...apse]) assert.deepEqual(drawn(id, 0), [], id)
  // After their events the church and its apse cite them (review round 1).
  for (const edition of [1, 2, 5]) {
    for (const id of parts) assert.equal(drawn(id, edition)[0].event_ids, 'santa-maria-della-fava-rebuilt', id)
  }
  for (const id of apse) {
    assert.deepEqual(drawn(id, 1), [], id)
    for (const edition of [2, 5]) {
      const [wall] = drawn(id, edition)
      assert.equal(wall.event_ids, 'santa-maria-della-fava-apse-built', id)
      assert.match(note(wall).en, /^Santa Maria della Fava’s apse built \(1750\)\./, id)
    }
  }
})

test('the Scuola Dalmata’s event names its own outline', () => {
  assert.deepEqual(byId['scuola-dalmata-seat-built'].geometryRef[0].ways, [314636453])
  // I8 stands San Severo's site in for the razed church in 1500 and c. 1729 (test/i8-rebake.test.js).
})

// I8 replaces the Levi heights of the bell-tower parcels with the citywide tower rule (test/i8-rebake.test.js).

test('the Zitelle church body and dome drum stand at their CTRN eaves from c. 1729 to Today', () => {
  for (const { properties } of zitelle.features) {
    assert.deepEqual(drawn(properties.id, 0), [], properties.id)
    for (let edition = 1; edition < eras.length; edition++) {
      const parts = drawn(properties.id, edition)
      assert.ok(parts.length, `${properties.id} ${eras[edition]}`)
      for (const wall of parts) {
        assert.equal(wall.height, properties.survey.grondaM, properties.id)
        assert.equal(wall.gable_across_rise, 0, properties.id)
        assert.equal(wall.height_source_id, properties.idedi, properties.id)
        assert.equal(grades(wall), 'CCCDCC', properties.id)
        assert.match(note(wall).en, new RegExp(`CTRN record ${properties.idedi}`), properties.id)
      }
    }
  }
})

test('a church parcel says why it stands with the earlier church', () => {
  // San Lio's strip outside the present outline belongs to the register entry of the church parcel inside it.
  const [strip] = units('roof-epfl1808-15905-way-12713-', 0)
  assert.equal(strip.height, 9)
  assert.match(note(strip).en, /another polygon of the register entry of a church parcel/)
  assert.doesNotMatch(note(strip).en, /The parcel lies mostly inside the present church/)
  const [inside] = units('roof-epfl1808-15759-block-', 0)
  assert.match(note(inside).en, /The parcel lies mostly inside the present church/)
  // A parcel's card describes the parcel's outline, not the present church's (review round 2).
  for (const wall of [strip, inside, ...units('roof-epfl1808-15824-way-6934-', 0)]) {
    assert.match(note(wall).en, /The outline is the 1808 parcel’s/, wall.building_id)
    assert.doesNotMatch(note(wall).en, /The outline is the present church’s/, wall.building_id)
  }
})

test('San Lio’s earlier-church card says its bell tower is not drawn', () => {
  for (const edition of [0, 1]) {
    const [wall] = drawn('osm-4492680980-958ec7d4c8699d94', edition)
    assert.match(note(wall).en, /The bell tower, pulled down in 1783, has no outline and is not drawn\./)
    assert.match(note(wall).it, /Il campanile, abbattuto nel 1783, non ha una sagoma e non è disegnato\./)
  }
})
