import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3 } from 'three'
import { finishLandmarkMesh } from '../src/engraving.js'
import north from '../research/data/early-north.json' with { type: 'json' }
import { earlyAltinumLandmarks } from '../src/early-reconstruction.js'
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'
import { earlyStyle } from '../src/early-style.js'
import { appearanceFieldsFor, appearanceFor } from '../src/period-materials.js'
import { anchorCoordinate, readControls, traceGeometry } from '../scripts/altinum-registration.mjs'

function visibleFeature(id, era) {
  const feature = earlySiteFeatures(era).features.find(({ properties }) => properties.id === id)
  assert.ok(feature, id + ' must appear in ' + era)
  return feature
}

function assertLocator(feature, [lon, lat], radius) {
  const { properties, geometry } = feature
  assert.equal(properties.kind, 'block', properties.id)
  assert.equal(properties.height, 0, properties.id)
  assert.equal(properties.grades.footprint, 'D', properties.id)
  assert.equal(properties.grades.height, 'D', properties.id)
  assert.equal(geometry.type, 'Polygon', properties.id)
  assert.equal(geometry.coordinates.length, 1, properties.id)
  const [ring] = geometry.coordinates
  assert.equal(ring.length, 9, properties.id)
  assert.deepEqual(ring.at(-1), ring[0], properties.id)
  for (const [x, y] of ring.slice(0, -1)) {
    const east = (x - lon) * 111319.5 * Math.cos(lat * Math.PI / 180)
    const north = (y - lat) * 111132
    assert.ok(Math.abs(Math.hypot(east, north) - radius) < 0.1, properties.id)
  }
}

// The stored outline is the traced pixel outline carried through the sheet's fitted transform.
function assertTraced(feature) {
  const { coordinates } = traceGeometry(readControls(), feature.properties.id)
  const stored = feature.geometry.type === 'Polygon' ? [feature.geometry.coordinates] : feature.geometry.coordinates
  assert.equal(stored.length, coordinates.length, feature.properties.id)
  stored.flat(2).forEach(([lon, lat], i) => {
    const [x, y] = coordinates.flat(2)[i]
    assert.ok(Math.abs(lon - x) < 1e-6 && Math.abs(lat - y) < 1e-6, feature.properties.id)
  })
}

test('the northern packet traces the Roman monuments from the registered plans in 421 and c. 540', () => {
  const traced = ['altinum-city-wall', 'altinum-forum', 'altinum-theatre', 'altinum-odeon',
    'altinum-amphitheatre', 'altinum-canal-alignment']
  const altinum = north.features.filter(({ properties }) => properties.site === 'altinum')
  assert.equal(altinum.length, traced.length + 5)
  assert.equal(altinum.filter(({ properties }) => properties.height > 0).length, 1)
  for (const id of [...traced, 'altinum-harbour-gate']) {
    const feature = visibleFeature(id, '421')
    assert.deepEqual(feature.properties.eras, ['421', 'c540'], id)
    assert.equal(feature.properties.kind, 'block', id)
    assert.equal(feature.properties.height, 0, id)
    if (traced.includes(id)) assertTraced(feature)
  }
  const { properties, sources } = earlySiteRecord('altinum-odeon', '421')
  assert.match(properties.label.en, /possible odeon/i)
  assert.match(properties.label.it, /possibile odeon/i)
  assert.ok(properties.sourceIds.includes('altinum-aerial-plan'))
  assert.equal(sources['altinum-aerial-plan'].url, 'https://doi.org/10.30687/978-88-6969-284-0')
  assert.ok(earlySiteRecord('altinum-harbour-gate', '421').properties.sourceIds.includes('altca3d-2023'))
  assert.equal(sources['altca3d-2023'].licenseUrl, 'https://creativecommons.org/licenses/by/4.0/')
})

test('the harbour gate follows the excavated tower and court dimensions at the plan’s gate mark', () => {
  const { geometry } = visibleFeature('altinum-harbour-gate', '421')
  const [ring] = geometry.coordinates
  const [lon0, lat0] = ring[0]
  const local = ring.map(([lon, lat]) => [(lon - lon0) * 111319.5 * Math.cos(lat0 * Math.PI / 180), (lat - lat0) * 111132])
  const side = (a, b) => Math.hypot(local[b][0] - local[a][0], local[b][1] - local[a][1])
  assert.ok(Math.abs(side(0, 1) - 23.8) < 0.1)
  assert.ok(Math.abs(side(1, 2) - 7.4) < 0.1)
  assert.ok(Math.abs(side(4, 5) - 9) < 0.1)
  // The northern front's midpoint is the gate mark carried through the aerial plan's registration.
  const [lon, lat] = anchorCoordinate(readControls(), 'altinum-harbour-gate')
  assert.ok(Math.abs((ring[0][0] + ring[1][0]) / 2 - lon) < 2e-6 && Math.abs((ring[0][1] + ring[1][1]) / 2 - lat) < 2e-6)
})

