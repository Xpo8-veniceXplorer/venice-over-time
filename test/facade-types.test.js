import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import maplibregl from 'maplibre-gl'
import Pbf from 'pbf'
import { Color, Scene, ShaderLib } from 'three'
import data from '../research/data/facade-types.json' with { type: 'json' }
import arsenale from '../research/data/district-work/castello-arsenale-precinct.json' with { type: 'json' }
import cadastreSource from '../public/cadastre/source.json' with { type: 'json' }
import santaCroce1913Audit from '../public/reviews/district-audits/santa-croce-1913.json' with { type: 'json' }
import castello1997Recheck from '../public/reviews/district-audits/castello-1997-independent-final-recheck-2.json' with { type: 'json' }
import castelloTodayRecheck from '../public/reviews/district-audits/castello-today-independent-final-recheck-2.json' with { type: 'json' }
import { domesticFacadeEditions, domesticFacadeFor } from '../src/domestic-facades.js'
import { evidenceCards } from '../src/evidence-cards/index.js'
import { arsenaleBasis, facadeTypeEditions, facadeTypeFor, facadeTypeIds, facadeTypeRule, inferFacadeType, trimWidth,
  typeFacadeEligible, typeFacadeFor } from '../src/facade-types.js'
import { fraternaFrontage } from '../src/fraterna-1913-frontage.js'
import { mendicantiFrontage } from '../src/mendicanti-1913-frontage.js'
import { ramoQuintoTodayFrontage } from '../src/ramo-quinto-today-frontage.js'
import { campo1501Frontage } from '../src/santa-croce-campo-frontage.js'
import { attachOrdinaryFacades } from '../src/ordinary-facades.js'
import { appearanceFor, periodAppearanceSources } from '../src/period-materials.js'
import { featureCard } from '../src/review-reader.js'
import { bayLayout, typeFacadeMaterial, typeFacades } from '../src/type-facades.js'
import { trimTone } from '../src/city-tones.js'
import { evidenceEditionIds } from '../src/evidence-editions.js'

globalThis.location ??= new URL('https://example.com')

const { LngLatBounds, MercatorCoordinate } = maplibregl
const origin = MercatorCoordinate.fromLngLat([12.335, 45.435])
const scale = origin.meterInMercatorCoordinateUnits()
const years = { '1500': 1500, c1600: 1600, c1729: 1729, '1846': 1846, c1863: 1863, c1886: 1886, '1913': 1913, '1997': 1997, today: 2026 }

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

