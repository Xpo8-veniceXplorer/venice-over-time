// The I10 city bake: the railway redrawn and cleared through the station and the port, the Molino Stucky in 1997, the
// San Stae, Salute and Redentore clearances drawn from their models, the bell-tower volumes clearing the outlines they
// overlap, and the heights read from dated photographs (public/reviews/district-audits/bake-i10-corrections.json).
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { Vector3 } from 'three'
import evidence from '../research/data/period-city/tile-evidence.json' with { type: 'json' }
import overrides from '../research/data/period-city/height-overrides.json' with { type: 'json' }
import cutouts from '../research/data/period-city/landmark-cutouts.json' with { type: 'json' }
import towers from '../research/data/period-city/bell-towers.json' with { type: 'json' }
import { landmarkModels } from '../src/city-landmarks.js'
import { featureCard } from '../src/review-reader.js'
import { insideRing } from './support/tile-walls.js'

globalThis.location ??= new URL('https://example.org')
const eras = ['1500', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']
const z = 16
const root = new URL(`../public/city/tiles/${z}/`, import.meta.url)
// Every ground wall of the z16 tiles with its rings, each decoded in its own tile.
const walls = readdirSync(root).flatMap(x => readdirSync(new URL(x + '/', root)).flatMap(file => {
  const y = Number(file.replace('.pbf', ''))
  const layer = new VectorTile(new Pbf(Uint8Array.from(readFileSync(new URL(`${x}/${file}`, root))))).layers.buildings
  return Array.from({ length: layer?.length ?? 0 }, (_, i) => layer.feature(i))
    .filter(feature => feature.properties.tier === 'wall')
    .map(feature => {
      const { geometry } = feature.toGeoJSON(Number(x), y, z)
      return { p: feature.properties, tile: `${x}/${y}`, polygons: geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates }
    })
}))
const drawn = (id, edition) => walls.filter(({ p }) => p.building_id === id && p.first <= edition && edition <= p.last)
const record = wall => evidence.records[wall.evidence_id]
const grades = wall => ['position', 'footprint', 'height', 'roof', 'appearance', 'date'].map(a => wall[a + '_grade']).join('')
const inside = ([lng, lat], polygons) => polygons.some(([outline, ...holes]) =>
  insideRing([lng, lat], outline) && !holes.some(hole => insideRing([lng, lat], hole)))
const tileOf = ([lng, lat]) => {
  const scale = 2 ** z
  const sin = Math.sin(lat * Math.PI / 180)
  return `${Math.floor((lng + 180) / 360 * scale)}/${Math.floor((0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale)}`
}
const byTile = Map.groupBy(walls, ({ tile }) => tile)
// The walls standing at a point in an edition, read in the tile that holds the point.
const wallsAt = (point, edition) => (byTile.get(tileOf(point)) ?? []).filter(({ p, polygons }) =>
  p.first <= edition && edition <= p.last && inside(point, polygons))
// Metres in the bake's local frame (scripts/city-geography.py, metric).
const metres = ([lng, lat]) => [(lng - 12.33) * 78100, (lat - 45.43) * 111100]
const revisions = JSON.parse(readFileSync(new URL('../public/city/revisions.geojson', import.meta.url), 'utf8')).features

test('no wall stands on the main line, the yard tracks or the port tracks in their editions', () => {
  let samples = 0
  for (const { properties: { id, kind, first, last }, geometry } of revisions) {
    if (kind !== 'track') continue
    const lines = geometry.type === 'LineString' ? [geometry.coordinates] : geometry.coordinates
    for (const line of lines) {
      for (let i = 1; i < line.length; i++) {
        const [a, b] = [line[i - 1], line[i]]
        const [ax, ay] = metres(a)
        const [bx, by] = metres(b)
        const steps = Math.ceil(Math.hypot(bx - ax, by - ay))
        for (let s = 0; s < steps; s++) {
          const point = [a[0] + (b[0] - a[0]) * s / steps, a[1] + (b[1] - a[1]) * s / steps]
          for (let edition = first; edition <= last; edition++) {
            samples++
            // The yard tracks run into the schematic train shed of the station (atlas-transport-2).
            const standing = wallsAt(point, edition).map(({ p }) => p.building_id)
              .filter(wall => !(id.startsWith('rail-yard-track-') && wall.startsWith('atlas-transport-')))
            assert.deepEqual(standing, [], `${id} ${eras[edition]} ${point}`)
          }
        }
      }
    }
  }
  assert.ok(samples > 9000, String(samples))
})

test('the railway clears the 1808 houses on its ground and the Stazione Marittima works cut back the Santa Chiara parcel', () => {
  for (const edition of [2, 3, 4, 5]) assert.equal(drawn('epfl1808-13941', edition).length, 0, eras[edition])
  const [yardHouse] = drawn('epfl1808-13943', 2)
  assert.equal(yardHouse.p.event_ids, 'santa-lucia-rail-yard')
  for (const edition of [3, 4, 5]) assert.equal(drawn('epfl1808-13943', edition).length, 0, eras[edition])
  for (const id of ['osm-18047380-c6a7c35a000da3e1', 'osm-18047380-9a2ed2e37e71f527']) {
    for (const edition of [4, 5]) assert.equal(drawn(id, edition).length, 0, `${id} ${eras[edition]}`)
    for (const edition of [6, 7]) assert.ok(drawn(id, edition).length, `${id} ${eras[edition]}`)
  }
  for (const edition of [4, 5]) {
    const parts = drawn('epfl1808-2706', edition)
    assert.ok(parts.length && parts.every(wall => wall.p.event_ids === 'stazione-marittima-first-basin'), eras[edition])
    // Since the I11 bake each edition's card names the plan of that edition, which its footprint cites.
    assert.match(record(parts[0].p).note.en, /plan draws the port railway of the Stazione Marittima, in service from 1880, across its north-west wing/)
    assert.match(record(parts[0].p).note.en, edition === 4 ? /Wagner & Debes \(c\. 1886\)/ : /Baedeker \(1913\)/)
    assert.match(record(parts[0].p).note.it, /disegna la ferrovia del porto della Stazione Marittima/)
  }
  // Before the port line, the wing stands.
  assert.equal(drawn('epfl1808-2706', 3)[0].p.event_ids, undefined)
})

test('the Molino Stucky stands in 1997 on its held envelope, with the orthophotos dating it and a placeholder height', () => {
  const [mill] = drawn('osm-20804210-f6726d0537930a01', 6)
  assert.deepEqual([mill.p.height, mill.p.height_source, grades(mill.p)], [11, 'period-city-1997', 'CCDCCB'])
  assert.deepEqual(record(mill.p).sources.date, ['mase-1998-07-09', 'mase-orthophoto-1994-1998'])
  for (const [locale, pattern] of [['en', /both show the mill/], ['it', /mostrano entrambe il mulino/]]) {
    assert.match(featureCard('1997', 'ordinary-building', locale, mill.p), pattern)
  }
  assert.equal(drawn('osm-20804210-f6726d0537930a01', 5)[0].p.height, 11)
})

test('Today’s Molino Stucky keeps its outer wall and separates the four groups of surveyed eaves', () => {
  const id = 'osm-20804210-f6726d0537930a01'
  const seen = new Set()
  for (const [point, height, count] of [
    [[12.31946, 45.42728], 7.81, 7], [[12.318805, 45.42811], 25.79, 3],
    [[12.31942, 45.42823], 21.93, 3], [[12.31984, 45.42787], 30.02, 5],
  ]) {
    assert.equal(wallsAt(point, 6)[0].p.building_id, id)
    const walls = wallsAt(point, 7)
    assert.equal(walls.length, 1)
    const { p } = walls[0]
    assert.ok(p.building_id.startsWith(id))
    assert.deepEqual([p.height, p.height_grade, p.footprint_grade, p.facade_type], [height, 'C', 'C', 'none'])
    const ids = p.height_source_id.split(',')
    assert.equal(ids.length, count)
    for (const key of ids) seen.add(key)
    assert.match(record(p).note.en, /Molino Stucky/)
    assert.match(record(p).note.it, /Molino Stucky/)
  }
  assert.equal(seen.size, 18)
})

test('each landmark clearance holds every vertex of the models its editions draw', () => {
  const ids = { 'san-stae-medieval': 'san-stae', 'san-stae': 'san-stae', salute: 'santa-maria-della-salute', redentore: 'il-redentore' }
  for (const [name, site] of Object.entries(cutouts.sites)) {
    for (const era of site.editions) {
      const { model } = landmarkModels(era).find(({ id }) => id === ids[name])
      model.updateMatrixWorld(true)
      const vertex = new Vector3()
      let checked = 0
      model.traverse(object => {
        const position = object.geometry?.getAttribute('position')
        for (let i = 0; position && i < position.count; i++) {
          vertex.fromBufferAttribute(position, i).applyMatrix4(object.matrixWorld)
          checked++
          assert.ok(site.polygonLocal.some(ring => insideRing([vertex.x, vertex.y], ring)), `${name} ${era} ${vertex.x} ${vertex.y}`)
        }
      })
      assert.ok(checked > 1000, `${name} ${era}`)
    }
  }
})

test('no wall reaches into a landmark model, and the neighbours no longer end on the old circles', () => {
  for (const [name, site] of Object.entries(cutouts.sites)) {
    const model = site.polygon.coordinates
    for (const era of site.editions) {
      const edition = eras.indexOf(era)
      for (const { p, polygons } of walls) {
        if (p.first > edition || edition > p.last) continue
        // Tile coordinates and the six-decimal wall outlines leave a few centimetres along the model's edge.
        const deep = polygons.flat(2).filter(point => inside(point, model) &&
          !model.some(([ring]) => ring.some((corner, i) => i && distance(point, ring[i - 1], corner) < 0.15)))
        assert.deepEqual(deep, [], `${name} ${era} ${p.building_id}`)
      }
    }
  }
  // The walls the circles cut into arcs (continuity-route-2026-12.json, circular-landmark-masks) keep their own outlines.
  const circles = { 'osm-19269730-0dea2483dbda9d5b': [[12.33064, 45.44132], 22], 'osm-19269730-851620fa213be462': [[12.33472, 45.43063], 39],
    'osm-19269730-6bfe1bc016e5b557': [[12.33472, 45.43063], 39], 'osm-1388010670-43eb866cb603c690': [[12.33238, 45.42495], 34] }
  for (const [id, [centre, radius]] of Object.entries(circles)) {
    for (const edition of [6, 7]) {
      const [cx, cy] = metres(centre)
      const onArc = drawn(id, edition).flatMap(({ polygons }) => polygons.flat(2))
        .filter(point => Math.abs(Math.hypot(metres(point)[0] - cx, metres(point)[1] - cy) - radius) < 0.3)
      assert.ok(onArc.length <= 2, `${id} ${eras[edition]}: ${onArc.length}`)
    }
  }
})

/** The distance in metres from a point to the segment a–b, all longitude and latitude. */
function distance(point, a, b) {
  const [px, py] = metres(point)
  const [ax, ay] = metres(a)
  const [bx, by] = metres(b)
  const length = (bx - ax) ** 2 + (by - ay) ** 2
  const t = length ? Math.max(0, Math.min(1, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / length)) : 0
  return Math.hypot(px - ax - t * (bx - ax), py - ay - t * (by - ay))
}

test('no wall stands inside a bell-tower volume in 1997 and Today', () => {
  for (const [gid, towerEras] of Object.entries(towers.volumes)) {
    for (const era of towerEras.filter(era => era === '1997' || era === 'today')) {
      const edition = eras.indexOf(era)
      const [tower] = drawn(`campanile-epfl1808-${gid}`, edition)
      const ring = tower.polygons[0][0]
      // Points 0.3 m inside the tower's corners and its centre.
      const [cx, cy] = [0, 1].map(axis => ring.slice(1).reduce((sum, point) => sum + point[axis], 0) / (ring.length - 1))
      for (const point of [[cx, cy], ...ring.slice(1).map(([x, y]) => [x + (cx - x) * 0.15, y + (cy - y) * 0.15])]) {
        const others = wallsAt(point, edition).map(({ p }) => p.building_id).filter(id => id !== tower.p.building_id)
        assert.deepEqual(others, [], `${gid} ${era} ${point}`)
      }
    }
  }
  assert.equal(drawn('osm-20717560-38a9d00bae9546e7', 7).length, 1)
})

test('the heights read from dated photographs stand on their walls with the photograph on the card', () => {
  const titles = Object.fromEntries(Object.entries(overrides.sources).map(([id, source]) => [id, source.title]))
  for (const row of overrides.walls) {
    for (const [era, grade] of Object.entries(row.editions)) {
      const edition = eras.indexOf(era)
      const parts = drawn(row.id, edition)
      assert.ok(parts.length, `${row.id} ${era}`)
      for (const { p } of parts) {
        assert.deepEqual([p.height, p.height_grade, p.height_method], [row.heightM, grade, row.method ?? 'dated-photograph'], `${row.id} ${era}`)
        const { sources, notes, note } = record(p)
        const photograph = row.sources.find(id => titles[id])
        assert.ok(sources.height.includes(photograph) && sources.height.includes('arpav-ctrn-edifici'), `${row.id} ${era}`)
        for (const locale of ['en', 'it']) {
          assert.equal(notes.height[locale], row.note[locale])
          // Since the I11 bake the reading takes the place of the height sentence it replaces.
          assert.ok(note[locale].includes(row.note[locale]), `${row.id} ${era} ${locale}`)
          assert.ok(featureCard(era, 'ordinary-building', locale, p).includes(row.note[locale].slice(0, 60)), `${row.id} ${era} ${locale}`)
        }
        assert.equal(evidence.references[photograph].title.en, titles[photograph])
      }
    }
  }
  // The photograph's own edition takes B where the reading is sound; the distant Giudecca view stays C.
  assert.equal(drawn('epfl1808-6505', 4)[0].p.height_grade, 'B')
  assert.equal(drawn('epfl1808-6505', 2)[0].p.height_grade, 'C')
  assert.equal(drawn('osm-23828290-e5d7a6c83c9af12d', 3)[0].p.height_grade, 'C')
  // Editions without a reading keep their earlier height.
  assert.equal(drawn('osm-23828290-e5d7a6c83c9af12d', 0)[0].p.height, 12.4)
})
