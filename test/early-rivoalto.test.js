import assert from 'node:assert/strict'
import test from 'node:test'
import { createExpression, featureFilter } from '@maplibre/maplibre-gl-style-spec'
import pact from '../research/data/early-pact.json' with { type: 'json' }
import rivoalto from '../research/data/early-rivoalto.json' with { type: 'json' }
import { earlyInventory } from '../scripts/early-coverage.mjs'
import { nearestObservation, placeForEra } from '../src/catalog.js'
import { earlyCoverageRows, earlyEditionIds, earlyEditions } from '../src/early-editions.js'
import { earlyLandscape } from '../src/early-landscape.js'
import { earlyEditionNotes, earlyFeatureCard, earlyLandscapeCard, earlyStory } from '../src/early-reader.js'
import { earlySceneLandmarks } from '../src/early-reconstruction.js'
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'
import { earlyStyle } from '../src/early-style.js'
import { churchReadings, earlyBounds } from '../src/state.js'

test('the 10 Rivoalto and Olivolo cells in each of 421 and c. 540 have the audited terrain grades', () => {
  const { rows } = earlyInventory()
  for (const edition of ['421', 'c540']) {
    const row = rows.find(({ eraId, areaId }) => eraId === edition && areaId === 'rivoalto')
    assert.deepEqual(row.featureIds, [])
    assert.equal(row.landscapeFeatureIds.length, 10)
    const channelIds = [edition + '-rivoalto-channel-1', edition + '-olivolo-channel-1', edition + '-rivoalto-creeks-1', edition + '-lagoon-channels-1']
    for (const water of ['low', 'working', 'high']) {
      const features = earlyLandscape(edition, water).features.filter(({ id }) => row.landscapeFeatureIds.includes(id))
      assert.equal(features.length, 10)
      for (const { properties: { id, grades, classification } } of features) {
        assert.equal(grades.date, 'D', id)
        assert.equal(grades.roof, 'N', id)
        assert.equal(grades.position, channelIds.includes(id) ? 'D' : 'C', id)
        if (channelIds.includes(id)) assert.equal(classification, 'channel')
      }
    }
  }
  assert.ok(earlyLandscape('1500').features.some(({ properties }) => properties.grades.date === 'B'))
})

test('Rivoalto terrain, ground patches and water carry no roof grade in c. 700 and c. 840', () => {
  const { rows } = earlyInventory()
  // c. 840 also has the excavated brushwood marsh at Palazzo Priuli Manfrin.
  for (const [era, cells] of [['c700', 11], ['c840', 14]]) {
    const row = rows.find(({ eraId, areaId }) => eraId === era && areaId === 'rivoalto')
    const terrain = earlyLandscape(era).features.filter(({ id }) => row.landscapeFeatureIds.includes(id))
    assert.equal(terrain.length, cells, era)
    for (const { properties: { id, grades } } of terrain) {
      assert.equal(grades.roof, 'N', id)
      assert.equal(grades.date, id === 'c840-priuli-manfrin-marsh-1' ? 'C' : 'D', id)
      if (id.endsWith('-rivoalto-creeks-1') || id.endsWith('-lagoon-channels-1')) {
        assert.equal(grades.position, 'D', id)
      }
    }
    const ground = earlySiteFeatures(era).features.map(({ properties }) => properties)
      .filter(({ id, kind }) => row.featureIds.includes(id) && ['land', 'water'].includes(kind))
    assert.equal(ground.length, era === 'c700' ? 5 : 6, era)
    for (const { id, grades } of ground) assert.equal(grades.roof, 'N', id)
  }
})

