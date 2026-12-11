import assert from 'node:assert/strict'
import test from 'node:test'
import { earlyInventory } from '../scripts/early-coverage.mjs'
import { earlyLandscape } from '../src/early-landscape.js'
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'
import { appearanceFor } from '../src/period-materials.js'

// Wave 4 of docs/islands-3d-plan.md: island settlement groups and locators in c. 1200 and c. 1346.
const groups = {
  'medieval-murano-parish-groups': { eras: ['c1200', 'c1346'], parts: 8 },
  'medieval-murano-bank-groups': { eras: ['c1346'], parts: 7 },
  'medieval-torcello-groups': { eras: ['c1200', 'c1346'], parts: 6 },
}
const locators = {
  'medieval-murano-santo-stefano': ['c1200', 'c1346'],
  'medieval-murano-san-martino': ['c1200', 'c1346'],
  'medieval-murano-san-salvatore': ['c1200', 'c1346'],
  'medieval-murano-san-cipriano': ['c1200', 'c1346'],
  'medieval-murano-santa-maria-degli-angeli': ['c1200', 'c1346'],
  'medieval-murano-san-mattia': ['c1346'],
  'medieval-burano-pievi': ['c1200', 'c1346'],
  'medieval-mazzorbo-pieve': ['c1200', 'c1346'],
  'medieval-mazzorbo-santa-caterina': ['c1346'],
}
const waters = ['low', 'working', 'high']
const attributes = ['position', 'footprint', 'height', 'roof', 'appearance', 'date']

function includesPoint(ring, [x, y]) {
  let inside = false
  for (let i = 1; i < ring.length; i++) {
    const [x1, y1] = ring[i - 1]
    const [x2, y2] = ring[i]
    if ((y1 > y) !== (y2 > y) && x < x1 + (x2 - x1) * (y - y1) / (y2 - y1)) inside = !inside
  }
  return inside
}
const polygons = ({ type, coordinates }) => type === 'Polygon' ? [coordinates] : type === 'MultiPolygon' ? coordinates : []
const covers = (geometry, point) => polygons(geometry).some(([outer, ...holes]) =>
  includesPoint(outer, point) && holes.every(ring => !includesPoint(ring, point)))
// The corners of a part and its centre.
const samples = ring => [...ring.slice(0, -1), ring.slice(0, -1).reduce(([x, y], [px, py], _, { length }) =>
  [x + px / length, y + py / length], [0, 0])]
const site = (era, id) => earlySiteFeatures(era).features.find(({ properties }) => properties.id === id)

test('island settlement groups stand on the land of their edition', () => {
  for (const [id, { eras, parts }] of Object.entries(groups)) {
    for (const era of eras) {
      const { geometry } = site(era, id)
      assert.equal(geometry.type, 'MultiPolygon', id)
      assert.equal(geometry.coordinates.length, parts, `${era} ${id}`)
      for (const water of waters) {
        // The c. 1200 terrain floods the Torcello shore at high water; the record says so.
        if (era === 'c1200' && water === 'high' && id === 'medieval-torcello-groups') continue
        const land = earlyLandscape(era, water).features.filter(({ properties }) => properties.classification === 'land')
        for (const [ring] of geometry.coordinates) {
          for (const point of samples(ring)) {
            assert.ok(land.some(({ geometry }) => covers(geometry, point)), `${era} ${water} ${id} ${point}`)
          }
        }
      }
    }
  }
  const highLand = earlyLandscape('c1200', 'high').features.filter(({ properties }) => properties.classification === 'land')
  const [ring] = site('c1200', 'medieval-torcello-groups').geometry.coordinates[0]
  assert.ok(!highLand.some(({ geometry }) => covers(geometry, ring[0])))
  assert.match(earlySiteRecord('medieval-torcello-groups', 'c1200').properties.note.en, /high-water scenario the model shows this ground as marsh/)
})

