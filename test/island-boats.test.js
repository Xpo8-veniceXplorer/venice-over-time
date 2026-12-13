import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import reviews from '../research/data/boat-reviews.json' with { type: 'json' }
import { boatEditions, boatOutputPath, boatRecordPath, toLocal, waterSoundings } from '../scripts/boats.mjs'
import { boatEvidence, boatPlacement } from '../src/boat-evidence.js'

for (const id of boatEditions) {
  test(`${id}: dated lagoon craft serve the islands, separately graded from the city counts`, () => {
    const { boats, routes, stats } = JSON.parse(readFileSync(boatOutputPath(id), 'utf8'))
    const record = JSON.parse(readFileSync(boatRecordPath(id), 'utf8'))
    const water = waterSoundings(id)
    for (const area of ['murano', 'burano-torcello', 'sant-erasmo', 'lido', 'minor-islands']) {
      const fleet = boats.filter(row => row[7] === area).map(boatPlacement)
      assert.ok(fleet.length, area + ' has no boats')
      const count = rule => fleet.filter(boat => boat.rule === rule).length
      assert.deepEqual(stats.islands[area], { moored: count('moored'), underWay: count('under-way'), berths: count('berth') })
      for (const boat of fleet) {
        const { form } = record.types[boat.type]
        const [x, y] = toLocal(boat.coordinate)
        const hull = { x, y, bearing: boat.bearing, length: form.lengthM, beam: form.beamM }
        assert.ok(!water.shallower(hull, form.draughtM ?? 0.3 * form.freeboardM), boat.id + ' grounds at its berth')
        if (boat.rule === 'berth') continue
        const { attributes, sources } = boatEvidence(record, boat)
        assert.equal(attributes.position.grade, 'D')
        assert.ok(sources.length && sources.every(Boolean))
        if (boat.rule === 'under-way') assert.ok(routes[boat.id] && form.crew?.length)
      }
    }
  })
}

test('San Nicolò has its documented galley in c. 1200, without a round ship in the shallows', () => {
  const { boats } = JSON.parse(readFileSync(boatOutputPath('c1200'), 'utf8'))
  const berths = boats.map(boatPlacement).filter(boat => boat.area === 'lido' && boat.rule === 'berth')
  assert.deepEqual(berths.map(boat => [boat.type, boat.coordinate, boat.nudgedM]), [['galley', [12.3785, 45.4297], 0]])
})

test('the recorded city sample still draws from the city fleet alone', () => {
  const { run, sample } = reviews.c1729
  const draw = execFileSync(process.execPath, ['scripts/boats.mjs', '--sample', 'c1729', run], { encoding: 'utf8' })
  assert.deepEqual(draw.trim().split('\n'), sample)
})