test('Rivoalto 421 visitor notes distinguish local model sensitivity and qualify the historical evidence', () => {
  const examples = {
    en: [/2\.79 km²/, /shoreline error is unknown/, /Paduans.*choosing three consuls/, /Lagoon-wide model sensitivity/,
      /Provisional mean sea level scenarios/, /Illustrative Rivoalto tidal channel/, /Not applicable/, /later regional comparison/],
    it: [/2,79 km²/, /scarto della linea di riva è ignoto/, /padovani.*scelsero tre consoli/, /Sensibilità del modello per l’intera laguna/,
      /Scenari provvisori del livello medio del mare/, /Canale di marea schematico di Rivoalto/, /Non applicabile/, /confronto regionale successivo/],
  }
  const forti = 'https://iris.unive.it/bitstream/10278/5108607/2/Tesi_Forti_pdfA.pdf'
  for (const [locale, patterns] of Object.entries(examples)) {
    const [localArea, shore, consuls, lagoon, controls, channel, roof, cassiodorus] = patterns
    const [era, later, after] = earlyEditions(locale)
    const state = { water: 'working', reading: 'forlati', terrainReference: false }
    const markup = earlyEditionNotes(era, locale)
    for (const pattern of [localArea, shore, consuls, lagoon]) assert.match(markup, pattern)
    assert.match(markup, /72[,.]23 km²/)
    assert.match(markup, /Sanudo.*1514.*25 (March|marzo) 421/)
    assert.match(markup, /Agazzi.*1152.*Lanfranchi.*Navigaiosum/)
    for (const witness of ['arca.irht.cnrs.fr/iiif/65926/canvas/canvas-2205634/view',
      'digi.vatlib.it/view/MSS_Vat.lat.5273/0023', 'archive.org/details/idiariidimarinos17sanu/page/n242/mode/1up']) {
      assert.ok(markup.includes(witness), witness)
    }
    assert.match(markup, locale === 'en' ? /year alone.*25 March/ : /solo anno.*25 marzo/)
    assert.doesNotMatch(markup, /wikipedia\.org\/wiki\/Chiesa_di_San_Giacomo_di_Rialto/)
    for (const id of ['ponte-di-rialto', 'piazza-san-marco']) {
      const place = placeForEra(era, id, locale)
      const story = earlyStory(era, place, nearestObservation(place, era.year), state, locale, '/')
      for (const pattern of [localArea, shore, controls]) assert.match(story, pattern)
    }
    for (const dated of [era, later]) {
      const place = placeForEra(dated, 'piazza-san-marco', locale)
      const story = earlyStory(dated, place, nearestObservation(place, dated.year), state, locale, '/')
      assert.match(story, locale === 'it' ? /Riferimento sulla mappa attuale/ : /Modern orientation point/)
      assert.ok(story.includes(place.coordinateSource))
    }
    const card = (id, edition = era) => earlyLandscapeCard(id, edition, state, locale)
    assert.match(card('421-rivoalto-channel-1'), channel)
    assert.match(card('421-rivoalto-channel-1'), roof)
    assert.match(card('421-rivoalto-flats-1'), cassiodorus)
    // Before 900 the flats are one record.
    const flats = card('421-rivoalto-flats-1')
    assert.ok(flats.includes('https://fontesistrie.eu/537_CV3'))
    assert.ok(flats.includes('https://hdl.handle.net/10278/5093888'))
    assert.ok(card('421-olivolo-1').includes(forti))
    const laterChannel = card('c540-rivoalto-channel-1', later)
    assert.match(laterChannel, roof)
    assert.match(laterChannel, channel)
    assert.match(laterChannel, /c540-rivoalto-channel-1/)
    assert.ok(card('c540-olivolo-1', later).includes(forti))
    for (const [id, edition] of [['421-olivolo-1', era], ['c540-olivolo-1', later]]) {
      const olivolo = card(id, edition)
      assert.ok(olivolo.includes('https://doi.org/10.1007/s12520-025-02317-0'), id)
      assert.match(olivolo, locale === 'en'
        ? /fourth to the mid-sixth century.*Forti’s account.*mid-fifth century.*Ammerman et al\..*sixth-century or later/
        : /tra il IV e la metà del VI secolo.*Forti.*metà del V secolo.*Ammerman et al\..*VI secolo o dopo/, id)
    }
    assert.match(card('c540-rivoalto-flats-1', later), /537–538/)
    assert.match(card('c700-rivoalto-channel-1', after), roof)
    assert.doesNotMatch(card('421-altinum-1'), localArea)
    assert.doesNotMatch(earlyEditionNotes(later, locale), localArea)
    const gaps = earlyCoverageRows.find(({ areaId, eraId }) => areaId === 'rivoalto' && eraId === '421').gaps
    assert.match(gaps.map(gap => gap[locale]).join(' '), localArea)
  }
})

