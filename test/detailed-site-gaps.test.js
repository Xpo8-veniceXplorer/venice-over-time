import assert from 'node:assert/strict'
import test from 'node:test'
import { featureFilter } from '@maplibre/maplibre-gl-style-spec'
import { Box3, Raycaster, Vector3 } from 'three'
import { evidenceSources, featureEvidence } from '../src/city-evidence.js'
import { landmarkDefinitions } from '../src/city-landmarks.js'
import { earlyLandmarksForEra } from '../src/early-landmark-history.js'
import { earlyStyle } from '../src/early-style.js'
import { reconstructionNotes } from '../src/reconstruction-notes.js'

const site = (era, id, overview = false) => landmarkDefinitions(era).find(feature => feature.id === id)?.build(overview)
const grades = (era, id) => Object.values(featureEvidence(era, id).attributes).map(({ grade }) => grade).join('')
const hit = (model, origin, direction) => new Raycaster(new Vector3(...origin), new Vector3(...direction)).intersectObject(model)[0]
const venetianFoot = 0.347735

test('the 1500 Salute site shows the Santissima Trinità precinct on the open canal front', () => {
  for (const overview of [false, true]) {
    const precinct = site('1500', 'santa-maria-della-salute', overview)
    assert.match(precinct.name, /Santissima Trinità/)
    const { min, max } = new Box3().setFromObject(precinct)
    // Between the Rio della Salute and the customs block, short of the canal edge.
    assert.ok(min.x > -29 && max.x < 35 && min.y > 7 && max.y < 50, `${min.x} ${max.x} ${min.y} ${max.y}`)
    assert.ok(max.z > 15 && max.z < 21)
  }
  assert.doesNotMatch(site('c1729', 'santa-maria-della-salute').name, /Trinità/)
  const record = featureEvidence('1500', 'santa-maria-della-salute')
  assert.equal(record.state, 'inferred')
  assert.equal(grades('1500', 'santa-maria-della-salute'), 'CCCCCB')
  for (const id of ['1500', 'salute-trinita-history', 'salute-trinita-detail']) assert.ok(record.sourceIds.includes(id), id)
  // The dated woodcut backs the date. The history also dates the 1631 demolition.
  assert.deepEqual(record.attributes.date.sourceIds, ['salute-trinita-woodcut-1500'])
  assert.match(record.attributes.date.note.en, /1631/)
  assert.match(record.form.en, /Santissima Trinità/)
  assert.match(record.form.it, /Santissima Trinità/)
  const en = reconstructionNotes('1500', 'santa-maria-della-salute', 'en')
  const it = reconstructionNotes('1500', 'santa-maria-della-salute', 'it')
  assert.match(en.place, /Teutonic Knights.*woodcut.*estimated.*1630.*1631/)
  assert.match(it.place, /Cavalieri Teutonici.*xilografia.*stimati.*1630.*1631/)
  assert.equal(en.url, evidenceSources['salute-trinita-history'].url)
})

test('the 1500 San Stae runs parallel to the canal with a crenellated tower and no roof', () => {
  const church = site('1500', 'san-stae')
  assert.match(church.name, /parallel to the canal/)
  // The ridge runs along local X, and the façade faces the salizada at local -X.
  for (const x of [-6, 4, 12]) assert.ok(Math.abs(hit(church, [x, -3, 40], [0, 0, -1]).point.z - 13.6) < 0.05, x)
  assert.ok(hit(church, [4, -6, 40], [0, 0, -1]).point.z < 13)
  const front = hit(church, [-30, -3, 2], [1, 0, 0])
  assert.ok(front.point.x < -10.9 && front.point.x > -11.3)
  assert.equal(front.object.material.name, 'landmark-ink')
  // The tower is open at the top between merlons on the mapped bell-tower site, at both detail levels.
  for (const model of [church, site('1500', 'san-stae', true)]) {
    assert.ok(Math.abs(hit(model, [-7.3, -16.2, 40], [0, 0, -1]).point.z - 21) < 0.01)
    assert.ok(Math.abs(hit(model, [-7.3 - 3.15, -16.2 + 0.97, 40], [0, 0, -1]).point.z - 22.2) < 0.01)
  }
  assert.equal(grades('1500', 'san-stae'), 'CCCCCB')
  const { sourceIds, attributes } = featureEvidence('1500', 'san-stae')
  for (const id of ['1500', 'san-stae-veneziamuseo', 'san-stae-orientation', 'san-stae-bell-tower-osm']) assert.ok(sourceIds.includes(id), id)
  // The date grade B rests on the dated woodcut.
  assert.deepEqual(attributes.date.sourceIds, ['san-stae-woodcut-1500'])
  for (const locale of ['en', 'it']) {
    assert.match(reconstructionNotes('1500', 'san-stae', locale).place, /S\. Stai.*1678/)
  }
})

