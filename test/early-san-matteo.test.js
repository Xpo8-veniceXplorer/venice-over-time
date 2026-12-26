import assert from 'node:assert/strict'
import test from 'node:test'
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'

const id = 'san-matteo-di-rialto-early-church'
const feature = earlySiteFeatures('c1160').features.find(({ properties }) => properties.id === id)
const { properties, sources } = /** @type {any} */ (earlySiteRecord(id, 'c1160'))

// The plot Leonardo Coronario gave in February 1156, 40 × 25 feet, read in Venetian feet.
const venetianFoot = 0.3477
const plot = { length: 40 * venetianFoot, width: 25 * venetianFoot }

// The generic church of 13 × 18 m and 7 m, and the direction of its long side here.
const generic = { length: 18, width: 13, height: 7, longSide: [13.796, -11.577] }
// The church parcel of the 1808 register, RT (EPFL way/16770), and the centre of the volume inside it.
const parcel = [[12.3331997, 45.4387807], [12.3333628, 45.4386831], [12.3334848, 45.4387717], [12.3332832, 45.4388836],
  [12.3331911, 45.4388079], [12.3331763, 45.4387948], [12.3331997, 45.4387807]]
const centre = [12.3333385, 45.4387758]
const metresPerDegree = 111320
const metresPerLongitude = metresPerDegree * Math.cos(centre[1] * Math.PI / 180)
const local = ([x, y]) => [(x - centre[0]) * metresPerLongitude, (y - centre[1]) * metresPerDegree]
const corners = feature.geometry.coordinates[0].map(local)
const side = i => [corners[i + 1][0] - corners[i][0], corners[i + 1][1] - corners[i][1]]
const [length, width] = [0, 1].map(i => Math.hypot(...side(i)))
const near = (actual, expected, tolerance, message) =>
  assert.ok(Math.abs(actual - expected) < tolerance, `${message}: ${actual} for ${expected}`)

test('San Matteo fits the plot of its founding deed in the proportions of the generic church', () => {
  assert.equal(corners.length, 5)
  assert.deepEqual(corners[4], corners[0])
  for (const i of [0, 1]) near(Math.hypot(...side(i)), Math.hypot(...side(i + 2)), 0.03, `opposite sides ${i}`)
  near((side(0)[0] * side(1)[0] + side(0)[1] * side(1)[1]) / (length * width), 0, 0.005, 'right angle')
  assert.ok(length <= plot.length && width <= plot.width, `${length} × ${width} m on ${plot.length} × ${plot.width} m`)
  near(length / generic.length, 2 / 3, 0.003, 'length scale')
  near(width / generic.width, 2 / 3, 0.003, 'width scale')
  near(properties.height / generic.height, 2 / 3, 0.01, 'height scale')
})

test('San Matteo stands inside its 1808 church parcel, on its long axis', () => {
  for (const axis of [0, 1]) near(corners.slice(0, 4).reduce((sum, corner) => sum + corner[axis], 0) / 4, 0, 0.03, `centre ${axis}`)
  const bearing = ([x, y]) => Math.atan2(y, x) * 180 / Math.PI
  near(bearing(side(0)), bearing(generic.longSide), 0.2, 'axis')
  const inside = ([x, y], ring) => ring.slice(1).filter(([bx, by], i) => {
    const [ax, ay] = ring[i]
    return (ay > y) !== (by > y) && x < ax + (y - ay) * (bx - ax) / (by - ay)
  }).length % 2 === 1
  const outline = parcel.map(local)
  for (const corner of corners) assert.ok(inside(corner, outline), `corner ${corner}`)
})

test('San Matteo’s record separates the deed from what the atlas infers', () => {
  assert.deepEqual(properties.eras, ['c1160'])
  assert.deepEqual(properties.grades, { position: 'C', footprint: 'C', height: 'D', roof: 'D', appearance: 'D', date: 'B' })
  assert.ok(properties.sourceIds.includes('corner-san-matteo'))
  assert.equal(sources['corner-san-matteo'].url, 'https://archive.org/details/ecclesiaeveneta02corngoog/page/n213/mode/1up')
  assert.ok(properties.sourceIds.includes('corner-san-matteo-1166'))
  assert.equal(sources['corner-san-matteo-1166'].url, 'https://archive.org/details/ecclesiaeveneta02corngoog/page/n215/mode/1up')
  assert.ok(properties.sourceIds.includes('cadastre-1808-san-matteo'))
  assert.match(sources['cadastre-1808-san-matteo'].title, /RT \(way\/16770\)/)
  // In each language: the modern date, the Venetian date with its indiction, the 1166 gift to the
  // parish priests, presence and continuity as inferences, the plot and its unit, that it
  // measures land rather than the church, the drawn size and the height.
  const claims = {
    en: [/February 1156/, /February 1155 .*indiction IV/, /not a finished church/, /September 1166.*parish priests.*after this edition.*no record read says when the church was finished/,
      /already stood at c\. 1160 is an inference \(C\)/, /RT, way\/16770.*uncertain: no source read proves the continuity/, /40 × 25 feet/, /palmorum pedum/,
      /0\.3477 m.*13\.9 × 8\.7 m/, /not of the church/, /12\.0 × 8\.7 m, porch included \(footprint C\)/, /from 7 m to 4\.7 m/, /height and the timber roof are unknown \(D\)/],
    it: [/febbraio 1156/, /febbraio 1155 .*indizione IV/, /non una chiesa compiuta/, /settembre 1166.*pievani.*dopo questa edizione.*nessuna fonte letta dice quando la chiesa fu compiuta/,
      /già intorno al 1160 è un’inferenza \(C\)/, /RT, way\/16770.*incerto: nessuna fonte letta prova la continuità/, /40 × 25 piedi/, /palmorum pedum/,
      /0,3477 m.*13,9 × 8,7 m/, /non della chiesa/, /12,0 × 8,7 m, portico compreso \(impronta C\)/, /da 7 m a 4,7 m/, /altezza reale e il tetto di legno sono ignoti \(D\)/],
  }
  for (const [locale, patterns] of Object.entries(claims)) {
    for (const pattern of patterns) assert.match(properties.note[locale], pattern, locale)
    assert.doesNotMatch(properties.note[locale], /1157/, locale)
  }
})

test('San Simeone Profeta is carried from c. 1120 to c. 1160 as an inference, on the same footprint', () => {
  const simeone = 'san-simeone-profeta-early-church'
  const drawn = era => earlySiteFeatures(era).features.find(({ properties }) => properties.id === simeone)
  assert.ok(drawn('c1160'))
  assert.deepEqual(drawn('c1160').geometry, drawn('c1120').geometry)
  const { properties, sources } = /** @type {any} */ (earlySiteRecord(simeone, 'c1160'))
  assert.equal(properties.grades.date, 'C')
  for (const source of ['corner-simeone-1081', 'corner-simeone-series']) {
    assert.ok(properties.sourceIds.includes(source), source)
    assert.ok(sources[source], source)
  }
  assert.match(properties.note.en, /1081.*inference \(date C\)\. If it is right.*no record of 1121–1160 read.*carried forward from c\. 1120/)
  assert.match(properties.note.it, /1081.*inferenza \(data C\)\. Se è giusta.*nessuna fonte del 1121–1160 letta.*ripresa dal 1120 circa/)
})
