import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import maplibregl from 'maplibre-gl'
import Pbf from 'pbf'
import { Scene, ShaderLib } from 'three'
import data from '../data/facade-types.json' with { type: 'json' }
import santaCroce1913Audit from '../public/reviews/district-audits/santa-croce-1913.json' with { type: 'json' }
import { domesticFacadeEditions, domesticFacadeFor } from '../src/domestic-facades.js'
import { facadeTypeEditions, facadeTypeFor, facadeTypeIds, facadeTypeRule, footprintMetrics, inferFacadeType, trimWidth,
  typeFacadeEligible, typeFacadeFor } from '../src/facade-types.js'
import { fraternaFrontage } from '../src/fraterna-1913-frontage.js'
import { mendicantiFrontage } from '../src/mendicanti-1913-frontage.js'
import { ramoQuintoTodayFrontage } from '../src/ramo-quinto-today-frontage.js'
import { campo1501Frontage } from '../src/santa-croce-campo-frontage.js'
import { attachOrdinaryFacades } from '../src/ordinary-facades.js'
import { appearanceFor, periodAppearanceSources } from '../src/period-materials.js'
import { featureCard } from '../src/review-reader.js'
import { bayLayout, typeFacadeMaterial, typeFacades } from '../src/type-facades.js'

globalThis.location ??= new URL('https://example.com')

const { LngLatBounds, MercatorCoordinate } = maplibregl
const origin = MercatorCoordinate.fromLngLat([12.335, 45.435])
const scale = origin.meterInMercatorCoordinateUnits()
const years = { '1500': 1500, c1729: 1729, '1846': 1846, c1863: 1863, c1886: 1886, '1913': 1913, '1997': 1997, today: 2026 }

function buildingTile(tile) {
  const { x, y, z } = tile
  // A standalone byte array, as MapLibre decodes, keeps fixed-width numbers aligned.
  const bytes = Uint8Array.from(readFileSync(new URL(`../public/city/tiles/${z}/${x}/${y}.pbf`, import.meta.url)))
  const layer = new VectorTile(new Pbf(bytes)).layers.buildings
  return Array.from({ length: layer.length }, (_, i) => ({ ...layer.feature(i).toGeoJSON(x, y, z), tile }))
}

function mapWith(features, bounds) {
  const listeners = new Map()
  return {
    features,
    getZoom: () => 18,
    getBounds: () => bounds,
    getSource: () => ({}),
    querySourceFeatures() { return this.features },
    on: (type, listener) => listeners.set(type, listener),
    off: type => listeners.delete(type),
    triggerRepaint() {},
    load(next) {
      this.features = next
      listeners.get('sourcedata')?.({ sourceId: 'buildings', isSourceLoaded: true })
    },
  }
}

const square = side => [[[0, 0], [side, 0], [side, side], [0, side], [0, 0]]]
const rectangle = (a, b) => [[[0, 0], [a, 0], [a, b], [0, b], [0, 0]]]

test('every city edition has a sourced grade-C rule for each façade type', () => {
  assert.deepEqual(Object.keys(facadeTypeEditions).toSorted(), domesticFacadeEditions.toSorted())
  assert.deepEqual(facadeTypeIds, Object.keys(data.types))
  for (const [eraId, year] of Object.entries(years)) {
    assert.equal(facadeTypeEditions[eraId], year)
    for (const type of facadeTypeIds) {
      const rule = facadeTypeRule(eraId, type)
      const context = `${eraId} ${type}`
      assert.ok(rule, context)
      assert.equal(rule.grade, 'C', context)
      assert.ok(rule.sourceIds.length, context)
      for (const id of rule.sourceIds) assert.match(periodAppearanceSources[id].url, /^https:\/\/opac\.sbn\.it\/bid\/[A-Z]{3}\d{7}$/, context)
      assert.ok(rule.ground > 2 && rule.nobile >= rule.storey - 0.5 && rule.storey > 2, context)
      assert.ok(rule.window.width > 0 && rule.window.height > rule.window.width, context)
      assert.ok(rule.rhythm > rule.window.width + 0.5, context)
      assert.ok(rule.door.height < rule.ground, context)
      assert.ok(['flat', 'round', 'pointed'].includes(rule.window.arch), context)
      assert.equal(typeof rule.stringCourses, 'boolean', context)
      if (rule.polifora) assert.ok(['palazzo', 'palazzetto'].includes(type) && rule.polifora.lights >= 2, context)
    }
  }
  assert.equal(facadeTypeRule('c1346', 'casa'), undefined)
  assert.equal(facadeTypeRule('1846', 'church'), undefined)
  assert.equal(facadeTypeRule('1500', 'palazzo').polifora.arch, 'pointed')
  assert.deepEqual(facadeTypeRule('1913', 'palazzo').polifora.arch, ['pointed', 'round'])
})

