// The I6 city bake: no church or bell tower stands in its present form in an edition before its dated construction or
// rebuilding (research/data/period-city/church-rebuilds.json; public/reviews/district-audits/bake-i6-corrections.json).
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import evidence from '../research/data/period-city/tile-evidence.json' with { type: 'json' }
import events from '../research/data/period-city/events.json' with { type: 'json' }
import rebuilds from '../research/data/period-city/church-rebuilds.json' with { type: 'json' }
import landmarks from '../research/data/period-city/medieval-landmarks.json' with { type: 'json' }

const eras = ['1500', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']
const byId = Object.fromEntries(events.events.map(event => [event.id, event]))
const root = new URL('../public/city/tiles/16/', import.meta.url)
const walls = readdirSync(root).flatMap(x => readdirSync(new URL(x + '/', root)).flatMap(file => {
  // A pooled Node buffer can start at a byte offset that Pbf ignores, so copy the bytes first.
  const layer = new VectorTile(new Pbf(Uint8Array.from(readFileSync(new URL(`${x}/${file}`, root))))).layers.buildings
  return Array.from({ length: layer?.length ?? 0 }, (_, i) => layer.feature(i).properties).filter(p => p.tier === 'wall')
}))
const drawn = (id, edition) => walls.filter(p => p.building_id === id && p.first <= edition && edition <= p.last)
// The stock outlines inside each OpenStreetMap church or tower outline (research/data/period-city/osm-tags.json.gz).
const tags = JSON.parse(gunzipSync(readFileSync(new URL('../research/data/period-city/osm-tags.json.gz', import.meta.url))).toString())
const inside = way => Object.entries(tags).filter(([, row]) => row.container?.ref === `way/${way}` || row.ref === `way/${way}`)
  .map(([id]) => id)

test('each rebuilt church or tower names a dated construction whose earlier editions it treats', () => {
  for (const [id, entry] of Object.entries(rebuilds.events)) {
    const event = byId[id]
    // A demolished church stands in before its demolition, mapped by its 1808 parcel, such as San Severo
    // (castello-1500-independent-final-recheck-i7.json, bakeCorrections[2]).
    const demolished = event?.kind === 'demolition'
    assert.ok(event?.kind === 'construction' || (demolished && event.geometryRef.some(ref => ref.type === 'epfl-1808')), id)
    assert.deepEqual(Object.keys(entry.treatment).map(era => eras.indexOf(era)).sort(), [...event.effect.before].sort(), id)
    for (const treatment of Object.values(entry.treatment)) {
      assert.ok(['earlier', 'omitted', 'standin'].includes(treatment), id)
      if (treatment !== 'omitted') assert.ok(entry.earlier.en && entry.earlier.it, id)
    }
    if (!demolished) assert.match(event.secondarySources[0].url, /^https:\/\/it\.wikipedia\.org\/w\/index\.php\?title=.+&oldid=\d+$/, id)
  }
})

test('before its dated event a church stands at the church type, stands in at height D, or is not drawn', () => {
  const eaves = landmarks.churchType.naveEavesM
  // A part belongs to the first event whose outline holds it, as in the bake: a tower or dome ahead of its church.
  const owner = new Map()
  for (const id of Object.keys(rebuilds.events)) {
    for (const part of byId[id].geometryRef.flatMap(ref => ref.ways ?? []).flatMap(inside)) if (!owner.has(part)) owner.set(part, id)
  }
  let checked = 0
  for (const [id, entry] of Object.entries(rebuilds.events)) {
    const ways = byId[id].geometryRef.flatMap(ref => ref.ways ?? [])
    for (const era of Object.keys(entry.treatment)) {
      const edition = eras.indexOf(era)
      for (const part of ways.flatMap(inside).filter(part => !Object.hasOwn(entry.keep ?? {}, part))) {
        // A part listed under parts takes its own treatment (bake-i7-corrections.json).
        const treatment = (entry.parts?.[part]?.treatment ?? entry.treatment)[era]
        for (const wall of drawn(part, edition)) {
          // Kept walls are checked below, and a tower or dome ahead of its church follows its own event.
          if (wall.height_source === 'period-city-kept' || owner.get(part) !== id) continue
          checked++
          assert.notEqual(treatment, 'omitted', `${id} ${era} ${part}`)
          assert.equal(wall.event_ids, id, `${id} ${era} ${part}`)
          const record = evidence.records[wall.evidence_id]
          assert.ok(record.sources.date.includes(`period-city-event-${id}`), `${id} ${era} ${part}`)
          if (treatment === 'earlier') {
            assert.equal(wall.height, eaves, `${id} ${era} ${part}`)
            assert.equal(wall.height_grade, 'C', `${id} ${era} ${part}`)
            assert.equal(wall.roof_rise, undefined, `${id} ${era} ${part}`)
            assert.match(record.note.en, /takes 9 m, the nave eaves of the atlas type/)
            assert.match(record.note.it, /prende 9 m, la gronda della navata del tipo dell’atlante/)
          } else {
            assert.equal(wall.height_grade, 'D', `${id} ${era} ${part}`)
            if (entry.standinHeight) {
              assert.equal(wall.height, entry.standinHeight)
              assert.equal(wall.height_method, 'historic-height-proxy')
              for (const lang of ['en', 'it']) assert.ok(record.note[lang].includes(entry.heightNote[lang]))
            } else {
              assert.match(record.note.en, /stands in for it at its present height/)
            }
          }
        }
      }
    }
  }
  assert.ok(checked > 100, `${checked} walls`)
})

test('a bell tower older than its church’s rebuilding keeps its own carry-back', () => {
  for (const [id, entry] of Object.entries(rebuilds.events)) {
    for (const [part, reason] of Object.entries(entry.keep ?? {})) {
      assert.ok(reason.en && reason.it, part)
      for (const era of Object.keys(entry.treatment)) {
        const parts = drawn(part, eras.indexOf(era))
        assert.ok(parts.length, `${id} ${era} ${part}`)
        for (const wall of parts) assert.equal(wall.event_ids, undefined, `${id} ${era} ${part}`)
      }
    }
  }
})

test('San Moisè and San Fantin stand as one earlier church at 9 m in 1500', () => {
  for (const id of [
    'osm-1388025550-c18bd917c55a731f', 'osm-8134032532-09f6cd997ab59d05', 'osm-20658830-e4c9f9549f2dee86',
    'osm-23733090-908df9b0b49c7bc1', 'osm-21069800-8400ab0c3f7a4b62', 'osm-1388006700-1e515ed130c061b1',
    'osm-20658830-86ea6a13a786cba9', 'osm-20658830-6233f76d6269df18', 'osm-1388006700-9261f844c53d17e2',
    'osm-8134186892-3a828ee0f0113413',
  ]) {
    const parts = drawn(id, 0)
    assert.ok(parts.length, id)
    for (const wall of parts) {
      assert.equal(wall.height, 9, id)
      assert.equal(wall.base, 0, id)
      assert.equal(wall.height_method, 'atlas-church-type', id)
      assert.match(evidence.records[wall.evidence_id].note.en, /^In 1500 the (medieval|older) church stood/, id)
    }
  }
})

test('the Castello churches of the follow-up re-check are not drawn before they were built', () => {
  // San Giorgio dei Greci (1539–77) and the Pietà (1745–60) stand from their dates; Sant’Antonin’s 1500 church is the
  // earlier one, beside a stand-in for the bell tower completed in 1750.
  for (const id of ['osm-1388008450-59c22f88965268a4', 'osm-8146217882-06325432c85e1012']) {
    assert.deepEqual(drawn(id, 0), [], id)
    assert.ok(drawn(id, 1).length, id)
  }
  for (const id of ['osm-176512910-bf6d2e6eb798252d', 'osm-1388025550-1bf96009963acad7', 'osm-19270180-0c0595aa70623ce8',
    'osm-8147253520-8a90301a449e7f14', 'osm-8147253520-a9faac01ad3dbda2']) {
    assert.deepEqual([...drawn(id, 0), ...drawn(id, 1)], [], id)
    assert.ok(drawn(id, 2).length, id)
  }
  for (const id of ['osm-8146268370-efcb2c4c6a788de1', 'osm-19269730-2195750615238f49', 'osm-8146268370-0d807a15524e6f1a']) {
    assert.deepEqual(drawn(id, 0).map(wall => wall.height), [9], id)
  }
  const [tower] = drawn('osm-4308969490-7e4b023a247566f0', 1)
  assert.equal(tower.event_ids, 'sant-antonin-campanile-completed')
  assert.equal(tower.height_grade, 'D')
})

test('the hotel swimming pool east of the Zitelle is not drawn as a building in any edition', () => {
  // Its outline is OSM way 138995740, tagged leisure=swimming_pool (giudecca-1997-independent-final-recheck-i5.json).
  for (let edition = 0; edition < eras.length; edition++) assert.deepEqual(drawn('osm-23828290-dee668d13746eabe', edition), [], eras[edition])
})

test('review round 1: kept walls, storey-rule towers and the church parcels of omitted churches follow the rule too', () => {
  // San Giacomo di Rialto's kept wall stands as the earlier church in 1500 and keeps its own treatment.
  const [kept] = drawn('osm-20717560-86aa7525803ae7fc', 0)
  assert.equal(kept.height, landmarks.churchType.naveEavesM)
  assert.equal(kept.height_source, 'period-city-kept')
  assert.equal(kept.event_ids, 'san-giacomo-di-rialto-replanned')
  // Santo Stefano's tower, which the storey rule keeps at its Today height, stands in with height D in 1500.
  for (const id of ['osm-8128696272-66a6348f946c8a96', 'osm-8132287572-820383332f505224']) {
    const [tower] = drawn(id, 0)
    assert.equal(tower.event_ids, 'santo-stefano-campanile-restored', id)
    assert.equal(tower.height_grade, 'D', id)
  }
  // The Pietà's and the Scalzi's 1808 church parcels belong to the later churches, so no roof unit of them stands.
  for (const [id, editions] of [['roof-epfl1808-15754-way-3216-block-2ee44d521aa84fe8', [0, 1]],
    ['roof-epfl1808-15754-way-3138-block-2ee44d521aa84fe8', [0, 1]], ['roof-epfl1808-15866-block-fc53b56142266bef', [0]]]) {
    for (const edition of editions) assert.deepEqual(drawn(id, edition), [], `${id} ${eras[edition]}`)
  }
})
