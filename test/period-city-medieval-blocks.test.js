import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import maplibregl from 'maplibre-gl'
import { Box3 } from 'three'
import { editions } from '../src/catalog.js'
import { absorbedBlockIds } from '../src/early-block-ids.js'
import { earlyBlockLayers, prepareEarlyBlocks, visibleEarlyBlocks } from '../src/early-block-groups.js'
import { earlyBlockRoofGroup, roofPitch, roofTriangles } from '../src/early-block-roofs.js'
import { earlyBlockCard } from '../src/early-reader.js'
import { earlyLandscape } from '../src/early-landscape.js'
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'
import { periodMaterials } from '../src/period-materials.js'
import edges from '../data/period-city/medieval-edges.json' with { type: 'json' }
import events from '../data/period-city/events.json' with { type: 'json' }
import summary from '../data/period-city/medieval-blocks-summary.json' with { type: 'json' }

const years = { c1200: 1200, c1346: 1346 }
const eras = Object.keys(years)
const read = era => JSON.parse(gunzipSync(readFileSync(new URL(`../data/period-city/blocks-${era}.geojson.gz`, import.meta.url))))
const collections = Object.fromEntries(eras.map(era => [era, read(era)]))
const parts = era => collections[era].features.filter(({ properties }) => properties.kind !== 'block-group')
const units = era => collections[era].features.filter(({ properties }) => properties.kind === 'roof-unit')

// The local metre approximation used by scripts/period_city/medieval_edges.py.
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

/** Polygons in metres with bounding boxes, for depth tests. */
function shapes(geometry) {
  return polygonsOf(geometry).map(rings => {
    const metres = rings.map(ring => ring.map(metric))
    const xs = metres[0].map(([x]) => x), ys = metres[0].map(([, y]) => y)
    return { rings: metres, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }
  })
}

/** How far a point lies inside the polygons, in metres; 0 outside. */
function depth(point, polygons) {
  let deepest = 0
  for (const { rings, box } of polygons) {
    if (point[0] < box[0] || point[0] > box[2] || point[1] < box[1] || point[1] > box[3]) continue
    if (!inRing(point, rings[0]) || rings.slice(1).some(ring => inRing(point, ring))) continue
    const edge = Math.min(...rings.flatMap(ring => ring.slice(1).map((end, index) => segmentDistance(point, ring[index], end))))
    deepest = Math.max(deepest, edge)
  }
  return deepest
}

/** Distance from a point to the nearest polygon edge within `reach` metres, else `reach`. */
function boundaryDistance(point, polygons, reach) {
  let nearest = reach
  for (const { rings, box } of polygons) {
    if (point[0] < box[0] - reach || point[0] > box[2] + reach || point[1] < box[1] - reach || point[1] > box[3] + reach) continue
    for (const ring of rings) {
      for (let index = 1; index < ring.length; index++) nearest = Math.min(nearest, segmentDistance(point, ring[index - 1], ring[index]))
    }
  }
  return nearest
}

function centroid(ring) {
  const vertices = ring.slice(0, -1)
  return [0, 1].map(axis => vertices.reduce((sum, point) => sum + point[axis], 0) / vertices.length)
}

test('the generated block groups are deterministic gzip files with sorted feature IDs', () => {
  for (const era of eras) {
    const bytes = readFileSync(new URL(`../data/period-city/blocks-${era}.geojson.gz`, import.meta.url))
    assert.deepEqual([...bytes.subarray(4, 8)], [0, 0, 0, 0], `${era}: zero gzip modification time`)
    assert.equal(summary[era].gzipBytes, bytes.length, era)
    const ids = collections[era].features.map(({ properties }) => properties.id)
    assert.deepEqual(ids, ids.toSorted(), era)
    assert.equal(new Set(ids).size, ids.length, era)
    const counts = { 'block-group': 0, 'roof-unit': 0, 'open-plot': 0 }
    for (const { properties } of collections[era].features) counts[properties.kind]++
    assert.deepEqual([counts['block-group'], counts['roof-unit'], counts['open-plot']],
      [summary[era].blockGroups, summary[era].roofUnits, summary[era].openPlots], era)
    // Every house and open plot belongs to a group of its own edition.
    const groups = new Set(collections[era].features.filter(({ properties }) => properties.kind === 'block-group')
      .map(({ properties }) => properties.id))
    assert.ok(parts(era).every(({ properties }) => groups.has(properties.block_id) && properties.id.startsWith(era + '-')), era)
  }
})

