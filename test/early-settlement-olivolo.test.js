import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { editionInputs } from '../scripts/early-settlement.mjs'
import { localPolygons, polygonContains, polygonMeetsQuad, toLocal } from '../src/early-settlement-placement.js'
import { earlySiteFeatures } from '../src/early-sites.js'
import { churchReadings } from '../src/state.js'

const id = 'olivolo-trench-gardens'
const site = toLocal([12.3602724, 45.4342436])
const gardenEditions = ['c840', 'c1000', 'c1050', 'c1100', 'c1120', 'c1160']
const zonesOf = edition => {
  const { data } = editionInputs(edition)
  return [...data.parameters.neverZones, ...(data.parameters[edition].neverZones ?? [])]
}
const ringOf = zone => zone.polygon.map(toLocal)
const away = ([x, y]) => Math.hypot(x - site[0], y - site[1])

test('the Olivolo garden soils keep one zone from c. 840 to c. 1160 and none at c. 700', () => {
  const [first, ...rest] = gardenEditions.map(edition => {
    const zones = zonesOf(edition).filter(zone => zone.id === id)
    assert.equal(zones.length, 1, edition)
    const { sources } = editionInputs(edition).data
    for (const source of zones[0].sourceIds) assert.ok(sources[source], `${edition} ${source}`)
    return zones[0]
  })
  for (const zone of rest) assert.deepEqual(zone, first)
  assert.ok(!zonesOf('c700').some(zone => zone.id === id), 'the excavated building still stands at c. 700')
})

test('the zone is a 20 m circle graded apart from the finding it protects', () => {
  const zone = zonesOf('c840').find(zone => zone.id === id)
  const ring = ringOf(zone)
  assert.deepEqual(ring[0], ring.at(-1))
  for (const point of ring) assert.ok(away(point) >= 20 && away(point) < 20.1)
  // The gardens are an excavated finding; the circle is the model's.
  assert.deepEqual(zone.grade, { presence: 'C', outline: 'D' })
  assert.ok(zone.reason.en && zone.reason.it && zone.label.en && zone.label.it)
})

test('the zone replaces no other zone and meets no other zone or drawn site', () => {
  const others = {
    c1000: ['priuli-manfrin'], c1050: ['priuli-manfrin', 'rialto-forum'],
    c1100: ['priuli-manfrin', 'rialto-forum', 'san-silvestro-vineyard', 'san-barnaba-church-core', 'san-basilio-church-core',
      'angelo-raffaele-church-core', 'san-nicolo-dei-mendicoli-church-core', 'san-trovaso-church-core', 'san-vidal-church-core'],
    c1120: ['priuli-manfrin', 'rialto-forum', 'san-silvestro-vineyard'],
    c1160: ['priuli-manfrin', 'rialto-forum', 'san-silvestro-vineyard', 'san-giovanni-grisostomo-gap', 'san-lio-gap'],
  }
  const { parameters } = JSON.parse(readFileSync(new URL('../research/data/early-settlement.json', import.meta.url), 'utf8'))
  const manfrin = parameters.c1000.neverZones.find(zone => zone.id === 'priuli-manfrin')
  for (const edition of gardenEditions) {
    const own = editionInputs(edition).data.parameters[edition].neverZones
    assert.deepEqual(own.map(zone => zone.id), [...(others[edition] ?? []), id], edition)
    if (edition !== 'c840') assert.deepEqual(own.find(zone => zone.id === 'priuli-manfrin'), manfrin, edition)
    const zones = zonesOf(edition)
    const ring = ringOf(zones.find(zone => zone.id === id))
    const meets = outer => outer.some(point => polygonContains(point, [ring])) || ring.some(point => polygonContains(point, [outer]))
    for (const zone of zones) if (zone.id !== id) assert.ok(!meets(ringOf(zone)), `${edition} ${zone.id}`)
    for (const reading of churchReadings) {
      for (const { geometry, properties } of earlySiteFeatures(edition, reading).features) {
        if (properties.settled || !geometry.type.endsWith('Polygon')) continue
        for (const [outer] of localPolygons(geometry)) assert.ok(!meets(outer), `${edition} ${properties.id}`)
      }
    }
  }
})

test('no conjectural building or landing stands on the garden soils', () => {
  for (const edition of gardenEditions) {
    const ring = ringOf(zonesOf(edition).find(zone => zone.id === id))
    const { features } = JSON.parse(readFileSync(new URL(`../research/data/early-settlement-${edition}.geojson`, import.meta.url), 'utf8'))
    const standing = features.filter(({ properties }) => ['roof-unit', 'landing'].includes(properties.kind))
    assert.ok(standing.some(({ properties }) => properties.setting === 'olivolo'), edition)
    assert.deepEqual(standing.filter(({ geometry }) => polygonMeetsQuad([ring], geometry.coordinates[0].slice(0, 4).map(toLocal)))
      .map(({ properties }) => properties.id), [], edition)
  }
})

