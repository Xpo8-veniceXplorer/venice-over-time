// The shipped boats of each edition, public/city/boats/<edition>.json, against their record and the edition's water.
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { boatEditions, boatOutputPath, boatRecordPath, dryDockEditions, editionContext, footprint, toLocal, waterTest } from '../scripts/boats.mjs'
import { boatCard, boatEvidence, boatPlacement } from '../src/boat-evidence.js'
import { boatEditionIds } from '../src/boat-records.js'
import { escape } from '../src/template.js'

const recorded = readdirSync(new URL('../research/data/boats/', import.meta.url)).map(name => name.replace(/\.json$/, ''))
const editions = boatEditions.filter(id => recorded.includes(id))

test('every edition with a boat record ships its placements and loads the record', () => {
  for (const id of editions) {
    assert.ok(existsSync(boatOutputPath(id)), id + ': run node scripts/boats.mjs ' + id)
    assert.ok(boatEditionIds.includes(id), id + ': add the record to src/boat-records.js')
  }
})

for (const id of editions) {
  test(`${id}: every boat lies wholly on the edition’s water and every placed vessel is shipped`, () => {
    const record = JSON.parse(readFileSync(boatRecordPath(id), 'utf8'))
    const { boats } = JSON.parse(readFileSync(boatOutputPath(id), 'utf8'))
    const water = waterTest(id)
    const ids = new Set()
    for (const row of boats) {
      const boat = boatPlacement(row)
      assert.ok(!ids.has(boat.id), boat.id + ' is listed twice')
      ids.add(boat.id)
      const { lengthM, beamM } = record.types[boat.type].form
      for (const [x, y] of footprint(toLocal(boat.coordinate), boat.bearing, lengthM, beamM)) {
        assert.ok(water(x, y), `${boat.id} (${boat.type}) lies on land: re-run node scripts/boats.mjs ${id}`)
      }
    }
    for (const berth of record.berths ?? []) assert.ok(ids.has(berth.id), berth.id + ' is not shipped')
  })

  test(`${id}: the moored density and the boats under way fall inside the record’s ranges`, () => {
    const record = JSON.parse(readFileSync(boatRecordPath(id), 'utf8'))
    const { stats } = JSON.parse(readFileSync(boatOutputPath(id), 'utf8'))
    for (const [kind, rule] of Object.entries(record.moored ?? {})) {
      if (!rule.per100m || !stats.moored[kind]) continue
      const density = stats.moored[kind + 'Placed'] / stats.moored[kind] * 100
      assert.ok(density >= rule.per100m[0] - 0.05 && density <= rule.per100m[2] + 0.05,
        `${id} ${kind}: ${density.toFixed(2)} boats per 100 m of bank, outside ${rule.per100m[0]}–${rule.per100m[2]}`)
    }
    for (const [kind, rule] of Object.entries(record.underWay ?? {})) {
      if (!rule.count) continue
      const placed = stats.underWay[kind + 'Placed']
      assert.ok(placed >= rule.count[0] && placed <= rule.count[2], `${id} ${kind}: ${placed} under way, outside ${rule.count[0]}–${rule.count[2]}`)
    }
  })

  test(`${id}: each route runs on the edition’s water through its boat, from turning room to turning room`, t => {
    const { boats, routes } = JSON.parse(readFileSync(boatOutputPath(id), 'utf8'))
    if (!routes) return t.skip('no routes baked yet')
    const record = JSON.parse(readFileSync(boatRecordPath(id), 'utf8'))
    const water = waterTest(id)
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