test('no house or open plot stands outside the dated edge or on later land', () => {
  for (const era of eras) {
    const edge = edges.areas.flatMap(area => shapes(edges.edges[area][era].geometry))
    // The research paints its dated zones in file order and the last zone covering a point wins.
    const painted = edges.zones.filter(zone => zone.states[era]).map(zone => ({ ...zone, polygons: shapes(zone.geometry) }))
    const laterZones = new Set(edges.laterLand.items.flatMap(item => item.zoneIds))
    assert.ok(painted.filter(zone => laterZones.has(zone.id) && zone.states[era] !== 'built').length > 10, era)
    const removed = zone => ['water', 'marsh', 'open'].includes(zone.states[era])
    // How deep a point lies in ground the last covering zone makes water, marsh or open:
    // its distance to that zone's edge, or to the edge of any later zone that restores ground.
    const removedDepth = point => {
      for (let index = painted.length - 1; index >= 0; index--) {
        const inside = depth(point, painted[index].polygons)
        if (!inside) continue
        if (!removed(painted[index])) return 0
        return Math.min(inside, ...painted.slice(index + 1).filter(zone => !removed(zone))
          .map(zone => boundaryDistance(point, zone.polygons, inside)))
      }
      return 0
    }
    // Canals open at the edition and filled before 1500, as in the pipeline: 2 m either side of the later street.
    const fills = events.events.filter(event => event.kind === 'canal-fill' && event.earliest > years[era] && event.effect.after.includes(0))
    assert.deepEqual(fills.map(({ id }) => id), ['rio-de-la-maddalena-fill'], era)
    const maddalena = [[12.3299075, 45.4437469], [12.3302435, 45.4435862], [12.3305991, 45.4435058],
      [12.3309476, 45.4434286], [12.3314763, 45.4432988]].map(metric)
    // The pipeline widens the simplified edge by 3 m so canal fronts stay whole.
    const nearEdge = point => depth(point, edge) > 0 || edge.some(({ rings, box }) =>
      point[0] > box[0] - 4 && point[0] < box[2] + 4 && point[1] > box[1] - 4 && point[1] < box[3] + 4 &&
      rings.some(ring => ring.slice(1).some((end, index) => segmentDistance(point, ring[index], end) < 3.5)))
    for (const { geometry, properties } of parts(era)) {
      const [outer] = geometry.coordinates
      for (const vertex of outer.map(metric)) {
        assert.ok(nearEdge(vertex), `${era} / ${properties.id}: outside the edge of built ground`)
        // Allow for the 0.2 m simplification and rounding of the published zones.
        assert.ok(removedDepth(vertex) < 0.5, `${era} / ${properties.id}: on later land, water or marsh`)
        const fromStreet = Math.min(...maddalena.slice(1).map((end, index) => segmentDistance(vertex, maddalena[index], end)))
        assert.ok(fromStreet > 1, `${era} / ${properties.id}: in the open rio de la Maddalena`)
      }
    }
  }
})

test('cores, outskirts and reclaimed ground follow the research material shares', () => {
  for (const era of eras) {
    const research = edges.materialMix.shares.filter(row => row.edition === era)
    assert.deepEqual(Object.keys(summary[era].bySetting).sort(), research.map(row => row.setting).sort(), era)
    for (const row of research) {
      const rows = units(era).filter(({ properties }) => properties.setting === row.setting).map(({ properties }) => properties)
      assert.ok(rows.length >= 500, `${era} / ${row.setting}: ${rows.length} houses`)
      const share = predicate => rows.filter(predicate).length / rows.length
      const masonry = share(({ wall }) => wall !== 'timber')
      const tile = share(({ roof }) => roof === 'clay-roof-tile')
      for (const [value, [low, high], name] of [[masonry, row.masonryHousesPct, 'masonry'], [tile, row.tileRoofsPct, 'tile'],
        [1 - tile, row.strawOrShingleRoofsPct, 'straw or shingle']]) {
        const context = `${era} / ${row.setting} / ${name}: ${(value * 100).toFixed(1)}%`
        assert.ok(value >= low / 100 && value <= high / 100, context)
        // The draw targets the midpoint of each research range.
        assert.ok(Math.abs(value - (low + high) / 200) < 0.04, context)
      }
      assert.equal(summary[era].bySetting[row.setting].masonryShare, Number(masonry.toFixed(4)))
      // Cores keep their shingle; straw thatch stays on timber houses beyond the cores.
      assert.ok(rows.every(({ wall, roof, setting }) => roof !== 'straw-thatch' || (wall === 'timber' && setting !== 'core')))
    }
    const by = summary[era].bySetting
    assert.ok(by.core.masonryShare > by.outskirts.masonryShare && by.core.tileShare > by.outskirts.tileShare, era)
    assert.ok(by.core.openShare < by.outskirts.openShare, era)
    if (by.reclaimed) assert.ok(by.reclaimed.openShare > by.outskirts.openShare, era)
  }
})

