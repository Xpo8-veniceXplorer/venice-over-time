import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { auditEarlyPolygons } from '../scripts/audit-early-polygons.mjs'
import { earlyCoverageRows, earlyPlaces } from '../src/early-editions.js'
import { earlyLandscape } from '../src/early-landscape.js'
import { reader } from '../src/template.js'
import { editions, nearestObservation, placeForEra } from '../src/catalog.js'
import { earlyLandscapeCard, earlyStory } from '../src/early-reader.js'
import { sanNicoloId } from '../src/early-san-nicolo.js'
import { earlySiteFeatures } from '../src/early-sites.js'

const edge = 'lido-mainland-edge'
const eras = ['421', 'c540', 'c700', 'c840', 'c1000']
const audit = auditEarlyPolygons()
const edgeTerrain = eraId => audit.editions.find(edition => edition.eraId === eraId).terrain
  .filter(record => record.areaIds.includes(edge))

test('the Lido terrain card calls the Adriatic open sea in each early edition', () => {
  for (const eraId of eras) {
    for (const [locale, sea, channel] of [['en', 'Open sea', 'Channel'], ['it', 'Mare aperto', 'Canale']]) {
      const card = earlyLandscapeCard(`${eraId}-adriatic-1`, { id: eraId, label: eraId }, { water: 'working' }, locale)
      assert.ok(card.includes(`<p>${sea}</p>`), `${eraId} ${locale}`)
      assert.ok(!card.includes(`<p>${channel}</p>`), `${eraId} ${locale}`)
    }
  }
})

test('Lido terrain has no roof grade and the San Nicolò opening is labelled schematic', () => {
  for (const eraId of eras) {
    const features = new Map(earlyLandscape(eraId).features.map(feature => [feature.id, feature.properties]))
    const ids = edgeTerrain(eraId).map(record => record.id)
    // Before 900 each terrain zone is one record.
    assert.ok(ids.length >= 10)
    for (const id of ids) assert.equal(features.get(id).grades.roof, 'N', id)
    assert.deepEqual(features.get(`${eraId}-san-nicolo-inlet-1`).label,
      { en: 'Schematic San Nicolò inlet', it: 'Bocca schematica di San Nicolò' })
  }
})

test('each Lido row states the number and area of its water-sensitive cells', () => {
  const count = { en: { 2: 'Two', 3: 'Three' }, it: { 2: 'Due', 3: 'Tre' } }
  for (const eraId of eras) {
    const sensitive = edgeTerrain(eraId).filter(record => record.sensitive)
    const km2 = sensitive.reduce((sum, record) => sum + record.polygons.reduce((m2, part) => m2 + part.areaM2, 0), 0) / 1e6
    const [limit, accuracy] = earlyCoverageRows.find(row => row.eraId === eraId && row.areaId === edge).gaps
    assert.ok(limit.en.startsWith(count.en[sensitive.length]) || limit.en.includes(` ${count.en[sensitive.length]} `), eraId)
    assert.ok(limit.en.includes(`about ${km2.toFixed(1)} km²`), eraId)
    assert.ok(limit.it.includes(count.it[sensitive.length]) && limit.it.includes(`circa ${km2.toFixed(1).replace('.', ',')} km²`), eraId)
    assert.equal(accuracy.en, editions('en').find(era => era.id === eraId).accuracy)
  }
})

test('the c. 840 Fusina card keeps the radiocarbon date and links each published reading', () => {
  const fusina = earlyPlaces.find(place => place.id === 'early-fusina').observations.find(entry => entry.year === 840)
  assert.ok(!/landing/i.test(fusina.title.en + fusina.text.en))
  assert.ok(fusina.text.en.includes('radiocarbon-dated to the eighth century') && fusina.text.en.includes('intended, after the Brenta mouth was diverted there after 1400, to supply'))
  assert.ok(fusina.text.it.includes('datata al radiocarbonio') && fusina.text.it.includes('dopo il 1400'))
  const urls = [fusina.url, 'https://www.archeosub.it/aiasub/anzio.htm', 'https://www.archeosub.it/articoli/laguna/lgnparco.htm']
  const row = earlyCoverageRows.find(entry => entry.eraId === 'c840' && entry.areaId === edge).citations.map(({ url }) => url)
  for (const locale of ['en', 'it']) {
    const era = editions(locale).find(entry => entry.id === 'c840')
    const place = placeForEra(era, 'early-fusina', locale)
    const card = earlyStory(era, place, nearestObservation(place, era.year), { reading: 'forlati', water: 'working' }, locale, '/')
    assert.ok(card.includes(`<span>${locale === 'it' ? 'VIII secolo' : 'Eighth century'}</span>`) && !card.includes('<span>840</span>'), locale)
    const index = reader(locale)
    for (const url of urls) {
      assert.ok(card.includes(`href="${url}"`), `${locale} ${url}`)
      assert.ok(index.includes(`href="${url}"`), `static ${locale} ${url}`)
      assert.ok(row.includes(url), url)
    }
  }
})

