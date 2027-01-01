// The people at work of each edition: the records in research/data/people/, the placements scripts/people.mjs ships in
// public/city/people/, the figures, the reader card, the switch and the link that keeps it.
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import maplibregl from 'maplibre-gl'
import { Matrix4, Raycaster, Scene, Vector3 } from 'three'
import {
  cityTarget, editionYear, groundContext, inCity, inEditionCity, peopleEditions, peopleOutputPath, placePeople,
  readPeopleRecord as record, settlementEditions, shippedPeople,
} from '../scripts/people.mjs'
import { editionInputs } from '../scripts/early-settlement.mjs'
import { toLocal } from '../scripts/boats.mjs'
import { figureGeometry, figureReach, poses, walkingPoseTypes } from '../src/figure-forms.js'
import { personCard, personEvidence, personGrade, personPlacement } from '../src/people-evidence.js'
import { mountPeople, walkingPose } from '../src/people.js'
import { hasPeople, peopleEditionIds, peopleShown, showPeople } from '../src/people-switch.js'
import { readState, stateURL } from '../src/state.js'

globalThis.location ??= new URL('https://example.org')

const recorded = readdirSync(new URL('../research/data/people/', import.meta.url)).map(name => name.replace(/\.json$/, ''))
const editions = peopleEditions.filter(id => recorded.includes(id))
const shipped = id => JSON.parse(readFileSync(peopleOutputPath(id), 'utf8'))
const settlementFeatures = id => JSON.parse(readFileSync(new URL(`../research/data/early-settlement-${id}.geojson`, import.meta.url), 'utf8'))
  .features.map(({ properties }) => properties)
const rialtoGroups = features => features.filter(({ kind, area }) => kind === 'block-group' && area === 'rivoalto')

test('only early settlement gardeners carry the narrow hoe', () => {
  for (const id of editions) {
    const { activities } = shipped(id).record
    if (activities.gardener) assert.equal(activities.gardener.form.hoeWidthM, 0.12, id)
    if (activities['island-carrier']) assert.equal(activities['island-carrier'].form.hoeWidthM, undefined, id)
    if (activities['island-grower']) assert.equal(activities['island-grower'].form.hoeWidthM, undefined, id)
  }
})

test('the dress comparisons belong only to the dated garden and bale scenes', () => {
  for (const [era, action, grade, source] of [['c840', 'basket', 'D', 'Clm 210'], ['c1000', 'rest', 'C', 'Vat.gr.1613']]) {
    const { people, record } = shipped(era)
    const scene = record.encounters.find(group => group.action === action)
    const ids = new Set(scene.actors.map(actor => actor.id))
    for (const id of ids) {
      const actor = personEvidence(record, personPlacement(people.find(row => row[0] === id)))
      assert.equal(personGrade(actor, 'appearance'), grade)
      for (const locale of ['en', 'it']) assert.ok(personCard(era, { person: actor }, locale).includes(source))
      const other = people.find(row => row[1] === actor.activity && !ids.has(row[0]))
      const neighbour = personEvidence(record, personPlacement(other))
      assert.equal(personGrade(neighbour, 'appearance'), 'D')
      assert.ok(!neighbour.sources.some(s => s.title.en.includes(source)))
    }
  }
})
// The working number of Rialto households, from the settlement's research inputs and not from the crowd's own reading: the
// archipelago's recorded value, or the sum of its nuclei where the edition says so.
const workingHouseholds = id => {
  const { fromNuclei, value } = editionInputs(id).data.parameters[id].archipelagoHouseholds
  return fromNuclei ? rialtoGroups(settlementFeatures(id)).reduce((sum, group) => sum + group.households_target, 0) : value
}
// Whether a shipped person counts in the historic city. In a settlement edition the people of a Rialto nucleus's houses,
// gardens and pens count wherever they stand, since the modern outline cuts Olivolo. Everyone else counts by the outline.
const cityCounter = id => {
  const rialto = new Set()
  if (settlementEditions.includes(id)) {
    const features = settlementFeatures(id)
    const groups = new Set(rialtoGroups(features).map(group => group.id))
    for (const { kind, id: anchor, block_id: group } of features) {
      if (['roof-unit', 'open-plot'].includes(kind) && groups.has(group)) rialto.add(anchor)
    }
  }
  return (anchor, x, y) => rialto.has(anchor) || inCity(x, y)
}
// The porters of c. 1100 from west to east, starting with one who walks 6 m, so panning east leaves that one behind first.
const walkingPorters = () => {
  const baked = shipped('c1100')
  const porters = baked.people.filter(row => row[1] === 'porter').sort((a, b) => a[2] - b[2])
  return { ...baked, people: porters.slice(porters.findIndex(row => row[8] === 6)) }
}
const bilingual = value => typeof value?.en === 'string' && value.en.length > 3 && typeof value?.it === 'string' && value.it.length > 3