test('every city edition has a sourced grade-C rule for each façade type', () => {
  assert.deepEqual(Object.keys(facadeTypeEditions).toSorted(), evidenceEditionIds.toSorted())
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

test('the inferred type depends only on properties shared by every tile copy', () => {
  const props = { building_id: 'osm-trial', tier: 'wall', base: 0, height: 15.2, first: 0, last: 7 }
  const shuffled = Object.fromEntries(Object.entries(props).reverse())
  for (let run = 0; run < 3; run++) assert.deepEqual(facadeTypeFor(props), facadeTypeFor(shuffled))
  assert.deepEqual(facadeTypeFor(props), { type: 'palazzetto', basis: 'height' })
  for (const [height, type] of [[18, 'palazzo'], [16, 'palazzo'], [15.9, 'palazzetto'], [11, 'palazzetto'], [10.9, 'casa'], [5, 'casa']]) {
    assert.equal(inferFacadeType({ ...props, height }), type, String(height))
  }
  const casa = { ...props, height: 9 }
  assert.deepEqual(facadeTypeFor({ ...casa, facade_type: 'industrial' }), { type: 'industrial', basis: 'tiles' })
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
  // Tall houses qualify. Above 32 m (churches and bell towers at the 38 m massing cap) a wall
  // waits for a type assigned by the city tiles. The c. 1729 block roof units carry one.
  assert.equal(typeFacadeEligible('c1729', { ...plain.properties, height: 31.9 }), true)
  assert.equal(typeFacadeEligible('c1729', { ...plain.properties, height: 38, facade_type: undefined }), false)
  assert.equal(typeFacadeEligible('c1729', { ...plain.properties, height: 38, facade_type: 'institutional' }), true)
  for (const facade_type of ['church', '']) {
    assert.equal(typeFacadeEligible('c1729', { ...plain.properties, height: 38, facade_type }), false, facade_type)
  }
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
  const id = [...types.keys()].find(key => types.get(key).type !== 'casa')
  assert.ok(id)
  const { properties } = walls.find(({ properties: p }) => p.building_id === id)
  const facade = typeFacadeFor('1846', properties)
  assert.equal(facade.grade, 'C')
  assert.equal(facade.value, types.get(id).type)
  // The 1808 parcel volumes carry the pipeline's façade type.
  assert.equal(properties.height_source, 'epfl-1808-parcels')
  assert.equal(facade.value, properties.facade_type)
  assert.match(facade.note.en, /The city tiles assign this type\./)
  assert.ok(facade.sourceIds.includes('lazzarini-istrian-stone'))
  const label = data.types[facade.value].label
  for (const [locale, grade] of [['en', 'C · Inferred'], ['it', 'C · Inferito']]) {
    const card = featureCard('1846', 'ordinary-building', locale, properties)
    assert.ok(card.includes(`${label[locale]} · ${grade}`), locale)
    // The whole-wall grade is the parcel's own appearance grade, as in the grade map.
    assert.match(card, new RegExp(`<dt>(?:Appearance|Aspetto)</dt><dd><details><summary>${properties.appearance_grade} · `))
    assert.ok(card.includes('https://opac.sbn.it/bid/'))
  }
  // A wall without a drawn strip, or after teardown, reports the type it would draw with.
  const undrawn = walls.find(({ properties: p }) => typeFacadeEligible('1846', p) && !types.has(p.building_id))
  assert.ok(undrawn)
  assert.equal(typeFacadeFor('1846', undrawn.properties).value, facadeTypeFor(undrawn.properties).type)
  dispose()
  assert.equal(typeFacadeFor('1846', properties).value, types.get(id).type)
})

test('a building keeps the type it first draws with, whatever tiles load and in any order', () => {
  const cases = [
    // The anchor part is whole in 35009, and another part lies in 35010.
    ['today', 'osm-23827960-29248c1918f3cdab', 35009, 35010, 23464],
    // An 1808 parcel whole in 35010, where its anchor lies, and cut in 35009.
    ['1846', 'epfl1808-3488', 35010, 35009, 23463],
    // The anchor lies in 35019, and no tile holds the anchor part uncut.
    ['today', 'osm-19222710-9baaca4d3d59c621', 35019, 35018, 23464],
  ]
  for (const [eraId, id, anchorX, otherX, y] of cases) {
    const anchor = buildingTile({ x: anchorX, y, z: 16 })
    const other = buildingTile({ x: otherX, y, z: 16 })
    const edition = domesticFacadeEditions.indexOf(eraId)
    const wall = [...anchor, ...other].find(({ properties: p }) => p.building_id === id && p.tier === 'wall' &&
      p.base === 0 && p.first <= edition && p.last >= edition)
    assert.ok(wall, id)
    const { building_lon: lng, building_lat: lat } = wall.properties
    const bounds = new LngLatBounds([lng - 0.002, lat - 0.0015], [lng + 0.002, lat + 0.0015])
    const drawn = scene => scene.children.find(child => child.geometry.userData.typeFacades)?.geometry.userData.typeFacades.types.get(id)
    // Load one tile, then both, then only the other one: the anchor tile last, and in the reverse order.
    const sessions = [[other, anchor], [anchor, other]].map(([first, second]) => {
      const map = mapWith(first, bounds)
      const scene = new Scene()
      const dispose = attachOrdinaryFacades(map, scene, eraId, origin, scale, appearanceFor, typeFacades)
      const types = [drawn(scene)]
      map.load([...first, ...second])
      types.push(drawn(scene))
      map.load(second)
      types.push(drawn(scene))
      dispose()
      return types
    })
    const [[type]] = sessions
    assert.ok(type, id)
    for (const types of sessions) assert.deepEqual(types, [type, type, type], id)
  }
})

test('each generated façade frames its openings in its building’s palette stone', () => {
  const tiles = [35009, 35010].flatMap(x => buildingTile({ x, y: 23464, z: 16 }))
  for (const eraId of ['1846', 'today']) {
    const scene = new Scene()
    const dispose = attachOrdinaryFacades(mapWith(tiles, new LngLatBounds([12.30, 45.40], [12.40, 45.46])), scene, eraId,
      origin, scale, appearanceFor, typeFacades)
    const { geometry } = scene.children.find(child => child.geometry.userData.typeFacades)
    const stone = geometry.getAttribute('typeFacadeStone')
    const drawn = new Set(Array.from({ length: stone.count }, (_, i) =>
      new Color(stone.getX(i), stone.getY(i), stone.getZ(i)).getHexString()))
    const expected = new Set(geometry.userData.typeFacades.buildings.map(id => trimTone(eraId, id).colour.slice(1)))
    assert.deepEqual(drawn, expected, eraId)
    assert.ok(drawn.size > 1, eraId)
    dispose()
  }
})

test('Arsenale workshops in 1997 and Today take the industrial type from the 1808 precinct or a named shed', () => {
  // castello-1997-independent-final.json and castello-today-independent-final.json, bakeCorrections[1].
  const tiles = [35016, 35017].flatMap(x => [23461, 23462].flatMap(y => buildingTile({ x, y, z: 16 })))
  const walls = edition => tiles.filter(({ properties: p }) => p.tier === 'wall' && p.base === 0 && p.first <= edition &&
    edition <= p.last).map(({ properties }) => properties)
  const wallOf = (id, edition) => walls(edition).find(p => p.building_id === id)
  const reviewed = [
    ['osm-20716090-c91e6599171e6f42', 'arsenale-1808', 'domestic-1808-sommarioni'],
    ['osm-20716090-99b92ecc6e633c1b', 'arsenale-1808', 'domestic-1808-sommarioni'],
    ['osm-20716090-71004bbe9c51b817', 'arsenale-shed', 'facade-type-arsenale-lamierini'],
  ]
  for (const [eraId, edition] of [['1997', 6], ['today', 7]]) {
    for (const [id, basis, source] of reviewed) {
      const wall = wallOf(id, edition)
      assert.equal(wall?.facade_type, 'casa', id)
      assert.ok(typeFacadeEligible(eraId, wall), id)
      assert.deepEqual(facadeTypeFor(wall), { type: 'industrial', basis }, id)
      const facade = typeFacadeFor(eraId, wall)
      assert.equal(facade.value, 'industrial', id)
      assert.equal(facade.grade, 'C', id)
      assert.ok(facade.sourceIds.includes(source), id)
      assert.match(periodAppearanceSources[source].url, /^https:\/\//)
    }
    // Every wall the rule retypes is drawn. Unlisted walls just outside the precinct keep the type the tiles assign.
    const retyped = walls(edition).filter(p => facadeTypeFor(p).basis !== 'tiles' && facadeTypeFor(p).basis !== 'height')
    assert.equal(new Set(retyped.map(p => p.building_id)).size, 30, eraId)
    assert.ok(retyped.every(p => typeFacadeEligible(eraId, p) && ['casa', 'casa-a-schiera', 'palazzetto', 'palazzo'].includes(p.facade_type)))
    for (const id of ['osm-20716090-0feffb13a178ad24', 'osm-20716090-37d80b74521ccf3c', 'osm-20716090-58e9a2a9e5507597',
      'osm-20716090-c262accf95cabd37']) {
      assert.deepEqual(facadeTypeFor(wallOf(id, edition)), { type: 'casa', basis: 'tiles' }, id)
    }
    // A wall the tiles already type inside the precinct, such as the Artiglieria, keeps that type.
    assert.deepEqual(facadeTypeFor(wallOf('osm-20716090-092ba1fb199b874e', edition)), { type: 'industrial', basis: 'tiles' })
  }
  // Other editions draw these outlines through other pipelines and keep the type their tiles assign.
  const lamierini = wallOf('osm-20716090-71004bbe9c51b817', 2)
  assert.equal(arsenaleBasis(lamierini), undefined)
  assert.deepEqual(facadeTypeFor(lamierini), { type: 'casa', basis: 'tiles' })
  const inside = wallOf('osm-20716090-c91e6599171e6f42', 6)
  assert.equal(arsenaleBasis({ ...inside, height_source: 'period-city-typology' }), undefined)
  assert.equal(arsenaleBasis({ ...inside, facade_type: 'none' }), 'arsenale-1808')
  assert.deepEqual(facadeTypeFor({ ...inside, facade_type: 'none' }), { type: 'casa', basis: 'height' })

  // The precinct is the pinned 1808 trace: the buildings and yards labelled "Cantieri", the register's Arsenale entry,
  // "Cantieri dell'Arsenale", "Arsenale" and "Fabrica de' Cordami".
  assert.equal(arsenale.precinct.sha256, cadastreSource.sha256)
  assert.deepEqual(Object.values(arsenale.precinct.parts).map(parts => parts.length), [64, 9, 10, 25, 15])
  assert.ok(arsenale.precinct.geometry.coordinates.flat().every(ring => ring.length > 3 && ring[0].join() === ring.at(-1).join()))
  for (const locale of ['en', 'it']) {
    const card = featureCard('1997', 'ordinary-building', locale, inside)
    assert.ok(card.includes(`${data.types.industrial.label[locale]} · ${locale === 'en' ? 'C · Inferred' : 'C · Inferito'}`), locale)
    assert.ok(card.includes('Sommarioni reg. 6bis, p. 213'), locale)
    assert.ok(card.includes('https://doi.org/10.5281/zenodo.16761169'), locale)
    const shed = featureCard('today', 'ordinary-building', locale, wallOf('osm-20716090-71004bbe9c51b817', 7))
    assert.ok(shed.includes('Lamierini') && shed.includes('infobuild.it'), locale)
  }
  // The appearance grade of a retyped wall cites the industrial type and its basis, not the domestic typology study
  // of the 1997 evidence key (castello-1997-independent-final-recheck-2.json, followUps[1]).
  const appearanceRow = card => card.slice(card.indexOf('<dt>Appearance</dt>'), card.indexOf('<dt>Date</dt>'))
  for (const [eraId, edition] of [['1997', 6], ['today', 7]]) {
    for (const [id, source] of [['osm-20716090-c91e6599171e6f42', 'zenodo.16761169'], ['osm-20716090-71004bbe9c51b817', 'infobuild.it']]) {
      const row = appearanceRow(featureCard(eraId, 'ordinary-building', 'en', wallOf(id, edition)))
      assert.ok(row.includes('C · Inferred') && row.includes(source) && row.includes('VEA0077129'), id)
      assert.ok(!row.includes('guidetovenetiand0000trin'), id)
    }
  }
  // A house the tiles type keeps the study.
  const house = walls(6).find(p => p.building_id === 'osm-20716090-37d80b74521ccf3c')
  assert.ok(appearanceRow(featureCard('1997', 'ordinary-building', 'en', house)).includes('guidetovenetiand0000trin'))
})

test('the Arsenale precinct takes in the other 1808 Arsenale parcels and leaves out the basin they enclose', () => {
  // castello-1997-independent-final-recheck-2.json and castello-today-independent-final-recheck-2.json, otherCorrections[0].
  const tiles = [35016, 35017].flatMap(x => [23461, 23462].flatMap(y => buildingTile({ x, y, z: 16 })))
  const wallOf = (id, edition) => tiles.find(({ properties: p }) => p.building_id === id && p.tier === 'wall' && p.base === 0 &&
    p.first <= edition && edition <= p.last)?.properties
  const parcels = [
    ['osm-20716090-6dde5f213317fa24', 'Arsenale'],
    ['osm-20716090-c5bb0b2aa33addd7', "Cantieri dell'Arsenale"],
    ['osm-20716090-9e003feaf8844b1a', "Fabrica de' Cordami"],
  ]
  for (const [eraId, edition] of [['1997', 6], ['today', 7]]) {
    for (const [id, label] of parcels) {
      const wall = wallOf(id, edition)
      assert.equal(wall?.facade_type, 'casa', label)
      assert.deepEqual(facadeTypeFor(wall), { type: 'industrial', basis: 'arsenale-1808' }, label)
      assert.equal(typeFacadeFor(eraId, wall).value, 'industrial', label)
    }
    // Every wall the re-check named, by ID, in its own edition.
    for (const id of { '1997': castello1997Recheck, today: castelloTodayRecheck }[eraId].otherCorrections[0].ids) {
      assert.deepEqual(facadeTypeFor(wallOf(id, edition)), { type: 'industrial', basis: 'arsenale-1808' }, id)
    }
    // Just outside: the anchor lies 5.18 m off the "Cantieri dell'Arsenale" parts, on the 1808 canal way/3985.
    assert.deepEqual(facadeTypeFor(wallOf('osm-20716090-7f2a12080156946e', edition)), { type: 'casa', basis: 'tiles' })
  }
  // A wall anchored on the basin way/3035, which the precinct encloses as a hole, is outside it.
  const [[outer, basin]] = arsenale.precinct.geometry.coordinates
  const inside = (ring, x, y) => ring.reduce((odd, [xi, yi], i) => {
    const [xj, yj] = ring.at(i - 1)
    return (yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi ? !odd : odd
  }, false)
  const water = { ...wallOf('osm-20716090-6dde5f213317fa24', 6), building_lon: 12.3528654, building_lat: 45.4349859 }
  assert.ok(inside(outer, water.building_lon, water.building_lat) && inside(basin, water.building_lon, water.building_lat))
  assert.equal(arsenaleBasis(water), undefined)
  assert.deepEqual(facadeTypeFor(water), { type: 'casa', basis: 'tiles' })
})

test('Arsenale walls decided by footprint or on the 1808 basin take the industrial type and the submarine draws no house', () => {
  const tiles = [35016, 35017].flatMap(x => [23461, 23462].flatMap(y => buildingTile({ x, y, z: 16 })))
  const wallOf = (id, edition) => tiles.find(({ properties: p }) => p.building_id === id && p.tier === 'wall' && p.base === 0 &&
    p.first <= edition && edition <= p.last)?.properties
  const decided = [
    ...arsenale.footprintWalls.map(({ id }) => [id, 'arsenale-footprint']),
    ...arsenale.basinWalls.map(({ id }) => [id, 'arsenale-basin']),
  ]
  assert.deepEqual(decided.map(([id]) => id), ['osm-20716090-87554dd1f3c183a7', 'osm-20716090-a1da50a6870f6be8',
    'osm-20716090-efebd6483157eb08'])
  for (const [eraId, edition] of [['1997', 6], ['today', 7]]) {
    for (const [id, basis] of decided) {
      const wall = wallOf(id, edition)
      // The anchor lies outside the precinct, so only the listed decision retypes the wall.
      assert.equal(wall?.facade_type, 'casa', id)
      assert.deepEqual(facadeTypeFor(wall), { type: 'industrial', basis }, id)
      const facade = typeFacadeFor(eraId, wall)
      assert.equal(facade.value, 'industrial', id)
      assert.ok(facade.sourceIds.includes('domestic-1808-sommarioni'), id)
      assert.ok(facade.sourceIds.every(source => periodAppearanceSources[source].url.startsWith('https://')), id)
    }
    // The submarine S 513 is not a building. The I3 bake removes it before 1997 and draws a plain hull without a façade
    // Today (recheck-2 bakeCorrections[0], bake-i3-corrections.json). The building beside it on the same 1808 water has
    // no shipyard land under it and no source for its use, so it stays open.
    const submarine = wallOf('osm-20716090-5741f082a3b88fbe', edition)
    if (edition === 6) assert.equal(submarine, undefined)
    else assert.deepEqual([submarine.facade_type, typeFacadeFor(eraId, submarine)], ['none', undefined])
    assert.deepEqual(facadeTypeFor(wallOf('osm-20716090-c262accf95cabd37', edition)), { type: 'casa', basis: 'tiles' })
  }
  for (const locale of ['en', 'it']) {
    const tana = featureCard('today', 'ordinary-building', locale, wallOf('osm-20716090-87554dd1f3c183a7', 7))
    assert.ok(tana.includes(locale === 'en' ? 'most of its footprint' : 'la maggior parte della sua impronta'), locale)
    const basin = featureCard('1997', 'ordinary-building', locale, wallOf('osm-20716090-a1da50a6870f6be8', 6))
    assert.ok(basin.includes(locale === 'en' ? 'not a vessel' : 'non come imbarcazione'), locale)
    // The card names the wall's own outline and the harbour it overhangs, and explains its footprint overlap.
    for (const link of ['openstreetmap.org/way/960676911', 'openstreetmap.org/way/138801059']) assert.ok(basin.includes(link), link)
    assert.ok(basin.includes(locale === 'en' ? '98% of its footprint' : 'Il 98% della sua impronta'), locale)
  }
})

test('the walls the Arsenale record leaves open keep the house type at a placeholder grade', () => {
  const tiles = [35016, 35017, 35018].flatMap(x => [23461, 23462].flatMap(y => buildingTile({ x, y, z: 16 })))
  const wallOf = (id, edition) => tiles.find(({ properties: p }) => p.building_id === id && p.tier === 'wall' && p.base === 0 &&
    p.first <= edition && edition <= p.last)?.properties
  // 28 walls on the 1808 lagoon, three on the San Daniele parcels and the one beside the submarine. No checkable source
  // gives their use, so the house type is the pipeline's fallback (castello-1997-independent-final-recheck-i3.json).
  const open = arsenale.open.flatMap(({ ids }) => ids ?? [])
  assert.equal(new Set(open).size, 32)
  for (const [eraId, edition] of [['1997', 6], ['today', 7]]) {
    for (const id of open) {
      const wall = wallOf(id, edition)
      // The tiles carry the placeholder grade too (bake-i4-corrections.json).
      assert.equal(wall?.appearance_grade, 'D', id)
      const facade = typeFacadeFor(eraId, wall)
      assert.deepEqual([facade.value, facade.grade], ['casa', 'D'], id)
      assert.match(facade.note.en, /No checkable source gives this building’s use/, id)
      assert.match(facade.note.it, /Nessuna fonte verificabile indica l’uso/, id)
    }
    // A wall the precinct retypes and a house just outside the precinct keep grade C.
    for (const id of ['osm-20716090-6dde5f213317fa24', 'osm-20716090-7f2a12080156946e']) {
      assert.equal(typeFacadeFor(eraId, wallOf(id, edition)).grade, 'C', id)
    }
  }
  // The card grades the appearance and the façade type D in both languages.
  for (const [locale, appearance, facade] of [['en', '<dt>Appearance</dt><dd><details><summary>D · Placeholder', 'House (casa) · D · Placeholder'],
    ['it', '<dt>Aspetto</dt><dd><details><summary>D · Segnaposto', 'Casa · D · Segnaposto']]) {
    for (const [eraId, edition] of [['1997', 6], ['today', 7]]) {
      const card = featureCard(eraId, 'ordinary-building', locale, wallOf('osm-20716090-c262accf95cabd37', edition))
      assert.ok(card.includes(appearance) && card.includes(facade), `${eraId} ${locale}`)
    }
  }
  // The Galeazze sheds, which OpenStreetMap tags as ruins, keep a closed roof that no dated photograph shows, so the
  // roof is a placeholder on the wall and roof cards. The roof of a retyped workshop keeps its grade.
  const tierOf = (id, tier, edition) => tiles.find(({ properties: p }) => p.building_id === id && p.tier === tier &&
    p.first <= edition && edition <= p.last)?.properties
  for (const [locale, roof] of [['en', '<dt>Roof</dt><dd><details><summary>D · Placeholder'], ['it', '<dt>Tetto</dt><dd><details><summary>D · Segnaposto']]) {
    for (const [eraId, edition] of [['1997', 6], ['today', 7]]) {
      for (const tier of ['wall', 'roof']) {
        const galeazze = tierOf('osm-20716090-99b92ecc6e633c1b', tier, edition)
        assert.equal(galeazze.roof_grade, 'D', `${eraId} ${tier}`)
        assert.ok(featureCard(eraId, 'ordinary-building', locale, galeazze).includes(roof), `${eraId} ${tier} ${locale}`)
        const workshop = featureCard(eraId, 'ordinary-building', locale, tierOf('osm-20716090-c91e6599171e6f42', tier, edition))
        assert.ok(!workshop.includes(roof), `${eraId} ${tier} ${locale}`)
      }
    }
  }
})

test('the 1808 Arsenale parcels take the industrial type in 1846–1913', () => {
  const tiles = [35015, 35016].flatMap(x => buildingTile({ x, y: 23461, z: 16 }))
  const wallOf = (id, edition) => tiles.find(({ properties: p }) => p.building_id === id && p.tier === 'wall' && p.base === 0 &&
    p.first <= edition && edition <= p.last)?.properties
  for (const [eraId, edition] of [['1846', 2], ['c1863', 3], ['c1886', 4], ['1913', 5]]) {
    // The parcel pipeline types these 1808 “Cantieri” parts from their area and shape (castello-1846-independent-final-recheck-i3.json).
    for (const id of ['epfl1808-15800-way-2286', 'epfl1808-15800-way-2287']) {
      const wall = wallOf(id, edition)
      assert.equal(wall?.facade_type, 'palazzo', `${eraId} ${id}`)
      assert.deepEqual(facadeTypeFor(wall), { type: 'industrial', basis: 'arsenale-parcel' }, `${eraId} ${id}`)
      const facade = typeFacadeFor(eraId, wall)
      assert.deepEqual([facade.value, facade.grade], ['industrial', 'C'], `${eraId} ${id}`)
      assert.match(facade.note.en, /The parcel pipeline gives this 1808 parcel a house type/)
      assert.match(facade.note.it, /La pipeline delle particelle assegna a questa particella del 1808/)
      // The appearance row gives the same reason as the façade row.
      for (const [locale, row, reason] of [['en', '<dt>Appearance</dt>', 'so it takes the industrial type'],
        ['it', '<dt>Aspetto</dt>', 'perciò ha il tipo industriale']]) {
        const card = featureCard(eraId, 'ordinary-building', locale, wall)
        const appearance = card.slice(card.indexOf(row), card.indexOf('</dd>', card.indexOf(row)))
        assert.ok(appearance.includes(reason), `${eraId} ${id} ${locale}`)
      }
    }
    // The suppressed San Daniele monastery, east of the Darsena Grande, lies outside the 1808 Arsenale parcels.
    assert.deepEqual(facadeTypeFor(wallOf('epfl1808-8894', edition)), { type: 'casa', basis: 'tiles' }, eraId)
  }
})

test('the 1500 and c. 1729 roof units on the 1808 Arsenale parcels take the industrial type', () => {
  const tiles = [35015, 35016].flatMap(x => buildingTile({ x, y: 23461, z: 16 }))
  const wallOf = (id, edition) => tiles.find(({ properties: p }) => p.building_id === id && p.tier === 'wall' && p.base === 0 &&
    p.first <= edition && edition <= p.last)?.properties
  for (const [eraId, edition] of [['1500', 0], ['c1729', 1]]) {
    // The roof units carry back the 1808 “Cantieri” parts that the 1846–1913 test above retypes (bake-i4-corrections.json).
    for (const id of ['roof-epfl1808-15800-way-2286-block-78919b54f795e260', 'roof-epfl1808-15800-way-2287-block-78919b54f795e260']) {
      const wall = wallOf(id, edition)
      assert.equal(wall?.facade_type, 'palazzo', `${eraId} ${id}`)
      assert.deepEqual(facadeTypeFor(wall), { type: 'industrial', basis: 'arsenale-block' }, `${eraId} ${id}`)
      const facade = typeFacadeFor(eraId, wall)
      assert.deepEqual([facade.value, facade.grade], ['industrial', 'C'], `${eraId} ${id}`)
      assert.match(facade.note.en, /carried back from the 1808 cadastre, the house type of its 1808 parcel.*not established/)
      assert.match(facade.note.it, /riportata indietro dal catasto del 1808.*non è accertato/)
    }
  }
  // A 1500 roof unit outside the precinct keeps its house type.
  const outside = tiles.find(({ properties: p }) => p.tier === 'wall' && p.height_source === 'period-city-blocks' &&
    p.first === 0 && p.facade_type === 'casa' && !arsenaleBasis(p))?.properties
  assert.deepEqual(facadeTypeFor(outside), { type: 'casa', basis: 'tiles' })
})

test('an evidence card about a chimney leaves the wall its generated façade', () => {
  const id = 'osm-20804300-2f35176fd10fb478'
  assert.ok(evidenceCards.some(({ id: card, match }) => card === 'santa-croce-ponte-croce-c1729-chimney' && match.building === id))
  const features = [35010, 35011].flatMap(x => buildingTile({ x, y: 23461, z: 16 }))
  const wall = features.find(({ properties: p }) => p.building_id === id && p.tier === 'wall' && p.first <= 1 && p.last >= 1)
  assert.ok(wall)
  assert.equal(typeFacadeEligible('c1729', wall.properties), true)
  assert.equal(typeFacadeFor('c1729', wall.properties).value, inferFacadeType(wall.properties))
  const { building_lon: lng, building_lat: lat } = wall.properties
  const map = mapWith(features, new LngLatBounds([lng - 0.002, lat - 0.0015], [lng + 0.002, lat + 0.0015]))
  const scene = new Scene()
  const dispose = attachOrdinaryFacades(map, scene, 'c1729', origin, scale, appearanceFor, typeFacades)
  const generated = scene.children.find(mesh => mesh.geometry.userData.typeFacades)
  assert.ok(generated?.geometry.userData.typeFacades.buildings.includes(id))
  dispose()
  // Every card about a wall's frontage or appearance still keeps its wall out.
  for (const { id: card, edition, match } of evidenceCards) {
    if (['santa-croce-ponte-croce-c1729-chimney', 'san-polo-dieci-savi-roof'].includes(card)) continue
    for (const eraId of [edition].flat().filter(era => domesticFacadeEditions.includes(era))) {
      const index = domesticFacadeEditions.indexOf(eraId)
      for (const building of [match.building ?? match.sample ?? []].flat()) {
        assert.equal(typeFacadeEligible(eraId, { ...wall.properties, building_id: building, first: index, last: index }), false, card)
      }
    }
  }
})
