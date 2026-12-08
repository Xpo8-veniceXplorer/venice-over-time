import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import { createExpression } from '@maplibre/maplibre-gl-style-spec'
import maplibregl from 'maplibre-gl'
import Pbf from 'pbf'
import { Color, Raycaster, Scene, ShaderLib, Vector3 } from 'three'
import { cannaregioHouse } from '../src/cannaregio-c1863-facade.js'
import { evidenceEditionIds } from '../src/city-evidence.js'
import { cityStyle } from '../src/city-style.js'
import { trimTone, wallTone } from '../src/city-tones.js'
import { domesticCohorts, domesticFacadeFor, domesticIdsFor } from '../src/domestic-facades.js'
import { fregnanCourtyard, fregnanWallId, giudeccaFacadeWall } from '../src/giudecca-domestic-facades.js'
import { attachFregnanCourtyard, attachOrdinaryFacades } from '../src/ordinary-facades.js'
import { condulmer1997 } from '../src/ordinary-review.js'
import { appearanceFor as periodAppearance, periodMaterials } from '../src/period-materials.js'
import { featureCard, traceCard } from '../src/review-reader.js'
import { dolfin1913 } from '../src/rialto-right-bank-1913.js'
import { rialtoTodayFrontage } from '../src/rialto-today-frontage.js'
import { ramoQuintoTodayFrontage } from '../src/ramo-quinto-today-frontage.js'
import { campo1501Frontage } from '../src/santa-croce-campo-frontage.js'
import { typeFacadeFor } from '../src/facade-types.js'
import facadeTypes from '../research/data/facade-types.json' with { type: 'json' }
import { wallAt } from './support/tile-walls.js'

globalThis.location ??= new URL('https://example.com')

const { LngLatBounds, MercatorCoordinate } = maplibregl
const origin = MercatorCoordinate.fromLngLat([12.335, 45.435])
const scale = origin.meterInMercatorCoordinateUnits()
const nearby = new LngLatBounds([12.3350, 45.4373], [12.3369, 45.4388])
const gradeC = (value, sourceIds = ['trial-source']) => ({ value, grade: 'C', sourceIds })
const profiles = { '1500': 'gothic-house', c1729: 'early-modern-house', today: 'modern-house' }
const appearanceFor = (era) => ({
  wall: gradeC('lime-plaster'),
  trim: gradeC('istrian-stone'),
  roof: gradeC('clay-roof-tile'),
  colour: gradeC('#c59f76'),
  facade: gradeC(profiles[era]),
})

function mapWith(features, zoom = 17) {
  const listeners = new Map()
  return {
    zoom,
    bounds: nearby,
    queries: 0,
    features,
    listeners,
    getZoom() { return this.zoom },
    getBounds() { return this.bounds },
    getSource(id) { assert.equal(id, 'buildings'); return {} },
    querySourceFeatures(id, { sourceLayer }) {
      assert.equal(id, 'buildings')
      assert.equal(sourceLayer, 'buildings')
      this.queries++
      return this.features
    },
    on(type, listener) { listeners.set(type, listener) },
    off(type, listener) {
      assert.equal(listeners.get(type), listener)
      listeners.delete(type)
    },
    triggerRepaint() {},
    emit(type, event) { listeners.get(type)?.(event) },
  }
}

const west = { x: 35013, y: 23461, z: 16 }
const east = { ...west, x: west.x + 1 }
const extent = 4096 * 2 ** west.z

// Fixture coordinates refer to the west tile's grid, including the shared buffer.
function lngLat(x, y) {
  return new MercatorCoordinate((west.x * 4096 + x) / extent, (west.y * 4096 + y) / extent).toLngLat().toArray()
}

function wall(tile, left, right, props = {}, south = 3030, north = 2900) {
  return {
    tile,
    properties: {
      tier: 'wall', base: 0, height: 9, first: 0, last: 7,
      building_id: 'osm-trial-house', building_lon: 12.3369, building_lat: 45.438,
      height_source: 'atlas-modern-massing', ...props,
    },
    geometry: {
      type: 'Polygon',
      coordinates: [[lngLat(left, north), lngLat(right, north), lngLat(right, south),
        lngLat(left, south), lngLat(left, north)]],
    },
  }
}

function compile(material) {
  const shader = { ...ShaderLib.standard, uniforms: {} }
  material.onBeforeCompile(shader)
  assert.match(shader.vertexShader, /vFacadePosition = facadePosition;/)
  assert.match(shader.fragmentShader, /diffuseColor = facadeColour\(diffuseColor\.rgb\);/)
  assert.match(shader.fragmentShader, /if \(alpha \* detail == 0\.0\) discard;/)
  assert.equal(material.transparent, true)
  assert.equal(material.depthWrite, false)
  return shader.uniforms
}

test('late residential frontage cards bound aerial dates and keep individual finishes open', () => {
  const { properties } = wall(west, 3800, 3950, {
    building_id: 'osm-23257520-aa7cf783a329b308',
  })
  for (const [locale, words] of Object.entries({
    en: {
      facade: /Façade type.*Residential frontage · C · Inferred/s,
      trim: /<dt>Trim material<\/dt><dd><details>\s*<summary>Unknown material · D · Placeholder/,
      date: /The local exposure date in the mosaic remains unresolved/,
      use: /Residential use in 1997 is inferred from the current classification/,
    },
    it: {
      facade: /Tipo di facciata.*Fronte residenziale · C · Inferito/s,
      trim: /<dt>Materiale delle cornici<\/dt><dd><details>\s*<summary>Materiale ignoto · D · Segnaposto/,
      date: /La data di ripresa locale nel mosaico resta da accertare/,
      use: /L’uso abitativo nel 1997 è dedotto dalla classificazione attuale/,
    },
  })) {
    const historical = featureCard('1997', 'ordinary-building', locale, properties)
    const modern = featureCard('today', 'ordinary-building', locale, properties)
    for (const pattern of [words.facade, words.trim]) {
      assert.match(historical, pattern)
      assert.match(modern, pattern)
    }
    assert.match(historical, words.date)
    assert.match(historical, words.use)
    assert.doesNotMatch(modern, words.date)
    assert.doesNotMatch(featureCard('1913', 'ordinary-building', locale, properties), words.facade)
  }
})

function wallLayouts(geometry) {
  const { position, facadeLayout } = geometry.attributes
  return Array.from({ length: position.count / 4 }, (_, i) => {
    const offset = i * 4
    return {
      start: [position.getX(offset), position.getY(offset)],
      end: [position.getX(offset + 1), position.getY(offset + 1)],
      spacing: facadeLayout.getX(offset),
      bays: facadeLayout.getZ(offset),
      entrance: facadeLayout.getW(offset),
    }
  }).sort((a, b) => a.start[0] - b.start[0] || a.start[1] - b.start[1] || a.end[0] - b.end[0] || a.end[1] - b.end[1])
}

test('complete canonical wall edges are rendered once through a buffered tile seam', () => {
  const left = 4080
  const right = 4210
  const clipped = wall(west, left, 4096 + 64)
  const complete = wall(east, left, right)
  const reversed = { ...complete, geometry: { ...complete.geometry, coordinates: [complete.geometry.coordinates[0].toReversed()] } }
  const map = mapWith([clipped, complete, reversed])
  const scene = new Scene()
  const dispose = attachOrdinaryFacades(map, scene, '1500', origin, scale, appearanceFor)
  assert.equal(scene.children.length, 1)
  const { geometry, material } = scene.children[0]
  assert.equal(geometry.attributes.position.count, 16)
  assert.equal(geometry.index.count, 24)
  const expectedLength = (right - left) / extent / scale
  const { facadePosition, facadeLayout, facadeTrim, facadeStone, position, normal, color } = geometry.attributes
  const expectedColour = new Color('#c59f76')
  assert.ok(Math.abs(color.getX(0) - expectedColour.r) < 1e-6)
  // The stone trim takes the building's tone from the 1500 palette.
  const stone = new Color(trimTone('1500', 'osm-trial-house').colour).toArray()
  for (let i = 0; i < facadeStone.count; i++) {
    assert.ok([facadeStone.getX(i), facadeStone.getY(i), facadeStone.getZ(i)].every((value, c) => Math.abs(value - stone[c]) < 1e-6))
  }

  const centre = MercatorCoordinate.fromLngLat(lngLat((left + right) / 2, (2900 + 3030) / 2))
  const centreX = (centre.x - origin.x) / scale
  const centreY = (origin.y - centre.y) / scale
  for (let i = 0; i < position.count; i += 4) {
    assert.ok(Math.abs(facadePosition.getX(i + 1) - facadePosition.getX(i) - expectedLength) < 1e-5)
    assert.equal(facadePosition.getY(i + 2), 9)
    assert.equal(facadeLayout.getY(i), 3)
    assert.equal(facadeTrim.getX(i), 1)
    const edgeX = (position.getX(i) + position.getX(i + 1)) / 2 - centreX
    const edgeY = (position.getY(i) + position.getY(i + 1)) / 2 - centreY
    assert.ok(normal.getX(i) * edgeX + normal.getY(i) * edgeY > 0)
  }
  const uniforms = compile(material)
  assert.ok(uniforms.facadePeriod.value.z > 0)
  const snapshot = wallLayouts(geometry)
  assert.equal(snapshot.filter(wall => wall.entrance).length, 1)
  dispose()

  map.features = [reversed, complete, clipped]
  const rebuilt = attachOrdinaryFacades(map, scene, '1500', origin, scale, appearanceFor)
  assert.deepEqual(wallLayouts(scene.children[0].geometry), snapshot)
  rebuilt()
})

test('dated footprints leave party and courtyard walls blank and limit alley frontage', () => {
  const house = wall(west, 2660, 2910, {}, 3050)
  house.geometry.coordinates.push(wall(west, 2720, 2760, {}, 3010, 2950).geometry.coordinates[0].toReversed())
  const party = wall(west, 2580, 2660, { building_id: 'party' }, 3050)
  const acrossAlley = wall(west, 2932, 2990, { building_id: 'alley' }, 3050)
  const later = wall(west, 2660, 2910, { building_id: 'later', first: 7 }, 2900, 2850)
  const scene = new Scene()
  const dispose = attachOrdinaryFacades(mapWith([house, party, acrossAlley, later]), scene, '1500', origin, scale, appearanceFor)
  const walls = wallLayouts(scene.children[0].geometry)
  assert.equal(walls.length, 3)
  const [alley] = walls.filter(({ start, end }) => start[0] === end[0])
  const eastEdge = MercatorCoordinate.fromLngLat(lngLat(2910, 2900))
  assert.ok(Math.abs(alley.start[0] - (eastEdge.x - origin.x) / scale) < 1e-4)
  assert.equal(alley.bays, 2)
  assert.equal(alley.entrance, 0)
  const broad = walls.filter(({ start, end }) => start[1] === end[1])
  assert.equal(broad.length, 2)
  assert.ok(broad.every(({ bays, spacing }) => bays === 3 && spacing > 2.5))
  assert.equal(broad.filter(({ entrance }) => entrance).length, 1)
  dispose()
})