test('Rivoalto pins distinguish a regional description, dated timber and the inhabitants named in 840', () => {
  for (const locale of ['en', 'it']) {
    const [, coast, reclamation, ducal] = earlyEditions(locale)
    const card = (era, id, reading = 'dorigo') => {
      const place = placeForEra(era, id, locale)
      const observation = nearestObservation(place, era.year)
      assert.notEqual(observation.text[locale], era.depiction, id)
      return earlyStory(era, place, observation, { water: 'working', reading }, locale, '/').split('<div class="model-actions story-actions">')[0]
    }
    const tidal = card(coast, 'ponte-di-rialto')
    assert.match(tidal, locale === 'en' ? /537–538.*does not locate.*Rivoalto/ : /537–538.*non localizza.*Rivoalto/)
    assert.match(tidal, /fontesistrie.eu\/537_CV3/)
    const bank = card(reclamation, 'ponte-di-rialto')
    assert.match(bank, locale === 'en' ? /Malibran.*seventh century.*market/ : /Malibran.*VII secolo.*mercato/)
    assert.match(bank, /hal.science\/hal-02143854/)
    const timbers = card(reclamation, 'teatro-malibran')
    assert.match(timbers, /661\/662.*± 21/)
    assert.match(timbers, /data-review-feature="malibran-reclamation"/)
    const islands = card(ducal, 'ponte-di-rialto')
    assert.match(islands, /Rivoalti/)
    assert.match(islands, /fontesistrie.eu\/840_PL/)
    const palace = card(ducal, 'palazzo-ducale')
    assert.match(palace, /MUVE.*(10th–11th|X e XI)/)
    assert.match(palace, /data-review-feature="ducal-castrum"/)
    for (const reading of churchReadings) {
      const church = card(ducal, 'basilica-di-san-marco', reading)
      assert.match(church, /829.*San Zaccaria/)
      assert.match(church, /documenti-veneziani-venezia-4/)
      assert.ok(church.includes(`data-review-feature="ducal-first-${reading}"`))
    }
  }
})

test('Ca’ Foscari distinguishes the excavated sequence, residual coin and undated waterfront from the scenes', () => {
  for (const locale of ['en', 'it']) {
    const bank = earlyFeatureCard('ca-foscari-reclamation', 'c700', undefined, locale)
    const ground = earlyFeatureCard('ca-foscari-reclaimed-ground', 'c840', undefined, locale)
    assert.match(bank, /610–665.*690–770.*1[.,]8 m.*(natural ground|terreno naturale).*ZMPS/)
    assert.match(ground, /0[.,]2 m.*518–522.*P226.*675–780.*1[.,]3 m.*(13th century|XIII secolo).*ZMPS/)
    assert.match(ground, locale === 'en' ? /dates neither waterfront/ : /non data nessuna delle due rive/)
  }
})

