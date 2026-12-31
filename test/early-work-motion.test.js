// The shared scenes of the early editions on their clock: one load each, always on the ground or in somebody's hands.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { Box3, Matrix4, Triangle, Vector3 } from 'three'
import { toLocal } from '../scripts/boats.mjs'
import { peopleOutputPath } from '../scripts/people.mjs'
import { workLoadGeometry } from '../src/early-work-loads.js'
import { workLoad, workStep } from '../src/early-work-motion.js'
import { poses, workHands } from '../src/figure-forms.js'
import { personEvidence, personPlacement } from '../src/people-evidence.js'

const handoffs = ['basket', 'parcel', 'fish']
const cycleS = { gather: 8, fodder: 8, basket: 12, parcel: 12, fish: 12, rest: 11, pass: 22, collect: 22, 'dress-stone': 8, 'carry-stone': 18 }
const stepS = 0.02
// A load this close to the ground rests on it.
const contactM = 0.001
const baked = id => JSON.parse(readFileSync(peopleOutputPath(id), 'utf8'))

const loads = Object.fromEntries(['basket', 'fodder', 'bale', 'fish', 'stone'].map(kind => {
  const geometry = workLoadGeometry(kind)
  const position = geometry.getAttribute('position')
  const corner = i => new Vector3().fromBufferAttribute(position, i)
  const triangles = Array.from({ length: position.count / 3 }, (_, i) => new Triangle(corner(3 * i), corner(3 * i + 1), corner(3 * i + 2)))
  return [kind, { triangles, bottom: geometry.boundingBox.min.z }]
}))

/** The people of one scene, as they ship, on local ground in metres. */
function scene(id, action) {
  const { record, people } = baked(id)
  const rows = new Map(people.map(personPlacement).map(row => [row.id, row]))
  const actors = record.encounters.find(encounter => encounter.action === action).actors.map(actor => {
    const { work, form, bearing, walkM, coordinate } = personEvidence(record, rows.get(actor.id))
    return { work, form, bearing, walkM, at: toLocal(coordinate) }
  })
  return { action, actors, load: workLoad(actors[0].work) }
}

/** A point in a figure's own frame, placed on the ground after its step. */
const place = ({ at, bearing }, { distance, turn }, point) => {
  const angle = bearing * Math.PI / 180
  return new Vector3(...point).applyMatrix4(new Matrix4().makeRotationZ(turn).setPosition(0, distance, 0))
    .applyMatrix4(new Matrix4().makeRotationZ(-angle).setPosition(...at, 0))
}

/** Everyone's step, and the one load on the ground. A handed load stands in the first person's frame, 0.54 m ahead plus
 * the transfer. Any other load hangs between the first person's hands. */
function moment({ actors, action, load }, time) {
  const steps = actors.map(actor => workStep(actor.work, actor, time))
  const handed = handoffs.includes(action)
  const held = handed ? [0, 0.54 + steps[0].transfer, 1] : workHands(actors[0].form, steps[0].stroke)
  return { steps, held, load: place(actors[0], steps[0], held), clearance: held[2] + loads[load].bottom }
}

/** Whether each palm of a person, an 8 cm cube as drawn, meets the surface of the load. */
function palmsOnLoad({ actors, load: kind }, { steps, held }, index) {
  const actor = actors[index]
  const [, y, z] = workHands(actor.form, steps[index].stroke)
  const toCarrier = place(actors[0], steps[0], [0, 0, 0])
  const facing = (actors[0].bearing * Math.PI / 180) - steps[0].turn
  return [-1, 1].map(side => {
    const palm = place(actor, steps[index], [side * poses[actor.form.pose].grip, y, z])
      .sub(toCarrier).applyAxisAngle(new Vector3(0, 0, 1), facing).sub(new Vector3(...held))
    const box = new Box3().setFromCenterAndSize(palm, new Vector3(0.08, 0.08, 0.08))
    return loads[kind].triangles.some(triangle => box.intersectsTriangle(triangle))
  })
}

