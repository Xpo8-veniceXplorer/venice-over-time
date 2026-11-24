import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Box3 } from 'three'
import { earlyDucalLandmarks } from '../src/early-ducal.js'
import { earlyFeatureCard } from '../src/early-reader.js'
import { earlyStyle } from '../src/early-style.js'
import { finishLandmarkMesh } from '../src/engraving.js'
import { appearanceFor, periodMaterials } from '../src/period-materials.js'

const { features, sources } = JSON.parse(readFileSync(new URL('../data/early-ducal.json', import.meta.url)))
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
    for (const value of Object.values(p.grades)) assert.match(value, /^[ABCD]$/)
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

test('the c. 840 church cards show inferred grades and cite the project and consecration separately', () => {
  for (const reading of readings) {
    for (const locale of ['en', 'it']) {
      const card = earlyFeatureCard('ducal-first-' + reading, 'c840', reading, locale)
      assert.equal((card.match(/<dd>C<\/dd>/g) || []).length, 4, reading + '/' + locale)
      assert.equal((card.match(/<dd>D<\/dd>/g) || []).length, 2, reading + '/' + locale)
      assert.ok(card.includes(sources.lorenzoni.url))
      assert.ok(card.includes(sources['will-829'].url))
      assert.ok(card.includes(sources['will-829'].note[locale]))
      assert.ok(card.includes(sources['procuratoria-chronology'].url))
    }
  }
})

test('the first church roof meshes and massing use the same declared placeholder finishes as their cards', () => {
  for (const reading of readings) {
    const [{ id, build }] = earlyDucalLandmarks('c840', reading)
    const appearance = appearanceFor('c840', id)
    const style = earlyStyle('c840', { reading })
    const { properties } = style.sources['early-sites'].data.features.find(site => site.properties.id === id)
    assert.equal(properties.wall_colour, appearance.colour.value, id)
    assert.equal(properties.material_grade, 'D', id)
    assert.equal(properties.colour_grade, 'D', id)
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
  const lowDomes = low.get('ducal-basilica').children[0].geometry.attributes.position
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
