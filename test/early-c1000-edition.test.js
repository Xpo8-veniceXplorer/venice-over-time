import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import appearance from '../research/data/period-appearance.json' with { type: 'json' }
import { editionIds } from '../scripts/research-directory.mjs'
import { auditEarlyPolygons } from '../scripts/audit-early-polygons.mjs'
import { earlyEvidence, earlyInventory } from '../scripts/early-coverage.mjs'
import { allPlaces, editions, nearestObservation, placeForEra, places as cityPlaces, placesForEra } from '../src/catalog.js'
import { earlyEditionIds, reliefEditions } from '../src/early-editions.js'
import { earlyReviewRows } from '../src/early-review.js'
import { earlyLandmarksForEra } from '../src/early-landmark-history.js'
import { earlyLandscape } from '../src/early-landscape.js'
import { earlyEditionNotes, earlyLandscapeCard, earlyReview, earlyStory } from '../src/early-reader.js'
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'
import { earlyStyle } from '../src/early-style.js'
import { landmarkMaterialId } from '../src/engraving.js'
import { escape as h } from '../src/markup.js'
import { reviewStatus } from '../src/review-status.js'
import { churchReadings, hiddenSettlement, insideFootprint, lidoMainlandAreaEditions, readState, settlementEditions, stateURL } from '../src/state.js'
import { timelinePositions } from '../src/timeline.js'

const between = (list, name) => {
  const at = list.indexOf('c1000')
  assert.ok(at > 0, name)
  assert.equal(list[at - 1], 'c840', name)
  // c. 1050, then c. 1100, follows c. 1000 where the list has it.
  if (list.includes('c1200')) assert.equal(list[at + 1], list.includes('c1050') ? 'c1050' : list.includes('c1100') ? 'c1100' : 'c1200', name)
}

test('c. 1000 sits between c. 840 and c. 1200 wherever the editions are listed', () => {
  for (const locale of ['en', 'it']) between(editions(locale).map(({ id }) => id), 'timeline ' + locale)
  between(earlyEditionIds, 'early editions')
  between(editionIds, 'research directory')
  between(reliefEditions, 'relief editions')
  between(settlementEditions, 'conjectural houses')
  between(lidoMainlandAreaEditions, 'Lido area')
  between(Object.keys(appearance.editions), 'appearance')
  between([...new Set(earlyReviewRows.map(row => row.eraId))], 'coverage rows')
  const timeline = editions('en')
  const positions = timelinePositions(timeline.map(({ year }) => year))
  const at = timeline.findIndex(({ id }) => id === 'c1000')
  assert.equal(timeline[at].year, 1000)
  assert.ok(positions[at - 1] < positions[at] && positions[at] < positions[at + 1])
})

test('c. 1000 has the three lagoon rows, each open until its independent review passes', () => {
  const rows = earlyReviewRows.filter(row => row.eraId === 'c1000')
  assert.deepEqual(rows.map(row => row.areaId), ['rivoalto', 'northern-lagoon', 'lido-mainland-edge'])
  for (const row of rows) {
    assert.equal(row.status, row.review.independent.status === 'passed' ? 'reviewed' : 'open', row.areaId)
    for (const locale of ['en', 'it']) assert.ok(row.geometry[locale] && row.gaps.every(gap => gap[locale]), row.areaId)
  }
  // Archaeology review stays required only from 421 to c. 840 (AGENTS.md).
  const passed = { status: 'passed' }
  assert.equal(reviewStatus({ independent: passed }, 'c1000'), 'passed')
  assert.equal(reviewStatus({ independent: passed }, 'c840'), 'pending')
})

test('the c. 1000 Rivoalto row states its water-sensitive cells and area from the audit', () => {
  const terrain = auditEarlyPolygons().editions.find(({ eraId }) => eraId === 'c1000').terrain
    .filter(record => record.areaIds.includes('rivoalto'))
  const sensitive = terrain.filter(record => record.sensitive)
  const km2 = (sensitive.flatMap(record => record.polygons).reduce((sum, part) => sum + part.areaM2, 0) / 1e6).toFixed(1)
  const [limit] = earlyReviewRows.find(row => row.eraId === 'c1000' && row.areaId === 'rivoalto').gaps
  const count = { en: ['Four', 'Five', 'Six'], it: ['Quattro', 'Cinque', 'Sei'] }
  assert.ok(limit.en.includes(`${count.en[sensitive.length - 4]} of the ${terrain.length} terrain cells, covering about ${km2} km²`))
  assert.ok(limit.it.includes(`${count.it[sensitive.length - 4]} delle ${terrain.length} unità di terreno, per circa ${km2.replace('.', ',')} km²`))
})

