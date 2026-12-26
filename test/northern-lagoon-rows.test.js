import assert from 'node:assert/strict'
import test from 'node:test'
import { auditEarlyPolygons } from '../scripts/audit-early-polygons.mjs'
import { earlyCoverageRows } from '../src/early-editions.js'
import { earlyLandscape } from '../src/early-landscape.js'
import { earlyLandscapeCard, earlyReview, earlyStory } from '../src/early-reader.js'
import { earlySiteFeatures, earlySiteRecord, torcelloHouses } from '../src/early-sites.js'
import { earlyStyle } from '../src/early-style.js'
import { appearanceFor } from '../src/period-materials.js'
import { allPlaces, editions, nearestObservation, placeForEra, placesForEra } from '../src/catalog.js'
import { readState, stateURL, torcelloHouseReading } from '../src/state.js'
import { earlyInventory } from '../scripts/early-coverage.mjs'
import { arcadeReading } from '../src/grand-canal-arcades.js'

const eras = ['421', 'c540', 'c700', 'c840', 'c1000']
const ones = {
  en: ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
    'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'],
  it: ['', 'uno', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto', 'nove', 'dieci', 'undici', 'dodici',
    'tredici', 'quattordici', 'quindici', 'sedici', 'diciassette', 'diciotto', 'diciannove'],
}
function numberWord(n, locale) {
  const unit = ones[locale][n % 10]
  const word = n < 20 ? ones[locale][n]
    : locale === 'en' ? ['twenty', 'thirty'][Math.floor(n / 10) - 2] + (unit ? '-' + unit : '')
    : ['venti', 'trenta'][Math.floor(n / 10) - 2].slice(0, ['uno', 'otto'].includes(unit) ? -1 : undefined) + (unit === 'tre' ? 'tré' : unit)
  return word[0].toUpperCase() + word.slice(1)
}

test('each northern row from 421 to c. 1000 states its water-sensitive cells and area from the audit', () => {
  assert.deepEqual([18, 20, 21, 34].map(n => numberWord(n, 'it')), ['Diciotto', 'Venti', 'Ventuno', 'Trentaquattro'])
  const audit = auditEarlyPolygons()
  for (const eraId of eras) {
    const terrain = audit.editions.find(edition => edition.eraId === eraId).terrain
      .filter(record => record.areaIds.includes('northern-lagoon'))
    const sensitive = terrain.filter(record => record.sensitive)
    const km2 = (sensitive.flatMap(record => record.polygons).reduce((sum, part) => sum + part.areaM2, 0) / 1e6).toFixed(1)
    const row = earlyCoverageRows.find(row => row.eraId === eraId && row.areaId === 'northern-lagoon')
    for (const locale of ['en', 'it']) {
      const text = [...row.gaps, ...(row.releaseNotes ?? [])].map(note => note[locale]).join(' ')
      const count = numberWord(sensitive.length, locale)
      const area = locale === 'it' ? km2.replace('.', ',') : km2
      const expected = eraId === '421'
        ? (locale === 'en' ? `${count} cells covering about ${area} km²` : `${count} unità, per circa ${area} km²`)
        : (locale === 'en' ? `${count} of the ${terrain.length} terrain cells, covering about ${area} km²`
          : `${count} delle ${terrain.length} unità di terreno, per circa ${area} km²`)
      assert.ok(text.includes(expected), `${eraId} ${locale}: ${expected}`)
    }
  }
})

