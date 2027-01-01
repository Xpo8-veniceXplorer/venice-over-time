// The shared scenes of the early editions, c. 700 to c. 1346, fit their ground: every body, tool and load, at every quarter
// metre of every walk, keeps clear of working water, walls, marsh, fences and everyone else.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { toLocal } from '../../scripts/boats.mjs'
import { clearanceM, lineDistance, segmentDistance, settlementEditions } from '../../scripts/people.mjs'
import { workLoadGeometry } from '../../src/early-work-loads.js'
import { workLoad } from '../../src/early-work-motion.js'
import { figureReach, walkingPoseTypes, workHands } from '../../src/figure-forms.js'
import { personEvidence } from '../../src/people-evidence.js'

// Partners in these share one load, so their hands meet.
const handoffs = ['basket', 'parcel', 'fish']
// Coordinates ship rounded to about a centimetre.
const roundingM = 0.01

const ahead = ([x, y], bearing, d) => {
  const angle = bearing * Math.PI / 180
  return [x + d * Math.sin(angle), y + d * Math.cos(angle)]
}
/** Points at most a quarter metre apart along a line, with both ends. */
const steps = ({ a, b }) => {
  const count = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 4))
  return Array.from({ length: count + 1 }, (_, i) => a.map((value, axis) => value + (b[axis] - value) * i / count))
}
const inRing = ([x, y], ring) => ring.reduce((inside, [ax, ay], i) => {
  const [bx, by] = ring[(i + 1) % ring.length]
  return (ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax ? !inside : inside
}, false)
/** The least gap between two swept spaces, each a list of lines with a radius. */
const gap = (one, other) => Math.min(...one.flatMap(p => steps(p).flatMap(point =>
  other.map(q => segmentDistance(point, q.a, q.b) - p.radius - q.radius))))

/** A person's swept space: the walk at the reach of the pose they are drawn in, and the load's path between their hands. */
function sweep(record, row, actor, reaches) {
  const { form, work } = actor ? personEvidence(record, row) : record.activities[row.activity]
  const load = work && workLoad(work)
  const at = toLocal(row.coordinate)
  const space = [{ a: at, b: ahead(at, row.bearing, row.walkM), radius: actor ? figureReach(form) : reaches[row.activity] }]
  if (load) {
    const { min, max } = workLoadGeometry(load).boundingBox
    const grips = [-1, 1].map(motion => workHands(form, motion)[1])
    // A carrier turns at each end of the walk, so the load sweeps a full circle there.
    if (row.walkM) space[0].radius = Math.max(space[0].radius, Math.hypot(max.x, Math.max(...grips) + max.y))
    else {
      const [a, b] = grips.map(grip => ahead(at, row.bearing, grip))
      space.push({ a, b, radius: Math.hypot(max.x - min.x, max.y - min.y) / 2 })
    }
  }
  return { ...row, at, form, space }
}

/** Share the edition's terrain index with the ordinary pedestrian checks. Return the body radii for those checks.
 * Handoff partners have one shared load. Their bodies stay apart, while their arms meet at the handles. */
export function checkWorkGround(record, placed, ground, reaches) {
  const id = record.edition
  const stale = `re-run node scripts/people.mjs ${id}`
  const actorIds = record.encounters.flatMap(({ actors }) => actors.map(actor => actor.id))
  const actorsInScene = new Set(actorIds)
  assert.equal(actorsInScene.size, actorIds.length, 'nobody is in two scenes')
  const people = new Map(placed.map(row => [row.id, sweep(record, row, actorsInScene.has(row.id), reaches)]))
  const radii = new Map()
  // Every plot outline and drawn fence, as edges.
  const features = settlementEditions.includes(id)
    ? JSON.parse(readFileSync(new URL(`../../research/data/early-settlement-${id}.geojson`, import.meta.url), 'utf8')).features : []
  const lines = [...ground.plots.flatMap(({ rings }) => rings), ...features.filter(({ properties }) => properties.kind === 'fence')
    .flatMap(({ geometry }) => geometry.type === 'LineString' ? [geometry.coordinates] : geometry.coordinates).map(line => line.map(toLocal))]
  const fences = lines.flatMap(line => line.slice(1).map((b, i) => [line[i], b]))

  // Check every gardener and herder, including those outside the shared scenes. A diagonal fence can
  // cut through the arc of a hoe even when the four compass points at its reach are inside the plot.
  const plots = new Map(ground.plots.map(plot => [plot.id, plot]))
  for (const person of people.values()) {
    if (record.rules[person.rule]?.anchors !== 'plots') continue
    const plot = plots.get(person.anchor)
    assert.ok(plot && inRing(person.at, plot.rings[0]) && !plot.rings.slice(1).some(ring => inRing(person.at, ring)), person.id)
    for (const ring of plot.rings) {
      assert.ok(lineDistance(person.at, ring) >= person.space[0].radius + clearanceM,
        `${person.id} reaches the fence of ${plot.id}: ${stale}`)
    }
  }

  for (const { action, actors } of record.encounters) {
    // A resting porter works alone. The other carriers around them move independently.
    assert.ok(actors.length >= (action === 'rest' ? 1 : 2), `${action} has too few actors`)
    const group = actors.map(({ id: actorId, ...set }) => {
      const person = people.get(actorId)
      assert.ok(person, `${actorId} is not shipped: ${stale}`)
      for (const key of ['coordinate', 'bearing', 'walkM']) if (key in set) assert.deepEqual(person[key], set[key], `${actorId} ${key}: ${stale}`)
      return person
    })
    for (const [index, person] of group.entries()) {
      const label = `${action}: ${person.id}`
      const body = person.form.pose === 'offer' ? figureReach({ ...person.form, pose: 'stand' }) : person.space[0].radius
      radii.set(person.id, body)
      // A carrier may walk holding a raised load and lower it at a stop.
      const carrier = ['collect', 'carry-stone'].includes(action) && index === 0 && person.form.pose === 'lower'
      assert.ok(!person.walkM || walkingPoseTypes.includes(person.form.pose) || carrier, `${label} works in place`)
      const plot = plots.get(person.anchor)
      const house = ground.houses.find(({ id: houseId }) => houseId === person.anchor)
      const rule = record.rules[person.rule]
      const site = rule?.sites?.find(({ id: siteId }) => siteId === person.anchor)
      assert.ok(plot || house || site, `${label} has no plot, house or site at “${person.anchor}”: ${stale}`)
      const centre = site ? toLocal(site.coordinate) : house && [house.x, house.y]
      for (const line of person.space) {
        const { radius } = line
        for (const [x, y] of steps(line)) {
          if (plot) assert.ok(inRing([x, y], plot.rings[0]), `${label} leaves ${plot.id}`)
          else {
            const bound = site?.radiusM ?? rule.radiusM
            assert.ok(Math.hypot(x - centre[0], y - centre[1]) + radius <= bound + roundingM, `${label} leaves ${person.anchor}`)
          }
          for (const [a, b] of fences) {
            assert.ok(segmentDistance([x, y], a, b) >= radius + clearanceM - roundingM, `${label} touches a fence or plot edge`)
          }
          // Fill the circle, not just its rim. Each point is itself tested out to the clearance.
          for (let r = 0; ; r = Math.min(radius, r + 0.25)) {
            const count = r ? Math.ceil(2 * Math.PI * r / 0.2) : 1
            for (let k = 0; k < count; k++) {
              const angle = 2 * Math.PI * k / count
              const px = x + r * Math.cos(angle), py = y + r * Math.sin(angle)
              assert.ok(ground.open(px, py, 0), `${label} reaches water or a wall`)
              assert.ok(!ground.marsh(px, py), `${label} reaches the marsh`)
              for (let e = 0; r === radius && e < 4; e++) {
                const edge = angle + (e - 1.5) * Math.PI / 6
                assert.ok(!ground.marsh(px + clearanceM * Math.cos(edge), py + clearanceM * Math.sin(edge)), `${label} is too close to the marsh`)
              }
            }
            if (r === radius) break
          }
        }
      }
      // Everyone else, in this scene or another, with their whole walk and any load of their own.
      for (const other of people.values()) {
        if (other === person) continue
        if (handoffs.includes(action) && group.includes(other)) continue
        if (Math.hypot(person.at[0] - other.at[0], person.at[1] - other.at[1]) > 50) continue
        assert.ok(gap(person.space, other.space) >= clearanceM - roundingM, `${label} and ${other.id} overlap`)
      }
    }
    if (handoffs.includes(action)) {
      // Partners share the load, so only their bodies keep apart. They face each other with the load midway.
      assert.equal(group.length, 2)
      const [giver, taker] = group
      const distance = Math.hypot(giver.at[0] - taker.at[0], giver.at[1] - taker.at[1])
      const shared = group.reduce((sum, { form }) => sum + workHands(form)[1], 0)
      assert.ok(Math.abs(distance - shared) < 0.03, `${action}: partners stand ${distance.toFixed(2)} m apart, not ${shared.toFixed(2)} m`)
      for (const [one, other] of [group, [taker, giver]]) {
        const [x, y] = ahead(one.at, one.bearing, distance)
        assert.ok(Math.hypot(x - other.at[0], y - other.at[1]) < 0.05, `${action}: ${one.id} does not face ${other.id}`)
      }
    }
    if (action === 'queue') {
      // The places form one line, in order. The lanes fan out from it, and the whole walks already keep clear of each
      // other above, so nobody crosses at any phase.
      assert.ok(group.length > 2 && group.every(({ walkM }) => walkM), 'queue: everyone walks in and out')
      const first = group[0].at, last = group.at(-1).at
      const [dx, dy] = [last[0] - first[0], last[1] - first[1]]
      const length = Math.hypot(dx, dy)
      const along = group.map(({ id: actor, at: [x, y] }) => {
        const across = Math.abs((x - first[0]) * dy - (y - first[1]) * dx) / length
        assert.ok(across <= 0.05, `queue: ${actor} stands ${across.toFixed(2)} m off the line`)
        return ((x - first[0]) * dx + (y - first[1]) * dy) / length
      })
      assert.deepEqual(along, along.toSorted((p, q) => p - q), 'queue: places out of order')
    }
  }
  return radii
}
