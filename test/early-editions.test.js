import test from 'node:test'
import assert from 'node:assert/strict'
import reviewRecords from '../research/data/city-reviews.json' with { type: 'json' }
import pact from '../research/data/early-pact.json' with { type: 'json' }
import places from '../research/data/places.json' with { type: 'json' }
import { earlyEditionIds, earlyEditions, earlyPlaces } from '../src/early-editions.js'
import { earlyReviewRows } from '../src/early-review.js'

test('the eleven early editions have localized reader metadata and source links', () => {
  assert.deepEqual(earlyEditionIds, ['421', 'c540', 'c700', 'c840', 'c1000', 'c1050', 'c1100', 'c1120', 'c1160', 'c1200', 'c1346'])
  for (const locale of ['en', 'it']) {
    const editions = earlyEditions(locale)
    assert.deepEqual(editions.map(({ id }) => id), earlyEditionIds)
    assert.deepEqual(editions.map(({ year }) => year), [421, 540, 700, 840, 1000, 1050, 1100, 1120, 1160, 1200, 1346])
    assert.equal(editions[0].label, locale === 'en' ? '421 · legendary' : '421 · data leggendaria')
    assert.ok(editions[0].citations.some(({ url }) => url === 'https://archive.org/details/archiviostorico04patrgoog/page/274/mode/1up'))
    assert.equal(editions[1].url, 'https://fontesistrie.eu/537_CV3')
    for (const edition of editions) {
      assert.equal(edition.mode, 'early')
      for (const key of ['label', 'title', 'credit', 'rights', 'accuracy', 'depiction']) assert.ok(edition[key])
      assert.match(edition.url, /^https:/)
      assert.ok(edition.citations.some(({ url }) => url === edition.url))
    }
    for (const edition of editions.slice(0, 4)) {
      assert.match(edition.accuracy, locale === 'en' ? /No picture survives/ : /Non si conserva alcuna veduta/)
    }
    // c. 1000 rests on documents as well as archaeology, and has neither a picture nor a survey.
    assert.match(editions[4].accuracy, locale === 'en' ? /documents and archaeology. No picture or survey survives/
      : /documenti e archeologia. Non si conserva alcuna veduta né alcun rilievo/)
    // c. 1050 rests on two deeds read in full and keeps most houses timber.
    assert.match(editions[5].accuracy, locale === 'en' ? /^Most houses are still timber and thatch; no picture or survey survives\.$/
      : /^Quasi tutte le case sono ancora di legno e paglia; non sopravvive alcuna immagine né rilievo\.$/)
    // c. 1100 also rests on the surviving fabric of San Marco and Torcello.
    assert.match(editions[6].accuracy, locale === 'en' ? /surviving fabric of San Marco and Torcello. No picture or survey survives/
      : /strutture superstiti di San Marco e Torcello. Non si conserva alcuna veduta né alcun rilievo/)
    // c. 1120 takes the packet's sentence: documents alone, with neither a picture nor a survey.
    assert.match(editions[7].accuracy, locale === 'en' ? /^Reconstructed from documents; no picture or survey survives\.$/
      : /^Ricostruzione da documenti; non sopravvive alcuna immagine né rilievo\.$/)
    // c. 1160 takes the packet's sentence: no bridge at Rialto, and neither a picture nor a survey.
    assert.match(editions[8].accuracy, locale === 'en' ? /^No bridge crosses at Rialto; no picture or survey survives\.$/
      : /^Nessun ponte attraversa a Rialto; non sopravvive alcuna immagine né rilievo\.$/)
    for (const edition of editions.slice(9)) {
      assert.match(edition.accuracy, locale === 'en' ? /No survey survives/ : /Non si conserva alcun rilievo/)
    }
  }
})

