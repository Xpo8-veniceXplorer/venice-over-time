// The shipped boats of each edition, public/city/boats/<edition>.json, against their record and the edition's water.
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import {
  boatEditions, boatOutputPath, boatRecordPath, drawnBuildings, dryDockEditions, editionContext, footprint, movesUnderWay,
  toLocal, waterSoundings, waterTest,
} from '../scripts/boats.mjs'
import { boatCard, boatEvidence, boatPlacement, islandBoatAreas } from '../src/boat-evidence.js'
import { boatTriangles } from '../src/boat-forms.js'
import { boatPose, boatRoute, boatSpeed } from '../src/boat-motion.js'
import { boatEditionIds } from '../src/boat-records.js'
import { escape } from '../src/template.js'

const recorded = readdirSync(new URL('../research/data/boats/', import.meta.url)).map(name => name.replace(/\.json$/, ''))
const editions = boatEditions.filter(id => recorded.includes(id))

/**
 * A boat as the runtime draws it (src/boats.js): under way with its crew, its sails set on open water and furled
 * elsewhere, or moored, as it lies; every part lower than a height in both poses of the stroke, as [astern, ahead,
 * starboard, port] in metres from its centre and to port, so that the oars are swept from the catch to the end of the
 * push. Each triangle is cut at the height, so a part rising through it, such as a bowsprit, counts along all its
 * length below. Lower than a quay, 2 m, the plan keeps to the water; at any height, out of the buildings.
 * @param {any} form @param {'' | 'rio' | 'canal' | 'open'} water @param {boolean} [underWay] @param {number} [height]
 */
function drawnPlan(form, water, underWay = true, height = 2) {
  const { positions, stroke } = boatTriangles(form, { underWay, sails: underWay && water === 'open' ? 'set' : 'furled' })
  const plan = [Infinity, -Infinity, Infinity, -Infinity]
  const add = (x, y) => {
    plan[0] = Math.min(plan[0], x)
    plan[1] = Math.max(plan[1], x)
    plan[2] = Math.min(plan[2], y)
    plan[3] = Math.max(plan[3], y)
  }
  for (const corners of [positions, stroke]) {
    for (let i = 0; i < corners.length; i += 9) {
      for (let k = 0; k < 3; k++) {
        const [a, b] = [i + 3 * k, i + 3 * ((k + 1) % 3)]
        if (corners[a + 2] < height) add(corners[a], corners[a + 1])
        if ((corners[a + 2] < height) !== (corners[b + 2] < height)) {
          const t = (height - corners[a + 2]) / (corners[b + 2] - corners[a + 2])
          add(corners[a] + (corners[b] - corners[a]) * t, corners[a + 1] + (corners[b + 1] - corners[a + 1]) * t)
        }
      }
    }
  }
  return plan
}

/**
 * An edition's buildings filed by 50 m cells, and whether a rectangle {x, y, heading, length, beam}, its heading
 * anticlockwise from east, meets one: a corner of either inside the other, or a side of each crossing. Those a boat
 * under way may not pass, or with anyHeight every building piece at any height, which a still boat keeps clear of.
 * @param {string} id @param {{anyHeight?: boolean}} [options]
 */
