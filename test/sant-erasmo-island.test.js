// The sant-erasmo island area from 1500 to 1997 (research/data/islands/sant-erasmo.json), its detailed site, the
// Sant'Andrea fort (src/sant-andrea-fort.js), and its named structures (src/sant-erasmo-works.js), against
// research/notes/registers/islands-sant-erasmo.md.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { Mesh, Raycaster, Vector3 } from 'three'
import { evidenceSources, featureEvidence } from '../src/city-evidence.js'
import { islandSurfaceRevisions } from '../src/island-evidence.js'
import { landmarkDefinitions } from '../src/city-landmarks.js'
import { curvedFrontPorts } from '../src/sant-andrea-fort.js'
import { insideRing, tileFeatures } from './support/tile-walls.js'
import { editionSlot } from '../src/evidence-editions.js'

const eras = ['1500', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']
const read = (/** @type {string} */ path) => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'))
const input = read('research/data/islands/sant-erasmo.json')
const revisions = read('public/city/revisions.geojson').features
const area = read('research/data/production-areas.geojson').features.filter((/** @type {any} */ { properties }) => properties.areaId === 'sant-erasmo')
const certosa = area.find((/** @type {any} */ { properties }) => properties.name === 'La Certosa').geometry.coordinates[0]
// Every wall of the z14 tiles, which hold each wall of the model at least once.
const walls = readdirSync(new URL('../public/city/tiles/14/', import.meta.url)).flatMap(x =>
  readdirSync(new URL(`../public/city/tiles/14/${x}/`, import.meta.url)).flatMap(file => tileFeatures(14, Number(x), Number(file.slice(0, -4)))))
  .map(feature => feature.properties).filter(properties => properties.tier === 'wall')
/** The editions in which a building has a wall. @param {string} id */
const slots = id => [...new Set(walls.filter(wall => wall.building_id === id)
  .flatMap(wall => eras.map((_, slot) => slot).filter(slot => slot >= Number(wall.first) && slot <= Number(wall.last))))].sort()
const sites = ['forte-sant-andrea', 'tezon-grande', 'torre-massimiliana', 'ridotto-nuovo-casemate', 'sant-erasmo-church']
/** The area's sites an edition draws. @param {string} era */
const drawn = era => landmarkDefinitions(era).filter(({ id }) => sites.includes(id))
/** The editions, by slot, whose input draws a surface id: each surface's last slot, as c. 1600 (slot 0.5) is built back
 * from c. 1729 (scripts/period_city/c1600.py). @param {string} id */
const surfaceSlots = id => revisions.filter((/** @type {any} */ { properties }) => properties.id === id).map((/** @type {any} */ { properties }) => properties.last).sort()

test('the Certosa has dated ground in every edition from 1500 to 1997 and only the monastic ranges before 1997', () => {
  const centre = /** @type {[number, number]} */ ([12.3720, 45.4335])
  assert.ok(insideRing(centre, certosa))
  const id = 'sant-erasmo-certosa-ground'
  assert.deepEqual(surfaceSlots(id), [0, 1, 2, 3, 4, 5, 6])
  for (const [slot, era] of eras.entries()) {
    assert.equal(featureEvidence(era, id).state, slot <= 6 ? 'present' : 'outside-edition', era)
    if (slot > 6) continue
    const ground = revisions.find((/** @type {any} */ { properties }) => properties.id === id && properties.last === slot)
    const first = era === 'c1729' ? editionSlot('c1600') : slot
    assert.deepEqual(ground.properties, { id, kind: 'land', first, last: slot, area: 'sant-erasmo' }, era)
    assert.ok(insideRing(centre, ground.geometry.coordinates[0]), era)
    assert.equal(Object.values(featureEvidence(era, id).attributes).map(({ grade }) => grade).join(''), 'CDNNCC')
  }
  // Before PR #392 six modern outlines stood on the west of the Certosa from 1500 to 1913.
  const before = walls.filter(wall => Number(wall.first) < 6 && insideRing([wall.building_lon, wall.building_lat], certosa))
  assert.ok(before.some(wall => wall.first === 0 && wall.last === 1))
  const early = before.filter(wall => !wall.building_id.startsWith('island-block-sant-erasmo-certosa-cells') || wall.last > 1)
  assert.deepEqual(early.map(wall => `${wall.building_id}/${eras[wall.first]}`), [])
  assert.ok(walls.some(wall => Number(wall.first) === 7 && insideRing([wall.building_lon, wall.building_lat], certosa)))
})

test('1500 and c. 1729 mark the documented buildings with locators, and the seaward shore is a placeholder until 1913', () => {
  const locators = { 'sant-andrea-tower': [0], 'certosa-monastery': [0, 1], 'lazzaretto-nuovo': [0, 1], 'old-parish-church': [0, 1] }
  for (const [name, expected] of Object.entries(locators)) {
    const id = `sant-erasmo-${name}`
    assert.deepEqual(surfaceSlots(id), expected, id)
    assert.equal(revisions.find((/** @type {any} */ { properties }) => properties.id === id).properties.kind, 'site-locator')
    for (const slot of expected) {
      assert.equal(Object.values(featureEvidence(eras[slot], id).attributes).map(({ grade }) => grade).join(''), 'CNNNNC', id)
    }
  }
  const shore = 'sant-erasmo-seaward-shore'
  assert.deepEqual(surfaceSlots(shore), [0, 1, 2, 3, 4, 5])
  assert.equal(featureEvidence('1846', shore).attributes.footprint.grade, 'D')
  assert.match(featureEvidence('1846', shore).note.en, /reserve all rights/)
  // The tower stands as a locator in 1500, not as a model.
  assert.deepEqual(drawn('1500'), [])
})

/** An input surface of an edition. @param {string} era @param {string} id */
const surfaceOf = (era, id) => input.editions[era].surfaces.find((/** @type {any} */ surface) => surface.id === id)
/** A ring's area in square metres, in the bake's metric frame. @param {number[][]} ring */
const ringArea = ring => Math.abs(ring.slice(1).reduce((sum, [x, y], k) => sum + (ring[k][0] - 12.33) * 78100 * (y - 45.43) * 111100 - (x - 12.33) * 78100 * (ring[k][1] - 45.43) * 111100, 0)) / 2

test('the Certosa breakwater is water until 1913 and in c. 1600, cut from the flats, and an open question in 1997', () => {
  const breakwater = area.find((/** @type {any} */ { properties }) => properties.name === 'La Certosa, breakwater').geometry.coordinates[0]
  // Points across the breakwater's arms, each midway between an outer and an inner vertex of its outline.
  const across = [[12.3674216, 45.4371474], [12.3696424, 45.4389645], [12.3728188, 45.4382343]]
  for (const point of across) assert.ok(insideRing(/** @type {[number, number]} */ (point), breakwater), String(point))
  for (const era of ['1500', 'c1729', '1846', 'c1863', 'c1886', '1913']) {
    const water = surfaceOf(era, 'certosa-breakwater')
    assert.equal(water?.kind, 'water', era)
    assert.deepEqual(water.geometry.coordinates, [breakwater], era)
    assert.equal(Object.values(water.grades).join(''), 'CDNNCD', era)
    const flats = surfaceOf(era, 'certosa-marina-flats').geometry.coordinates[0]
    for (const point of across) assert.ok(!insideRing(/** @type {[number, number]} */ (point), flats), `${era} ${point}`)
    assert.ok(Math.abs(ringArea(flats) + ringArea(breakwater) - 174654) < 50, era)
  }
  // c. 1600 is built back from c. 1729 and draws its surfaces, as the reader does from the baked copy of the input;
  // 1997 keeps today's breakwater as a placeholder.
  const { inputEditions } = islandSurfaceRevisions({ 'sant-erasmo': input })['sant-erasmo-certosa-breakwater']
  for (const era of ['1500', 'c1600', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997']) {
    assert.equal(inputEditions.includes(era), era !== '1997', era)
  }
  const placeholder = surfaceOf('1997', 'certosa-marina-flats')
  for (const point of across) assert.ok(insideRing(/** @type {[number, number]} */ (point), placeholder.geometry.coordinates[0]))
  assert.match(placeholder.note.en, /17 September 1997 is open.*20_516/)
  assert.match(placeholder.note.it, /17 settembre 1997 è una questione aperta.*20_516/)
})

test('in 1500 the Sant’Andrea islet is land only at the keep, not on the fort’s trace', () => {
  const islet = area.find((/** @type {any} */ { properties }) => properties.name === 'Sant’Andrea').geometry.coordinates[0]
  const keep = surfaceOf('1500', 'sant-andrea-keep-ground')
  const water = surfaceOf('1500', 'sant-andrea-islet-water')
  assert.equal(keep?.kind, 'land')
  assert.equal(water?.kind, 'water')
  assert.equal(Object.values(keep.grades).join(''), 'CDNNCC')
  assert.equal(water.geometry.coordinates.length, 1)
  // The water lies on today's islet and covers all of it but the keep, which holds the tower's locator.
  const [ring] = water.geometry.coordinates
  for (const point of ring) assert.ok(insideRing(point, islet) || edge(point, islet) < 0.1, String(point))
  assert.ok(ringArea(keep.geometry.coordinates[0]) < 0.03 * ringArea(islet))
  assert.ok(Math.abs(ringArea(ring) + ringArea(keep.geometry.coordinates[0]) - ringArea(islet)) < 5)
  // The tower's locator is centred on the keep.
  const tower = /** @type {[number, number]} */ ([12.381692, 45.434325])
  assert.deepEqual(surfaceOf('1500', 'sant-andrea-tower').geometry.coordinates[0][4], [tower[0], 45.434415])
  assert.ok(insideRing(tower, keep.geometry.coordinates[0]) && !insideRing(tower, ring))
  // A point in each wing's surveyed outline (ways 959080482 and 959080483), which the model draws from c. 1729, lies
  // in the water in 1500.
  assert.ok(insideRing([12.3822752, 45.4351296], ring) && insideRing([12.380615, 45.4340079], ring))
  assert.match(keep.note.en, /not known/)
  assert.match(water.note.it, /non è nota/)
})

test('scattered farms and dated sites leave present-day buildings out of the earlier views', () => {
  const areaWalls = walls.filter(wall => wall.island_area === 'sant-erasmo')
  const early = areaWalls.filter(wall => Number(wall.first) < 6)
  assert.ok(early.some(wall => wall.first === 0 && wall.building_id.startsWith('island-block-sant-erasmo-cultivation')))
  assert.ok(early.every(wall => wall.footprint_grade === 'D' && wall.height_source === 'period-city-blocks' && wall.last < 6))
  const aerial = areaWalls.filter(wall => wall.first <= 6 && wall.last >= 6)
  assert.ok(aerial.length && aerial.every(wall => input.editions['1997'].keep.includes(wall.building_id)))
  const first = { 'forte-sant-andrea': 1, 'tezon-grande': 1, 'torre-massimiliana': 2, 'ridotto-nuovo-casemate': 2, 'sant-erasmo-church': 6 }
  for (const [id, slot] of Object.entries(first)) {
    assert.deepEqual(eras.filter(era => drawn(era).some(site => site.id === id)), eras.slice(slot), id)
  }
  // Their stock outlines give way to the models, Today included.
  for (const id of ['island-ctrn-94a8cbf2-32d2-43c5-a889-c42cafc18ab7', 'island-osm-way-959080482', 'island-osm-way-959080483',
    'island-ctrn-4fa337be-6b09-45ec-bd2a-4b8cf35e188e', 'island-ctrn-5d9e6dae-1e62-4336-9172-52abe701fa56',
    'island-ctrn-89dff16c-d55e-4c9f-8619-0c1ec026daa6', 'island-ctrn-4e774c80-d8fa-4ddb-9735-b9941c10346d']) {
    assert.deepEqual(slots(id), [], id)
  }
  // The other buildings inside the fort are the island stock's in Today.
  assert.ok(walls.some(wall => wall.building_id === 'island-osm-way-857863061' && Number(wall.first) === 7))
})

/** Metres from a point to a ring's edge. @param {number[]} point @param {number[][]} ring */
const edge = ([x, y], ring) => Math.min(...ring.slice(1).map(([bx, by], k) => {
  const [ax, ay] = ring[k]
  const [px, py, qx, qy] = [(x - ax) * 78100, (y - ay) * 111100, (bx - ax) * 78100, (by - ay) * 111100]
  const t = Math.max(0, Math.min(1, (px * qx + py * qy) / (qx * qx + qy * qy || 1)))
  return Math.hypot(px - t * qx, py - t * qy)
}))

test('each site’s model stands within the clearance the bake cuts for it', () => {
  for (const era of eras) {
    for (const site of drawn(era)) {
      const [ring] = input.sites[site.id].clearance.coordinates
      const [lng, lat] = site.coordinate
      const metre = 1 / (111319.49 * Math.cos(lat * Math.PI / 180))
      const out = []
      site.build(false).traverse(part => {
        if (!(part instanceof Mesh)) return
        const position = part.geometry.getAttribute('position')
        for (let i = 0; i < position.count; i++) {
          const point = [lng + position.getX(i) * metre, lat + position.getY(i) / 111319.49]
          if (!insideRing(/** @type {[number, number]} */ (point), ring) && edge(point, ring) > 0.1) out.push(point)
        }
      })
      assert.deepEqual(out.slice(0, 3), [], `${era} ${site.id}`)
    }
  }
})

/** The fort's model in an edition, with a ray down or across at a local point. @param {string} era */
function fort(era) {
  const site = drawn(era).find(({ id }) => id === 'forte-sant-andrea')
  assert.ok(site, era)
  const model = site.build(false)
  model.updateMatrixWorld(true)
  const cast = (/** @type {number[]} */ origin, /** @type {number[]} */ direction) =>
    new Raycaster(new Vector3(...origin), new Vector3(...direction).normalize()).intersectObject(model)[0]
  const top = (/** @type {number} */ x, /** @type {number} */ y) => {
    const z = cast([x, y, 60], [0, 0, -1])?.point.z
    return z === undefined ? undefined : Math.round(z * 100) / 100
  }
  /** @type {string[]} */
  const tones = []
  model.traverse(part => { if (part instanceof Mesh) tones.push(part.material.name) })
  return { cast, top, tones }
}

test('the fort draws only the parts each dated source shows, with the photograph’s seven gun ports on the curve', () => {
  // Points on the keep, on the curved north-east wing and on the south-west wing, in the model's local metres.
  const keep = [0, 0]
  const curved = [17, 20]
  const southWest = [-40, -17]
  // Visentini, read the right way round: the keep with its towers and flagstaff, the gate front and one long wall run.
  const view = fort('c1729')
  assert.equal(view.top(curved[0], curved[1]), undefined)
  assert.equal(view.top(southWest[0], southWest[1]), 4.5)
  assert.ok(view.tones.includes('landmark-wood'))
  // Denaix's trace adds the curved wing; the towers are gone by the photograph and are not drawn.
  const trace = fort('1846')
  assert.equal(trace.top(curved[0], curved[1]), 4.5)
  assert.equal(trace.top(keep[0], keep[1]), 13)
  assert.ok(!trace.tones.includes('landmark-wood'))
  // Seven ports, all on the curved stretch north of the keep, and none on the straight run beyond it or on the south-west wing.
  assert.equal(curvedFrontPorts.length, 7)
  for (const [a, b] of curvedFrontPorts) for (const [x, y] of [a, b]) assert.ok(x > 14 && x < 24 && y > -1 && y < 64)
  const outward = (/** @type {number[]} */ [ax, ay], /** @type {number[]} */ [bx, by]) => [by - ay, -(bx - ax), 0]
  /** A horizontal ray at a port's height onto the face from a to b, at fraction t, from 5 m out. */
  const onto = (photographed, a, b, t) => {
    const [x, y] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
    const [nx, ny] = outward(a, b)
    const length = Math.hypot(nx, ny)
    return photographed.cast([x + nx / length * 5, y + ny / length * 5, 1.1], [-nx, -ny, 0])?.object.material.name
  }
  for (const era of ['1913', '1997', 'today']) {
    const photographed = fort(era)
    for (const [a, b, t] of curvedFrontPorts) assert.equal(onto(photographed, a, b, t), 'landmark-ink', `${era} port`)
    // The straight north-east run and the south-west wing's seaward face are plain stone.
    for (const [a, b] of [[[23.06, 63.77], [73.35, 112.05]], [[-110.64, -64.79], [-63.47, -18.51]]]) {
      for (const t of [0.2, 0.4, 0.6, 0.8]) assert.equal(onto(photographed, a, b, t), 'landmark-stone', `${era} ${t}`)
    }
  }
})

test('every site carries six grades without D, and registered sources, in each edition that draws it', () => {
  for (const era of eras) {
    for (const { id } of drawn(era)) {
      const record = featureEvidence(era, id)
      assert.equal(record.area, 'sant-erasmo', `${era} ${id}`)
      for (const [attribute, { grade, sourceIds, note }] of Object.entries(record.attributes)) {
        assert.match(grade, /^[ABC]$/, `${era} ${id} ${attribute}`)
        assert.ok(sourceIds.length && sourceIds.every(source => evidenceSources[source]?.url), `${era} ${id} ${attribute}`)
        assert.ok(note.en && note.it, `${era} ${id} ${attribute}`)
      }
    }
  }
  assert.equal(featureEvidence('today', 'forte-sant-andrea').attributes.footprint.grade, 'B')
  assert.equal(featureEvidence('1846', 'torre-massimiliana').attributes.roof.grade, 'C')
})

test('the fort’s cards name the lunette c. 1729 leaves out and join their sentences with single spaces', () => {
  const view = featureEvidence('c1729', 'forte-sant-andrea').attributes.date.note
  assert.match(view.en, /lunette on the gorge front to 1646–1650, which the model does not draw\.$/)
  assert.match(view.it, /lunetta sul fronte di gola, che il modello non disegna\.$/)
  for (const era of ['1913', '1997']) {
    const record = featureEvidence(era, 'forte-sant-andrea')
    for (const text of [record.note, record.attributes.date.note].flatMap(({ en, it }) => [en, it])) {
      assert.doesNotMatch(text, /\s\s|\s$/, `${era} ${text}`)
    }
  }
})

test('the Torre Massimiliana’s roof row carries its 1997 record to each edition that draws it', () => {
  const roof = (/** @type {string} */ era) => featureEvidence(era, 'torre-massimiliana').attributes.roof.note
  assert.match(roof('1846').en, /under its dome\. Carried back to 1846, C\.$/)
  assert.match(roof('c1886').en, /Carried back to c\. 1886, C\.$/)
  assert.match(roof('c1863').it, /Riportato al 1863 circa, C\.$/)
  assert.match(roof('1997').en, /under its dome\. C\.$/)
  assert.match(roof('today').en, /Carried forward to Today, C\.$/)
  assert.match(roof('today').it, /Riportato a oggi, C\.$/)
})

test('the named structures take the forms their 1997 records describe', () => {
  const stock = JSON.parse(gunzipSync(readFileSync(new URL('../research/data/period-city/island-stock.geojson.gz', import.meta.url)))).features
  /** The structure's model, a downward ray at a local point, and its surveyed outline. @param {string} id @param {string} outline */
  const structure = (id, outline) => {
    const site = drawn('1997').find(entry => entry.id === id)
    const model = site.build(false)
    model.updateMatrixWorld(true)
    const down = (/** @type {number} */ x, /** @type {number} */ y) => new Raycaster(new Vector3(x, y, 60), new Vector3(0, 0, -1)).intersectObject(model)[0]
    const ring = stock.find((/** @type {any} */ item) => item.properties.id === outline).geometry.coordinates[0]
    return { site, model, down, ring }
  }
  // The casemate's pavilion roof covers all three lobes, not only its main bar.
  const casemate = structure('ridotto-nuovo-casemate', 'island-ctrn-89dff16c-d55e-4c9f-8619-0c1ec026daa6')
  for (const [x, y] of [[-9.5, 4.5], [10, -3], [-2, -6.5], [0.2, 1.15]]) {
    const hit = casemate.down(x, y)
    assert.equal(hit.object.material.name, 'landmark-roof', `${x} ${y}`)
    assert.ok(hit.point.z > 4 && hit.point.z <= 6.01, `${x} ${y}`)
  }
  // The church's nave stands on its outline above the side body, which keeps its own roof.
  const church = structure('sant-erasmo-church', 'island-ctrn-4e774c80-d8fa-4ddb-9735-b9941c10346d')
  const [lng, lat] = church.site.coordinate
  const metre = 1 / (111319.49 * Math.cos(lat * Math.PI / 180))
  church.model.traverse(part => {
    if (!(part instanceof Mesh)) return
    const position = part.geometry.getAttribute('position')
    for (let i = 0; i < position.count; i++) {
      if (position.getZ(i) <= 4.6) continue
      const point = [lng + position.getX(i) * metre, lat + position.getY(i) / 111319.49]
      assert.ok(insideRing(/** @type {[number, number]} */ (point), church.ring) || edge(point, church.ring) < 0.05, `upper nave ${point}`)
    }
  })
  const turn = -46.2 * Math.PI / 180
  const local = (/** @type {number} */ u, /** @type {number} */ v) => [u * Math.cos(turn) - v * Math.sin(turn), u * Math.sin(turn) + v * Math.cos(turn)]
  const side = church.down(...local(5.9, -8.95))
  assert.equal(side.object.material.name, 'landmark-roof')
  assert.ok(side.point.z > 4.5 && side.point.z < 6)
  assert.ok(church.down(...local(-2.7, 1.8)).point.z > 12)
  // The Torre's gun platform is grassed earth, and the stair turret rises above it under its dome.
  const torre = structure('torre-massimiliana', 'island-ctrn-5d9e6dae-1e62-4336-9172-52abe701fa56')
  assert.equal(torre.down(0, 0).object.material.name, 'landmark-turf')
  assert.ok(torre.down(-12.5, 3.9).point.z > 11.5)
})

test('a surface the input repeats with different words in each edition shows each edition’s own label and note', () => {
  // The Certosa flats: 1997 still draws the breakwater as land, so its card must not say the breakwater is water
  // (sant-erasmo-1997-independent.json, re-check of 134d5e6c4).
  const id = 'sant-erasmo-certosa-marina-flats'
  for (const era of ['1500', 'c1729', '1846', '1913', '1997']) {
    const surface = input.editions[era].surfaces.find((/** @type {any} */ item) => item.id === 'certosa-marina-flats')
    const card = featureEvidence(era, id)
    assert.deepEqual(card.form, surface.label, era)
    assert.deepEqual(card.attributes.date.note, surface.note, era)
  }
  assert.match(featureEvidence('1997', id).form.en, /breakwater and flats/)
  assert.doesNotMatch(featureEvidence('1997', id).attributes.date.note.en, /cut from this ground and drawn as water/)
})
