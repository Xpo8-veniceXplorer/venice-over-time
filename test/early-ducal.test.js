import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Box3, Raycaster, Vector3 } from 'three'
import appearanceData from '../research/data/period-appearance.json' with { type: 'json' }
import { earlyDucalLandmarks } from '../src/early-ducal.js'
import { rooflessEarlyVolume } from '../src/early-roof-forms.js'
import { allPlaces, editions } from '../src/catalog.js'
import { earlyFeatureCard, earlyReview } from '../src/early-reader.js'
import { earlySiteRecord } from '../src/early-sites.js'
import { earlyStyle } from '../src/early-style.js'
import { finishLandmarkMesh } from '../src/engraving.js'
import { appearanceFieldsFor, appearanceFor, periodAppearanceSources, periodMaterials } from '../src/period-materials.js'
import { readState } from '../src/state.js'

const { features, sources } = JSON.parse(readFileSync(new URL('../research/data/early-ducal.json', import.meta.url)))
const readings = ['cattaneo', 'forlati', 'dorigo', 'herzner']
const active = (era, reading) => features.filter(({ properties: p }) =>
  p.eras.includes(era) && (!p.reading || p.reading === reading))

const cross = ([ax, ay], [bx, by], [cx, cy]) => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)
const area = ring => ring.slice(1, -1).reduce((sum, p, i) => sum + cross(ring[0], p, ring[i + 2]), 0) / 2

test('ducal volumes have local simple rings, cited evidence and bilingual notes', () => {
  const ids = features.map(({ properties }) => properties.id)
  assert.equal(new Set(ids).size, ids.length)
  for (const { geometry, properties: p } of features) {
    assert.equal(p.site, 'ducal-centre')
    assert.ok(p.height > (p.base ?? 0), p.id)
    assert.ok(p.sourceIds.length > 0)
    for (const id of p.sourceIds) {
      assert.ok(sources[id]?.title && sources[id]?.rights, id)
      assert.equal(new URL(sources[id].url).protocol, 'https:')
    }
    assert.ok(p.label.en && p.label.it && p.note.en && p.note.it, p.id)
    assert.equal(Object.keys(p.grades).length, 6)
    for (const [attribute, value] of Object.entries(p.grades)) {
      assert.match(value, attribute === 'roof' && rooflessEarlyVolume(p) ? /^N$/ : /^[ABCD]$/, `${p.id} ${attribute}`)
    }
    const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
    for (const polygon of polygons) {
      for (const [ringIndex, ring] of polygon.entries()) {
        assert.deepEqual(ring[0], ring.at(-1), p.id)
        assert.ok((ringIndex ? -1 : 1) * area(ring) > 0, p.id)
        for (const [i, [lng, lat]] of ring.slice(0, -1).entries()) {
          assert.ok(lng > 12.338 && lng < 12.342 && lat > 45.432 && lat < 45.436, p.id)
          for (let j = i + 2; j < ring.length - 1; j++) {
            const [a, b, c, d] = [ring[i], ring[i + 1], ring[j], ring[j + 1]]
            const crossing = cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0
            assert.ok(!crossing, p.id)
          }
        }
      }
    }
  }
})

test('the four church readings change the plan and its roof without moving the castrum', () => {
  const fixed = active('c840', 'forlati').filter(({ properties }) => !properties.reading)
  assert.equal(fixed.length, 3)
  const extents = new Set()
  const peaks = new Set()
  for (const reading of readings) {
    const edition = active('c840', reading)
    assert.deepEqual(edition.filter(({ properties }) => !properties.reading), fixed)
    const [church] = edition.filter(({ properties }) => properties.reading === reading)
    extents.add(area(church.geometry.coordinates[0]))
    const [roof] = earlyDucalLandmarks('c840', reading)
    assert.equal(roof.id, church.properties.id)
    const bounds = new Box3().setFromObject(roof.build(false))
    assert.ok(Math.abs(bounds.min.z - church.properties.height) < 0.1)
    peaks.add(bounds.max.z)
  }
  assert.equal(extents.size, 4)
  assert.equal(peaks.size, 4)
  assert.equal(earlyDucalLandmarks('c840')[0].id, 'ducal-first-dorigo')
  assert.deepEqual(earlyDucalLandmarks('c700'), [])
  assert.deepEqual(earlyDucalLandmarks('1500'), [])
})

