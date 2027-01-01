import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import reviewRecords from '../research/data/city-reviews.json' with { type: 'json' }
import { featureFilter } from '@maplibre/maplibre-gl-style-spec'
import { allPlaces, editions, nearestObservation, placeForEra } from '../src/catalog.js'
import { copy } from '../src/copy.js'
import { earlyLandscape, earlyLandscapeSources, earlySeaLevels } from '../src/early-landscape.js'
import { earlyEditionNotes, earlyFeatureCard, earlyLandscapeCard, earlyReview, earlyStory } from '../src/early-reader.js'
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'
import { earlyStyle } from '../src/early-style.js'
import { appearanceFieldsFor } from '../src/period-materials.js'
import { churchReadings, readState, stateURL, torcelloHouseReading, waterLevels } from '../src/state.js'
import { escape } from '../src/template.js'

test('c. 540 Notes distinguish Cassiodorus’s letter from the manuscript transcribed by Fontes Istrie', () => {
  const fontes = 'https://fontesistrie.eu/537_CV3'
  const dorigo = 'https://www.cini.it/wp-content/uploads/2026/10/Studi_Veneziani_ns_33.pdf#page=20'
  const query = '?era=c540&place=early-torcello&view=3d&water=working&cam=12.41924,45.49854,17.70,45.0,0.0'
  for (const locale of ['en', 'it']) {
    const eras = editions(locale)
    const state = readState(query, eras, allPlaces)
    const path = locale === 'it' ? '/it/' : '/'
    const url = stateURL(state, 'https://example.org' + path)
    assert.equal(url.pathname, path)
    assert.deepEqual(readState(url.search, eras, allPlaces), state)
    assert.deepEqual([state.era, state.place, state.view, state.water], ['c540', 'early-torcello', '3d', 'working'])

    const notes = id => earlyEditionNotes(eras.find(era => era.id === id), locale)
    const markup = notes(state.era)
    assert.match(markup, locale === 'it'
      ? /Nel 537–538 Cassiodoro.*L’originale della lettera è perduto\. Fontes Istrie trascrive una copia dell’inizio del XIII secolo.*Bibliothèque nationale de France \(Latin 2186, ff\. 43r–v\)/
      : /In 537–538 Cassiodorus.*The original letter is lost\. Fontes Istrie transcribes an early 13th-century copy.*Bibliothèque nationale de France in Paris \(Latin 2186, fols\. 43r–v\)/)
    assert.match(markup, locale === 'it'
      ? /Dorigo ha messo in dubbio.*laguna veneta.*restano da accertare/
      : /Dorigo questioned whether.*Venetian Lagoon.*remain uncertain/)
    assert.ok(markup.includes(`href="${fontes}"`))
    assert.ok(markup.includes(`href="${dorigo}"`))
    assert.match(markup, /O’Donnell.*538.*Bjornlie.*540/)
    assert.ok(markup.includes('faculty.georgetown.edu/jod/texts/cassbook/chap4.html'))
    assert.ok(markup.includes('content.ucpress.edu/title/9780520297364/9780520297364_intro.pdf'))
    assert.ok(markup.includes(escape(locale === 'it'
      ? 'Solo collegamento alla fonte. Diritti di riproduzione da verificare.'
      : 'Source link only. Reproduction rights are unconfirmed.')))
    for (const id of ['421', 'c700']) {
      const adjacent = notes(id)
      assert.doesNotMatch(adjacent, /Latin 2186/)
      assert.ok(!adjacent.includes(`href="${dorigo}"`))
    }
  }
})

test('medieval domestic roof notes date the deeds and distinguish the later reed comparison', () => {
  for (const locale of ['en', 'it']) {
    const eras = editions(locale)
    const notes = id => earlyEditionNotes(eras.find(era => era.id === id), locale)
    const earlier = notes('c1200').match(/<details data-domestic-roof-notes>[\s\S]*?<\/details>/)?.[0]
    const later = notes('c1346').match(/<details data-domestic-roof-notes>[\s\S]*?<\/details>/)?.[0]
    assert.match(earlier, locale === 'it'
      ? /San Marco nel settembre 1161.*Santa Maria Jubanico nel febbraio 1199/
      : /San Marco in September 1161.*Santa Maria Jubanico in February 1199/)
    assert.match(earlier, /treccani\.it.*105.*2445.*4756/)
    assert.match(earlier, locale === 'it'
      ? /paglia.*confronto locale più tardo.*canna a San Geremia l’11 ottobre 1353/
      : /Straw.*later local comparison.*reed roof at San Geremia on 11 October 1353/)
    assert.doesNotMatch(earlier, /1341/)
    assert.match(later, locale === 'it' ? /30 luglio 1341.*11 ottobre 1353/ : /30 July 1341.*11 October 1353/)
    assert.match(later, /ArchivioVeneto28\/page\/278/)
    assert.match(later, /ArchivioVeneto27\/page\/21/)
    assert.match(later, locale === 'it' ? /effettiva posa.*diffusione di canna e paglia/ : /ever laid.*prevalence of reed and straw/)
    for (const id of ['421', 'c540', 'c700', 'c840']) {
      assert.doesNotMatch(notes(id), /data-domestic-roof-notes/)
    }
  }
})

test('the reading selector shows each first church interpretation and its citations', () => {
  for (const locale of ['en', 'it']) {
    const eras = editions(locale)
    const era = eras.find(item => item.id === 'c840')
    const label = locale === 'it' ? 'Ricostruzione della prima basilica di San Marco' : 'Reconstruction of the first San Marco'
    for (const reading of churchReadings) {
      const state = readState(`?era=c840&place=basilica-di-san-marco&reading=${reading}`, eras, allPlaces)
      const place = placeForEra(era, state.place, locale)
      const markup = earlyStory(era, place, nearestObservation(place, era.year), state, locale, '/?era=c840')
      const { properties, sources } = earlySiteRecord(`ducal-first-${reading}`, era.id, reading)
      assert.ok(markup.includes('aria-describedby="early-reading-note"'))
      assert.ok(markup.includes(`<label>${label}<select id="early-reading"`))
      for (const option of churchReadings) {
        const name = option[0].toUpperCase() + option.slice(1)
        assert.ok(markup.includes(`value="${option}"${option === reading ? ' selected' : ''}>${name}</option>`))
      }
      assert.ok(markup.includes(`<p id="early-reading-note">${escape(properties.note[locale])}</p>`))
      for (const id of properties.sourceIds) assert.ok(markup.includes(`href="${escape(sources[id].url)}"`))
    }
  }
})

