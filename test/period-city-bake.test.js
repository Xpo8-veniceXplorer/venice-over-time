import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import tileEvidence from '../research/data/period-city/tile-evidence.json' with { type: 'json' }
import events from '../research/data/period-city/events.json' with { type: 'json' }
import eventWays from '../research/data/period-city/event-ways.json' with { type: 'json' }
import eventSurfaces from '../research/data/period-city/event-surfaces.json' with { type: 'json' }
import post1997 from '../research/data/period-city/post-1997.json' with { type: 'json' }
import giudeccaMask from '../research/data/period-city/giudecca-period-mask.json' with { type: 'json' }
import churchRebuilds from '../research/data/period-city/church-rebuilds.json' with { type: 'json' }
import bellTowers from '../research/data/period-city/bell-towers.json' with { type: 'json' }
import heightOverrides from '../research/data/period-city/height-overrides.json' with { type: 'json' }
import { evidenceCards } from '../src/evidence-cards/index.js'
import { facadeTypeFor, typeFacadeEligible } from '../src/facade-types.js'
import { featureCard } from '../src/review-reader.js'
import { roofscapeBuffers } from '../src/roofscape.js'
import { blockSource, noFacade, parcelSources } from '../src/stock-sources.js'
import { keptClass, overrides } from './support/bake-overrides.js'
import { insideRing, tileFeatures, wallAt } from './support/tile-walls.js'
import { stateAt } from './support/edition-effect.js'

