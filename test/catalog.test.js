import test from 'node:test'
import assert from 'node:assert/strict'
import {
  allPlaces,
  earlyEditionIds,
  editions,
  legacyEditions,
  placeForEra,
  places,
  placesForEra,
  nearestObservation,
  normalized,
} from '../src/catalog.js'
import { earlyEditionNotes } from '../src/early-reader.js'
import { readState } from '../src/state.js'
import { validateCatalog } from '../scripts/validate.js'
import { reader } from '../src/template.js'
import { editionSlot } from '../src/evidence-editions.js'

const eras = editions('en')
test('published catalog covers the landmark inventory and both languages', () => {
  validateCatalog(eras, places)
  assert.equal(eras.filter((e) => e.mode === 'survey').length, 6)
  assert.equal(places.length, 51)
  for (const district of [
    'San Marco',
    'San Polo',
    'Cannaregio',
    'Castello',
    'Dorsoduro',
    'Santa Croce',
    'Giudecca',
  ]) {
    assert.ok(
      places.some((p) => p.district.includes(district)),
      district,
    )
  }
  for (const locale of ['en', 'it']) {
    const page = reader(locale)
    for (const p of places) assert.ok(page.includes('id="read-' + p.id + '"'))
  }
})
test('the public timeline includes eleven early editions and the city editions in slot order', () => {
  const early = ['421', 'c540', 'c700', 'c840', 'c1000', 'c1050', 'c1100', 'c1120', 'c1160', 'c1200', 'c1346']
  const legacy = ['1500', 'c1600', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']
  // Tile and tracing ranges use each edition's slot, which rises with the list (src/evidence-editions.js).
  assert.deepEqual(legacy.map(editionSlot), [0, 0.5, 1, 2, 3, 4, 5, 6, 7])
  assert.deepEqual([...earlyEditionIds], early)
  for (const locale of ['en', 'it']) {
    assert.deepEqual(editions(locale).map(({ id }) => id), [...early, ...legacy])
    assert.deepEqual(legacyEditions(locale).map(({ id }) => id), legacy)
  }
  assert.match(editions('en')[0].label, /legendary/i)
  assert.match(editions('it')[0].label, /leggendari/i)
})
test('the early map admits lagoon sites and edge labels from their dated evidence', () => {
  assert.equal(new Set(allPlaces.map(({ id }) => id)).size, allPlaces.length)
  for (const locale of ['en', 'it']) {
    assert.equal(placeForEra('421', 'early-altinum', locale).type, 'site')
    assert.equal(placeForEra('421', 'early-equilo', locale).type, 'edge')
    const earlyTorcello = placeForEra('421', 'early-torcello', locale)
    assert.equal(earlyTorcello.name, 'Torcello')
    assert.equal(earlyTorcello.type, 'locator')
    assert.match(earlyTorcello.observations[0].text[locale], locale === 'en' ? /a later phase/ : /una fase successiva/)
    assert.equal(placeForEra('c540', 'early-torcello', locale).name, 'Torcello')
    assert.equal(placeForEra('c540', 'early-torcello', locale).type, 'site')
    assert.equal(placeForEra('c540', 'early-olivolo', locale), undefined)
    assert.equal(placeForEra('c700', 'early-olivolo', locale).name, 'Olivolo')
    assert.equal(placeForEra('c700', 'early-cittanova', locale).type, 'edge')
    for (const id of ['early-malamocco', 'early-fusina', 'early-sant-ilario']) {
      assert.equal(placeForEra('c700', id, locale), undefined, id)
      assert.ok(placeForEra('c840', id, locale), id)
    }
    assert.equal(placeForEra('c840', 'early-malamocco', locale).type, 'locator')
    assert.equal(placeForEra('c840', 'early-altinum', locale).type, 'locator')
    assert.equal(placeForEra('c1200', 'early-olivolo', locale), undefined)
    assert.ok(placeForEra('c1200', 'san-pietro-di-castello', locale))
    assert.ok(placeForEra('c1346', 'basilica-dei-frari', locale))
    assert.equal(placeForEra('c1200', 'ponte-delle-guglie', locale), undefined)
    const guglie = placeForEra('c1346', 'ponte-delle-guglie', locale)
    assert.equal(guglie.type, 'structure')
    assert.match(guglie.observations[0].text[locale], /1285/)
    for (const id of earlyEditionIds) assert.equal(placeForEra(id, 'ponte-della-costituzione', locale), undefined)
  }
})
test('the northern catalog puts visitors at the dated sites and keeps the geographic locators', () => {
  const torcelloSurvey = [12.41924, 45.49854]
  const motta = [12.46167, 45.50336]
  for (const locale of ['en', 'it']) {
    const early = editions(locale).slice(0, 7)
    for (const [index, era] of early.entries()) {
      const torcello = placeForEra(era, 'early-torcello', locale)
      assert.deepEqual(torcello.coordinate, index < 2 ? torcelloSurvey : [12.4173, 45.4966])
      if (index < 2) {
        const state = readState(`?era=${era.id}&view=3d&place=${torcello.id}`, early, allPlaces)
        assert.deepEqual(state.camera, { center: torcelloSurvey, zoom: 17.7, pitch: 55, bearing: 22 })
      }
      const ammiana = placeForEra(era, 'early-ammiana', locale)
      assert.equal(ammiana.name, 'San Lorenzo di Ammiana')
      assert.ok(ammiana.aliases.includes('Ammiana'))
      assert.deepEqual(ammiana.coordinate, motta)

      const altinum = placeForEra(era, 'early-altinum', locale)
      const lio = placeForEra(era, 'early-lio-piccolo', locale)
      const desert = placeForEra(era, 'early-san-francesco-del-deserto', locale)
      assert.deepEqual(altinum.coordinate, [12.3989, 45.5464])
      assert.deepEqual(lio.coordinate, [12.4825, 45.4935])
      assert.deepEqual(desert.coordinate, [12.4169, 45.4731])
      assert.equal(lio.type, index < 2 ? 'site' : 'locator')
      assert.equal(desert.type, index < 2 || era.id === 'c1346' ? 'site' : 'locator')
    }
    const chapel = placeForEra('c1346', 'early-san-francesco-del-deserto', locale)
    assert.match(chapel.name, locale === 'en' ? /Franciscan chapel/ : /Cappella francescana/)
  }
})
test('the northern place notes follow the evidence available in each edition', () => {
  const expected = {
    altinum: [
      [/under construction.*Ground elevations.*remain uncertain at all eight sites/, /in costruzione.*quote del suolo.*incerte in tutti e otto i siti/],
      [/30 × 20 m/, /30 × 20 m/],
      [/dismantled.*first half of the seventh century/, /smantellamento.*prima metà del VII secolo/],
      [/geographic location of Altinum/, /posizione geografica di Altino/],
    ],
    torcello: [
      [/Fifth-century walls.*near the later cathedral/, /Muri del V secolo.*presso la futura cattedrale/],
      [/no quay or warehouse.*late sixth or early seventh century/, /né molo né magazzino.*fine del VI e l’inizio del VII secolo/],
      [/separate Area 6000.*plank floor.*639 inscription to Torcello remains disputed/,
        /distinto saggio dell’Area 6000.*assito.*epigrafe del 639 resta discussa/],
      [/stripping and abandonment.*early ninth century.*864–867/,
        /spoliazione e l’abbandono.*inizio del IX secolo.*864–867/],
      [/still the church of the ninth century.*Orso Orseolo began in 1008/, /ancora la chiesa del IX secolo.*avviata nel 1008/],
      [/began to rebuild in 1008 stands raised.*run past 1050/, /iniziò a ricostruire nel 1008 sorge sopraelevata.*proseguono oltre il 1050/],
      [/Orso Orseolo began rebuilding.*second phase.*campanile and Santa Fosca stand beside it.*11th century/,
        /Orso Orseolo avviò.*seconda fase.*sorgono il campanile e Santa Fosca.*XI secolo/],
      [/campanile and the martyrium of Santa Fosca.*reused Roman flanged tiles/, /campanile e il martyrium di Santa Fosca.*tegole romane ad alette/],
      [/around 1160.*campanile and the martyrium of Santa Fosca.*cathedral alone/, /intorno al 1160.*campanile e il martyrium di Santa Fosca.*sola cattedrale/],
      [/rebuilding Santa Maria Assunta in 1008/, /ricostruzione di Santa Maria Assunta nel 1008/],
      [/rebuilding Santa Maria Assunta in 1008/, /ricostruzione di Santa Maria Assunta nel 1008/],
    ],
    ammiana: [
      [/possibly a villa.*beaten-lime surface.*visible in 421 remain uncertain/,
        /forse una villa.*battuto di calce.*ciò che era visibile nel 421/],
      [/Flood marks.*sixth century.*seventh or eighth.*dry ground around 540 remains uncertain/,
        /tracce di allagamento.*VI secolo.*VII o VIII.*terreno emerso intorno al 540/],
      [/Graves.*reused for burials/, /tombe.*riutilizzate per sepolture/],
      [/pact of 840.*gap in occupation.*cemetery/, /patto dell’840.*lacuna nei livelli di abitato.*cimitero/],
      [/occupation levels again from the tenth century.*burial use/, /frequentazione dal X secolo.*uso funerario/],
      [/church after 1000.*buildings around 1050 remain uncertain/, /dopo il Mille.*edifici intorno al 1050/],
      [/church after 1000.*around 1100 remain unresolved/, /dopo il Mille.*intorno al 1100/],
      [/church after 1000.*around 1120 remain unresolved/, /dopo il Mille.*intorno al 1120/],
      [/church after 1000.*1153.*around 1160 remain unresolved/, /dopo il Mille.*1153.*intorno al 1160/],
      [/1185.*Benedictine nunnery/, /1185.*monastero benedettino femminile/],
      [/Benedictine nuns.*around 1346.*1438/, /Intorno al 1346.*monache benedettine.*1438/],
    ],
    'lio-piccolo': [
      [/seven oak posts.*clay fill in a coastal wetland.*shoreline and ground elevation.*remain uncertain/i,
        /sette pali di quercia.*riporti d’argilla in una zona umida costiera.*linea di riva locale e la quota del suolo.*incerte/],
      [/open courtyard/, /cortile aperto/],
      [/abandonment.*visible around 700 is unknown/, /abbandono.*Si ignora.*visibile intorno al 700/],
    ],
    'san-francesco-del-deserto': [
      [/excavation vicinity/, /area degli scavi/], [/survived around 540 remains uncertain/, /Resta incerto.*intorno al 540/],
      [/no dated structures/, /non mostra strutture per questo periodo/],
      [/no dated structures/, /non mostra strutture per questo periodo/],
      [/no dated structures/, /non mostra strutture per questo periodo/],
      [/no dated structures/, /non mostra strutture per questo periodo/],
      [/no dated structures/, /non mostra strutture per questo periodo/],
      [/no dated structures/, /non mostra strutture per questo periodo/],
      [/no dated structures/, /non mostra strutture per questo periodo/],
      [/no dated structures/, /non mostra strutture per questo periodo/],
      [/1233 donation/, /donazione del 1233/],
    ],
  }
  for (const [id, notes] of Object.entries(expected)) {
    for (const [index, patterns] of notes.entries()) {
      const era = eras[index]
      for (const [language, locale] of ['en', 'it'].entries()) {
        const note = nearestObservation(placeForEra(era, `early-${id}`, locale), era.year)
        assert.ok(note.year <= era.year)
        assert.match(note.text[locale], patterns[language], `${era.id} ${id} ${locale}`)
      }
    }
  }
})
test('Malamocco is a modern reference and Metamauco appears as an unlocated pact entry', () => {
  for (const locale of ['en', 'it']) {
    const era = editions(locale).find(({ id }) => id === 'c840')
    const places = placesForEra(era, locale)
    assert.ok(!places.some(({ name, aliases }) => /Metamauco|Madamauci/i.test([name, ...aliases].join(' '))))
    const modern = placeForEra(era, 'early-malamocco', locale)
    const label = locale === 'en' ? 'Present-day Malamocco' : 'Malamocco attuale'
    assert.equal(modern.name, label)
    assert.equal(modern.type, 'locator')
    assert.deepEqual(modern.coordinate, [12.3383, 45.3717])
    assert.equal(modern.observations[0].title[locale], label)
    const historicalEntry = earlyEditionNotes(era, locale).match(/<b>Metamauco<\/b>.*?<\/li>/s)?.[0]
    assert.match(historicalEntry, locale === 'en' ? /Madamauci.*Location uncertain/s : /Madamauci.*Ubicazione incerta/s)
    assert.ok(!historicalEntry.includes('place='))
  }
})
test('the stable Rialto link resolves to a landscape, the ferry crossing or the timber bridge in both languages', () => {
  const expected = {
    en: ['Rialto tidal area', 'Rialto tidal flats', 'Rivoalto banks', 'Rivoalto banks', 'Rialto forum', 'Rialto bank of 1051', 'Rialto market', 'Rialto market', 'Rialto market',
      'Rialto ferry crossing', 'Rialto bridge on piles'],
    it: ['Zona di marea di Rialto', 'Piane di marea di Rialto', 'Rive di Rivoalto', 'Rive di Rivoalto', 'Foro di Rialto', 'Riva di Rialto del 1051', 'Mercato di Rialto',
      'Mercato di Rialto', 'Mercato di Rialto', 'Traghetto di Rialto', 'Ponte di Rialto su pali'],
  }
  for (const [locale, names] of Object.entries(expected)) {
    for (const [index, era] of editions(locale).slice(0, 11).entries()) {
      const list = placesForEra(era, locale)
      const rialto = placeForEra(era, 'ponte-di-rialto', locale)
      assert.ok(list.includes(rialto))
      assert.equal(rialto.name, names[index])
      assert.equal(rialto.type, index < 10 ? 'locator' : 'structure')
      assert.equal(nearestObservation(rialto, era.year).title[locale], names[index])
      if (index < 9) {
        assert.ok(!list.some(({ name }) => /Ponte di Rialto|Palazzo Ducale|Basilica di San Marco|Teatro Malibran|San Pietro di Castello/.test(name)))
      }
    }
    assert.equal(placeForEra('421', 'piazza-san-marco', locale).type, 'future-site')
    assert.equal(placeForEra('421', 'palazzo-ducale', locale), undefined)
    assert.equal(placeForEra('c700', 'basilica-di-san-marco', locale), undefined)
    assert.equal(placeForEra('c700', 'teatro-malibran', locale).name,
      locale === 'en' ? 'Timber remains at Rialto' : 'Resti lignei a Rialto')
    assert.equal(placeForEra('c840', 'basilica-di-san-marco', locale).name,
      locale === 'en' ? 'First church of San Marco' : 'Prima chiesa di San Marco')
    assert.equal(placeForEra('c840', 'palazzo-ducale', locale).name,
      locale === 'en' ? 'Ducal enclosure' : 'Recinto ducale')
    assert.equal(placeForEra('c1000', 'palazzo-ducale', locale).name, locale === 'en' ? 'Ducal castle' : 'Castello ducale')
    assert.match(nearestObservation(placeForEra('c1000', 'basilica-di-san-marco', locale), 1000).text[locale],
      locale === 'en' ? /burned in 976.*Pietro I Orseolo/ : /bruciò nel 976.*Pietro I Orseolo/)
    assert.match(nearestObservation(placeForEra('c1000', 'ponte-di-rialto', locale), 1000).text[locale],
      locale === 'en' ? /942–959.*No bridge crossed the Grand Canal/ : /942–959.*Nessun ponte attraversava il Canal Grande/)
    const crossing = id => nearestObservation(placeForEra(id, 'ponte-di-rialto', locale), eras.find(era => era.id === id).year)
    for (const id of ['c1000', 'c1100', 'c1120', 'c1160']) {
      assert.match(crossing(id).text[locale], locale === 'en' ? /No bridge crossed.*1173 at the earliest.*1264–1265/
        : /Nessun ponte attraversava.*non prima del 1173.*1264–1265/, id)
      assert.ok(crossing(id).citations.some(({ url }) => url.includes('rerumitalicarums121card/page/313')), id)
    }
    assert.match(crossing('c1200').text[locale], locale === 'en'
      ? /paid boatmen.*quartarolo.*1264–1265.*neither bridge nor ferry.*optional reading.*on boats/
      : /pagavano i barcaioli.*quartarolo.*1264–1265.*né ponte né traghetto.*lettura facoltativa.*su barche/)
    assert.match(crossing('c1346').text[locale], locale === 'en'
      ? /timber bridge on piles.*disputed.*1264–1265.*before 1264.*1255.*1310/
      : /ponte di legno su pali.*discussa.*1264–1265.*prima del 1264.*1255.*1310/)
    for (const id of ['c1200', 'c1346']) {
      assert.match(crossing(id).url, /rerumitalicarums121card\/page\/313/, id)
      assert.deepEqual(placeForEra(id, 'ponte-di-rialto', locale).coordinate, placeForEra('today', 'ponte-di-rialto').coordinate, id)
    }
    assert.equal(placeForEra('today', 'ponte-di-rialto', locale).name, 'Ponte di Rialto')
    assert.equal(placeForEra('today', 'early-torcello', locale), undefined)
    assert.equal(placeForEra('today', 'early-torcello', locale, '421'), placeForEra('421', 'early-torcello', locale))
    assert.equal(placeForEra('today', 'early-torcello', locale, 'c540'), placeForEra('c540', 'early-torcello', locale))
  }
  assert.equal(placesForEra('1500'), places)
  assert.equal(placesForEra('today'), places)
})
test('publication rejects a duplicate ID, missing rights, and an undated story', () => {
  assert.throws(
    () => validateCatalog(eras, [places[0], places[0]]),
    /Duplicate/,
  )
  assert.throws(
    () => validateCatalog([{ ...eras[0], rights: '' }], places),
    /Incomplete source/,
  )
  assert.throws(
    () => validateCatalog(eras, [{ ...places[0], observations: [] }]),
    /Missing dated/,
  )
})
test('the closest testimony keeps its own date and aliases accept accents or apostrophes', () => {
  const place = { observations: [{ year: 1500 }, { year: 1591 }] }
  assert.equal(nearestObservation(place, 1729).year, 1591)
  assert.equal(normalized('Ca’ Rezzònico'), normalized("Ca' Rezzonico"))
})