// Metres from the outer south-west corner of the castle: x east along its south wall, y north along the Piazzetta.
const castlePlan = () => {
  const rings = id => {
    const { type, coordinates } = features.find(({ properties }) => properties.id === id).geometry
    return type === 'Polygon' ? coordinates : coordinates.map(([ring]) => ring)
  }
  const [origin, along] = rings('ducal-castrum')[0]
  const metres = ([lng, lat]) => [(lng - origin[0]) * 111195 * Math.cos(origin[1] * Math.PI / 180), (lat - origin[1]) * 111195]
  const [east, north] = metres(along)
  const side = Math.hypot(east, north)
  const local = point => {
    const [x, y] = metres(point)
    return [(x * east + y * north) / side, (y * east - x * north) / side]
  }
  const box = ring => {
    const [xs, ys] = [0, 1].map(axis => ring.map(point => local(point)[axis]))
    return { west: Math.min(...xs), east: Math.max(...xs), south: Math.min(...ys), north: Math.max(...ys) }
  }
  return { rings, local, box }
}

test('the north-west tower follows Galli beyond the north wall, clear of the entrance and all four churches', () => {
  const { rings, local, box } = castlePlan()
  const tower = rings('ducal-castrum-towers').map(box).reduce((a, b) => a.north > b.north ? a : b)
  const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < .15, `${actual.toFixed(2)} m, expected ${expected} m`)
  near(tower.east - tower.west, 14)
  near(tower.south, 61)
  near(tower.north, 75)
  near(tower.south, box(rings('ducal-castrum')[0]).north)
  assert.ok(tower.south > 59, 'the entrance 52–59 m north stays open')
  assert.ok(tower.west < 0, 'the tower projects west')
  // The tower is a rectangle on these axes, so a church is clear when no point along its outline falls inside.
  for (const { geometry, properties: { id } } of features.filter(({ properties }) => properties.id.startsWith('ducal-first-'))) {
    const outline = geometry.coordinates[0].map(local)
    for (const [i, [x2, y2]] of outline.slice(1).entries()) {
      const [x1, y1] = outline[i]
      for (let t = 0; t <= 1; t += .01) {
        const [x, y] = [x1 + t * (x2 - x1), y1 + t * (y2 - y1)]
        assert.ok(x <= tower.west || x >= tower.east || y <= tower.south || y >= tower.north, id)
      }
    }
  }
})

test('the hall leaves the south-west court open', () => {
  const { rings, box } = castlePlan()
  const court = box(rings('ducal-castrum')[1])
  const hall = box(rings('ducal-castrum-hall')[0])
  assert.ok(hall.south - court.south > 30, `${(hall.south - court.south).toFixed(1)} m of open court`)
  assert.ok(hall.north < court.north && hall.west > court.west && hall.east < court.east)
})

test('the castle cites Galli at c. 840 and c. 1000 and discloses the canal and the conflicting tower', () => {
  for (const era of ['c840', 'c1000']) {
    for (const id of ['ducal-castrum', 'ducal-castrum-towers', 'ducal-castrum-hall']) {
      assert.ok(earlySiteRecord(id, era).properties.sourceIds.includes('galli-1889-plan'), `${era} ${id}`)
    }
    const enclosure = earlySiteRecord('ducal-castrum', era).properties.note
    assert.match(enclosure.en, /25\.70 m.*canal 7 m wide.*not drawn/)
    assert.match(enclosure.it, /25,70 m.*canale largo 7 m.*Non è disegnato/)
    const towers = earlySiteRecord('ducal-castrum-towers', era).properties.note
    assert.match(towers.en, /MUVE places.*south-east.*Galli has no palace.*before 1173/)
    assert.match(towers.it, /MUVE colloca.*sud-est.*Per Galli prima del 1173/)
  }
})

