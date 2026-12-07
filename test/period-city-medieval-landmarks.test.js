import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import maplibregl from 'maplibre-gl'
import { editions } from '../src/catalog.js'
import { earlyBlockLayers, prepareEarlyBlocks } from '../src/early-block-groups.js'
import { apexTriangles, earlyBlockRoofGroup, roofTriangles } from '../src/early-block-roofs.js'
import { earlyBlockCard } from '../src/early-reader.js'
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'
import { periodMaterials } from '../src/period-materials.js'
import edges from '../research/data/period-city/medieval-edges.json' with { type: 'json' }
import data from '../research/data/period-city/medieval-landmarks.json' with { type: 'json' }
import summary from '../research/data/period-city/medieval-blocks-summary.json' with { type: 'json' }

const years = { c1200: 1200, c1346: 1346 }
const eras = Object.keys(years)
const read = era => JSON.parse(gunzipSync(readFileSync(new URL(`../research/data/period-city/blocks-${era}.geojson.gz`, import.meta.url))))
const collections = Object.fromEntries(eras.map(era => [era, read(era)]))
const records = era => Object.values(collections[era].landmarks.records)
const churches = era => records(era).filter(({ kind }) => kind === 'church')
const partsOf = (era, id) => collections[era].landmarks.features.filter(({ properties }) => properties.landmark === id)

const metric = ([lng, lat]) => [(lng - 12.33) * 78100, (lat - 45.43) * 111100]
const polygonsOf = geometry => geometry.type === 'Polygon' ? [geometry.coordinates]
  : geometry.type === 'MultiPolygon' ? geometry.coordinates : []

function inRing([x, y], ring) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [x1, y1] = ring[i], [x2, y2] = ring[j]
    if (y1 > y !== y2 > y && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1) inside = !inside
  }
  return inside
}

function segmentDistance([px, py], [ax, ay], [bx, by]) {
  const dx = bx - ax, dy = by - ay
  const t = dx || dy ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy))) : 0
  return Math.hypot(px - ax - t * dx, py - ay - t * dy)
}

const shapes = geometry => polygonsOf(geometry).map(rings => rings.map(ring => ring.map(metric)))

/** How far a point lies inside the polygons, in metres; 0 outside. */
function depth(point, polygons) {
  let deepest = 0
  for (const rings of polygons) {
    if (!inRing(point, rings[0]) || rings.slice(1).some(ring => inRing(point, ring))) continue
    deepest = Math.max(deepest, Math.min(...rings.flatMap(ring => ring.slice(1).map((end, index) => segmentDistance(point, ring[index], end)))))
  }
  return deepest
}

const area = ring => Math.abs(ring.slice(1).reduce((sum, [x, y], index) => sum + ring[index][0] * y - x * ring[index][1], 0)) / 2

function firstDate(core) {
  return data.churches[core.id]?.firstDate ?? core.firstSecureDate
}

