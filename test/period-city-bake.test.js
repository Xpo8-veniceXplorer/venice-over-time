import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import tileEvidence from '../data/period-city/tile-evidence.json' with { type: 'json' }
import events from '../data/period-city/events.json' with { type: 'json' }
import eventWays from '../data/period-city/event-ways.json' with { type: 'json' }
import eventSurfaces from '../data/period-city/event-surfaces.json' with { type: 'json' }
import post1997 from '../data/period-city/post-1997.json' with { type: 'json' }
import { evidenceCards } from '../src/evidence-cards/index.js'
import { facadeTypeFor, typeFacadeEligible } from '../src/facade-types.js'
import { featureCard } from '../src/review-reader.js'
import { roofscapeBuffers } from '../src/roofscape.js'
import { noFacade, parcelSources } from '../src/stock-sources.js'
import { keptClass, overrides } from './support/bake-overrides.js'
import { insideRing, tileFeatures, wallAt } from './support/tile-walls.js'

globalThis.location ??= new URL('https://example.org')
const eras = ['1500', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']
const parcels = JSON.parse(gunzipSync(readFileSync(new URL('../data/period-city/parcels-1846.geojson.gz', import.meta.url))))
const parcel = id => parcels.features.find(({ properties }) => properties.id === id).properties
const attributes = ['position', 'footprint', 'height', 'roof', 'appearance', 'date']

// Every feature of the z14 tiles, which hold each wall of the city at least once.
const overview = readdirSync(new URL('../public/city/tiles/14/', import.meta.url)).flatMap(x =>
  readdirSync(new URL(`../public/city/tiles/14/${x}/`, import.meta.url)).map(file =>
    tileFeatures(14, Number(x), Number(file.slice(0, -4))))).flat().map(({ properties }) => properties)

test('a parcel wall appears in 1846–1913 with the grades, height, type and note of its 1808 record', () => {
  // San Marco II concordance: footprint A and position B (docs/period-city.md).
  const record = parcel('epfl1808-6639')
  const walls = overview.filter(p => p.building_id === 'epfl1808-6639' && p.tier === 'wall')
  assert.ok(walls.length)
  for (const wall of walls) {
    assert.equal(wall.height_source, 'epfl-1808-parcels')
    assert.ok(wall.first >= 2 && wall.last <= 5)
    assert.equal(wall.height, record.height)
    assert.equal(wall.facade_type, record.type)
    assert.deepEqual(attributes.map(attribute => wall[attribute + '_grade']), attributes.map(attribute => record.grades[attribute]))
    assert.deepEqual(tileEvidence.records[wall.evidence_id].note, record.note)
  }
  assert.deepEqual([...new Set(walls.map(wall => wall.position_grade + wall.footprint_grade))], ['BA'])
  // Every parcel wall carries all six grades and a resolvable evidence key. Churches, towers and monuments
  // are carried back to the 1500 and c. 1729 block roof units as well.
  for (const wall of overview.filter(p => p.tier === 'wall' && parcelSources.includes(p.height_source))) {
    for (const attribute of attributes) assert.match(wall[attribute + '_grade'], /^[ABC]$/, wall.building_id)
    assert.ok(Object.hasOwn(tileEvidence.records, wall.evidence_id), wall.building_id)
    assert.ok(wall.first >= (wall.height_source === 'period-city-persisted' ? 0 : 2) && wall.last <= 5, wall.building_id)
  }
})

test('the inspector shows the parcel grades and its pipeline note in English and Italian', () => {
  const wall = overview.find(p => p.building_id === 'epfl1808-6639' && p.tier === 'wall')
  const record = parcel('epfl1808-6639')
  for (const [locale, form, position] of [['en', 'Building from the 1808 cadastre', 'B · Depicted'],
    ['it', 'Edificio dal catasto del 1808', 'B · Raffigurato']]) {
    const card = featureCard(eras[wall.first], 'ordinary-building', locale, wall)
    assert.ok(card.includes(form), locale)
    assert.ok(card.includes(`${eras[wall.first]} / epfl1808-6639`), locale)
    assert.ok(card.includes(record.note[locale].replaceAll('’', '&#39;').split('. ')[0]) ||
      card.includes(record.note[locale].split('. ')[0]), locale)
    const grades = [...card.matchAll(/<summary>([A-D]) · /g)].slice(0, 6).map(([, grade]) => grade)
    assert.deepEqual(grades, attributes.map(attribute => record.grades[attribute]), locale)
    assert.ok(card.includes(position), locale)
    assert.ok(card.includes('https://doi.org/10.5281/zenodo.16761169'), locale)
  }
})

test('the Strada Nova parcels stand in 1846 and the 1871 cut opens the street from c. 1886', () => {
  const { effect } = events.events.find(({ id }) => id === 'strada-nova-cut')
  const course = eventWays.ways['163084742'].geometry.coordinates
  const points = course.slice(1).map(([lng, lat], i) => [(lng + course[i][0]) / 2, (lat + course[i][1]) / 2])
  for (const edition of [2, 3, 4, 5]) {
    const hits = points.map(point => wallAt(point, edition, 16, true)?.properties)
    if (effect.before.includes(edition)) {
      // The cut follows existing calli and campi in places. Elsewhere the 1808 houses stand across it.
      assert.ok(hits.filter(Boolean).length >= points.length / 3, eras[edition])
      assert.ok(hits.filter(Boolean).every(p => p.height_source === 'epfl-1808-parcels'), eras[edition])
    } else {
      assert.deepEqual(hits.filter(Boolean), [], eras[edition])
    }
  }
  const cited = overview.filter(p => p.tier === 'wall' && String(p.event_ids).split(',').includes('strada-nova-cut'))
  assert.ok(cited.length > 20)
  assert.ok(cited.every(p => p.height_source === 'epfl-1808-parcels'))
  // The cut is cited only once it applies.
  assert.ok(cited.every(p => effect.after.includes(p.first) && effect.after.includes(p.last)))
  assert.ok(Object.hasOwn(tileEvidence.events, 'strada-nova-cut'))
})

test('demolitions cite the event only while the parcel stands and remove it afterwards', () => {
  for (const { id, effect } of events.events.filter(({ id }) => ['campo-manin-san-paternian', 'san-basilio-demolished',
    'santa-lucia-church-demolished', 'santa-lucia-first-station'].includes(id))) {
    for (const wall of overview.filter(p => p.tier === 'wall' && String(p.event_ids).split(',').includes(id))) {
      assert.ok(effect.before.includes(wall.first) && effect.before.includes(wall.last), `${id} / ${wall.building_id}`)
    }
  }
  // The campo misses the church, so the Sommarioni entries for San Basilio and its campanile identify the parcels.
  assert.deepEqual(overview.filter(p => ['epfl1808-15982', 'epfl1808-15983'].includes(p.building_id)), [])
})

test('no wall stands in a canal that the event list keeps open', () => {
  const { features } = JSON.parse(readFileSync(new URL('../public/city/revisions.geojson', import.meta.url), 'utf8'))
  const surfaces = new Set(eventSurfaces.filter(({ kind }) => kind === 'water').map(({ id }) => id))
  const reaches = features.filter(({ properties }) => surfaces.has(properties.id))
  assert.equal(reaches.length, surfaces.size)
  for (const { geometry, properties } of reaches) {
    const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
    // Sample the reach on a grid of about 2 m and look for a wall at each point. Points within
    // about 0.5 m of the bank are skipped, because z16 tiles round each wall edge by a few centimetres.
    for (const [outline] of polygons) {
      const xs = outline.map(([x]) => x)
      const ys = outline.map(([, y]) => y)
      for (let x = Math.min(...xs); x <= Math.max(...xs); x += 0.000026) {
        for (let y = Math.min(...ys); y <= Math.max(...ys); y += 0.000018) {
          if (![[0, 0], [0.0000064, 0], [-0.0000064, 0], [0, 0.0000045], [0, -0.0000045]]
            .every(([dx, dy]) => insideRing([x + dx, y + dy], outline))) continue
          for (let edition = properties.first; edition <= properties.last; edition++) {
            const wall = wallAt([x, y], edition, 16, true)?.properties.building_id
            assert.equal(wall, undefined, `${properties.id} / ${eras[edition]}`)
          }
        }
      }
    }
  }
})

test('stock walls carried back over a district review show the pipeline values everywhere', () => {
  const download = JSON.parse(readFileSync(new URL('../public/reviews/ordinary/castello-1913.json', import.meta.url), 'utf8'))
  const [[id, superseded]] = Object.entries(download.supersededInBake)
  const wall = overview.find(p => p.building_id === id && p.tier === 'wall' && p.first <= 5 && p.last >= 5)
  assert.equal(wall.height, superseded.height)
  assert.equal(wall.height_source, superseded.height_source)
  assert.equal(Object.hasOwn(wall, 'ordinary_review'), false)
  for (const locale of ['en', 'it']) {
    const card = featureCard('1913', 'ordinary-building', locale, wall)
    const grades = [...card.matchAll(/<summary>([A-D]) · /g)].slice(0, 6).map(([, grade]) => grade)
    assert.deepEqual(grades, attributes.map(attribute => wall[attribute + '_grade']), locale)
    assert.doesNotMatch(card, /castello-1913\.json/)
  }
})

const pipelineTags = ['evidence_id', 'event_ids', ...attributes.map(attribute => attribute + '_grade')]

test('pipeline roofs and ridges carry the dated events of their wall', () => {
  const walls = new Map(overview.filter(p => p.tier === 'wall' && p.evidence_id).map(p => [`${p.building_id}/${p.first}/${p.last}`, p]))
  let dated = 0
  for (const roof of overview.filter(p => p.tier !== 'wall' && p.evidence_id)) {
    const wall = walls.get(`${roof.building_id}/${roof.first}/${roof.last}`)
    if (!wall) continue
    assert.equal(roof.event_ids, wall.event_ids, `${roof.building_id} / ${roof.tier}`)
    if (wall.event_ids) dated++
  }
  assert.ok(dated > 20)
  const paternian = overview.filter(p => p.building_id === 'epfl1808-2937')
  assert.deepEqual([...new Set(paternian.map(p => p.event_ids))], ['campo-manin-san-paternian'])
})

test('reviewed roofs keep the evidence of their wall where the eave leaves the vector outline', () => {
  const directory = new URL('../public/roofscape/', import.meta.url)
  const chunks = readdirSync(directory).filter(file => file.endsWith('.json.gz'))
    .map(file => JSON.parse(gunzipSync(readFileSync(new URL(file, directory))).toString()))
  const walls = overview.filter(p => p.tier === 'wall' && p.evidence_id)
  // A batch is [first, last, tone, faces, ridges, keyed ID?, references?].
  const references = batch => batch.slice(5).find(Array.isArray) ?? []
  let checked = 0
  for (const batch of chunks.flat()) {
    const [first, last] = batch
    for (const [id, , , , , profile, , , tags] of references(batch)) {
      const wall = profile && walls.find(p => p.building_id === id && p.first <= first && p.last >= last)
      if (!wall) continue
      assert.deepEqual(tags, Object.fromEntries(pipelineTags.filter(key => wall[key] !== undefined).map(key => [key, wall[key]])), id)
      checked++
    }
  }
  assert.ok(checked > 100)
  // The reader passes them to the pick. This roof's eave lies outside its z16 wall at 12.30615176, 45.43408314.
  const id = 'osm-23758210-e3bd5b8e6110a45b'
  const chunk = chunks.find(batches => batches.some(batch => references(batch).some(([building]) => building === id)))
  const review = roofscapeBuffers(chunk, 6, 16).ordinaryReviews.find(range => range.id === id)
  assert.equal(review.tags.evidence_id, walls.find(p => p.building_id === id && p.first <= 6 && p.last >= 6).evidence_id)
  assert.equal(review.tags.height_grade, 'C')
})

test('a building raised by a dated construction cites the event for its date', () => {
  const wall = overview.find(p => p.building_id === 'osm-23257520-9934ac90104b1d6f' && p.tier === 'wall' && p.first === 2)
  assert.equal(wall.event_ids, 'macello-san-giobbe')
  assert.deepEqual(tileEvidence.records[wall.evidence_id].sources.date, ['period-city-event-macello-san-giobbe'])
  for (const [locale, label] of [['en', 'Date'], ['it', 'Data']]) {
    const card = featureCard('1846', 'ordinary-building', locale, wall)
    const start = card.indexOf(`<dt>${label}</dt>`)
    const row = card.slice(start, card.indexOf('</dd>', start))
    assert.match(row, /<summary>B · /, locale)
    assert.ok(row.includes(tileEvidence.events['macello-san-giobbe'].source.url), locale)
    assert.ok(!row.includes('zenodo'), locale)
  }
})

test('stock that the post-1997 inventory omits draws nothing in 1997 and stays in Today', () => {
  const absent = post1997.entries.filter(({ action }) => action === 'omit').flatMap(({ id, buildingIds }) =>
    buildingIds.map(building => [building, id]))
  assert.ok(absent.length >= 3)
  const download = JSON.parse(readFileSync(new URL('../public/reviews/ordinary/santa-croce-1997.json', import.meta.url), 'utf8'))
  for (const [building, entry] of absent) {
    const tiers = overview.filter(p => p.building_id === building)
    assert.deepEqual(tiers.filter(p => p.first <= 6 && p.last >= 6).map(p => p.tier), [], building)
    assert.ok(tiers.some(p => p.tier === 'wall' && p.first <= 7 && p.last >= 7), building)
    // A district review of the placeholder names the removal in its download.
    if (Object.hasOwn(download.records, building)) assert.deepEqual(download.omittedInBake[building], { post1997: entry })
  }
  // The Tronchetto market ferry cover first appears in Today, so only the other three had a 1997 run to remove.
  assert.deepEqual(Object.entries(overrides.omittedIn1997).sort(),
    absent.filter(([building]) => building !== 'osm-18047380-48ac382ff9f5bcdf').sort())
  assert.ok(Object.keys(download.omittedInBake).length >= 2)
})

test('no ordinary wall keeps a placeholder height in 1846–Today outside the documented exceptions', () => {
  const unexplained = []
  for (const wall of overview) {
    if (wall.tier !== 'wall' || wall.height_source !== 'atlas-modern-massing' || wall.height_grade !== 'D') continue
    for (let edition = Math.max(2, wall.first); edition <= Math.min(7, wall.last); edition++) {
      const reason = edition <= 5 ? keptClass(edition, wall.building_id) : overrides.modernKept[eras[edition]][wall.building_id]
      // Outside the six sestieri (Giudecca, San Giorgio, San Michele and the port) and on land made
      // after 1808 no parcel exists. Individual and special walls keep their reviewed massing.
      if (!reason || !/^(outside-1808-coverage|post-1808-ground|bespoke|special|individual|signed-review)/.test(reason)) {
        unexplained.push(`${eras[edition]}/${wall.building_id}`)
      }
    }
  }
  assert.deepEqual([...new Set(unexplained)], [])
  // The pipeline heights replace every other placeholder in 1997 and Today.
  for (const era of ['1997', 'today']) assert.ok(overrides.pipelineHeights[era] > 5000, era)
})

test('every 1846–1913 evidence card keeps its stock wall and still opens its card', () => {
  const cards = evidenceCards.flatMap(({ id, edition, match, slot }) => [edition].flat()
    .filter(era => [2, 3, 4, 5].includes(eras.indexOf(era)))
    .flatMap(era => [match.building ?? match.sample ?? []].flat()
      .filter(building => building.startsWith('osm-')).map(building => ({ id, era, building, slot }))))
  assert.ok(cards.length >= 10)
  for (const { era, building } of cards) {
    // Outside the six sestieri the stock stays as it was.
    assert.ok(['bespoke', 'outside-1808-coverage'].includes(keptClass(eras.indexOf(era), building)), `${era}/${building}`)
  }
  // The 1913 Bragora frontage card still resolves on its baked wall.
  const wall = overview.find(p => p.building_id === 'osm-19269730-85198f5bbbd31cdc' && p.tier === 'wall' &&
    p.first <= 5 && p.last >= 5)
  assert.equal(wall.height_source, 'atlas-modern-massing')
  for (const locale of ['en', 'it']) {
    assert.match(featureCard('1913', 'ordinary-building', locale, { ...wall, facade_id: 'castello-bragora-1913' }), /data-bragora-frontage-evidence/)
  }
})

test('churches, towers and other non-houses carry the no-façade type and draw no type façade', () => {
  const none = overview.filter(p => p.tier === 'wall' && p.facade_type === noFacade)
  assert.ok(none.some(p => p.height_source === 'epfl-1808-parcels'))
  assert.ok(none.some(p => p.height_source === 'period-city-persisted'))
  assert.ok(none.some(p => p.height_source === 'period-city-today'))
  for (const wall of none.slice(0, 200)) {
    assert.equal(typeFacadeEligible(eras[wall.first], wall), false, wall.building_id)
  }
  const house = { building_id: 'test-house', tier: 'wall', base: 0, height: 12, first: 2, last: 5, height_source: 'epfl-1808-parcels' }
  assert.equal(typeFacadeEligible('1846', { ...house, facade_type: 'palazzetto' }), true)
  assert.deepEqual(facadeTypeFor({ ...house, facade_type: 'palazzetto' }), { type: 'palazzetto', basis: 'tiles' })
  assert.equal(typeFacadeEligible('1846', { ...house, facade_type: noFacade }), false)
})
