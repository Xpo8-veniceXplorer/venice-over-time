import assert from 'node:assert/strict'
import test from 'node:test'
import { earlyEditionIds } from '../src/early-editions.js'
import { earlyLandscape } from '../src/early-landscape.js'
import { earlySiteFeatures } from '../src/early-sites.js'
import { waterLevels } from '../src/state.js'

const saltWorks = 'lio-piccolo-salt-works'

const insideRing = ([x, y], ring) => ring.slice(1).reduce((inside, [x2, y2], index) => {
  const [x1, y1] = ring[index]
  return (y1 > y) !== (y2 > y) && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1 ? !inside : inside
}, false)
const polygonsOf = geometry => geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
const terrainClass = (point, water) => earlyLandscape('c540', water).features.find(({ geometry }) =>
  polygonsOf(geometry).some(([outer, ...holes]) => insideRing(point, outer) && !holes.some(hole => insideRing(point, hole))))
  ?.properties.classification
const feature = id => earlySiteFeatures('c540').features.find(({ properties }) => properties.id === id)

test('the conjectural salt works appear at Lio Piccolo in c. 540 only', () => {
  for (const era of earlyEditionIds) {
    assert.equal(earlySiteFeatures(era).features.some(({ properties }) => properties.id === saltWorks), era === 'c540', era)
  }
  const { properties } = feature(saltWorks)
  assert.equal(properties.site, 'lio-piccolo')
  assert.equal(properties.height, 0)
})

test('the salt works stand on the c. 540 tidal flat at every water level', () => {
  const points = polygonsOf(feature(saltWorks).geometry).flat(2)
  for (const water of waterLevels) {
    for (const point of points) assert.equal(terrainClass(point, water), 'mudflat', `${water} ${point}`)
  }
})