test('Valerio’s see at Torcello and the mill gift do not change the earlier church floor', () => {
  const id = 'torcello-cathedral-first'
  const { sources, properties } = earlySiteRecord(id, 'c1000')
  const charter = sources['torcello-gift-1001'].url
  assert.equal(properties.height, 0)
  assert.equal(properties.grades.date, 'C')
  for (const locale of ['en', 'it']) {
    const card = placeForEra('c1000', 'early-torcello', locale).observations[0]
    assert.match(card.text[locale], /999.*Valerio.*1001.*(three working mill wheels|tre ruote di mulino).*Pietro II.*1008.*1007/)
    assert.ok(card.citations.some(c => c.url === charter))
    const floor = earlyFeatureCard(id, 'c1000', undefined, locale)
    assert.match(floor, /864–867.*999.*1001.*1008.*31 × 17 m/)
    assert.ok(floor.includes(escape(charter)))
    for (const era of ['c700', 'c840']) {
      const early = earlyFeatureCard(id, era, undefined, locale)
      assert.ok(!early.includes(escape(charter)))
      assert.doesNotMatch(early, /Valerio|Solenicus/)
    }
  }
})

test('the Rugia donation, Burano fishers and Santa Fosca altar appear only after their dates', () => {
  const gift = earlyLandscapeSources.cornerSantaFosca1011.url
  const fishers = earlySiteRecord('medieval-burano-pievi', 'c1160').sources['santa-fosca-fishers'].url
  for (const locale of ['en', 'it']) {
    const card = (era, id) => placeForEra(era, 'early-' + id, locale).observations[0]
    assert.doesNotMatch(card('c1000', 'torcello').text[locale], /Rugia/)
    const church = card('c1050', 'torcello')
    assert.match(church.text[locale], /Rugia.*1011\/12.*Santa Fosca/)
    assert.ok(church.citations.some(c => c.url === gift))
    assert.ok(earlyFeatureCard('torcello-cathedral-orseolo', 'c1050', undefined, locale).includes(gift))
    assert.doesNotMatch(card('c1120', 'burano').text[locale], /1137/)
    const island = card('c1160', 'burano')
    assert.match(island.text[locale], /1137.*Torcello.*Costanziaco.*Santa Fosca.*1151/)
    assert.ok(island.citations.some(c => c.url === fishers))
    assert.ok(earlyFeatureCard('medieval-burano-pievi', 'c1160', undefined, locale).includes(fishers))
    assert.doesNotMatch(card('c1200', 'torcello').text[locale], /1247/)
    assert.match(card('c1346', 'torcello').text[locale], /9 (April|aprile) 1247.*Stefano Natali/)
  }
})

test('Torcello readings change only the first church note, date, date grade and citations', () => {
  const id = 'torcello-cathedral-first'
  const withoutReading = ({ properties, sources }) => ({
    properties: Object.fromEntries(Object.entries(properties).filter(([key]) => !['note', 'date', 'dateGrade', 'sourceIds'].includes(key))),
    sources,
  })
  for (const era of ['c700', 'c840']) {
    const sites = earlySiteFeatures(era).features.map(feature => feature.properties)
    assert.equal(sites.find(site => site.id === id).date_grade, 'C')
    const record = (site, inscription) => earlySiteRecord(site, era, undefined, undefined, inscription)
    const baseline = sites.map(site => record(site.id, 'gelichi'))
    for (const locale of ['en', 'it']) {
      const card = earlyFeatureCard(id, era, undefined, locale)
      assert.equal(card, earlyFeatureCard(id, era, undefined, locale, '', 'lazzarini-pertusi'))
      assert.match(card, locale === 'it'
        ? /1° settembre al 5 ottobre 639.*grado A riguarda solo la data della dedicazione.*1895.*reimpiego.*ambulacro.*facciata.*Torcello \(C\).*pavimento.*\(C\)/
        : /1 September to 5 October 639.*Grade A applies only to the dedication date.*1895.*reused.*ambulatory.*façade.*Torcello remains inferred \(C\).*floor \(C\)/)
      assert.ok(card.includes('3734543/1/VENEZIA%208%20DE%20RUBEIS.pdf'))
      // De Rubeis also co-wrote the 2020 wall study, which every reading cites. Only the default cites the inscription paper.
      for (const alternative of ['gelichi', 'cessi']) {
        const study = escape(record(id, alternative).sources['torcello-fabric-2020'].title)
        const other = earlyFeatureCard(id, era, undefined, locale, '', alternative)
        assert.ok(other.includes(study))
        assert.doesNotMatch(other.replaceAll(study, ''), /De Rubeis|DE%20RUBEIS/)
      }
    }
    for (const [inscription, grade, texts] of [
      ['lazzarini-pertusi', 'A', {
        en: ['639 (dedication under this reading)', /link to Torcello remains inferred/],
        it: ['639 (dedicazione secondo questa lettura)', /Restano ipotetiche[^.]*attribuzione a Torcello/],
      }],
      ['cessi', 'C', {
        en: ['Late seventh or early eighth century', /reused at Torcello.*1944[^.]*could not be checked directly online/],
        it: ['Fine del VII o inizio dell’VIII secolo', /reimpiegata a Torcello.*Non è stato possibile consultare direttamente online[^.]*Cessi del 1944/],
      }],
      ['gelichi', 'C', {
        en: ['Late seventh or early eighth century', /questions the stone’s origin and authenticity/],
        it: ['Fine del VII o inizio dell’VIII secolo', /mette in dubbio la provenienza e l’autenticità della pietra/],
      }],
    ]) {
      for (const [index, site] of sites.entries()) {
        const selected = record(site.id, inscription)
        if (site.id === id) assert.deepEqual(withoutReading(selected), withoutReading(baseline[index]))
        else assert.deepEqual(selected, baseline[index])
      }
      const { sources, properties } = record(id, inscription)
      for (const [locale, [date, text]] of Object.entries(texts)) {
        const card = earlyFeatureCard(id, era, undefined, locale, '', inscription)
        assert.match(card, text)
        assert.ok(card.includes(`${date} · ${grade}`))
        assert.match(card, locale === 'it' ? /<dt>Data<\/dt><dd>C<\/dd>/ : /<dt>Date<\/dt><dd>C<\/dd>/)
        for (const sourceId of properties.sourceIds) assert.ok(card.includes(escape(sources[sourceId].url)))
      }
    }
  }
})

