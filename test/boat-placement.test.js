import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import {
  boatRecordPath, buildingIndex, depthIndex, footprint, landingShelter, movesUnderWay, placeBoats, routeBoats, stations, toLngLat,
  waterClass,
} from '../scripts/boats.mjs'
import { boatTriangles } from '../src/boat-forms.js'
import { boatPose, boatRoute, routeHeading } from '../src/boat-motion.js'

// A rio 10 m wide running east for 200 m, crossed by a bridge at 100–104 m, opens into a basin 400 m across.
const rio = (x, y) => x >= 0 && x <= 200 && y >= 0 && y <= 10
const basin = (x, y) => x > 200 && x <= 600 && y >= -200 && y <= 200
const context = {
  water: (x, y) => rio(x, y) || basin(x, y),
  blocked: (x, y) => x >= 100 && x <= 104 && y >= -1 && y <= 11,
  areaAt: (x, y) => x > -50 && x < 650 && y > -250 && y < 250 ? 'castello' : undefined,
  nearestArea: () => 'castello',
  shores: [
    [[0, 0], [200, 0]], [[0, 10], [200, 10]],
    [[200, 0], [200, -200]], [[200, 10], [200, 200]],
  ],
}
const grade = { grade: 'C', reason: { en: 'x', it: 'x' }, sourceIds: ['s'] }
const record = {
  edition: '1500',
  types: {
    gondola: { form: { hull: 'gondola', lengthM: 11, beamM: 1.4, freeboardM: 0.5, colours: { hull: '#000000' } } },
    galley: { form: { hull: 'galley', lengthM: 40, beamM: 5, freeboardM: 1.5, colours: { hull: '#000000' } } },
  },
  moored: { rio: { per100m: [2, 4, 6], mix: { gondola: 1 } }, open: { per100m: [1, 2, 3], mix: { gondola: 0.5, galley: 0.5 } }, ...grade },
  underWay: { open: { count: [1, 3, 5], mix: { gondola: 1 } }, ...grade },
  berths: [
    { id: '1500-galley', type: 'galley', coordinate: toLngLat([400, 0]), bearing: 90, position: grade },
  ],
}

function separated(a, b) {
  const corners = boat => footprint([boat.x, boat.y], boat.bearing, boat.length, boat.beam).slice(1)
  const axes = [a, b].flatMap(({ bearing }) => {
    const along = [Math.sin(bearing * Math.PI / 180), Math.cos(bearing * Math.PI / 180)]
    return [along, [along[1], -along[0]]]
  })
  return axes.some(([ux, uy]) => {
    const [pa, pb] = [corners(a), corners(b)].map(points => points.map(([x, y]) => x * ux + y * uy))
    return Math.max(...pa) <= Math.min(...pb) || Math.max(...pb) <= Math.min(...pa)
  })
}

test('water is a rio below 25 m across, a canal below 90 m and open beyond', () => {
  assert.deepEqual([3, 24.9, 25, 89, 90, 400].map(waterClass), ['rio', 'rio', 'canal', 'canal', 'open', 'open'])
})

test('every boat lies wholly on the water, clear of the bridge and of every other boat', () => {
  const { boats } = placeBoats(record, context)
  assert.ok(boats.length > 10)
  for (const boat of boats) {
    for (const [x, y] of footprint([boat.x, boat.y], boat.bearing, boat.length, boat.beam)) {
      assert.ok(context.water(x, y), boat.id + ' lies on land')
      assert.ok(!context.blocked(x, y), boat.id + ' lies under the bridge')
    }
  }
  for (let i = 0; i < boats.length; i++) {
    for (let j = i + 1; j < boats.length; j++) assert.ok(separated(boats[i], boats[j]), boats[i].id + ' overlaps ' + boats[j].id)
  }
})

test('the rio’s banks carry the recorded density, its boats moored along them', () => {
  const { boats, stats } = placeBoats(record, context)
  assert.equal(stats.moored.rio, 400)
  const moored = boats.filter(boat => boat.rule === 'moored' && boat.water === 'rio')
  // 4 per 100 m of bank along both 200 m banks.
  assert.equal(moored.length, 16)
  assert.equal(stats.moored.rioPlaced, 16)
  for (const boat of moored) assert.ok([90, 270].includes(Math.round(boat.bearing)), boat.id + ' lies across the rio')
})

test('a recorded vessel keeps its place on open water, and one recorded on land moves to the nearest water', () => {
  const { boats } = placeBoats(record, context)
  const galley = boats.find(({ id }) => id === '1500-galley')
  assert.equal(galley.nudgedM, 0)
  assert.ok(Math.abs(galley.x - 400) < 0.5 && Math.abs(galley.y) < 0.5)
  const onLand = { ...record, berths: [{ ...record.berths[0], coordinate: toLngLat([180, 40]) }] }
  const moved = placeBoats(onLand, context).boats.find(({ id }) => id === '1500-galley')
  assert.ok(moved.nudgedM > 0)
  for (const [x, y] of footprint([moved.x, moved.y], moved.bearing, moved.length, moved.beam)) assert.ok(context.water(x, y))
})

test('boats under way keep off the banks, and the placement repeats exactly', () => {
  const first = placeBoats(record, context)
  const underWay = first.boats.filter(boat => boat.rule === 'under-way')
  assert.equal(underWay.length, 3)
  for (const boat of underWay) assert.ok(boat.x - 200 >= 15 - boat.beam, boat.id + ' hugs the bank')
  assert.deepEqual(placeBoats(record, context).boats.map(({ id, x, y }) => [id, x, y]), first.boats.map(({ id, x, y }) => [id, x, y]))
})