test('zoom, loaded tiles, edition, category, and evidence control attachment and disposal', () => {
  const map = mapWith([], 16)
  const scene = new Scene()
  const eligible = wall(west, 2830, 2950)
  const other = (id, props = {}) => wall(west, 2550, 2650, { building_id: id, ...props })
  const asked = new Set()
  const appearance = (era, buildingId) => {
    asked.add(buildingId)
    const record = appearanceFor(era)
    if (buildingId === 'osm-none') record.facade.value = 'none'
    if (buildingId === 'osm-documented') record.facade.grade = 'B'
    if (buildingId === 'osm-unsourced') record.facade.sourceIds = []
    return record
  }

  const unsupported = attachOrdinaryFacades(map, scene, 'c1346', origin, scale, appearance)
  assert.equal(map.listeners.size, 0)
  unsupported()
  const dispose = attachOrdinaryFacades(map, scene, 'c1729', origin, scale, appearance)
  assert.equal(map.queries, 0)
  map.zoom = 16.75
  map.emit('zoom')
  assert.equal(map.queries, 0)
  map.zoom = 16.76
  map.emit('zoom')
  assert.equal(scene.children.length, 0)
  map.features = [
    { ...eligible, tile: { ...west, z: 15 } }, eligible,
    other('osm-later', { first: 7 }), other('osm-roof', { tier: 'roof' }),
    other('osm-19269730-cb867f47dd06c397'), other('atlas-transport-1'),
    other('osm-retired', { last: 0 }), other('osm-outside-trial', { building_lon: 12.33 }),
    other('osm-none'), other('osm-documented'), other('osm-unsourced'),
  ]
  map.emit('sourcedata', { sourceId: 'roads', isSourceLoaded: true })
  assert.equal(scene.children.length, 0)
  map.emit('sourcedata', { sourceId: 'buildings', isSourceLoaded: true })

  const [mesh] = scene.children
  assert.equal(mesh.geometry.attributes.position.count, 16)
  const uniforms = compile(mesh.material)
  assert.equal(uniforms.facadePeriod.value.z, 0)
  assert.ok(uniforms.facadeFade.value > 0 && uniforms.facadeFade.value < 0.001)
  assert.deepEqual(asked, new Set(['osm-trial-house', 'osm-none', 'osm-documented', 'osm-unsourced']))
  map.emit('moveend')
  assert.equal(scene.children[0], mesh)

  let geometryDisposals = 0
  let materialDisposals = 0
  mesh.geometry.addEventListener('dispose', () => geometryDisposals++)
  mesh.material.addEventListener('dispose', () => materialDisposals++)
  const queries = map.queries
  const strengths = [16.99, 17.01, 17.20, 17.65, 18].map(zoom => {
    map.zoom = zoom
    map.emit('zoom')
    assert.equal(scene.children[0], mesh)
    return uniforms.facadeFade.value
  })
  const [before, after, halfway, full, close] = strengths
  assert.ok(before > 0 && after > before && after - before < 0.04)
  assert.ok(Math.abs(halfway - 0.5) < 1e-6)
  assert.equal(full, 1)
  assert.equal(close, 1)
  assert.equal(map.queries, queries)
  map.zoom = 16.75
  map.emit('zoom')
  assert.equal(uniforms.facadeFade.value, 0)
  assert.equal(scene.children.length, 0)
  assert.equal(geometryDisposals, 1)
  assert.equal(materialDisposals, 0)
  map.zoom = 17
  map.emit('zoom')
  assert.equal(scene.children.length, 1)
  scene.children[0].geometry.addEventListener('dispose', () => geometryDisposals++)
  dispose()
  assert.equal(scene.children.length, 0)
  assert.equal(map.listeners.size, 0)
  assert.equal(geometryDisposals, 2)
  assert.equal(materialDisposals, 1)
})

function buildingTile(tile) {
  const { x, y, z } = tile
  const path = new URL(`../public/city/tiles/${z}/${x}/${y}.pbf`, import.meta.url)
  const layer = new VectorTile(new Pbf(readFileSync(path))).layers.buildings
  return Array.from({ length: layer.length }, (_, i) => ({
    ...layer.feature(i).toGeoJSON(x, y, z), tile,
  }))
}

const santaMargheritaWall = 'osm-20901570-76246bef9cc7a54f'
const dorsoduroTile = { x: 35011, y: 23462, z: 16 }

test('Santa Margherita’s pointed pair replaces only the central upper bay of the 1500 canal-facing edge', () => {
  const features = buildingTile(dorsoduroTile)
  const house = featureFor(features, santaMargheritaWall, 0)
  // The block roof unit that replaced the neighbouring stock wall in 1500.
  const neighbour = drawnAt(features, 'osm-20804300-8dabc2798fe59aa9', 0)
  const sanPantalon = featureFor(features, 'osm-20901570-91fafa324e975931', 0)
  const grid = ({ x, y }) => [Math.round(x * extent), Math.round(y * extent)]
  const wallRing = house.geometry.coordinates[0].map(point => grid(MercatorCoordinate.fromLngLat(point)))
  const matchingEdge = [[143406616, 96102380], [143406632, 96102252]]
  const wallIndex = wallRing.findIndex(([x, y]) => x === matchingEdge[0][0] && y === matchingEdge[0][1])
  assert.ok(wallIndex >= 0)
  assert.deepEqual(wallRing.slice(wallIndex, wallIndex + 2), matchingEdge)

  const draw = (era, tileFeatures) => {
    const scene = new Scene()
    const map = mapWith(tileFeatures, 18)
    map.bounds = new LngLatBounds([12.3227, 45.4349], [12.3237, 45.4363])
    const dispose = attachOrdinaryFacades(map, scene, era, origin, scale, periodAppearance)
    return { scene, dispose }
  }
  const { scene, dispose } = draw('1500', features)
  const block = scene.children.find(mesh => mesh.geometry.userData.domesticFacades.batch === 'block')
  const { geometry, material } = block
  assert.ok(geometry.userData.domesticFacades.buildings.includes(sanPantalon.properties.building_id))
  const paired = wallLayouts(geometry).filter(({ entrance }) => entrance === 4)
  assert.equal(paired.length, 1)
  const [{ start, end, bays, spacing }] = paired
  assert.deepEqual([start, end].map(([x, y]) => grid({ x: origin.x + x * scale, y: origin.y - y * scale })), matchingEdge)
  assert.equal(bays, 5)
  assert.ok(spacing / 2 > 0.43 + 0.33)
  const { facadeLayout, normal } = geometry.attributes
  for (let i = 0; i < facadeLayout.count; i++) {
    if (facadeLayout.getW(i) === 4) assert.ok(normal.getX(i) < -0.98)
  }
  const shader = { ...ShaderLib.standard, uniforms: {} }
  material.onBeforeCompile(shader)
  assert.match(shader.fragmentShader, /vFacadeLayout\.w == 4\.0 && principal == 1\.0 && abs\(bay - halfGroup\) < 0\.5/)
  assert.match(shader.fragmentShader, /facadeOpening\(vec2\(abs\(windowX\) - 0\.43, floorY - sill\), 0\.33, windowHeight, 0\.32\)/)
  assert.match(shader.fragmentShader, /float door = vFacadeLayout\.w == 1\.0/)
  dispose()

  const upper = ['roof', 'ridge'].map(tier => featureFor(features, santaMargheritaWall, 0, tier))
  for (const [era, parts] of [['1500', [neighbour, sanPantalon, ...upper]], ['c1729', features]]) {
    const { scene, dispose } = draw(era, parts)
    assert.ok(scene.children.length)
    assert.ok(scene.children.every(mesh => wallLayouts(mesh.geometry).every(({ entrance }) => entrance !== 4)))
    dispose()
  }
})

test('Santa Margherita’s 1500 wall card links the comparison and keeps parcel and roof details unresolved', () => {
  const features = buildingTile(dorsoduroTile)
  const wall = featureFor(features, santaMargheritaWall, 0)
  const controls = ['roof', 'ridge'].map(tier => featureFor(features, santaMargheritaWall, 0, tier))
  controls.push(drawnAt(features, 'osm-20804300-8dabc2798fe59aa9', 0),
    featureFor(features, 'osm-20901570-91fafa324e975931', 0))
  for (const [locale, grade, pair, dimensions, roof] of [
    ['en', 'C · Inferred', 'paired pointed upper windows', 'window dimensions and spacing, doorway position', 'form and position of any chimney or altana'],
    ['it', 'C · Inferito', 'coppia di finestre a sesto acuto', 'misure e la distanza tra le finestre, la posizione dell’ingresso', 'forma e la posizione di eventuali comignoli o altane'],
  ]) {
    const card = featureCard('1500', 'ordinary-building', locale, wall.properties)
    for (const phrase of [grade, '13837', pair, dimensions, roof, '10.5281/zenodo.16761169', 'in-campo-san-lio/', 'al-ponte-di-rialto/']) {
      assert.ok(card.includes(phrase), phrase)
    }
    for (const { properties } of controls) {
      const other = featureCard('1500', 'ordinary-building', locale, properties)
      assert.ok(!other.includes(pair) && !other.includes(roof))
    }
    const later = featureCard('c1729', 'ordinary-building', locale, wall.properties)
    assert.ok(!later.includes(pair) && !later.includes(roof))
  }
})

test('Ramo de le Chioverete’s later photograph appears only on the exact 1997 wall card', () => {
  const tile = buildingTile({ x: 35011, y: 23461, z: 16 })
  const wallId = 'osm-18047380-aa91d5a16d30a405'
  const wall = id => tile.find(({ properties: p }) =>
    p.building_id === id && p.tier === 'wall' && p.first <= 6 && p.last >= 6).properties
  const target = wall(wallId)
  // Today draws the whole stock outline, no longer split by CTRN survey walls.
  const today = tile.filter(({ properties: p }) => p.building_id === wallId && p.tier === 'wall' && p.last === 7)
  assert.equal(today.length, 1)
  const section = /<details data-chioverete-frontage-evidence>[\s\S]*?<\/details>/
  for (const [locale, date, observation, hold] of [
    ['en', '21 April 2009', 'B · Depicted', '17 September 1997 remains unverified (grade D)'],
    ['it', '21 aprile 2009', 'B · Raffigurato', '17 settembre 1997 resta da verificare (grado D)'],
  ]) {
    const html = featureCard('1997', 'ordinary-building', locale, target)
    const evidence = html.match(section)?.[0]
    assert.ok(evidence)
    for (const detail of [date, observation, hold, 'Lothar John', 'CC BY-SA 3.0']) {
      assert.ok(evidence.includes(detail), detail)
    }
    assert.doesNotMatch(html, /data-appearance-evidence/)
    assert.doesNotMatch(featureCard('1997', 'ordinary-building', locale, { ...target, tier: 'roof' }), section)
    assert.doesNotMatch(featureCard('1997', 'ordinary-building', locale, wall('osm-18047380-4291cfec7d248a6c')), section)
    for (const { properties } of today) {
      assert.doesNotMatch(featureCard('today', 'ordinary-building', locale, properties), section)
    }
  }
})

test('Ramo Quinto’s later photograph appears only on the exact 1997 ground-level wall card', () => {
  const tile = buildingTile({ x: 35009, y: 23463, z: 16 })
  const wallId = 'osm-20804300-53dc9ee65759e2ef'
  const active = p => p.first <= 6 && p.last >= 6
  const wall = id => tile.find(({ properties: p }) =>
    p.building_id === id && p.tier === 'wall' && p.base === 0 && active(p)).properties
  const target = wall(wallId)
  const otherTiers = tile.filter(({ properties: p }) => p.building_id === wallId && p.tier !== 'wall' && active(p))
  assert.deepEqual(otherTiers.map(({ properties: p }) => p.tier).sort(), ['ridge', 'roof'])
  const today = tile.filter(({ properties: p }) => p.building_id === wallId && p.tier === 'wall' && p.last === 7)
  assert.ok(today.length)
  const section = /<details data-ramo-quinto-frontage-evidence>[\s\S]*?<\/details>/
  for (const [locale, date, depicted, orientation, edition] of [
    ['en', '18 December 2017', 'B · Depicted', 'east face of the block on the west side', '17 September 1997'],
    ['it', '18 dicembre 2017', 'B · Raffigurato', 'facciata est dell’edificio sul lato ovest', '17 settembre 1997'],
  ]) {
    const card = featureCard('1997', 'ordinary-building', locale, target)
    const evidence = card.match(section)?.[0]
    assert.ok(evidence)
    for (const detail of [date, depicted, orientation, edition, 'Alfonso Bussolin', 'CC BY-NC-SA 4.0', 'DSC_5898.JPG']) {
      assert.ok(evidence.includes(detail), detail)
    }
    assert.match(evidence, /\((?:grade|grado) D\)/)
    // The 1997 pipeline supplies the height and, where the signed review graded D, the other grades at C.
    assert.equal(card.split(evidence)[0].match(/<summary>D · /g), null)
    assert.equal(card.split(evidence)[0].match(/<summary>C · /g)?.length, 6)
    assert.doesNotMatch(card, /data-appearance-evidence|<img/)
    assert.doesNotMatch(featureCard('1997', 'ordinary-building', locale, { ...target, base: 1 }), section)
    for (const { properties } of otherTiers) {
      assert.doesNotMatch(featureCard('1997', 'ordinary-building', locale, properties), section)
    }
    for (const id of ['osm-20804300-c6dcfc52e02f8f33', 'osm-20804300-16cd6fba9e7834f1', 'osm-20804300-22dc23d32e279751']) {
      assert.doesNotMatch(featureCard('1997', 'ordinary-building', locale, wall(id)), section)
    }
    for (const { properties } of today) {
      assert.doesNotMatch(featureCard('today', 'ordinary-building', locale, properties), section)
    }
  }
})

