// The corrections of the last city re-bake (I3), from the re-check wave after the final review re-bake
// (public/reviews/district-audits/bake-i3-corrections.json, docs/period-city.md#the-last-re-bake).
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import evidence from '../data/period-city/tile-evidence.json' with { type: 'json' }
import { featureCard } from '../src/review-reader.js'

globalThis.location ??= new URL('https://example.com')

const root = new URL('../public/city/tiles/16/', import.meta.url)
const features = readdirSync(root).flatMap(x => readdirSync(new URL(x + '/', root)).flatMap(file => {
  const y = Number(file.replace('.pbf', ''))
  // A pooled Node buffer can start at a byte offset that Pbf ignores, so copy the bytes first.
  const layer = new VectorTile(new Pbf(Uint8Array.from(readFileSync(new URL(`${x}/${file}`, root))))).layers.buildings
  return Array.from({ length: layer?.length ?? 0 }, (_, i) => ({ feature: layer.feature(i), tile: [Number(x), y] }))
}))
const walls = (id, edition) => features.filter(({ feature: { properties: p } }) =>
  p.building_id === id && p.tier === 'wall' && p.first <= edition && edition <= p.last).map(({ feature }) => feature.properties)
const tiers = (id, edition) => features.filter(({ feature: { properties: p } }) =>
  p.building_id === id && p.first <= edition && edition <= p.last).map(({ feature }) => feature.properties.tier)
const note = properties => evidence.records[properties.evidence_id]?.note.en ?? ''
const grades = p => ['position', 'footprint', 'height', 'roof', 'appearance', 'date'].map(a => p[a + '_grade']).join('')

test('San Giuseppe di Castello stands whole in 1846–1913 and its parcel draws no strip beside it', () => {
  for (const edition of [2, 3, 4, 5]) {
    assert.equal(walls('epfl1808-15793', edition).length, 0, String(edition))
    // The nave and its parts are no longer cut by the garden.
    for (const id of ['osm-8147499120-a7a9c09287ac1c6b', 'osm-8201732402-19e65abfd80be860', 'osm-8201732422-076d2bbf557a21c6']) {
      assert.ok(walls(id, edition).length, `${edition} ${id}`)
    }
    // The convent parcel, which the 1846 and c. 1863 plans draw built, stands instead of the garden.
    assert.ok(walls('epfl1808-15794', edition).length, String(edition))
  }
})

test('the Santa Croce palaces follow their dated sources in 1500 and c. 1729', () => {
  const soranzo = 'osm-18047380-7470dca60f65a448'
  const mocenigo = 'osm-19269730-0f1fa96540a557b8'
  // Palazzo Soranzo Cappello was built in the late sixteenth century, so the 1808 roof units take its site in 1500.
  assert.equal(walls(soranzo, 0).length, 0)
  for (const edition of [1, 2, 5]) {
    const standing = walls(soranzo, edition)
    assert.ok(standing.length && standing.every(p => p.event_ids === 'palazzo-soranzo-cappello-built' && p.date_grade === 'C'), String(edition))
  }
  // Palazzo Mocenigo stands in 1500 as the nearly square palace around its court, at the height of the roof unit.
  const early = walls(mocenigo, 0)
  assert.ok(early.length)
  for (const p of early) {
    assert.equal(p.height, 9.3)
    assert.equal(grades(p), 'CCCCCC')
    assert.equal(p.event_ids, 'palazzo-mocenigo-san-stae-enlarged')
    for (const attribute of ['footprint', 'height', 'appearance', 'date']) {
      assert.ok(evidence.records[p.evidence_id].notes[attribute].en.length > 40, attribute)
    }
    assert.match(evidence.records[p.evidence_id].notes.footprint.en, /nearly square around a central court/)
  }
  for (const edition of [1, 5]) {
    const present = walls(mocenigo, edition)
    assert.ok(present.length && present.every(p => p.height === 22.16 && p.event_ids === 'palazzo-mocenigo-san-stae-enlarged' &&
      p.date_grade === 'C'), String(edition))
    // The card carries the museum's qualified dating in both languages.
    assert.match(note(present[0]), /only probably to the beginning of the seventeenth century/)
    assert.match(evidence.records[present[0].evidence_id].note.it, /solo probabilmente all’inizio del Seicento/)
  }
})