test('a keeled vessel under way keeps to deep water, while small boats cross the flats', () => {
  // The basin's southern half is a mudflat: water, but too shallow for a galley.
  const flats = { ...context, deep: (x, y) => context.water(x, y) && !(x > 200 && y < 0) }
  const galleys = { ...record, berths: [], moored: undefined,
    underWay: { open: { count: [10, 20, 30], mix: { galley: 0.5, gondola: 0.5 } }, ...grade } }
  const { boats } = placeBoats(galleys, flats)
  const underWay = boats.filter(boat => boat.rule === 'under-way')
  assert.ok(underWay.some(boat => boat.type === 'gondola' && boat.y < 0), 'small boats cross the flats')
  for (const boat of underWay.filter(({ type }) => type === 'galley')) {
    for (const [x, y] of footprint([boat.x, boat.y], boat.bearing, boat.length, boat.beam)) assert.ok(flats.deep(x, y), boat.id + ' runs aground')
  }
})

test('a closed yard holds only the vessels placed one by one', () => {
  // The basin north of the rio's mouth is a walled yard, with a galley laid up in it.
  const yard = (x, y) => x >= 200 && y > 20
  const laidUp = { ...record, berths: [{ ...record.berths[0], id: '1500-yard-galley', coordinate: toLngLat([300, 100]) }] }
  const { boats } = placeBoats(laidUp, { ...context, yard })
  const inside = boats.filter(boat => footprint([boat.x, boat.y], boat.bearing, boat.length, boat.beam).some(([x, y]) => yard(x, y)))
  assert.deepEqual(inside.map(({ id }) => id), ['1500-yard-galley'])
  assert.ok(boats.some(boat => boat.rule === 'moored' && boat.x > 200), 'moored boats stay on the basin outside the yard')
})

test('a hull clears land that lies between the points of its outline', () => {
  // A post of land 0.6 m across under the galley's side, midway between the old probes at every 10 m.
  const post = (x, y) => x >= 404.7 && x <= 405.3 && y >= 2.2 && y <= 2.8
  const posted = { ...context, water: (x, y) => context.water(x, y) && !post(x, y) }
  const galley = placeBoats({ ...record, moored: undefined, underWay: undefined }, posted).boats.find(({ id }) => id === '1500-galley')
  const along = [Math.sin(galley.bearing * Math.PI / 180), Math.cos(galley.bearing * Math.PI / 180)]
  for (let s = -galley.length / 2; s <= galley.length / 2; s += 0.25) {
    for (let t = -galley.beam / 2; t <= galley.beam / 2; t += 0.25) {
      const [x, y] = [galley.x + along[0] * s + along[1] * t, galley.y + along[1] * s - along[0] * t]
      assert.ok(posted.water(x, y), `the galley covers land at ${x.toFixed(2)}, ${y.toFixed(2)}`)
    }
  }
})

// ---- Routes for the boats under way ----

// The bake reads a boat under way as the runtime draws it, so each form carries what its drawing needs.
const drawn = { freeboardM: 0.5, colours: { hull: '#000000' } }
const kinds = {
  gondola: { form: { ...drawn, hull: 'gondola', lengthM: 11, beamM: 1.4, speedKmh: 4.5 } },
  topo: { form: { ...drawn, hull: 'flat', lengthM: 10, beamM: 2.6, speedKmh: 3.5 } },
  trabaccolo: {
    form: { ...drawn, hull: 'round', lengthM: 10, beamM: 3, masts: [{ at: 0.5, heightM: 9, rig: 'lug' }], speedKmh: 6 },
  },
  galley: { form: { ...drawn, hull: 'galley', lengthM: 40, beamM: 5, freeboardM: 1.5, speedKmh: 5 } },
}
const fleetRecord = { edition: '1846', types: kinds }
/** A boat as placeBoats returns it. */
const vessel = (id, type, x, y, bearing, rule = 'under-way', water = 'rio') =>
  ({ id, type, x, y, bearing, rule, water, area: 'castello', nudgedM: 0,
    length: kinds[type].form.lengthM, beam: kinds[type].form.beamM })
const headingOf = ([ax, ay], [bx, by]) => Math.atan2(bx - ax, by - ay) * 180 / Math.PI

/** Check a route against its boat, the water and the boats it must keep clear of, and return its length. */
function checkRoute(route, boat, water, others) {
  const hull = (x, y, bearing) => ({ x, y, bearing, length: boat.length, beam: boat.beam })
  const holds = (point, bearing, what) => {
    const moving = hull(point[0], point[1], bearing)
    for (const [x, y] of footprint(point, bearing, boat.length, boat.beam)) {
      assert.ok(water(x, y), `${boat.id} ${what} leaves the water at ${x.toFixed(2)}, ${y.toFixed(2)}`)
    }
    for (const other of others) assert.ok(separated(moving, other), `${boat.id} ${what} meets ${other.id}`)
  }
  assert.ok(route.some(([x, y]) => Math.hypot(x - boat.x, y - boat.y) < 0.5), boat.id + ' is not on its route')
  let length = 0
  for (let i = 1; i < route.length; i++) {
    const [a, b] = [route[i - 1], route[i]]
    const span = Math.hypot(b[0] - a[0], b[1] - a[1])
    length += span
    // The bake reads the hull at these points, no more than 5/3 m apart.
    const n = 3 * Math.ceil(span / 5)
    for (let k = 0; k <= n; k++) {
      const t = k / n
      holds([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], headingOf(a, b), 'under way')
    }
  }
  // Each end has room to turn about the centre through 180°.
  const ends = [[route[0], headingOf(route[0], route[1])], [route.at(-1), headingOf(route.at(-2), route.at(-1))]]
  for (const [end, bearing] of ends) {
    for (let k = 0; k <= 12; k++) holds(end, bearing + 15 * k, 'turning')
  }
  // The centre may move sideways by clearM either way at each vertex, and along each segment by the lesser clearM of
  // its two ends.
  for (const [, , clear] of route) {
    assert.ok(clear >= 0 && clear <= 4 && Math.round(clear * 10) === clear * 10, `${boat.id}: clearM ${clear}`)
  }
  for (let i = 1; i < route.length; i++) {
    const [a, b] = [route[i - 1], route[i]]
    const bearing = headingOf(a, b)
    const across = [Math.cos(bearing * Math.PI / 180), -Math.sin(bearing * Math.PI / 180)]
    const clear = Math.min(a[2], b[2])
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)
    for (let k = 0; k <= n; k++) {
      const [x, y] = [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]
      for (const s of [-clear, clear]) holds([x + across[0] * s, y + across[1] * s], bearing, `moved ${s} m sideways`)
    }
    for (const [x, y, own] of [a, b]) {
      for (const s of [-own, own]) holds([x + across[0] * s, y + across[1] * s], bearing, `moved ${s} m sideways`)
    }
  }
  return length
}