test('the c. 840 enclosure exposes inferred masonry and unidentified rock in either language', () => {
  const id = 'ducal-castrum'
  const { wall, colour, roof } = appearanceFor('c840', id)
  assert.deepEqual([wall.value, wall.grade], ['masonry', 'C'])
  assert.deepEqual([colour.value, colour.grade, roof.value, roof.grade], ['#817a6c', 'C', 'unspecified', 'D'])
  assert.deepEqual(appearanceFieldsFor('c840', id), ['wall', 'roof', 'colour'])
  const galli = periodAppearanceSources['galli-ducal-exposures'].url
  const controlIds = ['ducal-castrum-towers', 'ducal-castrum-hall']
  for (const control of controlIds) {
    const { wall } = appearanceFor('c840', control)
    assert.deepEqual([wall.value, wall.grade], ['masonry', 'C'], control)
    assert.ok(!wall.sourceIds.includes('galli-ducal-exposures'), control)
  }
  for (const [locale, label, title, placeholder, limits] of [
    ['en', 'Ducal castrum, enclosure', 'Masonry · C · Inferred', 'D · Placeholder', 'The rock type and source of the c. 840 enclosure remain unidentified, so the model shows generic masonry.'],
    ['it', 'Castrum ducale, cinta', 'Muratura · C · Inferito', 'D · Segnaposto', 'Il tipo e la provenienza della pietra della cinta intorno all’840 restano non identificati, perciò il modello mostra una muratura generica.'],
  ]) {
    const eras = editions(locale)
    const era = eras.find(item => item.id === 'c840')
    for (const input of ['', 'invalid', ...readings]) {
      const state = readState('?era=c840&place=palazzo-ducale' + (input ? '&reading=' + input : ''), eras, allPlaces)
      const { reading } = state
      assert.equal(reading, readings.includes(input) ? input : 'dorigo')
      const { data } = earlyStyle('c840', { reading }).sources['early-sites']
      const ducal = data.features.filter(feature => feature.properties.site === 'ducal-centre')
      assert.deepEqual(ducal.map(feature => feature.properties.id).sort(),
        [id, ...controlIds, 'ducal-first-' + reading, ...(reading === 'dorigo' ? ['ducal-first-dorigo-atrium'] : [])].sort())
      const enclosure = ducal.find(feature => feature.properties.id === id)
      assert.deepEqual(enclosure.geometry, features.find(feature => feature.properties.id === id).geometry)
      const { height, date_grade, material_grade, colour_grade, appearance_grade, roof_grade, wall_colour } = enclosure.properties
      assert.deepEqual([height, date_grade, material_grade, colour_grade, appearance_grade, roof_grade, wall_colour],
        [7, 'C', 'C', 'C', 'C', 'D', '#817a6c'])
      const review = earlyReview(era, state, locale, id)
      for (const text of [`value="${id}" selected>${label}`, title, limits, galli, placeholder]) {
        assert.ok(review.includes(text), reading + '/' + locale)
      }
      assert.doesNotMatch(review, /Euganean stone ·|Pietra euganea ·/)
    }
  }
  for (const era of Object.keys(appearanceData.editions).filter(era => !['c840', 'c1000', 'c1050', 'c1100', 'c1120', 'c1160'].includes(era))) {
    assert.deepEqual(appearanceFieldsFor(era, id), [], era)
    assert.equal(earlySiteRecord(id, era), undefined, era)
  }
  // At c. 1000 the castle is a footprint without height: the detailed-site rule allows no D after 900.
  const { grades } = earlySiteRecord(id, 'c1000').properties
  assert.equal(grades.height, 'N')
  assert.ok(!Object.values(grades).includes('D'), JSON.stringify(grades))
})

test('the c. 840 church cards show inferred grades and cite the project and consecration separately', () => {
  for (const reading of readings) {
    for (const locale of ['en', 'it']) {
      const card = earlyFeatureCard('ducal-first-' + reading, 'c840', reading, locale)
      assert.equal((card.match(/<dd>C<\/dd>/g) || []).length, 4, reading + '/' + locale)
      assert.equal((card.match(/<dd>D<\/dd>/g) || []).length, 2, reading + '/' + locale)
      assert.ok(card.includes(sources.lorenzoni.url))
      assert.ok(card.includes(sources['will-829'].url))
      assert.ok(card.includes(sources['john-deacon-829'].url))
      assert.ok(card.includes(sources['translatio-marci'].url))
      assert.match(card, /Giustiniano.*Giovanni.*Translatio.*(Jerusalem|Gerusalemme)/)
      assert.ok(card.includes(sources['will-829'].note[locale]))
      assert.ok(card.includes(sources['procuratoria-chronology'].url))
      assert.ok(card.includes(sources['basilica-timbers'].note[locale]))
    }
  }
})

test('the restoration after 976 precedes Pietro II’s marble and gold chapel', () => {
  for (const locale of ['en', 'it']) {
    for (const id of ['ducal-castrum-hall', 'ducal-first-dorigo', 'ducal-first-dorigo-atrium']) {
      const { note, sourceIds } = earlySiteRecord(id, 'c1000').properties
      assert.match(note[locale], /976.*Pietro I Orseolo/)
      assert.ok(sourceIds.includes('john-deacon-1001'))
    }
    const hall = earlySiteRecord('ducal-castrum-hall', 'c1000').properties.note[locale]
    assert.match(hall, locale === 'it' ? /1004.*1006.*Pietro II.*cappella.*omette/ : /Pietro II.*chapel.*1004.*1006.*leaves/)
  }
})

