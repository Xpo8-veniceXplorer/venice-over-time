import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { Color } from 'three'
import { boatGeometry, boatTriangles, gunwaleHeight } from '../src/boat-forms.js'

const folder = new URL('../research/data/boats/', import.meta.url)
const recordTypes = readdirSync(folder).filter(name => name.endsWith('.json'))
  .flatMap(name => Object.entries(JSON.parse(readFileSync(new URL(name, folder), 'utf8')).types)
    .map(([id, type]) => ({ id: name + ' ' + id, form: type.form })))

/** @param {number[]} positions */
function bounds(positions) {
  const low = [Infinity, Infinity, Infinity]
  const high = [-Infinity, -Infinity, -Infinity]
  for (let i = 0; i < positions.length; i += 3) {
    for (let axis = 0; axis < 3; axis++) {
      low[axis] = Math.min(low[axis], positions[i + axis])
      high[axis] = Math.max(high[axis], positions[i + axis])
    }
  }
  return { low, high }
}

const galley = {
  hull: 'galley', lengthM: 40, beamM: 5, freeboardM: 1.5, sternRiseM: 1,
  deckhouses: [{ from: 0.05, to: 0.15, widthShare: 0.8, heightM: 2, colour: '#806040' }],
  masts: [{ at: 0.6, heightM: 20, rig: 'lateen', yardM: 30 }],
  colours: { hull: '#102030', rig: '#302010' },
}

test('a boat spans its length and beam and stands from the water to its masthead', () => {
  const { positions } = boatTriangles(galley)
  const { low, high } = bounds(positions)
  assert.ok(Math.abs(low[0] + 20) < 1e-9 && Math.abs(high[0] - 20) < 1e-9)
  assert.ok(high[1] <= 2.5 + 1e-9 && low[1] >= -2.5 - 1e-9)
  assert.equal(low[2], 0)
  // The lateen yard, slung near the masthead, rises above it aft.
  assert.ok(high[2] > 20)
  assert.ok(gunwaleHeight(galley, 0) > gunwaleHeight(galley, 0.5))
})

test('the hull’s sides face outward', () => {
  const { positions, colours } = boatTriangles({ ...galley, masts: [], deckhouses: [] })
  const geometry = boatGeometry({ ...galley, masts: [], deckhouses: [] })
  const normals = geometry.getAttribute('normal').array
  const hull = new Color(galley.colours.hull).toArray()
  let sides = 0
  for (let i = 0; i < positions.length; i += 9) {
    const centreY = (positions[i + 1] + positions[i + 4] + positions[i + 7]) / 3
    const hullColour = [0, 1, 2].every(axis => Math.abs(colours[i + axis] - hull[axis]) < 1e-6)
    if (!hullColour || Math.abs(centreY) < 0.5 || Math.abs(normals[i + 1]) < 0.1) continue
    assert.equal(Math.sign(normals[i + 1]), Math.sign(centreY))
    sides++
  }
  assert.ok(sides > 20)
})

test('every recorded vessel type builds a finite boat of its recorded size', () => {
  for (const { id, form } of recordTypes) {
    const { positions } = boatTriangles(form)
    assert.ok(positions.length && positions.every(Number.isFinite), id + ': finite triangles')
    // The hull alone spans the recorded length and beam; yards may overhang it.
    const { low, high } = bounds(boatTriangles({ ...form, masts: [] }).positions)
    assert.ok(Math.abs(high[0] - low[0] - form.lengthM) < 0.01 * form.lengthM + 0.3, id + ': length')
    assert.ok(high[1] - low[1] <= form.beamM + 1e-6, id + ': beam')
  }
})
