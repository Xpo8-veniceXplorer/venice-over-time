import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import maplibregl from 'maplibre-gl'
import Pbf from 'pbf'
import { balbiEvidenceFor, balbiId, balbiSurfaces, balbiWallId } from '../src/balbi-evidence.js'
import { balbiFront, balbiFrontageFor } from '../src/balbi-frontage.js'
import { coverageRows, evidenceSources, featureEvidence } from '../src/city-evidence.js'
import { finishLandmarkMesh } from '../src/engraving.js'
import { editions, places } from '../src/catalog.js'
import { featureCard, reviewPanel } from '../src/review-reader.js'
import { readState } from '../src/state.js'
import { mandatoryAuditIds } from '../scripts/evidence-audit.mjs'

test('Balbi appearance and evidence match one frontage and one edition', () => {
  const definition = balbiFrontageFor('c1729')
  assert.equal(definition.id, balbiId)
  assert.ok(definition.pickable)
  assert.deepEqual(featureEvidence('c1729', balbiId), featureEvidence('c1729', balbiWallId))
  assert.equal(featureEvidence('c1729', balbiId).area, 'dorsoduro')
  for (const era of ['1500', '1846', 'c1863', 'c1886', '1913', '1997', 'today']) {
    assert.equal(balbiFrontageFor(era), undefined)
    assert.equal(balbiEvidenceFor(era, balbiWallId), undefined)
    assert.equal(featureEvidence(era, balbiId), undefined)
  }
  assert.equal(balbiEvidenceFor('c1729', 'osm-adjacent-wall'), undefined)
})

test('the canal body stays inside the mapped side edges behind its front', () => {
  const tile = new VectorTile(new Pbf(readFileSync(new URL('../public/city/tiles/16/35012/23462.pbf', import.meta.url))))
  const layer = tile.layers.buildings
  const wall = Array.from({ length: layer.length }, (_, index) => layer.feature(index))
    .find(feature => feature.properties.tier === 'wall' && feature.properties.building_id === balbiWallId &&
      feature.properties.first <= 1 && feature.properties.last >= 1)
  const [ring] = wall.toGeoJSON(35012, 23462, 16).geometry.coordinates
  assert.deepEqual([ring[3], ring[2]], balbiFront)

  const { MercatorCoordinate } = maplibregl
  const anchor = MercatorCoordinate.fromLngLat(balbiFront[0])
  const scale = anchor.meterInMercatorCoordinateUnits()
  const local = ring.map(point => {
    const m = MercatorCoordinate.fromLngLat(point)
    return [(m.x - anchor.x) / scale, (anchor.y - m.y) / scale]
  })
  const [dx, dy] = local[2]
  const width = Math.hypot(dx, dy)
  const outside = ([ax, ay], [bx, by], x, y) => (bx - ax) * (y - ay) - (by - ay) * (x - ax)
  const [mesh] = balbiFrontageFor('c1729').build().children
  const positions = mesh.geometry.getAttribute('position').array
  for (let i = 0; i < positions.length; i += 3) {
    const [x, y] = positions.slice(i, i + 2)
    const depth = (dx * y - dy * x) / width
    if (depth < .1) continue
    assert.ok(outside(local[4], local[5], x, y) <= .03, 'mesh crosses the Rio-side edge')
    assert.ok(outside(local[1], local[2], x, y) <= .03, 'mesh crosses the Rialto-side edge')
  }
  mesh.material.dispose()
  mesh.geometry.dispose()
})

test('the custom layer retains the authored surface colours in normal 3D', () => {
  const [mesh] = balbiFrontageFor('c1729').build().children
  const colours = mesh.geometry.getAttribute('color')
  assert.ok(colours.count > 0)
  const authored = Array.from(colours.array)
  const palette = new Set()
  for (let i = 0; i < authored.length; i += 3) palette.add(authored.slice(i, i + 3).join(','))
  assert.equal(palette.size, 6)
  finishLandmarkMesh(mesh, 'c1729', balbiId)
  assert.deepEqual(Array.from(mesh.geometry.getAttribute('color').array), authored)
  assert.equal(mesh.material.color.getHex(), 0xffffff)
  assert.equal(mesh.material.vertexColors, true)
  mesh.material.dispose()
  mesh.geometry.dispose()
})

