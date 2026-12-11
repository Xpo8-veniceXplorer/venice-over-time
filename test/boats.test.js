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
        assert.equal((card.match(/<dt>/g) ?? []).length, 6, row[0] + ': six graded attributes')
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
