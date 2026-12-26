import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { auditEarlyPolygons } from '../scripts/audit-early-polygons.mjs'
import { earlyCoverageRows, earlyPlaces } from '../src/early-editions.js'
import { earlyLandscape, earlySeaLevels } from '../src/early-landscape.js'
import { reader } from '../src/template.js'
import { editions, nearestObservation, placeForEra } from '../src/catalog.js'
import { earlyLandscapeCard, earlyStory } from '../src/early-reader.js'
import { sanNicoloId } from '../src/early-san-nicolo.js'
import histories from '../research/data/place-histories.json' with { type: 'json' }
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

test('the Fusina locator distinguishes sample dates, reused boards and other periods', () => {
  const site = earlyPlaces.find(place => place.id === 'early-fusina')
  assert.deepEqual(site.coordinate, [12.2602, 45.4178])
  assert.equal(site.coordinateSource, 'https://www.openstreetmap.org/node/1990150373')
  assert.equal(site.type, 'locator')
  assert.equal(site.positionGrade, 'C')
  assert.ok(site.aliases.includes('Fusina 1'))
  const [fusina, later] = site.observations
  assert.equal(fusina.year, 840)
  assert.match(fusina.text.en, /900 piles.*2021.*eighth century.*2024.*radiocarbon.*ninth and twelfth centuries.*five piles.*reused.*840.*Metamauco.*Roman pier.*1400.*modern canal junction/)
  assert.match(fusina.text.it, /900 pali.*2021.*VIII secolo.*2024.*cinque pali.*radiocarbonio.*IX e il XII secolo.*riutilizzate.*840.*Metamauco.*molo romano.*1400.*canali odierni/)
  assert.equal(later.year, 1000)
  assert.match(later.text.en, /too little survives to identify an apse.*pottery.*tenth to twelfth centuries/)
  assert.match(later.text.it, /troppo poco per riconoscervi un’abside.*ceramiche.*X e il XII secolo/)
  const urls = ['https://doi.org/10.4000/books.efr.53825', 'https://ateneoveneto.org/wp-content/uploads/2022/01/TRASCRIZIONE-LEZIONE-CALAON.pdf',
    'https://www.archeosub.it/aiasub/anzio.htm', 'https://www.archeosub.it/articoli/laguna/lgnparco.htm']
  const earliest = earlyCoverageRows.find(entry => entry.eraId === '421' && entry.areaId === edge)
  assert.match(earliest.gaps[0].en, /pottery from Fusina gives no date for the piles/)
  assert.match(earliest.gaps[0].it, /ceramiche.*Fusina non datano i pali/)
  assert.ok(earliest.citations.some(({ url }) => url === urls[0]))
  const row = earlyCoverageRows.find(entry => entry.eraId === 'c840' && entry.areaId === edge).citations.map(({ url }) => url)
  for (const locale of ['en', 'it']) {
    const era = editions(locale).find(entry => entry.id === 'c840')
    const place = placeForEra(era, 'early-fusina', locale)
    const card = earlyStory(era, place, nearestObservation(place, era.year), { reading: 'forlati', water: 'working' }, locale, '/')
    assert.ok(card.includes(`<span>${locale === 'it' ? 'Datazione discussa' : 'Dating disputed'}</span>`) && !card.includes('<span>840</span>'), locale)
    const index = reader(locale)
    for (const url of urls) {
      assert.ok(card.includes(`href="${url}"`), `${locale} ${url}`)
      assert.ok(index.includes(`href="${url}"`), `static ${locale} ${url}`)
      assert.ok(row.includes(url), url)
    }
  }
})

test('Fusina links to the dated Brenta reaches and only shows the embankment after the inspection', () => {
  const events = histories['early-fusina']
  const discovery = events.find(event => event.year === 1994)
  assert.equal(discovery.url, 'https://doi.org/10.4000/books.efr.53825')
  assert.equal(discovery.grade, 'C')
  for (const locale of ['en', 'it']) assert.match(discovery.text[locale], /1994.*265.*1995.*2012.*2014.*179.*70/s)
  const inspection = events.find(event => event.year === 1339)
  assert.equal(inspection.grade, 'A')
  assert.equal(inspection.basis, 'primary-record')
  assert.ok(events.some(event => event.year === 1324))
  assert.ok(!events.some(event => event.year === 1350))
  for (const locale of ['en', 'it']) {
    assert.match(inspection.text[locale], /Volpatico/)
    assert.match(inspection.text[locale], locale === 'en' ? /12 September/ : /12 settembre/)
    for (const id of ['c1120', 'c1160', 'c1200', 'c1346']) {
      const era = editions(locale).find(entry => entry.id === id)
      const place = placeForEra(era, 'early-fusina', locale)
      const observation = nearestObservation(place, era.year)
      assert.equal(observation.year, era.year)
      const card = earlyStory(era, place, observation, { reading: 'forlati', water: 'working' }, locale, '/')
      for (const [feature, expected] of [
        ['brenta-north-course', id === 'c1160' || id === 'c1200'],
        ['brenta-south-course', id === 'c1346'],
        ['fusina-embankment', id === 'c1346'],
      ]) assert.equal(card.includes('data-review-feature="medieval-' + feature + '"'), expected, id + ' ' + feature)
      if (id === 'c1160' || id === 'c1200') {
        for (const term of ['1142', '1143', 'bsb10004159?page=350', '2396_11']) assert.ok(card.includes(term), term)
        if (id === 'c1160') assert.match(card, /Simonetti.*Noventa.*Stra.*Bondesan.*1143/s)
        if (id === 'c1200') assert.match(card, /1174.*Punta dei Lovi.*Santa Marta.*1191/s)
      }
      if (id === 'c1200' || id === 'c1346') {
        const row = earlyCoverageRows.find(entry => entry.eraId === id && entry.areaId === edge)
        for (const { url } of [observation, ...observation.citations]) {
          assert.ok(card.includes(url) && row.citations.some(source => source.url === url), url)
        }
        for (const year of id === 'c1200' ? ['1143', '1191'] : ['1324', '1327', '1339']) assert.ok(card.includes(year))
        if (id === 'c1200') assert.doesNotMatch(observation.text[locale], /Volpego|1339/)
        else assert.equal(observation.url, inspection.url)
      }
    }
  }
})

test('the Brenta terrain explains the water assumptions without dating an absolute bank height', () => {
  for (const [eraId, zone, years] of [
    ['c1160', 'brenta-sant-ilario', ['1142', '1143', 'Noventa']],
    ['c1200', 'brenta-sant-ilario', ['1142', '1143', '1191']],
    ['c1346', 'brenta-southern', ['1324', '1327']],
    ['c1346', 'fusina-embankment', ['1324', '1339']],
  ]) {
    const cell = edgeTerrain(eraId).find(row => row.zone === zone)
    assert.equal(cell.sensitive, false)
    for (const locale of ['en', 'it']) {
      const card = earlyLandscapeCard(cell.id, { id: eraId, label: eraId }, { water: 'working' }, locale)
      for (const year of years) assert.ok(card.includes(year), cell.id + ' ' + locale)
      if (zone === 'fusina-embankment') assert.match(card, /Rialto/)
    }
  }
})

test('the embankment uses Rialto’s proxy above the working level, independent of the proposed raise', () => {
  const cells = earlyLandscape('c1346').features
  const height = zone => cells.find(f => f.properties.zone === zone).properties.surfaceM
  assert.equal(height('fusina-embankment'), height('rialto-east-bank'))
  assert.equal(height('fusina-embankment') - earlySeaLevels.c1346.working, 0.8)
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
