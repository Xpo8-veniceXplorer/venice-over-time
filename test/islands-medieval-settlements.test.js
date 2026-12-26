import assert from 'node:assert/strict'
import test from 'node:test'
import { earlyInventory } from '../scripts/early-coverage.mjs'
import { earlyLandscape } from '../src/early-landscape.js'
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'
import { earlyStyle } from '../src/early-style.js'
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
const edges = rings => rings.flatMap(ring => ring.slice(1).map((point, i) => [ring[i], point]))
const turn = ([ax, ay], [bx, by], [cx, cy]) => Math.sign((bx - ax) * (cy - ay) - (by - ay) * (cx - ax))
// Two segments cross at a point inside both.
const cross = ([a, b], [c, d]) => turn(a, b, c) * turn(a, b, d) < 0 && turn(c, d, a) * turn(c, d, b) < 0
// A part's footprint and a polygon share area: their edges cross, or a vertex of one lies inside the other.
function overlaps(ring, geometry) {
  const rings = polygons(geometry).flat()
  const sides = edges([ring])
  return edges(rings).some(edge => sides.some(side => cross(edge, side))) ||
    ring.some(point => covers(geometry, point)) || rings.flat().some(point => includesPoint(ring, point))
}
const site = (era, id, water) => earlySiteFeatures(era, undefined, undefined, { water }).features
  .find(({ properties }) => properties.id === id)
const marshAtHigh = (era, id) => era === 'c1200' && id === 'medieval-torcello-groups'

test('island settlement groups stand wholly on the land of their edition', () => {
  for (const [id, { eras, parts }] of Object.entries(groups)) {
    for (const era of eras) {
      const { geometry } = site(era, id)
      assert.equal(geometry.type, 'MultiPolygon', id)
      assert.equal(geometry.coordinates.length, parts, `${era} ${id}`)
      for (const water of waters) {
        // The terrain cells tile the model's extent, so a part lies on land when no other cell overlaps it.
        const cells = earlyLandscape(era, water).features
        const wet = cells.filter(({ properties }) => properties.classification !== 'land')
        for (const [ring] of geometry.coordinates) {
          assert.ok(cells.some(cell => overlaps(ring, cell.geometry)), `${era} ${water} ${id}`)
          const under = wet.filter(cell => overlaps(ring, cell.geometry)).map(({ properties }) => properties.classification)
          if (water === 'high' && marshAtHigh(era, id)) assert.ok(under.length, `${era} ${water} ${id}`)
          else assert.deepEqual(under, [], `${era} ${water} ${id} ${ring[0]}`)
        }
      }
    }
  }
})

test('the c. 1200 Torcello groups leave the high-water scene, where the terrain under them is marsh', () => {
  for (const [id, { eras }] of Object.entries(groups)) {
    for (const era of eras) {
      for (const water of waters) {
        const shown = !(water === 'high' && marshAtHigh(era, id))
        assert.equal(Boolean(site(era, id, water)), shown, `${era} ${water} ${id}`)
        const style = earlyStyle(era, { water })
        assert.equal(style.sources['early-sites'].data.features.some(({ properties }) => properties.id === id), shown,
          `${era} ${water} ${id} style`)
      }
      // The record stays readable in every scenario, and the inventories keep it.
      assert.ok(earlySiteRecord(id, era), `${era} ${id}`)
      assert.ok(site(era, id), `${era} ${id}`)
    }
  }
  const { note } = earlySiteRecord('medieval-torcello-groups', 'c1200').properties
  assert.match(note.en, /model shows this ground as marsh, so the volumes are left out of that scenario/)
  assert.match(note.it, /i volumi non compaiono in quello scenario/)
})

test('island groups keep clear of the other dated sites and of the locators', () => {
  for (const era of ['c1200', 'c1346']) {
    const features = earlySiteFeatures(era).features
    for (const id of Object.keys(groups).filter(id => groups[id].eras.includes(era))) {
      const { geometry } = features.find(({ properties }) => properties.id === id)
      for (const other of features.filter(({ properties }) => properties.id !== id)) {
        for (const [ring] of geometry.coordinates) {
          if (other.geometry.type === 'Point') assert.ok(!includesPoint(ring, other.geometry.coordinates), `${era} ${id} covers ${other.properties.id}`)
          else assert.ok(!overlaps(ring, other.geometry), `${era} ${id} overlaps ${other.properties.id}`)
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

test('the 1064 list supports island locators from c. 1100 without locating buildings or backdating signatures', () => {
  for (const id of ['medieval-burano-pievi', 'medieval-mazzorbo-pieve']) {
    const burano = id === 'medieval-burano-pievi'
    for (const era of ['c840', 'c1000', 'c1050']) assert.equal(earlySiteRecord(id, era), undefined)
    for (const era of ['c1100', 'c1120', 'c1160']) {
      const { properties, sources } = earlySiteRecord(id, era)
      assert.equal(properties.kind, 'locator')
      assert.deepEqual(attributes.map(key => properties.grades[key]), ['C', 'N', 'N', 'N', 'N', 'A'])
      for (const source of ['besta-torcello', 'kehr-torcello']) {
        assert.ok(properties.sourceIds.includes(source) && sources[source].url, source)
      }
      for (const locale of ['en', 'it']) {
        const note = properties.note[locale]
        assert.match(note, /1064/)
        if (era === 'c1100') {
          assert.match(note, burano ? /ambas burianas/ : /maiorbiensem/)
          assert.doesNotMatch(note, /1106|1111/)
        }
        if (era === 'c1120') assert.match(note, /1106/)
        if (era !== 'c1100' && !burano) assert.match(note, /1111/)
        assert.equal(note.includes('1151'), burano && era === 'c1160')
        assert.doesNotMatch(note, /1187/)
      }
    }
  }
})

test('Burano and Mazzorbo take locators only while their terrain draws no ground', () => {
  for (const era of ['c1100', 'c1120', 'c1160', 'c1200', 'c1346']) {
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
