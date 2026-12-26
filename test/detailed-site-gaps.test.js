import assert from 'node:assert/strict'
import test from 'node:test'
import { featureFilter } from '@maplibre/maplibre-gl-style-spec'
import { Box3, Raycaster, Vector3 } from 'three'
import { evidenceSources, featureEvidence } from '../src/city-evidence.js'
import { landmarkDefinitions } from '../src/city-landmarks.js'
import { earlyLandmarksForEra } from '../src/early-landmark-history.js'
import { earlyLandscape } from '../src/early-landscape.js'
import { earlyStyle } from '../src/early-style.js'
import { insideFootprint, waterLevels } from '../src/state.js'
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

test('from c. 1729 the San Stae campanile stands on its surveyed site behind the church', () => {
  // OSM way 1041600655 (version 1) and the EPFL 1808 tower, way/21524 in parcel SM.
  const mapped = [[12.3303847, 45.4412257], [12.3304347, 45.4412796], [12.3305088, 45.4412457], [12.3304726, 45.4412069], [12.3304586, 45.4411918]]
  const register1808 = [[12.3304561, 45.4412334], [12.3304823, 45.4412586], [12.3304211, 45.4412887], [12.3303704, 45.4412399], [12.3304306, 45.4412085]]
  const north = 2 * Math.PI * 6371008.8 / 360
  const east = north * Math.cos(45.44132 * Math.PI / 180)
  const metres = ([lon, lat], [lon0, lat0]) => [(lon - lon0) * east, (lat - lat0) * north]
  const centroid = (ring, origin) => {
    const points = ring.map(point => metres(point, origin))
    let [area, x, y] = [0, 0, 0]
    points.forEach(([x1, y1], index) => {
      const [x2, y2] = points[(index + 1) % points.length]
      const cross = x1 * y2 - x2 * y1
      area += cross / 2
      x += (x1 + x2) * cross
      y += (y1 + y2) * cross
    })
    return [x / (6 * area), y / (6 * area)]
  }
  for (const era of ['c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']) {
    const { coordinate, bearing, build } = landmarkDefinitions(era).find(({ id }) => id === 'san-stae')
    const church = build(false)
    // Only the belfry, spire and cross rise above the nave ridge.
    const top = new Box3()
    for (const mesh of church.children) {
      const position = mesh.geometry.attributes.position
      for (let index = 0; index < position.count; index++) {
        if (position.getZ(index) > 24.5) top.expandByPoint(new Vector3().fromBufferAttribute(position, index))
      }
    }
    const [x, y] = [(top.min.x + top.max.x) / 2, (top.min.y + top.max.y) / 2]
    const angle = bearing * Math.PI / 180
    const tower = [x * Math.cos(angle) + y * Math.sin(angle), y * Math.cos(angle) - x * Math.sin(angle)]
    const distance = (ring) => Math.hypot(...centroid(ring, coordinate).map((value, index) => value - tower[index]))
    assert.ok(distance(mapped) < 1, `${era} ${distance(mapped)}`)
    assert.ok(distance(register1808) < 3, `${era} ${distance(register1808)}`)
    // No second tower is left beside the façade.
    assert.ok(hit(church, [-10.15, 13.2, 40], [0, 0, -1]).point.z < 15, era)
    // Through the shaft's depth, no nave or chancel wall or roof enters it, at either detail level.
    for (const model of [church, build(true)]) {
      const west = hit(model, [-40, y, 16], [1, 0, 0]).point.x
      const east = hit(model, [40, y, 22], [-1, 0, 0]).point.x
      for (const depth of [-2.25, -1.2, 0, 1.2, 2.25]) {
        for (const z of [6, 12.2, 14, 16, 19.5]) {
          for (const [start, direction] of [[-40, 1], [40, -1]]) {
            const crossings = new Raycaster(new Vector3(start, y + depth, z), new Vector3(direction, 0, 0)).intersectObject(model)
            const inside = crossings.filter(({ point }) => point.x > west + 0.01 && point.x < east - 0.01)
            assert.deepEqual(inside.map(({ point }) => point.x), [], `${era} ${depth} ${z}`)
          }
        }
      }
    }
  }
  // Only the current map shows the tower at an edition's date. Earlier editions carry the 1808 site back or forward.
  const mappedIds = ['san-stae-osm', 'san-stae-bell-tower-osm', 'san-stae-campanile-1808']
  for (const era of ['c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']) {
    const record = featureEvidence(era, 'san-stae')
    const { position, footprint } = record.attributes
    assert.equal(grades(era, 'san-stae'), era === 'today' ? 'BCCCBC' : 'CCCCCC', era)
    for (const id of mappedIds) assert.ok(position.sourceIds.includes(id) && footprint.sourceIds.includes(id), `${era} ${id}`)
    for (const id of [...position.sourceIds, ...footprint.sourceIds]) assert.ok(record.sourceIds.includes(id) && evidenceSources[id], `${era} ${id}`)
    assert.match(footprint.note.en, /9\.9 m wide, between the 9\.5 m of the 1808 register and the 10\.2 m/)
    assert.match(footprint.note.it, /9,9 m, tra i 9,5 m del catasto del 1808 e i 10,2 m/)
    // Only c. 1729 rests on the renewal record and the view of about 1720.
    const before1808 = ['san-stae-veneziamuseo', 'san-stae-lovisa-1720']
    assert.equal(before1808.every(id => position.sourceIds.includes(id)), era === 'c1729', era)
    // The Austrian sheet corroborates 1846 without raising its grade.
    assert.equal(position.sourceIds.includes('san-stae-santa-croce-iii'), era === '1846', era)
  }
  const note = era => featureEvidence(era, 'san-stae').attributes.position.note
  assert.match(note('c1729').en, /model infers the same site.*C, carried back from the 1808 register/)
  assert.match(note('c1729').it, /modello deduce lo stesso sito.*C, ripresa a ritroso dal catasto del 1808/)
  for (const era of ['1846', 'c1863', 'c1886', '1913', '1997']) {
    assert.match(note(era).en, /2\.2 m.*C, carried forward from the 1808 register/, era)
    assert.match(note(era).it, /2,2 m.*C, ripresa dal catasto del 1808/, era)
  }
  assert.match(note('1846').en, /parcel M.*does not raise the grade/)
  assert.match(note('1846').it, /particella.*non alza il grado/)
  // The 2012 façade photograph already grades Today's appearance B.
  assert.ok(featureEvidence('today', 'san-stae').attributes.position.sourceIds.includes('arpav-ctrn-edifici'))
  assert.match(note('today').en, /position is B/)
  assert.match(note('today').it, /posizione è B/)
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
  const site = [12.33064, 45.44132]
  const coversSite = ({ type, coordinates }) => (type === 'Polygon' ? [coordinates] : coordinates)
    .some(([outer, ...holes]) => insideFootprint(site, outer) && !holes.some(hole => insideFootprint(site, hole)))
  const flat = ['mudflat', 'mudflat', 'mudflat']
  for (const [era, classes, en, it] of [
    ['421', flat, /mudflat at every water level/, /velma a ogni livello/],
    ['c540', ['marsh', 'mudflat', 'mudflat'], /marsh at low water and mudflat at working and high water/, /barena con acqua bassa e velma con acqua di riferimento e alta/],
    ['c700', ['marsh', 'marsh', 'mudflat'], /marsh at low and working water and mudflat at high water/, /barena con acqua bassa e di riferimento e velma con acqua alta/],
    ['c840', flat, /mudflat at every water level/, /velma a ogni livello/],
  ]) {
    assert.equal(row(era).state, 'absent')
    assert.match(row(era).note.en, en)
    assert.match(row(era).note.it, it)
    for (const [index, water] of waterLevels.entries()) {
      const cells = earlyLandscape(era, water).features.filter(({ geometry }) => coversSite(geometry))
      assert.deepEqual(cells.map(({ properties }) => [properties.zone, properties.classification]), [['rivoalto-flats', classes[index]]], era)
    }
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
  // The locator layer already serves the Torcello baptistery. Check San Stae itself across its first record in 1127.
  const stae = era => earlyStyle(era).sources['early-sites'].data.features.filter(({ properties }) =>
    ['san-stae-early-church', 'medieval-san-stae'].includes(properties.id))
  for (const era of ['421', 'c540', 'c700', 'c840', 'c1000', 'c1050', 'c1100', 'c1120']) assert.deepEqual(stae(era), [], era)
  assert.deepEqual(stae('c1160').map(({ properties }) => properties.kind), ['building'])
})