test('northern terrain to c. 1000 and roofless sites before 900 grade the roof not applicable', () => {
  for (const eraId of eras) {
    for (const { properties } of earlyLandscape(eraId).features) assert.equal(properties.grades.roof, 'N', properties.id)
  }
  const roofless = {
    '421': ['altinum-city-wall', 'altinum-forum', 'altinum-theatre', 'altinum-amphitheatre', 'altinum-canal-alignment',
      'torcello-late-roman-occupation', 'san-francesco-north-bank-palisades'],
    c540: ['altinum-city-wall', 'altinum-forum', 'altinum-theatre', 'altinum-amphitheatre', 'altinum-canal-alignment',
      'altinum-campo-rialto-late', 'torcello-port-bank', 'lio-piccolo-brick-courtyard', 'ammiana-reclamation',
      'san-francesco-north-bank-palisades-uncertain'],
    c700: ['altinum-episcopal-spoliation', 'torcello-port-bank-evidence', 'ammiana-cemetery'],
  }
  for (const [eraId, ids] of Object.entries(roofless)) {
    for (const id of ids) assert.equal(earlySiteRecord(id, eraId).properties.grades.roof, 'N', `${eraId}/${id}`)
  }
  // Buildings whose roof form is unknown keep D.
  for (const [eraId, id] of [['421', 'altinum-odeon'], ['421', 'lio-piccolo-timber-building'], ['c700', 'torcello-port-warehouse'],
    ['c700', 'torcello-canal-housing-evidence'], ['c840', 'torcello-cathedral-first']]) {
    assert.equal(earlySiteRecord(id, eraId).properties.grades.roof, 'D', `${eraId}/${id}`)
  }
})

test('the two 421 timber tints carry the appearance grade of their surface record', () => {
  for (const id of ['lio-piccolo-timber-building', 'san-francesco-north-bank-palisades']) {
    const { surface } = appearanceFor('421', id)
    assert.equal(surface.value, 'timber', id)
    assert.equal(earlySiteRecord(id, '421').properties.grades.appearance, surface.grade, id)
  }
})

test('San Francesco del Deserto dates the revetments by phase and the adjoining boat by AMS', () => {
  for (const [id, eraId] of [['san-francesco-north-bank-palisades', '421'], ['san-francesco-north-bank-palisades-uncertain', 'c540']]) {
    const { note } = earlySiteRecord(id, eraId).properties
    assert.match(note.en, /investigators date from the late fourth to the early sixth century.*1993 trench, AMS dates on the pegs of a boat.*AD 425 and 550/)
    assert.match(note.it, /scavatori datano tra la fine del IV e l’inizio del VI secolo.*saggio adiacente del 1993.*tra il 425 e il 550 d\.C\./)
    assert.doesNotMatch(`${note.en} ${note.it}`, /Radiocarbon dates support|radiocarbonio sostengono/)
  }
  for (const locale of ['en', 'it']) {
    const place = placesForEra('c540', locale).find(place => place.id === 'early-san-francesco-del-deserto')
    assert.doesNotMatch(JSON.stringify(place), /Radiocarbon dating places|datazioni al radiocarbonio collocano/)
  }
})

test('the Equilo label cites the pages that describe the fifth-century structures at Le Mure', () => {
  const place = placesForEra('421', 'en').find(place => place.id === 'early-equilo')
  assert.match(JSON.stringify(place), /pp\. 160 and 181/)
})