function buildingsMet(id, options) {
  const cells = new Map()
  for (const building of drawnBuildings(id, options)) {
    const [x0, y0, x1, y1] = building.box
    for (let i = Math.floor(x0 / 50); i <= Math.floor(x1 / 50); i++) {
      for (let j = Math.floor(y0 / 50); j <= Math.floor(y1 / 50); j++) {
        if (!cells.has(i + ',' + j)) cells.set(i + ',' + j, new Set())
        cells.get(i + ',' + j).add(building)
      }
    }
  }
  const crossing = (a, b, c, d) => {
    const side = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])
    return side(a, b, c) * side(a, b, d) <= 0 && side(c, d, a) * side(c, d, b) <= 0
  }
  return ({ x, y, heading, length, beam }) => {
    const [ax, ay, cx, cy] = [Math.cos(heading), Math.sin(heading), -Math.sin(heading), Math.cos(heading)]
    const corners = [[1, 1], [1, -1], [-1, -1], [-1, 1]]
      .map(([s, t]) => [x + (ax * s * length + cx * t * beam) / 2, y + (ay * s * length + cy * t * beam) / 2])
    const inRectangle = ([px, py]) => Math.abs((px - x) * ax + (py - y) * ay) <= length / 2 &&
      Math.abs((px - x) * cx + (py - y) * cy) <= beam / 2
    const reach = Math.hypot(length, beam) / 2
    const near = new Set()
    for (let i = Math.floor((x - reach) / 50); i <= Math.floor((x + reach) / 50); i++) {
      for (let j = Math.floor((y - reach) / 50); j <= Math.floor((y + reach) / 50); j++) {
        for (const building of cells.get(i + ',' + j) ?? []) near.add(building)
      }
    }
    for (const { rings } of near) {
      if (corners.some(corner => rings.filter(ring => insideRing(corner, ring)).length % 2)) return true
      for (const ring of rings) {
        for (let k = 0; k < ring.length; k++) {
          if (inRectangle(ring[k])) return true
          const previous = ring[(k + ring.length - 1) % ring.length]
          if (corners.some((corner, c) => crossing(corner, corners[(c + 1) % 4], previous, ring[k]))) return true
        }
      }
    }
    return false
  }
}

/** A boat's plan at a pose, as a rectangle about its own centre, with the heading anticlockwise from east. */
function planAt({ x, y, heading }, [astern, ahead, starboard, port]) {
  const [s, t] = [(astern + ahead) / 2, (starboard + port) / 2]
  return { x: x + Math.cos(heading) * s - Math.sin(heading) * t, y: y + Math.sin(heading) * s + Math.cos(heading) * t, heading,
    length: ahead - astern, beam: port - starboard }
}

/** Whether a point lies inside a ring, by the even–odd rule. @param {number[]} point @param {number[][]} ring */
function insideRing([x, y], ring) {
  let crossed = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [[ax, ay], [bx, by]] = [ring[i], ring[j]]
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) crossed = !crossed
  }
  return crossed
}

/** An edition's water with its seams closed: the water polygons meet along seams where a point can fall in neither, so
 * land narrower than 0.2 m is a seam, not a bank. @param {string} id */
function seamlessWater(id) {
  const water = waterTest(id)
  return (x, y) => water(x, y) || (water(x - 0.1, y) && water(x + 0.1, y)) || (water(x, y - 0.1) && water(x, y + 0.1))
}

test('every edition with a boat record ships its placements and loads the record', () => {
  for (const id of editions) {
    assert.ok(existsSync(boatOutputPath(id)), id + ': run node scripts/boats.mjs ' + id)
    assert.ok(boatEditionIds.includes(id), id + ': add the record to src/boat-records.js')
  }
})