// A rio 8 m wide runs east for 300 m from a basin 100 m across into a canal 40 m wide.
const basinWest = (x, y) => x >= -100 && x < 0 && y >= -50 && y <= 60
const rioEast = (x, y) => x >= 0 && x <= 300 && y >= 0 && y <= 8
const canalEast = (x, y) => x > 300 && x <= 340 && y >= -100 && y <= 100
const rioWorld = { water: (x, y) => basinWest(x, y) || rioEast(x, y) || canalEast(x, y), blocked: () => false }

test('a boat in a rio runs down its midline, and its route ends just inside the wider water at each end', () => {
  const gondola = vessel('g', 'gondola', 150, 4, 90)
  const { routes, stats } = routeBoats(fleetRecord, rioWorld, [gondola])
  assert.deepEqual(stats, { rio: 1, rioStill: 0 })
  const route = routes.g
  checkRoute(route, gondola, rioWorld.water, [])
  for (const [x, y] of route.filter(([x]) => x > 5 && x < 295)) {
    assert.ok(Math.abs(y - 4) < 0.3, `${x.toFixed(1)}, ${y.toFixed(2)} is off the midline`)
  }
  // From astern to ahead, ending inside the basin and the canal but not far out into them.
  assert.ok(route[0][0] < 0 && route[0][0] > -15, 'the route ends at ' + route[0][0].toFixed(1) + ' in the basin')
  assert.ok(route.at(-1)[0] > 300 && route.at(-1)[0] < 315, 'the route ends at ' + route.at(-1)[0].toFixed(1) + ' in the canal')
  // Away from the moored boats the centre may move almost to the banks, up to 4 m.
  assert.ok(route.some(([x, , clear]) => x > 20 && x < 280 && clear >= 3), 'clearM is too tight in an empty rio')
})

test('a route keeps clear of the moored boats, easing past one that juts out, and its clearM narrows beside them', () => {
  // All moored 0.8 m off the south bank, the topo jutting out the furthest.
  const gondola = vessel('g', 'gondola', 150, 4, 90)
  const moored = [
    ...[40, 70, 100].map(x => vessel('m' + x, 'gondola', x, 1.5, 90, 'moored')),
    vessel('topo', 'topo', 230, 2.1, 270, 'moored'),
  ]
  const { routes } = routeBoats(fleetRecord, rioWorld, [gondola, ...moored])
  const route = routes.g
  checkRoute(route, gondola, rioWorld.water, moored)
  assert.ok(route.some(([x, y]) => x > 222 && x < 238 && y > 4.3), 'the route does not ease past the topo')
  const beside = route.filter(([x]) => x > 40 && x < 100).map(([, , clear]) => clear)
  assert.ok(beside.length && Math.max(...beside) < 1.5, 'clearM beside the moored gondolas: ' + beside.join(', '))
})

test('a route follows a bend', () => {
  // A rio 10 m wide bends through a quarter circle of radius 65 m about the origin, between two basins.
  const arc = (x, y) => x >= 0 && y >= 0 && Math.hypot(x, y) >= 60 && Math.hypot(x, y) <= 70
  const water = (x, y) => arc(x, y) || (x >= 30 && x <= 100 && y >= -60 && y < 0) || (x >= -60 && x < 0 && y >= 30 && y <= 100)
  const gondola = vessel('g', 'gondola', 65 * Math.SQRT1_2, 65 * Math.SQRT1_2, 315)
  const route = routeBoats(fleetRecord, { water, blocked: () => false }, [gondola]).routes.g
  checkRoute(route, gondola, water, [])
  assert.ok(route[0][1] < 0 && route.at(-1)[0] < 0, 'the route runs from basin to basin')
  // Clear of where the bend opens into the basins, the route keeps to its midline.
  for (const [x, y] of route.filter(([x, y]) => Math.abs(Math.atan2(y, x) * 180 / Math.PI - 45) < 30)) {
    assert.ok(Math.abs(Math.hypot(x, y) - 65) < 0.75, `${x.toFixed(1)}, ${y.toFixed(1)} is off the bend’s midline`)
  }
})