test('measured principal dimensions are graded A only for a measurement of the edition date', () => {
  const height = (era, id) => featureEvidence(era, id).attributes.height
  const footprint = (era, id) => featureEvidence(era, id).attributes.footprint
  const salute = 'santa-maria-della-salute'
  assert.equal(height('c1729', salute).grade, 'B')
  assert.ok(height('c1729', salute).sourceIds.includes('salute-canaletto-400519'))
  // Diedo's plates were published in 1858 and their drawing date is unestablished.
  for (const era of ['1846', 'c1863', 'c1886', '1913', '1997', 'today']) {
    assert.equal(height(era, salute).grade, 'C', era)
    assert.ok(['salute-diedo-section', 'salute-diedo-full-section'].every(id => height(era, salute).sourceIds.includes(id)), era)
  }
  // Plate 213 gives 168 Venetian feet from its base line to the top of the lantern cap.
  const lead = site('today', salute).children.find(mesh => mesh.material.name === 'landmark-lead')
  assert.ok(Math.abs(new Box3().setFromObject(lead).max.z - 168 * venetianFoot) < 0.5)

  const redentore = 'il-redentore'
  // The 1961 plan corroborates two dimensions. It matches no edition date and its apse rooms differ from the mesh.
  for (const era of ['c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']) {
    assert.equal(footprint(era, redentore).grade, 'C', era)
    assert.ok(featureEvidence(era, redentore).sourceIds.includes('redentore-cisa-plan'), era)
  }
  // The July 1961 plan gives about 28.4-29.5 m across and 71-73 m from apse to façade wall.
  const church = site('today', redentore)
  const width = 2 * hit(church, [40, 12, 8], [-1, 0, 0]).point.x
  const length = hit(church, [12, 60, 10], [0, -1, 0]).point.y - hit(church, [0, -60, 5], [0, 1, 0]).point.y
  assert.ok(width > 28.4 && width < 29.5, String(width))
  assert.ok(length > 70.9 && length < 73.2, String(length))

  const campanile = 'campanile-di-san-marco'
  // Donghi's section of June 1913 is a measurement of the 1913 edition date only.
  for (const [era, grade] of [['c1863', 'C'], ['1913', 'A'], ['1997', 'C'], ['today', 'C']]) {
    assert.equal(height(era, campanile).grade, grade, era)
  }
  for (const era of ['1913', '1997', 'today']) assert.ok(height(era, campanile).sourceIds.includes('campanile-donghi-1913'), era)
  for (const overview of [false, true]) {
    assert.ok(Math.abs(new Box3().setFromObject(site('1913', campanile, overview)).max.z - 100.06) < 0.01)
  }
})

test('San Stae has a terrain state before its church and a marker from c. 1200', () => {
  const row = era => earlyLandmarksForEra(era).find(({ siteId }) => siteId === 'san-stae')
  for (const era of ['421', 'c540']) {
    assert.equal(row(era).state, 'absent')
    assert.match(row(era).note.en, /marsh at the working water level/)
    assert.match(row(era).note.it, /barena al livello di riferimento/)
  }
  for (const era of ['c700', 'c840']) {
    assert.equal(row(era).state, 'absent')
    assert.match(row(era).note.en, /low dry ground/)
    assert.match(row(era).note.it, /terreno basso e asciutto/)
  }
  for (const era of ['c1200', 'c1346']) {
    assert.equal(row(era).state, 'present')
    assert.match(row(era).note.en, /marker locates the church site/i)
    const style = earlyStyle(era, {})
    const marker = featureFilter(style.layers.find(layer => layer.id === 'early-site-locator').filter)
    const { properties } = style.sources['early-sites'].data.features.find(({ properties }) => properties.id === 'medieval-san-stae')
    assert.ok(marker.filter({ zoom: 18 }, { type: 1, properties }), era)
    // The marker draws no building, so its form attributes do not apply.
    assert.deepEqual(['position', 'footprint', 'height', 'roof', 'appearance', 'date']
      .map(attribute => properties[attribute + '_grade']).join(''), 'CNNNNC', era)
  }
  assert.equal(earlyStyle('c840', {}).layers.some(layer => layer.id === 'early-site-locator'), false)
})
