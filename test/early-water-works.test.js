import assert from 'node:assert/strict'
import test from 'node:test'
import { earlyEditionIds } from '../src/early-editions.js'
import { earlyLandscape } from '../src/early-landscape.js'
import { earlySiteFeatures } from '../src/early-sites.js'
import { waterLevels } from '../src/state.js'

const saltWorks = 'lio-piccolo-salt-works'
const fishPond = 'lio-piccolo-fish-pond'

const insideRing = ([x, y], ring) => ring.slice(1).reduce((inside, [x2, y2], index) => {
  const [x1, y1] = ring[index]
  return (y1 > y) !== (y2 > y) && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1 ? !inside : inside
}, false)
const polygonsOf = geometry => geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
const terrainClass = (point, water) => earlyLandscape('c540', water).features.find(({ geometry }) =>
  polygonsOf(geometry).some(([outer, ...holes]) => insideRing(point, outer) && !holes.some(hole => insideRing(point, hole))))
  ?.properties.classification
const feature = id => earlySiteFeatures('c540').features.find(({ properties }) => properties.id === id)

test('the conjectural salt works and fish pond appear at Lio Piccolo in c. 540 only', () => {
  for (const id of [saltWorks, fishPond]) {
    for (const era of earlyEditionIds) {
      assert.equal(earlySiteFeatures(era).features.some(({ properties }) => properties.id === id), era === 'c540', `${era} ${id}`)
    }
    const { properties } = feature(id)
    assert.equal(properties.site, 'lio-piccolo')
    assert.equal(properties.height, 0)
  }
})

test('the salt works stand on the c. 540 tidal flat at every water level', () => {
  const points = polygonsOf(feature(saltWorks).geometry).flat(2)
  for (const water of waterLevels) {
    for (const point of points) assert.equal(terrainClass(point, water), 'mudflat', `${water} ${point}`)
  }
})

test('the fish pond lies on the tidal flat and its fenced mouth opens on the channel', () => {
  const [[pond], [fence]] = polygonsOf(feature(fishPond).geometry)
  for (const water of waterLevels) {
    const classes = pond.map(point => terrainClass(point, water))
    // The two corners at the end of the mouth touch the channel; the rest of the bank stands on the flat.
    assert.equal(classes.filter(kind => kind === 'channel').length, 2, water)
    assert.ok(classes.every(kind => ['channel', 'mudflat'].includes(kind)), water)
    for (const point of fence) assert.equal(terrainClass(point, water), 'mudflat', `${water} ${point}`)
  }
})
