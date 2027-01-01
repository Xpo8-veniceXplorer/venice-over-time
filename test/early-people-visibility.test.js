import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import maplibregl from 'maplibre-gl'
import { Box3, Color, Matrix4, Mesh, Raycaster, Scene, Triangle, Vector3 } from 'three'
import { peopleOutputPath, settlementEditions } from '../scripts/people.mjs'
import { reliefHeight } from '../src/early-relief.js'
import { gradeColors } from '../src/grade-colors.js'
import { personCard, personPlacement } from '../src/people-evidence.js'
import { showPeople } from '../src/people-switch.js'
import { mountPeople } from '../src/people.js'

const { MercatorCoordinate } = maplibregl
const shipped = id => JSON.parse(readFileSync(peopleOutputPath(id), 'utf8'))

function mount(t, baked, coordinate, settlement, options = {}) {
  const media = Object.assign(new EventTarget(), { matches: false })
  globalThis.matchMedia = () => media
  globalThis.document = Object.assign(new EventTarget(), { hidden: false })
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const events = new Map()
  const origin = MercatorCoordinate.fromLngLat(coordinate)
  const scale = origin.meterInMercatorCoordinateUnits()
  let center = origin.toLngLat(), zoom = 16.5
  const map = {
    getCenter: () => center, getZoom: () => zoom, getPixelRatio: () => 1,
    getCanvas: () => ({ clientWidth: 300, clientHeight: 200 }), project: () => ({ x: 100, y: 100 }),
    on: (event, handler) => events.set(event, handler), off: event => events.delete(event),
    triggerRepaint: t.mock.fn(),
  }
  const scene = new Scene()
  const before = scene.onBeforeRender
  const remove = mountPeople(map, scene, baked, origin, scale, { settlement, ...options })
  t.after(() => {
    remove()
    const frames = map.triggerRepaint.mock.callCount()
    showPeople(false)
    showPeople(true)
    media.dispatchEvent(new Event('change'))
    document.dispatchEvent(new Event('visibilitychange'))
    t.mock.timers.tick(200)
    delete globalThis.matchMedia
    delete globalThis.document
    assert.equal(map.triggerRepaint.mock.callCount(), frames, 'no repaint after unmount')
    assert.equal(events.size, 0)
    assert.equal(scene.onBeforeRender, before)
    assert.equal(scene.children.length, 0)
  })
  const dots = scene.getObjectByName('people/dots')
  const figures = () => scene.children.flatMap(child => {
    if (!child.userData.people) return []
    assert.equal(child.userData.people.length, child.count)
    assert.equal(child.visible, child.count > 0)
    return child.userData.people
  })
  const east = metres => new MercatorCoordinate(origin.x + metres * scale, origin.y).toLngLat()
  function move(level, point = origin.toLngLat()) {
    zoom = level
    center = point
    events.get('move')()
  }
  function checkMotion(running) {
    const frames = map.triggerRepaint.mock.callCount()
    events.get('idle')()
    t.mock.timers.tick(100)
    assert.equal(scene.onBeforeRender !== before, running)
    assert.equal(map.triggerRepaint.mock.callCount() > frames, running)
  }
  function onlyDots() {
    assert.equal(figures().length, 0, 'no pickable people')
    scene.traverseVisible(child => {
      if (child.isMesh && child.count !== 0) assert.fail(`still visible: ${child.name}`)
    })
  }
  return { map, scene, dots, figures, move, east, media, checkMotion, onlyDots }
}

function participants(id, action) {
  const { people, record } = shipped(id)
  const group = record.encounters.find(item => item.action === action)
  return { people: group.actors.map(actor => people.find(row => row[0] === actor.id)), record }
}

const position = mesh => new Vector3().setFromMatrixPosition(mesh.getMatrixAt(0, new Matrix4()))

test('at close range a carrier keeps moving when the start of the walk is off the screen', t => {
  const baked = participants('c1120', 'collect')
  const porter = personPlacement(baked.people[0])
  const { map, move, checkMotion } = mount(t, baked, porter.coordinate, true)
  // At zoom 21 the 6 m walks cross the edge even if they start 150 px outside it.
  map.project = () => ({ x: -150, y: 100 })
  move(21)
  checkMotion(true)
  map.project = () => ({ x: -500, y: 100 })
  move(21)
  checkMotion(false)
})