test('the c. 1000 made ground and San Giorgio belong to the Rivoalto row', () => {
  for (const zone of ['rivoalto-made-ground', 'rivoalto-salt-pans', 'san-giorgio-ground', 'san-gregorio-marsh']) {
    assert.deepEqual(earlyEvidence({ eraId: 'c1000', id: `c1000-${zone}-1` }).areaIds, ['rivoalto'], zone)
  }
  assert.deepEqual(earlyEvidence({ eraId: 'c1000', id: 'c1000-murano-salt-pans-1' }).areaIds, ['northern-lagoon'])
})

test('southern lagoon locators separate the people of 996 and the tithe lists from mapped settlement', () => {
  for (const locale of ['en', 'it']) {
    const eras = editions(locale)
    const card = (eraId, id, type = 'locator') => {
      const era = eras.find(item => item.id === eraId)
      const place = placeForEra(era, id, locale)
      assert.equal(place.type, type)
      const entry = nearestObservation(place, era.year)
      assert.equal(entry.year, era.year)
      return earlyStory(era, place, entry, readState(`?era=${eraId}&place=${id}`, eras, allPlaces), locale, '/')
    }
    const people = card('c1000', 'early-malamocco')
    assert.match(people, locale === 'en'
      ? /seventeen entries.*six in 978–979 and eleven in 979–991.*present-day Malamocco/s
      : /diciassette voci.*sei nel 978–979 e undici nel 979–991.*borgo odierno di Malamocco/s)
    for (const id of [23, 24]) assert.ok(people.includes(`documenti-veneziani-venezia-${id}/`))
    const see = card('c1100', 'early-malamocco')
    assert.match(see, locale === 'en'
      ? /April 1110.*cathedral as already submerged.*Chioggia.*rest of the town undated/s
      : /aprile 1110.*cattedrale già sommersa.*Chioggia.*resto dell’abitato/s)
    assert.ok(see.includes('bub_gb_jVY1AK4B_sgC'))
    assert.match(see, /1093.*1098.*Vinea Contra.*Polirone/s)
    assert.ok(see.includes('codicediplomati00glorgoog/page/n495'))
    assert.ok(see.includes('bsb10004161?page=195'))
    assert.ok(see.includes('bsb10004161?page=196'))
    const chapel = card('c840', 'early-sant-ilario', 'edge')
    assert.match(chapel, /819.*San Servolo.*Una.*829.*Equilo.*853.*Orso.*Dogaletto/s)
    for (const n of [2, 4, 5]) assert.ok(chapel.includes('documenti-veneziani-venezia-' + n))
    const cemetery = card('c1000', 'early-sant-ilario', 'edge')
    assert.match(cemetery, locale === 'en' ? /tenth century.*cemetery.*Roman.*disputed charter dated 883/s
      : /X secolo.*cimitero.*romana.*dubbia autenticità datato 883/s)
    for (const link of ['comune.mira.ve.it', 'unive.it', 'archaeoreporter.com', 'page/n178', 'ducato-e-la-civitas']) assert.ok(cemetery.includes(link))
    const fishery = card('c1100', 'early-sant-ilario', 'edge')
    assert.match(fishery, /1098.*Sant’Ilario.*Cornium.*San Cipriano.*Dogaletto/s)
    assert.ok(fishery.includes('codicediplomati00glorgoog/page/n496'))
    const abbot = card('c1120', 'early-sant-ilario', 'edge')
    assert.match(abbot, /1109.*1110.*Pietro.*Metamauco.*(King Henry V|re Enrico V).*Una/s)
    const churches = card('c1160', 'early-sant-ilario', 'edge')
    assert.match(churches, /1136.*Ugerio.*San Benedetto.*Una.*1140.*San Gregorio.*Dogaletto.*1160.*Brenta/s)
    assert.ok(churches.includes('bsb10004159?page=388'))
    for (const entry of [fishery, abbot, churches]) assert.doesNotMatch(entry, /883/)
    const cloister = card('c1200', 'early-sant-ilario', 'edge')
    assert.match(cloister, /1191.*1205.*Vitale.*Dogaletto/s)
    assert.ok(cloister.includes('bsb10004159?page=394') && cloister.includes('bsb10004165?page=290'))
    const chapter = card('c1346', 'early-sant-ilario', 'edge')
    assert.match(chapter, /1249.*San Gregorio.*1305.*1313.*San Giovanni di Balledello.*1346.*Volpego/s)
    for (const n of [403, 410, 411]) assert.ok(chapter.includes('bsb10004159?page=' + n))
    const island = card('c1000', 'early-poveglia')
    assert.match(island, /996.*Orso.*Giovanni.*Martino.*29.*San Zaccaria.*de Pupilia/s)
    assert.match(island, locale === 'it'
      ? /canone annuo.*1\.000 muggini e 100 anguille.*non indica il luogo di sbarco.*singola pescata/s
      : /annual rent.*1,000 grey mullet and 100 eels.*no landing place.*single catch/s)
    assert.ok(island.includes('documenti-veneziani-venezia-30/'))
    assert.ok(!placesForEra('c840', locale).some(place => place.id === 'early-poveglia'))
    const { coordinate } = placeForEra('c1000', 'early-poveglia', locale)
    for (const water of ['low', 'working', 'high']) {
      const cell = earlyLandscape('c1000', water).features.find(({ geometry }) => {
        const parts = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
        return parts.some(([outer, ...holes]) => insideFootprint(coordinate, outer) && !holes.some(ring => insideFootprint(coordinate, ring)))
      })
      assert.equal(cell.properties.classification, water === 'low' ? 'marsh' : 'mudflat')
    }
  }
})

