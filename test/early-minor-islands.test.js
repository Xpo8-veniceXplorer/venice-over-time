import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { allPlaces, editions, placesForEra } from '../src/catalog.js'
import { earlyEditionIds } from '../src/early-editions.js'
import { earlyLandscape } from '../src/early-landscape.js'
import { earlyStory } from '../src/early-reader.js'
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'
import { insideFootprint, readState, waterLevels } from '../src/state.js'

const servolo = [12.3563, 45.4199]
const church = 'san-servolo-early-church'
const churchEditions = ['c840', 'c1000', 'c1050', 'c1100', 'c1120', 'c1160']
const groundEditions = ['c1200', 'c1346']

test('San Servolo distinguishes two dated timbers, the church and the later island locators', () => {
  for (const locale of ['en', 'it']) {
    const eras = editions(locale)
    const cards = {}
    for (const era of eras.filter(({ id }) => earlyEditionIds.includes(id))) {
      const pins = placesForEra(era, locale).filter(place => place.id === 'early-san-servolo')
      assert.equal(pins.length, ['c540', 'c700'].includes(era.id) ? 0 : 1, era.id)
      if (!pins.length) continue
      const [place] = pins
      assert.deepEqual(place.coordinate, servolo)
      const [entry] = place.observations
      assert.equal(entry.year, era.year)
      const state = readState('?era=' + era.id + '&place=' + place.id, eras, allPlaces)
      const card = earlyStory(era, place, entry, state, locale, '/')
      assert.equal(card.includes('data-review-feature="' + church + '"'), churchEditions.includes(era.id))
      cards[era.id] = card
    }
    assert.match(cards[421], locale === 'en' ? /150.*1998.*Two dated samples.*421/s : /150.*1998.*Due campioni datati.*421/s)
    assert.match(cards.c840, locale === 'en' ? /819.*Una.*monks or clerics/s : /819.*Una.*monaci o chierici/s)
    assert.match(cards.c1000, /1001.*Orseolo.*cronachevenezian00mont\/page\/n205/s)
    assert.match(cards.c1050, /1001.*1050/s)
    for (const era of ['c1100', 'c1120', 'c1160']) {
      assert.match(cards[era], /1109.*1110/s)
      for (const leaf of [127, 116]) assert.ok(cards[era].includes('ecclesiaeveneta00pasqgoog/page/n' + leaf))
    }
    assert.match(cards.c1200, /1205.*Ziani.*Rialto/s)
    assert.match(cards.c1346, /Maria Bono.*1324.*Caterina Viadro.*1341/s)
  }
})

test('the San Servolo marker opens a church only when the drawn volume stands on dry ground', () => {
  const contains = ({ geometry }) => {
    const polygons = geometry.type === 'MultiPolygon' ? geometry.coordinates : geometry.type === 'Polygon' ? [geometry.coordinates] : []
    return polygons.some(([ring, ...holes]) => insideFootprint(servolo, ring) && !holes.some(hole => insideFootprint(servolo, hole)))
  }
  for (const era of earlyEditionIds) {
    const drawn = churchEditions.includes(era)
    assert.deepEqual(earlySiteFeatures(era).features.filter(contains).map(f => f.properties.id), drawn ? [church] : [], era)
    for (const level of waterLevels) {
      const cell = earlyLandscape(era, level).features.find(contains)
      const ground = groundEditions.includes(era)
      assert.equal(cell?.properties.classification, drawn || ground ? 'land' : 'mudflat', era + ' ' + level)
      assert.equal(cell.properties.zone, drawn ? 'early-church-ground' : ground ? 'san-servolo-ground' : 'lagoon', era + ' ' + level)
    }
    if (!drawn) continue
    const { properties, sources } = earlySiteRecord(church, era)
    assert.equal(properties.grades.date, ['c1000', 'c1050', 'c1100'].includes(era) ? 'B' : 'C')
    if (['c840', 'c1000'].includes(era)) continue
    for (const note of Object.values(properties.note)) assert.match(note, /1109.*1110/s)
    for (const id of ['corner-servolo-grant', 'corner-servolo-date']) assert.ok(properties.sourceIds.includes(id) && sources[id].url)
  }
})

