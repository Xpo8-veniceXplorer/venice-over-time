// Every shipped person of every edition on open ground, clear of the others, at the counts the record gives. Split from
// test/people.test.js so that the heaviest checks run beside the others instead of after them.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { clearanceM, groundContext, inEditionCity, peopleEditions, peopleOutputPath, readPeopleRecord as record } from '../scripts/people.mjs'
import { toLocal } from '../scripts/boats.mjs'
import { figureReach, walkingPoseTypes } from '../src/figure-forms.js'
import { personPlacement } from '../src/people-evidence.js'
import { checkWorkGround } from './support/early-work-ground.js'

const recorded = readdirSync(new URL('../research/data/people/', import.meta.url)).map(name => name.replace(/\.json$/, ''))
const editions = peopleEditions.filter(id => recorded.includes(id))
const shipped = id => JSON.parse(readFileSync(peopleOutputPath(id), 'utf8'))

for (const id of editions) {
  test(`${id}: every person stands on open ground, clear of the others, at the counts the record gives`, () => {
    const data = record(id)
    const { people, stats, city } = shipped(id)
    const context = groundContext(id, data)
    const placed = people.map(personPlacement)
    const ids = new Set()
    const reaches = Object.fromEntries(Object.entries(data.activities).map(([key, { form }]) => [key, figureReach(form)]))
    const workRadii = data.encounters ? checkWorkGround(data, placed, context, reaches) : undefined
    for (const person of placed) {
      assert.ok(!ids.has(person.id), person.id + ' is listed twice')
      ids.add(person.id)
      const reach = workRadii?.get(person.id) ?? reaches[person.activity]
      const [x, y] = toLocal(person.coordinate)
      const angle = person.bearing * Math.PI / 180
      person.path = []
      for (let step = 0; step <= Math.abs(person.walkM) * 4; step++) {
        const d = Math.sign(person.walkM) * step / 4
        const px = x + d * Math.sin(angle), py = y + d * Math.cos(angle)
        assert.ok(context.open(px, py, reach), `${person.id} is not on open ground: re-run node scripts/people.mjs ${id}`)
        person.path.push([px, py, reach])
      }
    }
    const carries = person => walkingPoseTypes.includes(data.activities[person.activity].form.pose)
    if (placed.some(carries)) assert.ok(placed.some(person => person.walkM), id + ' has no walks')
    // Every step of every path keeps clear of every step of the others. Cells as wide as the largest clearance hold
    // every pair close enough to touch within the same or a neighbouring cell, so compare only those.
    const cell = 2 * placed.reduce((widest, { path: [[, , reach]] }) => Math.max(widest, reach), 0) + clearanceM
    const total = placed.reduce((sum, { path }) => sum + path.length, 0)
    const xs = new Float64Array(total), ys = new Float64Array(total), rs = new Float64Array(total), owner = new Int32Array(total)
    /** @type {Map<number, number[]>} */
    const steps = new Map()
    const keyOf = (i, j) => (i + 50000) * 100000 + j + 50000
    let n = 0
    for (const [index, person] of placed.entries()) {
      // checkWorkGround checks the walking pose separately for each participant, including the carrier at the palace.
      assert.ok(person.path.length && (!person.walkM || carries(person) || workRadii?.has(person.id)), person.id)
      for (const [x, y, reach] of person.path) {
        xs[n] = x; ys[n] = y; rs[n] = reach; owner[n] = index
        const key = keyOf(Math.floor(x / cell), Math.floor(y / cell))
        if (!steps.has(key)) steps.set(key, [])
        steps.get(key).push(n++)
      }
    }
    // Each pair once: a cell against itself and its four forward neighbours.
    const clash = (a, b) => {
      if (owner[a] === owner[b]) return
      const limit = rs[a] + rs[b] + clearanceM - 0.01
      if ((xs[a] - xs[b]) ** 2 + (ys[a] - ys[b]) ** 2 < limit * limit) assert.fail(`${placed[owner[a]].id} and ${placed[owner[b]].id} overlap`)
    }
    for (const [key, list] of steps) {
      const i = Math.floor(key / 100000) - 50000, j = key % 100000 - 50000
      for (let k = 0; k < list.length; k++) for (let l = k + 1; l < list.length; l++) clash(list[k], list[l])
      for (const [di, dj] of [[1, 0], [-1, 1], [0, 1], [1, 1]]) {
        for (const b of steps.get(keyOf(i + di, j + dj)) ?? []) for (const a of list) clash(a, b)
      }
    }
    for (const figure of data.figures) assert.ok(ids.has(figure.id), figure.id + ' is not shipped')
    for (const [key, rule] of Object.entries(data.rules)) {
      const counts = new Map()
      // A house is in or out of the city by its nucleus or its centre, as the bake reads it; a site, street or plot by its
      // people.
      const houses = new Map(context.houses.map(({ id: house, x, y }) => [house, [x, y]]))
      for (const person of placed.filter(({ rule: name }) => name === key)) {
        const [count, at] = counts.get(person.anchor) ?? [0, houses.get(person.anchor) ?? toLocal(person.coordinate)]
        counts.set(person.anchor, [count + 1, at])
      }
      for (const [anchor, [count, at]] of counts) {
        const site = rule.sites?.find(({ id: siteId }) => siteId === anchor)
        // A crowd rule's limit grows with the edition's crowd scale inside the city, in whole people.
        const high = Math.floor((site?.count ?? rule.count)[2] * (rule.crowd && inEditionCity(id, anchor, ...at) ? city.scale : 1))
        assert.ok(count <= high, `${id} ${key} ${anchor}: ${count} people, above ${high}`)
      }
      // Passers-by fill the open ground of the streets, and the city's surplus is left out after; work groups fill exactly.
      if (rule.crowd || rule.anchors === 'ways') {
        assert.ok(stats[key].placed <= stats[key].target && stats[key].placed >= 0.9 * stats[key].target, `${id} ${key}: placed ${stats[key].placed} of ${stats[key].target}`)
      } else assert.equal(stats[key].placed, stats[key].target, `${id} ${key}: placed ${stats[key].placed} of ${stats[key].target}`)
      assert.ok(stats[key].placed > 0, `${id} ${key}: no one placed`)
    }
  })
}