test('Poveglia has an island marker from c. 1000 through c. 1346 with a dated account at each step', () => {
  for (const locale of ['en', 'it']) {
    const eras = editions(locale)
    const texts = {}
    for (const era of eras.filter(era => earlyEditionIds.includes(era.id))) {
      const pins = placesForEra(era, locale).filter(place => place.id === 'early-poveglia')
      assert.equal(pins.length, era.year < 1000 ? 0 : 1, era.id)
      if (!pins.length) continue
      const [place] = pins
      assert.equal(place.type, 'locator')
      assert.deepEqual(place.coordinate, [12.33167, 45.38167])
      const [entry] = place.observations
      assert.equal(entry.year, era.year)
      const state = readState('?era=' + era.id + '&place=early-poveglia', eras, allPlaces)
      texts[era.id] = earlyStory(era, place, entry, state, locale, '/')
      assert.ok(texts[era.id].includes(entry.title[locale]))
      if (era.year > 1000 && era.year <= 1200) assert.match(texts[era.id], /insediamenti-e-populi/)
      if (era.year === 1160 || era.year === 1346) assert.match(texts[era.id], /pesca-e-caccia-in-laguna/)
    }
    assert.match(texts.c1050, /San Zaccaria.*1069/s)
    assert.match(texts.c1100, /1069.*Sambatino.*Luprio.*S. Hermare/s)
    assert.match(texts.c1120, locale === 'en' ? /1069.*1122.*cannot tell whether/s : /1069.*1122.*Non sappiamo se/s)
    assert.match(texts.c1160, /1141.*lacus maior.*Felice Bendullo.*1162.*Domenico Bendullo/s)
    assert.match(texts.c1160, locale === 'en' ? /March 1163.*gastaldo.*three years earlier/s : /marzo 1163.*gastaldo.*tre anni prima/s)
    assert.match(texts.c1200, locale === 'en' ? /1158.*1180.*rights belonged to Malamocco/s : /1158.*1180.*diritti di pesca spettavano a Malamocco/s)
    assert.match(texts.c1346, locale === 'en' ? /1216.*1243.*wigeon/ : /1216.*1243.*fischioni/)
    assert.match(texts.c1346, locale === 'en' ? /October 1379.*1379 or 1380/s : /ottobre 1379.*1379 o al 1380/s)
    for (const source of ['cronacadellaguer00chin', 'cennistoricisull00frar']) assert.ok(texts.c1346.includes(source))
    for (const era of ['c1100', 'c1120', 'c1160']) {
      const row = earlyReviewRows.find(row => row.areaId === 'lido-mainland-edge' && row.eraId === era)
      assert.match(row.gaps[0][locale], /Poveglia/)
      assert.doesNotMatch(row.gaps[0][locale], /1107–1116/)
    }
  }
})