globalThis.location ??= new URL('https://example.org')
const eras = ['1500', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']
// A run that c. 1600 built back from c. 1729 starts at slot 0.5 and carries its c. 1729 record (scripts/period_city/c1600.py).
const recordEra = slot => eras[Math.ceil(slot)]
const parcels = JSON.parse(gunzipSync(readFileSync(new URL('../research/data/period-city/parcels-1846.geojson.gz', import.meta.url))))
const parcel = id => parcels.features.find(({ properties }) => properties.id === id).properties
const attributes = ['position', 'footprint', 'height', 'roof', 'appearance', 'date']
// The church-rebuilds entry a wall stands under in an edition: the event's, with the part's own entry and the edition's
// own text and grades (scripts/period_city/bake.py, church_entry).
function churchEntry(wall, era) {
  const site = String(wall.event_ids ?? '').split(',').find(id => Object.hasOwn(churchRebuilds.events, id))
  if (!site) return null
  const entry = churchRebuilds.events[site]
  const merged = { ...entry, ...(entry.parts?.[wall.building_id] ?? {}) }
  return { site, ...merged, ...(merged.editions?.[era] ?? {}), treatment: merged.treatment[era] }
}
// The register entry of a parcel wall or roof unit.
const registerEntry = id => /^(?:roof-)?epfl1808-(\d+)/.exec(id)?.[1]
// The grades the citywide tower rule gives a bell-tower parcel in an edition (scripts/period_city/bake.py, tower_record):
// a standing tower's CTRN eaves are C unless the edition stands it in for an earlier form, a printed height takes its
// entry's grade, anything else is a placeholder (D); the top is flat with the roof D, or Levi's pointed cap (C); the
// walls are plain, so the appearance is D. 1846–1913 share one record, under 1846.
function towerRule(gid, era) {
  const entry = bellTowers.parcels[gid] ?? {}
  const state = { ...entry, ...(entry.editions?.[era] ?? {}) }
  const measured = Boolean(state.ctrn) && !state.standin
  return { height: measured ? 'C' : state.grades?.height ?? 'D', roof: measured && state.cap ? 'C' : 'D', appearance: 'D',
    ...(state.grades ?? {}), state }
}
const isTower = wall => tileEvidence.records[wall.evidence_id]?.kind === 'tower'

// Every feature of the z14 tiles, which hold each wall of the city at least once.
const overview = readdirSync(new URL('../public/city/tiles/14/', import.meta.url)).flatMap(x =>
  readdirSync(new URL(`../public/city/tiles/14/${x}/`, import.meta.url)).map(file =>
    tileFeatures(14, Number(x), Number(file.slice(0, -4))))).flat().map(({ properties }) => properties)

test('a parcel wall appears in 1846–1913 with the grades, height, type and note of its 1808 record', () => {
  // San Marco II concordance: footprint A and position B (research/notes/city/period-city.md). Since the I11 bake the
  // wall takes the height read from a dated photograph, and the reading takes the place of the 1808 record's height
  // sentence (research/data/period-city/height-overrides.json).
  const record = parcel('epfl1808-6639')
  const photograph = heightOverrides.walls.find(row => row.id === 'epfl1808-6639')
  const walls = overview.filter(p => p.building_id === 'epfl1808-6639' && p.tier === 'wall')
  assert.ok(walls.length)
  for (const wall of walls) {
    assert.equal(wall.height_source, 'epfl-1808-parcels')
    assert.ok(wall.first >= 2 && wall.last <= 5)
    assert.equal(wall.height, photograph.heightM)
    assert.equal(wall.facade_type, record.type)
    const grades = { ...record.grades, height: photograph.editions[recordEra(wall.first)] }
    assert.deepEqual(attributes.map(attribute => wall[attribute + '_grade']), attributes.map(attribute => grades[attribute]))
    const { note } = tileEvidence.records[wall.evidence_id]
    for (const locale of ['en', 'it']) {
      const rest = record.note[locale].slice(record.note[locale].indexOf('. ') + 2)
      assert.equal(note[locale], `${photograph.note[locale]} ${rest}`)
    }
  }
  assert.deepEqual([...new Set(walls.map(wall => wall.position_grade + wall.footprint_grade))], ['BA'])
  // Every parcel wall carries all six grades and a resolvable evidence key. Churches, towers and monuments
  // are carried back to the 1500 and c. 1729 block roof units as well.
  for (const wall of overview.filter(p => p.tier === 'wall' && parcelSources.includes(p.height_source))) {
    // The storey rule describes housing, so a parcel the 1808 register lists as a church, tower or public building
    // keeps a placeholder height (D) unless a measured or matched Today height exists.
    const note = tileEvidence.records[wall.evidence_id]?.note.en ?? ''
    const placeholder = /does not describe this building, so its height is a placeholder/.test(note)
    // A tall building carried back to 1500 or c. 1729 has no record before the 1808 register, so its date is unknown.
    const undated = /No record dates it before the 1808 register/.test(note) && wall.last <= 1
    // A Giudecca grade record of the period mask can grade an attribute D on its own evidence, as for the Zitelle roof.
    const masked = giudeccaMask.gradeRecords.find(row => row.id === wall.building_id && row.editions.includes(recordEra(wall.first)))?.attributes ?? {}
    // A present tower standing in for the same or an earlier tower before its dated completion has height D, and D
    // for whatever else no source gives (research/data/period-city/church-rebuilds.json).
    const event = churchEntry(wall, recordEra(wall.first))
    const standin = event?.treatment === 'standin' ? event : null
    if (standin?.standinHeight) assert.equal(wall.height, standin.standinHeight, wall.building_id)
    // The earlier church grades D what its source says the present outline does not describe, such as San Lorenzo's
    // footprint and roof; a church parcel standing with it takes the same grades.
    const earlier = wall.height_method === 'atlas-church-type' ? churchEntry(wall, recordEra(wall.first)) : null
    // A bell tower on a parcel of its own follows the citywide tower rule (research/data/period-city/bell-towers.json).
    const tower = isTower(wall) ? towerRule(registerEntry(wall.building_id), eras[Math.min(wall.first, 2)]) : null
    // A bell-tower outline ends flat at its height with the roof D, takes its own edition grades, and a tower without a
    // measured or tagged height is a placeholder (D).
    const outline = bellTowers.outlines[wall.building_id]
    const own = outline?.editions?.[recordEra(wall.first)]?.grades ?? {}
    const outlineD = attribute => Boolean(outline) && ((attribute === 'roof' && wall.gable_across_rise === 0) ||
      own[attribute] === 'D' || (attribute === 'height' && /No survey record or tag gives this tower’s height/.test(note)))
    for (const attribute of attributes) {
      const unknown = (attribute === 'height' && (placeholder || standin)) || tower?.[attribute] === 'D' || outlineD(attribute) ||
        (attribute === 'date' && undated) || masked[attribute]?.grade === 'D' ||
        standin?.grades?.[attribute] === 'D' || earlier?.grades?.[attribute] === 'D'
      assert.match(wall[attribute + '_grade'], unknown ? /^D$/ : /^[ABC]$/, wall.building_id)
    }
    assert.ok(Object.hasOwn(tileEvidence.records, wall.evidence_id), wall.building_id)
    // Carried-back components and constructions dated before c. 1729 also stand in 1500 or c. 1729.
    assert.ok(wall.first >= (['period-city-persisted', 'period-city-event'].includes(wall.height_source) ? 0 : 2) &&
      wall.last <= 5, wall.building_id)
  }
})

test('the inspector shows the parcel grades and its pipeline note in English and Italian', () => {
  const wall = overview.find(p => p.building_id === 'epfl1808-6639' && p.tier === 'wall')
  const record = parcel('epfl1808-6639')
  for (const [locale, form, position] of [['en', 'Building from the 1808 cadastre', 'B · Depicted'],
    ['it', 'Edificio dal catasto del 1808', 'B · Raffigurato']]) {
    const card = featureCard(recordEra(wall.first), 'ordinary-building', locale, wall)
    assert.ok(card.includes(form), locale)
    assert.ok(card.includes(`${recordEra(wall.first)} / epfl1808-6639`), locale)
    // The height sentence gives way to the photograph's reading (I11 bake); the concordance sentence follows it.
    const concordance = record.note[locale].split('. ')[1]
    assert.ok(card.includes(concordance.replaceAll('’', '&#39;')) || card.includes(concordance), locale)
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
  assert.deepEqual([...new Set(cited.map(p => p.building_id))].sort(), [
    'epfl1808-10193', 'epfl1808-10221', 'epfl1808-10223', 'epfl1808-10230', 'epfl1808-10244', 'epfl1808-10250',
    'epfl1808-10255', 'epfl1808-10258', 'epfl1808-10322', 'epfl1808-10352', 'epfl1808-10356', 'epfl1808-10362',
    'epfl1808-10366', 'epfl1808-10370', 'epfl1808-10372', 'epfl1808-10472', 'epfl1808-10823', 'epfl1808-15829',
  ])
  // The cut leaves only strips narrower than about 3 m of these parcels, which do not stand once it applies.
  for (const id of ['epfl1808-10220', 'epfl1808-10257', 'epfl1808-10351', 'epfl1808-10359']) {
    assert.ok(!overview.some(p => p.building_id === id && p.tier === 'wall' && p.last >= 4), id)
  }
  assert.ok(cited.every(p => p.height_source === 'epfl-1808-parcels'))
  // The cut is cited only once it applies.
  assert.ok(cited.every(p => effect.after.includes(p.first) && effect.after.includes(p.last)))
  assert.ok(Object.hasOwn(tileEvidence.events, 'strada-nova-cut'))
})

test('demolitions cite the event only while the parcel stands and remove it afterwards', () => {
  for (const { id, effect } of events.events.filter(({ id }) => ['campo-manin-san-paternian', 'san-basilio-demolished',
    'santa-lucia-church-demolished', 'santa-lucia-first-station'].includes(id))) {
    for (const wall of overview.filter(p => p.tier === 'wall' && String(p.event_ids).split(',').includes(id))) {
      assert.ok(stateAt({ id, effect }, wall.first) === 'before' && stateAt({ id, effect }, wall.last) === 'before', `${id} / ${wall.building_id}`)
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
    // The slaughterhouse is dated C since the source audit of PR #310 (research/data/period-city/events.json).
    assert.match(row, /<summary>C · /, locale)
    assert.ok(row.includes(tileEvidence.events['macello-san-giobbe'].sources[0].url), locale)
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

test('no ordinary wall keeps a placeholder height in 1500–Today outside the documented exceptions', () => {
  const unexplained = []
  for (const wall of overview) {
    if (wall.tier !== 'wall' || wall.height_source !== 'atlas-modern-massing' || wall.height_grade !== 'D') continue
    // The baked editions; c. 1600 takes its runs from them (scripts/period_city/c1600.py).
    for (const edition of [0, 1, 2, 3, 4, 5, 6, 7].filter(slot => wall.first <= slot && slot <= wall.last)) {
      // The edition's own class first: in 1500 and c. 1729 a held wall outside the cadastre is classed as bespoke.
      const groups = overrides.keptStock[String(edition)] ?? {}
      const own = Object.keys(groups).find(group => Array.isArray(groups[group])
        ? groups[group].includes(wall.building_id) : Object.hasOwn(groups[group], wall.building_id))
      const reason = edition <= 5 ? own ?? keptClass(edition, wall.building_id) : overrides.modernKept[eras[edition]][wall.building_id]
      // Individual and special walls keep their reviewed massing. Stock outside the six sestieri and on
      // land made after 1808 takes the storey rule unless the bake records why it keeps its massing.
      const exception = edition <= 5 && overrides.storeyRuleExceptions[eras[edition]]?.[wall.building_id]
      if (!exception && (!reason || !/^(bespoke|special|individual|signed-review)/.test(reason))) {
        unexplained.push(`${eras[edition]}/${wall.building_id}`)
      }
    }
  }
  assert.deepEqual([...new Set(unexplained)], [])
  // The held Giudecca walls keep their massing wherever the period mask keeps them, and the bake records why.
  for (const id of ['osm-20804210-9012c7bd7c0d2a73', 'osm-20804210-f6726d0537930a01']) {
    for (const [era, decision] of Object.entries(giudeccaMask.heldOutlines[id])) {
      assert.equal(overrides.storeyRuleExceptions[era]?.[id], decision === 'keep' ? 'held' : undefined, `${era} ${id}`)
    }
  }
  // The pipeline heights replace every other placeholder in 1997 and Today.
  for (const era of ['1997', 'today']) assert.ok(overrides.pipelineHeights[era] > 5000, era)
  // The storey rule covers the stock outside the 1808 cadastre and on later ground in 1500–1913.
  // The island areas' dated input grades its own walls (test/burano-torcello.test.js), so only the city's are checked here.
  const typology = overview.filter(p => p.tier === 'wall' && p.height_source === 'period-city-typology' && !p.island_area)
  assert.ok(typology.some(p => p.first === 0) && typology.some(p => p.last === 5))
  for (const wall of typology) {
    // In 1500 the San Giorgio outlines stand in for the earlier complex, and in c. 1729 the campanile for the tower that
    // fell in 1774, so the site record grades their height D.
    const proxy = /stand in for the earlier Benedictine complex|stands in for the earlier one/
      .test(tileEvidence.records[wall.evidence_id]?.note.en)
    // A Giudecca grade record of the period mask can grade the height D on its own evidence.
    const masked = giudeccaMask.gradeRecords.find(row => row.id === wall.building_id && row.editions.includes(recordEra(wall.first)))?.attributes.height?.grade === 'D'
    const outlineGrade = bellTowers.outlines[wall.building_id]?.editions?.[recordEra(wall.first)]?.grades?.height
    assert.equal(wall.height_grade, outlineGrade ?? ((proxy && wall.last <= 1) || masked ? 'D' : 'C'), wall.building_id)
    assert.ok(wall.last <= 5, wall.building_id)
    if (wall.height_method === 'footprint-area') assert.ok([2, 3, 4].map(n => n * 3.1).some(h => Math.abs(h - wall.height) < 0.01) ||
      (wall.first === 0 && Math.abs(wall.height - 6.2) < 0.01), wall.building_id)
  }
})

test('every 1500–1913 evidence card keeps its stock wall and still opens its card', () => {
  const cards = evidenceCards.flatMap(({ id, edition, match, slot }) => [edition].flat()
    .filter(era => [0, 1, 2, 3, 4, 5].includes(eras.indexOf(era)))
    .flatMap(era => [match.building ?? match.sample ?? []].flat()
      .filter(building => building.startsWith('osm-')).map(building => ({ id, era, building, slot }))))
  assert.ok(cards.length >= 10)
  for (const { era, building } of cards) {
    // Outside the six sestieri the stock stays as it was.
    assert.ok(['bespoke', 'outside-1808-coverage'].includes(keptClass(eras.indexOf(era), building)), `${era}/${building}`)
  }
  // The 1500 Santa Sofia frontage card and the c. 1729 Ponte della Croce chimney resolve on their kept walls, which
  // stand at the height of the roof unit beneath them (bake-i4-corrections.json).
  for (const [era, building, marker] of [['1500', 'osm-19269730-6bc29ff16551f6c3', /Santa Sofia/],
    ['c1729', 'osm-20804300-2f35176fd10fb478', /data-ponte-croce-chimney-evidence/]]) {
    const edition = eras.indexOf(era)
    const kept = overview.find(p => p.building_id === building && p.tier === 'wall' && p.first <= edition && p.last >= edition)
    assert.equal(kept.height_source, 'period-city-kept', era)
    assert.equal(kept.height_grade, 'C', era)
    for (const locale of ['en', 'it']) assert.match(featureCard(era, 'ordinary-building', locale, kept), marker, `${era} ${locale}`)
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
    assert.equal(typeFacadeEligible(recordEra(wall.first), wall), false, wall.building_id)
  }
  const house = { building_id: 'test-house', tier: 'wall', base: 0, height: 12, first: 2, last: 5, height_source: 'epfl-1808-parcels' }
  assert.equal(typeFacadeEligible('1846', { ...house, facade_type: 'palazzetto' }), true)
  assert.deepEqual(facadeTypeFor({ ...house, facade_type: 'palazzetto' }), { type: 'palazzetto', basis: 'tiles' })
  assert.equal(typeFacadeEligible('1846', { ...house, facade_type: noFacade }), false)
})

const blockRecords = Object.fromEntries(['1500', 'c1729'].map(era => [era, new Map(JSON.parse(gunzipSync(readFileSync(
  new URL(`../research/data/period-city/blocks-${era}.geojson.gz`, import.meta.url)))).features.map(({ properties }) => [properties.id, properties]))]))

test('block roof units stand in 1500 and c. 1729 with the grades, height, type and events of their export record', () => {
  for (const [edition, era] of [[0, '1500'], [1, 'c1729']]) {
    // An island area's block groups take the same source and carry their own records (test/murano-island.test.js).
    const walls = overview.filter(p => p.tier === 'wall' && p.height_source === blockSource && p.first <= edition && p.last >= edition && !p.island_area)
    assert.ok(new Set(walls.map(p => p.building_id)).size > 14000, era)
    for (const wall of walls) {
      const record = blockRecords[era].get(wall.building_id)
      assert.ok(record, wall.building_id)
      // c. 1600 extends a unit's run to slot 0.5 where it builds the edition back from it (scripts/period_city/c1600.py).
      assert.ok([[edition, edition], edition ? [0.5, 1] : [0, 0.5]].some(run => run.join() === [wall.first, wall.last].join()), wall.building_id)
      // A church parcel lying mostly inside a church that the edition draws as the earlier church stands with it, at
      // 9 m with the church's record and grades (san-marco-1500-independent-final-recheck-i6.json, bakeCorrections[0]).
      if (wall.height_method === 'atlas-church-type') {
        const entry = churchEntry(wall, era)
        assert.equal(entry.treatment, 'earlier', wall.building_id)
        assert.equal(wall.height, 9, wall.building_id)
        assert.deepEqual(attributes.map(attribute => wall[attribute + '_grade']), attributes.map(attribute => entry.grades?.[attribute] ?? 'C'))
        // A parcel the register lists as something besides the church says so (cannaregio-1500-independent-final-recheck-i7.json).
        assert.match(tileEvidence.records[wall.evidence_id].note.en,
          /(this part of the 1808 register’s church parcel|this 1808 parcel) takes 9 m/, wall.building_id)
        assert.equal(String(wall.event_ids), [...new Set([...record.events, entry.site])].sort().join(','), wall.building_id)
        continue
      }
      // A church parcel whose register entry lists a house keeps the house's 1808 estimate (keepHeight), such as 15841.
      if (wall.height_method === 'epfl-1808-estimate') {
        const entry = churchEntry(wall, era)
        assert.equal(entry.treatment, 'earlier', wall.building_id)
        assert.ok(entry.parcelNotes?.[`epfl1808-${registerEntry(wall.building_id)}`]?.keepHeight, wall.building_id)
        assert.match(tileEvidence.records[wall.evidence_id].note.en, /keeps its 1808 eaves estimate/, wall.building_id)
        continue
      }
      // A bell tower on a parcel of its own follows the citywide tower rule (research/data/period-city/bell-towers.json).
      const note = tileEvidence.records[wall.evidence_id].note.en
      const tower = isTower(wall) ? towerRule(registerEntry(wall.building_id), era) : null
      assert.deepEqual(attributes.map(attribute => wall[attribute + '_grade']), attributes.map(attribute => tower?.[attribute] ?? record.grades[attribute]))
      assert.equal(String(wall.event_ids ?? ''), [...record.events].sort().join(','), wall.building_id)
      // A tower stands at its CTRN eaves or its printed height, or at the storey estimate as a placeholder, with no house
      // roof: a flat top, or Levi's pointed cap.
      if (tower) {
        const { state } = tower
        if (state.ctrn) assert.equal(wall.height, state.ctrn.eaves, wall.building_id)
        else if (state.height) assert.equal(wall.height, state.height, wall.building_id)
        assert.ok(wall.gable_across_rise === 0 || wall.taper_rise > 0, wall.building_id)
        assert.match(note, /^The 1808 register lists this parcel as /, wall.building_id)
        continue
      }
      // A palace that a dated print shows with its present storeys takes its present eaves (height-overrides.json).
      const view = heightOverrides.walls.find(row => row.id === wall.building_id && row.editions[era])
      if (view) {
        assert.equal(wall.height, view.heightM, wall.building_id)
        assert.ok(note.includes(view.note.en), wall.building_id)
        continue
      }
      assert.ok(note.startsWith(record.note.en), wall.building_id)
      // A group outline is drawn only where the group has no roof units. It takes the height fallback for its type.
      if (record.kind === 'block-group') assert.equal(wall.facade_type, undefined, wall.building_id)
      else assert.ok([record.type, noFacade].includes(wall.facade_type), wall.building_id)
      // In 1500 a church, tower or chapel keeps the 1808 estimate that the storey reduction for housing lowered.
      assert.ok(wall.height === record.height || (edition === 0 && wall.facade_type === noFacade && wall.height > record.height),
        wall.building_id)
    }
    // Only the Giudecca traces and the restored predecessors draw a group outline.
    const groups = new Set(walls.filter(p => blockRecords[era].get(p.building_id).kind === 'block-group').map(p => p.building_id))
    assert.ok([...groups].every(id => id.startsWith('block-giudecca-') || id.startsWith('block-before-')), era)
  }
})

test('the inspector shows a block roof unit with its period source in English and Italian', () => {
  for (const [era, edition, period] of [['1500', 0, 'clevelandart.org/art/1949.565'], ['c1729', 1, 'loc.gov/item/2006629148']]) {
    const wall = overview.find(p => p.tier === 'wall' && p.height_source === blockSource && p.first === edition &&
      p.building_id.startsWith('roof-epfl1808-') && !p.event_ids && p.facade_type === 'casa')
    assert.ok(wall, era)
    for (const [locale, form] of [['en', 'Roof unit of a block carried back from the 1808 cadastre'],
      ['it', 'Unità di tetto di un isolato desunto dal catasto del 1808']]) {
      const card = featureCard(era, 'ordinary-building', locale, wall)
      assert.ok(card.includes(form), `${era} ${locale}`)
      assert.ok(card.includes(`${era} / ${wall.building_id}`), `${era} ${locale}`)
      const grades = [...card.matchAll(/<summary>([A-D]) · /g)].slice(0, 6).map(([, grade]) => grade)
      assert.deepEqual(grades, ['C', 'C', 'C', 'C', 'C', 'C'], `${era} ${locale}`)
      assert.ok(card.includes(period) && card.includes('zenodo.16761169'), `${era} ${locale}`)
    }
  }
})

test('Santa Lucia stands in 1500 and c. 1729 and cites the demolition that clears it', () => {
  for (const edition of [0, 1]) {
    // The event names the two 1808 polygons of the church, way/18307 and way/18308 (geometry 15873).
    const church = overview.filter(p => p.tier === 'wall' && p.first <= edition && p.last >= edition &&
      /^roof-epfl1808-15873-way-1830[78]-/.test(p.building_id))
    assert.ok(church.length, eras[edition])
    for (const wall of church) {
      assert.equal(wall.facade_type, noFacade)
      assert.ok(String(wall.event_ids).split(',').includes('santa-lucia-church-demolished'))
    }
  }
  const { effect } = events.events.find(({ id }) => id === 'santa-lucia-church-demolished')
  assert.ok(effect.before.includes(1) && effect.after.includes(3))
})

test('later reclamations and unfilled canals stay open water in 1500 and c. 1729', () => {
  const { features } = JSON.parse(readFileSync(new URL('../public/city/revisions.geojson', import.meta.url), 'utf8'))
  const waters = features.filter(({ geometry, properties: p }) => p.kind === 'water' && p.first <= 1 &&
    ['Polygon', 'MultiPolygon'].includes(geometry.type))
  for (const id of ['fondamente-nove-sacche-filled-before', 'eastern-castello-before-gardens', 'campo-di-marte-earlier-water',
    'santelena-modern-reclamation', 'rio-dei-ognissanti-fill-before']) {
    assert.ok(waters.some(({ properties }) => properties.id === id), id)
  }
  const inside = (point, geometry) => (geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates)
    .some(([outline, ...holes]) => insideRing(point, outline) && !holes.some(hole => insideRing(point, hole)))
  for (const wall of overview.filter(p => p.tier === 'wall' && p.height_source === blockSource)) {
    for (const { geometry, properties } of waters) {
      if (properties.first > wall.last || properties.last < wall.first) continue
      assert.ok(!inside([wall.building_lon, wall.building_lat], geometry), `${properties.id} / ${wall.building_id}`)
    }
  }
  // The Fondamente Nove lots behind the 1588–1607 quay draw nothing in 1500 and stand in c. 1729.
  const band = features.find(({ properties }) => properties.id === 'fondamente-nove-sacche-filled-before')
  let lots = 0
  for (let lng = 12.3372; lng < 12.3455; lng += 0.0003) {
    for (let lat = 45.4398; lat < 45.4452; lat += 0.0002) {
      if (!inside([lng, lat], band.geometry)) continue
      assert.equal(wallAt([lng, lat], 0, 16, true), undefined, `1500 ${lng} ${lat}`)
      if (wallAt([lng, lat], 1, 16, true)) lots++
    }
  }
  assert.ok(lots > 20)
})

test('the 1579–85 Corderie leave their 1808 ropewalk open in 1500 and stand from c. 1729', () => {
  const { features } = JSON.parse(readFileSync(new URL('../research/data/district-work/castello-c1886-arsenale.json', import.meta.url), 'utf8'))
  const [outline] = features.find(({ properties }) => properties.id === 'castello-arsenale-corderie-c1886').geometry.coordinates
  const ropewalk = 'roof-epfl1808-15821-block-78919b54f795e260'
  assert.equal(overview.some(p => p.building_id === ropewalk && p.first <= 0), false)
  assert.ok(overview.some(p => p.building_id === ropewalk && p.tier === 'wall' && p.first <= 1 && p.last >= 1))
  // Sample the length of the ropewalk: nothing stands there in 1500, the unit does in c. 1729.
  const xs = outline.map(([x]) => x)
  const ys = outline.map(([, y]) => y)
  let inside = 0
  for (let x = Math.min(...xs); x <= Math.max(...xs); x += 0.00004) {
    for (let y = Math.min(...ys); y <= Math.max(...ys); y += 0.00002) {
      if (!insideRing([x, y], outline)) continue
      inside++
      assert.equal(wallAt([x, y], 0, 16, true), undefined, `1500 ${x} ${y}`)
      assert.equal(wallAt([x, y], 1, 16, true)?.properties.building_id, ropewalk, `c1729 ${x} ${y}`)
    }
  }
  assert.ok(inside > 30)
})