test('the 2002 calibration applies to bark-edge piles, separately from the estimated rings of US1282', () => {
  for (const locale of ['en', 'it']) {
    const malibran = earlyFeatureCard('malibran-reclamation', 'c700', undefined, locale)
    const cinema = earlyFeatureCard('ex-cinema-reclamation', 'c700', undefined, locale)
    for (const card of [malibran, cinema]) {
      assert.match(card, /699 ± 21/)
      assert.match(card, /hal.science\/hal-02143854/)
    }
    assert.match(malibran, /212.*661\/662.*227.*15 (years|anni)/)
    assert.match(malibran, locale === 'en' ? /2012.*oak.*supplement.*elm/ : /2012.*quercia.*supplemento.*olmo/)
    assert.match(cinema, /691\/692.*US1282.*202–231/)
    for (const id of ['san-moise-early-church', 'san-gregorio-early-church']) {
      const card = earlyFeatureCard(id, 'c840', undefined, locale)
      assert.match(card, /36.*SAAME/)
      assert.match(card, /saame.it\/fonte\/documenti-veneziani\//)
      assert.equal(earlySiteRecord(id, 'c840').properties.grades.date, 'C')
    }
  }
})

test('Rivoalto locators and church diagrams load only in their editions with modern anchor credit', () => {
  const reclamation = [
    'ca-foscari-reclamation', 'malibran-reclamation', 'ex-cinema-reclamation', 'san-lorenzo-reclamation',
  ]
  const churches = ['san-lorenzo-early-church', 'olivolo-early-cathedral', 'san-zaccaria-early-church']
  const documentaryLocators = ['san-lorenzo-vineyards', 'olivolo-castle']
  for (const [era, ids] of [['c700', reclamation], ['c840', [...churches, ...documentaryLocators]]]) {
    const visible = earlySiteFeatures(era).features
    for (const id of ids) {
      const feature = visible.find(({ properties }) => properties.id === id)
      assert.ok(feature, id)
      const { properties, sources } = earlySiteRecord(id, era)
      assert.equal(earlySiteRecord(id, era === 'c700' ? 'c840' : 'c700'), undefined)
      const datedOnSite = [...reclamation, 'san-lorenzo-early-church', 'olivolo-castle'].includes(id)
      assert.equal(feature.properties.date_grade, datedOnSite ? 'A' : 'C', id)
      assert.equal(properties.grades.roof, churches.includes(id) ? 'D' : 'N', id)
      assert.equal(properties.height > 0, churches.includes(id), id)
      assert.ok(properties.sourceIds.some(sourceId => /ODbL 1\.0|CC0 1\.0/.test(sources[sourceId].rights)), id)
      if (documentaryLocators.includes(id)) {
        assert.equal(properties.grades.footprint, 'D', id)
        const [ring] = feature.geometry.coordinates
        assert.ok(ring.length > 5, id)
        assert.deepEqual(ring[0], ring.at(-1), id)
        if (id === 'olivolo-castle') {
          const [lon, lat] = pact.places.find(place => place.id === 'olivolo').coordinates
          const opposite = ring[(ring.length - 1) / 2]
          assert.ok(Math.abs((ring[0][0] + opposite[0]) / 2 - lon) < 1e-7)
          assert.equal(ring[0][1], lat)
        }
      }
    }
  }
})

test('Rivoalto structures dated by tree rings or radiocarbon carry date A and cite the dating study', () => {
  const dated = {
    'ca-foscari-reclamation': ['c700', 'meadows-2012-ca-foscari', /cal AD 610–665/],
    'malibran-reclamation': ['c700', 'meadows-2012-ca-foscari', /bark edge/],
    'ex-cinema-reclamation': ['c700', 'meadows-2012-ca-foscari', /US1282/],
    'san-lorenzo-reclamation': ['c700', 'meadows-2018-supplement', /stake driven into a canal bank/],
    'san-lorenzo-early-church': ['c840', 'meadows-2018-supplement', /three structural timbers.*combines two of the timbers/],
  }
  for (const [id, [era, sourceId, evidence]] of Object.entries(dated)) {
    const { properties, sources } = earlySiteRecord(id, era)
    assert.equal(properties.grades.date, 'A', id)
    assert.ok(properties.sourceIds.includes(sourceId), id)
    assert.match(properties.note.en, evidence, id)
    assert.ok(earlyFeatureCard(id, era, undefined, 'en').includes('<dt>Date</dt><dd>A</dd>'), id)
    assert.ok(earlyFeatureCard(id, era, undefined, 'it').includes(sources[sourceId].url), id)
  }
  assert.equal(earlySiteRecord('ca-foscari-reclamation', 'c700').sources['meadows-2012-ca-foscari'].url,
    'https://doi.org/10.1017/S0033822200047251')
})

const insideRings = ([x, y], rings) => {
  const insideRing = ring => ring.slice(1).reduce((inside, [x2, y2], index) => {
    const [x1, y1] = ring[index]
    return (y1 > y) !== (y2 > y) && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1 ? !inside : inside
  }, false)
  return insideRing(rings[0]) && !rings.slice(1).some(insideRing)
}
const covers = (geometry, point) => geometry.type !== 'Point' && (geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates)
  .some(rings => insideRings(point, rings))
const centroid = ([ring]) => [0, 1].map(axis =>
  ring.slice(0, -1).reduce((sum, point) => sum + point[axis], 0) / (ring.length - 1))

test('c. 700 shows the canal being filled under the later basilica, dated by finds in its fill', () => {
  const id = 'san-marco-canal-fill'
  for (const era of earlyEditionIds) assert.equal(Boolean(earlySiteRecord(id, era)), era === 'c700', era)
  const { properties, sources } = earlySiteRecord(id, 'c700')
  assert.equal(properties.kind, 'water')
  assert.deepEqual(properties.grades, {
    position: 'C', footprint: 'D', height: 'D', roof: 'N', appearance: 'C', date: 'C',
  })
  assert.equal(sources['ammerman-2017-san-marco'].url, 'https://doi.org/10.15184/aqy.2017.164')
  assert.ok(properties.sourceIds.includes('ammerman-2017-san-marco'))
  const { geometry } = earlySiteFeatures('c700').features.find(f => f.properties.id === id)
  const basilica = earlySiteFeatures('c1200').features.find(f => f.properties.id === 'ducal-basilica')
  assert.ok(covers(basilica.geometry, centroid(geometry.coordinates)))
  assert.ok(!earlyStyle('c700').sources['early-sites'].data.features.some(f =>
    f.properties.site === 'ducal-centre'))
  for (const locale of ['en', 'it']) {
    const card = earlyFeatureCard(id, 'c700', undefined, locale)
    assert.match(card, locale === 'en'
      ? /BS4.*peach stones.*AD 650 and 770.*B5.*not structural timbers.*redeposited.*course, width/
      : /BS4.*noccioli di pesca.*650 e il 770.*B5.*non legni strutturali.*giacitura secondaria.*percorso, la larghezza/)
    for (const key of properties.sourceIds) assert.ok(card.includes(sources[key].url), key)
    const c700 = earlyEditions(locale).find(era => era.id === 'c700')
    const notes = earlyEditionNotes(c700, locale)
    assert.match(notes, locale === 'en' ? /interpret as the filling of a canal/ : /interpretano come interramento di un canale/)
    assert.ok(notes.includes('https://doi.org/10.15184/aqy.2017.164'))
  }
})

test('c. 700 reclamations stay reclaimed in c. 840 unless a source records their abandonment', () => {
  const reclamations = rivoalto.features.filter(({ properties }) =>
    properties.eras.includes('c700') && properties.kind === 'land')
  assert.equal(reclamations.length, 4)
  const sites = earlySiteFeatures('c840').features
  const terrain = earlyLandscape('c840', 'working').features
  const carriedIds = []
  for (const { geometry, properties: { id, abandonmentSourceIds = [] } } of reclamations) {
    if (abandonmentSourceIds.length) {
      assert.ok(abandonmentSourceIds.every(key => rivoalto.sources[key]?.url), id)
      continue
    }
    const point = centroid(geometry.coordinates)
    const site = sites.find(feature => feature.properties.kind !== 'water' && covers(feature.geometry, point))
    const ground = terrain.find(feature => covers(feature.geometry, point))
    assert.ok(site || ground?.properties.classification === 'land', id)
    const carried = id.replace('-reclamation', '-reclaimed-ground')
    assert.deepEqual(sites.find(feature => feature.properties.id === carried)?.geometry, geometry, carried)
    carriedIds.push(carried)
  }
  const fill = (id, water) => {
    const style = earlyStyle('c840', { water })
    const { properties } = style.sources['early-sites'].data.features.find(feature => feature.properties.id === id)
    const paint = style.layers.find(layer => layer.id === 'early-site').paint['fill-color']
    return createExpression(paint).value.evaluate({ zoom: 17 }, { type: 3, properties })
  }
  for (const id of carriedIds) {
    for (const era of earlyEditionIds) assert.equal(Boolean(earlySiteRecord(id, era)), era === 'c840', id + ' ' + era)
    assert.equal(fill(id, 'low'), fill(id, 'working'), id)
    assert.notEqual(fill(id, 'high'), fill(id, 'working'), id)
    assert.match(String(fill(id, 'high')), /^rgba\(.*, 0\.16\)$/, id)
    const { properties, sources } = earlySiteRecord(id, 'c840')
    assert.equal(properties.kind, 'land', id)
    assert.deepEqual(properties.grades, {
      position: 'C', footprint: 'C', height: 'D', roof: 'N', appearance: 'C', date: 'C',
    }, id)
    assert.ok(properties.sourceIds.some(key => /ODbL 1\.0/.test(sources[key].rights)), id)
    assert.match(earlyFeatureCard(id, 'c840', undefined, 'en'), /No source reports/, id)
    assert.match(earlyFeatureCard(id, 'c840', undefined, 'it'), /Nessuna fonte riferisce/, id)
  }
  for (const locale of ['en', 'it']) {
    const c840 = earlyEditions(locale).find(era => era.id === 'c840')
    assert.match(earlyEditionNotes(c840, locale), locale === 'en' ? /reclaimed .* still shown as land/ : /bonificato .* terreno emerso/)
  }
})

test('the c. 840 Vendramin excavation is a pickable site locator across water scenarios', () => {
  const id = 'vendramin-calergi-house-site'
  for (const water of ['low', 'working', 'high']) {
    const style = earlyStyle('c840', { water })
    const { features } = style.sources['early-sites'].data
    const { properties } = features.find(f => f.properties.id === id)
    const tileFeature = { type: 3, properties }
    const matches = layerId => featureFilter(style.layers.find(layer => layer.id === layerId).filter)
      .filter({ zoom: 17 }, tileFeature)
    assert.ok(matches('early-site'))
    assert.ok(!matches('early-site-volume'))
    assert.ok(!earlySceneLandmarks('c840', features, 'dorigo', '', water).some(f => f.id === id))
    assert.deepEqual(properties.grades, {
      position: 'C', footprint: 'D', height: 'D', roof: 'N', appearance: 'D', date: 'C',
    })
    const { classification } = style.sources['early-landscape'].data.features
      .find(f => f.id === 'c840-rivoalto-north-1').properties
    assert.equal(classification, 'land')
    assert.ok(!earlyStyle('c840', { water, terrainReference: true }).sources['early-sites'])
  }
  for (const era of earlyEditionIds.filter(era => era !== 'c840')) {
    assert.equal(earlySiteRecord(id, era), undefined, era)
    assert.ok(!earlyStyle(era).sources['early-sites'].data.features.some(f => f.properties.id === id), era)
  }
  const { properties, sources } = earlySiteRecord(id, 'c840')
  for (const locale of ['en', 'it']) {
    const card = earlyFeatureCard(id, 'c840', undefined, locale)
    assert.match(card, locale === 'en'
      ? /west garden.*horizontal timbers and built hearths.*Gobbo.*ninth-century.*earliest pottery associations to the eighth and ninth centuries.*grade C.*around 700 or 840 is uncertain/
      : /giardino occidentale.*elementi lignei orizzontali e focolari strutturati.*IX secolo.*associazioni ceramiche.*grado C.*intorno al 700 o all’840/)
    for (const key of properties.sourceIds) assert.ok(card.includes(sources[key].url), key)
  }
  const row = earlyInventory().rows.find(({ eraId, areaId }) => eraId === 'c840' && areaId === 'rivoalto')
  assert.ok(row.featureIds.includes(id))
})

test('Olivolo distinguishes the western sector and revised c. 700 phases from the c. 840 features', () => {
  for (const locale of ['en', 'it']) {
    const [year700, year840] = earlyEditions(locale).filter(({ id }) => ['c700', 'c840'].includes(id))
    const story = era => {
      const place = placeForEra(era.id, 'early-olivolo', locale)
      const observation = nearestObservation(place, era.year)
      assert.equal(observation.year, era.year)
      return earlyStory(era, place, observation, { water: 'working', reading: 'dorigo' }, locale, '#terrain')
    }
    const excavation = story(year700)
    assert.match(excavation, locale === 'en'
      ? /Fozzati and Bortoletto.*western part of the excavation.*mid-seventh century/
      : /Fozzati e Bortoletto.*parte occidentale dello scavo.*metà del VII secolo/)
    assert.match(excavation, locale === 'en'
      ? /Period 1.*mid-sixth century.*Period 2.*late seventh century.*Period 3.*early eighth to early ninth century/
      : /Periodo 1.*metà del VI secolo.*Periodo 2.*fine del VII secolo.*Periodo 3.*inizio dell’VIII all’inizio del IX secolo/)
    assert.match(excavation, locale === 'en'
      ? /brick, roof tile and reused stone.*probable timber superstructure.*transition between Periods 2 and 3.*remain uncertain.*approximate locator/
      : /mattoni, tegole e pietra di reimpiego.*probabile elevato ligneo.*passaggio tra i Periodi 2 e 3.*Rimane incerto.*riferimento approssimativo/)
    assert.match(excavation, /doi\.org\/10\.1007\/s12520-025-02317-0/)
    for (const report of ['Tesi_Forti_pdfA.pdf', 'Fozzati-Bortoletto.pdf']) assert.ok(excavation.includes(report), report)
    assert.match(excavation, locale === 'en'
      ? /Forti’s account.*Period 2 from the late sixth to the early eighth century.*abandonment of the area in the second half of the eighth century/
      : /resoconto di Forti.*Periodo 2 tra la fine del VI e l’inizio dell’VIII secolo.*abbandono dell’area nella seconda metà dell’VIII secolo/)
    const notes = earlyEditionNotes(year700, locale)
    assert.match(notes, /Fozzati-Bortoletto\.pdf/)
    assert.match(notes, /anteprima-MONOARC-162-LIBRO\.pdf/)
    assert.match(notes, /Tesi_Forti_pdfA\.pdf/)
    const cathedral = story(year840)
    assert.match(cathedral, locale === 'en' ? /will of 853.*840 pact.*island as a whole/ : /testamento.*853.*patto dell’840.*isola nel suo insieme/)
    assert.match(cathedral, /saame\.it\/fonte\/documenti-veneziani-venezia-5/)
    assert.ok(!cathedral.includes('Tesi_Forti_pdfA.pdf'))
    const cathedralRecord = earlyFeatureCard('olivolo-early-cathedral', 'c840', 'dorigo', locale)
    const castleRecord = earlyFeatureCard('olivolo-castle', 'c840', 'dorigo', locale)
    assert.match(cathedralRecord, locale === 'en' ? /plan, elevation and materials are unknown/ : /Pianta, alzato e materiali.*ignoti/)
    assert.match(cathedralRecord, /saame\.it\/fonte\/documenti-veneziani-venezia-5/)
    assert.doesNotMatch(cathedralRecord, /deposit|trench|lacuna/i)
    assert.match(castleRecord, /fontesistrie\.eu\/840_PL/)
  }
})

test('ordinary 3D keeps c. 700 excavation evidence off the terrain and c. 840 Olivolo distinct across controls', () => {
  for (const reading of churchReadings) {
    for (const water of ['low', 'working', 'high']) {
      for (const era of ['c700', 'c840']) {
        const { sources } = earlyStyle(era, { water, reading })
        const sites = sources['early-sites'].data.features.filter(({ properties }) => properties.site === 'olivolo')
        assert.deepEqual(sites.map(({ properties }) => [properties.id, properties.height, properties.material_grade]),
          era === 'c700' ? [] : [['olivolo-early-cathedral', 8, 'D'], ['olivolo-castle', 0, undefined]])
        const terrain = sources['early-landscape'].data.features.filter(({ properties }) =>
          ['olivolo', 'olivolo-channel'].includes(properties.zone))
        assert.deepEqual(terrain.map(({ properties }) => [properties.zone, properties.classification]), [
          ['olivolo', 'land'], ['olivolo-channel', 'channel'],
        ])
      }
    }
  }
})

test('the c. 840 reader retains eighteen communities with attributed anchors and three text-only entries', () => {
  const [west, south, east, north] = earlyBounds
  const unlocated = []
  let inBounds = 0
  let offScene = 0
  assert.equal(pact.era, 'c840')
  assert.equal(new Set(pact.places.map(({ id }) => id)).size, 18)
  for (const { id, status, coordinates, coordinateSource, sourceIds } of pact.places) {
    assert.ok(sourceIds.every(sourceId => pact.sources[sourceId]?.rights), id)
    if (status === 'unlocated') {
      assert.equal(coordinates, null, id)
      assert.equal(coordinateSource, undefined, id)
      unlocated.push(id)
      continue
    }
    assert.equal(status, 'placed', id)
    assert.ok(!sourceIds.includes('history-walks-pact-localities'), id)
    const [lon, lat] = coordinates
    assert.ok(Number.isFinite(lon) && Number.isFinite(lat), id)
    if (lon >= west && lon <= east && lat >= south && lat <= north) inBounds++
    else offScene++
    if (sourceIds.includes('wikidata-coordinates')) {
      assert.match(coordinateSource, /^https:\/\/www\.wikidata\.org\/wiki\/Q\d+#P625$/, id)
    } else {
      assert.ok(sourceIds.includes('osm-locality-anchors'), id)
      assert.match(coordinateSource, /^https:\/\/www\.openstreetmap\.org\/(node|relation)\/\d+$/, id)
    }
  }
  assert.deepEqual(unlocated, ['metamauco', 'albiola', 'fines'])
  assert.equal(inBounds, 6)
  assert.equal(offScene, 9)
  const fossone = pact.places.find(place => place.id === 'fossone')
  assert.deepEqual(fossone.coordinates, [12.2457, 45.1099])
  assert.equal(fossone.coordinateSource, 'https://www.openstreetmap.org/node/1245604481')
  for (const locale of ['en', 'it']) {
    for (const era of earlyEditions(locale)) {
      const notes = earlyEditionNotes(era, locale)
      assert.equal(notes.includes('data-early-pact'), era.id === 'c840', era.id)
      if (era.id !== 'c840') continue
      assert.match(notes, /880.*Armatus de Luprius.*Vigilius de Geminis/s)
      assert.ok(notes.includes('https://saame.it/fonte/documenti-veneziani-venezia-6/'))
      assert.doesNotMatch(notes.match(/<details data-early-pact>.*?<\/details>/s)[0], /de Luprius|de Geminis/)
      const entry = notes.match(/<li><b>Fossone<\/b>.*?<\/li>/s)?.[0]
      assert.match(entry, /Fossiones.*999.*Fossones.*Cavanella d’Adige.*\(C\)/s)
      assert.match(entry, locale === 'it' ? /ignoto.*IX secolo/ : /ninth-century settlement is unknown/)
      assert.ok(entry.includes('https://saame.it/fonte/documenti-veneziani-venezia-35/'))
      assert.deepEqual(
        [...notes.matchAll(/<i lang="la">([^<]+)<\/i>/g)].map(match => match[1]),
        pact.places.map(({ latin }) => latin),
      )
    }
  }
})

test('San Matteo di Rialto stays in c. 1200 and c. 1346 on the gift of 1166, with a height scaled from San Nicolò', () => {
  const id = 'san-matteo-di-rialto-church'
  for (const era of earlyEditionIds) assert.equal(Boolean(earlySiteRecord(id, era)), ['c1200', 'c1346'].includes(era), era)
  const { geometry, properties } = rivoalto.features.find(feature => feature.properties.id === id)
  const [ring] = geometry.coordinates
  const metres = ([x1, y1], [x2, y2]) =>
    Math.hypot((x2 - x1) * 111320 * Math.cos(y1 * Math.PI / 180), (y2 - y1) * 111320)
  const [length, width] = [metres(ring[0], ring[1]), metres(ring[1], ring[2])]
  assert.ok(metres(centroid(geometry.coordinates), [12.3333385, 45.4387758]) < 0.05)
  // San Nicolò al Lido: nave beam seats at about 9 m in a basilica of about 23 × 14 m.
  assert.ok(properties.height >= 9 * length / 23 - 0.05 && properties.height <= 9 * width / 14)
  assert.deepEqual(properties.grades, {
    position: 'C', footprint: 'C', height: 'C', roof: 'C', appearance: 'C', date: 'B',
  })
  for (const era of ['c1200', 'c1346']) {
    for (const locale of ['en', 'it']) {
      const card = earlyFeatureCard(id, era, undefined, locale)
      assert.match(card, locale === 'en'
        ? /September 1166.*only promises a church.*1312.*1347.*No medieval plan or height is recorded/
        : /settembre 1166.*promette soltanto una chiesa.*1312.*1347.*Non è documentata alcuna pianta o altezza medievale/)
      for (const key of properties.sourceIds) assert.ok(card.includes(rivoalto.sources[key].url), key)
    }
  }
})
