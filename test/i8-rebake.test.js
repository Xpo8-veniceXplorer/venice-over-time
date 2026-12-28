// The I8 city bake: the citywide bell-tower rule (research/data/period-city/bell-towers.json), the church-parcel cards read against
// their 1808 register entries, San Severo, the Scuola Dalmata, San Maurizio's annexed rooms, San Bartolomeo's kept wall,
// the Zitelle cards and the Ponte Longo outlines (public/reviews/district-audits/bake-i8-corrections.json).
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { VectorTile } from '@mapbox/vector-tile'
import maplibregl from 'maplibre-gl'
import Pbf from 'pbf'
import roofIndex from '../public/roofscape/index.json' with { type: 'json' }
import evidence from '../research/data/period-city/tile-evidence.json' with { type: 'json' }
import towers from '../research/data/period-city/bell-towers.json' with { type: 'json' }
import mask from '../research/data/period-city/giudecca-period-mask.json' with { type: 'json' }
import { featureCard } from '../src/review-reader.js'

globalThis.location ??= new URL('https://example.org')
const eras = ['1500', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']
const root = new URL('../public/city/tiles/16/', import.meta.url)
const walls = readdirSync(root).flatMap(x => readdirSync(new URL(x + '/', root)).flatMap(file => {
  // A pooled Node buffer can start at a byte offset that Pbf ignores, so copy the bytes first.
  const layer = new VectorTile(new Pbf(Uint8Array.from(readFileSync(new URL(`${x}/${file}`, root))))).layers.buildings
  return Array.from({ length: layer?.length ?? 0 }, (_, i) => layer.feature(i).properties).filter(p => p.tier === 'wall')
}))
const drawn = (id, edition) => walls.filter(p => p.building_id === id && p.first <= edition && edition <= p.last)
const units = (prefix, edition) => walls.filter(p => p.building_id.startsWith(prefix) && p.first <= edition && edition <= p.last)
const grades = wall => ['position', 'footprint', 'height', 'roof', 'appearance', 'date'].map(a => wall[a + '_grade']).join('')
const record = wall => evidence.records[wall.evidence_id]
const note = wall => record(wall).note
const parcelWalls = (gid, edition) => [...units(`roof-epfl1808-${gid}-`, edition), ...drawn(`epfl1808-${gid}`, edition)]
const spireTiers = readdirSync(root).flatMap(x => readdirSync(new URL(x + '/', root)).flatMap(file => {
  const layer = new VectorTile(new Pbf(Uint8Array.from(readFileSync(new URL(`${x}/${file}`, root))))).layers.buildings
  return Array.from({ length: layer?.length ?? 0 }, (_, i) => layer.feature(i).properties).filter(p => p.tier === 'spire-overview')
}))
// The overview tiers of a tower's cap in an edition, counted once per height step (a tier can span several tiles).
const spires = (id, edition) => [...new Set(spireTiers.filter(p => p.building_id === id && p.first <= edition && edition <= p.last)
  .map(p => p.base))]

test('the survey measures the standing bell tower while its 1808 parcel supplies the footprint', () => {
  for (const edition of [6, 7]) {
    const [wall] = drawn('campanile-epfl1808-15992', edition)
    for (const locale of ['en', 'it']) {
      const html = featureCard(eras[edition], 'ordinary-building', locale, wall)
      assert.ok(html.includes(note(wall)[locale]), locale)
      assert.ok(html.includes('0.08 / 25.42 / 25.34'), locale)
    }
  }
})

test('historical tower cards show the surveyed triple and eaves-only walls name the single measurement', () => {
  const [tower] = drawn('osm-8156214902-98e771def32ff67f', 2)
  const [house] = drawn('osm-66393180-0394c13b690598e2', 7)
  for (const [locale, label] of [['en', 'Regional survey eaves elevation in metres'], ['it', 'Quota di gronda del rilievo regionale in metri']]) {
    assert.ok(featureCard('1846', 'ordinary-building', locale, tower).includes('1.24 / 35.23 / 33.99<br>ARPAV · 2842245'))
    assert.ok(featureCard('today', 'ordinary-building', locale, house).includes(label + ' · 6.8<br>ARPAV · 2839375'))
  }
})

test('no bell-tower parcel keeps a house roof, a housing appearance grade or a storey estimate on its card', () => {
  let checked = 0
  for (const wall of walls.filter(p => record(p)?.kind === 'tower' && p.first <= 5)) {
    checked++
    assert.ok(wall.gable_across_rise === 0 || wall.taper_rise > 0, wall.building_id)
    assert.equal(wall.appearance_grade, 'D', wall.building_id)
    assert.equal(wall.roof_grade, wall.taper_rise > 0 ? 'C' : 'D', wall.building_id)
    assert.match(note(wall).en, /^The 1808 register lists this parcel as /, wall.building_id)
    assert.doesNotMatch(note(wall).en, /storeys at 3\.1 m|Roof subdivision follows 1808 parcels/, wall.building_id)
    assert.doesNotMatch(note(wall).it, / ([a-zà-ù]+) \1 /, wall.building_id)
  }
  assert.ok(checked >= 30, String(checked))
})

test('San Moisè’s tower stands at its CTRN eaves with Levi’s spire from c. 1729, and stands in for 1500', () => {
  const [early] = parcelWalls('15819', 0)
  assert.deepEqual([early.height, grades(early), early.gable_across_rise, early.taper_rise], [31.3, 'CCDDDC', 0, undefined])
  assert.match(note(early).en, /before it was raised, are unknown/)
  for (const edition of [1, 2, 5]) {
    const [wall] = parcelWalls('15819', edition)
    assert.deepEqual([wall.height, wall.taper_rise, grades(wall)], [31.3, 15.7, 'CCCCDC'], eras[edition])
    assert.match(note(wall).en, /CTRN survey record 2842338 puts the eaves of the standing tower at 31\.3 m/)
    assert.match(note(wall).en, /pyramidal spire from the eaves to his 47 m/)
    assert.equal(spires(wall.building_id, edition).length, 5, eras[edition])
  }
  // 1997 and Today draw the standing tower on its 1808 outline (bell-towers.json, volumes).
  for (const edition of [6, 7]) {
    const [wall] = drawn('campanile-epfl1808-15819', edition)
    assert.deepEqual([wall.height, wall.taper_rise, wall.height_source_id], [31.3, 15.7, '2842338'], eras[edition])
    assert.match(note(wall).en, /No modern outline draws the standing tower/)
  }
})

test('San Moisè’s roof mesh is flat in 1500 and rises to Levi’s 47 m from c. 1729 (review round 1)', () => {
  // The 1500 and c. 1729 block units share one mesh only where their roofs agree (scripts/roofscape-build.py).
  const { origin: anchor, quantization } = roofIndex
  const origin = maplibregl.MercatorCoordinate.fromLngLat(anchor)
  const tower = maplibregl.MercatorCoordinate.fromLngLat([12.336075, 45.432982])
  const scale = origin.meterInMercatorCoordinateUnits()
  const [x, y] = [(tower.x - origin.x) / scale, (origin.y - tower.y) / scale]
  const top = edition => Math.max(...roofIndex.chunks.flatMap(([key, cx, cy]) =>
    JSON.parse(gunzipSync(readFileSync(new URL(`../public/roofscape/${key}.json.gz`, import.meta.url))))
      .filter(([first, last]) => first <= edition && edition <= last)
      .flatMap(([,,, positions]) => positions.flatMap((value, i) => i % 3 === 0 &&
        Math.hypot(value / quantization + cx - x, positions[i + 1] / quantization + cy - y) < 4 ? [positions[i + 2] / quantization] : []))))
  assert.ok(top(0) < 32, String(top(0)))
  for (const edition of [1, 2, 5, 6, 7]) assert.equal(Math.round(top(edition)), 47, eras[edition])
})

test('San Barnaba’s tower carries its spire to Levi’s 35 m from c. 1729, on the view of 1722, and is flat in 1500', () => {
  assert.deepEqual(parcelWalls('15992', 0).map(wall => [wall.taper_rise, wall.roof_grade]), [[undefined, 'D']])
  for (const [edition, [wall]] of [...[1, 2, 5].map(slot => [slot, parcelWalls('15992', slot)]), ...[6, 7].map(slot => [slot, drawn('campanile-epfl1808-15992', slot)])]) {
    assert.deepEqual([wall.height, wall.taper_rise, wall.roof_grade], [25.42, 9.58, 'C'], eras[edition])
    assert.match(note(wall).en, /A view published in 1722 shows this tower with a pointed spire/)
    assert.ok(record(wall).sources.roof.includes('van-der-aa-1722-329'))
  }
})

test('the standing towers measured by CTRN stand at their eaves, and Levi’s 81 m for San Polo is not used', () => {
  for (const [gid, eaves] of [['15912', 27.42], ['15839', 28.73], ['15992', 25.42]]) {
    for (let edition = 0; edition <= 5; edition++) {
      for (const wall of parcelWalls(gid, edition)) {
        assert.deepEqual([wall.height, grades(wall).slice(2, 5)], [eaves, gid === '15912' ? 'DDD' : gid === '15992' && edition > 0 ? 'CCD' : 'CDD'], `${gid} ${eras[edition]}`)
      }
    }
    for (const edition of [6, 7]) assert.equal(drawn(`campanile-epfl1808-${gid}`, edition)[0].height, eaves, gid)
  }
  assert.match(note(parcelWalls('15912', 0)[0]).en, /prints its height as 81 m, which the surveyed eaves do not support/)
})

test('San Bartolomeo’s tower is drawn in every edition, standing in for the earlier tower before 1846', () => {
  for (let edition = 0; edition < eras.length; edition++) {
    const [wall] = drawn('campanile-epfl1808-15886', edition)
    assert.equal(wall.height, 32.48, eras[edition])
    assert.equal(grades(wall), edition < 2 ? 'CDDDDC' : 'CCCDDC', eras[edition])
    // The tower cites the enlargement of 1723–55 that ended with it, before as the change that followed and after as its date.
    assert.equal(wall.event_ids, 'san-bartolomeo-rebuilt', eras[edition])
  }
  assert.match(note(drawn('campanile-epfl1808-15886', 0)[0]).en, /lower medieval bell tower with its spire/)
})

test('no bell tower is drawn twice: the 1808 parcel gives way to a drawn tower outline or model', () => {
  for (const [gid, editions] of [['15766', [0, 1, 2, 3, 4, 5]], ['15987', [0, 1, 2, 3, 4, 5]], ['15929', [0, 1, 2, 3, 4, 5]],
    ['15970', [2, 3, 4, 5]]]) {
    for (const edition of editions) assert.deepEqual(parcelWalls(gid, edition), [], `${gid} ${eras[edition]}`)
  }
  // Before its outline is drawn, San Nicolò dei Mendicoli’s parcel stands for the tower, with height D.
  for (const edition of [0, 1]) {
    const [wall] = parcelWalls('15970', edition)
    assert.deepEqual([wall.height, wall.height_grade], [26, 'D'])
  }
})

test('Santa Ternita’s tower stands at the Gazzetta’s 22 m with height D until it fell', () => {
  for (const edition of [0, 1, 2, 3]) {
    const [wall] = parcelWalls('15776', edition)
    assert.deepEqual([wall.height, grades(wall)], [22, 'CCDDDC'], eras[edition])
    assert.match(note(wall).en, /halved many years before he wrote/)
  }
  for (const edition of [4, 5]) assert.deepEqual(parcelWalls('15776', edition), [])
})

test('every bell-tower outline stands at its eaves with no house roof: a tagged pyramidal cap, or a flat top with roof D', () => {
  let checked = 0
  let capped = 0
  for (const [id, row] of Object.entries(towers.outlines)) {
    for (let edition = 0; edition <= 5; edition++) {
      for (const wall of drawn(id, edition)) {
        if (!['period-city-persisted', 'period-city-event', 'period-city-typology'].includes(wall.height_source)) continue
        checked++
        const { osm } = row
        // Where the pinned way tags a roof, the walls stand at the tagged height less the roof (review round 1).
        if (osm?.roofHeight && Math.abs(wall.height + osm.roofHeight - osm.height) < 0.01) {
          assert.match(note(wall).en, new RegExp(`OpenStreetMap way ${osm.way} v${osm.version} tags this tower`), id)
        }
        if (wall.taper_rise > 0) {
          capped++
          // A drawn cap is the tagged pyramidal roof of a tower carried back as itself, with its overview spire.
          assert.deepEqual([osm.roofShape, wall.taper_rise, wall.roof_grade], ['pyramidal', osm.roofHeight, 'C'], `${id} ${eras[edition]}`)
          assert.notEqual(wall.height_source, 'period-city-event', id)
          assert.ok(walls.length && spires(id, edition).length === 5, `${id} ${eras[edition]}`)
        } else {
          assert.equal(wall.gable_across_rise, 0, `${id} ${eras[edition]}`)
          assert.equal(wall.roof_grade, 'D', `${id} ${eras[edition]}`)
          const roof = record(wall).notes.roof
          const reading = row.editions?.[eras[edition]]?.notes?.roof
          if (reading) assert.deepEqual(roof, reading, id)
          else assert.match(roof.en, /The tower’s cap or spire is not drawn/, id)
        }
      }
    }
  }
  assert.ok(checked > 150 && capped > 60, `${checked} ${capped}`)
  // Santa Sofia’s tower: its reduction is undated, so before Levi’s account of 1890 it stands in, flat, with height D; from
  // 1913 it stands at its survey eaves of 19.21 m under its 2 m cap.
  for (const edition of [0, 1, 2, 3, 4]) {
    const [wall] = drawn('osm-20658830-2f13b6c0f723ed73', edition)
    assert.deepEqual([wall.height, grades(wall).slice(2, 5), wall.taper_rise], [19.21, 'DDD', undefined], eras[edition])
  }
  const [sofia] = drawn('osm-20658830-2f13b6c0f723ed73', 5)
  assert.deepEqual([sofia.height, grades(sofia).slice(2, 5), sofia.taper_rise], [19.21, 'CCC', 2])
  assert.match(note(sofia).en, /a thirteenth-century turret a little over 18 m high/)
})

test('the towers the first review named: Grisostomo, San Canciano, Santa Margherita, San Giorgio and San Simeon Profeta', () => {
  // San Giovanni Grisostomo’s event names its own tower: not drawn in 1500, dated by its completion of 1590 after it.
  assert.deepEqual(drawn('osm-1629510362-14bba8ce62308626', 0), [])
  for (const edition of [1, 2, 5]) {
    const [wall] = drawn('osm-1629510362-14bba8ce62308626', edition)
    assert.deepEqual([wall.height, wall.taper_rise, wall.event_ids], [25.26, 1.6, 'san-giovanni-grisostomo-campanile-built'])
  }
  // San Canciano’s fourteenth-century tower keeps its own carry-back, height D against Levi’s 21 m.
  for (const edition of [0, 1, 2, 5]) {
    const [wall] = drawn('osm-1388037940-0405fc2f9fe0a4f2', edition)
    assert.deepEqual([wall.height, wall.height_grade, wall.taper_rise], [30.52, 'D', 2], eras[edition])
    assert.match(note(wall).en, /Levi \(1890, p\. 22\) gives the fourteenth-century tower an overall height of about 21 m/)
    // Before the nave was raised in 1760–63 the card says why the tower is not lowered with it.
    if (edition < 2) assert.match(note(wall).en, /keeps its own carry-back/)
  }
  // Santa Margherita’s stump stands at Levi’s 14 m after its partial demolition of 1808; its card and method no longer
  // describe the Today height (review round 2, finding 10).
  for (const edition of [2, 5]) {
    const [wall] = drawn('osm-1388423982-c5d66f61fa2e476d', edition)
    assert.deepEqual([wall.height, wall.height_grade, wall.roof_grade, wall.height_method], [14, 'C', 'D', 'printed-height'])
    assert.match(note(wall).en, /partly demolished in 1808/)
    assert.doesNotMatch(note(wall).en, /Today/)
  }
  // San Giorgio’s two parts stand in for the earlier pointed tower in 1500 and c. 1729, flat at their eaves.
  for (const edition of [0, 1]) {
    assert.deepEqual(drawn('osm-3978244592-6130e9187370a4aa', edition).map(wall => [wall.height, wall.gable_across_rise]), [[57, 0]])
    assert.deepEqual(drawn('osm-7772233822-b93d68e722cba9d2', edition).map(wall => [wall.height, wall.gable_across_rise]), [[51, 0]])
  }
  // San Simeon Profeta’s rebuildings are undated, so the measured height is D up to 1846, as in I7.
  for (const edition of [0, 1, 2]) assert.equal(drawn('osm-18047380-826c20879b56eb0f', edition)[0].height_grade, 'D')
  assert.equal(drawn('osm-18047380-826c20879b56eb0f', 3)[0].height_grade, 'D')
})

test('an upper tower part names the shaft beside it only where that outline is drawn (review round 2)', () => {
  for (const [id, row] of Object.entries(towers.outlines)) {
    if (!row.osm?.minHeight) continue
    for (let edition = 0; edition <= 5; edition++) {
      for (const wall of drawn(id, edition)) {
        // Model anchors carry no pipeline record.
        if (!record(wall) || !note(wall).en.includes('The way maps the upper part')) continue
        const shaft = row.shaft && drawn(row.shaft, edition).length > 0
        assert.equal(note(wall).en.includes(`the other outline, ${row.shaft}, draws the tower’s shaft`), Boolean(shaft), `${id} ${eras[edition]}`)
        assert.equal(note(wall).en.includes('so this outline stands for the whole tower'), !shaft, `${id} ${eras[edition]}`)
      }
    }
  }
  for (const edition of [2, 5]) {
    const [vidal] = drawn('osm-8134783002-d09649f52c7fdf02', edition)
    assert.ok(vidal.taper_rise > 0)
    assert.doesNotMatch(note(vidal).en, /not drawn|does not carry/)
    const [trovaso] = drawn('osm-8183839752-b69c2c595f5e1506', edition)
    assert.deepEqual([trovaso.height, trovaso.roof_grade, trovaso.taper_rise], [34, 'D', undefined])
    assert.match(note(trovaso).en, /telegraph/)
  }
})

test('the church parcels say what their 1808 register entries list', () => {
  const [chapel] = units('roof-epfl1808-15841-', 0)
  assert.equal(chapel.height, 6.2)
  assert.match(note(chapel).en, /chapel open to public worship dedicated to San Gerardo and part of a rental house on two floors/)
  assert.match(note(chapel).en, /keeps its 1808 eaves estimate of 6\.2 m/)
  assert.match(note(units('roof-epfl1808-15845-', 0)[0]).en, /the Oratorio del Cristo/)
  assert.match(note(units('roof-epfl1808-15825-', 0)[0]).en, /taken as Santi Apostoli’s by its position/)
  for (const wall of units('roof-epfl1808-15937-', 0)) assert.match(note(wall).en, /The register lists this parcel as oratory, not as a church alone/)
})

test('San Severo’s site stands in for the razed church, and the Scuola Dalmata’s outline is left open in 1500', () => {
  for (const edition of [0, 1]) {
    const [severo] = drawn('osm-66393180-280d4d832f960219', edition)
    assert.deepEqual([severo.event_ids, grades(severo)], ['san-severo-demolished', 'CDDDDC'])
    assert.match(note(severo).en, /razed in 1829 and the political prisons were built on its site/)
  }
  for (const id of ['roof-epfl1808-15773-', 'roof-epfl1808-9587-']) assert.deepEqual(units(id, 0), [], id)
})

test('San Bartolomeo’s kept wall says that most of it lies on shops, with its footprint D', () => {
  for (const edition of [0, 1]) {
    const [wall] = drawn('osm-19269990-7cb61851d9704e0f', edition)
    assert.equal(grades(wall), 'CDCCCC')
    assert.match(note(wall).en, /the rest lies on parcels the register lists as .*shop/)
  }
})

test('the Zitelle cards credit FAI with the dome only and give the basis of every row', () => {
  for (const id of ['giudecca-zitelle-church-body-ctrn-2813552', 'giudecca-zitelle-dome-drum-ctrn-2813380']) {
    for (const edition of [1, 2, 6, 7]) {
      const [wall] = drawn(id, edition)
      const { note: text, notes } = record(wall)
      assert.doesNotMatch(JSON.stringify(record(wall)), /lantern|lanterna/, id)
      assert.doesNotMatch(text.it, /della chiesa della chiesa/, id)
      assert.match(text.it, /\d,\d+ m/, id)
      assert.match(notes.appearance.en, /period palette/, id)
      assert.match(notes.date.en, /1581 and the consecration to 1588/, id)
      for (const [locale, form] of [['en', 'Church volume from a survey record'], ['it', 'Volume di chiesa da un record del rilievo']]) {
        assert.ok(featureCard(eras[edition], 'ordinary-building', locale, wall).includes(form), `${id} ${locale}`)
      }
    }
  }
  const outline = mask.gradeRecords.find(row => row.id === 'osm-19269850-175f98d4d669b13d')
  assert.doesNotMatch(JSON.stringify(outline), /lantern|lanterna/)
})

test('the four outlines in Ughi’s Rio del Ponte Longo keep position and footprint D with his reading', () => {
  for (const id of ['osm-19269850-89fd4452a691287d', 'osm-23828290-108befcf8539f3ab', 'osm-23828290-8b72f994b5325b2b',
    'osm-23828290-abeec0aff2a0f53b']) {
    assert.equal(mask.inRio[id], 'ponte-longo', id)
    for (const edition of [0, 1]) {
      const [wall] = drawn(id, edition)
      assert.equal(grades(wall).slice(0, 2), 'DD', `${id} ${eras[edition]}`)
      assert.match(record(wall).notes.position.en, /Rio del Ponte Longo near its mouth/, id)
    }
  }
})

test('the c. 1729 card of Santa Fosca gives Levi’s renewal and the last consecration of 1733', () => {
  const [wall] = drawn('osm-19270230-c1337699f15b621a', 1)
  assert.match(note(wall).en, /Levi \(1890, p\. 33\) dates a renewal to the end of the seventeenth century/)
  assert.match(note(wall).en, /last consecration as 1733/)
})