test('northeastern cards separate the 840 pact, the will and the later land records', () => {
  for (const locale of ['en', 'it']) {
    const it = locale === 'it'
    const eras = editions(locale)
    const story = (id, name, type = 'edge') => {
      const era = eras.find(e => e.id === id)
      const place = placeForEra(era, 'early-' + name, locale)
      assert.equal(place.type, type)
      const obs = nearestObservation(place, era.year)
      assert.equal(obs.year, era.year)
      const state = readState(`?era=${id}&place=${place.id}`, eras, allPlaces)
      assert.equal(state.place, place.id)
      return earlyStory(era, place, obs, state, locale, '/')
    }
    for (const id of ['421', 'c540']) {
      assert.equal(placeForEra(id, 'early-cittanova', locale).name, it ? 'Sito di Cittanova' : 'Cittanova site')
    }
    assert.match(story('421', 'cittanova'), it ? /fossi di drenaggio/ : /drainage ditches/)
    assert.match(story('c540', 'cittanova'), it ? /palizzata.*banchina lignea/ : /palisade.*timber quay/)
    assert.match(story('c700', 'cittanova'), it ? /Moizzi.*pettine d’osso/ : /Moizzi.*bone comb/)
    assert.match(story('c540', 'equilo'), it ? /lavorazione del ferro.*donatori/i : /ironworking.*donors/i)
    assert.match(story('c700', 'equilo'), it ? /cimitero.*anfore orientali/i : /cemetery.*eastern amphorae/i)
    for (const name of ['equilo', 'cittanova']) {
      const note = story('c840', name)
      assert.ok(note.includes('https://fontesistrie.eu/840_PL'))
      assert.ok(note.includes('https://saame.it/fonte/documenti-veneziani-venezia-4/'))
      assert.match(note, name === 'equilo' ? /25.*Sant’Ilario.*San Marco/s : /26.*829/s)
    }
    assert.match(story('c1000', 'equilo'), /979–991.*Stavilo.*Acquilo/)
    const boundary = story('c1000', 'cittanova')
    assert.match(boundary, it ? /pesca e la caccia/ : /fishing and hunting/)
    assert.match(boundary, /995.*Civitas Nova.*Heracliana.*Formiclinus.*998/)
    for (const n of [13, 15]) assert.ok(boundary.includes(`placiti-veneti-veneto-${n}/`))
    const vineyard = story('c1000', 'altinum', 'locator')
    assert.match(vineyard, /Truno Pitulo.*994.*1024.*999/)
    assert.ok(vineyard.includes('3adc65a8-7556-4e50-9bb5-051c87bba9e3'))
    assert.ok(vineyard.includes('documenti-veneziani-venezia-34/'))
    const cemetery = story('c1000', 'ammiana', 'site')
    assert.match(cemetery, it ? /900.*Santo Stefano.*San Felice.*altra isola.*falso/ : /900.*Santo Stefano.*San Felice.*different island.*forgery/)
    for (const n of [7, 12]) assert.ok(cemetery.includes(`documenti-veneziani-venezia-${n}/`))
    assert.match(story('c1050', 'cittanova'), it ? /1024.*data è discussa/ : /1024.*date is disputed/)
    for (const era of ['c1120', 'c1160', 'c1200', 'c1346']) {
      const office = placeForEra(era, 'early-cittanova', locale).observations[0]
      assert.equal(office.year, 1106)
      assert.match(office.text[locale], it ? /marzo 1106.*gastaldo/ : /March 1106.*gastaldo/)
    }
    assert.match(story('c1200', 'equilo'), it
      ? /fine dell’XI e il XII secolo.*VI o VII secolo.*670–710.*nesso è incerto/s
      : /late eleventh or twelfth century.*sixth or seventh century.*670–710.*connection is uncertain/s)
  }
})

test('the San Francesco del Deserto terrain cards no longer credit radiocarbon with the palisade phases', () => {
  for (const eraId of eras) {
    for (const locale of ['en', 'it']) {
      const era = editions(locale).find(({ id }) => id === eraId)
      const cells = earlyLandscape(eraId).features.filter(({ properties }) => properties.sourceIds.includes('sfd-banks'))
      assert.ok(cells.length, eraId)
      for (const { id } of cells) {
        const card = earlyLandscapeCard(id, era, { water: 'working' }, locale)
        assert.match(card, locale === 'it' ? /saggio adiacente del 1993/ : /adjoining 1993 trench/, id)
        assert.doesNotMatch(card, /Radiocarbon chronology|Cronologia al radiocarbonio/, id)
      }
    }
  }
})