test('the first church roof meshes and massing use the same declared finishes as their cards', () => {
  for (const reading of readings) {
    const [{ id, build }] = earlyDucalLandmarks('c840', reading)
    const appearance = appearanceFor('c840', id)
    const style = earlyStyle('c840', { reading })
    const { properties } = style.sources['early-sites'].data.features.find(site => site.properties.id === id)
    assert.equal(properties.wall_colour, appearance.colour.value, id)
    assert.equal(properties.material_grade, 'C', id)
    assert.equal(properties.colour_grade, 'C', id)
    for (const overview of [false, true]) {
      const meshes = build(overview).children
      assert.deepEqual(meshes.map(mesh => mesh.material.name).sort(), ['landmark-roof', 'landmark-wall'])
      for (const mesh of meshes) {
        finishLandmarkMesh(mesh, 'c840', id, undefined)
        const isRoof = mesh.material.name === 'landmark-roof'
        const expectedColour = isRoof ? periodMaterials[appearance.roof.value].baseColor : properties.wall_colour
        assert.equal(mesh.material.color.getHexString(), expectedColour.slice(1), id)
        mesh.material.dispose()
        mesh.geometry.dispose()
      }
    }
  }
  for (const id of ['san-lorenzo-early-church', 'olivolo-early-cathedral', 'san-zaccaria-early-church']) {
    const { wall, roof, colour } = appearanceFor('c840', id)
    assert.equal(wall.value, 'unspecified', id)
    assert.equal(roof.value, 'unspecified', id)
    assert.equal(colour.grade, 'D', id)
    for (const locale of ['en', 'it']) {
      const card = earlyFeatureCard(id, 'c840', 'dorigo', locale)
      assert.match(card, /Unknown material|Materiale ignoto/)
      assert.ok(card.includes(colour.value), id)
    }
  }
})