test('the San Servolo bank and church stay inside the island as it was before the fills of 1822', () => {
  const { surfaces } = JSON.parse(readFileSync(new URL('../research/data/islands/minor-islands.json', import.meta.url))).editions['1500']
  // The hole in the lagoon drawn over the later fills is the island before 1822.
  const [, island] = surfaces.find(({ id }) => id === 'san-servolo-fills-1500').geometry.coordinates
  const polygonsOf = ({ geometry }) => geometry.type === 'MultiPolygon' ? geometry.coordinates : geometry.type === 'Polygon' ? [geometry.coordinates] : []
  const edges = ring => ring.slice(1).map((end, i) => [ring[i], end])
  const side = ([a, b], p) => Math.sign((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]))
  const cross = (e, f) => side(e, f[0]) !== side(e, f[1]) && side(f, e[0]) !== side(f, e[1])
  // The island is not convex, so its shore must not cut an edge between two corners that are inside it.
  const within = (inner, outer) => inner.every(point => insideFootprint(point, outer)) &&
    !edges(inner).some(e => edges(outer).some(f => cross(e, f)))
  // The former place of the church, on ground filled after 1822.
  const laterFill = [12.357473, 45.418516]
  assert.ok(!insideFootprint(laterFill, island))
  for (const era of earlyEditionIds) {
    const drawn = churchEditions.includes(era)
    const volume = earlySiteFeatures(era).features.find(f => f.properties.id === church)
    assert.equal(Boolean(volume), drawn, era)
    if (drawn) assert.ok(within(polygonsOf(volume)[0][0], island), era + ' church')
    for (const level of waterLevels) {
      const { features } = earlyLandscape(era, level)
      const at = point => features.filter(f => polygonsOf(f).some(([ring, ...holes]) => insideFootprint(point, ring) && !holes.some(hole => insideFootprint(point, hole))))
      assert.deepEqual(at(laterFill).map(f => f.properties.zone), ['lagoon'], era + ' ' + level)
      const banks = features.filter(f => ['early-church-ground', 'san-servolo-ground'].includes(f.properties.zone))
        .flatMap(polygonsOf).filter(([ring]) => insideFootprint(servolo, ring))
      assert.equal(banks.length, drawn || groundEditions.includes(era) ? 1 : 0, era + ' ' + level)
      if (!banks.length) continue
      const [[bank]] = banks
      assert.ok(within(bank, island), era + ' ' + level + ' bank')
      for (const axis of [0, 1]) {
        const values = bank.map(point => point[axis])
        // The marker is the middle of the bank, within about 2 m for rounding.
        assert.ok(Math.abs((Math.min(...values) + Math.max(...values)) / 2 - servolo[axis]) < 2e-5, era + ' ' + level)
      }
      if (drawn) assert.ok(within(polygonsOf(volume)[0][0], bank), era + ' ' + level + ' church on its bank')
    }
  }
})