test('no stone trim appears before its first supported year', () => {
  for (const [eraId, year] of Object.entries(years)) {
    for (const type of facadeTypeIds) {
      const rule = facadeTypeRule(eraId, type)
      const material = data.trimMaterials[rule.trim.material]
      assert.ok(material, rule.trim.material)
      assert.equal(rule.trim.firstYear, material.firstYear)
      assert.ok(year >= rule.trim.firstYear)
      assert.equal(trimWidth(eraId, rule), rule.trim.width)
    }
  }
  // Istrian stone is documented from the second half of the 13th century.
  assert.equal(data.trimMaterials['istrian-stone'].firstYear, 1250)
  const late = { ...facadeTypeRule('1500', 'palazzo'), trim: { material: 'istrian-stone', firstYear: 1501, width: 0.14 } }
  assert.equal(trimWidth('1500', late), 0)
  assert.equal(trimWidth('c1729', late), 0.14)
  const shader = { ...ShaderLib.standard, uniforms: {} }
  typeFacadeMaterial('1500', { value: 1 }).onBeforeCompile(shader)
  assert.deepEqual(shader.uniforms.typePolifora.value.map(({ w }) => w),
    facadeTypeIds.map(type => facadeTypeRule('1500', type).trim.width))
  assert.match(shader.vertexShader, /vTypeStoreys = typeStoreys\[facadeType\];/)
  assert.match(shader.fragmentShader, /diffuseColor = typeFacadeColour\(diffuseColor\.rgb\);/)
  assert.match(shader.fragmentShader, /if \(detail <= 0\.0\) discard;/)
})