test('island groups keep clear of the other dated sites and of the locators', () => {
  for (const era of ['c1200', 'c1346']) {
    const features = earlySiteFeatures(era).features
    for (const id of Object.keys(groups).filter(id => groups[id].eras.includes(era))) {
      const { geometry } = features.find(({ properties }) => properties.id === id)
      for (const other of features.filter(({ properties }) => properties.id !== id)) {
        const points = other.geometry.type === 'Point' ? [other.geometry.coordinates]
          : polygons(other.geometry).flatMap(([outer]) => samples(outer))
        for (const point of points) assert.ok(!covers(geometry, point), `${era} ${id} covers ${other.properties.id}`)
        for (const [ring] of geometry.coordinates) {
          for (const point of samples(ring)) assert.ok(!covers(other.geometry, point), `${era} ${other.properties.id} covers ${id}`)
        }
      }
    }
  }
})

test('the island groups grade D only where nothing more is known of ordinary houses', () => {
  for (const [id, { eras }] of Object.entries(groups)) {
    for (const era of eras) {
      const { kind, site: siteId, grades, note } = earlySiteRecord(id, era).properties
      assert.equal(kind, 'block', id)
      // Not the Torcello detailed site, whose post-900 attributes may not be D.
      assert.notEqual(siteId, 'torcello', id)
      assert.deepEqual(attributes.map(attribute => grades[attribute]), ['C', 'D', 'D', 'D', 'D', 'C'], `${era} ${id}`)
      assert.match(note.en, /nothing more is known of these ordinary houses/, `${era} ${id}`)
      assert.match(note.it, /non si sa altro/, `${era} ${id}`)
      assert.match(note.en, era === 'c1200' ? /around 1200/ : /around 1346/, `${era} ${id}`)
      const appearance = appearanceFor(era, id)
      assert.deepEqual([appearance.wall.grade, appearance.roof.grade, appearance.colour.grade], ['D', 'D', 'D'], `${era} ${id}`)
    }
  }
})

test('island churches and pievi are locators in their own editions only', () => {
  for (const [id, eras] of Object.entries(locators)) {
    for (const era of ['c840', 'c1200', 'c1346', '1500']) {
      const record = earlySiteRecord(id, era)
      if (!eras.includes(era)) {
        assert.equal(record, undefined, `${era} ${id}`)
        continue
      }
      const { kind, grades, note } = record.properties
      assert.equal(kind, 'locator', id)
      assert.deepEqual(attributes.map(attribute => grades[attribute]), ['C', 'N', 'N', 'N', 'N', 'C'], `${era} ${id}`)
      assert.match(note.en, /draws no building/, id)
      assert.match(note.it, /non disegna alcun edificio/, id)
    }
  }
  // San Pietro Martire rests on a will of 1348, after the c. 1346 edition.
  for (const era of ['c1200', 'c1346']) {
    assert.ok(!earlySiteFeatures(era).features.some(({ properties }) => properties.id.includes('san-pietro-martire')), era)
  }
})

test('Burano and Mazzorbo take locators only while their terrain draws no ground', () => {
  for (const era of ['c1200', 'c1346']) {
    const features = earlySiteFeatures(era).features.filter(({ properties }) => properties.site === 'medieval-burano-mazzorbo')
    assert.ok(features.length >= 2, era)
    for (const { geometry, properties } of features) {
      assert.equal(geometry.type, 'Point', properties.id)
      for (const water of waters) {
        const cell = earlyLandscape(era, water).features.find(({ geometry: cell }) => covers(cell, geometry.coordinates))
        assert.notEqual(cell?.properties.classification, 'land', `${era} ${water} ${properties.id}`)
      }
    }
  }
})

test('the new island records belong to the northern lagoon rows', () => {
  const rows = earlyInventory().rows
  for (const era of ['c1200', 'c1346']) {
    const row = rows.find(row => row.areaId === 'northern-lagoon' && row.eraId === era)
    for (const id of [...Object.keys(groups), ...Object.keys(locators)]) {
      const present = (groups[id]?.eras ?? locators[id]).includes(era)
      assert.equal(row.featureIds.includes(id), present, `${era} ${id}`)
    }
  }
})