test('San Servolo keeps its c. 1160 bank at c. 1200 and c. 1346, with no building or plan on it', () => {
  const polygonsOf = ({ geometry }) => geometry.type === 'MultiPolygon' ? geometry.coordinates : [geometry.coordinates]
  const bounds = points => [0, 1].flatMap(axis => [Math.min(...points.map(p => p[axis])), Math.max(...points.map(p => p[axis]))])
  const pointsOf = coordinates => typeof coordinates[0] === 'number' ? [coordinates] : coordinates.flatMap(pointsOf)
  const earlier = earlyLandscape('c1160', 'working').features.filter(f => f.properties.zone === 'early-church-ground')
    .flatMap(polygonsOf).find(([ring]) => insideFootprint(servolo, ring))
  const bank = bounds(earlier[0])
  for (const era of earlyEditionIds) {
    const cells = earlyLandscape(era, 'working').features.filter(f => f.properties.zone === 'san-servolo-ground')
    assert.equal(cells.length, groundEditions.includes(era) ? 1 : 0, era)
    if (!cells.length) continue
    const polygons = polygonsOf(cells[0])
    assert.equal(polygons.length, 1, era)
    assert.equal(polygons[0].length, 1, era)
    // The same outline as c. 1160, within about 2 m for rounding.
    bounds(polygons[0][0]).forEach((edge, i) => assert.ok(Math.abs(edge - bank[i]) < 2e-5, era))
    const { grades } = cells[0].properties
    assert.deepEqual([grades.position, grades.footprint, grades.height], ['C', 'D', 'D'], era)
    const blocks = JSON.parse(gunzipSync(readFileSync(new URL(`../research/data/period-city/blocks-${era}.geojson.gz`, import.meta.url))))
    for (const { geometry, properties } of [...earlySiteFeatures(era).features, ...blocks.features]) {
      if (geometry.type === 'Point') continue
      const [west, east, south, north] = bounds(pointsOf(geometry.coordinates))
      assert.ok(east < bank[0] || west > bank[1] || north < bank[2] || south > bank[3], era + ' ' + properties.id)
    }
  }
})

test('Murano separates the San Cipriano grant, transfer and later mill in both languages', () => {
  const churchId = 'san-cipriano-di-murano-early-church'
  const pinId = 'medieval-murano-san-cipriano'
  for (const locale of ['en', 'it']) {
    const eras = editions(locale)
    for (const era of eras.filter(({ id }) => earlyEditionIds.includes(id))) {
      const place = placesForEra(era, locale).find(place => place.id === 'early-murano')
      if (!place) {
        assert.ok(era.year < 1100)
        continue
      }
      const state = readState('?era=' + era.id + '&place=' + place.id, eras, allPlaces)
      const card = earlyStory(era, place, place.observations[0], state, locale, '/')
      const link = id => card.includes('data-review-feature="' + id + '"')
      assert.equal(link('murano-san-salvatore-early-church'), ['c1100', 'c1120', 'c1160'].includes(era.id), era.id)
      assert.equal(link(churchId), ['c1120', 'c1160'].includes(era.id), era.id)
      assert.equal(link(pinId), ['c1200', 'c1346'].includes(era.id), era.id)
      if (era.id === 'c1120') {
        assert.match(card, /1109.*1111.*1120.*(?:wine|vino).*Santa Maria/s)
        assert.doesNotMatch(card, /1124|1112/)
        const { note, sourceIds, grades } = earlySiteRecord(churchId, era.id).properties
        assert.equal(grades.date, 'C')
        assert.match(note[locale], /1108.*1109.*cavana.*Corner.*1111.*1120/s)
        for (const key of ['leave', 'land', 'sale', 'agreement', 'pledge']) assert.ok(sourceIds.includes('cipriano-' + key))
        assert.ok(!sourceIds.includes('cipriano-mill'))
      }
      if (era.id === 'c1160') {
        assert.match(card, /1115.*(?:two-wheel mill|mulino a due ruote).*1124/s)
        const { note, sourceIds } = earlySiteRecord(churchId, era.id).properties
        assert.match(note[locale], /1111.*1115.*Bergolina.*1124.*(?:two wheels|due ruote)/s)
        for (const key of ['pond', 'mill']) assert.ok(sourceIds.includes('cipriano-' + key))
      }
      if (link(pinId)) {
        const { properties } = earlySiteRecord(pinId, era.id)
        assert.equal(properties.kind, 'locator')
        assert.match(properties.note[locale], /1108.*1109.*1111/s)
      }
    }
  }
})