test('the early place catalog reuses the existing Rialto anchor and distinguishes outer labels', () => {
  const ids = new Set(places.map(({ id }) => id))
  assert.ok(ids.has('ponte-di-rialto'))
  for (const place of earlyPlaces) {
    assert.match(place.id, /^early-/)
    assert.ok(!ids.has(place.id), place.id)
    ids.add(place.id)
    assert.ok(place.name && place.district && place.aliases.length)
    assert.match(place.coordinateSource, /^https:/)
    const [longitude, latitude] = place.coordinate
    assert.ok(Number.isFinite(longitude) && Number.isFinite(latitude))
    const inside = longitude >= 12.24 && longitude <= 12.52 && latitude >= 45.33 && latitude <= 45.56
    assert.equal(inside, place.type !== 'edge')
    for (const { year, title, text, source, url } of place.observations) {
      assert.ok(year < 1500 && title.en && title.it && text.en && text.it && source)
      assert.match(url, /^https:/)
    }
  }
  assert.deepEqual(earlyPlaces.filter(({ type }) => type === 'edge').map(({ id }) => id),
    ['early-cittanova', 'early-equilo', 'early-sant-ilario', 'early-brondolo'])
  for (const id of ['early-altinum', 'early-torcello', 'early-olivolo', 'early-malamocco']) assert.ok(ids.has(id))
})

test('Brondolo uses the pact locality and distinguishes the abbey inventory from its unknown site', () => {
  const locality = pact.places.find(place => place.id === 'brondolo')
  const place = earlyPlaces.find(place => place.id === 'early-brondolo')
  assert.ok(place.aliases.includes(locality.latin))
  assert.deepEqual(place.coordinate, locality.coordinates)
  assert.equal(place.coordinateSource, locality.coordinateSource)
  assert.equal(place.positionGrade, 'C')
  const [entry] = place.observations
  assert.equal(entry.year, 840)
  assert.deepEqual(entry.dateLabel, { en: 'c. 840', it: '840 circa' })
  assert.equal(entry.url, 'https://saame.it/fonte/documenti-veneziani-venezia-1/')
  assert.ok(entry.citations.some(({ url }) => url === pact.sources['pactum-lotharii-840'].url))
  assert.match(entry.text.en, /840.*Brunduli.*November 800.*San Michele Arcangelo.*Senigallia.*twelfth-century copy/)
  assert.match(entry.text.it, /840.*Brunduli.*novembre 800.*San Michele Arcangelo.*Senigallia.*copia del XII secolo/)
  assert.match(entry.text.en, /arrow.*roughly.*modern Brondolo.*south of Chioggia.*site of the abbey is unknown/)
  assert.match(entry.text.it, /freccia.*approssimativa.*odierna Brondolo.*sud di Chioggia.*ubicazione dell’abbazia è ignota/)
})

test('coverage keeps the 45 area–edition combinations and separates required and optional reviews', () => {
  assert.equal(earlyReviewRows.length, 45)
  assert.equal(new Set(earlyReviewRows.map(({ eraId, areaId }) => `${eraId}/${areaId}`)).size, 45)
  for (const [index, eraId] of earlyEditionIds.entries()) {
    const rows = earlyReviewRows.filter(row => row.eraId === eraId)
    // Before c. 1200 the Rivoalto row holds the city areas.
    assert.deepEqual(rows.map(row => row.areaId), index < 9
      ? ['rivoalto', 'northern-lagoon', 'lido-mainland-edge']
      : ['cannaregio', 'castello', 'dorsoduro', 'san-marco', 'san-polo', 'santa-croce', 'giudecca', 'northern-lagoon', 'lido-mainland-edge'])
    for (const { areaId, name, gaps, citations, review, status } of rows) {
      assert.ok(name.en && name.it && gaps.every(({ en, it }) => en && it))
      assert.ok(citations.length > 1 && citations.every(({ title, url }) => title.en && title.it && url.startsWith('https:')))
      const required = ['independent', ...(index < 4 ? ['archaeology'] : [])]
      assert.equal(status, required.every(stage => review[stage].status === 'passed') ? 'reviewed' : 'open')
      const pending = { status: 'pending', reviewer: null, date: null, record: null }
      for (const stage of ['research', 'artist', 'editor', ...required, 'specialist', 'italian', 'archaeology']) {
        assert.deepEqual(review[stage], reviewRecords[`${areaId}/${eraId}`]?.[stage] ?? pending)
      }
    }
  }
})
