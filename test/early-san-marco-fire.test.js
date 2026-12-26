import assert from 'node:assert/strict'
import test from 'node:test'
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'

// Annales Venetici breves, p. 70: the fire of 5 April 1106 burned these six churches. No earlier record read names them
// as standing churches, so the fire attests them directly at c. 1120 (B) and only by inference at c. 1100 (C).
const burned = ['san-provolo', 'san-basso', 'san-geminiano', 'sant-angelo', 'san-maurizio', 'san-vidal']
const annals = /gri_33125006186684\/page\/70\b/
// Corner III, p. 64: an oath of December 1097 names the parish priest of San Paternian.
const oath = /bsb10004153\?page=84$/

/** Every record of a church in an edition, whatever the rest of its id, so a second copy under a new id counts too. */
const drawn = (church, era) => earlySiteFeatures(era).features.filter(({ properties }) => properties.id.startsWith(`${church}-`))
const only = (church, era) => {
  const found = drawn(church, era)
  assert.equal(found.length, 1, `${church} appears once at ${era}`)
  return found[0]
}
const cites = ({ properties }, era, url) => {
  const { sources } = earlySiteRecord(properties.id, era)
  return properties.sourceIds.some(id => url.test(sources[id]?.url))
}
/** The middle of a marker or footprint, so a change of form is not a change of site. */
const middle = ({ geometry }) => {
  const points = geometry.type === 'Point' ? [geometry.coordinates] : geometry.coordinates[0].slice(0, -1)
  return [0, 1].map(axis => points.reduce((sum, point) => sum + point[axis], 0) / points.length)
}
const metresApart = (a, b) => {
  const [[x1, y1], [x2, y2]] = [middle(a), middle(b)]
  return Math.hypot((x2 - x1) * 111320 * Math.cos(45.44 * Math.PI / 180), (y2 - y1) * 111320)
}

for (const church of burned) {
  test(`${church} is inferred at c. 1100 from the fire of April 1106 and attested by it at c. 1120`, () => {
    assert.deepEqual(drawn(church, 'c1050'), [], 'no record carries it back to c. 1050')
    for (const [era, date] of [['c1100', 'C'], ['c1120', 'B']]) {
      const site = only(church, era)
      assert.equal(site.properties.grades.date, date, `${era} date`)
      assert.ok(cites(site, era, annals), `${era} cites the annals of the fire`)
    }
  })
}

test('san-paternian is attested at c. 1100 by the oath of December 1097, not by the fire', () => {
  const site = only('san-paternian', 'c1100')
  assert.equal(site.properties.grades.date, 'B')
  assert.ok(cites(site, 'c1100', oath), 'cites the oath')
})

test('san-paternian stays a marker at c. 1050, on the 10th-century document that was not read', () => {
  const { properties, geometry } = only('san-paternian', 'c1050')
  assert.deepEqual([properties.kind, geometry.type, properties.grades.date], ['locator', 'Point', 'C'])
})

test('each church keeps its id and its site from c. 1100 to c. 1120', () => {
  for (const church of [...burned, 'san-paternian']) {
    const [before, after] = ['c1100', 'c1120'].map(era => only(church, era))
    assert.equal(after.properties.id, before.properties.id, church)
    const moved = metresApart(before, after)
    assert.ok(moved < 5, `${church} moves ${moved.toFixed(1)} m`)
  }
})