test('Torcello draws no port in c. 540 by default, the warehouse and quay in c. 700, and each alternative on its own', () => {
  const sceneIds = (eraId, arcades) => earlyStyle(eraId, { arcades }).sources['early-sites'].data.features.map(({ properties }) => properties.id)
  const inventory = earlyInventory()
  const audit = auditEarlyPolygons()
  const warehouse = 'torcello-port-warehouse'
  const alternatives = {
    c540: [torcelloHouses, 'torcello-port-bank'],
    c700: ['torcello-canal-housing-evidence'],
  }
  assert.equal(earlySiteRecord(torcelloHouses, 'c540').properties.alternative, torcelloHouseReading)
  for (const [eraId, ids] of Object.entries(alternatives)) {
    const base = sceneIds(eraId, '')
    // Inventories keep every evidence record and mark each alternative with its own reading.
    const row = inventory.rows.find(row => row.eraId === eraId && row.areaId === 'northern-lagoon')
    const audited = audit.editions.find(edition => edition.eraId === eraId)
    const readings = {}
    for (const id of ids) {
      const { alternative } = earlySiteRecord(id, eraId).properties
      assert.ok(alternative, id)
      readings[alternative] = [id]
      assert.ok(!base.includes(id), id)
      const selected = sceneIds(eraId, alternative)
      assert.ok(selected.includes(id), id)
      // The c. 700 house stands on the warehouse's plan, so its reading replaces the warehouse.
      assert.deepEqual(selected.filter(other => other !== id), base.filter(other => eraId !== 'c700' || other !== warehouse), id)
      assert.equal(audited.sites.find(site => site.id === id).reading, alternative, id)
    }
    assert.deepEqual(row.alternatives, readings, eraId)
    assert.equal(audited.totals.alternativeFeatures, ids.length, eraId)
  }
  // The warehouse was built after 540, so no c. 540 reading or inventory holds it.
  assert.ok(!earlySiteFeatures('c540').features.some(({ properties }) => properties.id === warehouse))
  for (const id of [warehouse, 'torcello-port-bank-evidence']) assert.ok(sceneIds('c700', '').includes(id), id)
  for (const eraId of ['421', 'c700', 'c840']) assert.deepEqual(earlyStyle(eraId, { arcades: torcelloHouseReading }), earlyStyle(eraId))

  for (const locale of ['en', 'it']) {
    const eras = editions(locale)
    const start = readState('?era=c540&place=early-torcello&view=3d', eras, allPlaces)
    assert.equal(start.houses, '')
    const url = stateURL({ ...start, houses: torcelloHouseReading }, 'https://example.org/')
    assert.equal(url.searchParams.get('houses'), torcelloHouseReading)
    assert.equal(readState(url.search, eras, allPlaces).houses, torcelloHouseReading)
    for (const era of ['c700', 'c1200']) {
      assert.equal(readState(`?era=${era}&houses=${torcelloHouseReading}`, eras, allPlaces).houses, '')
      assert.ok(!stateURL({ ...readState(`?era=${era}`, eras, allPlaces), houses: torcelloHouseReading }, 'https://example.org/').searchParams.has('houses'))
    }
    // The house choice and the c. 1200 Ca’ Loredan choice are separate fields.
    const loredan = readState(`?era=c1200&arcades=${arcadeReading}`, eras, allPlaces)
    const both = { ...loredan, era: 'c540', houses: torcelloHouseReading }
    assert.equal(stateURL({ ...both, era: 'c1200' }, 'https://example.org/').searchParams.get('arcades'), arcadeReading)
    assert.equal(stateURL(both, 'https://example.org/').searchParams.get('houses'), torcelloHouseReading)
    const era = eras.find(({ id }) => id === 'c540')
    const place = placeForEra('c540', 'early-torcello', locale)
    for (const houses of ['', torcelloHouseReading]) {
      const card = earlyStory(era, place, nearestObservation(place, era.year), { ...start, houses }, locale, '#')
      assert.match(card, /data-torcello-houses/)
      assert.match(card, locale === 'it' ? /Calaon riconduce.*muro 5119[^.]*fine del VI e l’inizio del VII secolo[^.]*entrambe le letture del 540 circa lo omettono/
        : /Calaon identifies these earlier reused-brick structures.*wall 5119[^.]*late sixth or early seventh century[^.]*both readings of c\. 540 leave it out/)
      assert.equal(card.includes(`data-review-feature="${torcelloHouses}"`), Boolean(houses))
      // The card cites the Area 5000 excavation behind the disputed quay.
      assert.match(card, /Torcello Scavata 2 \(2014\), §§ 2\.3\.2\.3–5/)
      const review = earlyReview(era, { ...start, houses }, locale)
      assert.equal(review.includes(`value="${torcelloHouses}"`), Boolean(houses))
    }
    const row = earlyCoverageRows.find(row => row.eraId === 'c540' && row.areaId === 'northern-lagoon')
    assert.match(row.gaps[0][locale], locale === 'it' ? /precedente lettura delle fondazioni a nord della basilica come case lignee/ : /earlier reading of the footings north of the basilica as timber houses can be selected/)
  }
})