/** Every sampled time of two whole cycles. */
const clock = action => Array.from({ length: Math.round(2 * cycleS[action] / stepS) + 1 }, (_, i) => i * stepS)
/** Successive values without repeats. */
const sequence = values => values.filter((value, i) => value !== values[i - 1])
const near = (actual, expected, message, tolerance = 1e-6) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${message}: ${actual}, expected ${expected}`)

const scenes = [
  ['c700', 'gather', 'fodder'], ['c700', 'fodder', 'fodder'], ['c840', 'basket', 'basket'], ['c840', 'fodder', 'fodder'],
  ['c1000', 'rest', 'bale'], ['c1050', 'parcel', 'bale'], ['c1100', 'pass', 'bale'],
  ['c1100', 'parcel', 'bale'], ['c1120', 'collect', 'bale'],
  ['c1200', 'rest', 'bale'], ['c1346', 'fish', 'fish'], ['c1346', 'carry-stone', 'stone'],
]

test('nobody works with a shared load before c. 700', () => {
  for (const id of ['421', 'c540']) {
    const { record, people } = baked(id)
    assert.equal(record.encounters, undefined, id)
    for (const row of people) assert.equal(personEvidence(record, personPlacement(row)).work, undefined, `${id} ${row[0]}`)
  }
})

test('only the queue and the masons at their own blocks have no separate load', () => {
  const expected = new Map(scenes.map(([id, action, load]) => [`${id} ${action}`, [load]]))
    .set('c1160 queue', []).set('c1346 dress-stone', [])
  const seen = []
  for (const id of ['c700', 'c840', 'c1000', 'c1050', 'c1100', 'c1120', 'c1160', 'c1200', 'c1346']) {
    for (const { action } of baked(id).record.encounters) {
      const { actors } = scene(id, action)
      const label = `${id} ${action}`
      seen.push(label)
      assert.deepEqual(actors.map(({ work }) => workLoad(work)).filter(Boolean), expected.get(label), label)
      // These poses draw a sack, yoke, cart or basket of their own, which would double the load.
      for (const { form } of actors) assert.ok(!['sack', 'yoke', 'cart', 'basket'].includes(form.pose), `${label}: ${form.pose}`)
    }
  }
  assert.deepEqual(seen.sort(), [...expected.keys()].sort())
})

for (const [id, action] of scenes) {
  const label = `${id} ${action}`

  test(`${label}: the load is always supported and never jumps or sinks through two cycles`, () => {
    const group = scene(id, action)
    const { actors } = group
    let last
    for (const time of clock(action)) {
      const now = moment(group, time)
      const at = `${label} at ${time.toFixed(2)} s`
      assert.ok(now.clearance >= -contactM, `${at}: ${now.clearance} m below the ground`)
      // Hands stay on a load while it is lowered and lifted. One person at least holds a handed load.
      const holders = actors.map((_, index) => index).filter(index => handoffs.includes(action) ? !now.steps[index].release : !index)
      assert.ok(holders.length, `${at}: nobody holds the load`)
      for (const index of holders) assert.deepEqual(palmsOnLoad(group, now, index), [true, true], `${at}: hands of ${index}`)
      // The quickest honest move is a load 0.42 m ahead of a carrier turning on the spot, about 1.5 m/s.
      if (last) assert.ok(now.load.distanceTo(last.load) <= 1.6 * stepS, `${at}: jumps ${now.load.distanceTo(last.load)} m`)
      last = now
    }
  })

  test(`${label}: with reduced motion everyone stands still and the load is held or set down`, () => {
    const group = scene(id, action)
    const now = moment(group, null)
    for (const [i, { distance, turn, stride, release }] of now.steps.entries()) {
      const stop = action === 'carry-stone' && !i ? group.actors[i].walkM : 0
      assert.deepEqual([distance, turn, stride, release], [stop, 0, 0, 0])
    }
    for (const index of handoffs.includes(action) ? [0, 1] : [0]) {
      assert.deepEqual(palmsOnLoad(group, now, index), [true, true], `hands of ${index}`)
    }
    if (['fodder', 'rest', 'pass', 'collect', 'carry-stone'].includes(action)) near(now.clearance, 0, 'on the ground', contactM)
    else assert.ok(now.clearance > 0.2, 'held up')
  })
}

for (const [id, action] of scenes.filter(([, action]) => handoffs.includes(action))) {
  test(`${id} ${action}: the load goes across and back twice, and a hand lets go only once the partner has the weight`, () => {
    const group = scene(id, action)
    const nominal = group.actors.map(({ form }) => form)
    const states = []
    const furthest = [0, 0]
    for (const time of clock(action)) {
      const now = moment(group, time)
      const at = `${time.toFixed(2)} s`
      const [{ transfer, release: first }, { transfer: same, release: second }] = now.steps
      assert.equal(same, transfer, `${at}: both follow one load`)
      assert.ok(Math.min(first, second) === 0 && Math.max(first, second) <= 1, `${at}: ${first}, ${second}`)
      states.push(first ? 'second' : second ? 'first' : 'both')
      now.steps.forEach(({ release, stroke }, index) => {
        // Each person stands 0.54 m from the middle and grips 4 cm short of the load's centre, on their own side.
        const centre = 0.54 + (index ? -transfer : transfer)
        const grip = workHands(nominal[index], stroke)[1]
        const theirs = index ? transfer >= 0 : transfer <= 0
        if (theirs) near(centre - grip, 0.04, `${at}: grip of ${index}`)
        // For the moment both people hold on, the hands about to let go slip by no more than 1.5 cm.
        else if (!release) assert.ok(centre - grip > 0.04 && centre - grip < 0.055, `${at}: ${index} slips ${centre - grip}`)
        furthest[index] = Math.max(furthest[index], release)
      })
    }
    assert.deepEqual(sequence(states), ['first', 'both', 'second', 'both', 'first', 'both', 'second', 'both', 'first'])
    assert.deepEqual(furthest, [1, 1])
  })
}

/** Whether the load is on the ground, fully raised, or between the two. */
const heights = (group, top) => clock(group.action).map(time => {
  const { clearance } = moment(group, time)
  return clearance <= contactM ? 'ground' : clearance >= top - contactM ? 'up' : 'moving'
})

test('c700 gather: the hoe finishes a stroke before the cuttings leave the ground, in both cycles', () => {
  const group = scene('c700', 'gather')
  for (const cycle of [0, 8]) {
    const hoe = [0, 0.5, 1, 1.5, 2].map(t => workStep(group.actors[1].work, group.actors[1], cycle + t).stroke)
    hoe.forEach((stroke, i) => near(stroke, [0, 0.5, 1, 0.5, 0][i], `hoe at ${cycle + i / 2} s`))
    for (let t = 0; t <= 2; t += 0.1) near(moment(group, cycle + t).clearance, 0, `cuttings at ${cycle + t} s`, contactM)
    for (const t of [3.8, 4.4, 5]) near(moment(group, cycle + t).held[2], 0.57, `gathered at ${cycle + t} s`)
    near(moment(group, cycle + 7).clearance, 0, 'laid down again', contactM)
  }
})

for (const id of ['c700', 'c840']) {
  test(`${id} fodder: the helper arrives holding the bundle and rests it on the ground`, () => {
    const group = scene(id, 'fodder')
    assert.deepEqual(sequence(heights(group, 0.46)), ['up', 'moving', 'ground', 'moving', 'up', 'moving', 'ground', 'moving', 'up'])
  })
}

test('c1000 rest: the porter stays put, sets the bale down for three seconds and lifts it again', () => {
  const group = scene('c1000', 'rest')
  const [porter] = group.actors
  const states = heights(group, 0.754)
  assert.deepEqual(sequence(states), ['up', 'moving', 'ground', 'moving', 'up', 'moving', 'ground', 'moving', 'up'])
  near(states.filter(state => state === 'ground').length * stepS, 6, 'seconds on the ground', 0.4)
  for (const time of clock('rest')) {
    const { distance, turn, stride } = workStep(porter.work, porter, time)
    assert.deepEqual([distance, turn, stride], [0, 0, 0])
  }
})

/** The path of one person on the ground through two cycles. */
const path = actor => clock(actor.work.action).map(time => {
  const step = workStep(actor.work, actor, time)
  return { time, ...step, at: place(actor, step, [0, 0, 0]), faces: place(actor, step, [0, 1, 0]).sub(place(actor, step, [0, 0, 0])) }
})

/** A walker goes the way they face, one stride to the metre, and ends each cycle as they began. */
function checkWalk(actor) {
  const { walkM } = actor
  const steps = path(actor)
  let walked = 0
  steps.slice(1).forEach((step, i) => {
    const move = step.at.clone().sub(steps[i].at)
    const length = move.length()
    walked += length
    assert.ok(step.distance >= 0 && step.distance <= walkM && length <= stepS + 1e-6, `${step.time} s`)
    if (length > 1e-6) assert.ok(move.dot(step.faces) >= length * 0.999, `${step.time} s: walks sideways or backwards`)
    near(step.stride, Math.sin(2 * Math.PI * walked), `${step.time} s, stride`, 1e-4)
  })
  near(walked, 4 * walkM, 'out and back twice')
  assert.ok(steps.at(-1).at.distanceTo(steps[0].at) < 1e-6 && steps.at(-1).faces.distanceTo(steps[0].faces) < 1e-6)
  return steps
}

test('c1100 pass: the shopper goes by on the way out while the bale is on the ground', () => {
  const group = scene('c1100', 'pass')
  const [porter, shopper] = group.actors
  assert.ok(path(porter).every(({ distance, turn }) => distance === 0 && turn === 0), 'the porter stays put')
  const steps = checkWalk(shopper)
  for (const cycle of [0, 22]) {
    const out = steps.filter(({ time }) => time > cycle + 1 && time < cycle + 7)
    const gap = ({ at }) => Math.hypot(at.x - porter.at[0], at.y - porter.at[1])
    const closest = out.reduce((best, step) => gap(step) < gap(best) ? step : best)
    assert.ok(closest !== out[0] && closest !== out.at(-1), 'passes by, rather than only approaching')
    // The bale is down for the metre before and after they draw level.
    for (const step of out.filter(({ time }) => Math.abs(time - closest.time) <= 1)) {
      near(moment(group, step.time).clearance, 0, `bale at ${step.time} s`, contactM)
    }
  }
})

test('c1120 collect: the porter lifts before walking, brings the bale back to its place, and passes the empty-handed carrier', () => {
  const group = scene('c1120', 'collect')
  const returning = group.actors[1]
  assert.equal(workLoad(returning.work), undefined)
  const [carrying, empty] = group.actors.map(checkWalk)
  const start = moment(group, 0).load
  carrying.forEach((step, i) => {
    const { load, clearance } = moment(group, step.time)
    const still = step.distance === 0 && Math.abs(Math.sin(step.turn)) < 1e-9
    if (!still) near(clearance, 0.754, `bale at ${step.time} s, walking or turning`, contactM)
    if (clearance <= contactM) assert.ok(load.distanceTo(start) < contactM, `set down elsewhere at ${step.time} s`)
    // They set out from opposite ends, so they walk opposite ways at every moment.
    assert.ok(step.faces.dot(empty[i].faces) < -0.999, `${step.time} s`)
  })
  for (const cycle of [0, 22]) {
    near(moment(group, cycle + 1).clearance, 0, 'on the ground before the lift', contactM)
    near(moment(group, cycle + 3).clearance, 0.754, 'raised as the walk begins', contactM)
    near(moment(group, cycle + 19.6).clearance, 0, 'set down after the last turn', contactM)
    // The lanes run side by side. Partway along, each carrier draws level with the other and goes on.
    const along = [3, 9].map(t => {
      const i = Math.round((cycle + t) / stepS)
      return empty[i].at.clone().sub(carrying[i].at).dot(carrying[i].faces)
    })
    assert.ok(along[0] > 1 && along[1] < -1, `ahead by ${along}`)
  }
})

test('c1346 Frari: the second mason brushes the next block in the pause after three blows', () => {
  const { actors } = scene('c1346', 'dress-stone')
  assert.deepEqual(actors.map(person => person.form.pose), ['chisel', 'brush'])
  const strokes = t => actors.map(actor => workStep(actor.work, actor, t).stroke)
  assert.deepEqual(strokes(null), [1, 0])
  const rhythm = clock('dress-stone').map(time => {
    const [mallet, brush] = strokes(time)
    assert.ok(mallet >= 0 && mallet <= 1 && brush >= 0 && brush <= 1)
    if (brush > 0) assert.equal(mallet, 1, 'mallet rests while the brush moves')
    return mallet < 1 ? 'strike' : brush > 0 ? 'brush' : 'pause'
  })
  const run = ['strike', 'pause', 'strike', 'pause', 'strike', 'pause', 'brush', 'pause']
  assert.deepEqual(sequence(rhythm), ['pause', ...run, ...run])
})

test('c1346 palace: the carrier waits for the mallet to stop, sets down the stone and raises it before turning back', () => {
  const group = scene('c1346', 'carry-stone')
  const [carrier, mason] = group.actors
  assert.deepEqual([carrier.form.pose, carrier.walkM, mason.form.pose, mason.walkM], ['lower', 2, 'chisel', 0])
  const stop = moment(group, null).load
  const steps = checkWalk(carrier)
  for (const { time, turn, distance } of steps) {
    const { steps: [, worker], load, clearance } = moment(group, time)
    if (clearance < 0.754 - contactM) {
      assert.deepEqual([turn, distance, worker.stroke], [0, carrier.walkM, 1])
      if (clearance < contactM) near(load.distanceTo(stop), 0, 'delivered at the still position', contactM)
    }
  }
  for (const start of [0, 18]) {
    near(moment(group, start + 2).steps[1].stroke, 0, 'cutting during the approach')
    near(moment(group, start + 4).clearance, 0.754, 'waits with the load raised', contactM)
    near(moment(group, start + 8).clearance, 0, 'set down', contactM)
    near(moment(group, start + 14).steps[1].stroke, 0, 'cutting resumes')
  }
})