test('the inferred type is deterministic for the same wall and footprint', () => {
  const props = { building_id: 'osm-trial', tier: 'wall', base: 0, height: 15.2, first: 0, last: 7 }
  const shuffled = Object.fromEntries(Object.entries(props).reverse())
  const metrics = footprintMetrics(rectangle(300, 40), 0.1)
  assert.equal(Math.round(metrics.area), 120)
  assert.ok(Math.abs(metrics.aspect - 7.5) < 1e-9)
  // Winding, starting corner and unit scale leave the measurement unchanged.
  const reversed = footprintMetrics([rectangle(300, 40)[0].toReversed()], 0.1)
  const rotated = footprintMetrics([[[300, 0], [300, 40], [0, 40], [0, 0], [300, 0]]], 0.1)
  for (const other of [reversed, rotated]) {
    assert.ok(Math.abs(other.area - metrics.area) < 1e-9 && Math.abs(other.aspect - metrics.aspect) < 1e-9)
  }
  assert.ok(Math.abs(footprintMetrics(square(100), 1).aspect - 1) < 1e-9)
  assert.equal(footprintMetrics([square(100)[0], [[10, 10], [20, 10], [20, 20], [10, 20], [10, 10]]], 1).area, 9900)
  for (let run = 0; run < 3; run++) {
    assert.deepEqual(facadeTypeFor(props, metrics), facadeTypeFor(shuffled, { ...metrics }))
  }
  const casa = { ...props, height: 9 }
  assert.equal(inferFacadeType(casa, footprintMetrics(rectangle(120, 100), 0.1)), 'casa')
  assert.equal(inferFacadeType(casa, footprintMetrics(rectangle(300, 60), 0.1)), 'casa-a-schiera')
  assert.equal(inferFacadeType(props, footprintMetrics(square(150), 0.1)), 'palazzetto')
  assert.equal(inferFacadeType({ ...props, height: 18 }, footprintMetrics(square(25), 1)), 'palazzo')
  assert.equal(inferFacadeType({ ...props, height: 18 }, footprintMetrics(square(45), 1)), 'institutional')
  assert.equal(inferFacadeType({ ...props, height: 10 }, footprintMetrics(square(50), 1)), 'industrial')
  assert.equal(inferFacadeType({ ...props, height: 18 }), 'palazzo')
  assert.equal(inferFacadeType({ ...props, height: 12 }), 'palazzetto')
  assert.equal(inferFacadeType(casa), 'casa')
  assert.deepEqual(facadeTypeFor({ ...casa, facade_type: 'industrial' }, metrics), { type: 'industrial', basis: 'tiles' })
  assert.deepEqual(facadeTypeFor({ ...casa, facade_type: 'church' }), { type: 'casa', basis: 'height' })
})

test('every opening and its stone frame stay inside their own bay', () => {
  const palazzo = facadeTypeRule('1500', 'palazzo')
  const group = palazzo.polifora.lights * palazzo.polifora.width + (palazzo.polifora.lights - 1) * 0.2
  // The shader gives each pixel to its nearest bay, so a half-bay must hold half the opening and its frame.
  for (const length of [6, 13.3, 18, 40]) {
    const front = bayLayout(palazzo, length, true)
    assert.equal(front.bays % 2, 1, String(length))
    assert.ok(front.polifora, String(length))
    if (front.bays > 1) assert.ok(front.spacing / 2 >= group / 2 + palazzo.trim.width, String(length))
  }
  assert.equal(bayLayout(palazzo, 18, false).polifora, false)
  assert.equal(bayLayout(palazzo, 3.4, true).polifora, false)
  for (const eraId of Object.keys(years)) {
    for (const type of facadeTypeIds) {
      const rule = facadeTypeRule(eraId, type)
      for (const length of [4.8, 7.5, 12.4, 25]) {
        const { bays, spacing } = bayLayout(rule, length, true)
        if (bays > 1) assert.ok(spacing / 2 >= rule.door.width / 2 + rule.trim.width, `${eraId} ${type} ${length}`)
      }
    }
  }
  const casa = facadeTypeRule('1846', 'casa')
  const long = bayLayout(casa, 30, false)
  assert.equal(long.bays, Math.round((30 - 2 * Math.max(1, casa.rhythm * 0.45)) / casa.rhythm) + 1)
  assert.ok(long.spacing >= casa.window.width + 0.5)
  assert.deepEqual(bayLayout(casa, 3.4, false), { bays: 1, spacing: 0, polifora: false })
})