test('the episcopal hall is a volume only in c. 540', () => {
  const centre = [12.39982, 45.54632]
  const first = visibleFeature('altinum-episcopal-church-site', '421')
  assert.equal(first.properties.height, 0)
  assert.equal(first.properties.grades.footprint, 'C')
  assert.deepEqual(first.properties.eras, ['421'])
  const hall = visibleFeature('altinum-episcopal-church', 'c540')
  assert.equal(hall.properties.height, 7)
  assert.equal(hall.properties.grades.footprint, 'C')
  assert.deepEqual(hall.properties.eras, ['c540'])
  assert.deepEqual(first.geometry.coordinates[0], hall.geometry.coordinates[0])
  const [west, , east] = hall.geometry.coordinates[0].slice(1)
  assert.ok(Math.abs((west[0] + east[0]) / 2 - centre[0]) < 1e-6 && Math.abs((west[1] + east[1]) / 2 - centre[1]) < 1e-6)
  const former = visibleFeature('altinum-episcopal-spoliation', 'c700')
  assert.deepEqual(former.geometry, hall.geometry)
  assert.deepEqual(former.properties.eras, ['c700'])
  for (const { properties: p } of [first, hall, former]) {
    assert.ok(p.sourceIds.includes('altinum-late-church'))
    assert.ok(p.sourceIds.includes('altinum-hall-interview'))
    assert.equal(p.grades.date, 'C')
    assert.equal(p.grades.appearance, 'C')
  }
  for (const { properties: p } of [first, hall]) {
    for (const text of Object.values(p.note)) assert.match(text, /30 × 20 m.*32 × 20 m/)
    assert.match(p.note.en, /trachyte/)
    assert.match(p.note.it, /trachite/)
  }
  assert.match(former.properties.note.en, /foundations at the end.*separate events/)
  assert.match(former.properties.note.it, /fondazioni alla fine.*interventi distinti/)
})

test('the 421 episcopal foundation is a schematic trachyte band around unfilled ground', () => {
  const id = 'altinum-episcopal-church-site'
  const { geometry, properties } = visibleFeature(id, '421')
  assert.equal(geometry.coordinates.length, 2)
  const [outer, inner] = geometry.coordinates
  assert.deepEqual(inner.at(-1), inner[0])
  const extent = (ring, axis) => [Math.min(...ring.map(point => point[axis])), Math.max(...ring.map(point => point[axis]))]
  for (const [axis, metres] of [[0, 111319.5 * Math.cos(45.54632 * Math.PI / 180)], [1, 111132]]) {
    const [low, high] = extent(outer, axis)
    const [innerLow, innerHigh] = extent(inner, axis)
    for (const width of [(innerLow - low) * metres, (high - innerHigh) * metres]) assert.ok(Math.abs(width - 2) < 0.1)
  }
  assert.match(properties.note.en, /exposed them at the southwest corner.*inferred.*2 m width is graphic, not the thickness/)
  assert.match(properties.note.it, /all’angolo sud-occidentale.*dedotto.*larghezza di 2 m è grafica e non lo spessore/)

  assert.deepEqual(appearanceFieldsFor('421', id), ['surface'])
  const { surface } = appearanceFor('421', id)
  assert.equal(surface.value, 'reused-trachyte-paving')
  assert.equal(surface.grade, 'C')
  assert.deepEqual(surface.sourceIds, ['altinum-late-church'])
  const drawn = earlyStyle('421').sources['early-sites'].data.features.find(feature => feature.properties.id === id)
  assert.equal(drawn.properties.surfaceColour, 'rgba(100, 95, 89, 0.16)')
  for (const era of ['c540', 'c700']) assert.deepEqual(appearanceFieldsFor(era, id), [], era)
})