test('Today draws and picks the four photographed levels on the exact Ramo Quinto east edge at close zoom', () => {
  const house = ramoQuintoTodayFrontage
  const tile = { x: 35009, y: 23463, z: 16 }
  const features = buildingTile(tile)
  const wall = featureFor(features, house.wallId, 7)
  const coordinates = ([x, y]) => new MercatorCoordinate(x / extent, y / extent).toLngLat().toArray()
  assert.ok(hasEdge(wall.geometry.coordinates[0], [coordinates(house.start), coordinates(house.end)]))
  // The signed 1997 wall shares the Today outline and keeps its review, with the pipeline grade where it graded D.
  const wall1997 = featureFor(features, house.wallId, 6)
  assert.notEqual(wall1997, wall)
  assert.deepEqual(wall1997.geometry, wall.geometry)
  assert.equal(wall1997.properties.appearance_grade, 'C')

  const scene = new Scene()
  const map = mapWith(features, 16)
  map.bounds = new LngLatBounds([12.3123, 45.4318], [12.3140, 45.4328])
  const release = attachOrdinaryFacades(map, scene, 'today', origin, scale, periodAppearance)
  assert.equal(scene.getObjectByName(house.id), undefined)
  map.zoom = 17
  map.emit('zoom')
  const face = scene.getObjectByName(house.id)
  assert.ok(face)
  assert.ok(face.material.opacity > 0 && face.material.opacity < 1)
  map.zoom = 18
  map.emit('zoom')
  assert.equal(face.material.opacity, 1)

  const local = ([x, y]) => new Vector3((x / extent - origin.x) / scale, (origin.y - y / extent) / scale, 0)
  const start = local(house.start)
  const end = local(house.end)
  const along = end.clone().sub(start)
  const outward = new Vector3(-along.y, along.x, 0).normalize()
  const spans = scene.children.filter(mesh => mesh.geometry.userData.domesticFacades).flatMap(mesh => wallLayouts(mesh.geometry))
  assert.ok(spans.length)
  assert.ok(!spans.some(({ start: a, end: b }) =>
    start.distanceTo(new Vector3(...a)) < .001 && end.distanceTo(new Vector3(...b)) < .001))

  function pick(u, v, side = 1) {
    const from = start.clone().addScaledVector(along, u).addScaledVector(outward, side * 2)
    from.z = house.height * v
    return new Raycaster(from, outward.clone().multiplyScalar(-side)).intersectObject(face)[0]
  }
  const swatch = (hit) => new Color().fromBufferAttribute(face.geometry.attributes.color, hit.face.a).getHexString()
  for (const height of [.20, .44, .67, .87]) {
    const hit = pick(.265, height)
    assert.equal(hit.object.userData.facadeId, house.id)
    assert.equal(swatch(hit), '282722')
    assert.equal(swatch(pick(.292, height)), '39433e')
  }
  assert.equal(swatch(pick(.267, .369)), 'd7c9ac')
  assert.equal(swatch(pick(.773, .20)), '282722')
  assert.equal(swatch(pick(.913, .20)), '282722')
  assert.equal(swatch(pick(.733, .20)), 'af604a')
  assert.equal(swatch(pick(.5, .55)), 'af604a')
  for (const [u, v, side] of [[.5, 1.01, 1], [.5, -.01, 1], [-.01, .5, 1], [1.01, .5, 1], [.5, .5, -1]]) {
    assert.equal(pick(u, v, side), undefined)
  }
  map.zoom = 16
  map.emit('zoom')
  assert.equal(scene.getObjectByName(house.id), undefined)
  release()

  map.zoom = 18
  const roof = featureFor(features, house.wallId, 7, 'roof')
  const riosa = featureFor(features, 'osm-20804300-16cd6fba9e7834f1', 7)
  const differentRing = { ...riosa, properties: wall.properties }
  for (const [edition, controls] of [['1997', features], ['today', [roof, riosa, differentRing, features[120]]]]) {
    map.features = controls
    const release = attachOrdinaryFacades(map, scene, edition, origin, scale, periodAppearance)
    assert.equal(scene.getObjectByName(house.id), undefined)
    release()
  }
})

test('Ramo Quinto Today links the photo in both languages only for a pick on wall 121’s east face', () => {
  const { id, wallId } = ramoQuintoTodayFrontage
  const tile = buildingTile({ x: 35009, y: 23463, z: 16 })
  const wall = featureFor(tile, wallId, 7).properties
  const roof = featureFor(tile, wallId, 7, 'roof').properties
  const riosa = featureFor(tile, 'osm-20804300-16cd6fba9e7834f1', 7).properties
  const marker = /data-ramo-quinto-today-frontage/
  for (const [locale, phrases] of [
    ['en', ['B · Depicted', 'C · Inferred', 'D · Unresolved', '18 December 2017', 'four levels', '22.19 m', 'Continuity after the photograph', 'pigments']],
    ['it', ['B · Raffigurato', 'C · Inferito', 'D · Da verificare', '18 dicembre 2017', 'quattro livelli', '22,19 m', 'continuità dell’aspetto', 'pigmenti']],
  ]) {
    const render = (edition, properties) => featureCard(edition, 'ordinary-building', locale, properties)
    const selected = render('today', { ...wall, facade_id: id }).match(/<details data-ramo-quinto-today-frontage>[\s\S]*?<\/details>/)?.[0]
    assert.ok(selected)
    for (const phrase of [...phrases, '10:06:26', 'DSC_5898.JPG', 'Alfonso Bussolin', 'CC BY-NC-SA 4.0',
      '138843252 v4', '16/35009/23463', '(2384, 920)', '(2392, 1132)']) assert.ok(selected.includes(phrase), phrase)

    assert.doesNotMatch(render('today', wall), marker)
    for (const control of [roof, riosa, tile[120].properties, { ...wall, first: 6 }, { ...wall, last: 8 }]) {
      assert.doesNotMatch(render('today', { ...control, facade_id: id }), marker)
    }
    assert.doesNotMatch(render('1997', { ...tile[120].properties, facade_id: id }), marker)
  }
})

test('Formenti–Riosa ties the later plan to one 1997 building and retains the east façade hold', () => {
  const wallId = 'osm-20804300-16cd6fba9e7834f1'
  const edition = evidenceEditionIds.indexOf('1997')
  const walls = buildingTile({ x: 35009, y: 23463, z: 16 }).map(feature => feature.properties)
    .filter(p => p.tier === 'wall' && p.base === 0 && p.first === edition && p.last === edition)
  const wall = walls.find(p => p.building_id === wallId)
  assert.ok(wall)
  const controlIds = ['osm-20804300-d25f92ec62ccd8de', 'osm-20804300-22dc23d32e279751', 'osm-23758210-5a87741a9a27bc49']
  const controls = walls.filter(p => controlIds.includes(p.building_id))
  assert.equal(controls.length, controlIds.length)

  const packet = JSON.parse(readFileSync(new URL('../research/data/district-work/dorsoduro-1997-ordinary-review.json', import.meta.url)))
  const download = JSON.parse(readFileSync(new URL('../public/reviews/ordinary/dorsoduro-1997.json', import.meta.url)))
  const { attributes } = packet.profiles['formenti-riosa']
  assert.deepEqual(download.profiles['formenti-riosa'], attributes)
  assert.deepEqual(download.sources, packet.sources)
  assert.equal(attributes.appearance.grade, 'D')
  assert.equal(attributes.position.grade, 'C')
  const sources = ['santa-marta-dalla-mora-2021', 'santa-marta-circe-h2'].map(id => packet.sources[id])
  for (const [locale, direction, hold] of [
    ['en', 'The east face of building 35 onto Calle Larga Riosa', '17 September 1997 remain unverified'],
    ['it', 'il prospetto est dell’edificio 35 su Calle Larga Riosa', '17 settembre 1997 restano da verificare'],
  ]) {
    const html = featureCard('1997', 'ordinary-building', locale, wall)
    assert.ok(html.includes(direction))
    assert.ok(html.includes(hold))
    assert.doesNotMatch(html, /data-appearance-evidence|<img/)
    for (const source of sources) {
      assert.ok(html.includes(source.title[locale]))
      assert.ok(html.includes(source.url))
      assert.ok(!featureCard('today', 'ordinary-building', locale, wall).includes(source.url))
      for (const other of controls) {
        assert.ok(!featureCard('1997', 'ordinary-building', locale, other).includes(source.url))
      }
    }
  }
})