for (const id of editions) {
  test(`${id}: every boat lies wholly on the edition’s water, in none of its buildings, and every vessel is shipped`, () => {
    const record = JSON.parse(readFileSync(boatRecordPath(id), 'utf8'))
    const { boats } = JSON.parse(readFileSync(boatOutputPath(id), 'utf8'))
    const water = waterTest(id)
    // A boat under way keeps out of what it cannot pass; a moored boat or berth, which never moves, out of every building
    // piece at any height, canopies and spans included, which would hide it from above.
    const [movingMeets, stillMeets] = [buildingsMet(id), buildingsMet(id, { anyHeight: true })]
    const plans = new Map()
    const ids = new Set()
    for (const row of boats) {
      const boat = boatPlacement(row)
      assert.ok(!ids.has(boat.id), boat.id + ' is listed twice')
      ids.add(boat.id)
      const { form } = record.types[boat.type]
      for (const [x, y] of footprint(toLocal(boat.coordinate), boat.bearing, form.lengthM, form.beamM)) {
        assert.ok(water(x, y), `${boat.id} (${boat.type}) lies on land: re-run node scripts/boats.mjs ${id}`)
      }
      // The boat as it is drawn where it lies, at any height, meets no building.
      const underWay = boat.rule === 'under-way'
      const key = boat.type + underWay + boat.water
      if (!plans.has(key)) plans.set(key, drawnPlan(form, boat.water, underWay, Infinity))
      const [x, y] = toLocal(boat.coordinate)
      const lying = planAt({ x, y, heading: (90 - boat.bearing) * Math.PI / 180 }, plans.get(key))
      const meets = underWay ? movingMeets : stillMeets
      assert.ok(!meets(lying), `${boat.id} (${boat.type}) meets a building: re-run node scripts/boats.mjs ${id}`)
    }
    for (const berth of record.berths ?? []) assert.ok(ids.has(berth.id), berth.id + ' is not shipped')
  })

  test(`${id}: the landing stages’ shelters are among the buildings the boats keep out of`, t => {
    // Drawn as canopies 3–5 m up over the landings' pontoons, from 1997.
    const landings = { 'San Zaccaria': [12.342249, 45.433357], 'Santa Maria del Giglio': [12.332641, 45.431448],
      'San Marcuola': [12.328835, 45.442447], 'Piazzale Roma': [12.318831, 45.438909] }
    if (!['1997', 'today'].includes(id)) return t.skip('no landing stages drawn')
    const meetsBuilding = buildingsMet(id)
    for (const [name, [lng, lat]] of Object.entries(landings)) {
      const [x, y] = toLocal([lng, lat])
      assert.ok(meetsBuilding({ x, y, heading: 0, length: 0.1, beam: 0.1 }), `${id}: the shelter at ${name} is not kept clear`)
    }
  })

  test(`${id}: the moored density and the boats under way fall inside the record’s ranges, or short of a full network`, () => {
    const record = JSON.parse(readFileSync(boatRecordPath(id), 'utf8'))
    const { stats, boats } = JSON.parse(readFileSync(boatOutputPath(id), 'utf8'))
    for (const [kind, rule] of Object.entries(record.moored ?? {})) {
      if (!rule.per100m || !stats.moored[kind]) continue
      const density = stats.moored[kind + 'Placed'] / stats.moored[kind] * 100
      assert.ok(density >= rule.per100m[0] - 0.05 && density <= rule.per100m[2] + 0.05,
        `${id} ${kind}: ${density.toFixed(2)} boats per 100 m of bank, outside ${rule.per100m[0]}–${rule.per100m[2]}`)
    }
    for (const [kind, rule] of Object.entries(record.underWay ?? {})) {
      if (!rule.count) continue
      // The city count excludes the islands, which have their own estimates and totals.
      const placed = boats.map(boatPlacement).filter(boat => boat.rule === 'under-way' && boat.water === kind &&
        !islandBoatAreas.includes(boat.area)).length
      assert.equal(placed, stats.underWay[kind + 'Placed'], `${id} ${kind}: the stats count the boats under way wrong`)
      assert.ok(placed <= rule.count[2], `${id} ${kind}: ${placed} under way, above ${rule.count[0]}–${rule.count[2]}`)
      // Where every boat under way has a route of its own, the water may hold fewer than the record's range, once every
      // place has been tried.
      const full = movesUnderWay(record) && stats.underWay[kind + 'Exhausted'] === true
      assert.ok(placed >= rule.count[0] || full, `${id} ${kind}: ${placed} under way, below ${rule.count[0]}–${rule.count[2]}`)
    }
  })

  test(`${id}: each route runs on the edition’s water through its boat, from turning room to turning room`, t => {
    const { boats, routes } = JSON.parse(readFileSync(boatOutputPath(id), 'utf8'))
    if (!routes) return t.skip('no routes baked yet')
    const record = JSON.parse(readFileSync(boatRecordPath(id), 'utf8'))
    const water = seamlessWater(id)
    const placed = new Map(boats.map(row => [row[0], boatPlacement(row)]))
    const heading = ([ax, ay], [bx, by]) => Math.atan2(bx - ax, by - ay) * 180 / Math.PI
    for (const [boatId, shipped] of Object.entries(routes)) {
      const boat = placed.get(boatId)
      assert.equal(boat?.rule, 'under-way', boatId + ' is not a boat under way')
      const { lengthM, beamM } = record.types[boat.type].form
      const route = shipped.map(([lng, lat]) => toLocal([lng, lat]))
      const onWater = (point, bearing, what) => {
        for (const [x, y] of footprint(point, bearing, lengthM, beamM)) {
          assert.ok(water(x, y), `${boatId} ${what} leaves the water: re-run node scripts/boats.mjs ${id}`)
        }
      }
      assert.ok(route.length >= 2, boatId + ': a route of two vertices or more')
      assert.ok(shipped.every(([, , clear]) => clear >= 0 && clear <= 4), boatId + ': clearM from 0 to 4 m')
      const [bx, by] = toLocal(boat.coordinate)
      const off = Math.min(...route.slice(1).map(([x, y], i) => {
        const [ax, ay] = route[i]
        const along = Math.max(0, Math.min(1, ((bx - ax) * (x - ax) + (by - ay) * (y - ay)) / ((x - ax) ** 2 + (y - ay) ** 2)))
        return Math.hypot(bx - ax - along * (x - ax), by - ay - along * (y - ay))
      }))
      assert.ok(off <= 0.5, `${boatId} lies ${off.toFixed(2)} m off its route`)
      // The hull along each segment at its heading, at points no more than 5 m apart.
      for (let i = 1; i < route.length; i++) {
        const [a, b] = [route[i - 1], route[i]]
        const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5)
        for (let k = 0; k < n; k++) {
          const along = k / n
          onWater([a[0] + (b[0] - a[0]) * along, a[1] + (b[1] - a[1]) * along], heading(a, b), 'under way')
        }
        onWater(b, heading(a, b), 'under way')
      }
      const ends = [[route[0], heading(route[0], route[1])], [route.at(-1), heading(route.at(-2), route.at(-1))]]
      for (const [end, bearing] of ends) {
        for (let k = 0; k <= 12; k++) onWater(end, bearing + 15 * k, 'turning')
      }
    }
  })

  test(`${id}: its boats under way have routes exactly where every type under way has a speed`, () => {
    const { routes, stats } = JSON.parse(readFileSync(boatOutputPath(id), 'utf8'))
    const record = JSON.parse(readFileSync(boatRecordPath(id), 'utf8'))
    assert.equal(Boolean(routes), movesUnderWay(record), id + ': routes')
    assert.equal(Boolean(stats.routes), movesUnderWay(record), id + ': stats.routes')
  })

  test(`${id}: every boat under way moves for an hour, oars and all on deep enough water in its zone, clear of all else`, t => {
    const { boats, routes, stats } = JSON.parse(readFileSync(boatOutputPath(id), 'utf8'))
    if (!routes) return t.skip('no routes baked yet')
    const record = JSON.parse(readFileSync(boatRecordPath(id), 'utf8'))
    const placements = boats.map(boatPlacement)
    for (const [kind, count] of Object.entries(stats.routes)) if (kind.endsWith('Still')) assert.equal(count, 0, `${id}: ${kind}`)
    // Each boat under way as the runtime draws it, in local metres; the runtime's speed-up changes only when it reaches
    // each place, not where it goes.
    const plans = new Map()
    const zones = record.underWay.zones ?? []
    const movers = placements.filter(({ rule }) => rule === 'under-way').map(({ id: boatId, type, coordinate, bearing, water }) => {
      const { form } = record.types[type]
      const { lengthM, speedKmh } = form
      // The water a zone keeps its types to, and the draught the record gives or 0.3 of the freeboard.
      const rings = zones.filter(({ types }) => types.includes(type)).map(({ area }) => area.map(toLocal))
      const zone = rings.length ? (x, y) => rings.some(ring => insideRing([x, y], ring)) : () => true
      const draught = form.draughtM ?? 0.3 * form.freeboardM
      if (!plans.has(type + water)) plans.set(type + water, [drawnPlan(form, water), drawnPlan(form, water, true, Infinity)])
      assert.ok(routes[boatId], boatId + ' has no route')
      assert.ok(speedKmh > 0, boatId + ': its type has no speed')
      const path = routes[boatId].map(([lng, lat]) => toLocal([lng, lat]))
      const route = boatRoute(path, routes[boatId].map(([, , clear]) => clear), {
        length: lengthM, speed: boatSpeed(boatId, speedKmh), start: toLocal(coordinate), heading: (90 - bearing) * Math.PI / 180,
      })
      assert.ok(route, boatId + ' does not move')
      const [plan, whole] = plans.get(type + water)
      return { id: boatId, route, plan, whole, zone, draught }
    })
    const posed = (mover, time) => ({ id: mover.id, ...planAt(boatPose(mover.route, time), mover.plan) })
    // The boats that do not move, filed by 50 m cells.
    const still = new Map()
    const cell = (x, y) => Math.floor(x / 50) + ',' + Math.floor(y / 50)
    for (const { id: boatId, type, coordinate, bearing, rule } of placements) {
      if (rule === 'under-way') continue
      const [x, y] = toLocal(coordinate)
      const { lengthM, beamM } = record.types[type].form
      if (!still.has(cell(x, y))) still.set(cell(x, y), [])
      still.get(cell(x, y)).push({ id: boatId, x, y, heading: (90 - bearing) * Math.PI / 180, length: lengthM, beam: beamM })
    }
    const near = ({ x, y }) => [-1, 0, 1].flatMap(i => [-1, 0, 1].flatMap(j =>
      still.get((Math.floor(x / 50) + i) + ',' + (Math.floor(y / 50) + j)) ?? []))
    // Every half second for an hour no two boats under way meet, nor one under way a still one.
    for (let time = 0; time <= 3600; time += 0.5) {
      const poses = movers.map(mover => posed(mover, time))
      const cells = new Map()
      for (const pose of poses) {
        for (const other of near(pose)) assert.ok(!meet(pose, other), `${pose.id} runs into ${other.id} at ${time} s`)
        const key = Math.floor(pose.x / 30) + ',' + Math.floor(pose.y / 30)
        if (!cells.has(key)) cells.set(key, [])
        cells.get(key).push(pose)
      }
      for (const pose of poses) {
        const [i, j] = [Math.floor(pose.x / 30), Math.floor(pose.y / 30)]
        for (const other of [-1, 0, 1].flatMap(u => [-1, 0, 1].flatMap(v => cells.get((i + u) + ',' + (j + v)) ?? []))) {
          if (other.id > pose.id) assert.ok(!meet(pose, other), `${pose.id} and ${other.id} meet at ${time} s`)
        }
      }
    }
    // And over one period of each boat, every half second, the whole of it stays on water at least as deep as it draws,
    // in its zone, and in no building the edition draws.
    const wet = seamlessWater(id)
    // Its plan meets no water shallower than it draws, read exactly on the edition's polygons.
    const soundings = waterSoundings(id)
    const meetsBuilding = buildingsMet(id)
    for (const mover of movers) {
      for (let time = 0; time < mover.route.period; time += 0.5) {
        const pose = boatPose(mover.route, time)
        const { x, y, heading, length, beam } = planAt(pose, mover.plan)
        for (const [px, py] of footprint([x, y], 90 - heading * 180 / Math.PI, length, beam)) {
          assert.ok(wet(px, py), `${mover.id} leaves the water at ${time} s`)
          assert.ok(mover.zone(px, py), `${mover.id} leaves its zone at ${time} s`)
        }
        const bearing = 90 - heading * 180 / Math.PI
        assert.ok(!soundings.shallower({ x, y, bearing, length, beam }, mover.draught), `${mover.id} runs aground at ${time} s`)
        assert.ok(!meetsBuilding(planAt(pose, mover.whole)), `${mover.id} runs into a building at ${time} s`)
      }
    }
  })

  test(`${id}: a boat’s reader card names its type, its grades and its sources`, () => {
    const { boats } = JSON.parse(readFileSync(boatOutputPath(id), 'utf8'))
    const record = JSON.parse(readFileSync(boatRecordPath(id), 'utf8'))
    for (const rule of ['berth', 'moored', 'under-way']) {
      const row = boats.find(item => item[5] === rule)
      if (!row) continue
      const evidence = boatEvidence(record, boatPlacement(row))
      for (const locale of /** @type {const} */ (['en', 'it'])) {
        const card = boatCard(id, { boat: evidence }, locale)
        assert.ok(card.toLowerCase().includes(escape(record.types[evidence.type].name[locale]).toLowerCase()), row[0] + ': type name')
        for (const { sourceIds } of Object.values(evidence.attributes)) {
          for (const sourceId of sourceIds) assert.ok(card.includes(escape(record.sources[sourceId].url)), row[0] + ': source ' + sourceId)
        }
        // A boat under way adds its motion where its type grades it.
        const motion = rule === 'under-way' && record.types[evidence.type].grades.motion ? 1 : 0
        assert.equal((card.match(/<dt>/g) ?? []).length, 6 + motion, row[0] + ': six graded attributes, and its motion under way')
      }
    }
  })
}