test('the northern 421 reader labels inapplicable roofs and keeps current notes with historical reports', () => {
  const prefix = '/reviews/district-audits/northern-lagoon-421'
  for (const locale of ['en', 'it']) {
    const eras = editions(locale)
    const find = id => eras.find(era => era.id === id)
    const review = id => earlyReview(find(id), readState('?era=' + id, eras, allPlaces), locale)
      .match(/<section data-area-id="northern-lagoon">[\s\S]*?<\/section>/)[0]
    const north = review('421')
    assert.match(north, locale === 'it'
      ? /Edizione attuale.*[\s\S]*12 indicatori di sito e 24 unità di terreno/
      : /Current release.*[\s\S]*12 site markers and 24 terrain cells/)
    assert.match(north, locale === 'it'
      ? /Rimossa la precedente sponda di Sparesera.*trincea scavata/
      : /former Sparesera bank removed.*excavated trench/)
    assert.match(north, /San Francesco del Deserto/)
    assert.doesNotMatch(north, /31-cell|31 unità|common excavation reference|riferimento di scavo comune/)
    assert.doesNotMatch(review('c540'), /Current release|Edizione attuale/)
    // The links follow the recorded decisions, so the coordinator can record the stage reruns.
    for (const stage of ['research', 'artist', 'editor', 'independent']) {
      const { record } = reviewRecords['northern-lagoon/421'][stage]
      assert.ok(record.startsWith(prefix))
      assert.ok(north.includes(`href="${record}">${locale === 'it' ? 'Rapporto storico' : 'Historical review report'}</a>`), stage)
    }

    const roof = locale === 'it' ? 'Tetto' : 'Roof'
    const na = locale === 'it' ? 'Non applicabile' : 'Not applicable'
    const site = id => earlyFeatureCard(id, '421', undefined, locale)
    const cell = earlyLandscapeCard('421-torcello-occupation-1', find('421'), { water: 'working' }, locale)
    for (const card of [cell, site('altinum-theatre'), site('san-francesco-north-bank-palisades')])
      assert.ok(card.includes(`<dt>${roof}</dt><dd>${na}</dd>`), card)
    for (const id of ['altinum-odeon', 'altinum-harbour-gate', 'altinum-episcopal-church-site',
      'ammiana-late-roman-villa', 'lio-piccolo-timber-building'])
      assert.ok(site(id).includes(`<dt>${roof}</dt><dd>D</dd>`), id)
  }
})

test('Sparesera distinguishes the possible warehouse, later court and schematic terrain', () => {
  const timber = 'lio-piccolo-timber-building'
  const court = 'lio-piccolo-brick-courtyard'
  const bank = 'c540-lio-piccolo-bank-1'
  for (const [eraId, expected] of [['421', [timber]], ['c540', [court, 'lio-piccolo-salt-works', 'lio-piccolo-fish-pond']], ['c700', []], ['c840', []]]) {
    assert.deepEqual(earlySiteFeatures(eraId).features
      .filter(({ properties }) => properties.site === 'lio-piccolo').map(({ properties }) => properties.id), expected)
  }
  for (const locale of ['en', 'it']) {
    const eras = editions(locale)
    const era540 = eras.find(era => era.id === 'c540')
    const italian = locale === 'it'
    const timberCard = earlyFeatureCard(timber, '421', undefined, locale)
    assert.match(timberCard, italian ? /battuti d’argilla.*cubetti di cotto.*tramezzi mal conservati/ : /beaten-clay floors.*terracotta cubes.*poorly preserved partitions/)
    assert.match(timberCard, italian ? /di servizio.*Restano incerti i pavimenti in uso.*421/ : /service functions.*floor surfaces in use.*421 remain uncertain/)
    const courtCard = earlyFeatureCard(court, 'c540', undefined, locale)
    assert.match(courtCard, italian ? /possibile magazzino/ : /possible warehouse/)
    assert.match(courtCard, italian ? /vani e pavimenti.*fuori uso/ : /rooms and floors.*went out of use/)
    assert.match(courtCard, italian ? /Resta incerto.*uso di servizio.*540/ : /service use.*540 remains uncertain/)
    assert.match(courtCard, italian ? /<dt>Tetto<\/dt><dd>Non applicabile/ : /<dt>Roof<\/dt><dd>Not applicable/)
    const salt = earlyFeatureCard('lio-piccolo-salt-works', 'c540', undefined, locale)
    assert.match(salt, italian ? /2026.*pesca.*allevamento ittico.*958/ : /2026.*fishing.*fish farming.*958/)
    for (const id of ['421', 'c540', 'c700']) {
      const era = eras.find(e => e.id === id)
      const state = readState(`?era=${id}&place=early-lio-piccolo`, eras, allPlaces)
      const place = placeForEra(era, state.place, locale)
      const story = earlyStory(era, place, nearestObservation(place, era.year), state, locale, '/')
      if (id === '421') assert.match(story, italian ? /sale resta da dimostrare/ : /held salt is unproven/)
      if (id === 'c540') assert.match(story, italian ? /illustrano due ipotesi/ : /illustrate two hypotheses/)
      if (id === 'c700') assert.match(story, italian ? /abbandono.*VI secolo o nel VII/ : /abandonment.*sixth century or in the seventh/)
      for (const work of ['lio-piccolo-salt-works', 'lio-piccolo-fish-pond']) {
        assert.equal(story.includes(`data-review-feature="${work}"`), id === 'c540')
      }
    }
    for (const water of waterLevels) {
      const card = earlyLandscapeCard(bank, era540, { water }, locale)
      assert.match(card, italian ? /Dintorni del sito di Lio Piccolo/ : /Lio Piccolo site vicinity/)
      assert.match(card, italian ? /Il poligono è schematico/ : /The terrain patch is schematic/)
    }
  }
})

test('Murano distinguishes early reclamation, named inhabitants, the parish and later glassmaking', () => {
  for (const locale of ['en', 'it']) {
    const place = era => placeForEra(era, 'early-murano', locale)
    const entry = era => place(era).observations[0]
    const note = era => entry(era).text[locale]
    assert.equal(place('421'), undefined)
    const era540 = editions(locale).find(item => item.id === 'c540')
    const story = earlyStory(era540, place('c540'), entry('c540'), { water: 'working' }, locale, '/')
    assert.ok(story.includes(`<span>${era540.label}</span>${copy[locale].early.editionEvidence}`))
    assert.doesNotMatch(story, /<span>540<\/span>/)
    for (const era of ['c540', 'c700', 'c840']) assert.equal(place(era).type, 'locator')
    assert.match(note('c540'), locale === 'it' ? /VI secolo.*posteriore al 540/ : /sixth century.*after 540/)
    assert.match(note('c700'), locale === 'it' ? /VII.*IX secolo.*casse di colmata/ : /seventh.*ninth century.*fill boxes/)
    assert.match(note('c840'), locale === 'it' ? /Amorianis.*24.*trent’anni/ : /Amorianis.*24.*thirty years/)
    assert.equal(entry('c840').url, 'https://fontesistrie.eu/840_PL')
    assert.match(note('c1000'), /999.*Santa Maria.*979–991.*Martinus Diesenove.*958.*De Arcones/)
    const grant = earlyLandscapeCard('c1000-murano-salt-pans-1', editions(locale).find(item => item.id === 'c1000'), { water: 'working' }, locale)
    assert.match(grant, locale === 'it'
      ? /Barbarano.*dopo il 958.*Nessuno dei tre perimetri/s
      : /Barbarano.*after 958.*None of the three outlines/s)
    for (const era of ['c1000', 'c1050', 'c1100', 'c1120']) {
      const card = earlyFeatureCard('murano-santa-maria-early-church', era, undefined, locale)
      assert.ok(card.includes('documenti-veneziani-venezia-34/'))
      assert.match(card, /999/)
    }
    assert.match(note('c1200'), /1141/)
    assert.doesNotMatch(note('c1200'), /1291|Conterie/)
    assert.match(note('c1346'), /1291.*1346/)
  }
})