test('listed, audited and bespoke walls keep their own treatment', () => {
  const features = buildingTile({ x: 35014, y: 23461, z: 16 })
  const listed = features.find(({ properties: p }) => p.tier === 'wall' && p.first <= 1 && p.last >= 1 &&
    domesticFacadeFor('c1729', p))
  assert.ok(listed)
  assert.equal(typeFacadeEligible('c1729', listed.properties), false)
  const plain = features.find(({ properties: p }) => p.tier === 'wall' && p.first <= 1 && p.last >= 1 &&
    typeFacadeEligible('c1729', p))
  assert.ok(plain)
  for (const key of ['ordinary_review', 'landmark_anchor']) {
    assert.equal(typeFacadeEligible('c1729', { ...plain.properties, [key]: 'x' }), false, key)
  }
  assert.equal(typeFacadeEligible('c1729', { ...plain.properties, height_source: 'atlas-historic-market' }), false)
  // Tall ordinary walls qualify too. Only a missing or non-positive height excludes a wall.
  assert.equal(typeFacadeEligible('c1729', { ...plain.properties, height: 32.48 }), true)
  assert.equal(typeFacadeEligible('c1729', { ...plain.properties, height: 0 }), false)
  assert.equal(typeFacadeEligible('c1346', plain.properties), false)
  const audited = santaCroce1913Audit.ordinary.filter(row => 'title' in row).map(({ id }) => ({ edition: '1913', wallId: id }))
  assert.equal(audited.length, 4)
  for (const { edition, wallId } of [mendicantiFrontage, fraternaFrontage, ramoQuintoTodayFrontage, campo1501Frontage,
    { edition: 'today', wallId: 'osm-20804210-7fffe6c949b2c3d5' }, ...audited]) {
    const index = domesticFacadeEditions.indexOf(edition)
    const bespoke = { ...plain.properties, building_id: wallId, first: index, last: index }
    assert.equal(typeFacadeEligible(edition, bespoke), false, wallId)
    assert.equal(typeFacadeFor(edition, bespoke), undefined, wallId)
  }

  const { x, y } = MercatorCoordinate.fromLngLat([12.336, 45.4375])
  const tile = { x: Math.floor(x * 2 ** 16), y: Math.floor(y * 2 ** 16), z: 16 }
  const rialto = buildingTile(tile)
  const map = mapWith(rialto, new LngLatBounds([12.3348, 45.4369], [12.3372, 45.4385]))
  const scene = new Scene()
  const dispose = attachOrdinaryFacades(map, scene, 'c1729', origin, scale, appearanceFor, typeFacades)
  const listedDraws = scene.children.flatMap(mesh => mesh.geometry.userData.domesticFacades?.buildings ?? [])
  const generated = scene.children.find(mesh => mesh.geometry.userData.typeFacades)
  assert.ok(listedDraws.length && generated)
  const typed = generated.geometry.userData.typeFacades.buildings
  assert.ok(typed.length)
  assert.ok(listedDraws.every(id => !typed.includes(id)))
  const byId = new Map(rialto.filter(({ properties: p }) => p.tier === 'wall' && p.base === 0 && p.first <= 1 && p.last >= 1)
    .map(feature => [feature.properties.building_id, feature.properties]))
  assert.ok(typed.every(id => typeFacadeEligible('c1729', byId.get(id))))
  dispose()
  assert.equal(scene.children.length, 0)
})

test('the inspector reports the drawn type at grade C with its typology sources', () => {
  const features = buildingTile({ x: 35014, y: 23461, z: 16 })
  const map = mapWith(features, new LngLatBounds([12.3365, 45.4372], [12.3385, 45.4386]))
  const scene = new Scene()
  const dispose = attachOrdinaryFacades(map, scene, '1846', origin, scale, appearanceFor, typeFacades)
  const generated = scene.children.find(mesh => mesh.geometry.userData.typeFacades)
  assert.ok(generated)
  const { types } = generated.geometry.userData.typeFacades
  const walls = features.filter(({ properties: p }) => p.tier === 'wall' && p.base === 0 && p.first <= 2 && p.last >= 2)
  const id = [...types.keys()].find(key => types.get(key).basis === 'footprint' &&
    inferFacadeType(walls.find(({ properties: p }) => p.building_id === key).properties) !== types.get(key).type)
  assert.ok(id)
  const { properties } = walls.find(({ properties: p }) => p.building_id === id)
  const facade = typeFacadeFor('1846', properties)
  assert.equal(facade.grade, 'C')
  assert.equal(facade.value, types.get(id).type)
  assert.match(facade.note.en, /inferred from the wall height and footprint size/)
  assert.ok(facade.sourceIds.includes('lazzarini-istrian-stone'))
  const label = data.types[facade.value].label
  for (const [locale, grade] of [['en', 'C · Inferred'], ['it', 'C · Inferito']]) {
    const card = featureCard('1846', 'ordinary-building', locale, properties)
    assert.ok(card.includes(`${label[locale]} · ${grade}`), locale)
    // The whole-wall grade stays with the ordinary-building record, as in the grade map.
    assert.match(card, /<dt>(?:Appearance|Aspetto)<\/dt><dd><details><summary>D · /)
    assert.ok(card.includes('https://opac.sbn.it/bid/'))
  }
  // An eligible wall without a drawn strip, and every wall after teardown, report the height-based type.
  const undrawn = walls.find(({ properties: p }) => typeFacadeEligible('1846', p) && !types.has(p.building_id))
  assert.ok(undrawn)
  assert.match(typeFacadeFor('1846', undrawn.properties).note.en, /inferred from the wall height\./)
  dispose()
  assert.equal(typeFacadeFor('1846', properties).value, inferFacadeType(properties))
})