test('the reader and the catalogue open every c. 1000 place, terrain cell and review without throwing', () => {
  for (const locale of ['en', 'it']) {
    const eras = editions(locale)
    const era = eras.find(({ id }) => id === 'c1000')
    const places = placesForEra(era, locale)
    for (const id of ['ponte-di-rialto', 'palazzo-ducale', 'basilica-di-san-marco', 'early-torcello', 'early-olivolo', 'early-murano']) {
      assert.ok(places.some(place => place.id === id), id)
    }
    for (const place of places) {
      const state = readState(`?era=c1000&view=3d&place=${place.id}`, eras, allPlaces)
      assert.equal(state.place, place.id)
      const observation = nearestObservation(place, era.year)
      const card = earlyStory(era, place, observation, state, locale, '/')
      assert.ok(card.includes(h(observation.title[locale])), `${locale} ${place.id}`)
    }
    const state = readState('?era=c1000&view=3d', eras, allPlaces)
    const notes = earlyEditionNotes(era, locale)
    assert.ok(notes.includes(locale === 'en' ? 'Relief' : 'Rilievo'))
    const review = earlyReview(era, state, locale)
    for (const areaId of ['rivoalto', 'northern-lagoon', 'lido-mainland-edge']) assert.ok(review.includes(`data-area-id="${areaId}"`))
    const card = earlyLandscapeCard('c1000-rivoalto-made-ground-1', era, { water: 'working' }, locale)
    assert.match(card, locale === 'en' ? /Made ground of c\. 1000/ : /Terreni di riporto del 1000 circa/)
  }
})

test('c. 1000 shows the conjectural-houses switch, opens on the lagoon and keeps a hidden choice in its link', () => {
  const eras = editions('en')
  const state = readState('?era=c1000&view=3d&settlement=hidden', eras, allPlaces)
  assert.equal(state.settlement, hiddenSettlement)
  assert.equal(new URL(stateURL(state, 'https://example.org/')).searchParams.get('settlement'), hiddenSettlement)
  // No bridge crosses the Grand Canal yet, so c. 1000 opens on the wider lagoon frame of c. 840.
  assert.deepEqual(readState('?era=c1000&view=3d', eras, allPlaces).camera, readState('?era=c840&view=3d', eras, allPlaces).camera)
  assert.equal(readState('?era=c1000&area=lido-mainland-edge', eras, allPlaces).area, 'lido-mainland-edge')
  const era = eras.find(({ id }) => id === 'c1000')
  const controls = earlyStory(era, placesForEra(era)[0], nearestObservation(placesForEra(era)[0], 1000), state, 'en', '/')
  assert.ok(controls.includes('data-early-settlement'))
  // The first San Marco reading menu belongs to c. 840 only.
  assert.ok(!controls.includes('data-early-reading'))
})

test('the c. 1000 landmarks follow the dated record and the terrain at San Stae', () => {
  const row = id => earlyLandmarksForEra('c1000').find(({ siteId }) => siteId === id)
  assert.equal(row('campanile-di-san-marco').state, 'present')
  assert.equal(row('ponte-di-rialto').state, 'absent')
  assert.equal(row('arsenale').state, 'absent')
  // The San Stae note describes the cell under the church's coordinate at each water level.
  const sanStae = [12.33064, 45.44132]
  const inside = ({ type, coordinates }) => (type === 'MultiPolygon' ? coordinates : [coordinates]).flat().reduce((hit, ring) => {
    let crossing = hit
    for (let i = 1; i < ring.length; i++) {
      const [x1, y1] = ring[i - 1]
      const [x2, y2] = ring[i]
      if ((y1 > sanStae[1]) !== (y2 > sanStae[1]) && sanStae[0] < x1 + (sanStae[1] - y1) * (x2 - x1) / (y2 - y1)) crossing = !crossing
    }
    return crossing
  }, false)
  for (const water of ['low', 'working', 'high']) {
    const cells = earlyLandscape('c1000', water).features.filter(({ geometry }) => inside(geometry))
    assert.deepEqual(cells.map(({ properties }) => [properties.zone, properties.classification]), [['rivoalto-flats', 'mudflat']], water)
  }
  assert.match(row('san-stae').note.en, /tidal flats, as mudflat at every water level/)
})

