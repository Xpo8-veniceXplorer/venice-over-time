import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { editionYear, peopleEditions, peopleOutputPath, PolygonIndex } from '../scripts/people.mjs'
import { toLocal } from '../scripts/boats.mjs'
import { earlyLandscape } from '../src/early-landscape.js'
import { personPlacement } from '../src/people-evidence.js'

const shipped = id => JSON.parse(readFileSync(peopleOutputPath(id), 'utf8'))

test('island work follows the inhabited sites, working fields and gaps in occupation of each edition', () => {
  for (const id of peopleEditions) {
    const year = editionYear(id)
    const { people, record } = shipped(id)
    const sample = people.map(personPlacement).filter(person => person.rule.startsWith('island-'))
    const present = site => sample.some(person => person.anchor === site)
    assert.equal(present('torcello-quay'), year >= 700 && year <= 1120, id)
    assert.equal(present('murano-donato'), year >= 1200, id)
    assert.equal(present('malamocco'), year >= 1200, id)
    assert.equal(present('burano-martino'), year >= 1500, id)
    assert.equal(present('lazzaretto-nuovo'), year >= 1500 && year <= 1729, id)
    assert.equal(present('sant-erasmo-vela'), year >= 1600, id)
    assert.equal(present('san-francesco'), year >= 1500 && (year < 1806 || year >= 1858), id)
    assert.equal(present('poveglia'), year >= 1782 && year < 1900, id)
    assert.equal(present('sacca-sessola'), year >= 1875 && year <= 1892, id)
    assert.equal(present('san-clemente'), year >= 1873 && year < 1992, id)
    assert.equal(present('santa-maria-elisabetta'), year >= 1886, id)
    if (year >= 1500) {
      for (const area of ['murano', 'burano-torcello', 'sant-erasmo', 'lido', 'minor-islands']) {
        assert.ok(sample.some(person => record.rules[person.rule].area === area), id + ' ' + area)
      }
    }
    // The early quay is beside tidal marsh. Keep the entire trip on the dry side of the landing.
    const ground = new PolygonIndex()
    if (present('torcello-quay')) {
      for (const { properties, geometry } of earlyLandscape(id, 'working').features) {
        const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
        for (const polygon of polygons) ground.add(polygon.map(ring => ring.map(toLocal)), properties.classification)
      }
    }
    for (const person of sample) {
      const rule = record.rules[person.rule]
      const site = rule.sites.find(item => item.id === person.anchor)
      const [x, y] = toLocal(person.coordinate)
      const [u, v] = toLocal(site.coordinate)
      assert.ok(Math.hypot(x - u, y - v) <= site.radiusM + 0.01, person.id)
      if (person.anchor === 'torcello-quay') {
        assert.equal(rule.anchors, 'landings')
        assert.equal(rule.conjectural, true)
        const a = person.bearing * Math.PI / 180
        for (let step = 0; step <= 4 * Math.abs(person.walkM); step++) {
          const d = Math.sign(person.walkM) * step / 4
          assert.equal(ground.at(x + d * Math.sin(a), y + d * Math.cos(a)), 'land', person.id)
        }
      }
      assert.ok(year >= rule.years[0] && year <= rule.years[1], person.id)
      assert.equal(record.activities[person.activity].form.pose === 'cart', year >= 1997 && person.activity === 'island-carrier', person.id)
    }
  }
})