test('northern place notes open the edition’s archaeological record and retain the report link', () => {
  // At c. 1000 the Torcello card opens the ninth-century church where the site packet draws it for that edition.
  const torcello1000 = earlySiteRecord('torcello-cathedral-first', 'c1000') ? 'torcello-cathedral-first' : null
  const cases = [
    ['altinum', ['altinum-episcopal-church-site', 'altinum-episcopal-church', 'altinum-episcopal-spoliation']],
    ['torcello', ['torcello-late-roman-occupation', 'torcello-west-occupation', 'torcello-cathedral-first',
      'torcello-cathedral-first', torcello1000, 'torcello-cathedral-orseolo', 'torcello-cathedral-orseolo', 'torcello-cathedral-orseolo',
      'torcello-cathedral-orseolo', 'torcello-cathedral-orseolo', 'torcello-cathedral-orseolo']],
    ['ammiana', ['ammiana-late-roman-villa', 'ammiana-reclamation', 'ammiana-cemetery',
      null, null, null, null, null, null, 'ammiana-benedictine-site', 'ammiana-benedictine-site']],
    ['lio-piccolo', ['lio-piccolo-timber-building', 'lio-piccolo-brick-courtyard']],
    ['san-francesco-del-deserto', ['san-francesco-north-bank-palisades', 'san-francesco-north-bank-palisades-uncertain',
      null, null, null, null, null, null, null, null, 'san-francesco-minorite-site']],
    ['murano', [null, null, null, null, 'murano-santa-maria-early-church', 'murano-santa-maria-early-church',
      'murano-santa-maria-early-church', 'murano-santa-maria-early-church', 'medieval-murano-donato-apse', 'medieval-murano-donato-ground', 'medieval-murano-donato-ground']],
    ['equilo', []],
    ['cittanova', []],
  ]
  for (const locale of ['en', 'it']) {
    const eras = editions(locale)
    const early = eras.filter(era => era.mode === 'early')
    for (const [placeName, records] of cases) {
      for (const [index, era] of early.entries()) {
        const placeId = 'early-' + placeName
        const place = placeForEra(era, placeId, locale)
        if (!place) {
          assert.ok(!records[index])
          continue
        }
        assert.equal(place.district, locale === 'it' ? 'Laguna settentrionale' : 'Northern lagoon')
        const state = readState(`?era=${era.id}&place=${placeId}`, eras, allPlaces)
        const observation = nearestObservation(place, era.year)
        const markup = earlyStory(era, place, observation, state, locale, '/')
        assert.ok(markup.includes(`class="citation" href="${escape(observation.url)}"`))
        const id = records[index]
        assert.equal(markup.match(/data-review-feature="([^"]+)"/)?.[1], id || undefined, `${placeId}, ${era.id}`)
        if (era.id === 'c840' && ['altinum', 'ammiana'].includes(placeName)) {
          assert.ok(markup.includes(escape(copy[locale].early.orientationPoint)))
          if (placeName === 'ammiana') assert.ok(markup.includes('href="https://fontesistrie.eu/840_PL"'))
        }
        if (!id) continue

        const { properties, sources } = earlySiteRecord(id, era.id, state.reading, undefined, state.inscription)
        const review = earlyReview(era, state, locale, id)
        assert.ok(review.includes(`value="${id}" selected`))
        assert.ok(review.includes(`<p>${escape(properties.note[locale])}</p>`))
        for (const sourceId of properties.sourceIds) assert.ok(review.includes(`href="${escape(sources[sourceId].url)}"`))
      }
    }
  }
})

test('Ammiana’s first two editions show dated locators with source limits in both languages', () => {
  const placeId = 'early-ammiana'
  const phases = [
    ['421', 'ammiana-late-roman-villa', ['ammiana-2007-early-layers', 'ammiana-rosada-zabeo'],
      /beaten-lime surface.*exposure in 421 are uncertain.*tesserae.*redeposited.*grade D/,
      /battuto di calce.*se fosse in vista nel 421.*tessere musive.*ridepositati.*grado D/],
    ['c540', 'ammiana-reclamation', ['ammiana-reclamation-summary', 'ammiana-castratium-gelichi', 'ammiana-modrzewska-2016'],
      /reclamation after flooding.*house remained in use.*seventh or eighth century.*uncertain \(grade D\)/,
      /bonifica nel VI secolo.*casa rimase in uso.*VII o VIII secolo.*intorno al 540 \(grado D\)/],
  ]
  for (const [eraId, id, sourceIds, en, it] of phases) {
    const { properties, sources } = earlySiteRecord(id, eraId)
    // The possible villa had a roof whose form is unknown. Reclaimed ground has none.
    assert.deepEqual(properties.grades, {
      position: 'C', footprint: 'D', height: 'D', roof: eraId === '421' ? 'D' : 'N', appearance: 'D', date: 'C',
    })
    assert.deepEqual(appearanceFieldsFor(eraId, id), [])
    const eras = editions('en')
    for (const water of waterLevels) {
      const state = readState(`?era=${eraId}&view=3d&place=${placeId}&water=${water}`, eras, allPlaces)
      assert.deepEqual([state.era, state.place, state.view, state.water], [eraId, placeId, '3d', water])
      const style = earlyStyle(state.era, { water: state.water })
      const sites = style.sources['early-sites'].data.features
      const local = sites.filter(feature => feature.properties.site === 'san-lorenzo-di-ammiana')
      assert.deepEqual(local.map(feature => feature.properties.id), [id])
      assert.equal(local[0].properties.height, 0)
      const polygon = { type: 3, properties: local[0].properties }
      const layers = style.layers
      assert.ok(featureFilter(layers.find(layer => layer.id === 'early-site').filter).filter({ zoom: 17 }, polygon))
      assert.ok(!featureFilter(layers.find(layer => layer.id === 'early-site-volume').filter).filter({ zoom: 17 }, polygon))
    }
    for (const [locale, evidence] of [['en', en], ['it', it]]) {
      const card = earlyFeatureCard(id, eraId, undefined, locale)
      assert.match(card, evidence)
      for (const sourceId of sourceIds) assert.ok(card.includes(`href="${escape(sources[sourceId].url)}"`))
    }
  }
})

test('Ammiana distinguishes the age of reused amphorae, burials and habitation', () => {
  for (const locale of ['en', 'it']) {
    const it = locale === 'it'
    const graves = earlyFeatureCard('ammiana-cemetery', 'c700', undefined, locale)
    assert.match(graves, it ? /Anfore del VI secolo.*VIII o IX secolo/ : /Sixth-century amphorae.*eighth or ninth century/)
    const note = id => placeForEra(id, 'early-ammiana', locale).observations[0]
    assert.match(note('c840').text[locale], it ? /lastra di pietra.*isole vicine/ : /stone slab.*neighbouring islands/)
    assert.equal(note('c840').url, 'https://fontesistrie.eu/840_PL')
    const { sources } = earlySiteRecord('ammiana-cemetery', 'c700')
    for (const id of ['c540', 'c700', 'c840', 'c1000', 'c1050']) {
      assert.ok(note(id).citations.some(c => c.url === sources['ammiana-modrzewska-2016'].url))
    }
    for (const id of ['c1000', 'c1050']) {
      assert.match(note(id).text[locale], it ? /uso funerario.*XI secolo/ : /burial use.*eleventh century/)
    }
  }
})