test('all editions have a people record and only those with figures offer the switch', () => {
  assert.deepEqual([...peopleEditionIds].sort(), [...peopleEditions].sort())
  assert.deepEqual([...recorded].sort(), [...peopleEditionIds].sort(), 'every edition with people has a record')
  for (const id of recorded) assert.equal(hasPeople(id), shipped(id).people.length > 0, id)
  assert.equal(hasPeople('c1500'), false)
  assert.deepEqual(peopleEditionIds.filter(id => !hasPeople(id)), ['421', 'c540'])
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
  // Today draws 13,000, and every other edition in proportion to its residents, but for the seven settlement editions.
  assert.equal(cityTarget('today'), 13000)
  assert.deepEqual(settlementEditions, ['c700', 'c840', 'c1000', 'c1050', 'c1100', 'c1120', 'c1160'])
  for (const id of peopleEditions.filter(id => !settlementEditions.includes(id))) {
    assert.ok(Math.abs(cityTarget(id) - 13000 * table.editions[id].population / table.editions.today.population) <= 0.5, id)
  }
})

test('c. 700 to c. 1160 draw the working Rialto households at five people each, sampled at today’s rate', () => {
  const { editions: { today } } = JSON.parse(readFileSync(new URL('../research/data/city-population.json', import.meta.url), 'utf8'))
  for (const id of settlementEditions) {
    const households = workingHouseholds(id)
    assert.ok(Number.isInteger(households) && households > 0, id)
    assert.equal(cityTarget(id), Math.round(households * 5 * 13000 / today.population), `${id}: ${households} households`)
  }
})

test('Olivolo counts whole in the settlement editions only, and every other edition keeps the modern outline', () => {
  const beyond = groundContext('c1160', record('c1160')).houses.filter(({ id, x, y }) => id.startsWith('c1160-olivolo-') && !inCity(x, y))
  assert.ok(beyond.length, 'the modern outline cuts Olivolo')
  for (const { id, x, y } of beyond) {
    assert.equal(inEditionCity('c1160', id, x, y), true, id)
    for (const other of peopleEditions.filter(edition => !settlementEditions.includes(edition))) {
      assert.equal(inEditionCity(other, id, x, y), false, `${other} ${id}`)
    }
  }
})