test('every church cites a first date at or before its edition and none appears before its date', () => {
  for (const era of eras) {
    const { sources } = collections[era]
    assert.ok(churches(era).length >= (era === 'c1200' ? 18 : 27), `${era}: ${churches(era).length} churches`)
    for (const record of churches(era)) {
      const core = edges.parishCores.find(({ id }) => id === record.core)
      const dated = firstDate(core)
      assert.ok(dated.latest !== null && dated.latest <= years[era], `${era} / ${record.id}: first date ${dated.latest}`)
      assert.deepEqual(record.firstDate, { earliest: dated.earliest, latest: dated.latest }, record.id)
      const cited = data.churches[core.id]?.firstDate?.sourceIds ?? core.sourceIds
      for (const id of cited) assert.ok(record.sources.date.includes(id), `${record.id}: date source ${id}`)
      for (const ids of Object.values(record.sources)) {
        for (const id of ids) assert.match(sources[id]?.url ?? '', /^https:\/\//, `${era} / ${record.id}: ${id}`)
      }
      assert.ok(core.editions.includes(era), record.id)
    }
    for (const core of edges.parishCores) {
      const dated = firstDate(core)
      const drawn = churches(era).some(record => record.core === core.id)
      if (dated.latest === null || dated.latest > years[era]) {
        assert.ok(!drawn, `${era}: ${core.id} appears before its first date`)
        assert.ok(['first-date-after-edition', 'no-first-date', 'not-listed-for-edition', 'left-to-site']
          .includes(summary[era].landmarks.notDrawn[core.id]), `${era}: ${core.id}`)
      }
      assert.ok(drawn !== Object.hasOwn(summary[era].landmarks.notDrawn, core.id), `${era}: ${core.id} drawn or listed with a reason`)
    }
  }
  // The secondary record of 1106 and 1149 brings the Angelo Raffaele back to c. 1200; the research date of 1330 would not.
  assert.ok(churches('c1200').some(({ core }) => core === 'angelo-raffaele'))
  assert.ok(collections.c1200.landmarks.records['c1200-church-angelo-raffaele'].sources.date.includes('itwiki-angelo-raffaele'))
  for (const id of ['san-polo', 'san-pantalon', 'san-nicolo-dei-mendicoli', 'santo-stefano']) {
    assert.ok(!churches('c1200').some(({ core }) => core === id), `c1200: ${id}`)
    assert.ok(churches('c1346').some(({ core }) => core === id), `c1346: ${id}`)
  }
})

test('a campanile stands only where a source dates the tower by the edition', () => {
  for (const era of eras) {
    const towers = records(era).filter(record => record.campanile).map(({ core }) => core).sort()
    const dated = Object.entries(data.churches).filter(([, extra]) => extra.campanile?.firstDate.latest <= years[era]).map(([id]) => id)
    assert.deepEqual(towers, dated.filter(id => churches(era).some(({ core }) => core === id)).sort(), era)
    assert.deepEqual(summary[era].landmarks.campanili, towers, era)
    for (const id of towers) {
      const tower = data.churches[id].campanile
      const [part] = partsOf(era, `${era}-church-${id}`).filter(({ properties }) => properties.part === 'campanile')
      // The shaft and cap make up the mapped height.
      assert.equal(part.properties.height + part.properties.rise, tower.heightM, `${era}: ${id}`)
      for (const source of tower.sourceIds) assert.ok(collections[era].sources[source], `${era}: ${source}`)
      assert.ok(collections[era].landmarks.records[`${era}-church-${id}`].sources.date.includes(tower.sourceIds[0]))
      // The cap's shape and height come from the tower's own pinned way.
      const osm = tower.sourceIds.find(source => source.startsWith('osm-'))
      assert.ok(collections[era].landmarks.records[`${era}-church-${id}`].sources.roof.includes(osm), `${era}: ${id} roof cites ${osm}`)
    }
  }
  assert.deepEqual(summary.c1200.landmarks.campanili, ['san-samuele'])
  assert.deepEqual(summary.c1346.landmarks.campanili, ['san-nicolo-dei-mendicoli', 'san-samuele', 'san-zaccaria'])
})

test('the Frari and Santi Giovanni e Paolo are building sites, not finished churches, in c. 1346', () => {
  const sites = earlySiteFeatures('c1346').features.map(({ properties }) => properties)
  for (const row of data.leftToSites.filter(({ buildingSite }) => buildingSite)) {
    assert.deepEqual(row.buildingSite, ['c1346'])
    for (const id of row.sites) assert.ok(sites.some(site => site.id === id), id)
  }
  const frari = earlySiteRecord('medieval-frari-gothic-works', 'c1346').properties
  const zanipolo = earlySiteRecord('medieval-zanipolo-gothic-works', 'c1346').properties
  assert.match(frari.label.en, /Gothic apses and crossing/)
  assert.match(frari.note.en, /began around 1330/)
  assert.match(zanipolo.label.en, /Gothic works/)
  assert.match(zanipolo.note.en, /worksite around 1346/)
  // The older Frari church stays beside the works; neither Gothic church is drawn finished.
  assert.ok(sites.some(site => site.id === 'medieval-frari-older-church'))
  for (const era of eras) {
    assert.ok(!records(era).some(({ name }) => /Frari|Giovanni e Paolo/.test(name.en)), era)
  }
  // In c. 1200 neither work has begun.
  const early = earlySiteFeatures('c1200').features.map(({ properties }) => properties.id)
  assert.ok(!early.includes('medieval-frari-gothic-works') && !early.includes('medieval-zanipolo-gothic-works'))
  assert.ok(early.includes('medieval-zanipolo-marsh'))
})

test('landmark materials come from the period library, with no Istrian stone in c. 1200', () => {
  const allowed = {
    c1200: ['altinella-brick', 'clay-roof-tile'],
    c1346: ['altinella-brick', 'clay-roof-tile', 'gothic-brick'],
  }
  for (const era of eras) {
    const used = new Set(collections[era].landmarks.features.flatMap(({ properties }) => [properties.wall, properties.roof]))
    assert.deepEqual([...used].sort(), allowed[era], era)
    for (const material of used) assert.ok(periodMaterials[material].firstYear <= years[era], `${era}: ${material}`)
    assert.ok(!used.has('istrian-stone') && !used.has('marble') && !used.has('marmorino'), era)
    const blocks = prepareEarlyBlocks(collections[era])
    const origin = maplibregl.MercatorCoordinate.fromLngLat([12.335, 45.435])
    const group = earlyBlockRoofGroup(blocks, origin, origin.meterInMercatorCoordinateUnits())
    const landmarkMeshes = group.children.filter(({ material }) => material.name.startsWith('early-landmark-'))
    assert.ok(landmarkMeshes.length >= 2 && group.children.length <= 10, `${era}: ${group.children.length} meshes`)
    for (const mesh of group.children) {
      assert.doesNotMatch(mesh.material.name, /istrian|marmorino|marble/, era)
      const [, , material] = mesh.material.name.match(/^early-(block|landmark)-(?:roof|gable)-(.+)$/)
      assert.equal('#' + mesh.material.color.getHexString(), periodMaterials[material].baseColor)
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  }
  // Santo Stefano, rebuilt after the Augustinian hermits arrived, takes Gothic brick; the Romanesque fabric stays altinella.
  assert.equal(collections.c1346.landmarks.records['c1346-church-santo-stefano'].wall, 'gothic-brick')
  assert.equal(collections.c1200.landmarks.records['c1200-church-san-moise'].wall, 'altinella-brick')
  assert.equal(collections.c1346.landmarks.records['c1346-church-san-marcuola'].wall, 'altinella-brick')
})

test('detailed sites are untouched and the churches and palaces leave them clear', () => {
  const structures = ['building', 'block', 'water', 'marsh', 'surface']
  for (const era of eras) {
    const sites = earlySiteFeatures(era).features
    const ids = new Set(sites.map(({ properties }) => properties.id))
    // A church a site draws or locates in either edition is left to that site in both.
    for (const row of data.leftToSites.filter(({ core }) => core)) {
      assert.ok(!records(era).some(record => record.core === row.core), `${era}: ${row.core}`)
      assert.equal(summary[era].landmarks.notDrawn[row.core], 'left-to-site', `${era}: ${row.core}`)
      assert.ok(eras.some(edition => earlySiteFeatures(edition).features.some(({ properties }) => row.sites.includes(properties.id))), row.core)
    }
    for (const id of ['ducal-basilica', 'ducal-campanile', 'medieval-san-silvestro-palace', 'medieval-ca-farsetti', 'medieval-ca-loredan',
      'medieval-san-stae', 'torcello-campanile']) assert.ok(ids.has(id), `${era}: ${id}`)
    const cut = sites.filter(({ properties }) => structures.includes(properties.kind)).flatMap(({ geometry }) => shapes(geometry))
    for (const { geometry, properties } of collections[era].landmarks.features) {
      assert.ok(!ids.has(properties.landmark), properties.id)
      for (const vertex of geometry.coordinates[0].map(metric)) {
        assert.ok(depth(vertex, cut) < 0.5, `${era} / ${properties.id}: inside a detailed site`)
      }
    }
  }
})

test('the houses are cut around the churches, campanili and palaces', () => {
  for (const era of eras) {
    const landmarks = collections[era].landmarks.features.flatMap(({ geometry }) => shapes(geometry))
    for (const { geometry, properties } of collections[era].features) {
      if (properties.kind === 'block-group') continue
      for (const vertex of geometry.coordinates[0].map(metric)) {
        assert.ok(depth(vertex, landmarks) < 0.5, `${era} / ${properties.id}: inside a landmark`)
      }
    }
  }
})

test('the located palaces are drawn with their sources and the rest say why not', () => {
  for (const palace of edges.palaces.filter(({ featureId }) => !featureId)) {
    const extra = data.palaces[palace.id]
    const row = summary.palaces.find(({ id }) => id === palace.id)
    assert.ok(extra, palace.id)
    assert.notEqual(row.status, 'not located against the 1808 parcels; listed without geometry', palace.id)
    if (extra.drawn === false) {
      assert.ok(row.reason && row.sourceIds.length, palace.id)
      for (const id of row.sourceIds) assert.match(data.sources[id]?.url ?? edges.sources[id]?.url ?? '', /^https?:\/\//, `${palace.id}: ${id}`)
      continue
    }
    assert.equal(row.status, 'drawn')
    assert.ok(row.sourceIds.length, palace.id)
    for (const era of palace.editions) {
      const record = collections[era].landmarks.records[`${era}-palace-${palace.id}`]
      assert.ok(record, `${era}: ${palace.id}`)
      assert.equal(row.modeled[era], true)
      assert.deepEqual(record.grades, extra.grades)
      for (const ids of Object.values(record.sources)) {
        for (const id of ids) assert.match(collections[era].sources[id]?.url ?? '', /^https:\/\//, `${era} / ${palace.id}: ${id}`)
      }
      assert.ok(record.sources.position.includes(extra.coordinateSourceIds[0]))
      const [body] = partsOf(era, record.id)
      assert.equal(body.properties.height, extra.heightM[era])
      // The palace volume stands on the parcel its coordinate falls on.
      const ring = body.geometry.coordinates[0].map(metric)
      const point = metric(extra.coordinate)
      assert.ok(inRing(point, ring) || Math.min(...ring.slice(1).map((end, index) => segmentDistance(point, ring[index], end))) < 12,
        `${era}: ${palace.id} near its coordinate`)
    }
    assert.ok(!palace.editions.includes('c1200') || summary.c1200.landmarks.palaces.includes(palace.id))
  }
  // Ca’ Barzizza keeps Dorigo’s 45 × 75 Venetian feet.
  const [barzizza] = partsOf('c1346', 'c1346-palace-ca-barzizza')
  const ring = barzizza.geometry.coordinates[0].map(metric)
  const sides = ring.slice(1).map((end, index) => Math.hypot(end[0] - ring[index][0], end[1] - ring[index][1])).sort((a, b) => a - b)
  assert.ok(Math.abs(sides[0] - 15.6) < 0.6 && Math.abs(sides.at(-1) - 26.1) < 0.6, sides.join(', '))
  assert.ok(Math.abs(area(ring) - 15.6 * 26.1) < 25)
  assert.deepEqual(summary.palaces.find(({ id }) => id === 'ca-molin-bragora').coordinate, data.palaces['ca-molin-bragora'].coordinate)
})

test('each church lies wholly inside the 1808 parcel it cites', () => {
  const source = JSON.parse(gunzipSync(readFileSync(new URL('../research/data/period-city/blocks-1500.geojson.gz', import.meta.url))))
  const parcels = new Map(source.features.map(({ properties, geometry }) => [properties.id, shapes(geometry)]))
  const edgeDistance = (point, polygons) => Math.min(...polygons.flatMap(rings => rings.flatMap(ring =>
    ring.slice(1).map((end, index) => segmentDistance(point, ring[index], end)))))
  for (const era of eras) {
    for (const record of churches(era)) {
      const parcel = parcels.get(`roof-${record.parcel}`)
      assert.ok(parcel, `${era} / ${record.id}: parcel ${record.parcel}`)
      for (const { geometry, properties } of partsOf(era, record.id).filter(({ properties }) => properties.part !== 'campanile')) {
        const ring = geometry.coordinates[0].map(metric)
        // No vertex outside the parcel or in one of its holes, beyond the 0.3 m fit tolerance and rounding.
        for (const vertex of ring) {
          assert.ok(depth(vertex, parcel) > 0 || edgeDistance(vertex, parcel) < 0.5, `${era} / ${properties.id}: outside its parcel`)
        }
        // Nor does the part span a hole: its interior is parcel.
        const centre = [0, 1].map(axis => ring.slice(0, -1).reduce((sum, point) => sum + point[axis], 0) / (ring.length - 1))
        assert.ok(depth(centre, parcel) > 0, `${era} / ${properties.id}: centre outside its parcel`)
      }
    }
    // Where no position fits, the church is recorded instead of drawn in a hole or beyond the parcel.
    assert.equal(summary[era].landmarks.notDrawn['santa-lucia'], 'no-fit-in-parcel', era)
  }
})

test('church parts follow the type: aisles lower than the nave, within 17.8 × 26.6 m', () => {
  const type = data.churchType
  for (const era of eras) {
    for (const record of churches(era)) {
      const parts = Object.fromEntries(partsOf(era, record.id).map(feature => [feature.properties.part, feature]))
      assert.ok(parts.nave && parts['aisle-left'] && parts['aisle-right'], record.id)
      assert.equal(parts.nave.properties.height, type.naveEavesM)
      assert.equal(parts['aisle-left'].properties.height, type.aisleEavesM)
      assert.deepEqual([parts['aisle-left'].properties.shed, parts['aisle-right'].properties.shed], [1, -1])
      const body = ['nave', 'aisle-left', 'aisle-right'].reduce((sum, part) => sum + area(parts[part].geometry.coordinates[0].map(metric)), 0)
      assert.ok(body <= type.widthM * type.lengthM * 1.03, `${record.id}: ${body} m²`)
      assert.equal(Object.keys(parts).filter(part => part.startsWith('apse')).length, record.apses, record.id)
    }
  }
  assert.equal(collections.c1200.landmarks.records['c1200-church-san-salvador'].apses, 3)
  assert.equal(collections.c1200.landmarks.records['c1200-church-san-moise'].apses, 0)
})

test('lean-to and apex roofs rise where they should', () => {
  const rectangle = [[[0, 0], [10, 0], [10, 4], [0, 4], [0, 0]]]
  // Ridge bearing 90°: the across axis points south, so a shed of -1 rises to the north side.
  const { roof, gables } = roofTriangles(rectangle, 6.75, 90, 22, -1)
  const points = []
  for (let index = 0; index < roof.length; index += 3) points.push(roof.slice(index, index + 3))
  const rise = 4 * Math.tan(22 * Math.PI / 180)
  for (const [, y, z] of points) assert.ok(Math.abs(z - (6.75 + rise * y / 4)) < 1e-6, `${y}: ${z}`)
  // The high wall and the two triangular ends close the lean-to.
  assert.equal(gables.length / 9, 4)
  const cap = apexTriangles([[[0, 0], [4, 0], [4, 4], [0, 4], [0, 0]]], 22, [2, 2], 6)
  assert.equal(cap.roof.length / 9, 4)
  assert.equal(Math.max(...cap.roof.filter((_, index) => index % 3 === 2)), 28)
})

test('church and palace cards give grades, reasoning and sources in English and Italian', () => {
  for (const era of eras) {
    const blocks = prepareEarlyBlocks(collections[era])
    const tower = blocks.parts.find(({ properties }) => properties.part === 'campanile').properties
    // Dorigo dates the located palaces to the thirteenth century or later, so they stand only in c. 1346.
    const palace = blocks.parts.find(({ properties }) => properties.part === 'body')?.properties
    assert.equal(Boolean(palace), era === 'c1346', era)
    for (const locale of ['en', 'it']) {
      const edition = editions(locale).find(({ id }) => id === era)
      const card = earlyBlockCard(tower.id, edition, locale)
      const record = blocks.landmarks[tower.landmark]
      assert.ok(card.includes(`${era} / ${record.id}`))
      assert.ok(card.includes(record.name[locale]))
      assert.match(card, locale === 'en' ? /Parish church.*Selected part: campanile/s : /Chiesa parrocchiale.*Parte selezionata: campanile/s)
      assert.match(card, locale === 'en' ? /60 × 90 Roman feet.*OpenStreetMap/s : /60 × 90 piedi romani.*OpenStreetMap/s)
      assert.equal((card.match(/<dd><b>[ABC]<\/b>/g) ?? []).length, 6)
      for (const id of record.sources.date) assert.ok(card.includes(`href="${blocks.sources[id].url.replaceAll('&', '&amp;')}"`), id)
      if (!palace) continue
      const palaceCard = earlyBlockCard(palace.id, edition, locale)
      assert.match(palaceCard, locale === 'en' ? /· Palace<\/h3>/ : /· Palazzo<\/h3>/)
      assert.match(palaceCard, locale === 'en' ? /Dorigo’s date/ : /Datazione di Dorigo/)
    }
    // Each roof triangle of a church names a part whose card opens.
    const origin = maplibregl.MercatorCoordinate.fromLngLat([12.335, 45.435])
    const group = earlyBlockRoofGroup(blocks, origin, origin.meterInMercatorCoordinateUnits())
    for (const mesh of group.children.filter(({ material }) => material.name.startsWith('early-landmark-'))) {
      const { ids, faces } = mesh.geometry.userData.faceRecords
      assert.ok(faces.every(face => blocks.records.get(ids[face])?.properties.kind === 'landmark-part'), mesh.material.name)
      assert.ok(mesh.geometry.getAttribute('position').array.every(Number.isFinite), mesh.material.name)
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
    // The walls extrude with the houses, and the evidence views grade them.
    assert.deepEqual(earlyBlockLayers({ flat: false, grade: '', water: '#5f9ea0' })[2].filter, ['in', ['get', 'kind'], ['literal', ['roof-unit', 'landmark-part']]])
    assert.ok(blocks.collection.features.some(({ properties }) => properties.kind === 'landmark-part' && properties.date_grade))
  }
})

test('the landmark export is sorted and matches the summary', () => {
  for (const era of eras) {
    const ids = collections[era].landmarks.features.map(({ properties }) => properties.id)
    assert.deepEqual(ids, ids.toSorted(), era)
    assert.equal(new Set(ids).size, ids.length, era)
    assert.deepEqual(Object.keys(collections[era].landmarks.records), Object.keys(collections[era].landmarks.records).toSorted())
    assert.deepEqual(churches(era).map(({ core }) => core).sort(), summary[era].landmarks.churches, era)
    for (const { properties } of collections[era].landmarks.features) assert.ok(collections[era].landmarks.records[properties.landmark], properties.id)
  }
})
