import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const { features, sources } = JSON.parse(readFileSync(new URL('../data/early-medieval.json', import.meta.url)))
const byId = new Map(features.map(feature => [feature.properties.id, feature]))
const get = id => byId.get('medieval-' + id)
const appears = (id, era) => get(id).properties.eras.includes(era)
const types = ['building', 'block', 'land', 'water', 'marsh']
const attributes = ['appearance', 'date', 'footprint', 'height', 'position', 'roof']
const polygons = ({ type, coordinates }) => type === 'Polygon' ? [coordinates] : coordinates

function area(ring) {
  const [x0, y0] = ring[0]
  return ring.slice(1).reduce((sum, [x, y], i) => {
    const [previousX, previousY] = ring[i]
    return sum + (previousX - x0) * (y - y0) - (previousY - y0) * (x - x0)
  }, 0) / 2
}

function includesPoint(ring, [x, y]) {
  let inside = false
  for (let i = 1; i < ring.length; i++) {
    const [x1, y1] = ring[i - 1]
    const [x2, y2] = ring[i]
    if ((y1 > y) !== (y2 > y) && x < x1 + (x2 - x1) * (y - y1) / (y2 - y1)) {
      inside = !inside
    }
  }
  return inside
}

function covers(id, point) {
  return polygons(get(id).geometry).some(([outer, ...holes]) =>
    includesPoint(outer, point) && holes.every(ring => !includesPoint(ring, point)))
}

test('medieval features have closed local geometry and bilingual evidence', () => {
  assert.equal(byId.size, features.length)
  const cited = new Set()
  for (const { type, geometry, properties } of features) {
    const { id, site, eras, kind, height, base = 0, grades, sourceIds, label, note } = properties
    assert.equal(type, 'Feature')
    assert.ok(['Polygon', 'MultiPolygon'].includes(geometry.type), id)
    assert.match(id, /^medieval-[a-z0-9-]+$/)
    assert.match(site, /^medieval-[a-z0-9-]+$/)
    assert.ok(eras.length && eras.length === new Set(eras).size, id)
    assert.ok(eras.every(era => ['c1200', 'c1346'].includes(era)), id)
    assert.ok(types.includes(kind), id)
    assert.deepEqual(Object.keys(grades).sort(), attributes, id)
    assert.ok(Object.values(grades).every(grade => /^[A-D]$/.test(grade)), id)
    assert.ok(Number.isFinite(height) && height >= 0 && Number.isFinite(base) && base >= 0 && base <= height, id)
    if (grades.height === 'D' || ['land', 'water', 'marsh'].includes(kind)) assert.equal(height, 0, id)
    assert.ok(label.en.trim() && label.it.trim() && note.en.trim() && note.it.trim(), id)
    assert.ok(sourceIds.length && sourceIds.length === new Set(sourceIds).size, id)
    for (const sourceId of sourceIds) {
      const source = sources[sourceId]
      assert.ok(source?.title.trim() && source.rights.trim(), sourceId)
      assert.equal(new URL(source.url).protocol, 'https:', sourceId)
      cited.add(sourceId)
    }
    const parts = polygons(geometry)
    assert.ok(parts.length, id)
    for (const part of parts) {
      assert.ok(part.length, id)
      for (const [index, ring] of part.entries()) {
        assert.ok(ring.length >= 4, id)
        assert.deepEqual(ring[0], ring.at(-1), id)
        assert.ok((index ? -1 : 1) * area(ring) > 0, id)
        for (const [lon, lat] of ring) assert.ok(lon > 12.24 && lon < 12.52 && lat > 45.33 && lat < 45.56, id)
      }
    }
  }
  assert.deepEqual([...cited].sort(), Object.keys(sources).sort())
})

test('both medieval editions contribute representative groups to all nine areas', () => {
  const areas = [
    ['cannaregio-early', 'cannaregio-late'],
    ['castello-early', 'castello-late'],
    ['dorsoduro-early', 'dorsoduro-late'],
    ['san-marco-mercatoria-early', 'san-marco-mercatoria-late'],
    ['san-polo-early', 'san-polo-late'],
    ['santa-croce-early', 'santa-croce-late'],
    ['giudecca-early', 'giudecca-late'],
    ['murano-donato-blocks', 'murano-furnace-workshops'],
    ['new-malamocco-blocks', 'fusina-embankment'],
  ]
  for (const [early, late] of areas) {
    assert.ok(appears(early, 'c1200'), early)
    assert.ok(appears(late, 'c1346'), late)
    assert.notDeepEqual(get(early).geometry, get(late).geometry, late)
  }
})

test('Rialto changes from a bank-to-bank boat crossing to an open movable centre', () => {
  const center = [12.33594, 45.43805]
  const westLanding = [12.335739, 45.438191]
  const eastLanding = [12.336141, 45.437909]
  assert.ok(appears('rialto-boats', 'c1200') && !appears('rialto-boats', 'c1346'))
  assert.ok(covers('rialto-boats', center))
  assert.ok(covers('grand-canal', center))
  for (const [bank, point] of [['rialto-west-bank', westLanding], ['rialto-east-bank', eastLanding]]) {
    assert.ok(covers(bank, point), bank)
    assert.ok(covers('rialto-boats', point), bank)
    assert.ok(covers('rialto-timber-decks', point), bank)
  }
  const piles = get('rialto-timber-piles').properties
  const deck = get('rialto-timber-decks').properties
  const leaves = get('rialto-timber-leaves').properties
  assert.equal(piles.height, deck.base)
  assert.ok(deck.height > get('rialto-boats').properties.height)
  assert.ok(leaves.height > deck.height)
  for (const span of ['rialto-timber-piles', 'rialto-timber-decks', 'rialto-timber-leaves']) {
    assert.ok(!appears(span, 'c1200') && appears(span, 'c1346'), span)
    assert.ok(!covers(span, center), span)
  }
})

test('reclamation, construction and storage features use the correct edition', () => {
  const earlyOnly = ['badoer-low-ground', 'misericordia-marsh', 'zanipolo-marsh', 'san-daniele-lake', 'brenta-north-course']
  const lateOnly = [
    'badoer-remnant', 'misericordia-land', 'frari-older-church', 'frari-gothic-works', 'zanipolo-gothic-works',
    'arsenale-nuovo', 'fondaco-tedeschi', 'santa-croce-public-store', 'punta-trinita-warehouses',
    'giudecca-west-convent', 'murano-furnace-workshops', 'brenta-south-course',
  ]
  for (const id of earlyOnly) assert.deepEqual(get(id).properties.eras, ['c1200'], id)
  for (const id of lateOnly) assert.deepEqual(get(id).properties.eras, ['c1346'], id)

  const sanDaniele = [12.3533, 45.4358]
  const connectingCut = [12.35225, 45.43525]
  assert.ok(covers('san-daniele-lake', sanDaniele) && covers('arsenale-nuovo', sanDaniele))
  assert.ok(!covers('arsenale-vecchio', sanDaniele))
  assert.ok(!covers('san-daniele-lake', connectingCut) && covers('arsenale-nuovo', connectingCut))
  assert.ok(get('frari-gothic-works').properties.height > get('frari-older-church').properties.height)
  assert.equal(get('misericordia-marsh').properties.kind, 'marsh')
  assert.equal(get('misericordia-land').properties.kind, 'land')
})