test('the bale rests on the relief, moves with the porter, and opens the same record from either position', t => {
  const id = 'c1120'
  const baked = participants(id, 'collect')
  const porter = personPlacement(baked.people[0])
  const ground = point => reliefHeight(id, 'working', point)
  let now = 0
  t.mock.method(performance, 'now', () => now)
  const { scene, checkMotion, media, move, onlyDots, dots } = mount(t, baked, porter.coordinate, true, { ground })
  const load = scene.getObjectByName('people/load/bale')
  const pick = () => {
    const ray = new Raycaster(position(load).setZ(5), new Vector3(0, 0, -1))
    const [hit] = ray.intersectObject(load)
    const person = hit.object.userData.people[hit.instanceId]
    assert.equal(person.id, porter.id)
    for (const locale of ['en', 'it']) {
      const card = personCard(id, { person }, locale)
      assert.ok(card.includes(baked.record.encounters[0].description[locale]))
      assert.doesNotMatch(card, /on his back|a spalla/)
    }
  }
  const start = position(load)
  assert.ok(Math.abs(start.z + load.geometry.boundingBox.min.z - ground(porter.coordinate)) < 0.001)
  pick()
  checkMotion(true)
  for (; now < 6000;) {
    now += 100
    scene.onBeforeRender()
  }
  const at = position(load.parent)
  assert.ok(Math.abs(Math.hypot(at.x, at.y) - 3) < 0.001)
  assert.ok(Math.abs(position(load).z - at.z - 0.9) < 0.001)
  pick()
  move(16)
  onlyDots()
  const dot = new Vector3().fromBufferAttribute(dots.geometry.getAttribute('position'), 0)
  assert.ok(dot.setZ(at.z).distanceTo(at) < 0.001)
  move(18)
  media.matches = true
  media.dispatchEvent(new Event('change'))
  checkMotion(false)
  assert.ok(position(load).distanceTo(start) < 0.001)
  let disposed = 0
  load.geometry.addEventListener('dispose', () => disposed++)
  t.after(() => assert.equal(disposed, 1))
})

test('at the palace, the still carrier and the dot both stay at the delivery end of the walk', t => {
  const baked = participants('c1346', 'carry-stone')
  const worker = personPlacement(baked.people[0])
  const { scene, dots, media, move, onlyDots, checkMotion } = mount(t, baked, worker.coordinate, true)
  const load = scene.getObjectByName('people/load/stone')
  media.matches = true
  media.dispatchEvent(new Event('change'))
  checkMotion(false)
  const stop = position(load.parent)
  assert.ok(Math.abs(stop.length() - worker.walkM) < 0.001)
  assert.ok(Math.abs(position(load).z + load.geometry.boundingBox.min.z) < 0.001)
  assert.equal(load.userData.people[0].id, worker.id)
  move(16)
  onlyDots()
  const dot = new Vector3().fromBufferAttribute(dots.geometry.getAttribute('position'), 0)
  assert.ok(dot.setZ(0).distanceTo(stop) < 0.001)
  move(21)
  assert.ok(position(load.parent).distanceTo(stop) < 0.001)
})

// Read the actual GPU pose weights, including the second morph that lets go of the load.
// The only exposed skin on either side of a worker's face is the pair of hands.
function hands(mesh) {
  const pose = new Mesh(mesh.geometry, mesh.material)
  const skin = new Color(mesh.userData.people[0].form.colours.skin)
  const colours = mesh.geometry.getAttribute('color')
  const palms = [[], []]
  for (let i = 0; i < colours.count; i++) {
    const x = mesh.geometry.getAttribute('position').getX(i)
    if (Math.abs(x) > 0.15 && new Color().fromBufferAttribute(colours, i).toArray()
      .every((value, j) => Math.abs(value - skin.toArray()[j]) < 1e-6)) palms[Number(x > 0)].push(i)
  }
  assert.ok(palms.every(palm => palm.length))
  return inverse => {
    mesh.getMorphAt(0, pose)
    const toLoad = mesh.getMatrixAt(0, new Matrix4()).premultiply(inverse)
    return palms.map(palm => new Box3().setFromPoints(palm.map(i => pose.getVertexPosition(i, new Vector3()).applyMatrix4(toLoad))))
  }
}

for (const [id, action, kind] of [['c840', 'basket', 'basket'], ['c1050', 'parcel', 'bale'], ['c1100', 'parcel', 'bale'], ['c1346', 'fish', 'fish']]) {
  test(`${id} hands on the rendered ${kind} change from one pair to both, then to the other pair`, t => {
    const baked = participants(id, action)
    let now = 0
    t.mock.method(performance, 'now', () => now)
    const { scene, checkMotion } = mount(t, baked, personPlacement(baked.people[0]).coordinate, true, {
      ground: settlementEditions.includes(id) ? point => reliefHeight(id, 'working', point) : undefined,
    })
    const load = scene.getObjectByName('people/load/' + kind)
    const vertices = load.geometry.getAttribute('position')
    const corner = i => new Vector3().fromBufferAttribute(vertices, i)
    const faces = Array.from({ length: vertices.count / 3 }, (_, i) => new Triangle(corner(i * 3), corner(i * 3 + 1), corner(i * 3 + 2)))
    const workers = baked.people.map(row => hands(scene.getObjectByName('people/' + row[0])))
    checkMotion(true)
    const sequence = []
    for (; now <= 12000; now += 100) {
      scene.onBeforeRender()
      const inverse = load.getMatrixAt(0, new Matrix4()).invert()
      const holding = workers.map(worker => worker(inverse).every(box => faces.some(face => box.intersectsTriangle(face))))
      assert.ok(holding.some(Boolean), `unsupported at ${now} ms`)
      const who = holding.every(Boolean) ? 'both' : holding[0] ? 'first' : 'second'
      if (sequence.at(-1) !== who) sequence.push(who)
    }
    assert.deepEqual(sequence, ['first', 'both', 'second', 'both', 'first'])
  })
}