test('each edition draws its share of the city’s residents, and the medieval and later markets have walkers', () => {
  for (const id of editions) {
    const { people, city } = shipped(id)
    assert.equal(city.target, cityTarget(id), id + ': the shipped target is stale, run node scripts/people.mjs ' + id)
    const counts = cityCounter(id)
    const inside = people.filter(row => counts(row[6], ...toLocal([row[2], row[3]]))).length
    assert.equal(inside, city.placed, id)
    // The bake aims above the target and leaves out the surplus, so the city holds its target exactly; Today holds 13,000.
    assert.equal(inside, city.target, `${id}: ${inside} people in the city against ${city.target}`)
    if (id === 'today') assert.equal(inside, 13000)
    // A passer-by who starts in the city walks in it: the middle and the end of every walk stay in the city.
    const { record: data } = shipped(id)
    for (const row of people.filter(row => data.rules[row[5]]?.crowd && row[8] && counts(row[6], ...toLocal([row[2], row[3]])))) {
      const [x, y] = toLocal([row[2], row[3]]), angle = row[4] * Math.PI / 180
      for (const share of [0.5, 1]) {
        assert.ok(counts(row[6], x + share * row[8] * Math.sin(angle), y + share * row[8] * Math.cos(angle)), `${row[0]} walks out of the city`)
      }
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
      if (figure.name) assert.ok(bilingual(figure.name), figure.id)
      assert.ok(['A', 'B', 'C'].includes(figure.position.grade) && bilingual(figure.position.reason), figure.id)
      for (const source of figure.position.sourceIds) cited.add(source)
    }
    for (const { action, description, footprint, appearance } of data.encounters ?? []) {
      if (description) assert.ok(bilingual(description), action)
      if (footprint) assert.equal(footprint.grade, 'C', action)
      if (appearance) assert.ok(['C', 'D'].includes(appearance.grade), action)
      for (const detail of [footprint, appearance].filter(Boolean)) {
        assert.ok(bilingual(detail.reason) && detail.sourceIds.length, action)
        for (const source of detail.sourceIds) cited.add(source)
      }
    }
    for (const source of cited) {
      assert.ok(data.sources[source], `${id}: source ${source} is not listed`)
      assert.ok(bilingual(data.sources[source].title) && /^https?:\/\//.test(data.sources[source].url), source)
    }
    assert.deepEqual(Object.keys(data.sources).sort(), [...cited].sort(), `${id}: list exactly the sources cited`)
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
        const source = rule === 'figure' ? data.figures.find(figure => figure.id === row[0]) : data.rules[rule]
        const placement = locale === 'it' ? 'Posizione congetturale' : 'Conjectural placement'
        assert.equal(card.includes(`<strong>${placement}</strong>`), Boolean(source?.conjectural), `${id} ${rule}`)
      }
    }
  })
}

test('no one is drawn in 421 or c. 540, when no source places work securely enough', () => {
  for (const id of ['421', 'c540']) {
    assert.deepEqual(shipped(id).people, [], id)
    assert.deepEqual(shipped(id).stats, {}, id)
  }
})

test('an edition with no one at work mounts, moves and clears without an error', () => {
  const handlers = new Map()
  const map = {
    getCenter: () => ({ lng: 12.4, lat: 45.5 }), getZoom: () => 17, getPixelRatio: () => 1,
    on: (event, handler) => handlers.set(event, handler), off: event => handlers.delete(event), triggerRepaint: () => {},
  }
  const scene = new Scene()
  const origin = maplibregl.MercatorCoordinate.fromLngLat([12.4, 45.5])
  const remove = mountPeople(/** @type {any} */ (map), scene, shipped('421'), origin, origin.meterInMercatorCoordinateUnits(), { settlement: true })
  handlers.get('move')?.()
  assert.ok(scene.children.every(child => !child.visible), 'nothing is drawn')
  remove()
  assert.equal(scene.children.length, 0)
})

test('the Royal Gardens are closed to public foot traffic in 1846', () => {
  const { open } = groundContext('1846', record('1846'))
  assert.equal(open(...toLocal([12.338833, 45.4330338]), 0.4), false)
  const zecca = 'san-marco-ponte-de-la-zecca-o-de-la-pescaria'
  assert.ok(!shipped('1846').people.some(row => row[6] === zecca))
  assert.ok(shipped('c1863').people.some(row => row[6] === zecca))
})