test('Formenti South’s later photographs appear only on its signed 1997 wall card', () => {
  const tile = buildingTile({ x: 35009, y: 23463, z: 16 }).map(feature => feature.properties)
  const wallId = 'osm-20804300-22dc23d32e279751'
  const edition = evidenceEditionIds.indexOf('1997')
  const signed = p => p.first === edition && p.last === edition
  const parts = tile.filter(p => p.building_id === wallId)
  const walls = parts.filter(p => signed(p) && p.tier === 'wall' && p.base === 0)
  assert.equal(walls.length, 1)
  const [wall] = walls
  assert.deepEqual(parts.filter(signed).map(p => p.tier).sort(), ['ridge', 'roof', 'wall'])
  assert.ok(parts.some(p => p.tier === 'wall' && p.last === evidenceEditionIds.indexOf('today')))
  const nearbyIds = [
    'osm-20804300-79e53a76693123da', 'osm-20804300-54775d1d87447d9a', 'osm-20804300-4e946e77c3432c3c',
    'osm-20804300-53dc9ee65759e2ef', 'osm-20804300-c6dcfc52e02f8f33', 'osm-20804300-16cd6fba9e7834f1',
    'osm-23758210-5a87741a9a27bc49',
  ]
  const nearbyWalls = tile.filter(p => signed(p) && p.tier === 'wall' && nearbyIds.includes(p.building_id))
  assert.deepEqual(nearbyWalls.map(p => p.building_id).sort(), nearbyIds.sort())
  const section = /<details data-formenti-south-frontage-evidence>[\s\S]*?<\/details>/
  for (const [locale, date, depiction, corner, west, hold] of [
    ['en', '18 December 2017', 'B · Depicted', 'northeast corner', 'west façade', '17 September 1997'],
    ['it', '18 dicembre 2017', 'B · Raffigurato', 'angolo nord-est', 'prospetto ovest', '17 settembre 1997'],
  ]) {
    const card = featureCard('1997', 'ordinary-building', locale, wall)
    const evidence = card.match(section)?.[0]
    assert.ok(evidence)
    for (const detail of [date, depiction, corner, west, hold, 'Alfonso Bussolin', 'CC BY-NC-SA 4.0', 'DSC_5898.JPG', 'DSC_5892.JPG']) {
      assert.ok(evidence.includes(detail), detail)
    }
    assert.match(evidence, /\((?:grade|grado) D\)/)
    assert.doesNotMatch(card, /data-appearance-evidence|<img/)
    assert.match(card, /\/reviews\/ordinary\/dorsoduro-1997\.json" download/)
    const grades = Array.from(card.split(evidence)[0].matchAll(/<summary>([CD]) · /g), match => match[1])
    // Height comes from the 1997 pipeline at C, and so do the roof and appearance the signed profile graded D.
    assert.deepEqual(grades, ['C', 'C', 'C', 'C', 'C', 'C'])
    for (const p of [...parts.filter(p => p !== wall), ...nearbyWalls, { ...wall, base: 1 }]) {
      assert.doesNotMatch(featureCard('1997', 'ordinary-building', locale, p), section)
    }
    for (const era of evidenceEditionIds.filter(era => era !== '1997')) {
      for (const p of parts) {
        assert.doesNotMatch(featureCard(era, 'ordinary-building', locale, p), section)
      }
    }
  }
})

test('Formenti South’s Today wall card describes only the photographed strips', () => {
  const tile = buildingTile({ x: 35009, y: 23463, z: 16 })
  const wallId = 'osm-20804300-22dc23d32e279751'
  const today = evidenceEditionIds.indexOf('today')
  const parts = tile.filter(({ properties: p }) => p.building_id === wallId)
  const [wall1997, wallToday] = parts.filter(({ properties: p }) => p.tier === 'wall')

  assert.equal(wall1997.properties.first, evidenceEditionIds.indexOf('1997'))
  assert.equal(wall1997.properties.last, wall1997.properties.first)
  assert.equal(wall1997.properties.appearance_grade, 'C')
  assert.equal(wallToday.properties.first, today)
  assert.equal(wallToday.properties.last, today)
  assert.deepEqual(wallToday.geometry, wall1997.geometry)

  const neighborIds = [
    'osm-20804300-4e946e77c3432c3c', 'osm-20804300-53dc9ee65759e2ef', 'osm-20804300-16cd6fba9e7834f1',
  ]
  const neighbors = tile.filter(({ properties: p }) =>
    p.tier === 'wall' && p.base === 0 && p.first === today && p.last === today && neighborIds.includes(p.building_id))
  assert.deepEqual(new Set(neighbors.map(({ properties: p }) => p.building_id)), new Set(neighborIds))

  const section = /<details data-formenti-south-today-evidence>[\s\S]*?<\/details>/
  const wall = wallToday.properties
  for (const [locale, ...details] of [
    ['en', '18 December 2017', 'B · Depicted', 'pale yellow wall', 'light surrounds', 'northeast corner',
      'part of the west face', 'D · Unresolved', 'Full elevations', 'wall and surround materials'],
    ['it', '18 dicembre 2017', 'B · Raffigurato', 'superficie giallo chiaro', 'cornici chiare', 'angolo nord-est',
      'parte del prospetto ovest', 'D · Da verificare', 'prospetti completi', 'materiali della parete e delle cornici'],
  ]) {
    const card = featureCard('today', 'ordinary-building', locale, wall)
    assert.ok(card.includes(`today / ${wallId}`))
    const evidence = card.match(section)?.[0]
    assert.ok(evidence, locale)
    for (const detail of [...details, 'Alfonso Bussolin', 'CC BY-NC-SA 4.0', 'DSC_5898.JPG', 'DSC_5892.JPG']) {
      assert.ok(evidence.includes(detail), detail)
    }
    assert.doesNotMatch(evidence, /<img|1997/)

    for (const { properties } of [...parts.filter(part => part !== wallToday), ...neighbors]) {
      assert.doesNotMatch(featureCard('today', 'ordinary-building', locale, properties), section)
    }
    for (const properties of [{ ...wall, base: 1 }, { ...wall, first: today - 1 }, { ...wall, last: today - 1 }]) {
      assert.doesNotMatch(featureCard('today', 'ordinary-building', locale, properties), section)
    }
    for (const era of evidenceEditionIds.filter(era => era !== 'today')) {
      assert.doesNotMatch(featureCard(era, 'ordinary-building', locale, wall), section)
    }
    assert.doesNotMatch(featureCard('1997', 'ordinary-building', locale, wall1997.properties), section)
  }
})

test('the two Case Nuove observations stay with their dated 1997 wall cards in both languages', () => {
  const tile = buildingTile({ x: 35009, y: 23463, z: 16 }).map(feature => feature.properties)
  const edition = evidenceEditionIds.indexOf('1997')
  const signed = p => p.first === edition && p.last === edition
  const section = /<details data-case-nuove-frontage-evidence>[\s\S]*?<\/details>/
  const cases = [
    ['osm-20804300-54775d1d87447d9a', 'Entrance steps are visible at its north end', 'All’estremità nord si vedono i gradini'],
    ['osm-20804300-4e946e77c3432c3c', 'beside the northwest downpipe', 'accanto al pluviale dell’angolo nord-ovest'],
  ]

  for (const [id, en, it] of cases) {
    const parts = tile.filter(p => p.building_id === id)
    const walls = parts.filter(p => signed(p) && p.tier === 'wall' && p.base === 0)
    assert.equal(walls.length, 1, id)
    const [wall] = walls
    assert.deepEqual(parts.filter(signed).map(p => p.tier).sort(), ['ridge', 'roof', 'wall'])
    assert.ok(parts.some(p => p.tier === 'wall' && p.last === evidenceEditionIds.indexOf('today')))
    for (const locale of ['en', 'it']) {
      const card = featureCard('1997', 'ordinary-building', locale, wall)
      const evidence = card.match(section)?.[0]
      assert.ok(evidence)
      const labels = locale === 'it'
        ? ['18 dicembre 2017', 'B · Raffigurato', it, '17 settembre 1997 resta da verificare (grado D)']
        : ['18 December 2017', 'B · Depicted', en, '17 September 1997 remains unverified (grade D)']
      for (const detail of [...labels, 'Alfonso Bussolin', 'CC BY-NC-SA 4.0', 'DSC_5892.JPG']) {
        assert.ok(evidence.includes(detail), detail)
      }
      assert.doesNotMatch(card, /data-appearance-evidence|<img/)
      assert.match(card, /\/reviews\/ordinary\/dorsoduro-1997\.json" download/)
      const other = cases.find(([otherId]) => id !== otherId)
      assert.ok(!evidence.includes(other[locale === 'it' ? 2 : 1]))
      for (const p of [...parts.filter(p => p !== wall), { ...wall, base: 1 }]) {
        assert.doesNotMatch(featureCard('1997', 'ordinary-building', locale, p), section)
      }
      for (const era of evidenceEditionIds.filter(era => era !== '1997')) {
        assert.doesNotMatch(featureCard(era, 'ordinary-building', locale, wall), section)
      }
    }
  }
})

test('all 22 September 1997 wall dispositions match their shipped wall and district download', () => {
  const edition = evidenceEditionIds.indexOf('1997')
  const tiles = [[35009, 23462], [35009, 23463], [35010, 23461], [35010, 23462],
    [35011, 23462], [35012, 23460], [35012, 23461]]
  const signedWalls = tiles.flatMap(([x, y]) => buildingTile({ x, y, z: 16 }))
    .map(feature => feature.properties)
    .filter(p => p.first === edition && p.last === edition && p.tier === 'wall' && p.base === 0)
  const photoSection = /<details data-(?:case-nuove|formenti-south|ramo-quinto|santa-croce)-frontage-evidence>/g
  const seen = new Set()
  let tileWalls = 0
  for (const [area, wallCount, photoDates] of [
    ['dorsoduro', 16, Array(4).fill('2017-12-18')],
    ['santa-croce', 6, ['2006-09-21', '2007-08-13', '2015-05']],
  ]) {
    const name = area + '-1997'
    const packet = JSON.parse(readFileSync(new URL(`../research/data/district-work/${name}-ordinary-review.json`, import.meta.url)))
    const download = JSON.parse(readFileSync(new URL(`../public/reviews/ordinary/${name}.json`, import.meta.url)))
    const dispositions = Object.entries(packet.wallDispositions)
    assert.deepEqual(download.wallDispositions, packet.wallDispositions)
    assert.equal(dispositions.length, wallCount)
    assert.deepEqual(dispositions.flatMap(([, row]) => row.laterPhoto ? [row.laterPhoto.date] : []).sort(), photoDates)

    for (const [id, { research, laterPhoto }] of dispositions) {
      assert.ok(!seen.has(id), id)
      seen.add(id)
      assert.ok(domesticCohorts[id].some(([district, mask]) => district === area && (mask & (1 << edition))), id)
      assert.equal(Number(Boolean(research)) + Number(Boolean(laterPhoto)), id === condulmer1997.buildingId ? 2 : 1, id)
      if (laterPhoto) assert.equal(laterPhoto.grade, 'B')
      for (const detail of [research, laterPhoto].filter(Boolean)) {
        assert.ok(detail.note.en && detail.note.it && detail.sourceIds.length, id)
        for (const sourceId of detail.sourceIds) {
          assert.ok(packet.sources[sourceId]?.url, sourceId)
          assert.deepEqual(download.sources[sourceId], packet.sources[sourceId])
        }
      }
      const { profile } = download.records[id]
      assert.ok(packet.profiles[profile].ids.includes(id), id)
      assert.equal(download.profiles[profile].appearance.grade, 'D', id)
      const walls = signedWalls.filter(p => p.building_id === id)
      assert.ok(walls.length, id)
      tileWalls += walls.length
      for (const wall of walls) {
        assert.equal(wall.ordinary_review, profile, id)
        // The packet grades appearance D. The 1997 pipeline's C replaces it on the wall (scripts/ordinary_review.py).
        assert.equal(wall.appearance_grade, area === 'dorsoduro' ? 'C' : 'D', id)
        assert.equal(domesticFacadeFor('1997', wall), undefined, id)
        for (const locale of ['en', 'it']) {
          const selected = laterPhoto?.edge ? { ...wall, facade_id: laterPhoto.edge.id } : wall
          const card = featureCard('1997', 'ordinary-building', locale, selected)
          assert.equal(card.match(photoSection)?.length ?? 0, Number(Boolean(laterPhoto)), id)
        }
      }
    }
  }
  assert.equal(tileWalls, 28)
  for (const id of ['osm-20804300-16cd6fba9e7834f1', 'osm-18047380-aa91d5a16d30a405']) {
    assert.ok(!seen.has(id), id)
  }
})

test('Condulmer’s 2015 evidence is limited to the registered canal face of the signed 1997 wall', () => {
  const { buildingId, editionIndex, laterPhoto: { edge } } = condulmer1997
  const features = buildingTile({ x: 35010, y: 23461, z: 16 })
  const signed = p => p.first === editionIndex && p.last === editionIndex
  const wall = features.find(({ properties: p }) => p.building_id === buildingId && p.tier === 'wall' && signed(p))
  const roof = features.find(({ properties: p }) => p.building_id === buildingId && p.tier === 'roof' && signed(p))
  const neighbor = features.find(({ properties: p }) => p.building_id === 'osm-20804300-3fdd99c3d0fb8a43' &&
    p.tier === 'wall' && signed(p))
  assert.equal(edge.id, 'e3')
  assert.ok(hasEdge(wall.geometry.coordinates[0], edge.endpoints))
  const section = /<details data-santa-croce-frontage-evidence>[\s\S]*?<\/details>/
  const picked = { ...wall.properties, facade_id: edge.id }
  for (const [locale, date, depicted, held, works] of [
    ['en', 'May 2015', 'B · Depicted', '17 September 1997 remains unverified (grade D)', 'rebuilding and raising'],
    ['it', 'maggio 2015', 'B · Raffigurato', '17 settembre 1997 resta da verificare (grado D)', 'rifacimento e il rialzo'],
  ]) {
    const card = featureCard('1997', 'ordinary-building', locale, picked)
    const evidence = card.match(section)?.[0]
    assert.ok(evidence)
    for (const detail of [date, depicted, held, works, '264', 'Didier Descouens', 'CC BY-SA 4.0',
      'Q02-05.pdf#page=4', 'Q02-06.pdf#page=2']) assert.ok(evidence.includes(detail), detail)
    assert.doesNotMatch(evidence, /263|<img|\d+ (?:May|maggio) 2015/)
    assert.doesNotMatch(card, /data-appearance-evidence/)
    assert.match(card, /\/reviews\/ordinary\/santa-croce-1997\.json" download/)
    // The 1997 pipeline supplies the height at C; the signed profile keeps the other grades.
    for (const field of ['position', 'footprint', 'roof', 'appearance', 'date']) {
      assert.equal(wall.properties[field + '_grade'], 'D', field)
    }
    assert.equal(wall.properties.height_grade, 'C')
    for (const properties of [wall.properties, { ...picked, facade_id: 'e2' }, { ...picked, base: 1 },
      { ...picked, last: 7 }, { ...roof.properties, facade_id: edge.id }, { ...neighbor.properties, facade_id: edge.id }]) {
      assert.doesNotMatch(featureCard('1997', 'ordinary-building', locale, properties), section)
    }
    for (const era of evidenceEditionIds.filter(era => era !== '1997')) {
      assert.doesNotMatch(featureCard(era, 'ordinary-building', locale, picked), section)
    }
  }
})

test('Santa Croce later photographs describe openings only on their signed 1997 wall cards', () => {
  const features = [[35010, 23461], [35010, 23462], [35012, 23461], [35011, 23461]]
    .flatMap(([x, y]) => buildingTile({ x, y, z: 16 }).map(feature => feature.properties))
  const section = /<details data-santa-croce-frontage-evidence>[\s\S]*?<\/details>/
  const held = [
    'osm-1388002230-fa9bb0105ef722ab', 'osm-19269990-d997bc708fa2d474',
    'osm-20223010-afa2e347bd0690a5', 'osm-20804300-d46b7fcfd1c8b99a',
  ]
  const controls = [
    ...held, 'osm-20223010-433c4b5139b1466f', 'osm-66393180-fbda65609abaa99c',
    'osm-1388415730-6698311fe5e7c9e2', 'osm-1388415730-5ce883bf713ff215',
    'osm-20901570-9b64d19023da4db4', 'osm-18047380-aa91d5a16d30a405',
  ]
  const signed = p => p.first === 6 && p.last === 6
  const targets = [
    ['osm-20223010-fe01fa54505a6669', '21 September 2006', '21 settembre 2006', 'Capitan Uncino', 'Manfred Heyde', 'CC BY-SA 4.0', 1],
    ['osm-20804300-8ce3c9e69bebc9af', '13 August 2007', '13 agosto 2007', 'Cà Bernardo', 'Michael Paraskevas', 'CC BY-SA 3.0', 2],
  ]
  for (const locale of ['en', 'it']) {
    for (const id of controls) {
      const walls = features.filter(p => signed(p) && p.tier === 'wall' && p.building_id === id)
      assert.ok(walls.length, id)
      for (const wall of walls) {
        const html = featureCard('1997', 'ordinary-building', locale, wall)
        assert.doesNotMatch(html, section, id)
        if (held.includes(id)) {
          assert.equal(wall.appearance_grade, 'D', id)
          assert.doesNotMatch(html, /data-appearance-evidence/, id)
        }
      }
    }
    for (const [id, en, it, site, author, rights, wallCount] of targets) {
      const parts = features.filter(p => p.building_id === id)
      const walls = parts.filter(p => signed(p) && p.tier === 'wall')
      assert.equal(walls.length, wallCount, id)
      for (const wall of walls) {
        // The 1997 pipeline supplies the height at C; the signed profile keeps the other grades.
        for (const field of ['position', 'footprint', 'roof', 'appearance', 'date']) {
          assert.equal(wall[field + '_grade'], 'D', field)
        }
        assert.equal(wall.height_grade, 'C')
        const html = featureCard('1997', 'ordinary-building', locale, wall)
        const evidence = html.match(section)?.[0]
        assert.ok(evidence)
        const words = locale === 'it'
          ? [it, 'B · Raffigurato', 'rettangolari', '17 settembre 1997 resta da verificare (grado D)']
          : [en, 'B · Depicted', 'rectangular', '17 September 1997 remains unverified (grade D)']
        for (const detail of [...words, site, author, rights]) assert.ok(evidence.includes(detail), detail)
        assert.doesNotMatch(html, /data-appearance-evidence/)
        assert.doesNotMatch(featureCard('today', 'ordinary-building', locale, wall), section)
        assert.doesNotMatch(featureCard('1997', 'ordinary-building', locale, { ...wall, base: 1 }), section)
        assert.doesNotMatch(featureCard('1997', 'ordinary-building', locale, { building_id: id, tier: 'roof' }), section)
      }
      assert.ok(parts.some(p => signed(p) && p.tier === 'roof'))
      assert.ok(parts.some(p => signed(p) && p.tier === 'ridge'))
      for (const p of parts.filter(p => !walls.includes(p))) {
        assert.doesNotMatch(featureCard('1997', 'ordinary-building', locale, p), section)
      }
    }
  }
})

test('the shipped Giudecca walls draw one documented edge and two inferred ranges in Today', () => {
  const tile = { x: 35010, y: 23464, z: 16 }
  const features = [buildingTile(tile), buildingTile({ ...tile, x: tile.x - 1 })].flat()
  const map = mapWith(features, 16.5)
  map.bounds = new LngLatBounds([12.3152, 45.4265], [12.3172, 45.4285])
  assert.deepEqual([...new Set(features.filter(f => giudeccaFacadeWall(f.properties))
    .map(f => f.properties.building_id))].sort(), [
    fregnanWallId, 'osm-490573610-5e96c721866bda42', 'osm-490573610-cb093ed2024a5ba9',
  ])
  const scene = new Scene()
  const remove = attachOrdinaryFacades(map, scene, 'today', origin, scale, periodAppearance)
  assert.equal(scene.children.length, 0)
  assert.equal(map.queries, 0)
  map.zoom = 18
  map.emit('zoom')
  assert.equal(map.queries, 1)
  const exact = scene.children.find(mesh => mesh.geometry.userData.domesticFacades.batch === 'giudecca')
  assert.ok(exact)
  const { geometry, material } = exact
  const walls = wallLayouts(geometry)
  assert.equal(walls.filter(wall => wall.entrance === 2).length, 1)
  assert.ok(walls.some(wall => wall.entrance === 0 && wall.bays > 4))
  assert.ok(walls.every(wall => [0, 2].includes(wall.entrance)))
  const { color, facadeLayout } = geometry.attributes
  const concrete = periodMaterials['prefabricated-reinforced-concrete'].baseColor
  for (let vertex = 0; vertex < color.count; vertex++) {
    const expected = facadeLayout.getW(vertex) === 2 ? concrete : periodAppearance('today').colour.value
    assert.equal('#' + new Color().fromBufferAttribute(color, vertex).getHexString(), expected)
  }
  assert.equal(compile(material).facadeFade.value, 1)
  assert.equal(material.customProgramCacheKey(), 'giudecca-facades')
  map.zoom = 16.5
  map.emit('zoom')
  assert.equal(scene.children.length, 0)
  remove()
  map.zoom = 18
  const remove1997 = attachOrdinaryFacades(map, scene, '1997', origin, scale, periodAppearance)
  assert.ok(scene.children.every(mesh => mesh.geometry.userData.domesticFacades.batch !== 'giudecca'))
  assert.equal(map.queries, 2)
  remove1997()
})

test('Giudecca evidence is bilingual and scoped to the supported dated wall or trace', () => {
  const features = buildingTile({ x: 35010, y: 23464, z: 16 })
  // The raised canal range no longer splits the Today wall into two polygons.
  const walls = features.filter(({ properties: p }) => p.building_id === fregnanWallId && giudeccaFacadeWall(p))
  assert.equal(walls.length, 1)
  const [wall] = walls
  const estate = features.find(({ properties: p }) => p.building_id === 'osm-490573610-5e96c721866bda42' && giudeccaFacadeWall(p))
  const trace = {
    id: 'giudecca-ex-fregnan-lot-1-ctrn-2826081-1997', label: { en: 'Southwest range', it: 'Corpo sud-occidentale' },
    note: { en: 'Project trace', it: 'Tracciato del progetto' }, grades: {}, sourceIds: [],
  }
  for (const [locale, material, hue, facade, roof, colour] of [
    ['en', 'Prefabricated reinforced concrete · B · Depicted', 'The historical pastellone hue remains unverified',
      'Sacca Fisola estate housing', 'Roof material', 'Wall colour'],
    ['it', 'Calcestruzzo armato prefabbricato · B · Raffigurato', 'La tinta storica del pastellone resta da verificare',
      'Edilizia residenziale di Sacca Fisola', 'Materiale della copertura', 'Colore dei muri'],
  ]) {
    const selected = { ...wall.properties, facade_id: fregnanCourtyard.id }
    const actual = featureCard('today', 'ordinary-building', locale, selected)
    const housing = featureCard('today', 'ordinary-building', locale, estate.properties)
    const historic = traceCard('1997', trace, {}, locale)
    assert.ok(actual.includes(material) && historic.includes(material))
    assert.ok(actual.includes(hue) && historic.includes(hue))
    assert.match(actual, /NP069743/)
    assert.match(historic, /NP071805/)
    for (const { properties } of walls) {
      assert.doesNotMatch(featureCard('today', 'ordinary-building', locale, properties), /NP069743|NP071805/)
    }
    assert.doesNotMatch(featureCard('1997', 'ordinary-building', locale, selected), /NP069743|NP071805/)
    assert.ok(housing.includes(facade))
    assert.match(housing, /\?p=42565/)
    for (const html of [actual, historic, housing]) assert.ok(!html.includes(roof) && !html.includes(colour))
    assert.doesNotMatch(traceCard('1913', trace, {}, locale), /NP069743/)
  }
  for (const mismatch of [
    { building_id: 'osm-20804210-7fffe6c949b2c3d5' }, // held Lot 2 envelope
    { building_id: 'osm-20804210-f6726d0537930a01' }, // Stucky
    { building_id: 'osm-20804210-9012c7bd7c0d2a73' }, // Junghans
    { building_id: 'il-redentore' }, { tier: 'roof' }, { base: 3.41 },
    { last: 6 }, { first: 8 }, { height: 28 },
  ]) assert.equal(giudeccaFacadeWall({ ...wall.properties, ...mismatch }), undefined)
})

test('the shipped Rialto tile supplies distinct ordinary walls and profiles for the trial editions', () => {
  const features = buildingTile(west)
  const counts = new Map()
  const periods = new Map()
  for (const era of Object.keys(profiles)) {
    const scene = new Scene()
    const dispose = attachOrdinaryFacades(mapWith(features, 17.5), scene, era, origin, scale, periodAppearance)
    const historic = scene.children.find(mesh => mesh.geometry.userData.domesticFacades?.batch === 'historic')
    assert.ok(historic)
    const { geometry, material } = historic
    counts.set(era, geometry.index.count)
    periods.set(era, compile(material).facadePeriod.value.toArray())
    const walls = wallLayouts(geometry)
    assert.ok(walls.filter(({ entrance }) => entrance).length > 10)
    assert.ok(walls.length > 100)
    assert.ok(walls.every(({ bays }) => bays <= (era === '1500' ? 3 : 4)))
    dispose()
  }
  assert.notEqual(counts.get('1500'), counts.get('today'))
  assert.notDeepEqual(periods.get('1500'), periods.get('c1729'))
  assert.notDeepEqual(periods.get('c1729'), periods.get('today'))
})


function cityWallPaint(era, options) {
  return cityStyle(era, options).layers.find(({ id }) => id === 'city-buildings').paint['fill-extrusion-color']
}

function paintFor(era, options) {
  const expression = createExpression(cityWallPaint(era, options))
  assert.equal(expression.result, 'success')
  return (properties, zoom) => expression.value.evaluate({ zoom }, { type: 3, properties })
}

/** Whether two points are consecutive vertices of a ring, in either direction. */
function hasEdge(ring, [a, b]) {
  const same = (p, q) => p[0] === q[0] && p[1] === q[1]
  return ring.slice(1).some((point, i) => (same(ring[i], a) && same(point, b)) || (same(ring[i], b) && same(point, a)))
}

function featureFor(features, id, edition, tier = 'wall') {
  const feature = features.find(({ properties: p }) =>
    p.building_id === id && p.tier === tier && p.first <= edition && p.last >= edition)
  assert.ok(feature, id)
  return feature
}

/** The wall drawn in an edition at the anchor of a stock wall that the block roof units or the 1808 parcels replaced. */
function drawnAt(features, id, edition) {
  const anchor = features.find(({ properties: p }) => p.building_id === id && p.tier === 'wall').properties
  const successor = wallAt([anchor.building_lon, anchor.building_lat], edition)
  assert.ok(successor, `${id} / ${edition}`)
  return featureFor(features, successor.properties.building_id, edition)
}

test('Today Santa Croce 1501 draws only on the campo edge of the dated tile wall', () => {
  const { id, wallId, edge, wallHeight } = campo1501Frontage
  const tile = { x: 35012, y: 23461, z: 16 }
  const features = buildingTile(tile)
  const [start, end] = edge.map(point => MercatorCoordinate.fromLngLat(point))
  const [a, b] = [start, end].map(({ x, y }) => new Vector3((x - origin.x) / scale, (origin.y - y) / scale, 0))
  const tangent = b.clone().sub(a)
  const outward = new Vector3(tangent.y, -tangent.x, 0).normalize()
  const target = featureFor(features, wallId, 7)
  // The CTRN 2843144 survey wall gave way to this wall's own outline. Use the adjoining Today wall as the control.
  const survey = featureFor(features, 'osm-66393180-fbda65609abaa99c', 7)
  const next = featureFor(features, 'osm-20223010-6cee6aed19801351', 7)
  const historical = featureFor(features, wallId, 6)
  assert.equal(target.properties.height, wallHeight)
  assert.equal(historical.properties.appearance_grade, 'D')
  // Today draws one outline for the wall, no longer split by a CTRN survey wall.
  assert.ok(!features.some(feature => feature.properties.building_id === wallId &&
    feature.properties.first === 7 && feature.properties.tier === 'wall' && feature !== target))
  assert.ok(target.geometry.coordinates[0].slice(1).some((point, i) =>
    JSON.stringify([point, target.geometry.coordinates[0][i]]) === JSON.stringify(edge)))

  const scene = new Scene()
  const map = mapWith([next, survey, historical, target], 18)
  map.bounds = new LngLatBounds([12.3274, 45.4402], [12.3282, 45.4408])
  const dispose = attachOrdinaryFacades(map, scene, 'today', origin, scale, periodAppearance)
  const [mesh] = scene.children.filter(mesh => mesh.userData.facadeId === id)
  assert.ok(mesh)
  assert.equal(mesh.material.opacity, 1)

  function colour(u, z, side = 1) {
    const point = a.clone().addScaledVector(tangent, u).addScaledVector(outward, side)
    point.z = z
    const [hit] = new Raycaster(point, outward.clone().multiplyScalar(-side), 0, 1)
      .intersectObject(mesh)
    return hit && new Color().fromBufferAttribute(mesh.geometry.attributes.color, hit.face.a).getHexString()
  }

  assert.equal(colour(.50, 5), 'cfb377')
  assert.equal(colour(.33, 5), '303632')
  assert.equal(colour(.76, 5), '303632')
  assert.equal(colour(.44, 5), 'cfb377')
  assert.equal(colour(.33, 3.8), 'ddd3bb')
  assert.equal(colour(.39, 11.6), '303632')
  assert.equal(colour(.85, 8), '303632')
  for (const [u, z, side] of [[.50, 1, 1], [.5, 15, 1], [1.06, 8, 1], [-.06, 8, 1], [.5, 8, -1]]) {
    assert.equal(colour(u, z, side), undefined)
  }
  dispose()
  assert.equal(scene.children.length, 0)

  map.features = [next, survey, historical]
  const detach = attachOrdinaryFacades(map, scene, 'today', origin, scale, periodAppearance)
  assert.ok(scene.children.every(mesh => mesh.userData.facadeId !== id))
  detach()
  map.features.push(target)
  const historicalOnly = attachOrdinaryFacades(map, scene, '1997', origin, scale, periodAppearance)
  assert.ok(scene.children.every(mesh => mesh.userData.facadeId !== id))
  historicalOnly()

  for (const [era, present, absent] of [['today', [target, next, survey], historical], ['1997', [historical], target]]) {
    const layer = cityStyle(era).layers.find(({ id }) => id === 'city-buildings')
    const filter = createExpression(layer.filter)
    assert.equal(filter.result, 'success')
    for (const { properties } of present) assert.equal(filter.value.evaluate({ zoom: 18 }, { type: 3, properties }), true)
    assert.equal(filter.value.evaluate({ zoom: 18 }, { type: 3, properties: absent.properties }), false)
  }

  for (const [locale, depicted, inferred, date] of [
    ['en', 'B · Depicted', 'C · Inferred', '21 September 2006'],
    ['it', 'B · Raffigurato', 'C · Inferito', '21 settembre 2006'],
  ]) {
    const section = /<details data-santa-croce-campo-1501 open>[\s\S]*?<\/details>/
    const picked = { ...target.properties, facade_id: id }
    const html = featureCard('today', 'ordinary-building', locale, picked).match(section)?.[0]
    assert.ok(html)
    for (const text of [depicted, inferred, date, '331813870/history/2', '762194307/history/5', 'CC BY-SA 4.0']) {
      assert.ok(html.includes(text), text)
    }
    for (const properties of [target.properties, { ...picked, tier: 'roof' },
      { ...next.properties, facade_id: id }]) {
      assert.doesNotMatch(featureCard('today', 'ordinary-building', locale, properties), section)
    }
    assert.doesNotMatch(featureCard('1997', 'ordinary-building', locale, { ...historical.properties, facade_id: id }), section)
  }
})

test('the shipped Fregnan polygon retains the city paint and only the courtyard edge receives concrete backing', () => {
  const tiles = [{ x: 17505, y: 11732, z: 15 }, { x: 35010, y: 23464, z: 16 }]
  const paint = paintFor('today')
  const paint1997 = paintFor('1997')
  const [start, end] = fregnanCourtyard.edge
  const scene = new Scene()
  const map = mapWith([], 13.9)
  const dispose = attachFregnanCourtyard(map, scene, origin, scale)
  const [face] = scene.children
  assert.equal(face.visible, false)
  assert.equal('#' + face.material.color.getHexString(), periodMaterials['prefabricated-reinforced-concrete'].baseColor)
  assert.equal(face.geometry.index.count, 6)
  const vertices = face.geometry.attributes.position
  for (const [corner, point] of [start, end].entries()) {
    const m = MercatorCoordinate.fromLngLat(point, fregnanCourtyard.height)
    const dx = vertices.getX(corner) - (m.x - origin.x) / scale
    const dy = vertices.getY(corner) - (origin.y - m.y) / scale
    assert.ok(Math.abs(Math.hypot(dx, dy) - 0.04) < 0.001)
    assert.ok(Math.abs(vertices.getZ(3 - corner) - m.z / scale) < 0.001)
  }
  for (const tile of tiles) {
    const features = buildingTile(tile)
    // One polygon for 1997 and Today, no longer split by the raised canal range's CTRN wall.
    const walls = features.filter(({ properties: p }) => p.building_id === fregnanWallId && p.tier === 'wall')
    assert.equal(walls.length, 1)
    const hasCourtyardEdge = ({ geometry: { coordinates: [ring] } }) =>
      ring.slice(1).some((point, i) => [ring[i], point].every(([lng, lat], j) =>
        Math.abs(lng - [start, end][j][0]) < 1e-10 && Math.abs(lat - [start, end][j][1]) < 1e-10))
    assert.equal(walls.filter(hasCourtyardEdge).length, 1)
    const zoom = tile.z === 15 ? 15.5 : 17.9
    map.zoom = zoom
    map.emit('zoom')
    assert.equal(face.visible, true)
    for (const { properties } of walls) {
      assert.equal(properties.height, fregnanCourtyard.height)
      assert.equal(paint1997(properties, zoom), wallTone('1997', properties.building_id).colour)
    }
    for (const properties of [
      ...walls.map(wall => wall.properties),
      featureFor(features, fregnanWallId, 7, 'roof').properties,
      featureFor(features, 'osm-20804210-7fffe6c949b2c3d5', 7).properties, // Lot 2
    ]) assert.equal(paint(properties, zoom), wallTone('today', properties.building_id).colour)
  }
  dispose()
  assert.equal(scene.children.length, 0)
})

test('Rialto wall finishes match the close shader, extrusion and bilingual evidence card', () => {
  const features = buildingTile(west)
  const eastLanding = 'osm-1388022190-dc6844bdc5aecf3c'
  const marketBank = 'osm-18041640-ad1ed85fce4e8716'
  for (const [era, edition, reference, samples] of [
    ['1500', 0, 'gallerieaccademia.it/opera/miracolo-della-reliquia', [
      [eastLanding, '#ddd0b3', 'Lime plaster', 'Intonaco a calce'],
      ['osm-4494298920-31d0cd4733efcb23', '#ab6354', 'Regalzier', 'Regalzier'],
    ]],
    ['c1729', 1, 'philamuseum.org/objects/103599', [
      [eastLanding, '#ded7c8', 'Lime plaster', 'Intonaco a calce'],
      [marketBank, '#ba8e6d', 'Lime plaster', 'Intonaco a calce'],
    ]],
    ['today', 7, 'Ponte_di_Rialto_Venice_1.jpg', [
      [eastLanding, '#e1dacb', 'Lime plaster', 'Intonaco a calce'],
      ['osm-4494298920-31d0cd4733efcb23', '#b56a51', 'Lime plaster', 'Intonaco a calce'],
    ]],
  ]) {
    const paint = paintFor(era)
    for (const [id, hex, materialEn, materialIt] of samples) {
      const feature = featureFor(features, id, edition)
      const { properties } = feature
      assert.equal(paint(properties, 15.5), hex, id)
      assert.equal(paint(properties, 17.5), hex, id)

      const scene = new Scene()
      const dispose = attachOrdinaryFacades(mapWith([feature], 17.5), scene, era, origin, scale, periodAppearance)
      assert.equal(scene.children.length, 1, id)
      const attribute = scene.children[0].geometry.attributes.color
      const expected = new Color(hex).toArray().map(Math.fround)
      for (let vertex = 0; vertex < attribute.count; vertex++) {
        assert.deepEqual([attribute.getX(vertex), attribute.getY(vertex), attribute.getZ(vertex)], expected, id)
      }
      dispose()

      const english = featureCard(era, 'ordinary-building', 'en', properties)
      const italian = featureCard(era, 'ordinary-building', 'it', properties)
      assert.ok(english.includes(`${materialEn} · C · Inferred`))
      assert.ok(italian.includes(`${materialIt} · C · Inferito`))
      assert.match(english, /Illustrative finish inferred from frontage types around Rialto/)
      assert.match(italian, /Finitura indicativa dedotta dai tipi di facciata attorno a Rialto/)
      assert.ok(english.includes(`style="background:${hex}"`))
      assert.ok(italian.includes(`style="background:${hex}"`))
      assert.ok(english.includes(reference))
      assert.ok(italian.includes(reference))
      const study = era === 'today' ? 'comune.venezia.it' : materialEn === 'Regalzier' ? 'air.iuav.it' : 'ilprato.com'
      assert.ok(english.includes(study))
      assert.ok(italian.includes(study))
    }
  }
})

test('Today places the photographed windows and trim on the short Rialto edge in the normal scene', () => {
  const house = rialtoTodayFrontage
  const features = buildingTile(west)
  const wall = featureFor(features, house.wallId, 7)
  assert.deepEqual(wall.geometry.coordinates[0].slice(0, 2), [lngLat(2923, 3231), lngLat(3029, 3188)])
  assert.equal(paintFor('today')(wall.properties, 18), '#b56a51')

  const scene = new Scene()
  const map = mapWith(features, 16)
  const release = attachOrdinaryFacades(map, scene, 'today', origin, scale, periodAppearance)
  assert.equal(scene.children.length, 0)
  map.zoom = 18
  map.emit('zoom')
  const face = scene.getObjectByName(house.id)
  assert.ok(face)
  assert.equal(face.userData.facadeId, house.id)
  assert.equal(face.material.opacity, 1)

  const local = ([x, y]) => new Vector3((x / extent - origin.x) / scale, (origin.y - y / extent) / scale, 0)
  const start = local(house.start)
  const along = local(house.end).sub(start)
  const outward = new Vector3(-along.y, along.x, 0).normalize()
  const batch = scene.children.filter(mesh => mesh.geometry.userData.domesticFacades)
  assert.ok(batch.length)
  const spans = batch.flatMap(mesh => wallLayouts(mesh.geometry))
  assert.ok(!spans.some(({ start: a, end: b }) =>
    start.distanceTo(new Vector3(...a)) < .001 && start.clone().add(along).distanceTo(new Vector3(...b)) < .001))

  function swatch(u, belowEaves, side = 1) {
    const from = start.clone().addScaledVector(along, u).addScaledVector(outward, side * 2)
    from.z = house.height - belowEaves
    const [hit] = new Raycaster(from, outward.clone().multiplyScalar(-side)).intersectObject(face)
    return hit && new Color().fromBufferAttribute(face.geometry.attributes.color, hit.face.a).getHexString()
  }
  for (const u of [.257, .713]) {
    assert.equal(swatch(u, 2), '4c473d')
    assert.equal(swatch(u, 5.4), '4c473d')
    assert.equal(swatch(u, 7.5), '4c473d')
    assert.equal(swatch(u - .09, 7.5), '6d7355')
    assert.equal(swatch(u, 10.85), 'e0d6c0')
  }
  assert.equal(swatch(.5, 7.5), 'd6c6a9')
  assert.equal(swatch(.5, .6), 'e0d6c0')
  assert.equal(swatch(.713, 11.35), 'd6c6a9')
  assert.equal(swatch(.716, 11.8), '4c473d')
  assert.equal(swatch(.716, 12.8), '4c473d')
  assert.equal(swatch(.716, 13.2), 'd6c6a9')
  assert.equal(swatch(.257, 11.8), 'd6c6a9')
  for (const [u, below, side] of [[.5, -.2, 1], [.5, house.height + .1, 1], [-.01, 4, 1], [1.01, 4, 1], [.5, 4, -1]]) {
    assert.equal(swatch(u, below, side), undefined)
  }
  map.zoom = 16
  map.emit('zoom')
  assert.equal(scene.children.length, 0)
  release()

  for (const era of evidenceEditionIds.filter(id => id !== 'today')) {
    const release = attachOrdinaryFacades(mapWith(features, 18), scene, era, origin, scale, periodAppearance)
    assert.equal(scene.getObjectByName(house.id), undefined)
    release()
  }
  const roof = featureFor(features, house.wallId, 7, 'roof')
  const releaseRoof = attachOrdinaryFacades(mapWith([roof], 18), scene, 'today', origin, scale, periodAppearance)
  assert.equal(scene.getObjectByName(house.id), undefined)
  releaseRoof()
})

test('the photographed Rialto elevation has bilingual evidence for one surface and edition', () => {
  const { id, wallId } = rialtoTodayFrontage
  const features = buildingTile(west)
  const wall = featureFor(features, wallId, 7).properties
  const roof = featureFor(features, wallId, 7, 'roof').properties
  const hotel = featureFor(features, 'osm-1388022190-95b07b2addc3ff60', 7).properties
  const camerlenghi = featureFor(features, 'osm-19269990-0f41ec2fda59daaa', 7).properties
  const dolfin = featureFor(features, dolfin1913.wallId, 5).properties
  const named = /data-rialto-today-frontage/
  for (const [locale, text] of [
    ['en', ['B · Depicted', 'C · Inferred', 'D · Unresolved', '5 April 2024', '11 December 2024', 'crown of a lower arch', 'the rest of the lower arch', 'uses of individual floors']],
    ['it', ['B · Raffigurato', 'C · Inferito', 'D · Da verificare', '5 aprile 2024', '11 dicembre 2024', 'la sommità di un altro arco', 'il resto dell’arco inferiore', 'usi dei singoli piani']],
  ]) {
    const render = (era, properties) => featureCard(era, 'ordinary-building', locale, properties)
    const pick = { ...wall, facade_id: id }
    const card = render('today', pick)
    assert.match(card, named)
    for (const phrase of [...text, '2847779', 'openstreetmap.org/way/450089509', 'Pont_du_Rialto_vu_depuis_le_grand_canal.jpg', 'Ponte_di_Rialto_Venice_1.jpg']) {
      assert.ok(card.includes(phrase), phrase)
    }
    assert.doesNotMatch(render('today', wall), named)
    for (const properties of [roof, hotel, camerlenghi, dolfin]) {
      assert.doesNotMatch(render('today', { ...properties, facade_id: id }), named)
    }
    for (const era of evidenceEditionIds.filter(id => id !== 'today')) {
      assert.doesNotMatch(render(era, pick), named)
    }
  }
})

test('a real footprint keeps its finish across buffered tile fragments and lower-zoom tiles', () => {
  const id = 'osm-20658890-f098128518a0a95e'
  const tiles = [west, { ...west, y: west.y + 1 }, { x: 17506, y: 11730, z: 15 }]
  const parts = tiles.map(tile => featureFor(buildingTile(tile), id, 0))
  assert.notDeepEqual(parts[0].geometry, parts[1].geometry)
  const paint = paintFor('1500')
  for (const { properties, tile } of parts) {
    assert.equal(periodAppearance('1500', id, properties).colour.value, '#c38b7c')
    assert.equal(paint(properties, tile.z), '#c38b7c')
  }
})

test('the finish trial skips named non-house forms, roofs, outside walls and other editions', () => {
  const features = buildingTile(west)
  const outside = drawnAt(features, 'osm-20223010-34168c03afb53da1', 0)
  const sanBartolomeo = featureFor(features, 'osm-1388006700-23c82af9fe860342', 0)
  const camerlenghi = featureFor(features, 'osm-19269990-0f41ec2fda59daaa', 7)
  const rialtoFerry = featureFor(features, 'osm-1388002230-18500f85a49267fe', 7)
  const eastLanding = 'osm-1388022190-dc6844bdc5aecf3c'
  const roof = featureFor(features, eastLanding, 0, 'roof')
  const ordinary = featureFor(features, eastLanding, 0)

  for (const [era, { properties }] of [
    ['1500', outside], ['1500', sanBartolomeo], ['1500', roof], ['1500', camerlenghi],
    ['today', camerlenghi], ['today', rialtoFerry], ['1846', ordinary], ['1997', ordinary],
  ]) {
    assert.equal(periodAppearance(era, properties.building_id, properties).wall.illustrative, undefined)
    assert.equal(paintFor(era)(properties, 17.5), wallTone(era, properties.building_id).colour)
  }
  for (const [era, feature] of [['1500', sanBartolomeo], ['today', camerlenghi], ['today', rialtoFerry]]) {
    const scene = new Scene()
    const remove = attachOrdinaryFacades(mapWith([feature], 18), scene, era, origin, scale, periodAppearance)
    assert.equal(scene.children.length, 0)
    assert.doesNotMatch(featureCard(era, 'ordinary-building', 'en', feature.properties), /data-appearance-evidence/)
    remove()
  }
  assert.notEqual(paintFor('1500', { grade: 'appearance' })(ordinary.properties, 17.5), '#ddd0b3')
  assert.equal(periodAppearance('1500', 'ponte-di-rialto', ordinary.properties).colour.grade, 'B')
})

test('dated Castello façades use the same inference in the scene, card and grade layer', () => {
  const { x, y } = MercatorCoordinate.fromLngLat([12.344186, 45.437351])
  const tile = { x: Math.floor(x * 2 ** 16), y: Math.floor(y * 2 ** 16), z: 16 }
  const features = buildingTile(tile)
  const id = 'osm-19269990-186390ab3cb28184'
  const house = features.find(({ properties: p }) => p.building_id === id && p.tier === 'wall' && p.first <= 1 && p.last >= 1)
  assert.ok(house)
  // In 1500 a block roof unit stands at the house anchor. Only c. 1729 keeps the dated stock wall.
  const unit = drawnAt(features, id, 0)
  assert.equal(unit.properties.height_source, 'period-city-blocks')
  const map = mapWith(features, 18)
  map.bounds = new LngLatBounds([12.3432, 45.4366], [12.3453, 45.4382])
  const scene = new Scene()
  const early = attachOrdinaryFacades(map, scene, '1500', origin, scale, periodAppearance)
  const draws = () => scene.children.flatMap(mesh => mesh.geometry.userData.domesticFacades.buildings)
  assert.ok(!draws().includes(id))
  early()
  const close = attachOrdinaryFacades(map, scene, 'c1729', origin, scale, periodAppearance)
  assert.ok(draws().includes(id))
  const initial = draws()
  map.emit('webglcontextlost')
  assert.deepEqual(draws(), [])
  map.emit('webglcontextrestored')
  assert.deepEqual(draws(), initial)
  close()

  for (const [locale, grade, source] of [['en', 'C · Inferred', '1740 register'], ['it', 'C · Inferito', 'Catastici del 1740']]) {
    const html = featureCard('c1729', 'ordinary-building', locale, house.properties)
    assert.ok(html.includes(grade) && html.includes(source))
    const early = featureCard('1500', 'ordinary-building', locale, unit.properties)
    assert.doesNotMatch(early, /1740 register|Catastici del 1740/)
    const { value } = typeFacadeFor('1500', unit.properties)
    assert.ok(early.includes(`${facadeTypes.types[value].label[locale]} · C · ${locale === 'it' ? 'Inferito' : 'Inferred'}`), locale)
  }
  const grade = paintFor('c1729', { grade: 'appearance' })
  assert.equal(grade(house.properties, 18), '#c69338')
})

test('the c. 1729 Castello doorway and sills are limited to the Salizada dei Greci edge', () => {
  const features = buildingTile({ x: 35015, y: 23462, z: 16 })
  const id = 'osm-18041640-1fdfa0129a69ae6f'
  const wall = featureFor(features, id, 1)
  const roof = featureFor(features, id, 1, 'roof')
  const neighbour = drawnAt(features, 'osm-20223010-441d38e403698df0', 1)
  const otherRange = featureFor(features, 'osm-20223010-4d073c9cbcd833a1', 1)
  const edge = [[143422956, 96101804], [143423068, 96101856]]
  const grid = ([lng, lat]) => {
    const { x, y } = MercatorCoordinate.fromLngLat([lng, lat])
    return [Math.round(x * extent), Math.round(y * extent)]
  }
  const [ring] = wall.geometry.coordinates
  assert.ok(ring.some((point, i) => i > 0 &&
    JSON.stringify([grid(ring[i - 1]), grid(point)]) === JSON.stringify(edge)))

  const map = mapWith(features, 18)
  map.bounds = new LngLatBounds([12.3449, 45.43545], [12.3459, 45.4361])
  const scene = new Scene()
  const toGrid = ([x, y]) => [
    Math.round((origin.x + x * scale) * extent),
    Math.round((origin.y - y * scale) * extent),
  ]
  for (const era of ['1500', 'c1729', '1846', '1913']) {
    const remove = attachOrdinaryFacades(map, scene, era, origin, scale, periodAppearance)
    const block = scene.children.find(mesh => mesh.geometry.userData.domesticFacades?.batch === 'block')
    const detailed = block ? wallLayouts(block.geometry).filter(({ entrance }) => entrance === 1) : []
    if (era === 'c1729') {
      assert.equal(block.material.customProgramCacheKey(), 'c1729-block-facades')
      assert.ok(block.geometry.userData.domesticFacades.buildings.includes(otherRange.properties.building_id))
      assert.equal(detailed.length, 1)
      assert.deepEqual([toGrid(detailed[0].start), toGrid(detailed[0].end)], edge)
      assert.equal(detailed[0].bays, 4)
      assert.deepEqual(Object.values(block.geometry.userData.frontageFaces), [id, id])
    } else {
      assert.equal(detailed.length, 0, era)
    }
    remove()
  }

  for (const [locale, grade, text] of [
    ['en', 'C · Inferred', /plain doorway and pale window sills/],
    ['it', 'C · Inferito', /ingresso semplice e davanzali chiari/],
  ]) {
    const facadePick = { ...wall.properties, facade_id: id }
    const html = featureCard('c1729', 'ordinary-building', locale, facadePick)
    assert.match(html, text)
    assert.ok(html.includes(grade))
    assert.match(html, /Salizada dei Greci/)
    assert.match(html, /2006629148/)
    assert.match(html, /10\.1017\/chr\.2025\.10014/)
    assert.match(html, /1903\/4127/)
    assert.match(html, /NG127/)
    for (const properties of [wall.properties, { ...roof.properties, facade_id: id },
      neighbour.properties, otherRange.properties]) {
      assert.doesNotMatch(featureCard('c1729', 'ordinary-building', locale, properties), /NG127/)
    }
    for (const era of ['1500', '1846', '1913']) {
      assert.doesNotMatch(featureCard(era, 'ordinary-building', locale, facadePick), /NG127/)
    }
  }
})

test('San Polo’s dated ordinary fronts share the real tile wall, geometry and bilingual card', () => {
  const features = buildingTile({ x: 35012, y: 23461, z: 16 })
  const blockId = 'osm-20223010-43d4ed3fa41ff253'
  const laneId = 'osm-66393180-ac9f027d075e5f18'
  const map = mapWith(features, 18.5)
  map.bounds = new LngLatBounds([12.3276, 45.4386], [12.3293, 45.4398])
  const cases = [
    { edition: '1500', index: 0, id: blockId, other: laneId, batch: 'block', trim: 2,
      detail: { en: /Paired pointed windows/, it: /coppie di finestre a sesto acuto/ },
      source: /miracolo-della-reliquia-della-croce-in-campo-san-lio/ },
    { edition: 'c1729', index: 1, id: laneId, other: blockId, batch: 'historic', trim: 3,
      detail: { en: /Single rectangular windows with pale sills/, it: /finestre rettangolari singole con davanzali chiari/ },
      source: /the-mouth-of-the-grand-canal-looking-west/ },
  ]
  for (const { edition, index, id, other, batch, trim, detail, source } of cases) {
    const { geometry: footprint, properties } = featureFor(features, id, index)
    const scene = new Scene()
    const remove = attachOrdinaryFacades(map, scene, edition, origin, scale, periodAppearance)
    const mesh = scene.children.find(({ geometry }) => geometry.userData.domesticFacades.buildings.includes(id))
    assert.ok(mesh, id)
    assert.equal(mesh.geometry.userData.domesticFacades.batch, batch)
    for (const { geometry } of scene.children) {
      assert.ok(geometry.attributes.facadeTrim.array.every(value => value < 2 || value === trim))
    }
    const { facadeTrim, facadeLayout, position } = mesh.geometry.attributes
    const strips = Array.from({ length: facadeTrim.count / 4 }, (_, i) => i * 4)
      .filter(i => facadeTrim.getX(i) === trim)
    assert.ok(strips.length > 0)
    assert.ok(strips.every(i => [1, 2, 3].every(j => facadeTrim.getX(i + j) === trim)))
    const ring = footprint.coordinates[0].map(coordinate => {
      const p = MercatorCoordinate.fromLngLat(coordinate)
      return [(p.x - origin.x) / scale, (origin.y - p.y) / scale]
    })
    for (const vertex of strips.flatMap(i => [i, i + 1])) {
      assert.ok(ring.some(([x, y]) => Math.hypot(position.getX(vertex) - x, position.getY(vertex) - y) < 0.001))
    }
    if (edition === '1500') {
      assert.ok(strips.some(i => facadeLayout.getZ(i) > 1 && facadeLayout.getX(i) >= 4.1))
      assert.ok(strips.every(i => facadeLayout.getW(i) === 0))
    }
    compile(mesh.material)
    remove()

    for (const [locale, grade] of [['en', /C · Inferred/], ['it', /C · Inferito/]]) {
      const card = featureCard(edition, 'ordinary-building', locale, properties)
      for (const expected of [detail[locale], grade, source]) assert.match(card, expected)
      assert.match(card, /(?:Istrian stone|Pietra d’Istria) · C/)
      assert.doesNotMatch(card, /2356|altana/)
      const alternate = cases.find(candidate => candidate.id === other).edition
      for (const adjacent of [alternate, '1846']) {
        assert.doesNotMatch(featureCard(adjacent, 'ordinary-building', locale, properties), detail[locale])
      }
      for (const changed of [{ tier: 'roof' }, { base: 1 }, { ordinary_review: true }]) {
        assert.doesNotMatch(featureCard(edition, 'ordinary-building', locale, { ...properties, ...changed }), detail[locale])
      }
    }
  }
  const scene = new Scene()
  const remove = attachOrdinaryFacades(map, scene, '1846', origin, scale, periodAppearance)
  for (const { geometry } of scene.children) {
    assert.ok(geometry.attributes.facadeTrim.array.every(trim => trim < 2))
  }
  remove()
})

test('Querena’s house adds one exact canal front only at close range in c. 1863', () => {
  const tile = { x: 35012, y: 23460, z: 16 }
  const features = [...buildingTile(tile), ...buildingTile({ ...tile, x: tile.x - 1 })]
  const house = featureFor(features, cannaregioHouse.id, 3)
  const neighbour = 'osm-20901570-3281602c632f4901'
  const map = mapWith(features, 18)
  map.bounds = new LngLatBounds([12.3260, 45.4424], [12.3275, 45.4431])
  const scene = new Scene()
  const close = attachOrdinaryFacades(map, scene, 'c1863', origin, scale, periodAppearance)
  assert.equal(scene.children.length, 1)
  const { geometry, material } = scene.children[0]
  assert.ok(geometry.userData.domesticFacades.buildings.includes(neighbour))
  const exact = wallLayouts(geometry).filter(wall => wall.entrance === 3)
  assert.equal(exact.length, 1)
  assert.equal(exact[0].bays, 2)
  assert.ok(exact[0].spacing > 5.4 && exact[0].spacing < 5.5)
  const normal = geometry.attributes.normal
  const layout = geometry.attributes.facadeLayout
  for (let i = 0; i < layout.count; i++) {
    if (layout.getW(i) === 3) assert.ok(normal.getY(i) < -0.99)
  }
  for (const [position, coordinate] of [[exact[0].start, cannaregioHouse.start], [exact[0].end, cannaregioHouse.end]]) {
    const projected = MercatorCoordinate.fromLngLat(coordinate)
    assert.ok(Math.abs(position[0] - (projected.x - origin.x) / scale) < 0.001)
    assert.ok(Math.abs(position[1] - (origin.y - projected.y) / scale) < 0.001)
  }
  const shader = { ...ShaderLib.standard, uniforms: {} }
  material.onBeforeCompile(shader)
  assert.match(shader.fragmentShader, /^#define CANNAREGIO_HOUSE\n/)
  assert.equal(shader.uniforms.facadeFade.value, 1)
  map.zoom = 16.5
  map.emit('zoom')
  assert.equal(scene.children.length, 0)
  close()

  map.zoom = 18
  const later = attachOrdinaryFacades(map, scene, 'c1886', origin, scale, periodAppearance)
  assert.equal(scene.children.length, 1)
  assert.ok(scene.children[0].geometry.userData.domesticFacades.buildings.includes(neighbour))
  assert.ok(!scene.children[0].geometry.userData.domesticFacades.buildings.includes(cannaregioHouse.id))
  assert.equal(scene.children[0].material.customProgramCacheKey(), 'ordinary-facades')
  later()

  for (const [locale, grade, colour] of [
    ['en', 'B · Depicted', /The exact wall colour in c. 1863 remains unknown/],
    ['it', 'B · Raffigurato', /Il colore esatto del muro nel 1863 circa resta indeterminato/],
  ]) {
    const html = featureCard('c1863', 'ordinary-building', locale, house.properties)
    assert.ok(html.includes(grade))
    assert.match(html, colour)
    assert.match(html, /Luigi_Querena_Fondaco_dei_Turchi/)
    assert.match(html, /16761169/)
    assert.match(html, /7098/)
    assert.doesNotMatch(featureCard('c1886', 'ordinary-building', locale, house.properties), /Luigi_Querena/)
  }
})

test('a cadastral edge adds only its windows and keeps Castello’s whole-wall audit', () => {
  const tile = { x: 35015, y: 23462, z: 16 }
  const house = featureFor(buildingTile(tile), 'osm-19269730-5c381bc65f115bdc', 5)
  assert.equal(house.properties.height, 5)
  const scene = new Scene()
  const map = mapWith([house], 16.5)
  map.bounds = new LngLatBounds([12.344, 45.4345], [12.345, 45.4354])
  const dispose = attachOrdinaryFacades(map, scene, '1913', origin, scale, periodAppearance)
  assert.equal(map.queries, 0)
  map.zoom = 18
  map.emit('zoom')
  assert.equal(scene.children.length, 1)
  const [edge] = wallLayouts(scene.children[0].geometry)
  assert.equal(scene.children[0].geometry.userData.domesticFacades.edges, 1)
  assert.equal(edge.entrance, 0)
  assert.ok(Math.abs(scene.children[0].geometry.attributes.facadeLayout.getY(0) - 2.4) < 1e-6)
  const grid = [edge.start, edge.end].flatMap(([x, y]) => [
    Math.round((origin.x + x * scale) * extent),
    Math.round((origin.y - y * scale) * extent),
  ])
  assert.deepEqual(grid, [143422480, 96102492, 143422488, 96102564])
  dispose()

  for (const [locale, audit, inferred] of [
    ['en', 'D · Placeholder', 'C · Inferred'],
    ['it', 'D · Segnaposto', 'C · Inferito'],
  ]) {
    const card = featureCard('1913', 'ordinary-building', locale, house.properties)
    assert.ok(card.includes(audit) && card.includes(inferred) && card.includes('4190'))
    assert.match(card, /10\.5281\/zenodo\.16761169/)
    assert.doesNotMatch(featureCard('1913', 'ordinary-building', locale, { ...house.properties, tier: 'roof' }), /4190/)
    assert.doesNotMatch(featureCard('c1729', 'ordinary-building', locale, house.properties), /4190/)
  }
})

test('a matched edge on an unaudited wall keeps the extrusion tone and whole-wall grade and omits trim', () => {
  const properties = { building_id: 'osm-19269730-c484ce7b8d4ff34b', tier: 'wall',
    first: 0, last: 7, height: 5, base: 0, height_source: 'atlas-modern-massing' }
  const house = featureFor(buildingTile({ x: 35013, y: 23462, z: 16 }), properties.building_id, 2)
  const map = mapWith([house], 18)
  map.bounds = new LngLatBounds([12.3367, 45.4347], [12.3377, 45.4356])
  const scene = new Scene()
  const dispose = attachOrdinaryFacades(map, scene, '1846', origin, scale, periodAppearance)
  assert.equal(scene.children.length, 1)
  const { color, facadeTrim } = scene.children[0].geometry.attributes
  assert.deepEqual([...facadeTrim.array], [0, 0, 0, 0])
  const hex = paintFor('1846')(house.properties, 18)
  assert.notEqual(hex, periodAppearance('1846').colour.value)
  const rgb = new Color(hex).toArray().map(Math.fround)
  assert.deepEqual([...color.array], [...rgb, ...rgb, ...rgb, ...rgb])
  dispose()

  for (const [locale, attribute, field] of [['en', 'Appearance', 'Façade type'], ['it', 'Aspetto', 'Tipo di facciata']]) {
    const card = featureCard('1846', 'ordinary-building', locale, properties)
    assert.ok(card.includes('<dt>' + attribute + '</dt><dd><details><summary>D ·'))
    const materials = card.split('data-appearance-evidence>')[1].split('</dl>')[0]
    assert.deepEqual(materials.match(/<dt>[^<]+/g), ['<dt>' + field])
    assert.match(materials, /C · (Inferred|Inferito)/)
    assert.ok(materials.includes('1736'))
  }
})

test('the San Luca lane has one dated, stone-trimmed strip on the shipped wall edge', () => {
  const features = buildingTile({ x: 35013, y: 23462, z: 16 })
  const map = mapWith(features, 18)
  map.bounds = new LngLatBounds([12.3353, 45.4361], [12.3358, 45.43655])
  const extent = 4096 * 2 ** 16
  const tilePoint = (x, y) => new MercatorCoordinate((35013 * 4096 + x) / extent, (23462 * 4096 + y) / extent)
  const expected = [tilePoint(2544, 748), tilePoint(2564, 780)].flatMap(({ x, y }) =>
    [(x - origin.x) / scale, (origin.y - y) / scale, 0])

  for (const [era, layout] of [['1500', 5], ['c1729', 6], ['1846', undefined]]) {
    const scene = new Scene()
    const dispose = attachOrdinaryFacades(map, scene, era, origin, scale, periodAppearance)
    const lane = scene.children.flatMap(({ geometry }) => {
      const { facadeLayout, facadeTrim, position } = geometry.attributes
      return Array.from({ length: facadeLayout.count / 4 }, (_, i) => i * 4)
        .filter(i => facadeLayout.getW(i) >= 5)
        .map(i => ({ layout: facadeLayout.getW(i), trim: facadeTrim.getX(i),
          base: Array.from(position.array.slice(i * 3, i * 3 + 6)) }))
    })
    if (layout) {
      assert.equal(lane.length, 1)
      assert.equal(lane[0].layout, layout)
      assert.equal(lane[0].trim, 1)
      assert.ok(lane[0].base.every((value, i) => Math.abs(value - expected[i]) < 0.0001))
    } else {
      assert.deepEqual(lane, [])
    }
    dispose()
  }
})

test('parcel 2091 illustrates only the west lane face with the shipped adjoining walls', () => {
  const features = buildingTile({ x: 35013, y: 23462, z: 16 })
  const id = 'osm-4492680980-d07a8da04fae4d6d'
  const house = featureFor(features, id, 2)
  const roof = featureFor(features, id, 2, 'roof')
  const today = featureFor(features, id, 7)
  // From 1846 the 1808 parcels replace the opposite and south stock walls across the lane.
  const opposite = featureFor(features, 'epfl1808-6931', 2)
  const north = featureFor(features, 'osm-4514402262-b35e76efb527ef26', 2)
  const east = featureFor(features, 'osm-20223010-aae9f2d4f2aabcbd', 2)
  const south = featureFor(features, 'epfl1808-6929', 2)
  const grid = ({ x, y }) => [Math.round(x * extent), Math.round(y * extent)]
  const ring = house.geometry.coordinates[0].map(point => grid(MercatorCoordinate.fromLngLat(point)))
  const westEdge = [[143417116, 96100804], [143417144, 96100764]]
  const westIndex = ring.findIndex(([x, y]) => x === westEdge[0][0] && y === westEdge[0][1])
  assert.equal(ring.length, 8)
  assert.ok(westIndex >= 0)
  assert.deepEqual(ring.slice(westIndex, westIndex + 2), westEdge)
  // Today draws the same outline, which no CTRN survey wall cuts any more.
  assert.deepEqual(today.geometry, house.geometry)
  // Keep every shipped neighbour's footprint and remove only its eligibility to draw a strip.
  const adjacent = features.filter(feature => feature !== house && feature !== today)
    .map(feature => ({ ...feature, properties: { ...feature.properties, height_source: undefined } }))
  const ordinary = { ...house, properties: { ...house.properties, building_id: 'osm-18041640-2f1fffadaaeb99ca' } }

  function render(era, features) {
    const map = mapWith(features, 18)
    map.bounds = new LngLatBounds([12.3371, 45.4364], [12.3377, 45.4368])
    const scene = new Scene()
    const dispose = attachOrdinaryFacades(map, scene, era, origin, scale, periodAppearance)
    const edges = scene.children.flatMap(({ geometry }) => wallLayouts(geometry).map(edge => ({
      entrance: edge.entrance,
      endpoints: [edge.start, edge.end].map(([x, y]) => grid({ x: origin.x + x * scale, y: origin.y - y * scale })),
    })))
    dispose()
    return edges
  }

  for (const era of ['1846', 'c1863', 'c1886', '1913', '1997']) {
    assert.deepEqual(render(era, [ordinary, ...adjacent]), [], era)
    // In 1997 the kept wall takes the agreeing pipeline grade in its own run.
    const eraHouse = era === '1997' ? featureFor(features, id, 6) : house
    const edges = render(era, [eraHouse, ...adjacent])
    assert.deepEqual(edges.map(edge => edge.endpoints), [westEdge], era)
    assert.equal(edges[0].entrance, 0)
    assert.ok(!domesticIdsFor(era).includes(id))
    assert.deepEqual(domesticFacadeFor(era, eraHouse.properties)?.parcelEdges, [[124, '2091', ...westEdge.flat()]])
    for (const [locale, grade, description] of [
      ['en', 'C · Inferred', /illustrative windows only along this lane face/],
      ['it', 'C · Inferito', /finestre indicative soltanto sul fronte lungo la calle/],
    ]) {
      const card = featureCard(era, 'ordinary-building', locale, eraHouse.properties)
      assert.match(card, /2091.*Ramo Calle de Mezo/s)
      assert.match(card, description)
      assert.match(card, /ASVE_MA_003229/)
      assert.ok(card.includes(grade))
      if (era === '1997') {
        assert.match(card, /Historic domestic frontage|Fronte residenziale storico/)
        assert.match(card, /AIMA.*1996/s)
        assert.match(card, /1999 CIRCE preview|anteprima CIRCE dell’agosto 1999/)
        assert.match(card, /September 1997|settembre 1997/)
      }
      for (const other of [roof, opposite, north, east, south])
        assert.doesNotMatch(featureCard(era, 'ordinary-building', locale, other.properties), /Ramo Calle de Mezo/)
    }
  }

  // Removing the opposing wall opens only the west edge under the generic rule.
  const withoutOpposite = adjacent.filter(({ properties }) => properties.building_id !== opposite.properties.building_id)
  assert.deepEqual(render('1846', [ordinary, ...withoutOpposite]).map(edge => edge.endpoints), [westEdge])
  // Shifting the opposing wall about 0.67 m toward the house blocks the 0.55 m samples.
  const closer = { ...opposite, geometry: { ...opposite.geometry, coordinates: opposite.geometry.coordinates.map(
    ring => ring.map(point => {
      const { x, y } = MercatorCoordinate.fromLngLat(point)
      return new MercatorCoordinate(x + 5 / extent, y + 4 / extent).toLngLat().toArray()
    }),
  ) } }
  assert.deepEqual(render('1846', [house, closer, ...withoutOpposite]), [])
  for (const [era, wall] of [['1500', house], ['c1729', house], ['today', today]]) {
    assert.deepEqual(render(era, [wall, ...adjacent]), [])
    for (const locale of ['en', 'it'])
      assert.doesNotMatch(featureCard(era, 'ordinary-building', locale, wall.properties), /Ramo Calle de Mezo/)
  }
})
