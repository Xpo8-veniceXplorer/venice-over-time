import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { editionYear, peopleEditions, peopleOutputPath, PolygonIndex, segmentDistance } from '../scripts/people.mjs'
import { toLocal } from '../scripts/boats.mjs'
import { earlyLandscape } from '../src/early-landscape.js'
import { editionSlot } from '../src/evidence-editions.js'
import { figureReach } from '../src/figure-forms.js'
import { personEvidence, personPlacement } from '../src/people-evidence.js'

const shipped = id => JSON.parse(readFileSync(peopleOutputPath(id), 'utf8'))

test('island work follows the inhabited sites, working fields and gaps in occupation of each edition', () => {
  for (const id of peopleEditions) {
    const year = editionYear(id)
    const { people, record } = shipped(id)
    const sample = people.map(personPlacement).filter(person => person.rule.startsWith('island-'))
    const present = site => sample.some(person => person.anchor === site)
    assert.equal(present('torcello-quay'), year >= 700 && year <= 1120, id)
    assert.equal(present('san-nicolo'), year >= 1100 && year <= 1729, id)
    if (present('san-nicolo')) {
      const { en, it } = record.rules['island-nicolo'].position.reason
      assert.match(en, /medieval course is unknown.*16th and 17th centuries.*cloister.*routes are unknown/, id)
      assert.match(it, /Non se ne conosce il tracciato medievale.*XVI e il XVII secolo.*chiostro.*percorsi.*ignoti/, id)
    }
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

test('each grower and the full reach of the hoe stay inside the dated field', () => {
  const { features } = JSON.parse(readFileSync('public/city/revisions.geojson', 'utf8'))
  for (const id of peopleEditions.filter(id => editionYear(id) >= 1600 && editionYear(id) <= 1913)) {
    const fields = new PolygonIndex()
    for (const { properties, geometry } of features) {
      if (!['sant-erasmo-cultivated-ground', 'burano-torcello-orchard-ground'].includes(properties.id)) continue
      if (editionSlot(id) < properties.first || editionSlot(id) > properties.last) continue
      for (const polygon of geometry.coordinates) {
        const rings = polygon.map(ring => ring.map(toLocal))
        fields.add(rings, rings)
      }
    }
    const { record, people } = shipped(id)
    const reach = figureReach(record.activities['island-grower'].form)
    for (const grower of people.map(personPlacement).filter(p => p.activity === 'island-grower')) {
      const point = toLocal(grower.coordinate)
      const field = fields.at(...point)
      assert.ok(field, grower.id)
      for (const ring of field) {
        assert.ok(ring.every((b, i) => !i || segmentDistance(point, ring[i - 1], b) > reach), grower.id)
      }
    }
  }
})

test('each island delivery cites its own site for the date and the carrier model for the load', () => {
  const { record, people } = shipped('c1120')
  for (const carrier of people.map(personPlacement).filter(p => p.activity === 'island-carrier')) {
    const { attributes } = personEvidence(record, carrier)
    assert.deepEqual(attributes.date.sourceIds, record.rules[carrier.rule].position.sourceIds)
    assert.deepEqual(attributes.footprint.sourceIds, record.activities.porter.grades.footprint.sourceIds)
  }
})