test('a gondola passes under a bridge, while a masted boat stops before it with room to turn', () => {
  // A rio 20 m wide between two basins, crossed by a bridge at 200–204 m, which each boat has to itself in turn.
  const water = (x, y) => x >= -100 && x <= 400 && ((y >= 0 && y <= 20) || ((x < 0 || x > 300) && y >= -50 && y <= 70))
  const bridges = (x, y) => x >= 200 && x <= 204 && y >= -1 && y <= 21
  const world = { water, blocked: bridges, bridges }
  const gondola = vessel('g', 'gondola', 100, 10, 90)
  const masted = vessel('t', 'trabaccolo', 150, 10, 90)
  const routes = { ...routeBoats(fleetRecord, world, [gondola]).routes, ...routeBoats(fleetRecord, world, [masted]).routes }
  checkRoute(routes.g, gondola, water, [])
  assert.ok(routes.g.some(([x]) => x < 200) && routes.g.some(([x]) => x > 204), 'the gondola does not pass under the bridge')
  checkRoute(routes.t, masted, (x, y) => water(x, y) && !bridges(x, y), [])
  assert.ok(routes.t.every(([x]) => x + masted.length / 2 < 200), 'the masted boat runs under the bridge')
  assert.ok(routes.t.at(-1)[0] > 180, 'the masted boat stops well short of the bridge, at ' + routes.t.at(-1)[0].toFixed(1))
})