test('the submarine at the Arsenale draws only in Today, as a plain hull without a roof or façade', () => {
  const submarine = 'osm-20716090-5741f082a3b88fbe'
  for (const edition of [0, 1, 2, 5, 6]) assert.equal(tiers(submarine, edition).length, 0, String(edition))
  const [hull, ...rest] = walls(submarine, 7)
  assert.equal(rest.length, 0)
  assert.equal(hull.height, 4.75)
  assert.equal(hull.facade_type, 'none')
  assert.equal(hull.roofless, true)
  assert.deepEqual(tiers(submarine, 7), ['wall'])
  assert.equal(evidence.records[hull.evidence_id].kind, 'vessel')
  assert.equal(grades(hull), 'CBCNDC')
  // The card gives no building materials or roof covering, and the roof is not applicable.
  for (const [locale, heading, notApplicable] of [['en', 'Materials, colour and façade', 'Not applicable'],
    ['it', 'Materiali, colore e facciata', 'Non applicabile']]) {
    const card = featureCard('today', 'ordinary-building', locale, hull)
    assert.ok(card.includes(notApplicable), locale)
    assert.ok(!card.includes(heading), locale)
  }
})

test('kept 1500–1913 walls without a record of their own carry the pipeline evidence', () => {
  // The Carpaccio chimney wall and the Bovolo wall follow the 1500 roof units; the chimney samples the roof height.
  for (const id of ['osm-1388022190-95b07b2addc3ff60', 'osm-19269730-81d2e2beac69b1ba']) {
    const [wall] = walls(id, 0)
    assert.equal(wall.height_source, 'period-city-kept', id)
    assert.equal(grades(wall), 'CCCCCC', id)
  }
  // The San Gallo hold, the San Luca frontage and the Ala Napoleonica relief keep their massing at height D, and the
  // note gives the pipeline estimate beside it.
  for (const [id, editions] of [['osm-18041640-e2969aa41c8d605a', [0, 1, 2, 3, 4, 5]],
    ['osm-19269990-0a66cfcfbd881ba0', [0, 1]], ['osm-1388006700-77e889127e35a22c', [4, 5]]]) {
    for (const edition of editions) {
      assert.ok(walls(id, edition).length, `${id} ${edition}`)
      for (const wall of walls(id, edition)) {
        assert.equal(wall.height_source, 'atlas-modern-massing', `${id} ${edition}`)
        assert.equal(wall.height_grade, 'D', `${id} ${edition}`)
        assert.ok(['C', 'B'].includes(wall.date_grade), `${id} ${edition}`)
        assert.match(note(wall), /keeps its earlier massing, [\d.]+ m, for .* The pipeline estimate for the outline is [\d.]+ m/)
      }
    }
  }
})

test('the Dorsoduro 1997 download lists the pipeline grade of every attribute the signed walls’ profiles grade D', () => {
  const download = JSON.parse(readFileSync(new URL('../public/reviews/ordinary/dorsoduro-1997.json', import.meta.url)))
  let replaced = 0
  for (const [id, record] of Object.entries(download.records)) {
    if (record.retiredInBake) continue
    const profile = download.profiles[record.profile]
    for (const model of record.wallModels) {
      for (const [attribute, row] of Object.entries(profile)) {
        if (row.grade !== 'D' || !model.height_source?.startsWith('period-city-')) continue
        assert.ok(['A', 'B', 'C'].includes(model[attribute + '_grade']), `${id} ${attribute}`)
        if (attribute !== 'height') replaced++
      }
    }
  }
  // 15 unlocated dispositions on five attributes and the three Formenti walls on roof and appearance.
  assert.equal(replaced, 81)
})
