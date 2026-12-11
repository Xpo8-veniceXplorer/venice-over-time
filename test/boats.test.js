// The shipped boats of each edition, public/city/boats/<edition>.json, against their record and the edition's water.
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { boatEditions, boatOutputPath, boatRecordPath, footprint, toLocal, waterTest } from '../scripts/boats.mjs'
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