test('the inferred episcopal gable fits the c. 540 hall and appears only in that edition', () => {
  for (const era of ['421', 'c700', 'c840', 'c1200', 'c1346']) {
    assert.deepEqual(earlyAltinumLandmarks(earlySiteFeatures(era).features), [])
  }
  const { properties, sources } = earlySiteRecord('altinum-episcopal-church', 'c540')
  assert.equal(properties.grades.roof, 'C')
  assert.ok(properties.sourceIds.includes('aquileia-early-halls'))
  assert.ok(properties.sourceIds.includes('aquileia-timber-roof'))
  assert.equal(sources['porec-exterior-gable'].licenseUrl, 'https://creativecommons.org/licenses/by/4.0/')
  const [gable] = earlyAltinumLandmarks(earlySiteFeatures('c540').features)
  assert.equal(gable.id, properties.id)
  assert.equal(gable.bearing, 90)
  assert.ok(Math.abs(gable.coordinate[0] - 12.39982) < 1e-8)
  assert.ok(Math.abs(gable.coordinate[1] - 45.54632) < 1e-8)
  for (const overview of [true, false]) {
    const model = gable.build(overview)
    const bounds = new Box3().setFromObject(model)
    assert.ok(Math.abs(bounds.max.x - bounds.min.x - 20) < 0.1)
    assert.ok(Math.abs(bounds.max.y - bounds.min.y - 30) < 0.1)
    assert.ok(Math.abs(bounds.min.z) < 1e-6)
    assert.equal(bounds.max.z, 10)
    const parts = Object.fromEntries(model.children.map(mesh => [mesh.material.name, mesh]))
    const foundation = new Box3().setFromObject(parts['landmark-foundation'])
    assert.ok(Math.abs(foundation.max.x - foundation.min.x - 4) < 1e-6)
    assert.ok(Math.abs(foundation.max.y - foundation.min.y - 4) < 1e-6)
    assert.ok(Math.abs(foundation.max.z - 0.45) < 1e-6)
    assert.ok(Math.abs(foundation.max.x - bounds.max.x) < 1e-6)
    assert.ok(Math.abs(foundation.min.y - bounds.min.y) < 1e-6)
    const roof = parts['landmark-roof']
    const roofBounds = new Box3().setFromObject(roof)
    assert.equal(roofBounds.min.z, 7)
    const normals = roof.geometry.getAttribute('normal')
    assert.ok(Array.from({ length: normals.count }, (_, i) => normals.getZ(i)).every(z => z > 0))
    for (const [name, swatch] of [['foundation', '645f59'], ['wall', '8b8277'], ['roof', 'a86b50']]) {
      const mesh = parts['landmark-' + name]
      finishLandmarkMesh(mesh, 'c540', gable.id, undefined)
      assert.equal(mesh.material.color.getHexString(), swatch)
    }
  }
})

test('the north packet uses generalized locations for Campo Rialto and Sparesera', () => {
  assert.equal(north.sources['gna-excavations'], undefined)
  const campo = visibleFeature('altinum-campo-rialto-late', 'c540')
  assertTraced(campo)
  assert.equal(campo.properties.grades.footprint, 'C')
  assert.deepEqual(campo.properties.eras, ['c540'])
  const strip = visibleFeature('lio-piccolo-timber-building', '421')
  const walls = visibleFeature('lio-piccolo-brick-courtyard', 'c540')
  assert.deepEqual(strip.properties.eras, ['421'])
  assert.deepEqual(walls.properties.eras, ['c540'])
  assert.equal(walls.geometry.type, 'MultiPolygon')
  assert.equal(walls.geometry.coordinates.length, 2)
  const vertices = [...strip.geometry.coordinates.flat(), ...walls.geometry.coordinates.flat(2)]
  assert.ok(vertices.every(([lon, lat]) =>
    Math.abs(lon - 12.4830) < 0.0002 && Math.abs(lat - 45.4935) < 0.0002))
})

test('the c. 540 palisade marker names the uncertainty in both languages', () => {
  const first = visibleFeature('san-francesco-north-bank-palisades', '421')
  const late = visibleFeature('san-francesco-north-bank-palisades-uncertain', 'c540')
  assertLocator(first, [12.4172, 45.4738], 14)
  assert.deepEqual(first.geometry, late.geometry)
  assert.deepEqual(first.properties.eras, ['421'])
  assert.deepEqual(late.properties.eras, ['c540'])
  assert.equal(late.properties.grades.date, 'C')
  assert.match(late.properties.label.en, /uncertain/i)
  assert.match(late.properties.label.it, /incerta/i)
})

test('the Torcello outlines link to their respective ODbL geometry sources', () => {
  for (const [id, way] of [
    ['torcello-cathedral-orseolo', 132937433],
    ['torcello-campanile', 176657543],
    ['torcello-santa-fosca', 175718783],
  ]) {
    const { properties, sources } = earlySiteRecord(id, 'c1200')
    assert.deepEqual(properties.eras, ['c1200', 'c1346'])
    const source = properties.sourceIds.map(key => sources[key])
      .find(source => source.url === 'https://www.openstreetmap.org/way/' + way)
    assert.ok(source, id)
    assert.match(source.rights, /© OpenStreetMap contributors/)
    assert.equal(source.licenseUrl, 'https://opendatacommons.org/licenses/odbl/1-0/')
  }
})
