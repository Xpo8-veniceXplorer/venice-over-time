import assert from 'node:assert/strict'
import { test } from 'node:test'
import { auditEarlyPolygons } from '../scripts/audit-early-polygons.mjs'
import { earlyCoverageRows, earlyPlaces } from '../src/early-editions.js'
import { earlyLandscape } from '../src/early-landscape.js'
import { reader } from '../src/template.js'
import { editions, nearestObservation, placeForEra } from '../src/catalog.js'
import { earlyLandscapeCard, earlyStory } from '../src/early-reader.js'

const edge = 'lido-mainland-edge'
const eras = ['421', 'c540', 'c700', 'c840']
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
    assert.ok(ids.length > 20)
    for (const id of ids) assert.equal(features.get(id).grades.roof, 'N', id)
    assert.deepEqual(features.get(`${eraId}-san-nicolo-inlet-1`).label,
      { en: 'Schematic San Nicolò inlet', it: 'Bocca schematica di San Nicolò' })
  }
})

test('each Lido row states the number and area of its water-sensitive cells', () => {
  const count = { en: { 3: 'Three', 9: 'Nine', 10: 'Ten' }, it: { 3: 'Tre', 9: 'Nove', 10: 'Dieci' } }
  for (const eraId of eras) {
    const sensitive = edgeTerrain(eraId).filter(record => record.sensitive)
    const km2 = sensitive.reduce((sum, record) => sum + record.polygons.reduce((m2, part) => m2 + part.areaM2, 0), 0) / 1e6
    const [limit, accuracy] = earlyCoverageRows.find(row => row.eraId === eraId && row.areaId === edge).gaps
    assert.ok(limit.en.startsWith(count.en[sensitive.length]) || limit.en.includes(` ${count.en[sensitive.length]} `), eraId)
    assert.ok(limit.en.includes(`about ${km2.toFixed(1)} km²`), eraId)
    assert.ok(limit.it.includes(count.it[sensitive.length]) && limit.it.includes(`circa ${km2.toFixed(1).replace('.', ',')} km²`), eraId)
    assert.equal(accuracy.en, 'Reconstructed from archaeology. No picture survives.')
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