test('Ammiana’s medieval stories distinguish founding from occupation and keep the locator grades', () => {
  const id = 'ammiana-benedictine-site'
  const placeId = 'early-ammiana'
  const phases = {
    c1200: { en: /In 1185 .* to found a Benedictine nunnery/, it: /Nel 1185 .* perché fondassero un monastero benedettino femminile/ },
    c1346: { en: /still on the islet around 1346\. They left in 1438/, it: /Intorno al 1346 .* sull’isolotto, che lasciarono nel 1438/ },
  }
  for (const era of ['421', 'c540', 'c700', 'c840']) {
    assert.equal(earlySiteRecord(id, era), undefined)
  }
  for (const [eraId, phase] of Object.entries(phases)) {
    const { properties } = earlySiteFeatures(eraId).features.find(feature => feature.properties.id === id)
    assert.equal(properties.kind, 'block')
    assert.equal(properties.height, 0)
    assert.deepEqual(properties.grades, {
      position: 'C', footprint: 'D', height: 'D', roof: 'D', appearance: 'D', date: 'C',
    })
    assert.deepEqual(appearanceFieldsFor(eraId, id), [])
    const record = earlySiteRecord(id, eraId)
    const en = earlyFeatureCard(id, eraId, undefined, 'en')
    const it = earlyFeatureCard(id, eraId, undefined, 'it')
    for (const sourceId of ['ammiana-excavations', 'ammiana-2007-uts1000', 'ammiana-moine-plan', 'ammiana-fishery-1195']) {
      const link = `href="${escape(record.sources[sourceId].url)}"`
      assert.ok(en.includes(link))
      assert.ok(it.includes(link))
    }
    assert.match(en, /In 2007 .* foundations and a few courses .* identification of the church among the excavated remains is uncertain/)
    assert.match(it, /Nel 2007 .* fondazione e per pochi corsi in alzato.*incerta l’identificazione della chiesa fra le strutture scavate/)
    for (const locale of ['en', 'it']) {
      const eras = editions(locale)
      const era = eras.find(item => item.id === eraId)
      const place = placeForEra(era, placeId, locale)
      const observation = nearestObservation(place, era.year)
      const state = readState(`?era=${eraId}&place=${placeId}`, eras, allPlaces)
      const story = earlyStory(era, place, observation, state, locale, '/')
      assert.equal(observation.year, era.year)
      assert.match(story, phase[locale])
      assert.ok(story.includes(`data-review-feature="${id}"`))
    }
  }
})

test('the Lido Bianco deed and the count at Sant’Andrea appear only after 1200', () => {
  for (const locale of ['en', 'it']) {
    const card = era => placeForEra(era, 'early-ammiana', locale).observations[0]
    assert.doesNotMatch(card('c1200').text[locale], /Lido Bianco|61 |1273/)
    const later = card('c1346')
    assert.match(later.text[locale], /1273.*San Felice.*Lido Bianco.*61 .*1232.*Sant’Andrea/)
    assert.match(later.text[locale], locale === 'it' ? /badessa di San Lorenzo/ : /abbess of San Lorenzo/)
    assert.match(later.text[locale], locale === 'it' ? /Resta incerta la data del trasferimento/ : /moved to Venice remains uncertain/)
    for (const page of [332, 342, 343, 345, 352]) {
      assert.ok(later.citations.some(c => c.url.endsWith('bsb10004161?page=' + page)))
    }
  }
})

test('the protection of San Felice is dated from the closing formula and the regest', () => {
  for (const locale of ['en', 'it']) {
    const it = locale === 'it'
    const card = (era, id) => placeForEra(era, 'early-' + id, locale).observations[0]
    const nuns = card('c1200', 'ammiana')
    assert.match(nuns.text[locale], /1185.*1180.*Sant’Andrea.*1195.*24 soldi.*1198.*San Felice/)
    assert.doesNotMatch(nuns.text[locale], /1205|1232|1273/)
    for (const page of [350, 351, 354]) assert.ok(nuns.citations.some(({ url }) => url.endsWith('page=' + page)))
    const city = card('c1200', 'altinum')
    assert.match(city.text[locale], it ? /17 ottobre 1198.*San Felice.*Santo Stefano/ : /17 October 1198.*San Felice.*Santo Stefano/)
    for (const place of [city, nuns]) {
      const urls = [place.url, ...place.citations.map(({ url }) => url)]
      assert.ok(urls.some(url => url.endsWith('page=340')))
      assert.ok(urls.some(url => url.endsWith('page=342')))
      assert.ok(urls.some(url => url.includes('RegestaPontificumRomanorumVol.1/page/n51/')))
    }
    const late = card('c1346', 'altinum')
    assert.equal(late.year, 1346)
    assert.match(late.text[locale], it ? /1198.*incerto.*1346/ : /1198.*leaves open.*1346/)
  }
})

test('Torcello terrain cards distinguish 421 occupation from the later port', () => {
  for (const [locale, occupation, port] of [
    ['en', 'Torcello occupation vicinity', 'Torcello settlement and port shore'],
    ['it', 'Area della frequentazione a Torcello', 'Abitato e riva portuale di Torcello'],
  ]) {
    const era = id => editions(locale).find(edition => edition.id === id)
    for (const water of ['low', 'working', 'high']) {
      const options = { water, terrainReference: false }
      const early = earlyLandscapeCard('421-torcello-occupation-1', era('421'), options, locale)
      const later = earlyLandscapeCard('c540-torcello-port-1', era('c540'), options, locale)
      assert.ok(early.includes(`<h2>${occupation}</h2>`))
      assert.ok(early.includes(earlyLandscapeSources['torcello-occupation'].url))
      assert.ok(later.includes(`<h2>${port}</h2>`))
    }
  }
})

test('Altinum separates the Roman landing from later bank works and finds at Valle Rossa', () => {
  for (const locale of ['en', 'it']) {
    const it = locale === 'it'
    const eras = editions(locale)
    for (const id of ['421', 'c540']) {
      const era = eras.find(e => e.id === id)
      const state = readState(`?era=${id}&place=early-altinum`, eras, allPlaces)
      const place = placeForEra(era, state.place, locale)
      const story = earlyStory(era, place, nearestObservation(place, era.year), state, locale, '/')
      assert.ok(story.includes('href="https://hdl.handle.net/10278/5118007"'))
      if (id === '421') assert.match(story, it ? /II secolo.*ovest.*V secolo/ : /second century.*Fifth-century.*west/)
      else assert.match(story, it ? /Valle Rossa.*VI e VII.*III o IV/ : /Valle Rossa.*sixth and seventh.*third or fourth/)
      const gate = earlyFeatureCard('altinum-harbour-gate', id, undefined, locale)
      assert.match(gate, it ? /II secolo.*fornace da calce.*magazzino/ : /second century.*lime kiln replaced the warehouse/)
      const canal = earlyFeatureCard('altinum-canal-alignment', id, undefined, locale)
      assert.match(canal, it ? /tratti distinti.*incerto.*421.*540/ : /different stretches.*uncertain.*421.*540/)
    }
  }
})

