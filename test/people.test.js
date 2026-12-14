// The people at work of each edition: the records in research/data/people/, the placements scripts/people.mjs ships in
// public/city/people/, the figures, the reader card, the switch and the link that keeps it.
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import maplibregl from 'maplibre-gl'
import { Matrix4, Raycaster, Scene, Vector3 } from 'three'
import {
  cityEditions, cityTarget, clearanceM, editionYear, groundContext, inCity, peopleEditions, peopleOutputPath, placePeople,
  PolygonIndex, readPeopleRecord as record, segmentDistance, shippedPeople, wayAnchors, wayGround, wayTolerance,
} from '../scripts/people.mjs'
import { areaPolygons, cityAreas, toLocal } from '../scripts/boats.mjs'
import { figureGeometry, figureReach, poses, walkingPoseTypes } from '../src/figure-forms.js'
import { personCard, personEvidence, personGrade, personPlacement } from '../src/people-evidence.js'
import { mountPeople, walkingPose } from '../src/people.js'
import { hasPeople, peopleEditionIds, peopleShown, showPeople } from '../src/people-switch.js'
import { readState, stateURL } from '../src/state.js'

globalThis.location ??= new URL('https://example.org')

const recorded = readdirSync(new URL('../research/data/people/', import.meta.url)).map(name => name.replace(/\.json$/, ''))
const editions = peopleEditions.filter(id => recorded.includes(id))
const shipped = id => JSON.parse(readFileSync(peopleOutputPath(id), 'utf8'))
const bilingual = value => typeof value?.en === 'string' && value.en.length > 3 && typeof value?.it === 'string' && value.it.length > 3

test('the switch, the bake and the renderer name the same editions, and each has a record and shipped people', () => {
  assert.deepEqual([...peopleEditionIds].sort(), [...peopleEditions].sort())
  assert.deepEqual([...recorded].sort(), [...peopleEditionIds].sort(), 'every edition with people has a record')
  for (const id of recorded) assert.ok(hasPeople(id), id)
  assert.equal(hasPeople('c1500'), false)
  for (const id of editions) {
    assert.ok(existsSync(peopleOutputPath(id)), id + ': run node scripts/people.mjs ' + id)
    assert.deepEqual(shipped(id).record, record(id), id + ': the shipped record is stale, run node scripts/people.mjs ' + id)
  }
})