test('the c. 700 excavated building is a 7 m square at the trench, and no later edition draws it', () => {
  const read = edition => JSON.parse(readFileSync(new URL(`../research/data/early-settlement-${edition}.geojson`, import.meta.url), 'utf8')).features
  const large = features => features.filter(({ properties }) => properties.building === 'large' && properties.setting === 'olivolo')
  const features = read('c700')
  assert.equal(large(features).length, 1)
  const [building] = large(features)
  const { properties: p } = building
  assert.deepEqual([p.id, p.fixed, p.household, p.width, p.length, p.ridge],
    ['c700-olivolo-large-001', 'olivolo-trench-building', 1, 7, 7, 0])
  const quad = building.geometry.coordinates[0].slice(0, 4).map(toLocal)
  const [xs, ys] = [0, 1].map(axis => quad.map(point => point[axis]))
  // The corners are rounded to 1e-7 degrees, about a centimetre.
  for (const [i, values] of [xs, ys].entries()) {
    const [low, high] = [Math.min(...values), Math.max(...values)]
    assert.ok(Math.abs(high - low - 7) < 0.03, `side ${high - low} m`)
    assert.ok(Math.abs((low + high) / 2 - site[i]) < 0.03, 'centred on the trench')
    assert.ok(values.every(value => Math.min(value - low, high - value) < 0.03), 'its sides run north–south and east–west')
  }
  const others = features.filter(feature => feature !== building && ['roof-unit', 'landing', 'open-plot'].includes(feature.properties.kind))
  assert.deepEqual(others.filter(({ geometry }) => polygonMeetsQuad([geometry.coordinates[0].map(toLocal)], quad)).map(({ properties }) => properties.id), [])
  for (const edition of gardenEditions) {
    assert.deepEqual(large(read(edition)), [], edition)
    const { fixedBuildings = [] } = editionInputs(edition).data.nuclei.find(({ id }) => id === 'olivolo').editions[edition]
    assert.ok(!fixedBuildings.some(({ id }) => id === 'olivolo-trench-building'), edition)
  }
})

const readJson = path => JSON.parse(readFileSync(new URL(`../research/data/${path}`, import.meta.url), 'utf8'))
const terrain = (edition, zone) => {
  const { features } = readJson(`early-lagoon/geometry-${edition}.json`).editions[edition]
  const cells = features.filter(feature => feature.zone === zone)
  assert.ok(cells.length, `${edition} ${zone}`)
  return cells.flatMap(({ geometry }) => localPolygons(geometry))
}
const toSegment = ([x, y], [ax, ay], [bx, by]) => {
  const [dx, dy] = [bx - ax, by - ay]
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)))
  return Math.hypot(x - ax - t * dx, y - ay - t * dy)
}
const toRing = (point, ring) => Math.min(...ring.slice(1).map((end, i) => toSegment(point, ring[i], end)))
/** Metres between two polygons, 0 where they meet. Two that do not cross are closest at a corner of one of them. */
const gap = (a, b) => {
  const crosses = a.some(ring => ring.slice(1).some((end, i) => polygonMeetsQuad(b, [ring[i], end, end, ring[i]])))
  if (crosses || polygonContains(a[0][0], b) || polygonContains(b[0][0], a)) return 0
  return Math.min(...a.flat().map(point => Math.min(...b.map(ring => toRing(point, ring)))),
    ...b.flat().map(point => Math.min(...a.map(ring => toRing(point, ring)))))
}

test('the salt pans of 1106 lie on the flats, off the working channels, the canal of San Pietro and the later lake', () => {
  const { features } = readJson('early-medieval.json')
  const later = id => localPolygons(features.find(({ properties }) => properties.id === id).geometry)
  const canal = later('medieval-castello-olivolo-channel')
  const channels = [...terrain('c1100', 'lagoon-channels'), ...terrain('c1100', 'olivolo-channel'), ...canal]
  for (const edition of ['c1120', 'c1160']) {
    const pans = terrain(edition, 'castello-salt-pans')
    assert.equal(pans.length, 1, edition)
    // Drawn 10 m off each channel. The terrain rounds its corners to about a metre.
    for (const channel of channels) assert.ok(gap(pans[0], channel) > 8, `${edition}: ${gap(pans[0], channel)} m from a channel`)
    for (const lake of later('medieval-san-daniele-lake')) assert.ok(gap(pans[0], lake) > 0, `${edition} lake`)
    for (const [lon, lat] of [[12.35677, 45.43509], [12.35982, 45.43454]]) {
      const church = toLocal([lon, lat])
      assert.ok(!polygonContains(church, pans[0]) && toRing(church, pans[0][0]) > 78, `${edition} church disc`)
    }
    // The outline stays between the two rios: east of the Arsenale basin and west of the canal's eastern bank.
    const [west, east] = [Math.min, Math.max].map(pick => pick(...pans[0][0].map(([x]) => x)))
    assert.ok(west > Math.max(...later('medieval-arsenale-vecchio')[0][0].map(([x]) => x)), edition)
    assert.ok(east < Math.max(...canal[0][0].map(([x]) => x)), edition)
  }
})

test('a rim of ground closes every pond off the Olivolo channel, and none is lost', () => {
  const { lakes, olivoloChannel } = readJson('early-lagoon/rivoalto-archipelago-c1000.json')
  const ponds = localPolygons(lakes)
  assert.equal(ponds.length, 28)
  // The rim is 15 m, less the metre the outlines are simplified by.
  for (const pond of ponds) for (const channel of localPolygons(olivoloChannel)) {
    assert.ok(gap(pond, channel) > 13, `${gap(pond, channel)} m at ${pond[0][0]}`)
  }
  // The pond beside the channel keeps most of its water: it is cut back, not moved or dropped.
  const beside = ponds.find(pond => polygonContains(toLocal([12.34918, 45.43762]), pond))
  assert.ok(beside)
  const area = Math.abs(beside[0].slice(1).reduce((sum, [x, y], i) => sum + beside[0][i][0] * y - x * beside[0][i][1], 0)) / 2
  assert.ok(area > 2000 && area < 2500, `${area} m²`)
})