test('Altinum distinguishes the church from the repeated removal of forum stone', () => {
  for (const locale of ['en', 'it']) {
    const eras = editions(locale)
    for (const id of ['421', 'c540', 'c700', 'c840']) {
      const era = eras.find(e => e.id === id)
      const state = readState(`?era=${id}&place=early-altinum`, eras, allPlaces)
      const place = placeForEra(era, state.place, locale)
      const story = earlyStory(era, place, nearestObservation(place, era.year), state, locale, '/')
      if (id === 'c840') {
        assert.match(story, /Ad-Altino-riemergono-il-foro/)
        assert.match(story, /scavi-altino-prima-campagna-foro/)
        assert.match(story, locale === 'it' ? /prima sia dopo il VII secolo.*Mille.*via Annia/ : /before and after the seventh century.*1000.*Via Annia/)
      } else {
        assert.match(story, /archeomedia.net\/altino-ve-la-chiesa/)
        assert.match(story, /Altino-riaffiora-la-citta-sepolta/)
        if (id === 'c700') assert.match(story, locale === 'it' ? /639.*fine del secolo.*fasi distinte/ : /639.*end of the century.*separate stages/)
        else assert.match(story, /30 × 20 m.*32 × 20 m/)
      }
    }
  }
})

test('the 421 Altinum place card shows the Campo Rialto evidence and excavation report', () => {
  const report = 'https://iris.unive.it/retrieve/faa5a7ff-4d21-40f6-9672-81075f2d666e/FOLDER-it-2023-575.pdf'
  const notes = {
    en: 'Excavated sections beneath the Roman quarter at Campo Rialto record at least 70 cm of levelling fill, provisionally dated to the early Imperial period. The raising predates 421. The extent of the fill and the elevation of the ground surface in 421 remain uncertain.',
    it: 'Nelle sezioni di scavo sotto il quartiere romano di Campo Rialto sono documentati almeno 70 cm di riporti di livellamento, datati in via preliminare alla prima età imperiale. Il rialzamento precede il 421. L’estensione dei riporti e la quota del piano di calpestio nel 421 restano incerte.',
  }
  const road = {
    en: 'At Campo Rialto, east of the monumental quarter, a 20 × 14.5 m apsed building probably still stood in 421. Excavators found a few paving blocks from a Roman road resurfacing and compact clay at both edges of the road. The clay may have been a walking surface or bedding for paving. The excavators place the final stripping of the road and the quarter’s apsed building in a phase provisionally dated from the second half of the fifth century into the sixth. The road surface and its margins around 421 remain uncertain.',
    it: 'A Campo Rialto, a est del quartiere monumentale, un edificio absidato di 20 × 14,5 m era probabilmente ancora in piedi nel 421. Gli scavatori hanno rinvenuto alcuni basoli di un rifacimento della strada romana e argilla compatta su entrambi i margini. L’argilla poteva costituire un piano di calpestio o servire da sottofondo per una pavimentazione. Gli scavatori collocano la spoliazione finale della strada e dell’edificio absidato del quartiere in una fase datata in via preliminare tra la seconda metà del V e il VI secolo. La superficie della strada e dei suoi margini intorno al 421 resta incerta.',
  }
  for (const locale of ['en', 'it']) {
    const eras = editions(locale)
    for (const [eraId, placeId] of [['421', 'early-altinum'], ['c540', 'early-altinum'], ['c700', 'early-altinum'], ['421', 'early-torcello']]) {
      const state = readState(`?era=${eraId}&place=${placeId}`, eras, allPlaces)
      const era = eras.find(item => item.id === state.era)
      const place = placeForEra(era, state.place, locale)
      const markup = earlyStory(era, place, nearestObservation(place, era.year), state, locale, '/')
      const showNote = eraId === '421' && placeId === 'early-altinum'
      assert.equal(markup.includes(`<p>${escape(notes[locale])}</p>`), showNote)
      assert.equal(markup.includes(`<p>${escape(road[locale])}</p>`), showNote, `${locale} ${eraId} ${placeId}`)
      assert.equal(markup.includes(`href="${report}"`), showNote)
    }
  }
  assert.ok(!earlySiteFeatures('421').features.some(({ properties }) => properties.id.includes('campo-rialto')))
})

test('the c. 540 Ghiacciaia card places Campo Rialto east of the monumental quarter and keeps its road fabric, stripping and possible continued use', () => {
  const id = 'altinum-campo-rialto-late'
  const { sources } = earlySiteRecord(id, 'c540')
  for (const [locale, road, stripping, swatch] of [
    ['en', 'The excavators suggest that the road may have remained in use into the sixth century.', /Painted wall plaster and marble fragments came from the stripping fills/, /Ghiacciaia\/Campo Rialto lies in this locality, east of the monumental quarter/],
    ['it', 'Secondo gli scavatori, la strada potrebbe essere stata ancora in uso nel VI secolo.', /Dai riempimenti delle trincee di spoliazione provengono intonaci parietali dipinti e frammenti di marmo/, /Ghiacciaia\/Campo Rialto, si trova in questa località, a est del quartiere monumentale/],
  ]) {
    const markup = earlyFeatureCard(id, 'c540', 'forlati', locale)
    assert.ok(markup.includes(road))
    assert.match(markup, stripping)
    assert.match(markup, swatch)
    assert.doesNotMatch(markup, /Roman stone paving|Basolato romano/)
    assert.ok(markup.includes(`href="${sources['altinum-campo-rialto'].url}"`))
  }
})

test('sensitive terrain cards show the mapped class, uncertainty and localized datum', () => {
  for (const locale of ['en', 'it']) {
    const era = editions(locale).find(item => item.id === '421')
    const t = copy[locale].early
    for (const terrainReference of [false, true]) {
      const terrainId = terrainReference ? '1500' : era.id
      for (const water of ['low', 'working', 'high']) {
        const feature = earlyLandscape(terrainId, water).features.find(({ properties }) => properties.uncertain)
        assert.ok(feature)
        const markup = earlyLandscapeCard(feature.properties.id, era, { water, terrainReference }, locale)
        const description = t.landscapeKinds[feature.properties.classification] + ' · ' + t.landscapeKinds.uncertain
        const level = new Intl.NumberFormat(locale, { minimumFractionDigits: 2 }).format(earlySeaLevels[terrainId][water])
        assert.ok(markup.includes(`${t.waterOptions[water]} · ${level} m ZMPS`))
        assert.ok(markup.includes(`<p>${escape(description)}</p>`))
        assert.ok(markup.includes(`<p>${escape(t.waterDatum)}</p>`))
      }
    }
  }
})