/** A building as a rectangle of local metres, [west, south, east, north]: its polygon, and the same as a boat-like box. */
function block([x0, y0, x1, y1]) {
  return {
    polygon: { rings: [[[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]], box: [x0, y0, x1, y1] },
    rectangle: { x: (x0 + x1) / 2, y: (y0 + y1) / 2, bearing: 90, length: x1 - x0, beam: y1 - y0 },
  }
}

test('a gondola passes under bridges, but never through a building that stands on the water by one', () => {
  // A rio 20 m wide between two basins, crossed by a bridge at 200–204 m, with a building over its southern 12 m there.
  const water = (x, y) => x >= -100 && x <= 400 && ((y >= 0 && y <= 20) || ((x < 0 || x > 300) && y >= -50 && y <= 70))
  const bridges = (x, y) => x >= 200 && x <= 204 && y >= -1 && y <= 21
  const building = block([200, -1, 204, 12])
  const world = { water, blocked: bridges, bridges, buildings: buildingIndex([building.polygon]) }
  const gondola = vessel('g', 'gondola', 100, 10, 90)
  const route = routeBoats(fleetRecord, world, [gondola]).routes.g
  assert.ok(route, 'the gondola has no route')
  for (const pose of poses(gondola, route, 0.25)) {
    assert.ok(separated(pose, building.rectangle), 'the gondola runs into the building')
  }
})

test('a raised piece over the water is a landing’s shelter if it touches one bank or none, not if it spans the rio', () => {
  // A rio 20 m wide, its banks y = 0 and y = 20, open to the east into a basin.
  const water = (x, y) => (y > 0 && y < 20) || x > 100
  const piece = ([x0, y0, x1, y1]) => [[[[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]]]
  assert.equal(landingShelter(piece([40, 2, 52, 8]), water), true, 'a pontoon’s shelter off the bank')
  assert.equal(landingShelter(piece([40, -1, 52, 8]), water), true, 'a shelter against one bank')
  assert.equal(landingShelter(piece([40, -2, 44, 22]), water), false, 'a room spanning the rio, on land at both ends')
  assert.equal(landingShelter(piece([40, -10, 52, 1]), water), false, 'a canopy mostly over the quay')
  // A shelter cut in two where a tile ends is read whole: neither half's cut edge counts as a bank.
  const halves = [piece([40, -1, 47, 8])[0], piece([45, -1, 52, 8])[0]]
  assert.equal(landingShelter(halves, water), true, 'a shelter cut by a tile')
  const spanHalves = [piece([40, -2, 44, 12])[0], piece([40, 10, 44, 22])[0]]
  assert.equal(landingShelter(spanHalves, water), false, 'a span cut by a tile')
})

test('a boat keeps clear of a building that lies between the points its outline is read at', () => {
  // A post 0.2 m square under the galley's place, between the half-metre points of its footprint.
  const post = block([405.15, 0.15, 405.35, 0.35])
  const withPost = { ...context, buildings: buildingIndex([post.polygon]) }
  const { boats } = placeBoats({ ...record, moored: undefined, underWay: undefined }, withPost)
  const galley = boats.find(({ id }) => id === '1500-galley')
  assert.ok(galley.nudgedM > 0, 'the galley lies over the post')
  assert.ok(separated(galley, post.rectangle), 'the galley meets the post')
  // And a gondola under way across open water stops short of such a post on its line.
  const water = (x, y) => x >= -400 && x <= 400 && y >= -200 && y <= 200
  const onLine = block([100.15, 0.05, 100.35, 0.25])
  const gondola = vessel('s', 'gondola', 0, 0, 90, 'under-way', 'open')
  const world = { water, blocked: () => false, buildings: buildingIndex([onLine.polygon]) }
  const { routes } = routeBoats(fleetRecord, world, [gondola])
  assert.ok(routes.s, 'the gondola has no route')
  for (const pose of poses(gondola, routes.s, 0.25)) {
    assert.ok(separated(pose, onLine.rectangle), 'the gondola runs into the post')
  }
})

test('a route is read no more than half a metre and 1° of heading apart, however its chord turns', () => {
  // A zigzag of short legs, whose chord over the boat's length turns unevenly between its vertices.
  const path = [[0, 0], [20, 0], [24, 6], [30, 6], [33, 1], [60, 1], [61, 20], [90, 22]]
  const route = boatRoute(path, path.map(() => 0), { length: 11, speed: 1, start: path[0], heading: 0 })
  const distances = stations(route, 0, route.total)
  assert.equal(distances[0], 0)
  assert.equal(distances.at(-1), route.total)
  for (let k = 1; k < distances.length; k++) {
    const [a, b] = [distances[k - 1], distances[k]]
    assert.ok(b > a && b - a <= 0.5 + 1e-9, `stations ${a} and ${b}`)
    // Within each step the heading turns one way: checked finely, it never strays more than 1° from where it started.
    const start = routeHeading(route, a)
    for (let t = 0; t <= 1; t += 0.05) {
      const heading = routeHeading(route, a + (b - a) * t)
      const turn = Math.abs(Math.atan2(Math.sin(heading - start), Math.cos(heading - start)))
      assert.ok(turn <= Math.PI / 180 + 1e-9, `the heading turns ${(turn * 180 / Math.PI).toFixed(2)}° between ${a} and ${b}`)
    }
  }
})

test('a keeled boat under way keeps to the deep channel, while a small boat crosses the flats', () => {
  // Open water 800 m across, deep only along a channel 50 m wide, room for the galley to turn, that ends 100 m east.
  const water = (x, y) => x >= -400 && x <= 400 && y >= -200 && y <= 200
  const deep = (x, y) => water(x, y) && x <= 100 && Math.abs(y) <= 25
  const galley = vessel('k', 'galley', 0, 0, 90, 'under-way', 'open')
  const gondola = vessel('s', 'gondola', 0, 50, 90, 'under-way', 'open')
  const { routes, stats } = routeBoats(fleetRecord, { water, deep, blocked: () => false }, [galley, gondola])
  assert.deepEqual(stats, { open: 2, openStill: 0 })
  checkRoute(routes.k, galley, deep, [])
  assert.ok(routes.k.at(-1)[0] + galley.length / 2 <= 100 && routes.k[0][0] > -300.5, 'the galley leaves the channel')
  checkRoute(routes.s, gondola, water, [])
  assert.ok(routes.s.at(-1)[0] > 290 && routes.s[0][0] < -290, 'the gondola runs straight for 300 m each way')
})

test('a boat under way keeps to water at least as deep as it draws, 0.3 of its freeboard where the record gives none', () => {
  // Open water 800 m across, with a flat 15 cm deep from 100 m to 200 m east. A cargo boat with 0.6 m of freeboard
  // draws 0.18 m and stops short of it; a barca with 0.4 m draws 0.12 m and crosses it.
  const types = {
    cargo: { form: { ...drawn, hull: 'flat', lengthM: 12, beamM: 3, freeboardM: 0.6, speedKmh: 3 } },
    barca: { form: { ...drawn, hull: 'flat', lengthM: 7, beamM: 1.6, freeboardM: 0.4, speedKmh: 5 } },
  }
  const water = (x, y) => x >= -400 && x <= 400 && y >= -200 && y <= 200
  const depth = x => x >= 100 && x <= 200 ? 0.15 : 3
  const boat = (id, type, y) => ({ id, type, x: 0, y, bearing: 90, rule: 'under-way', water: 'open', area: 'castello', nudgedM: 0,
    length: types[type].form.lengthM, beam: types[type].form.beamM })
  const boats = [boat('c', 'cargo', 0), boat('b', 'barca', 50)]
  const { routes } = routeBoats({ types }, { water, depth, blocked: () => false }, boats)
  const ahead = route => Math.max(...route.map(([x]) => x))
  assert.ok(ahead(routes.c) + 6 + 1.5 <= 100, 'the cargo boat runs onto the flat, to ' + ahead(routes.c).toFixed(1))
  assert.ok(ahead(routes.b) > 200, 'the barca does not cross the flat')
})

/** A rectangle of local metres as a surface's rings. */
const square = ([x0, y0, x1, y1]) => [[[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]]

test('each pose keeps off water shallower than it draws, read exactly on the polygons in the order they are painted', () => {
  // Open water 3 m deep, whatever the raster the route is searched on reads. A cargo boat 12 m long draws 0.18 m.
  const types = { cargo: { form: { ...drawn, hull: 'flat', lengthM: 12, beamM: 3, freeboardM: 0.6, speedKmh: 3 } } }
  const water = (x, y) => x >= -400 && x <= 400 && y >= -200 && y <= 200
  const sea = { rings: square([-400, -200, 400, 200]), water: true, depth: 3 }
  const boat = { id: 'c', type: 'cargo', x: 0, y: 0, bearing: 90, rule: 'under-way', water: 'open', area: 'castello', nudgedM: 0,
    length: 12, beam: 3 }
  const ahead = surfaces => {
    const world = { water, depth: () => 3, soundings: depthIndex(surfaces), blocked: () => false }
    return Math.max(...routeBoats({ types }, world, [boat]).routes.c.map(([x]) => x))
  }
  // Turning at its end, the boat sweeps a circle as wide as its corners reach.
  const turning = Math.hypot(6, 1.5)
  // A flat 15 cm deep from 100 m to 200 m east.
  assert.ok(ahead([sea, { rings: square([100, -200, 200, 200]), water: true, depth: 0.15 }]) + turning <= 100,
    'the cargo boat runs onto the flat')
  // A shoal 5 cm across, 15 cm deep, on its line between the points its outline and footprint are read at.
  const shoal = { rings: square([100.2, 0.22, 100.25, 0.27]), water: true, depth: 0.15 }
  assert.ok(ahead([sea, shoal]) + turning <= 100.2, 'the cargo boat runs over the shoal')
  // The same shoal under a deeper channel painted after it is deep, and the boat runs on its full 300 m.
  const channel = { rings: square([90, -10, 110, 10]), water: true, depth: 2 }
  assert.ok(ahead([sea, shoal, channel]) > 290, 'the channel over the shoal is read shallow')
})

test('a route that doubles back on itself has no stations, as its heading folds where no halving reaches', () => {
  const path = [[0, 0], [10, 0], [0, 0]]
  const route = boatRoute(path, path.map(() => 0), { length: 11, speed: 1, start: path[0], heading: 0 })
  assert.equal(stations(route, 0, route.total), undefined)
})

test('quotas add up to the target even where the mix’s shares add up to a little less than 1', () => {
  const open = { ...network, water: (x, y) => through(x, y) || basins(x, y), shores: network.shores.slice(2) }
  const short = { ...rii, underWay: { ...rii.underWay, rio: { count: [1, 100, 200], mix: { gondola: 0.495, topo: 0.495 } } } }
  const { rioTypes } = placeBoats(short, open).stats.underWay
  assert.deepEqual(Object.values(rioTypes).map(([, quota]) => quota), [50, 50])
})

test('a type the record gives a zone is placed under way only in it, and keeps its whole route and turns there', () => {
  // On the basin east of the rio, the ships keep to its southern part.
  const types = {
    gondola: kinds.gondola,
    ship: { form: { ...drawn, hull: 'flat', lengthM: 16, beamM: 4, speedKmh: 5 } },
  }
  const area = [[200, -200], [600, -200], [600, -20], [200, -20], [200, -200]].map(toLngLat)
  const zoned = { edition: '1846', types, underWay: { open: { count: [2, 6, 8], mix: { gondola: 0.5, ship: 0.5 } },
    zones: [{ types: ['ship'], name: { en: 'x', it: 'x' }, area }], ...grade } }
  const { boats, stats, routes } = placeBoats(zoned, context)
  assert.deepEqual(stats.underWay.openTypes, { gondola: [3, 3], ship: [3, 3] })
  assert.ok(boats.some(boat => boat.type === 'gondola' && boat.y > 0), 'the zone keeps the gondolas out of the north')
  for (const boat of boats.filter(({ type }) => type === 'ship')) {
    for (const pose of poses(boat, routes[boat.id], 0.25)) {
      for (const [x, y] of footprint([pose.x, pose.y], pose.bearing, pose.length, pose.beam)) {
        assert.ok(x >= 200 && x <= 600 && y >= -200 && y <= -20, `${boat.id} leaves its zone at ${x.toFixed(1)}, ${y.toFixed(1)}`)
      }
    }
  }
  assert.deepEqual(placeBoats(zoned, context), placeBoats(zoned, context))
})

test('a boat with no room to turn at one end stays still, and the routes repeat exactly', () => {
  // The rio ends blind 30 m east of the boat: no room to turn there, so no route.
  const blind = { water: (x, y) => basinWest(x, y) || (x >= 0 && x <= 180 && y >= 0 && y <= 8), blocked: () => false }
  const { routes, stats } = routeBoats(fleetRecord, blind, [vessel('g', 'gondola', 150, 4, 90)])
  assert.deepEqual([routes, stats], [{}, { rio: 0, rioStill: 1 }])
  const boats = [vessel('g', 'gondola', 150, 4, 90), vessel('m', 'gondola', 70, 6.5, 90, 'moored')]
  assert.deepEqual(routeBoats(fleetRecord, rioWorld, boats), routeBoats(fleetRecord, rioWorld, boats))
})

test('a route ends where the boat has room to turn, short of a blind end', () => {
  // The rio widens into a pool 15 m across at 200–215 m, then runs on 65 m to a blind end.
  const pool = (x, y) => x >= 200 && x <= 215 && y >= -3.5 && y <= 11.5
  const water = (x, y) => basinWest(x, y) || (x >= 0 && x <= 280 && y >= 0 && y <= 8) || pool(x, y)
  const gondola = vessel('g', 'gondola', 150, 4, 90)
  const route = routeBoats(fleetRecord, { water, blocked: () => false }, [gondola]).routes.g
  checkRoute(route, gondola, water, [])
  const end = route.at(-1)[0]
  assert.ok(end > 200 && end < 215, 'the route ends at ' + end.toFixed(1) + ', not in the pool')
  // Every pose the runtime gives it, every quarter metre and every degree or so through the turns, keeps to the water.
  for (const pose of poses(gondola, route, 0.25)) {
    for (const [x, y] of footprint([pose.x, pose.y], pose.bearing, pose.length, pose.beam)) {
      assert.ok(water(x, y), `the gondola leaves the water at ${x.toFixed(2)}, ${y.toFixed(2)}`)
    }
  }
})

// ---- Each boat under way on its own water ----

/** Every pose the runtime gives a boat on its route, at a metre a second, every `step` seconds of a period. */
function poses(boat, route, step) {
  const motion = boatRoute(route.map(([x, y]) => [x, y]), route.map(([, , clear]) => clear),
    { length: boat.length, speed: 1, start: [boat.x, boat.y], heading: (90 - boat.bearing) * Math.PI / 180 })
  return Array.from({ length: Math.ceil(motion.period / step) }, (_, k) => {
    const { x, y, heading } = boatPose(motion, k * step)
    return { x, y, bearing: 90 - heading * 180 / Math.PI, length: boat.length, beam: boat.beam }
  })
}

/** Whether any pose of one route meets any pose of another. */
function corridorsMeet(a, b) {
  const cells = new Map()
  for (const pose of b) {
    const key = Math.floor(pose.x / 20) + ',' + Math.floor(pose.y / 20)
    if (!cells.has(key)) cells.set(key, [])
    cells.get(key).push(pose)
  }
  return a.some(pose => [-1, 0, 1].some(i => [-1, 0, 1].some(j =>
    (cells.get((Math.floor(pose.x / 20) + i) + ',' + (Math.floor(pose.y / 20) + j)) ?? []).some(other =>
      Math.hypot(pose.x - other.x, pose.y - other.y) < (pose.length + other.length) / 2 + 1 && !separated(pose, other)))))
}

// Three rii 8 m wide run 120 m between two basins; a fourth, longer than all three, is closed at both ends.
const through = (x, y) => x >= 0 && x <= 120 && [-40, 0, 40].some(y0 => y >= y0 && y <= y0 + 8)
const basins = (x, y) => (x >= -100 && x < 0 || x > 120 && x <= 220) && y >= -60 && y <= 60
const blind = (x, y) => x >= 0 && x <= 600 && y >= 200 && y <= 208
const network = {
  water: (x, y) => through(x, y) || basins(x, y) || blind(x, y), blocked: () => false, areaAt: () => 'castello',
  nearestArea: () => 'castello',
  shores: [[[0, 200], [600, 200]], [[0, 208], [600, 208]],
    ...[-40, 0, 40].flatMap(y0 => [[[0, y0], [120, y0]], [[0, y0 + 8], [120, y0 + 8]]])],
}
const rii = { edition: '1846', types: kinds, underWay: { rio: { count: [1, 3, 5], mix: { gondola: 1 } }, ...grade } }

test('a boat under way is placed only where it has a route, and the next place is tried instead', () => {
  const world = network
  const { boats, stats, routes } = placeBoats(rii, world)
  assert.deepEqual(stats.underWay, { rio: 3, rioPlaced: 3, rioTypes: { gondola: [3, 3] } })
  assert.deepEqual(stats.routes, { rio: 3, rioStill: 0 })
  // One boat in each rio that runs through, none in the blind one, and each with its route.
  assert.deepEqual(boats.map(boat => Math.round((boat.y - 4) / 40)).sort(), [-1, 0, 1])
  for (const boat of boats) checkRoute(routes[boat.id], boat, world.water, [])
})

test('the longer type takes the wide rii first, and each type keeps to its quota of the mix, short where room runs out', () => {
  // Five rii run 120 m between two basins: two 8 m wide, room for a barge or a sandolo, and three 3 m wide, room for a
  // sandolo alone.
  const wide = [-40, 40]
  const narrow = [-80, 0, 80]
  const rio = (x, y) => x >= 0 && x <= 120 && (wide.some(y0 => y >= y0 && y <= y0 + 8) || narrow.some(y0 => y >= y0 && y <= y0 + 3))
  const world = {
    water: (x, y) => rio(x, y) || ((x >= -100 && x < 0 || x > 120 && x <= 220) && y >= -120 && y <= 120), blocked: () => false,
    areaAt: () => 'castello', nearestArea: () => 'castello',
    shores: [...wide.map(y0 => [y0, y0 + 8]), ...narrow.map(y0 => [y0, y0 + 3])].flatMap(banks => banks.map(y => [[0, y], [120, y]])),
  }
  const types = {
    barge: { form: { ...drawn, hull: 'flat', lengthM: 16, beamM: 3, speedKmh: 3 } },
    sandolo: { form: { ...drawn, hull: 'flat', lengthM: 7, beamM: 1.4, speedKmh: 4.5 } },
  }
  // Of five boats, three barges and two sandoli: the two wide rii hold two barges, and the third goes short rather
  // than handing its place to a third sandolo.
  const mixed = { edition: '1846', types, underWay: { rio: { count: [1, 5, 9], mix: { sandolo: 0.4, barge: 0.6 } }, ...grade } }
  const { boats, stats, routes } = placeBoats(mixed, world)
  assert.deepEqual(stats.underWay, { rio: 5, rioPlaced: 4, rioTypes: { sandolo: [2, 2], barge: [2, 3] }, rioExhausted: true })
  const inRio = (boat, starts, width) => starts.some(y0 => boat.y > y0 && boat.y < y0 + width)
  for (const boat of boats) {
    assert.ok(routes[boat.id], boat.id + ' has no route')
    assert.ok(boat.type === 'barge' ? inRio(boat, wide, 8) : inRio(boat, narrow, 3), `${boat.id} (${boat.type}) lies at y ${boat.y}`)
  }
})

test('a class of water that cannot hold its target is marked exhausted, and one that can is not', () => {
  // The three rii that run through hold a boat each, and no more.
  const open = { ...network, water: (x, y) => through(x, y) || basins(x, y), shores: network.shores.slice(2) }
  assert.equal(placeBoats(rii, open).stats.underWay.rioExhausted, undefined)
  const crowded = { ...rii, underWay: { ...rii.underWay, rio: { count: [1, 5, 9], mix: { gondola: 1 } } } }
  const { stats } = placeBoats(crowded, open)
  assert.deepEqual(stats.underWay, { rio: 5, rioPlaced: 3, rioTypes: { gondola: [3, 5] }, rioExhausted: true })
  assert.deepEqual(stats.routes, { rio: 3, rioStill: 0 })
})

test('only an edition whose every type under way has a speed places its boats under way by their routes', () => {
  const speedless = { ...rii, types: { ...kinds, gondola: { form: { ...kinds.gondola.form, speedKmh: undefined } } } }
  assert.equal(movesUnderWay(rii), true)
  assert.equal(movesUnderWay(speedless), false)
  assert.equal(movesUnderWay({ ...rii, underWay: undefined }), false)
  // Without speeds the boats lie still in the middle of their rii, the blind one among them, as before routes.
  const { boats, stats, routes } = placeBoats(speedless, network)
  assert.deepEqual(routes, {})
  assert.deepEqual(stats, { underWay: { rio: 3, rioPlaced: 3 } })
  assert.ok(boats.some(boat => boat.y > 200), 'no boat lies in the blind rio')
  for (const boat of boats) assert.ok(Math.abs((boat.y % 40 + 40) % 40 - 4) < 0.5, boat.id + ' lies off the middle of its rio')
})

/**
 * A boat's plan under way, [astern, ahead, starboard, port]: every part lower than 2 m in both poses of its stroke, each
 * triangle cut at 2 m.
 */
function oarPlan(form) {
  const { positions, stroke } = boatTriangles(form, { underWay: true, sails: 'furled' })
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
        if (corners[a + 2] < 2) add(corners[a], corners[a + 1])
        if ((corners[a + 2] < 2) !== (corners[b + 2] < 2)) {
          const t = (2 - corners[a + 2]) / (corners[b + 2] - corners[a + 2])
          add(corners[a] + (corners[b] - corners[a]) * t, corners[a + 1] + (corners[b + 1] - corners[a + 1]) * t)
        }
      }
    }
  }
  return plan
}