/** Whether two hulls, {x, y, heading, length, beam} in local metres with headings anticlockwise from east, overlap. */
function meet(a, b) {
  const reach = (Math.hypot(a.length, a.beam) + Math.hypot(b.length, b.beam)) / 2
  if ((a.x - b.x) ** 2 + (a.y - b.y) ** 2 >= reach * reach) return false
  const frame = ({ heading }) => [[Math.cos(heading), Math.sin(heading)], [-Math.sin(heading), Math.cos(heading)]]
  const corners = hull => {
    const [[ax, ay], [cx, cy]] = frame(hull)
    return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([s, t]) => [hull.x + (ax * s * hull.length + cx * t * hull.beam) / 2,
      hull.y + (ay * s * hull.length + cy * t * hull.beam) / 2])
  }
  const [ca, cb] = [corners(a), corners(b)]
  return [...frame(a), ...frame(b)].every(([ux, uy]) => {
    const [pa, pb] = [ca, cb].map(points => points.map(([x, y]) => x * ux + y * uy))
    return Math.max(...pa) > Math.min(...pb) && Math.max(...pb) > Math.min(...pa)
  })
}

// The Arsenale's dry docks, each found on the edition's own water: from a point inside the dock to its mouth, which
// closes it. A dock the edition draws as open lagoon is skipped.
const docks = [
  { inside: [12.3596114, 45.4380262], mouth: [[12.360368, 45.437273], [12.360752, 45.437408]] },
  { inside: [12.3589742, 45.4371724], mouth: [[12.359637, 45.436869], [12.359919, 45.436958]] },
  { inside: [12.3617, 45.4395], mouth: [[12.361985, 45.438002], [12.362485, 45.438074]] },
]