test('deeper water over the open basin is distinct from a named channel', () => {
  for (const locale of ['en', 'it']) {
    // The flats of the basin are under deep water only at the high level.
    for (const [eraId, water] of [['c1160', 'high'], ['c1200', 'high'], ['c1346', 'high']]) {
      const era = editions(locale).find(item => item.id === eraId)
      const cells = earlyLandscape(eraId, water).features
      const card = zone => earlyLandscapeCard(cells.find(f => f.properties.zone === zone).id, era, { water }, locale)
      assert.ok(card('lagoon').includes(locale === 'en' ? 'Open lagoon water' : 'Acque aperte della laguna'))
      assert.ok(card('torcello-channel').includes(`<p>${copy[locale].early.landscapeKinds.channel}</p>`))
    }
  }
})

for (const eraId of ['c1200', 'c1346']) {
  test(`${eraId} basin cards state each schematic depth, credit the 2002 survey and grade the channels D`, () => {
    const survey = escape(earlyLandscapeSources.bathymetry2002.url)
    const working = earlyLandscape(eraId).features
    const channels = working.filter(({ properties }) => properties.zone === 'lagoon-channels')
    const flats = working.filter(({ properties }) => properties.zone === 'lagoon' && properties.classification !== 'channel')
    const whole = working.filter(({ properties }) => properties.zone === 'lagoon' && properties.classification === 'channel')
    assert.ok(channels.length, 'channels')
    assert.ok(flats.length, 'flats')
    for (const [locale, positionLabel, dateLabel, uncertain] of [
      ['en', 'Position', 'Date', /schematic|uncertain|unresolved|conjectur|approximate/i],
      ['it', 'Posizione', 'Data', /schematic|incert|ipotetic|ipotizzat|congettural|approssimativ/i],
    ]) {
      const era = editions(locale).find(item => item.id === eraId)
      // The depth in metres as each language writes it: 1.6 m or 1,60 m.
      const states = depth => new RegExp(`(?<![\\d.,])${String(depth).replace('.', locale === 'it' ? ',' : '\\.')}0?\\s(?:m|metres|metri)(?![\\p{L}²])(?!\\sZMPS)`, 'u')
      const grade = (label, value) => `<dt>${label}</dt><dd>${value}</dd>`
      for (const water of ['low', 'working', 'high']) {
        const card = ({ id }) => earlyLandscapeCard(id, era, { water }, locale)
        for (const cell of [...channels, ...flats]) {
          const markup = card(cell)
          const depth = Math.round(100 * (earlySeaLevels[eraId].working - cell.properties.surfaceM)) / 100
          const at = `${cell.id} ${locale} ${water}`
          assert.match(markup, states(depth), `${at}: depth ${depth}`)
          assert.ok(markup.includes(survey), `${at}: credit`)
          assert.match(cell.properties.note[locale], uncertain, `${at}: uncertainty`)
        }
        for (const cell of channels) {
          const markup = card(cell)
          assert.ok(markup.includes(grade(positionLabel, 'D')), `${cell.id} ${locale} ${water}: position`)
          assert.ok(markup.includes(grade(dateLabel, 'D')), `${cell.id} ${locale} ${water}: date`)
        }
        // A patch with no flats keeps the deeper bed, so its card gives no shallow depth.
        for (const cell of whole) assert.doesNotMatch(card(cell), states(0.25), `${cell.id} ${locale} ${water}`)
      }
    }
  })
}

test('terrain sources show the translated notes with their original citations', () => {
  for (const locale of ['en', 'it']) {
    const era = editions(locale).find(item => item.id === 'c840')
    const reference = { water: 'working', terrainReference: true }
    const panels = [
      [earlyLandscapeCard('', era, reference, locale), [
        'woodcut1500', 'sabbadino1546', 'sabbadino1556', 'sabbadino1557', 'zendrini-ports', ...earlySeaLevels['1500'].sourceIds,
      ]],
      [earlyEditionNotes(era, locale), earlySeaLevels[era.id].sourceIds],
    ]
    for (const [markup, sourceIds] of panels) {
      for (const id of sourceIds) {
        const { title, url, note } = earlyLandscapeSources[id]
        assert.ok(note[locale]?.trim(), `${id} is missing its ${locale} note`)
        assert.notEqual(note.en, note.it, id)
        assert.ok(markup.includes(`href="${escape(url)}" target="_blank" rel="noopener">${escape(title)}</a><p>${escape(note[locale])}</p>`), id)
      }
    }
  }
})

test('source notes link the license beside localized rights when available', () => {
  const citation = {
    title: 'Terrain source',
    url: 'https://example.org/terrain',
    rights: { en: 'Attribution required', it: 'Attribuzione richiesta' },
    licenseUrl: 'https://example.org/license?version=1&region=it',
  }
  for (const [locale, licenseLabel] of [['en', 'License'], ['it', 'Licenza']]) {
    const era = editions(locale).find(item => item.id === 'c540')
    const markup = earlyEditionNotes({ ...era, citations: [citation] }, locale)
    assert.ok(markup.includes(`<small>${citation.rights[locale]} · <a href="${escape(citation.licenseUrl)}" target="_blank" rel="noopener">${licenseLabel}</a></small>`))
  }
})

test('early coverage shows the recorded independent and archaeology decisions', () => {
  const { independent: decision, archaeology: recorded } = reviewRecords['rivoalto/c540']
  for (const [locale, independent, archaeology, statuses] of [
    ['en', 'Independent review', 'Archaeology review', { passed: 'Passed', 'corrections-required': 'Corrections required', pending: 'Pending' }],
    ['it', 'Revisione indipendente', 'Revisione archeologica', { passed: 'Approvata', 'corrections-required': 'Correzioni necessarie', pending: 'In attesa' }],
  ]) {
    const eras = editions(locale)
    const era = eras.find(item => item.id === 'c540')
    const state = readState('?era=c540', eras, allPlaces)
    const markup = earlyReview(era, state, locale)
    assert.ok(markup.includes(`data-review-stage="independent">${independent} · ${statuses[decision.status]} · ${escape(decision.reviewer)}`))
    assert.ok(markup.includes(decision.record))
    assert.ok(markup.includes(`data-review-stage="archaeology">${archaeology} · ${statuses[recorded?.status ?? 'pending']}`))
  }
})

