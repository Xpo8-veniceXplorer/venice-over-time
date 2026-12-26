import assert from 'node:assert/strict'
import test from 'node:test'
import { placeWaterAndYards } from '../src/early-settlement-water.js'

const box = (x0, y0, x1, y1) => [[[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]]

/** One house on a south bank, its front 2 m behind the water, with a garden and a pen due. */
const yards = land => placeWaterAndYards({
  edition: 'test', land, highLand: land, water: [], shipWater: [], mudflat: [], lowWater: [], marsh: [], shore: land, exclusions: [],
  nuclei: [{ id: 'bank', anchors: [[20, 10]], households: 1, reachM: 90 }],
  buildings: [{ id: 'house', nucleus: 'bank', type: 'house', household: 0, marshAtHigh: false,
    rect: { centre: [20, 6.5], u: [0, 1], halfLength: 4.5, halfWidth: 2.5 }, slot: { point: [20, 0], inward: [0, 1], setback: 2 } }],
  landings: [],
  rules: {
    siteMarginM: 2,
    boats: { householdsPerBoat: 10, perLandingMax: 1, offBankM: 0.8, gapM: 0.4, types: [{ id: 'logboat', lengthM: 6.4, beamM: 0.7, freeboardM: 0.3 }] },
    ships: { count: {}, types: [], offBankM: [], gapM: 1, sampleM: 6, reachM: 100 },
    underWay: [],
    fences: { householdsPerFence: 10, lengthsM: [20], offshoreM: [5], spacingM: 25, keepClearM: 6, beyondReachM: 50, sampleM: 10 },
    gardens: { perHousehold: 1, widthsM: [6], lengthsM: [6] },
    pens: { householdsPerPen: 1, footprintM: [4, 5] },
    yards: { gapM: 1, depthM: 50, stepM: 2 },
  },
}).plots

test('a garden or pen stands behind its house on the same bank, never across a creek', () => {
  // The bank behind the house is too shallow for either plot; the land beyond the creek has room for both.
  assert.deepEqual(yards([box(0, 0, 40, 15), box(0, 21, 40, 80)]), [])
  // Without the creek the same ground takes both.
  assert.deepEqual(yards([box(0, 0, 40, 80)]).map(({ use }) => use).sort(), ['garden', 'pen'])
  // Two land cells that share an edge are one bank.
  assert.deepEqual(yards([box(0, 0, 40, 15), box(0, 15, 40, 80)]).map(({ use }) => use).sort(), ['garden', 'pen'])
  // A creek beyond the yard leaves the plots on the near bank.
  const near = yards([box(0, 0, 40, 34), box(0, 40, 40, 80)])
  assert.equal(near.length, 2)
  assert.ok(near.every(({ rect }) => rect.centre[1] < 34))
})