test('a rowed boat keeps its oars on the water: a rio wide enough for its hull but not its oars gives it no route', () => {
  const { form } = JSON.parse(readFileSync(boatRecordPath('1846'), 'utf8')).types.sandolo
  const rowed = { types: { sandolo: { form }, unmanned: { form: { ...form, crew: undefined } } } }
  const plan = oarPlan(form)
  assert.ok(plan[2] < -form.beamM / 2 - 1, 'the oar reaches no more than a metre beyond the gunwale')
  const world = width => ({ water: (x, y) => basinWest(x, y) || (x >= 0 && x <= 300 && y >= 0 && y <= width) || canalEast(x, y),
    blocked: () => false })
  const sandolo = (type, width) => ({ id: 's', type, x: 150, y: width / 2, bearing: 90, rule: 'under-way', water: 'rio',
    area: 'castello', nudgedM: 0, length: form.lengthM, beam: form.beamM })
  // A rio 4 m wide holds the hull, 1.4 m across, but not the oars swept to starboard each way along it.
  assert.ok(routeBoats(rowed, world(4), [sandolo('unmanned', 4)]).routes.s, 'the unmanned sandolo has no route')
  assert.equal(routeBoats(rowed, world(4), [sandolo('sandolo', 4)]).routes.s, undefined)
  // In a rio 6 m wide every pose of the runtime keeps the oars, through their whole stroke, on the water.
  const boat = sandolo('sandolo', 6)
  const route = routeBoats(rowed, world(6), [boat]).routes.s
  assert.ok(route, 'the rowed sandolo has no route in a rio 6 m wide')
  const [astern, ahead, starboard, port] = plan
  for (const pose of poses(boat, route, 0.25)) {
    const [ux, uy] = [Math.sin(pose.bearing * Math.PI / 180), Math.cos(pose.bearing * Math.PI / 180)]
    const [s, t] = [(astern + ahead) / 2, (starboard + port) / 2]
    const centre = [pose.x + ux * s - uy * t, pose.y + uy * s + ux * t]
    for (const [x, y] of footprint(centre, pose.bearing, ahead - astern, port - starboard)) {
      assert.ok(world(6).water(x, y), `an oar leaves the water at ${x.toFixed(2)}, ${y.toFixed(2)}`)
    }
  }
})

