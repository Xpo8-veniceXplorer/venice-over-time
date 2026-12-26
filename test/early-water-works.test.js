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

// The Canale Rigà runs between the villa on its south-east side and the water works on its north-west side.
const alongEdges = ring => ring.slice(1).flatMap(([x2, y2], i) => {
  const [x1, y1] = ring[i]
  return Array.from({ length: 40 }, (_, step) => [x1 + (x2 - x1) * step / 40, y1 + (y2 - y1) * step / 40])
})
// OpenStreetMap way 1527450632, the modern line of the Canale Rigà beside the villa.
const riga = [[12.48, 45.49241], [12.48124, 45.49266], [12.483, 45.49406], [12.48374, 45.49755]]
const westOfRiga = ([x, y]) => riga.slice(1).some(([x2, y2], i) => {
  const [x1, y1] = riga[i]
  return y >= y1 && y < y2 && x < x1 + (x2 - x1) * (y - y1) / (y2 - y1)
})

test('both water works lie across the Canale Rigà from the villa', () => {
  for (const id of [saltWorks, fishPond]) {
    for (const point of polygonsOf(feature(id).geometry).flat(2)) assert.ok(westOfRiga(point), `${id} ${point}`)
    const { note, sourceIds, grades } = feature(id).properties
    assert.ok(sourceIds.includes('sparesera-unive-2024'), id)
    assert.equal(grades.date, 'D', id)
    assert.match(note.en, /beyond the Canale Rigà.*through the sixth century/)
    assert.match(note.it, /al di là del Canale Rigà.*fino a tutto il VI secolo/)
  }
  for (const point of polygonsOf(feature('lio-piccolo-brick-courtyard').geometry).flat(2)) assert.ok(!westOfRiga(point), `villa ${point}`)
  const { note } = feature(saltWorks).properties
  assert.match(note.en, /dismantled around the middle of the fifth century, before this scene/)
  assert.match(note.it, /smantellato verso la metà del V secolo, prima di questa scena/)
})

test('the salt works stand on the c. 540 tidal flat at every water level', () => {
  const points = polygonsOf(feature(saltWorks).geometry).flat().flatMap(alongEdges)
  for (const water of waterLevels) {
    for (const point of points) assert.equal(terrainClass(point, water), 'mudflat', `${water} ${point}`)
  }
})

test('the fish pond lies on the tidal flat and its fenced mouth opens on the channel', () => {
  const [[pond], [fence], [mouth]] = polygonsOf(feature(fishPond).geometry)
  for (const water of waterLevels) {
    for (const point of [pond, fence].flatMap(alongEdges)) assert.equal(terrainClass(point, water), 'mudflat', `${water} ${point}`)
    // The outer corners of the mouth touch the channel.
    assert.equal(mouth.slice(0, -1).filter(point => terrainClass(point, water) === 'channel').length, 2, water)
    assert.ok(mouth.every(point => ['channel', 'mudflat'].includes(terrainClass(point, water))), water)
  }
})

// Metres east and north of the Sparesera markers.
const local = ([lng, lat]) => [(lng - 12.4831) * 111195 * Math.cos(45.4935 * Math.PI / 180), (lat - 45.4935) * 111195]
const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
const crosses = ([a, b], [c, d]) => cross(c, d, a) * cross(c, d, b) < 0 && cross(a, b, c) * cross(a, b, d) < 0
const toSegment = (p, [a, b]) => {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy)
}

test('the parts of each water work stay apart, so each MultiPolygon is valid', () => {
  for (const id of [saltWorks, fishPond]) {
    const parts = polygonsOf(feature(id).geometry).map(rings => rings.map(ring => ring.map(local)))
    const segments = rings => rings.flatMap(ring => ring.slice(1).map((point, i) => [ring[i], point]))
    for (const [i, a] of parts.entries()) {
      for (const b of parts.slice(i + 1)) {
        for (const [one, other] of [[a, b], [b, a]]) {
          for (const point of one.flat()) {
            assert.ok(!(insideRing(point, other[0]) && !other.slice(1).some(hole => insideRing(point, hole))), `${id}: a part lies inside another`)
            assert.ok(Math.min(...segments(other).map(segment => toSegment(point, segment))) > 0.2, `${id}: parts touch`)
          }
        }
        assert.ok(!segments(a).some(s => segments(b).some(t => crosses(s, t))), `${id}: parts cross`)
      }
    }
  }
})