test('c. 1000 masonry takes the reused Roman brick of the lagoon editions', () => {
  assert.equal(landmarkMaterialId('brick', 'c1000', 'unregistered'), 'reused-roman-brick')
  assert.equal(landmarkMaterialId('brick', 'c840', 'unregistered'), 'reused-roman-brick')
  assert.equal(landmarkMaterialId('brick', 'c1200', 'unregistered'), 'altinella-brick')
})

test('c. 1000 draws Dorigo’s plan of the first San Marco whatever reading the link carries', () => {
  const drawn = earlySiteFeatures('c1000')
  const plans = drawn.features.map(({ properties }) => properties.id).filter(id => id.startsWith('ducal-first-'))
  assert.deepEqual(plans, ['ducal-first-dorigo', 'ducal-first-dorigo-atrium'])
  const eras = editions('en')
  for (const reading of churchReadings) {
    assert.deepEqual(earlySiteFeatures('c1000', reading), drawn, reading)
    // A link from c. 840, or one written by hand, carries its reading into c. 1000; the map draws the same sites.
    const state = readState(`?era=c1000&view=3d&reading=${reading}`, eras, allPlaces)
    assert.deepEqual(earlyStyle('c1000', { reading: state.reading }).sources['early-sites'], earlyStyle('c1000').sources['early-sites'], reading)
    for (const id of plans) assert.deepEqual(earlySiteRecord(id, 'c1000', reading), earlySiteRecord(id, 'c1000'), `${reading} ${id}`)
    if (reading !== 'dorigo') assert.equal(earlySiteRecord(`ducal-first-${reading}`, 'c1000', reading), undefined, reading)
  }
  // The inventory lists that one plan, with no reading to choose; c. 840 keeps its four.
  const rows = earlyInventory().rows
  const listed = era => rows.filter(row => row.eraId === era).flatMap(row => row.featureIds).filter(id => id.startsWith('ducal-first-')).toSorted()
  assert.deepEqual(listed('c1000'), plans.toSorted())
  assert.equal(listed('c840').length, 5)
  for (const row of rows.filter(row => row.eraId === 'c1000')) {
    assert.ok(!churchReadings.some(reading => Object.hasOwn(row.alternatives, reading)), row.areaId)
  }
  assert.match(earlySiteRecord('ducal-first-dorigo', 'c1000').properties.note.en, /c\. 1000 draws this plan alone/)
})

test('the c. 1000 Rialto forum pin stands on the forum’s ground and opens its record', () => {
  const [ring] = earlySiteFeatures('c1000').features.find(({ properties }) => properties.id === 'rialto-forum').geometry.coordinates
  const eras = editions('en')
  const era = eras.find(({ id }) => id === 'c1000')
  const state = readState('?era=c1000&view=3d&place=ponte-di-rialto', eras, allPlaces)
  for (const locale of ['en', 'it']) {
    const place = placeForEra('c1000', 'ponte-di-rialto', locale)
    assert.ok(insideFootprint(place.coordinate, ring), `${locale} ${place.coordinate}`)
    assert.equal(place.recordId, 'rialto-forum')
    assert.ok(earlyStory(era, place, nearestObservation(place, 1000), state, locale, '/').includes('data-review-feature="rialto-forum"'), locale)
  }
  // The other editions keep the bridge's coordinate.
  const bridge = cityPlaces.find(({ id }) => id === 'ponte-di-rialto').coordinate
  for (const id of ['c840', 'c1200', 'c1346']) assert.deepEqual(placeForEra(id, 'ponte-di-rialto').coordinate, bridge, id)
})

test('at c. 1000 only the directly attested parts of the ducal centre take date B', () => {
  const grade = id => earlySiteRecord(id, 'c1000').properties.grades.date
  // John the Deacon: the palace and San Marco burned in 976 and were restored; Otto III lodged in the eastern tower in 1001.
  for (const id of ['ducal-castrum', 'ducal-first-dorigo']) assert.equal(grade(id), 'B', id)
  // He names one tower of the three drawn, the atrium only before the fire, and the palace works, not the hall.
  for (const id of ['ducal-castrum-towers', 'ducal-first-dorigo-atrium', 'ducal-castrum-hall']) assert.equal(grade(id), 'C', id)
  assert.match(earlySiteRecord('ducal-castrum-hall', 'c1000').properties.note.en, /survived the fire of 976[\s\S]*inferred/)
  assert.match(earlySiteRecord('ducal-castrum-hall', 'c1000').properties.note.it, /sopravvissuta all’incendio del 976[\s\S]*dedotto/)
  assert.match(earlySiteRecord('ducal-castrum-towers', 'c1000').properties.note.en, /names only the eastern tower/)
  assert.match(earlySiteRecord('ducal-castrum-towers', 'c1000').properties.note.it, /nomina solo la torre orientale/)
  assert.match(earlySiteRecord('ducal-first-dorigo-atrium', 'c1000').properties.note.en, /still stood around 1000 is inferred \(date C\)/)
  assert.match(earlySiteRecord('ducal-first-dorigo-atrium', 'c1000').properties.note.it, /intorno al 1000 è dedotto \(data C\)/)
  // No ducal attribute of c. 1000 is D.
  for (const { properties } of earlySiteFeatures('c1000').features.filter(({ properties }) => properties.site === 'ducal-centre')) {
    assert.ok(!Object.values(properties.grades).includes('D'), properties.id)
  }
})