test('the c. 700 Lido note publishes the seventh-century emergence as an attributed alternative', () => {
  const { gaps: [limit], citations } = earlyCoverageRows.find(row => row.eraId === 'c700' && row.areaId === edge)
  assert.ok(limit.en.includes('Favero and Serandrei Barbero propose') && limit.it.includes('Favero e Serandrei Barbero ipotizzano'))
  assert.ok(citations.some(({ url, title }) => url === 'https://caiscuola.cai.it/wp-content/uploads/2022/08/favero.pdf' && title.en.includes('p. 100')))
})

function includesPoint({ coordinates }, [x, y]) {
  const inside = ring => ring.slice(1).reduce((crosses, [x2, y2], index) => {
    const [x1, y1] = ring[index]
    return (y1 > y) !== (y2 > y) && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1 ? !crosses : crosses
  }, false)
  return inside(coordinates[0]) && !coordinates.slice(1).some(inside)
}

// Area-weighted centroid of a closed ring.
function centroid(ring) {
  let area = 0, x = 0, y = 0
  for (const [index, [x2, y2]] of ring.slice(1).entries()) {
    const [x1, y1] = ring[index]
    const cross = x1 * y2 - x2 * y1
    area += cross
    x += (x1 + x2) * cross
    y += (y1 + y2) * cross
  }
  return [x / (3 * area), y / (3 * area)]
}

test('the San Nicolò precinct and basilica stand on the Lido at every water level in c. 1200 and c. 1346', () => {
  for (const eraId of ['c1200', 'c1346']) {
    const sites = earlySiteFeatures(eraId).features
    for (const id of ['medieval-lido-san-nicolo-precinct', sanNicoloId]) {
      const ring = sites.find(({ properties }) => properties.id === id).geometry.coordinates[0]
      for (const water of ['low', 'working', 'high']) {
        const cells = earlyLandscape(eraId, water).features
        for (const point of [centroid(ring), ...ring]) {
          const under = cells.filter(({ geometry }) => includesPoint(geometry, point))
          assert.equal(under.length, 1, `${eraId} ${water} ${id} ${point}`)
          assert.equal(under[0].properties.classification, 'land', `${eraId} ${water} ${id} ${point} ${under[0].id}`)
        }
      }
    }
    const shore = earlyLandscape(eraId).features.find(({ properties }) => properties.zone === 'san-nicolo-shore')
    assert.deepEqual(shore.properties.grades,
      { position: 'C', footprint: 'D', height: 'D', roof: 'N', appearance: 'D', date: 'C' })
    assert.ok(shore.properties.note.en.includes('1202') && shore.properties.note.it.includes('1202'))
    // The shore joins the barrier: the noded cells share boundary vertices, so it is no islet.
    const barrier = earlyLandscape(eraId).features.find(({ properties }) => properties.id === `${eraId}-lido-barrier-2`)
    const barrierPoints = new Set(barrier.geometry.coordinates[0].map(point => point.join()))
    assert.ok(new Set(shore.geometry.coordinates[0].map(point => point.join()).filter(point => barrierPoints.has(point))).size >= 2)
  }
  for (const eraId of [...eras, '1500']) {
    assert.ok(!earlyLandscape(eraId).features.some(({ properties }) => properties.zone === 'san-nicolo-shore'), eraId)
  }
})

test('the published medieval terrain counts and the San Nicolò shore area match the polygon audit', () => {
  const table = readFileSync(new URL('../research/notes/early/polygon-audit.md', import.meta.url), 'utf8').split('\n')
  const notes = readFileSync(new URL('../research/notes/early/early-lagoon.md', import.meta.url), 'utf8')
  for (const eraId of ['c1200', 'c1346']) {
    const { totals, terrain } = audit.editions.find(edition => edition.eraId === eraId)
    const classes = Object.values(totals.waterClasses.working).join(' / ')
    const km2 = (totals.sensitivityAreaM2 / 1e6).toFixed(2)
    const row = `| c. ${eraId.slice(1)} | — | — | — | ${totals.terrainPolygons} | ${classes} | ${totals.sensitivityPolygons} / ${km2} km² |`
    assert.ok(table.includes(row), row)
    const shore = terrain.filter(record => record.zone === 'san-nicolo-shore')
    assert.equal(shore.length, 1, eraId)
    assert.deepEqual(shore[0].areaIds, [edge])
    assert.equal(shore[0].sensitive, false)
    const areaM2 = Math.round(shore[0].polygons.reduce((sum, part) => sum + part.areaM2, 0))
    assert.ok(notes.includes(`${areaM2.toLocaleString('en-US')} m²`), `${eraId} ${areaM2}`)
  }
})
