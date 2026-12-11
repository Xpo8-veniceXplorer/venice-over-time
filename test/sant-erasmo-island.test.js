// The sant-erasmo island area from 1500 to 1997 (research/data/islands/sant-erasmo.json) and its detailed site, the
// Sant'Andrea fort (src/sant-andrea-fort.js), against research/notes/registers/islands-sant-erasmo.md.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'
import { Mesh, Raycaster, Vector3 } from 'three'
import { evidenceSources, featureEvidence } from '../src/city-evidence.js'
import { landmarkDefinitions } from '../src/city-landmarks.js'
import { santAndreaFortAnchor } from '../src/sant-andrea-fort-evidence.js'
import { insideRing, tileFeatures } from './support/tile-walls.js'

const eras = ['1500', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']
const read = (/** @type {string} */ path) => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'))
const certosa = read('research/data/production-areas.geojson').features
  .find((/** @type {any} */ { properties }) => properties.name === 'La Certosa').geometry.coordinates[0]
// Every wall of the z14 tiles, which hold each wall of the model at least once.
const walls = readdirSync(new URL('../public/city/tiles/14/', import.meta.url)).flatMap(x =>
  readdirSync(new URL(`../public/city/tiles/14/${x}/`, import.meta.url)).flatMap(file => tileFeatures(14, Number(x), Number(file.slice(0, -4)))))
  .map(feature => feature.properties).filter(properties => properties.tier === 'wall')
/** The editions in which a building has a wall. @param {string} id */
const slots = id => [...new Set(walls.filter(wall => wall.building_id === id)
  .flatMap(wall => eras.map((_, slot) => slot).filter(slot => slot >= Number(wall.first) && slot <= Number(wall.last))))].sort()

test('the Certosa has dated ground in every edition from 1500 to 1997 and no building before Today', () => {
  const centre = /** @type {[number, number]} */ ([12.3720, 45.4335])
  assert.ok(insideRing(centre, certosa))
  const id = 'sant-erasmo-certosa-ground'
  const grounds = read('public/city/revisions.geojson').features.filter((/** @type {any} */ { properties }) => properties.id === id)
  for (const [slot, era] of eras.entries()) {
    const ground = grounds.find((/** @type {any} */ { properties }) => properties.first === slot)
    assert.equal(Boolean(ground), slot <= 6, era)
    assert.equal(featureEvidence(era, id).state, slot <= 6 ? 'present' : 'outside-edition', era)
    if (!ground) continue
    assert.deepEqual(ground.properties, { id, kind: 'land', first: slot, last: slot, area: 'sant-erasmo' }, era)
    assert.ok(insideRing(centre, ground.geometry.coordinates[0]), era)
    assert.deepEqual(Object.values(featureEvidence(era, id).attributes).map(({ grade }) => grade).join(''), 'CDNNCC')
  }
  // Before PR #392 six modern outlines stood on the west of the Certosa from 1500 to 1913.
  const early = walls.filter(wall => Number(wall.first) <= 6 && insideRing([wall.building_lon, wall.building_lat], certosa))
  assert.deepEqual(early.map(wall => `${wall.building_id}/${eras[wall.first]}`), [])
  assert.ok(walls.some(wall => Number(wall.first) === 7 && insideRing([wall.building_lon, wall.building_lat], certosa)))
})

test('the dated buildings stand only from the edition their sources support', () => {
  const after = (/** @type {number} */ first) => eras.map((_, slot) => slot).filter(slot => slot >= first)
  assert.deepEqual(slots('island-ctrn-4fa337be-6b09-45ec-bd2a-4b8cf35e188e'), after(1)) // Tezon Grande, inscriptions of 1593
  assert.deepEqual(slots('island-ctrn-89dff16c-d55e-4c9f-8619-0c1ec026daa6'), after(2)) // Ridotto Nuovo casemate, 1832–33
  assert.deepEqual(slots('island-ctrn-5d9e6dae-1e62-4336-9172-52abe701fa56'), after(2)) // Torre Massimiliana, 1843–44
  assert.deepEqual(slots('island-ctrn-4e774c80-d8fa-4ddb-9735-b9941c10346d'), after(6)) // parish church, 1928–29
  const dated = walls.filter(wall => wall.island_area === 'sant-erasmo' && Number(wall.first) <= 6)
  // Each carries the grades of its edition's entry: the storey rule is not checked for a tower, a casemate or a hall.
  const editions = read('research/data/islands/sant-erasmo.json').editions
  for (const wall of dated) {
    for (const [attribute, grade] of Object.entries(editions[eras[wall.first]].grades)) {
      assert.equal(wall[`${attribute}_grade`], grade, `${wall.building_id} ${eras[wall.first]} ${attribute}`)
    }
  }
  assert.deepEqual([...new Set(dated.map(wall => wall.building_id))].sort(), ['island-ctrn-4e774c80-d8fa-4ddb-9735-b9941c10346d',
    'island-ctrn-4fa337be-6b09-45ec-bd2a-4b8cf35e188e', 'island-ctrn-5d9e6dae-1e62-4336-9172-52abe701fa56',
    'island-ctrn-89dff16c-d55e-4c9f-8619-0c1ec026daa6'])
})

const [clearance] = read('research/data/islands/sant-erasmo.json').sites['forte-sant-andrea'].clearance.coordinates
/** Metres from a point to the clearance's edge. @param {number[]} point */
const edge = ([x, y]) => Math.min(...clearance.slice(1).map(([bx, by], k) => {
  const [ax, ay] = clearance[k]
  const [px, py, qx, qy] = [(x - ax) * 78100, (y - ay) * 111100, (bx - ax) * 78100, (by - ay) * 111100]
  const t = Math.max(0, Math.min(1, (px * qx + py * qy) / (qx * qx + qy * qy || 1)))
  return Math.hypot(px - t * qx, py - t * qy)
}))

test('the fort’s model draws its keep and sea front in place of their stock outlines, Today included', () => {
  // The keep and the two wings of the sea front, which the island stock would otherwise draw as houses.
  for (const id of ['island-ctrn-94a8cbf2-32d2-43c5-a889-c42cafc18ab7', 'island-osm-way-959080482', 'island-osm-way-959080483']) {
    assert.deepEqual(slots(id), [], id)
  }
  // The other buildings inside the fort are the island stock's in Today.
  assert.ok(walls.some(wall => wall.building_id === 'island-osm-way-857863061' && Number(wall.first) === 7))
  // The model stands within its clearance in every edition, so no island wall enters it.
  const [lng, lat] = santAndreaFortAnchor
  const metre = 1 / (111319.49 * Math.cos(lat * Math.PI / 180))
  for (const era of eras) {
    const model = fort(era).model
    const out = []
    model.traverse(part => {
      if (!(part instanceof Mesh)) return
      const position = part.geometry.getAttribute('position')
      for (let i = 0; i < position.count; i++) {
        const point = [lng + position.getX(i) * metre, lat + position.getY(i) / 111319.49]
        if (!insideRing(/** @type {[number, number]} */ (point), clearance) && edge(point) > 0.1) out.push(point)
      }
    })
    assert.deepEqual(out.slice(0, 3), [], era)
  }
})

/** The fort's model in an edition, with a downward ray at a local point. @param {string} era */
function fort(era) {
  const site = landmarkDefinitions(era).find(({ id }) => id === 'forte-sant-andrea')
  assert.ok(site, era)
  const model = site.build(false)
  model.updateMatrixWorld(true)
  const top = (/** @type {number} */ x, /** @type {number} */ y) => {
    const z = new Raycaster(new Vector3(x, y, 60), new Vector3(0, 0, -1)).intersectObject(model)[0]?.point.z
    return z === undefined ? undefined : Math.round(z * 100) / 100
  }
  /** @type {string[]} */
  const tones = []
  let openings = 0
  model.traverse(part => {
    if (!(part instanceof Mesh)) return
    tones.push(part.material.name)
    if (part.material.name === 'landmark-ink') openings = part.geometry.getAttribute('position').count
  })
  return { model, top, tones, openings }
}

test('the fort draws only the parts each dated source shows', () => {
  // Points on the keep, on the curved north-east wing and on the south-west wing, in the model's local metres.
  const keep = [0, 0]
  const curved = [17, 20]
  const southWest = [-40, -17]
  const tower = fort('1500')
  assert.deepEqual(tower.tones, ['landmark-brick'])
  assert.ok(tower.top(keep[0], keep[1]) > 14)
  assert.equal(tower.top(curved[0], curved[1]), undefined)
  assert.equal(tower.top(southWest[0], southWest[1]), undefined)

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

  // The photograph published in 1910 shows the gun ports and the keep's windows.
  for (const era of ['1913', '1997', 'today']) {
    const photographed = fort(era)
    assert.equal(photographed.top(curved[0], curved[1]), 4.5)
    assert.ok(photographed.openings > trace.openings * 10, era)
  }
})

test('the fort carries six grades without D, and registered sources, in every edition', () => {
  for (const era of eras) {
    const record = featureEvidence(era, 'forte-sant-andrea')
    assert.equal(record.area, 'sant-erasmo', era)
    for (const [attribute, { grade, sourceIds, note }] of Object.entries(record.attributes)) {
      assert.match(grade, /^[ABC]$/, `${era} ${attribute}`)
      assert.ok(sourceIds.length && sourceIds.every(id => evidenceSources[id]?.url), `${era} ${attribute}`)
      assert.ok(note.en && note.it, `${era} ${attribute}`)
    }
  }
  assert.equal(featureEvidence('today', 'forte-sant-andrea').attributes.footprint.grade, 'B')
})