test('boats on one canal keep to lanes of their own, and the placement and routes repeat exactly', () => {
  // A canal 50 m wide runs 400 m between two basins.
  const canal = (x, y) => x >= 0 && x <= 400 && y >= 0 && y <= 50
  const basins = (x, y) => (x >= -150 && x < 0 || x > 400 && x <= 550) && y >= -100 && y <= 150
  const world = {
    water: (x, y) => canal(x, y) || basins(x, y), blocked: () => false, areaAt: () => 'castello', nearestArea: () => 'castello',
    shores: [[[0, 0], [400, 0]], [[0, 50], [400, 50]]],
  }
  const lanes = { edition: '1846', types: kinds, underWay: { canal: { count: [2, 4, 6], mix: { gondola: 1 } }, ...grade } }
  const placed = placeBoats(lanes, world)
  const { boats, routes } = placed
  assert.ok(boats.length >= 2, boats.length + ' boats under way')
  const corridors = boats.map(boat => {
    checkRoute(routes[boat.id], boat, world.water, [])
    return poses(boat, routes[boat.id], 0.25)
  })
  for (let i = 0; i < boats.length; i++) {
    for (let j = i + 1; j < boats.length; j++) {
      assert.ok(!corridorsMeet(corridors[i], corridors[j]), boats[i].id + ' and ' + boats[j].id + ' share water')
    }
  }
  // At least two of them run side by side along the canal for most of its length.
  const span = route => [Math.max(0, Math.min(...route.map(([x]) => x))), Math.min(400, Math.max(...route.map(([x]) => x)))]
  const spans = boats.map(boat => span(routes[boat.id]))
  const sideBySide = spans.some(([a, b], i) => spans.some(([c, d], j) => i !== j && Math.min(b, d) - Math.max(a, c) > 300))
  assert.ok(sideBySide, 'no two boats run side by side')
  assert.deepEqual(placeBoats(lanes, world), placed)
})