test('inspection colours the shared basket like its carrier and freezes the handoff', t => {
  const baked = participants('c840', 'basket')
  const { scene, figures, onlyDots } = mount(t, baked, personPlacement(baked.people[0]).coordinate, true, { grade: 'position' })
  const basket = scene.getObjectByName('people/load/basket')
  assert.equal(figures().length, 2)
  assert.equal(basket.userData.people, basket.parent.userData.people)
  for (const mesh of [basket, basket.parent]) {
    assert.equal(mesh.getColorAt(0, new Color()).getHexString(), gradeColors.C.slice(1))
  }
  assert.ok(Math.abs(position(basket).length() - Math.hypot(0.54, 1)) < 0.001)
  showPeople(false)
  onlyDots()
})

for (const [id, site] of [
  ['c700', 'torcello-garden'], ['c700', 'olivolo-pen'],
  ['c840', 'san-zaccaria-garden'], ['c840', 'murano-pen'],
  ['c1000', 'torcello-quay'], ['c1050', 'torcello-quay'],
]) {
  test(`${id} ${site}: workers follow zoom, distance, reduced motion and the People switch`, t => {
    const baked = shipped(id)
    const workers = baked.people.map(personPlacement).filter(({ anchor }) => anchor.includes(site))
    // Prefer a shared plot when a helper has been placed alongside a solo worker.
    const groups = [...Map.groupBy(workers, person => person.anchor).values()]
    const group = groups.find(people => people.length > 1) ?? groups[0]
    assert.ok(group)
    const [worker] = group
    const { dots, figures, move, east, media, checkMotion, onlyDots } = mount(t, baked, worker.coordinate, true)
    const atAnchor = () => figures().filter(person => person.anchor === worker.anchor).map(person => person.id).sort()
    const ids = group.map(person => person.id).sort()
    assert.deepEqual(atAnchor(), ids)
    checkMotion(true)
    media.matches = true
    media.dispatchEvent(new Event('change'))
    checkMotion(false)
    assert.deepEqual(atAnchor(), ids)

    // Dot slots follow clothing batches, not file order. In reduced motion the chosen worker stands at the origin.
    const positions = dots.geometry.getAttribute('position')
    const shown = dots.geometry.getAttribute('shown')
    const slot = shown.array.findIndex((_, i) => Math.hypot(positions.getX(i), positions.getY(i)) < 0.001)
    assert.ok(slot >= 0)
    for (const [zoom, metres, detailed] of [[16.49, 0, false], [16.5, 0, true], [16.5, 601, false], [16.5, 599, true]]) {
      move(zoom, east(metres))
      assert.equal(atAnchor().includes(worker.id), detailed, `${zoom} at ${metres} m`)
      assert.equal(shown.getX(slot), detailed ? 0 : 1)
      if (zoom < 16.5) onlyDots()
    }
    move(16.5)
    media.matches = false
    media.dispatchEvent(new Event('change'))
    checkMotion(true)
    showPeople(false)
    onlyDots()
    assert.equal(dots.visible, false)
    checkMotion(false)
    showPeople(true)
    assert.deepEqual(atAnchor(), ids)
    checkMotion(true)
  })
}

for (const id of settlementEditions) {
  test(`${id}: hiding the settlement clears Torcello and leaves dated sites under the People switch`, t => {
    const baked = shipped(id)
    const people = baked.people.map(personPlacement)
    const torcello = people.find(({ anchor }) => anchor.includes('torcello'))
    const dated = people.filter(({ rule }) => baked.record.rules[rule]?.anchors === 'sites' && !baked.record.rules[rule].conjectural)
    const { dots, figures, move, onlyDots, checkMotion } = mount(t, baked, torcello.coordinate, false)
    onlyDots()
    checkMotion(false)
    assert.equal(dots.visible, dated.length > 0)
    for (const group of Map.groupBy(dated, person => person.anchor).values()) {
      const ids = group.map(person => person.id).sort()
      move(18, MercatorCoordinate.fromLngLat(group[0].coordinate).toLngLat())
      assert.deepEqual(figures().map(person => person.id).sort(), ids)
      checkMotion(true)
      showPeople(false)
      onlyDots()
      assert.equal(dots.visible, false)
      checkMotion(false)
      showPeople(true)
      assert.deepEqual(figures().map(person => person.id).sort(), ids)
      checkMotion(true)
    }
  })
}