test('heights follow medieval storeys and never exceed the 1500 estimate', () => {
  for (const era of eras) {
    for (const { properties: unit } of units(era)) {
      const masonry = unit.wall !== 'timber'
      assert.ok(unit.storeys >= 1 && unit.storeys <= unit.source_storeys, unit.id)
      assert.ok(unit.storeys <= (era === 'c1346' && unit.setting === 'core' ? 3 : 2), unit.id)
      if (!masonry) assert.ok(unit.storeys <= (era === 'c1346' && unit.setting === 'core' ? 2 : 1), unit.id)
      const expected = masonry ? { 1: 4.45, 2: 8.88, 3: 12.43 }[unit.storeys] : Number((unit.storeys * 3.1).toFixed(2))
      assert.equal(unit.height, expected, unit.id)
      if ('base' in unit) assert.ok(unit.height - unit.base >= 2.4, unit.id)
    }
  }
})

test('c. 1200 has no Istrian stone and neither edition has marmorino or later brick', () => {
  const allowed = {
    c1200: ['timber', 'altinella-brick', 'clay-roof-tile', 'shingle', 'straw-thatch'],
    c1346: ['timber', 'gothic-brick', 'clay-roof-tile', 'shingle', 'straw-thatch'],
  }
  for (const era of eras) {
    const used = new Set(units(era).flatMap(({ properties }) => [properties.wall, properties.roof]))
    assert.deepEqual([...used].sort(), allowed[era].toSorted(), era)
    for (const material of used) assert.ok(periodMaterials[material].firstYear <= years[era], `${era}: ${material}`)
    assert.ok(!used.has('istrian-stone') && !used.has('marmorino'), era)
    const blocks = prepareEarlyBlocks(collections[era])
    const origin = maplibregl.MercatorCoordinate.fromLngLat([12.335, 45.435])
    const roofs = earlyBlockRoofGroup(blocks, 'working', origin, origin.meterInMercatorCoordinateUnits())
    for (const mesh of roofs.children) {
      assert.doesNotMatch(mesh.material.name, /istrian|marmorino/, era)
      const [, part, material] = mesh.material.name.match(/^early-block-(roof|gable)-(.+)$/)
      assert.ok(allowed[era].includes(material), `${era}: ${part} ${material}`)
      assert.equal('#' + mesh.material.color.getHexString(), periodMaterials[material].baseColor)
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  }
})

test('detailed sites stay in place and the block groups leave them clear', () => {
  const kept = {
    c1200: ['ducal-basilica', 'ducal-campanile', 'ducal-ziani-piazzetta', 'medieval-rialto-boats', 'medieval-arsenale-walls',
      'medieval-arsenale-water-gate', 'medieval-ca-farsetti', 'medieval-san-silvestro-palace', 'medieval-giudecca-early'],
    c1346: ['ducal-basilica', 'ducal-gothic-basin-works', 'medieval-rialto-timber-decks', 'medieval-arsenale-nuovo',
      'medieval-arsenale-new-yards', 'medieval-ca-da-mosto', 'medieval-ca-palmieri-pesaro', 'medieval-frari-gothic-works',
      'medieval-fondaco-tedeschi', 'medieval-giudecca-late'],
  }
  const openGround = ['medieval-rialto-market-open', 'medieval-olivolo-precinct', 'medieval-zanipolo-site',
    'medieval-arsenale-yard-ground-early', 'medieval-arsenale-yard-ground-late']
  for (const era of eras) {
    const sites = earlySiteFeatures(era).features
    const all = earlySiteFeatures(era, undefined, undefined, { absorbed: true }).features
    // Only the representative ordinary groups leave the scene.
    assert.deepEqual(all.map(({ properties }) => properties.id).sort(), absorbedBlockIds[era].toSorted())
    for (const id of kept[era]) assert.ok(sites.some(({ properties }) => properties.id === id), `${era}: ${id}`)
    for (const id of absorbedBlockIds[era]) {
      assert.ok(earlySiteRecord(id, era), `${era}: ${id} record`)
      assert.ok(summary[era].absorbed[id] >= 0.7, `${era}: ${id} covered`)
    }
    const cut = shapes({
      type: 'MultiPolygon',
      coordinates: sites.filter(({ properties }) => ['building', 'block', 'water', 'marsh', 'surface'].includes(properties.kind) ||
        openGround.includes(properties.id)).flatMap(({ geometry }) => polygonsOf(geometry)),
    })
    for (const { geometry, properties } of parts(era)) {
      for (const vertex of geometry.coordinates[0].map(metric)) {
        assert.ok(depth(vertex, cut) < 0.5, `${era} / ${properties.id}: inside a detailed site`)
      }
    }
  }
})

test('each house has one roof: no house centre lies inside another house', () => {
  for (const era of eras) {
    const cells = new Map()
    const houses = units(era).map(({ geometry, properties }) => {
      const polygon = shapes(geometry)
      const { box } = polygon[0]
      for (let x = Math.floor(box[0] / 50); x <= Math.floor(box[2] / 50); x++) {
        for (let y = Math.floor(box[1] / 50); y <= Math.floor(box[3] / 50); y++) {
          const key = x + ',' + y
          if (!cells.has(key)) cells.set(key, [])
          cells.get(key).push({ id: properties.id, polygon })
        }
      }
      return { id: properties.id, centre: metric(centroid(geometry.coordinates[0])), polygon }
    })
    let doubled = 0
    for (const { id, centre, polygon } of houses) {
      if (depth(centre, polygon) === 0) continue
      const key = Math.floor(centre[0] / 50) + ',' + Math.floor(centre[1] / 50)
      if (cells.get(key).some(other => other.id !== id && depth(centre, other.polygon) > 0.3)) doubled++
    }
    assert.equal(doubled, 0, era)
  }
})

test('houses on wet ground in a water scenario are not drawn', () => {
  for (const era of eras) {
    const blocks = prepareEarlyBlocks(collections[era])
    const counts = {}
    for (const water of /** @type {const} */ (['low', 'working', 'high'])) {
      const wet = earlyLandscape(era, water).features.filter(({ properties }) =>
        ['channel', 'marsh', 'mudflat'].includes(properties.classification)).flatMap(({ geometry }) => shapes(geometry))
      const visible = visibleEarlyBlocks(blocks, water).features
      counts[water] = visible.length
      for (const { geometry, properties } of visible) {
        assert.equal(depth(metric(centroid(geometry.coordinates[0])), wet), 0, `${era} / ${water} / ${properties.id}`)
      }
      assert.ok(visible.every(({ properties }) => properties[properties.kind === 'open-plot' ? 'height_grade' : 'roof_grade']))
    }
    assert.ok(counts.low >= counts.working && counts.working > counts.high, `${era}: ${JSON.stringify(counts)}`)
    assert.ok(counts.working > 0.95 * blocks.parts.length, `${era}: ${counts.working} of ${blocks.parts.length}`)
  }
})

test('roofs rise from the eaves to a ridge along the bearing and close their gables', () => {
  // A 10 m by 6 m house with its ridge running east–west.
  const rectangle = [[[0, 0], [10, 0], [10, 6], [0, 6], [0, 0]]]
  const { roof, gables } = roofTriangles(rectangle, 3.1, 90, 30)
  const heights = roof.filter((_, index) => index % 3 === 2)
  assert.ok(Math.abs(Math.min(...heights) - 3.1) < 1e-9)
  assert.ok(Math.abs(Math.max(...heights) - (3.1 + 3 * Math.tan(Math.PI / 6))) < 1e-6)
  // The ridge sits on y = 3 and the two gable ends are triangles.
  for (let index = 0; index < roof.length; index += 3) {
    if (Math.abs(roof[index + 2] - Math.max(...heights)) < 1e-6) assert.ok(Math.abs(roof[index + 1] - 3) < 1e-9)
  }
  assert.equal(gables.length / 9, 4)
  // Rise is capped by the eaves and by 4.5 m, so low houses keep low roofs.
  const wide = roofTriangles([[[0, 0], [30, 0], [30, 20], [0, 20]]], 3.1, 90, roofPitch['straw-thatch'])
  assert.ok(Math.max(...wide.roof.filter((_, index) => index % 3 === 2)) <= 6.2 + 1e-9)
  for (const era of eras) {
    const blocks = prepareEarlyBlocks(collections[era])
    const origin = maplibregl.MercatorCoordinate.fromLngLat([12.335, 45.435])
    const group = earlyBlockRoofGroup(blocks, 'working', origin, origin.meterInMercatorCoordinateUnits())
    const box = new Box3().setFromObject(group)
    assert.ok(box.min.z > 3 && box.max.z <= 12.43 + 4.5 + 1e-6, `${era}: ${box.min.z}–${box.max.z} m`)
    for (const mesh of group.children) {
      const positions = mesh.geometry.getAttribute('position').array
      assert.ok(positions.length > 0 && positions.every(Number.isFinite), mesh.material.name)
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  }
})

test('block cards give grades, reasoning and sources in English and Italian', () => {
  for (const era of eras) {
    const blocks = prepareEarlyBlocks(collections[era])
    const house = units(era).find(({ properties }) => properties.wall !== 'timber').properties
    const plot = parts(era).find(({ properties }) => properties.kind === 'open-plot').properties
    const group = blocks.groups.get(house.block_id).properties
    for (const locale of ['en', 'it']) {
      const edition = editions(locale).find(({ id }) => id === era)
      const houseCard = earlyBlockCard(house.id, edition, locale)
      assert.ok(houseCard.includes(`${era} / ${house.id}`))
      assert.match(houseCard, locale === 'en' ? /House in a block group.*brick walls/s : /Casa in un gruppo di isolato.*Pareti in mattoni/s)
      assert.match(houseCard, locale === 'en' ? /domus a statio/ : /domus a statio.*piedi romani/s)
      assert.equal((houseCard.match(/<dd><b>C<\/b>/g) ?? []).length, 6, `${era} / ${locale}: six graded attributes`)
      for (const key of ['dorigo-1995', 'crouzet-pavan-1997', 'epfl-1808', 'medieval-edges']) {
        assert.ok(houseCard.includes(`href="${blocks.sources[key].url.replaceAll('&', '&amp;')}"`), key)
      }
      if (locale === 'it') assert.match(houseCard, /gronda a \d+(,\d)? m/)
      const plotCard = earlyBlockCard(plot.id, edition, locale)
      assert.match(plotCard, locale === 'en' ? /Open plot or garden/ : /Lotto libero od orto/)
      assert.equal((plotCard.match(/<dd><b>C<\/b>/g) ?? []).length, 4, `${era} / ${locale}: open plots have no height or roof grade`)
      assert.ok(earlyBlockCard(group.id, edition, locale).includes(`${era} / ${group.id}`))
    }
    // Groups that replace a representative group link to its record.
    const replacing = [...blocks.groups.values()].find(({ properties }) => properties.absorbs?.length).properties
    assert.ok(earlyBlockCard(replacing.id, editions('en').find(({ id }) => id === era), 'en')
      .includes(`data-review-feature="${replacing.absorbs[0]}"`))
  }
})

test('the block layers draw walls in 3D, roofs from above in plan and open plots in both', () => {
  const scene = earlyBlockLayers({ flat: false, grade: '' })
  const plan = earlyBlockLayers({ flat: true, grade: '' })
  assert.deepEqual(scene.map(({ id, type }) => [id, type]), [['early-block-plots', 'fill'], ['early-block-volume', 'fill-extrusion']])
  assert.deepEqual(plan.map(({ id, type }) => [id, type]), [['early-block-plots', 'fill'], ['early-block-footprint', 'fill']])
  assert.deepEqual(plan[1].paint['fill-color'], ['get', 'roof_colour'])
  assert.deepEqual(scene[1].paint['fill-extrusion-color'], ['get', 'wall_colour'])
  const graded = earlyBlockLayers({ flat: false, grade: 'roof' })
  assert.deepEqual(graded[1].paint['fill-extrusion-color'].slice(0, 2), ['match', ['get', 'roof_grade']])
})