/** The 1 m cells of a dock's water, as "x,y" keys in local metres, or undefined if its water runs on beyond 160 m. */
function dockWater(water, { inside, mouth }) {
  const [[ax, ay], [bx, by]] = mouth.map(toLocal)
  const closed = (x, y) => {
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)))
    return Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)) < 1.5
  }
  const [sx, sy] = toLocal(inside).map(Math.floor)
  const cells = new Set([sx + ',' + sy])
  const queue = [[sx, sy]]
  while (queue.length) {
    const [x, y] = queue.pop()
    if (Math.hypot(x - sx, y - sy) > 160) return undefined
    for (const [u, v] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      if (cells.has(u + ',' + v) || !water(u + 0.5, v + 0.5) || closed(u + 0.5, v + 0.5)) continue
      cells.add(u + ',' + v)
      queue.push([u, v])
    }
  }
  return cells
}

test('from c. 1886 the Arsenale’s dry docks hold no moored boat or boat under way', () => {
  for (const id of dryDockEditions.filter(edition => editions.includes(edition))) {
    const { water } = editionContext(id)
    const record = JSON.parse(readFileSync(boatRecordPath(id), 'utf8'))
    const found = docks.map(dock => dockWater(water, dock)).filter(Boolean)
    assert.ok(found.length >= 2, id + ': the finger docks are found')
    const { boats } = JSON.parse(readFileSync(boatOutputPath(id), 'utf8'))
    for (const boat of boats.map(boatPlacement).filter(({ rule }) => rule !== 'berth')) {
      const { lengthM, beamM } = record.types[boat.type].form
      for (const [x, y] of footprint(toLocal(boat.coordinate), boat.bearing, lengthM, beamM)) {
        const cell = Math.floor(x) + ',' + Math.floor(y)
        assert.ok(!found.some(cells => cells.has(cell)), `${boat.id} lies in a dry dock`)
      }
    }
  }
})