test('The 1054 testimony supports tentative points for two Murano churches from c. 1050', () => {
  const steph = 'medieval-murano-santo-stefano'
  const martin = 'medieval-murano-san-martino'
  const volume = 'murano-san-martino-early-church'
  for (const era of earlyEditionIds) {
    const markers = new Map(earlySiteFeatures(era).features.map(f => [f.properties.id, f]))
    const after = ['c1050', 'c1100', 'c1120', 'c1160', 'c1200', 'c1346'].includes(era)
    assert.equal(markers.has(steph), after, era)
    assert.equal(markers.has(martin), after && era !== 'c1160', era)
    assert.equal(markers.has(volume), era === 'c1160', era)
    if (!after) continue
    for (const [id, at] of [[steph, [12.35315, 45.4552]], [martin, [12.35819, 45.45786]]]) {
      if (!markers.has(id)) continue
      const feature = markers.get(id)
      assert.deepEqual(feature.geometry, { type: 'Point', coordinates: at })
      const { properties: record, sources } = earlySiteRecord(id, era)
      assert.equal(record.kind, 'locator')
      assert.equal(record.height, 0)
      const later = ['c1200', 'c1346'].includes(era)
      assert.deepEqual(record.grades, { position: 'C', footprint: 'N', height: 'N', roof: 'N', appearance: 'N', date: later || era === 'c1050' ? 'C' : 'B' })
      assert.ok(record.sourceIds.includes('murano-1054'))
      assert.ok(sources['murano-1054'].url.endsWith('/page/n786/mode/1up'))
      if (!later) {
        for (const level of waterLevels) {
          const flats = earlyLandscape(era, level).features.find(f => f.properties.zone === 'murano-flats')
          const polygons = flats.geometry.type === 'Polygon' ? [flats.geometry.coordinates] : flats.geometry.coordinates
          assert.ok(polygons.some(([ring, ...holes]) => insideFootprint(at, ring) && !holes.some(hole => insideFootprint(at, hole))))
          assert.equal(flats.properties.classification, level === 'high' ? 'marsh' : 'land')
        }
        assert.match(record.note.en, /marsh/)
        assert.match(record.note.it, /barena/)
      }
    }
  }
  for (const locale of ['en', 'it']) {
    const eras = editions(locale)
    for (const era of eras.filter(({ id }) => ['c1050', 'c1100', 'c1120', 'c1160', 'c1200', 'c1346'].includes(id))) {
      const place = placesForEra(era, locale).find(place => place.id === 'early-murano')
      const state = readState('?era=' + era.id + '&place=' + place.id, eras, allPlaces)
      const card = earlyStory(era, place, place.observations[0], state, locale, '/')
      if (era.id === 'c1050') assert.match(card, /1054.*Santo Stefano.*San Martino.*1050/s)
      if (era.id === 'c1100') assert.match(card, /Santo Stefano.*San Martino.*1054.*1068.*Domenico Mauro/s)
      if (era.id === 'c1160') assert.match(card, /1141.*1153.*Santo Stefano/s)
      for (const id of [steph, martin, volume, 'murano-san-salvatore-early-church', 'medieval-murano-san-salvatore']) {
        const record = earlySiteRecord(id, era.id)
        assert.equal(card.split('data-review-feature="' + id + '"').length - 1, record ? 1 : 0, era.id + ' ' + id)
      }
    }
  }
})

test('the judgment names the builder of San Salvatore but does not date a surviving building', () => {
  for (const era of ['c1100', 'c1120', 'c1160']) {
    const { properties, sources } = earlySiteRecord('murano-san-salvatore-early-church', era)
    assert.equal(properties.grades.date, era === 'c1160' ? 'C' : 'B')
    for (const key of ['murano-promises', 'murano-decree', 'corner-salvatore']) assert.ok(properties.sourceIds.includes(key) && sources[key].url)
    for (const note of Object.values(properties.note)) {
      assert.match(note, /1068.*Domenico Mauro.*1143/s)
      assert.equal(note.includes('1170'), era === 'c1160')
    }
  }
})