test('a building is measured once from its anchor part and always draws', () => {
  const cases = [
    // Whole in 35010, where its anchor lies, and cut in 35009.
    ['1846', 'osm-18047380-4235ff7623a260db', 35009, 35010, 23463, 1],
    // The anchor part is whole in 35009. Another part lies in 35010.
    ['today', 'osm-23827960-29248c1918f3cdab', 35009, 35010, 23464, 0],
    // A visible edge in 35018. The anchor lies offscreen in 35019, and no tile has the anchor part uncut.
    ['today', 'osm-19222710-9baaca4d3d59c621', 35018, 35019, 23464, -1],
  ]
  for (const [eraId, id, xa, xb, y, measuring] of cases) {
    const tiles = [buildingTile({ x: xa, y, z: 16 }), buildingTile({ x: xb, y, z: 16 })]
    const edition = domesticFacadeEditions.indexOf(eraId)
    const wall = tiles.flat().find(({ properties: p }) => p.building_id === id && p.tier === 'wall' &&
      p.base === 0 && p.first <= edition && p.last >= edition)
    assert.ok(wall, id)
    const { building_lon: lng, building_lat: lat } = wall.properties
    const bounds = new LngLatBounds([lng - 0.002, lat - 0.0015], [lng + 0.002, lat + 0.0015])
    const fallback = { type: inferFacadeType(wall.properties), basis: 'height' }
    const drawn = scene => scene.children.find(child => child.geometry.userData.typeFacades)?.geometry.userData.typeFacades.types.get(id)
    const loads = [tiles[0], tiles[1], [...tiles[0], ...tiles[1]], [...tiles[1], ...tiles[0]]].map(features => {
      const scene = new Scene()
      const dispose = attachOrdinaryFacades(mapWith(features, bounds), scene, eraId, origin, scale, appearanceFor, typeFacades)
      const type = drawn(scene)
      dispose()
      return type
    })
    // Every load draws the building, measured or with its height-based type.
    const measured = measuring < 0 ? fallback : loads[measuring]
    assert.equal(measured.basis, measuring < 0 ? 'height' : 'footprint', id)
    assert.deepEqual(loads[2], measured, id)
    assert.deepEqual(loads[3], measured, id)
    for (const [index, type] of loads.slice(0, 2).entries()) assert.deepEqual(type, index === measuring ? measured : fallback, id)
    if (measuring < 0) continue
    // Once measured, unloading the measuring tile keeps the type.
    const map = mapWith([...tiles[0], ...tiles[1]], bounds)
    const scene = new Scene()
    const dispose = attachOrdinaryFacades(map, scene, eraId, origin, scale, appearanceFor, typeFacades)
    map.load(tiles[1 - measuring])
    assert.deepEqual(drawn(scene), measured, id)
    dispose()
  }
})
