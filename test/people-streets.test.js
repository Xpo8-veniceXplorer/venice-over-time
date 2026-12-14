// The passers-by of the streets: the city's areas, its hubs and the Arsenale from 1500, and the marsh of the medieval
// city. Split from test/people.test.js so that the heaviest checks run beside the others instead of after them.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import {
  cityEditions, clearanceM, groundContext, peopleOutputPath, PolygonIndex, readPeopleRecord as record, segmentDistance, wayAnchors,
  wayGround, wayTolerance,
} from '../scripts/people.mjs'
import { areaPolygons, cityAreas, toLocal } from '../scripts/boats.mjs'
import { figureReach } from '../src/figure-forms.js'
import { personPlacement } from '../src/people-evidence.js'

const shipped = id => JSON.parse(readFileSync(peopleOutputPath(id), 'utf8'))

test('from 1500 passers-by walk the streets of every area, busier towards the hubs and never in the Arsenale', () => {
  const areas = new PolygonIndex()
  for (const { area, rings } of areaPolygons(cityAreas)) areas.add(rings, area)
  const arsenale = new PolygonIndex()
  const precinct = JSON.parse(readFileSync(new URL('../research/data/district-work/castello-arsenale-precinct.json', import.meta.url), 'utf8')).precinct.geometry
  for (const polygon of precinct.type === 'Polygon' ? [precinct.coordinates] : precinct.coordinates) arsenale.add(polygon.map(ring => ring.map(toLocal)))
  for (const id of cityEditions) {
    const data = record(id)
    const rule = data.rules.ways
    assert.deepEqual(rule.closed, ['castello-arsenale-precinct'], id)
    const reach = figureReach(data.activities.pedestrian.form)
    // The distance from a point to the way that placed a passer-by, and the side of it they are on.
    const ground = wayGround(rule)
    const lineOf = new Map(ground.anchors.map(anchor => [anchor.id, ground.lines[anchor.line]]))
    const toWay = (x, y, line) => line.slice(1).reduce((best, b, k) => {
      const a = line[k], distance = segmentDistance([x, y], a, b)
      return distance < best.distance ? { distance, side: Math.sign((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) } : best
    }, { distance: Infinity, side: 0 })
    const passers = shipped(id).people.filter(row => row[5] === 'ways').map(personPlacement)
    assert.ok(passers.length >= 7000, `${id}: ${passers.length} passers-by`)
    const perArea = new Map(), sides = new Map()
    for (const { coordinate, bearing, walkM, anchor, id: person } of passers) {
      const [x, y] = toLocal(coordinate)
      const line = lineOf.get(anchor)
      // Every quarter metre of the walk, as the bake checks it, keeps to the way that placed the passer-by and to the
      // areas, and the whole figure keeps out of the Arsenale.
      for (let d = 0; d <= Math.abs(walkM); d += 0.25) {
        const along = Math.sign(walkM) * d, angle = bearing * Math.PI / 180
        const [px, py] = [x + along * Math.sin(angle), y + along * Math.cos(angle)]
        assert.ok(toWay(px, py, line).distance <= wayTolerance(rule) + 0.01, `${person} leaves its way ${d} m into its walk`)
        assert.ok(areas.at(px, py), `${person} leaves the city areas ${d} m into its walk`)
        // The whole figure every metre and at the end of the walk, its centre at every quarter metre.
        const ring = d % 1 === 0 || d + 0.25 > Math.abs(walkM) ? 12 : 0
        for (let k = 0; k <= ring; k++) {
          const r = k ? reach + clearanceM : 0
          assert.ok(!arsenale.at(px + r * Math.cos(k * Math.PI / 6), py + r * Math.sin(k * Math.PI / 6)), `${person} reaches into the Arsenale`)
        }
      }
      perArea.set(areas.at(x, y), (perArea.get(areas.at(x, y)) ?? 0) + 1)
      const { side } = toWay(x, y, line)
      sides.set(side, (sides.get(side) ?? 0) + 1)
    }
    for (const area of cityAreas) assert.ok(perArea.get(area) >= 200, `${id} ${area}: ${perArea.get(area)} passers-by`)
    // Passers-by use both sides of a way, each walking there and back in their lane.
    assert.ok(sides.get(1) > passers.length / 4 && sides.get(-1) > passers.length / 4, `${id}: sides ${JSON.stringify([...sides])}`)
    // Streets walk longer stretches than the six metres of a site, within the rule's limit. The crowds of the busiest
    // editions shorten many walks, so a fifth is the floor.
    const walks = passers.map(({ walkM }) => Math.abs(walkM))
    const longer = walks.filter(walk => walk > 6).length
    assert.ok(longer > passers.length / 5, `${id}: ${longer} of ${passers.length} walk more than 6 m`)
    assert.ok(walks.every(walk => walk <= rule.maxWalkM), id)
    // People per point of street within 300 m of a hub, against those more than 1.5 km from both.
    const distance = (coordinate, hub) => Math.hypot(...toLocal(coordinate).map((value, k) => value - toLocal(hub.coordinate)[k]))
    const zone = coordinate => rule.hubs.some(hub => distance(coordinate, hub) < 300) ? 'near'
      : rule.hubs.every(hub => distance(coordinate, hub) > 1500) ? 'far' : ''
    const anchors = new Map(wayAnchors(rule).map(anchor => [anchor.id, zone(anchor.coordinate)]))
    const density = name => passers.filter(({ anchor }) => anchors.get(anchor) === name).length /
      [...anchors.values()].filter(value => value === name).length
    assert.ok(density('near') > 1.5 * density('far'), `${id}: ${density('near')} near the hubs, ${density('far')} far`)
  }
})

test('the medieval streets keep their passers-by off the marsh', () => {
  for (const id of ['c1200', 'c1346']) {
    const data = record(id)
    const { marsh } = groundContext(id, data)
    const reach = figureReach(data.activities.pedestrian.form)
    const passers = shipped(id).people.filter(row => row[5] === 'ways').map(personPlacement)
    assert.ok(passers.length > 1000, id)
    for (const { coordinate, bearing, walkM, id: person } of passers) {
      const [x, y] = toLocal(coordinate)
      for (let d = 0; d <= Math.abs(walkM); d += 0.25) {
        const along = Math.sign(walkM) * d, angle = bearing * Math.PI / 180
        const [px, py] = [x + along * Math.sin(angle), y + along * Math.cos(angle)]
        const ring = d % 1 === 0 || d + 0.25 > Math.abs(walkM) ? 12 : 0
        for (let k = 0; k <= ring; k++) {
          const r = k ? reach + clearanceM : 0
          assert.ok(!marsh(px + r * Math.cos(k * Math.PI / 6), py + r * Math.sin(k * Math.PI / 6)), `${person} stands or walks on marsh`)
        }
      }
    }
  }
})