test('the population table gives every edition a graded, sourced number of residents', () => {
  const table = JSON.parse(readFileSync(new URL('../research/data/city-population.json', import.meta.url), 'utf8'))
  assert.ok(bilingual(table.definition))
  assert.deepEqual(Object.keys(table.editions).sort(), [...peopleEditions].sort())
  for (const [id, row] of Object.entries(table.editions)) {
    assert.ok(Number.isInteger(row.population) && row.population >= 0, id)
    assert.ok(['A', 'B', 'C', 'D'].includes(row.grade) && bilingual(row.reason), id)
    if (row.range) assert.ok(row.range[0] <= row.population && row.population <= row.range[1], id + ': outside its range')
    // A count read for the edition is at most a decade off its date; an estimate or interpolation names its own year.
    assert.ok(Math.abs(row.year - editionYear(id)) <= 10, `${id}: counted in ${row.year}`)
    assert.ok(row.sourceIds.length, id)
    for (const source of row.sourceIds) assert.ok(bilingual(table.sources[source]?.title) && /^https:\/\//.test(table.sources[source].url), `${id} ${source}`)
  }
  // Today draws 13,000, and every other edition in proportion to its residents.
  assert.equal(cityTarget('today'), 13000)
  for (const id of peopleEditions) {
    assert.ok(Math.abs(cityTarget(id) - 13000 * table.editions[id].population / table.editions.today.population) <= 0.5, id)
  }
})

test('each edition draws its share of the city’s residents, and the medieval and later markets have walkers', () => {
  for (const id of editions) {
    const { people, city } = shipped(id)
    assert.equal(city.target, cityTarget(id), id + ': the shipped target is stale, run node scripts/people.mjs ' + id)
    const inside = people.filter(row => inCity(...toLocal([row[2], row[3]]))).length
    assert.equal(inside, city.placed, id)
    // The bake aims above the target and leaves out the surplus, so the city holds its target exactly; Today holds 13,000.
    assert.equal(inside, city.target, `${id}: ${inside} people in the city against ${city.target}`)
    if (id === 'today') assert.equal(inside, 13000)
    // A passer-by who starts in the city walks in it: the middle and the end of every walk stay in the city.
    const { record: data } = shipped(id)
    for (const row of people.filter(row => data.rules[row[5]]?.crowd && row[8] && inCity(...toLocal([row[2], row[3]])))) {
      const [x, y] = toLocal([row[2], row[3]]), angle = row[4] * Math.PI / 180
      for (const share of [0.5, 1]) assert.ok(inCity(x + share * row[8] * Math.sin(angle), y + share * row[8] * Math.cos(angle)), `${row[0]} walks out of the city`)
    }
    if (editionYear(id) >= 1200) {
      assert.ok(people.filter(row => row[1] === 'pedestrian' && row[8]).length >= 40, id + ': walking pedestrians')
    }
  }
})

for (const id of editions) {
  test(`${id}: each kind of work is dated to include the edition, drawable and graded with its reasons and sources`, () => {
    const data = record(id)
    assert.equal(data.edition, id)
    const year = editionYear(id)
    const cited = new Set()
    for (const [key, activity] of Object.entries(data.activities)) {
      assert.ok(bilingual(activity.name) && bilingual(activity.description), key)
      assert.ok(activity.years[0] <= year && year <= activity.years[1], `${id} ${key}: dated ${activity.years.join('–')}`)
      assert.ok(Object.hasOwn(poses, activity.form.pose), `${key}: unknown pose ${activity.form.pose}`)
      assert.ok(activity.form.heightM > 1.3 && activity.form.heightM < 2, key)
      for (const attribute of ['footprint', 'height', 'appearance', 'date']) {
        const { grade, reason, sourceIds } = activity.grades[attribute]
        // Every attribute is measured, depicted or inferred, with its reasoning, except dress no source of the date shows,
        // which is a placeholder.
        assert.ok(['A', 'B', 'C', ...attribute === 'appearance' ? ['D'] : []].includes(grade), `${id} ${key} ${attribute}: grade ${grade}`)
        if (grade === 'D') assert.match(reason.en, /placeholder/, `${id} ${key} ${attribute}`)
        assert.ok(bilingual(reason), `${id} ${key} ${attribute}`)
        for (const source of sourceIds) cited.add(source)
      }
    }
    for (const [key, rule] of Object.entries(data.rules)) {
      assert.ok(['A', 'B', 'C'].includes(rule.position.grade), `${id} ${key}`)
      assert.ok(bilingual(rule.position.reason), `${id} ${key}`)
      for (const source of rule.position.sourceIds) cited.add(source)
      for (const activity of Object.keys(rule.mix)) assert.ok(data.activities[activity], `${id} ${key}: no activity ${activity}`)
      const [low, working, high] = rule.count
      assert.ok(low <= working && working <= high, `${id} ${key}: count ${rule.count}`)
      for (const site of rule.sites ?? []) assert.ok(bilingual(site.name), `${id} ${key} ${site.id}`)
    }
    for (const figure of data.figures) {
      assert.ok(data.activities[figure.activity], figure.id)
      assert.ok(['A', 'B', 'C'].includes(figure.position.grade) && bilingual(figure.position.reason), figure.id)
      for (const source of figure.position.sourceIds) cited.add(source)
    }
    for (const source of cited) {
      assert.ok(data.sources[source], `${id}: source ${source} is not listed`)
      assert.ok(bilingual(data.sources[source].title) && /^https?:\/\//.test(data.sources[source].url), source)
    }
    assert.deepEqual(Object.keys(data.sources).sort(), [...cited].sort(), `${id}: list exactly the sources cited`)
  })

  test(`${id}: every person stands on open ground, clear of the others, at the counts the record gives`, () => {
    const data = record(id)
    const { people, stats, city } = shipped(id)
    const context = groundContext(id, data)
    const placed = people.map(personPlacement)
    const ids = new Set()
    for (const person of placed) {
      assert.ok(!ids.has(person.id), person.id + ' is listed twice')
      ids.add(person.id)
      const reach = figureReach(data.activities[person.activity].form)
      const [x, y] = toLocal(person.coordinate)
      const angle = person.bearing * Math.PI / 180
      person.path = []
      for (let step = 0; step <= Math.abs(person.walkM) * 4; step++) {
        const d = Math.sign(person.walkM) * step / 4
        const px = x + d * Math.sin(angle), py = y + d * Math.cos(angle)
        assert.ok(context.open(px, py, reach), `${person.id} is not on open ground: re-run node scripts/people.mjs ${id}`)
        person.path.push([px, py, reach])
      }
    }
    const carries = person => walkingPoseTypes.includes(data.activities[person.activity].form.pose)
    if (placed.some(carries)) assert.ok(placed.some(person => person.walkM), id + ' has no walks')
    // Every step of every path keeps clear of every step of the others. Cells as wide as the largest clearance hold
    // every pair close enough to touch within the same or a neighbouring cell, so compare only those.
    const cell = 2 * placed.reduce((widest, { path: [[, , reach]] }) => Math.max(widest, reach), 0) + clearanceM
    const steps = new Map()
    for (const [index, person] of placed.entries()) {
      assert.ok(person.path.length && (!person.walkM || carries(person)), person.id)
      for (const [x, y, reach] of person.path) {
        const key = Math.floor(x / cell) + ',' + Math.floor(y / cell)
        if (!steps.has(key)) steps.set(key, [])
        steps.get(key).push([x, y, reach, index])
      }
    }
    for (const [key, list] of steps) {
      const [i, j] = key.split(',').map(Number)
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
        for (const [x, y, reach, a] of list) for (const [u, v, other, b] of steps.get((i + di) + ',' + (j + dj)) ?? []) {
          if (a < b) assert.ok(Math.hypot(x - u, y - v) >= reach + other + clearanceM - 0.01, `${placed[a].id} and ${placed[b].id} overlap`)
        }
      }
    }
    for (const figure of data.figures) assert.ok(ids.has(figure.id), figure.id + ' is not shipped')
    for (const [key, rule] of Object.entries(data.rules)) {
      const counts = new Map()
      // A house is in or out of the city by its centre, as the bake reads it; a site, street or plot by its people.
      const houses = new Map(context.houses.map(({ id: house, x, y }) => [house, [x, y]]))
      for (const person of placed.filter(({ rule: name }) => name === key)) {
        const [count, at] = counts.get(person.anchor) ?? [0, houses.get(person.anchor) ?? toLocal(person.coordinate)]
        counts.set(person.anchor, [count + 1, at])
      }
      for (const [anchor, [count, at]] of counts) {
        const site = rule.sites?.find(({ id: siteId }) => siteId === anchor)
        // A crowd rule's limit grows with the edition's crowd scale inside the city, in whole people.
        const high = Math.floor((site?.count ?? rule.count)[2] * (rule.crowd && inCity(...at) ? city.scale : 1))
        assert.ok(count <= high, `${id} ${key} ${anchor}: ${count} people, above ${high}`)
      }
      // Passers-by fill the open ground of the streets, and the city's surplus is left out after; work groups fill exactly.
      if (rule.crowd || rule.anchors === 'ways') {
        assert.ok(stats[key].placed <= stats[key].target && stats[key].placed >= 0.9 * stats[key].target, `${id} ${key}: placed ${stats[key].placed} of ${stats[key].target}`)
      } else assert.equal(stats[key].placed, stats[key].target, `${id} ${key}: placed ${stats[key].placed} of ${stats[key].target}`)
      assert.ok(stats[key].placed > 0, `${id} ${key}: no one placed`)
    }
  })

  test(`${id}: a person's card names the work, six grades and the sources in both languages`, () => {
    const data = record(id)
    for (const rule of [...Object.keys(data.rules), 'figure']) {
      const row = shipped(id).people.find(item => item[5] === rule)
      if (!row) continue
      const evidence = personEvidence(data, personPlacement(row))
      assert.equal(personGrade(evidence, 'roof'), 'N')
      assert.equal(personGrade(evidence, 'position'), evidence.attributes.position.grade)
      for (const locale of /** @type {const} */ (['en', 'it'])) {
        const card = personCard(id, { person: evidence }, locale)
        assert.match(card, /data-person-record/)
        assert.equal(card.match(/<dt>/g).length, 6)
        assert.equal(card.match(/<li><a href=/g).length, new Set(evidence.sources.map(({ url }) => url)).size)
        assert.ok(card.includes(locale === 'it' ? 'campione' : 'sample'))
        assert.equal(card.includes(locale === 'it' ? 'Congetturale' : 'Conjectural'), Boolean(data.rules[rule]?.conjectural), `${id} ${rule}`)
      }
    }
  })
}

test('the Royal Gardens are closed to public foot traffic in 1846', () => {
  const { open } = groundContext('1846', record('1846'))
  assert.equal(open(...toLocal([12.338833, 45.4330338]), 0.4), false)
  const zecca = 'san-marco-ponte-de-la-zecca-o-de-la-pescaria'
  assert.ok(!shipped('1846').people.some(row => row[6] === zecca))
  assert.ok(shipped('c1863').people.some(row => row[6] === zecca))
})

test('from 1500 passers-by walk the streets of every area, busier towards the hubs and never in the Arsenale', () => {
  const areas = new PolygonIndex()
  for (const { area, rings } of areaPolygons(cityAreas)) areas.add(rings, area)
  const arsenale = new PolygonIndex()
  const precinct = JSON.parse(readFileSync(new URL('../research/data/district-work/castello-arsenale-precinct.json', import.meta.url), 'utf8')).precinct.geometry
  for (const polygon of precinct.type === 'Polygon' ? [precinct.coordinates] : precinct.coordinates) arsenale.add(polygon.map(ring => ring.map(toLocal)))
  for (const id of cityEditions) {
    const data = record(id)
    const rule = data.rules.ways
    assert.deepEqual(rule.closed, ['castello-arsenale-precinct'], id)
    const reach = figureReach(data.activities.pedestrian.form)
    // The distance from a point to the way that placed a passer-by, and the side of it they are on.
    const ground = wayGround(rule)
    const lineOf = new Map(ground.anchors.map(anchor => [anchor.id, ground.lines[anchor.line]]))
    const toWay = (x, y, line) => line.slice(1).reduce((best, b, k) => {
      const a = line[k], distance = segmentDistance([x, y], a, b)
      return distance < best.distance ? { distance, side: Math.sign((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) } : best
    }, { distance: Infinity, side: 0 })
    const passers = shipped(id).people.filter(row => row[5] === 'ways').map(personPlacement)
    assert.ok(passers.length >= 7000, `${id}: ${passers.length} passers-by`)
    const perArea = new Map(), sides = new Map()
    for (const { coordinate, bearing, walkM, anchor, id: person } of passers) {
      const [x, y] = toLocal(coordinate)
      const line = lineOf.get(anchor)
      // Every quarter metre of the walk, as the bake checks it, keeps to the way that placed the passer-by and to the
      // areas, and the whole figure keeps out of the Arsenale.
      for (let d = 0; d <= Math.abs(walkM); d += 0.25) {
        const along = Math.sign(walkM) * d, angle = bearing * Math.PI / 180
        const [px, py] = [x + along * Math.sin(angle), y + along * Math.cos(angle)]
        assert.ok(toWay(px, py, line).distance <= wayTolerance(rule) + 0.01, `${person} leaves its way ${d} m into its walk`)
        assert.ok(areas.at(px, py), `${person} leaves the city areas ${d} m into its walk`)
        for (let k = 0; k <= 12; k++) {
          const r = k ? reach + clearanceM : 0
          assert.ok(!arsenale.at(px + r * Math.cos(k * Math.PI / 6), py + r * Math.sin(k * Math.PI / 6)), `${person} reaches into the Arsenale`)
        }
      }
      perArea.set(areas.at(x, y), (perArea.get(areas.at(x, y)) ?? 0) + 1)
      const { side } = toWay(x, y, line)
      sides.set(side, (sides.get(side) ?? 0) + 1)
    }
    for (const area of cityAreas) assert.ok(perArea.get(area) >= 200, `${id} ${area}: ${perArea.get(area)} passers-by`)
    // Passers-by use both sides of a way, each walking there and back in their lane.
    assert.ok(sides.get(1) > passers.length / 4 && sides.get(-1) > passers.length / 4, `${id}: sides ${JSON.stringify([...sides])}`)
    // Streets walk longer stretches than the six metres of a site, within the rule's limit. The crowds of the busiest
    // editions shorten many walks, so a fifth is the floor.
    const walks = passers.map(({ walkM }) => Math.abs(walkM))
    const longer = walks.filter(walk => walk > 6).length
    assert.ok(longer > passers.length / 5, `${id}: ${longer} of ${passers.length} walk more than 6 m`)
    assert.ok(walks.every(walk => walk <= rule.maxWalkM), id)
    // People per point of street within 300 m of a hub, against those more than 1.5 km from both.
    const distance = (coordinate, hub) => Math.hypot(...toLocal(coordinate).map((value, k) => value - toLocal(hub.coordinate)[k]))
    const zone = coordinate => rule.hubs.some(hub => distance(coordinate, hub) < 300) ? 'near'
      : rule.hubs.every(hub => distance(coordinate, hub) > 1500) ? 'far' : ''
    const anchors = new Map(wayAnchors(rule).map(anchor => [anchor.id, zone(anchor.coordinate)]))
    const density = name => passers.filter(({ anchor }) => anchors.get(anchor) === name).length /
      [...anchors.values()].filter(value => value === name).length
    assert.ok(density('near') > 1.5 * density('far'), `${id}: ${density('near')} near the hubs, ${density('far')} far`)
  }
})

test('the medieval streets keep their passers-by off the marsh', () => {
  for (const id of ['c1200', 'c1346']) {
    const data = record(id)
    const { marsh } = groundContext(id, data)
    const reach = figureReach(data.activities.pedestrian.form)
    const passers = shipped(id).people.filter(row => row[5] === 'ways').map(personPlacement)
    assert.ok(passers.length > 1000, id)
    for (const { coordinate, bearing, walkM, id: person } of passers) {
      const [x, y] = toLocal(coordinate)
      for (let d = 0; d <= Math.abs(walkM); d += 0.25) {
        const along = Math.sign(walkM) * d, angle = bearing * Math.PI / 180
        const [px, py] = [x + along * Math.sin(angle), y + along * Math.cos(angle)]
        for (let k = 0; k <= 12; k++) {
          const r = k ? reach + clearanceM : 0
          assert.ok(!marsh(px + r * Math.cos(k * Math.PI / 6), py + r * Math.sin(k * Math.PI / 6)), `${person} stands or walks on marsh`)
        }
      }
    }
  }
})

test('the placement repeats exactly', () => {
  for (const id of editions.slice(0, 2)) {
    const data = record(id)
    const once = shippedPeople(placePeople(data, groundContext(id, data)).people)
    assert.deepEqual(once, shipped(id).people, id)
  }
})

test('a figure stands its recorded height, a kneeling one lower, and no part reaches beyond its reach', () => {
  for (const pose of Object.keys(poses)) {
    const form = { pose, heightM: 1.66, dress: 'hose', hat: true, colours: { skin: '#b98463', hair: '#3a2b20', top: '#7d4b33', bottom: '#4c4a5a' } }
    const geometry = figureGeometry(/** @type {any} */ (form))
    geometry.computeBoundingBox()
    const { min, max } = geometry.boundingBox
    assert.ok(min.z >= -0.01, pose)
    // An upright figure reaches its height and a herder's staff a little above it; a bending one is lower, and a kneeling
    // one well below, its head dropping with its body.
    if (['stand', 'yoke', 'basket'].includes(pose)) assert.ok(Math.abs(max.z - 1.66) < 0.03, `${pose}: ${max.z}`)
    else if (pose === 'kneel') assert.ok(max.z < 1.66 * 0.85, `${pose}: ${max.z}`)
    else assert.ok(max.z <= 1.66 * 1.05, `${pose}: ${max.z}`)
    // The reach the bake keeps clear covers every vertex of the figure and its load.
    const positions = geometry.getAttribute('position').array
    for (let i = 0; i < positions.length; i += 3) {
      assert.ok(Math.hypot(positions[i], positions[i + 1]) <= figureReach(/** @type {any} */ (form)) + 1e-6, pose)
    }
  }
})

test('each work stroke and both sides of a stride fit inside the ground cleared for the figure', () => {
  for (const id of editions) for (const { form } of Object.values(record(id).activities)) {
    const geometry = figureGeometry(form, true)
    const rest = geometry.attributes.position.array
    const motion = geometry.morphAttributes.position[0].array
    const reach = figureReach(form)
    assert.equal(motion.length, rest.length)
    assert.notDeepEqual(motion, rest, form.pose)
    for (const sign of walkingPoseTypes.includes(form.pose) ? [1, -1] : [1]) {
      const at = i => rest[i] + sign * (motion[i] - rest[i])
      for (let i = 0; i < rest.length; i += 3) {
        assert.ok(Math.hypot(at(i), at(i + 1)) <= reach, form.pose)
        assert.ok(at(i + 2) >= -0.01, form.pose)
      }
    }
  }
})

test('walkers face along the route, turn at its ends and stay inside the checked distance', () => {
  for (const cart of [true, false]) for (const walk of [-2, 6]) {
    let min = Infinity, max = -Infinity
    for (let t = 0; t < 20; t += 0.05) {
      const { distance, turn, stride } = walkingPose(walk, t, cart)
      min = Math.min(min, distance)
      max = Math.max(max, distance)
      const next = walkingPose(walk, t + 0.01, cart).distance
      if (next !== distance) assert.ok((next - distance) * Math.cos(turn) > 0)
      else assert.ok(Math.abs(stride) < 1e-6)
    }
    assert.ok(min === Math.min(0, walk) && max === Math.max(0, walk))
  }
})

test('a walking porter stays pickable, reuses ground readings and only asks for frames in view', t => {
  const media = Object.assign(new EventTarget(), { matches: false })
  globalThis.matchMedia = () => media
  globalThis.document = Object.assign(new EventTarget(), { hidden: false })
  t.after(() => {
    delete globalThis.matchMedia
    delete globalThis.document
  })
  t.mock.timers.enable({ apis: ['setTimeout'] })
  let now = 0, frames = 0, readings = 0, x = 100, zoom = 18
  t.mock.method(performance, 'now', () => now)
  const baked = shipped('421')
  const [row] = baked.people
  const [lng, lat] = row.slice(2, 4)
  let center = { lng, lat }
  const origin = maplibregl.MercatorCoordinate.fromLngLat([lng, lat])
  const scene = new Scene()
  const events = new Map()
  const map = {
    getCenter: () => center, getZoom: () => zoom, getPixelRatio: () => 1, project: () => ({ x, y: 100 }),
    getCanvas: () => ({ clientWidth: 300, clientHeight: 200 }),
    on: (event, handler) => events.set(event, handler), off: event => events.delete(event),
    triggerRepaint: () => frames++,
  }
  const remove = mountPeople(map, scene, baked, origin, origin.meterInMercatorCoordinateUnits(), {
    settlement: true, ground: () => { readings++; return 2 },
  })
  const mesh = scene.children[0]
  const position = () => new Vector3().setFromMatrixPosition(mesh.getMatrixAt(0, new Matrix4()))
  const start = position()
  const samples = readings
  frames = 0
  t.mock.timers.tick(200)
  assert.equal(frames, 0, 'wait for the map to settle')
  events.get('idle')()
  t.mock.timers.tick(100)
  assert.equal(frames, 1)
  now += 100
  scene.onBeforeRender()
  const moved = position()
  assert.ok(moved.distanceTo(start) > 0.05)
  assert.equal(moved.z, 2)
  assert.equal(readings, samples)
  const ray = new Raycaster(moved.clone().setZ(5), new Vector3(0, 0, -1))
  const [hit] = ray.intersectObject(mesh)
  assert.equal(mesh.userData.people[hit.instanceId].id, row[0])
  // A side view of the forward shin misses both legs of the resting pose.
  const matrix = mesh.getMatrixAt(0, new Matrix4())
  const shin = new Raycaster(new Vector3(2, 0.16, 0.13).applyMatrix4(matrix),
    new Vector3(-1, 0, 0).transformDirection(matrix))
  assert.equal(shin.intersectObject(mesh)[0]?.instanceId, 0)
  zoom = 16.49
  events.get('move')()
  const dots = /** @type {import('three').Points} */ (scene.getObjectByName('people/dots'))
  const point = new Vector3().fromBufferAttribute(dots.geometry.getAttribute('position'), 0)
  assert.ok(point.setZ(moved.z).distanceTo(moved) < 0.001, 'the dot stays on the current step')
  zoom = 16.5
  events.get('move')()
  assert.equal(mesh.userData.people[ray.intersectObject(mesh)[0].instanceId].id, row[0])

  // Pan east until this porter becomes a dot, while the others still animate as figures.
  const east = metres => new maplibregl.MercatorCoordinate(origin.x + metres * origin.meterInMercatorCoordinateUnits(), origin.y).toLngLat()
  center = east(601)
  events.get('move')()
  assert.ok(dots.visible && mesh.count > 0)
  events.get('idle')()
  now += 150
  scene.onBeforeRender()
  point.fromBufferAttribute(dots.geometry.getAttribute('position'), 0).setZ(moved.z)
  assert.ok(point.distanceTo(moved) > 0.05, 'the dot moves with the nearby figures')
  center = east(599)
  events.get('move')()
  assert.equal(mesh.userData.people[0].id, row[0])
  assert.ok(point.distanceTo(position()) < 0.001, 'the figure keeps the step across the 600 m boundary')
  events.get('idle')()
  for (let i = 0; i < 8; i++) {
    t.mock.timers.tick(100)
    now += 110
    events.get('idle')()
  }
  frames = 0
  t.mock.timers.tick(300)
  assert.equal(frames, 0, 'stop redrawing a slow view')
  events.get('move')()
  events.get('idle')()
  t.mock.timers.tick(100)
  assert.equal(frames, 1, 'try again in a new view')
  x = -500
  events.get('move')()
  events.get('idle')()
  t.mock.timers.tick(300)
  assert.equal(frames, 1, 'no repaint offscreen')
  media.matches = true
  media.dispatchEvent(new Event('change'))
  assert.deepEqual(position().toArray(), [0, 0, 2])
  events.get('idle')()
  frames = 0
  t.mock.timers.tick(300)
  assert.equal(frames, 0)
  remove()
  assert.equal(events.size, 0)
})

test('every graded attribute but the roof names the sources its reasoning rests on', () => {
  for (const id of editions) {
    const data = record(id)
    for (const [key, rule] of Object.entries(data.rules)) assert.ok(rule.position.sourceIds.length, `${id} ${key} position`)
    for (const figure of data.figures) assert.ok(figure.position.sourceIds.length, `${id} ${figure.id} position`)
    for (const [key, activity] of Object.entries(data.activities)) {
      for (const attribute of ['footprint', 'height', 'appearance', 'date']) {
        assert.ok(activity.grades[attribute].sourceIds.length, `${id} ${key} ${attribute}`)
      }
    }
  }
})

test('people show at every zoom, with dots beyond the detailed figures and no duplicates', () => {
  const baked = shipped('c540')
  const [first] = baked.people.map(personPlacement)
  const origin = maplibregl.MercatorCoordinate.fromLngLat([12.335, 45.435])
  const scale = origin.meterInMercatorCoordinateUnits()
  const handlers = new Map()
  let zoom = 9
  const map = {
    getCenter: () => ({ lng: first.coordinate[0], lat: first.coordinate[1] }),
    getZoom: () => zoom, getPixelRatio: () => 2,
    on: (event, handler) => handlers.set(event, handler),
    off: event => handlers.delete(event),
    triggerRepaint: () => {},
  }
  const scene = new Scene()
  const remove = mountPeople(/** @type {any} */ (map), scene, baked, origin, scale, { settlement: true })
  const dots = /** @type {import('three').Points} */ (scene.getObjectByName('people/dots'))
  assert.ok(dots?.isPoints)
  const figures = scene.children.filter(child => child !== dots)
  const detailed = () => figures.reduce((sum, mesh) => sum + /** @type {any} */ (mesh).count, 0)
  const total = () => detailed() + (dots.visible ? dots.geometry.drawRange.count : 0)
  for (zoom = 9; zoom <= 18; zoom += 0.25) {
    handlers.get('move')()
    assert.equal(total(), baked.people.length, 'zoom ' + zoom)
    assert.equal(detailed() > 0, zoom >= 16.5)
    assert.ok(dots.visible, 'other islands still have dots')
  }
  assert.equal(figures.find(child => child.userData.people.length).userData.people[0].attributes.roof.grade, 'N')
  showPeople(false)
  assert.equal(peopleShown(), false)
  assert.equal(total(), 0)
  zoom = 11
  handlers.get('move')()
  assert.equal(total(), 0)
  showPeople(true)
  assert.equal(total(), baked.people.length)
  remove()
  assert.equal(scene.children.length, 0)

  // The market and San Nicolò remain when the conjectural plots and Torcello landing are hidden.
  const settlement = shipped('c1100')
  const clear = mountPeople(/** @type {any} */ (map), scene, settlement, origin, scale, { settlement: false, grade: 'position' })
  const market = /** @type {import('three').Points} */ (scene.getObjectByName('people/dots'))
  assert.equal(market.geometry.drawRange.count, settlement.stats['rialto-market'].placed + settlement.stats.marketgoers.placed +
    settlement.stats['island-nicolo'].placed)
  assert.ok(market.geometry.getAttribute('color').getX(0) > 0, 'inspection dots use grade colours')
  clear()
  assert.equal(scene.children.length, 0)
})

test('a link keeps the people switched off, and a link without it draws them', () => {
  const eras = [{ id: '1500', mode: 'print', label: '1500', title: '' }]
  const places = [{ id: 'ponte-di-rialto', coordinate: [12.33593, 45.43804], name: 'Rialto' }]
  const on = readState('?era=1500&view=3d&place=ponte-di-rialto', eras, places)
  assert.equal(on.people, true)
  assert.equal(stateURL(on, 'https://example.org/').searchParams.has('people'), false)
  const off = readState('?era=1500&view=3d&place=ponte-di-rialto&people=hidden', eras, places)
  assert.equal(off.people, false)
  assert.equal(stateURL(off, 'https://example.org/').searchParams.get('people'), 'hidden')
})