test('the main portal has three visible marble setbacks in c. 1346', () => {
  const west = (era, overview) => {
    const id = era === 'c1346' ? 'ducal-basilica-west-marble' : 'ducal-basilica-west'
    const meshes = earlyDucalLandmarks(era).find(item => item.id === id).build(overview).children
    for (const mesh of meshes) finishLandmarkMesh(mesh, era, id, undefined)
    return meshes
  }
  const firstHit = (meshes, y, z) =>
    new Raycaster(new Vector3(-30, y, z), new Vector3(1, 0, 0)).intersectObjects(meshes)[0]

  for (const overview of [false, true]) {
    const late = west('c1346', overview)
    const early = west('c1200', overview)
    // The marble portal is open to its arch. The brick one closes its arch above a lower door.
    for (const [z, earlyTone] of [[9, 'landmark-brick'], [4, 'landmark-ink']]) {
      assert.equal(firstHit(early, 2, z)?.object.material.name, earlyTone)
      assert.equal(firstHit(late, 2, z)?.object.material.name, 'landmark-ink')
    }
    assert.ok(!early.some(mesh => mesh.material.name === 'landmark-trim'))
    for (const locations of [[[2, 9.3], [2, 9.5], [2, 9.75]], [[5.1, 4], [5.3, 4], [5.56, 4]]]) {
      // One flat brick moulding frames the early arch, and nothing stands where the outermost marble band does.
      const [inner, outer, beyond] = locations.map(([y, z]) => firstHit(early, y, z))
      for (const hit of [inner, outer]) assert.equal(hit?.object.material.name, 'landmark-brick')
      assert.ok(Math.abs(inner.point.x - outer.point.x) < .001)
      assert.equal(beyond, undefined)
      const fronts = locations.map(([y, z]) => {
        const hit = firstHit(late, y, z)
        assert.ok(hit, `Missing marble face at ${y}, ${z}`)
        const { material } = hit.object
        assert.equal(material.name, 'landmark-trim')
        assert.equal(material.color.getHexString(), 'dfd0b7')
        assert.equal(material.roughness, periodMaterials.marble.roughness)
        return hit.point.x
      })
      assert.ok(fronts[0] - fronts[1] > .2 && fronts[1] - fronts[2] > .2)
    }
    const sidePortal = firstHit(late, 8.7, 7.4)
    assert.equal(sidePortal.object.material.name, 'landmark-trim')
    assert.ok(Math.abs(sidePortal.point.x + 25.78) < .001)
    for (const mesh of [...early, ...late]) {
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  }
})

test('the west-front material card gives the dated trim and its limits in both languages', () => {
  for (const [locale, brick, marble, portal, colourLimit] of [
    ['en', 'Schematic exposed brick', 'Marble · B · Depicted', 'three stepped archivolts', 'Individual stone colours remain unknown (D)'],
    ['it', 'laterizio a vista', 'Marmo · B · Raffigurato', 'tre archivolti a strombo', 'Le tinte delle singole pietre restano ignote (D)'],
  ]) {
    const early = earlyFeatureCard('ducal-basilica-west', 'c1200', undefined, locale)
    assert.ok(early.includes(brick))
    assert.ok(!early.includes(portal))
    const late = earlyFeatureCard('ducal-basilica-west-marble', 'c1346', undefined, locale)
    for (const text of [marble, portal, colourLimit, periodAppearanceSources['san-marco-facade'].url]) {
      assert.ok(late.includes(text), locale + '/' + text)
    }
  }
})

test('the Contarini roofs rise and the horses and Gothic basin works appear only in c. 1346', () => {
  const detail = era => new Map(earlyDucalLandmarks(era).map(item => [item.id, item.build(false)]))
  const low = detail('c1200')
  const high = detail('c1346')
  const core = active('c1346').find(({ properties }) => properties.id === 'ducal-basilica').properties
  const front = active('c1346').find(({ properties }) => properties.id === 'ducal-basilica-west-marble').properties
  assert.equal(core.grades.roof, 'C')
  assert.equal(front.grades.roof, 'C')
  assert.equal(front.grades.appearance, 'B')
  assert.ok(front.sourceIds.includes('sant-alipio') && front.sourceIds.includes('procuratoria-facade'))
  const lowDomes = low.get('ducal-basilica').children.find(mesh => mesh.material.name === 'landmark-brick').geometry.attributes.position
  const raisedDomes = high.get('ducal-basilica').children.find(mesh => mesh.material.name === 'landmark-lead')
  for (const [x, y] of [[12, 2], [-8.5, 2], [34, 1], [12, 22], [12, -20.5]]) {
    const peak = (points) => {
      let top = 0
      for (let i = 0; i < points.count; i++) {
        if (Math.hypot(points.getX(i) - x, points.getY(i) - y) < 0.1) top = Math.max(top, points.getZ(i))
      }
      return top
    }
    assert.ok(peak(lowDomes) > 25)
    assert.ok(peak(raisedDomes.geometry.attributes.position) - peak(lowDomes) > 5)
  }
  assert.ok(!low.get('ducal-basilica-west').children.some(mesh => mesh.material.name === 'landmark-gilt'))
  const horses = high.get('ducal-basilica-west-marble').children.find(mesh => mesh.material.name === 'landmark-gilt')
  const horseVertices = horses.geometry.attributes.position
  for (const y of [-1.6, .8, 3.2, 5.6]) {
    assert.ok(Array.from({ length: horseVertices.count }, (_, i) => i).some(i =>
      Math.abs(horseVertices.getY(i) - y) < .3 && horseVertices.getZ(i) > 13.5))
  }
  for (const [era, models] of [['c1200', low], ['c1346', high]]) {
    const ids = new Set(active(era).map(({ properties }) => properties.id))
    assert.ok([...models.keys()].every(id => ids.has(id)))
  }
  assert.ok(low.has('ducal-ziani-basin') && !high.has('ducal-ziani-basin'))
  assert.ok(high.has('ducal-gothic-basin-works') && !low.has('ducal-gothic-basin-works'))
  for (const id of ['ducal-ziani-piazzetta', 'ducal-campanile']) {
    const first = new Box3().setFromObject(low.get(id))
    const second = new Box3().setFromObject(high.get(id))
    assert.ok(first.equals(second), id)
  }
  assert.ok(new Box3().setFromObject(high.get('ducal-campanile')).max.z > 80)
})

test('c. 840 ducal heights are graded D because every displayed height is schematic', () => {
  const records = features.map(({ properties }) => properties).filter(({ eras }) => eras.includes('c840'))
  assert.equal(records.length, 8)
  for (const { id, grades, note } of records) {
    assert.equal(grades.height, 'D', id)
    assert.notEqual(grades.footprint, 'D', id)
    assert.match(note.en, /schematic|illustrative|inferred/, id)
  }
})