test('the c. 1000 texts draw no vineyard and read the Sant’Agostin level as a construction surface', () => {
  const settlement = JSON.parse(readFileSync(new URL('../research/data/early-settlement-c1000.geojson', import.meta.url), 'utf8'))
  assert.equal(settlement.features.filter(({ properties }) => properties.use === 'vineyard').length, 0)
  for (const locale of ['en', 'it']) {
    const era = editions(locale).find(({ id }) => id === 'c1000')
    assert.doesNotMatch(locale === 'en' ? era.depiction : era.depictionIt, locale === 'en' ? /vineyard/ : /vign/)
  }
  const { note } = earlyLandscape('c1000').features.find(({ properties }) => properties.zone === 'rivoalto-made-ground').properties
  assert.match(note.en, /construction surface of about 1000 found at Sant’Agostin/)
  assert.match(note.it, /piano di cantiere del 1000 circa rinvenuto a Sant’Agostin/)
  assert.doesNotMatch(note.en, /floor/)
})

test('the Fusina and Sant’Ilario pins open observations of their own at c. 1000', () => {
  for (const [id, title] of [['early-fusina', /uncertain locality/], ['early-sant-ilario', /cemetery at Dogaletto/]]) {
    const observation = placeForEra('c1000', id).observations[0]
    assert.equal(observation.year, 1000, id)
    assert.match(observation.title.en, title)
    assert.ok(observation.text.en && observation.text.it && observation.url.startsWith('https://'), id)
    assert.ok(placeForEra('c840', id).observations[0].year < 1000, id)
  }
})

test('the medieval dates use the appropriate sources for each place without carrying over the c. 1000 account', () => {
  const dated = placesForEra('c1000').filter(place => place.observations.some(({ year }) => year === 1000))
  assert.ok(dated.length >= 6, String(dated.length))
  for (const later of ['c1200', 'c1346']) {
    const shown = new Map(placesForEra(later).map(place => [place.id, place.observations[0]]))
    for (const place of dated) {
      const observation = shown.get(place.id)
      if (observation) assert.notEqual(observation.year, 1000, `${later} ${place.id}`)
    }
  }
  for (const [era, year] of [['c1200', 1200], ['c1346', 1346]]) {
    assert.equal(placeForEra(era, 'early-fusina').observations[0].year, year)
    assert.equal(placeForEra(era, 'early-sant-ilario').observations[0].year, year)
  }
})

test('the c. 840 and c. 1000 Torcello cathedral ground, on a detailed site, carries cited C grades and its modelled level', () => {
  for (const era of ['c840', 'c1000']) {
    const ground = /** @type {any} */ (earlyLandscape(era).features.find(({ properties }) => properties.zone === 'torcello-cathedral-ground')).properties
    assert.deepEqual(ground.grades, { position: 'C', footprint: 'C', height: 'C', roof: 'N', appearance: 'C', date: 'C' }, era)
    for (const locale of ['en', 'it']) {
      assert.ok(ground.note[locale].includes(`+${ground.surfaceM.toFixed(2).replace('.', locale === 'it' ? ',' : '.')} m ZMPS`), `${era} ${locale}`)
    }
    // The ninth-century church and the floor of 864–867 rest on Venturi's phases.
    assert.ok(ground.sourceIds.includes('venturiTorcelloPhases'), era)
  }
  // c. 700 keeps its D grades there, a recorded gap.
  assert.equal(/** @type {any} */ (earlyLandscape('c700').features.find(({ properties }) => properties.zone === 'torcello-cathedral-ground')).properties.grades.footprint, 'D')
})
