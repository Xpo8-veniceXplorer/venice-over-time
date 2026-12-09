import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'

const root = new URL('../', import.meta.url)
const read = path => readFileSync(new URL(path, root), 'utf8')
const { editionYears, events } = JSON.parse(read('research/data/period-city/events.json'))
const areas = new Set(JSON.parse(read('research/data/production-areas.geojson')).features.map(({ properties }) => properties.areaId))
const kinds = new Set(['reclamation', 'canal-fill', 'canal-cut', 'street-cut', 'demolition', 'construction', 'bridge', 'quay'])
const slots = editionYears.map((_, slot) => slot)
const https = /^https:\/\/\S+$/

function strings(value, found = new Set()) {
  if (typeof value === 'string') found.add(value)
  else if (value && typeof value === 'object') Object.values(value).forEach(child => strings(child, found))
  return found
}

const repoIds = new Map()
function repoContains(file, id) {
  if (!repoIds.has(file)) {
    const text = read(file)
    repoIds.set(file, /\.(geo)?json$/.test(file) ? strings(JSON.parse(text)) : text)
  }
  const ids = repoIds.get(file)
  return typeof ids === 'string' ? ids.includes(`'${id}'`) : ids.has(id)
}

function checkGeometry(id, ref) {
  assert.ok(['before', 'after', 'both', 'site'].includes(ref.role), `${id}: role ${ref.role}`)
  if (ref.type === 'osm') {
    const members = [...(ref.ways ?? []), ...(ref.relations ?? []), ...(ref.nodes ?? [])]
    assert.ok(members.length > 0, `${id}: empty OSM reference`)
    assert.ok(members.every(member => Number.isInteger(member) && member > 0), `${id}: OSM IDs`)
  } else if (ref.type === 'repo') {
    assert.ok(existsSync(new URL(ref.file, root)), `${id}: missing ${ref.file}`)
    assert.ok(ref.ids.length > 0, `${id}: empty repo reference`)
    for (const featureId of ref.ids) assert.ok(repoContains(ref.file, featureId), `${id}: ${featureId} not in ${ref.file}`)
  } else if (ref.type === 'epfl-1808') {
    assert.ok(ref.features.length > 0, `${id}: empty EPFL reference`)
    for (const feature of ref.features) {
      assert.match(feature.id, /^(way|relation)\/\d+$/, `${id}: EPFL feature ${feature.id}`)
      assert.ok(feature.geometryId === null || Number.isInteger(feature.geometryId), `${id}: EPFL geometry_id`)
    }
  } else if (ref.type === 'polygon') {
    const ring = ref.coordinates
    assert.ok(ring.length >= 4, `${id}: polygon too short`)
    assert.deepEqual(ring.at(-1), ring[0], `${id}: polygon not closed`)
    assert.ok(ring.every(([lon, lat]) => lon > 12.29 && lon < 12.38 && lat > 45.41 && lat < 45.46), `${id}: polygon outside Venice`)
    assert.ok(ref.derivation.length > 20, `${id}: polygon needs a derivation`)
  } else {
    assert.fail(`${id}: unknown geometry type ${ref.type}`)
  }
}

test('the event list has at least 80 events with unique slugs and known kinds and areas', () => {
  assert.deepEqual(editionYears, [1500, 1729, 1846, 1863, 1886, 1913, 1997, 2026])
  assert.ok(events.length >= 80, `${events.length} events`)
  assert.equal(new Set(events.map(({ id }) => id)).size, events.length)
  for (const event of events) {
    assert.match(event.id, /^[a-z0-9]+(-[a-z0-9]+)*$/)
    assert.ok(kinds.has(event.kind), `${event.id}: kind ${event.kind}`)
    assert.ok(event.area.length > 0 && event.area.every(area => areas.has(area)), `${event.id}: area ${event.area}`)
    assert.ok(event.title.en && event.title.it, `${event.id}: bilingual title`)
  }
})

test('every event has ordered years, a grade and a source', () => {
  for (const event of events) {
    const { id, earliest, latest, primaryRecord, secondarySources, dateGrade } = event
    assert.ok(Number.isInteger(earliest) && Number.isInteger(latest), `${id}: integer years`)
    assert.ok(earliest <= latest && latest <= editionYears.at(-1), `${id}: ${earliest}–${latest}`)
    assert.ok(['A', 'B', 'C'].includes(dateGrade), `${id}: grade ${dateGrade}`)
    assert.ok(typeof event.dateNote === 'string' ? event.dateNote.trim() : event.dateNote?.en?.trim() && event.dateNote?.it?.trim(), `${id}: date note`)
    if (primaryRecord === null) {
      assert.match(event.primaryRecordMissing, /^Primary record not found\. \S/, `${id}: missing-record reason`)
    } else {
      assert.ok(primaryRecord.title && primaryRecord.note, `${id}: primary record title and note`)
      assert.equal(typeof primaryRecord.inspected, 'boolean', `${id}: inspected flag`)
      assert.ok(primaryRecord.url === null || https.test(primaryRecord.url), `${id}: primary URL`)
    }
    if (dateGrade === 'A') assert.equal(primaryRecord?.inspected, true, `${id}: grade A needs an inspected primary record`)
    assert.ok(secondarySources.length > 0, `${id}: secondary sources`)
    for (const source of secondarySources) assert.ok(source.title && https.test(source.url), `${id}: source ${source.title}`)
    for (const path of event.repoEvidence ?? []) assert.ok(existsSync(new URL(path, root)), `${id}: ${path}`)
  }
})

test('geometry references are well formed and repository IDs exist', () => {
  for (const { id, geometryRef } of events) {
    assert.ok(geometryRef.length > 0, `${id}: geometry`)
    geometryRef.forEach(ref => checkGeometry(id, ref))
  }
})

test('effect slots cover the eight editions and agree with the dates', () => {
  for (const { id, earliest, latest, effect, effectNote } of events) {
    const assigned = [...effect.before, ...effect.after].sort((a, b) => a - b)
    assert.deepEqual(assigned, slots, `${id}: each slot once`)
    for (const slot of effect.before) assert.ok(editionYears[slot] <= latest, `${id}: slot ${slot} before`)
    for (const slot of effect.after) assert.ok(editionYears[slot] >= earliest, `${id}: slot ${slot} after`)
    if (effect.before.length && effect.after.length) assert.ok(Math.max(...effect.before) < Math.min(...effect.after), `${id}: before after an after slot`)
    const inside = slots.filter(slot => earliest <= editionYears[slot] && editionYears[slot] <= latest)
    if (inside.length) assert.ok(effectNote, `${id}: slots ${inside} fall inside the date range and need a note`)
  }
})