test('early appearance evidence follows exact dated volumes and modeled finishes', () => {
  for (const [locale, wall, trim, roof, colour] of [
    ['en', 'Wall material', 'Trim material', 'Roof material', 'Wall colour'],
    ['it', 'Materiale dei muri', 'Materiale delle cornici', 'Materiale della copertura', 'Colore dei muri'],
  ]) {
    const fields = (id, era, reading = 'forlati', arcades = '') => {
      const markup = earlyFeatureCard(id, era, reading, locale, arcades)
      const evidence = markup.split('<details data-appearance-evidence>')[1]
      return [...(evidence ?? '').split('</dl>')[0].matchAll(/<dt>([^<]+)<[/]dt>/g)].map(match => match[1])
    }
    assert.deepEqual(fields('torcello-port-warehouse', 'c700'), [wall, roof, colour,
      locale === 'it' ? 'Materiale dell’alzato superiore' : 'Upper wall material'])
    assert.deepEqual(fields('torcello-north-timber-houses', 'c540', 'forlati', torcelloHouseReading), [wall, colour])
    assert.deepEqual(fields('ducal-basilica', 'c1200'), [wall, roof, colour])
    assert.deepEqual(fields('ducal-basilica', 'c1346'), [wall, trim, roof, colour])
    assert.deepEqual(fields('ducal-basilica-west-marble', 'c1346'), [wall, trim, colour])
    assert.deepEqual(fields('ducal-first-forlati', 'c840', 'dorigo'), [])
    assert.deepEqual(fields('lio-piccolo-brick-courtyard', 'c540'), [wall])
    assert.deepEqual(fields('ducal-gothic-basin-works', 'c1346'), [])
    assert.deepEqual(fields('ducal-basilica-west-marble', 'c1200'), [])
  }
})

test('Santi Maria e Donato cards show the marble trim, inferred at c. 1160 and recorded at c. 1200 and c. 1346', () => {
  for (const [locale, wall, trim, brick, marble, grades, carried, standing] of [
    ['en', 'Wall material', 'Trim material', 'Masonry', 'Marble', { B: 'Depicted', C: 'Inferred' },
      'The marble shafts and inlay of the standing apse are carried back to the church of 1141.', 'The apse has marble shafts and inlay.'],
    ['it', 'Materiale dei muri', 'Materiale delle cornici', 'Muratura', 'Marmo', { B: 'Raffigurato', C: 'Inferito' },
      'I fusti e gli intarsi marmorei dell’abside conservata sono riportati alla chiesa del 1141.', 'L’abside presenta fusti e intarsi in marmo.'],
  ]) {
    for (const [era, grade, note] of [['c1160', 'C', carried], ['c1200', 'B', standing], ['c1346', 'B', standing]]) {
      const card = earlyFeatureCard('medieval-murano-donato-apse', era, undefined, locale)
      const row = field => card.split(`<dt>${field}</dt>`)[1]?.split('</dd>')[0] ?? ''
      assert.ok(row(wall).includes(`<summary>${brick} · B · ${grades.B}</summary>`), `${era} ${locale} wall`)
      assert.ok(row(trim).includes(`<summary>${marble} · ${grade} · ${grades[grade]}</summary>`), `${era} ${locale} trim`)
      assert.ok(row(trim).includes(note), `${era} ${locale} trim note`)
    }
  }
})

test('San Salvador’s dated Notes distinguish the inferred straw from the documented 1365 work', () => {
  const id = 'san-salvador'
  const marker = 'data-san-salvador-appearance'
  for (const [locale, title, inference, works, mosaic, limits] of [
    ['en', 'Straw covering · C · Inferred', /Straw is therefore plausible around 1346/,
      /between September and December 1365 .*dome raised and covered with clay tiles/,
      /around 1252 .*interior of the larger vault decorated with mosaic/,
      /footprint and the dome’s earlier profile are unknown/],
    ['it', 'Copertura in paglia · C · Inferito', /La paglia è quindi plausibile per il 1346 circa/,
      /tra settembre e dicembre del 1365.*rialzare la cupola .*coprire con coppi/,
      /intorno al 1252 .*decorare a mosaico l’interno della volta maggiore/,
      /pianta della chiesa medievale e il profilo della cupola prima del rialzo restano ignoti/],
  ]) {
    const early = editions(locale).filter(era => era.mode === 'early')
    for (const era of early) {
      const notes = earlyEditionNotes(era, locale)
      assert.equal(notes.includes(marker), era.id === 'c1346', era.id)
      assert.equal(earlySiteRecord(id, era.id), undefined, era.id)
      if (era.id !== 'c1346') continue
      const card = notes.split(marker)[1].split('</details>')[0]
      assert.ok(card.includes(`San Salvador · ${title}</summary>`))
      for (const claim of [inference, works, mosaic, limits]) assert.match(card, claim)
      for (const url of [
        'https://archive.org/details/10006453bsb/page/n93/mode/1up',
        'https://archive.org/details/rerumitalicarums121card/page/304/mode/1up',
        'https://www.treccani.it/enciclopedia/le-espressioni-d-arte-gli-edifici_(Storia-di-Venezia)/',
      ]) assert.ok(card.includes(`href="${url}"`))
      assert.ok(!earlyLandscapeCard('', era, { water: 'working', terrainReference: true }, locale).includes(marker))
    }
  }
})

test('Paolino’s Notes and download accompany San Salvador in c. 1346', () => {
  const asset = '/reviews/paolino-c1346.json'
  const register = JSON.parse(readFileSync(new URL(`../public${asset}`, import.meta.url), 'utf8'))
  assert.equal(register.edition, 'c1346')
  assert.equal(register.records.length, 103)
  assert.equal(register.records.filter(record => record.role === 'fit').length, 53)
  assert.equal(register.records.filter(record => record.role === 'holdout').length, 11)
  assert.equal(register.gradePolicy.B.attribute, 'attestation')
  assert.equal(register.gradePolicy.C.attribute, 'position')

  const previousLocation = globalThis.location
  try {
    for (const prefix of ['', `/releases/${'a'.repeat(64)}`]) {
      for (const locale of ['en', 'it']) {
        globalThis.location = new URL(prefix + (locale === 'it' ? '/it/' : '/'), 'https://example.test')
        for (const era of editions(locale).filter(era => era.mode === 'early')) {
          const notes = earlyEditionNotes(era, locale)
          const sections = [...notes.matchAll(/<details data-paolino-register>.*?<\/details>/gs)]
          const hasRegister = era.id === 'c1346'
          assert.equal(sections.length, hasRegister ? 1 : 0, era.id)
          assert.equal(notes.includes(asset), hasRegister, era.id)
          assert.equal(notes.includes('data-san-salvador-appearance'), hasRegister, era.id)
          if (!hasRegister) continue

          const [section] = sections[0]
          assert.ok(section.includes(`href="${prefix}${asset}" download`))
          assert.match(section, locale === 'it' ? /JSON in inglese/ : /JSON, in English/)
          assert.match(section, locale === 'it' ? /grado B.*grado C/ : /Grade B.*Grade C/)
          const number = new Intl.NumberFormat(locale)
          for (const result of Object.values(register.expandedResults)) {
            assert.ok(section.includes(`${number.format(result.heldOutRmsM)} m`))
          }
        }
      }
    }
  } finally {
    if (previousLocation === undefined) delete globalThis.location
    else globalThis.location = previousLocation
  }
})