test('the placement repeats exactly', () => {
  for (const id of editions.slice(0, 3)) {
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
  const baked = walkingPorters()
  const [row] = baked.people
  // The bearing sets where in the stride the walk starts. This one has the legs apart when the shin is picked below.
  row[4] = 115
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
  // The porter's figure slot: the first figure placed, and a new slot each time it comes back from a dot.
  const slot = () => mesh.userData.people.findIndex(({ id }) => id === row[0])
  const position = () => new Vector3().setFromMatrixPosition(mesh.getMatrixAt(slot(), new Matrix4()))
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
  const matrix = mesh.getMatrixAt(slot(), new Matrix4())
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
  assert.ok(slot() >= 0, 'the porter is a figure again')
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

for (const edge of [undefined, 5]) test(`a walker who pans into view after the clock moved takes its current step, and keeps it as a dot${edge ? `, its anchor ${edge} m outside the view` : ''}`, t => {
  const media = Object.assign(new EventTarget(), { matches: false })
  globalThis.matchMedia = () => media
  globalThis.document = Object.assign(new EventTarget(), { hidden: false })
  t.after(() => {
    delete globalThis.matchMedia
    delete globalThis.document
  })
  t.mock.timers.enable({ apis: ['setTimeout'] })
  let now = 0, away = false
  t.mock.method(performance, 'now', () => now)
  const baked = walkingPorters()
  const [row] = baked.people
  const [lng, lat] = row.slice(2, 4)
  const origin = maplibregl.MercatorCoordinate.fromLngLat([lng, lat])
  const east = metres => new maplibregl.MercatorCoordinate(origin.x + metres * origin.meterInMercatorCoordinateUnits(), origin.y).toLngLat()
  let center = east(0)
  const scene = new Scene()
  const events = new Map()
  // The porter alone can leave the view; everyone else stays in it and keeps the clock running. With an edge, the view's
  // bounds stop that many metres east of the porter's anchor, though its walk reaches into them.
  const edgeLng = edge && east(edge).lng
  const map = {
    getCenter: () => center, getZoom: () => 18, getPixelRatio: () => 1,
    ...edge ? { getBounds: () => ({ toArray: () => [[edgeLng, lat - 0.01], [lng + 0.01, lat + 0.01]] }) } : {},
    project: ([x, y]) => ({ x: away && x === lng && y === lat ? -500 : 100, y: 100 }),
    getCanvas: () => ({ clientWidth: 300, clientHeight: 200 }),
    on: (event, handler) => events.set(event, handler), off: event => events.delete(event),
    triggerRepaint: () => {},
  }
  const remove = mountPeople(/** @type {any} */ (map), scene, baked, origin, origin.meterInMercatorCoordinateUnits(), { settlement: true, ground: () => 2 })
  const mesh = /** @type {import('three').InstancedMesh} */ (scene.children[0])
  const slot = () => mesh.userData.people.findIndex(({ id }) => id === row[0])
  const position = () => new Vector3().setFromMatrixPosition(mesh.getMatrixAt(slot(), new Matrix4()))
  const frame = () => {
    events.get('idle')()
    t.mock.timers.tick(100)
    now += 150
    scene.onBeforeRender()
  }
  frame()
  // The porter leaves the view while the others walk on.
  away = true
  center = east(1)
  events.get('move')()
  for (let i = 0; i < 4; i++) frame()
  // It pans back into view, still a figure, then on past 600 m into a dot: the dot takes the figure's step.
  away = false
  center = east(2)
  events.get('move')()
  const figure = position()
  center = east(601)
  events.get('move')()
  const dots = /** @type {import('three').Points} */ (scene.getObjectByName('people/dots'))
  const dot = new Vector3().fromBufferAttribute(dots.geometry.getAttribute('position'), 0).setZ(figure.z)
  assert.ok(dot.distanceTo(figure) < 0.001, `the dot jumps ${dot.distanceTo(figure).toFixed(2)} from the figure`)
  remove()
})

test('a walking dot out of view rests while the map is still, and is on its step by the time it can be seen', t => {
  const media = Object.assign(new EventTarget(), { matches: false })
  const page = Object.assign(new EventTarget(), { hidden: false })
  globalThis.matchMedia = () => media
  globalThis.document = page
  t.after(() => {
    delete globalThis.matchMedia
    delete globalThis.document
  })
  t.mock.timers.enable({ apis: ['setTimeout'] })
  let now = 0
  t.mock.method(performance, 'now', () => now)
  const baked = walkingPorters()
  // A crowd of walkers from west to east, 10 m apart in no order, so that figures, dots in view and dots out of view all occur.
  const row = baked.people[0]
  const [lng, lat] = row.slice(2, 4)
  const origin = maplibregl.MercatorCoordinate.fromLngLat([lng, lat])
  const metre = origin.meterInMercatorCoordinateUnits()
  const east = metres => new maplibregl.MercatorCoordinate(origin.x + metres * metre, origin.y).toLngLat()
  const place = i => (i * 53) % 200 * 10
  const people = Array.from({ length: 200 }, (_, i) => [`walker-${i}`, row[1], east(place(i)).lng, lat, (i * 37) % 360, ...row.slice(5)])
  // The first 50 share one batch and the walking cycle. Each of the others is alone in a work scene, which moves them by its
  // own steps. So everyone's dot slot is their place in the list.
  const action = i => i < 50 ? 'walk' : ['queue', 'collect', 'carry-stone'][i % 3]
  const record = { ...baked.record, encounters: people.slice(50).map(([id], i) => ({ action: action(i + 50), actors: [{ id }] })) }
  // The view: its centre, zoom and reach to each side of the centre, in metres east of the first walker.
  let centre = 0, zoom = 18, reach = 700
  /** @param {boolean} bounded Without bounds every walker counts as in view, and so keeps step all the time. */
  const mount = bounded => {
    const events = new Map(), scene = new Scene()
    const map = {
      getCenter: () => east(centre), getZoom: () => zoom, getPixelRatio: () => 1, project: () => ({ x: 100, y: 100 }),
      ...bounded ? { getBounds: () => ({ toArray: () => [[east(centre - reach).lng, lat - 0.01], [east(centre + reach).lng, lat + 0.01]] }) } : {},
      getCanvas: () => ({ clientWidth: 300, clientHeight: 200 }),
      on: (event, handler) => events.set(event, handler), off: event => events.delete(event), triggerRepaint: () => {},
    }
    const remove = mountPeople(/** @type {any} */ (map), scene, { record, people }, origin, metre, { settlement: true })
    const { position, shown } = /** @type {import('three').Points} */ (scene.getObjectByName('people/dots')).geometry.attributes
    return { events, scene, remove, dot: i => shown.array[i] ? [...position.array.slice(3 * i, 3 * i + 3)] : undefined }
  }
  const crowd = mount(true), reference = mount(false)
  const both = [crowd, reference]
  const move = () => both.forEach(({ events }) => events.get('move')())
  const walk = () => {
    for (const { events } of both) events.get('idle')()
    for (let i = 0; i < 12; i++) {
      now += 130
      for (const { scene } of both) scene.onBeforeRender()
    }
  }
  const inView = i => Math.abs(place(i) - centre) <= reach
  const inStep = change => {
    let dots = 0
    for (let i = 0; i < people.length; i++) {
      if (!inView(i)) continue
      assert.deepEqual(crowd.dot(i), reference.dot(i), `walker ${i} after ${change}`)
      if (crowd.dot(i)) dots++
    }
    assert.ok(dots > 0, `dots in view after ${change}`)
  }
  // A passer-by, a customer in a queue and a stone carrier, as dots in view and then out of view.
  const find = (kind, from, to) => people.findIndex((_, i) => action(i) === kind && place(i) > from && place(i) < to)
  const seen = ['walk', 'queue', 'carry-stone'].map(kind => find(kind, 600, 700))
  const unseen = ['walk', 'queue', 'carry-stone'].map(kind => find(kind, 1000, 2000))
  const before = [...seen, ...unseen].map(crowd.dot)
  walk()
  inStep('walking in place')
  seen.forEach((i, n) => assert.notDeepEqual(crowd.dot(i), before[n], `dot ${i} in view walks on`))
  unseen.forEach((i, n) => {
    assert.deepEqual(crowd.dot(i), before[n + 3], `dot ${i} out of view rests`)
    assert.notDeepEqual(reference.dot(i), before[n + 3])
  })

  /** @type {[string, () => void][]} */
  const changes = [
    ['a pan', () => { centre = 900; move() }],
    ['a turn or a resize about the same centre', () => { reach = 1000; move() }],
    ['a zoom out to dots alone', () => { zoom = 16; reach = 800; move() }],
    ['a pan among dots alone', () => { centre = 300; move() }],
    ['a zoom back in', () => { zoom = 18; reach = 700; move() }],
    ['people off and on', () => { showPeople(false); showPeople(true) }],
    ['a pan while people are off', () => { showPeople(false); centre = 1200; move(); showPeople(true) }],
    ['the tab coming back', () => {
      page.hidden = true
      page.dispatchEvent(new Event('visibilitychange'))
      page.hidden = false
      page.dispatchEvent(new Event('visibilitychange'))
    }],
    ['reduced motion', () => { media.matches = true; media.dispatchEvent(new Event('change')) }],
    ['motion again', () => { media.matches = false; media.dispatchEvent(new Event('change')) }],
    ['a pan after motion again', () => { centre = 0; move() }],
  ]
  for (const [name, change] of changes) {
    change()
    inStep(name)
    walk()
    inStep('walking after ' + name)
  }
  for (const { remove } of both) remove()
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
  const baked = shipped('c700')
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
  // Each person keeps a dot slot, drawn only while they are not a figure.
  const shown = points => points.geometry.getAttribute('shown').array.reduce((sum, value) => sum + value, 0)
  const total = () => detailed() + (dots.visible ? shown(dots) : 0)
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
  assert.equal(shown(market), settlement.stats['rialto-market'].placed + settlement.stats.marketgoers.placed +
    settlement.stats['island-nicolo'].placed)
  assert.ok(market.geometry.getAttribute('color').getX(0) > 0, 'inspection dots use grade colours')
  clear()
  assert.equal(scene.children.length, 0)
})

for (const id of settlementEditions) {
  test(`${id}: everyone shipped is drawn once, and hiding the settlement leaves only the people of dated sites`, () => {
    const baked = shipped(id)
    const [first] = baked.people.map(personPlacement)
    const origin = maplibregl.MercatorCoordinate.fromLngLat([12.335, 45.435])
    const drawn = (zoom, settlement) => {
      const map = {
        getCenter: () => ({ lng: first.coordinate[0], lat: first.coordinate[1] }), getZoom: () => zoom, getPixelRatio: () => 1,
        on: () => {}, off: () => {}, triggerRepaint: () => {},
      }
      const scene = new Scene()
      const remove = mountPeople(/** @type {any} */ (map), scene, baked, origin, origin.meterInMercatorCoordinateUnits(), { settlement })
      const dots = /** @type {import('three').Points | undefined} */ (scene.getObjectByName('people/dots'))
      const figures = scene.children.filter(child => child !== dots && child.visible)
        .reduce((sum, mesh) => sum + /** @type {any} */ (mesh).count, 0)
      const shown = dots?.visible ? dots.geometry.getAttribute('shown').array.reduce((sum, value) => sum + value, 0) : 0
      remove()
      return figures + shown
    }
    const dated = baked.people.filter(row => {
      const rule = baked.record.rules[row[5]]
      return rule?.anchors === 'sites' && !rule.conjectural
    }).length
    for (const zoom of [11, 18]) {
      assert.equal(drawn(zoom, true), baked.people.length, `zoom ${zoom}`)
      assert.equal(drawn(zoom, false), dated, `zoom ${zoom}, settlement hidden`)
    }
  })
}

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