test('the canal face and supporting wall give the localized grades and sources', () => {
  const record = featureEvidence('c1729', balbiId)
  for (const locale of ['en', 'it']) {
    const card = featureCard('c1729', balbiId, locale, { id: balbiId })
    const section = card.split('<details data-appearance-evidence>')[1]
    assert.ok(section)
    for (const { grade, label, sourceIds, note } of balbiSurfaces) {
      const row = section.split(`<dt>${label[locale]}</dt>`)[1].split('</dd>')[0]
      assert.ok(row.includes(`<summary>${grade} · `))
      assert.ok(row.includes(note[locale]))
      for (const id of sourceIds) assert.ok(row.includes(evidenceSources[id].url))
    }
    assert.ok(card.includes(record.form[locale]))
    assert.ok(card.includes('11922'))
    assert.ok(card.includes(evidenceSources['balbi-catastici-1740'].url))
    const proxy = { building_id: balbiWallId, tier: 'wall', height: 5, height_grade: 'D' }
    const proxyCard = featureCard('c1729', 'ordinary-building', locale, proxy)
    assert.ok(proxyCard.includes(record.form[locale]))
    const height = proxyCard.split(locale === 'en' ? '<dt>Height</dt>' : '<dt>Altezza</dt>')[1]
    assert.match(height, /^<dd><details><summary>C · /)
    assert.ok(!featureCard('1846', 'ordinary-building', locale, proxy).includes(record.form[locale]))
  }
})

test('Balbi enters only the Dorsoduro c. 1729 coverage and mandatory draw', () => {
  const record = featureEvidence('c1729', balbiId)
  const draw = JSON.parse(readFileSync(new URL('../public/reviews/building-draws.json', import.meta.url)))
  for (const { eraId, areaId, featureIds, sourceIds } of coverageRows) {
    const active = eraId === 'c1729' && areaId === 'dorsoduro'
    assert.equal(featureIds.includes(balbiId), active)
    assert.equal(mandatoryAuditIds(eraId, areaId).includes(balbiId), active)
    if (active) {
      assert.ok(record.sourceIds.every(id => sourceIds.includes(id)))
      const packet = draw.packets.find(p => p.eraId === eraId && p.area === areaId)
      assert.ok(packet.mandatory.includes(balbiId))
      assert.ok(!packet.ordinary.some(([id]) => id === balbiWallId))
    }
    for (const sourceId of record.sourceIds.filter(id => id.startsWith('balbi-'))) {
      assert.equal(sourceIds.includes(sourceId), active)
    }
  }
})

test('Dorsoduro coverage links to the localized c. 1729 frontage and legacy wall inspector', () => {
  for (const locale of ['en', 'it']) {
    const eras = editions(locale)
    const place = places.find(place => place.id === 'ponte-dell-accademia')
    for (const eraId of ['1500', 'c1729', '1846']) {
      const era = eras.find(era => era.id === eraId)
      const html = reviewPanel(era, place, places, '', locale)
      const district = html.split('<h4>Dorsoduro</h4>')[1].split('</section>')[0]
      const links = [...district.matchAll(/href="([^"]*cam=[^"]+)"/g)]
      assert.equal(links.length, eraId === 'c1729' ? 2 : 0)
      for (const [index, [, href]] of links.entries()) {
        const url = new URL(href.replaceAll('&amp;', '&'), 'https://example.org')
        assert.equal(url.pathname, locale === 'it' ? '/it/' : '/')
        const state = readState(url.search, eras, places)
        assert.equal(state.era, 'c1729')
        assert.equal(state.view, '3d')
        assert.deepEqual(state.camera, { center: [12.32712, 45.43494], zoom: 18, pitch: 60, bearing: 349 })
        assert.equal(state.inspection, index ? 'appearance' : '')
        assert.equal(state.building, index ? balbiWallId : '')
      }
    }
  }
})