test('northern and Lido terrain and open ground in c. 1200 and c. 1346 grade the roof not applicable', () => {
  const inventory = earlyInventory()
  for (const row of inventory.rows.filter(row => ['northern-lagoon', 'lido-mainland-edge'].includes(row.areaId) &&
    ['c1200', 'c1346'].includes(row.eraId))) {
    const terrain = new Set(row.landscapeFeatureIds)
    assert.ok(terrain.size > 20, `${row.eraId}/${row.areaId}`)
    for (const { properties } of earlyLandscape(row.eraId).features.filter(({ properties }) => terrain.has(properties.id))) {
      assert.equal(properties.grades.roof, 'N', `${row.eraId}/${properties.id}`)
    }
    for (const id of row.featureIds) {
      const { kind, grades } = earlySiteRecord(id, row.eraId).properties
      if (kind === 'land' || kind === 'water') assert.equal(grades.roof, 'N', `${row.eraId}/${id}`)
    }
  }
})

test('the Murano and Malamocco village records keep the same grades in c. 1200 and c. 1346', () => {
  for (const [id, grades] of [
    // Santi Maria e Donato's ground lies in a detailed site after 900: it has no height, and its surface is inferred.
    ['medieval-murano-donato-ground', ['C', 'C', 'N', 'N', 'C', 'C']],
    ['medieval-murano-donato-blocks', ['C', 'D', 'D', 'D', 'D', 'C']],
    ['medieval-new-malamocco-ground', ['C', 'D', 'D', 'N', 'D', 'C']],
    ['medieval-new-malamocco-blocks', ['C', 'D', 'D', 'D', 'D', 'C']],
  ]) {
    for (const eraId of ['c1200', 'c1346']) {
      const { properties } = earlySiteRecord(id, eraId)
      assert.deepEqual(['position', 'footprint', 'height', 'roof', 'appearance', 'date'].map(attribute => properties.grades[attribute]),
        grades, `${eraId}/${id}`)
      // Each edition's note names its own date.
      assert.match(properties.note.en, eraId === 'c1200' ? /around 1200/ : /around 1346/, `${eraId}/${id}`)
      assert.match(properties.note.it, eraId === 'c1200' ? /1200/ : /1346/, `${eraId}/${id}`)
    }
  }
})

test('the Murano apse carries its position and date back from the standing church at grade C', () => {
  for (const eraId of ['c1200', 'c1346']) {
    const { grades, note } = earlySiteRecord('medieval-murano-donato-apse', eraId).properties
    assert.deepEqual([grades.position, grades.date], ['C', 'C'], eraId)
    assert.match(note.en, /Position and date \(C\) carry the surviving apse back/, eraId)
    assert.match(note.it, /Posizione e data \(C\) riportano indietro l’abside conservata/, eraId)
  }
})
