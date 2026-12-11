import assert from 'node:assert/strict'
import test from 'node:test'
import { footprint, placeBoats, toLngLat, waterClass } from '../scripts/boats.mjs'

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
