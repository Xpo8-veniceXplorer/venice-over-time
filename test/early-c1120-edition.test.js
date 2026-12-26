import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { featureFilter } from '@maplibre/maplibre-gl-style-spec'
import appearance from '../research/data/period-appearance.json' with { type: 'json' }
import { outputPath } from '../scripts/early-settlement.mjs'
import { auditEarlyPolygons } from '../scripts/audit-early-polygons.mjs'
import { earlyEvidence } from '../scripts/early-coverage.mjs'
import { editionIds } from '../scripts/research-directory.mjs'
import { rows as rightsRows, rowsFor } from '../scripts/rights-check.mjs'
import { allPlaces, editions, nearestObservation, placeForEra, placesForEra } from '../src/catalog.js'
import { earlyDucalLandmarks } from '../src/early-ducal.js'
import { earlyEditionIds, reliefEditions } from '../src/early-editions.js'
import { earlyReviewRows } from '../src/early-review.js'
import { earlyLandscape } from '../src/early-landscape.js'
import { earlyLandmarksForEra } from '../src/early-landmark-history.js'
import { earlySceneLandmarks } from '../src/early-reconstruction.js'
import { onRelief, reliefHeight, terraces } from '../src/early-relief.js'
import { earlyEditionNotes, earlyLandscapeCard, earlyReview, earlyStory } from '../src/early-reader.js'
import { drawsEarlyRoof, earlyRoofForm } from '../src/early-roof-forms.js'
import { earlyRoofLandmarks } from '../src/early-roof-meshes.js'
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'
import { earlyMeshSites, earlyStyle } from '../src/early-style.js'
import { landmarkMaterialId } from '../src/engraving.js'
import { escape as h } from '../src/markup.js'
import { appearanceFor, periodMaterials } from '../src/period-materials.js'
import { alternativeReading, c1120Readings, hiddenSettlement, lidoMainlandAreaEditions, readState, settlementEditions, stateURL } from '../src/state.js'
import { timelinePositions } from '../src/timeline.js'

globalThis.location ??= /** @type {any} */ (new URL('https://example.com'))

const packet = JSON.parse(readFileSync(new URL('../research/data/early-1120.json', import.meta.url), 'utf8'))
const settlement = edition => JSON.parse(readFileSync(new URL('../' + outputPath(edition), import.meta.url), 'utf8'))
const sites = new Map(earlySiteFeatures('c1120').features.map(feature => [feature.properties.id, feature]))

// c. 1120 comes after c. 1100 and before c. 1200, which editions added later may stand between.
const between = (list, name) => {
  const at = list.indexOf('c1120')
  assert.ok(list.indexOf('c1100') >= 0 && list.indexOf('c1100') < at, name)
  if (list.includes('c1200')) assert.ok(at < list.indexOf('c1200'), name)
}

test('c. 1120 sits between c. 1100 and c. 1200 wherever the editions are listed', () => {
  for (const locale of ['en', 'it']) between(editions(locale).map(({ id }) => id), 'timeline ' + locale)
  between(earlyEditionIds, 'early editions')
  between(editionIds, 'research directory')
  between(reliefEditions, 'relief editions')
  between(settlementEditions, 'conjectural houses')
  between(lidoMainlandAreaEditions, 'Lido area')
  between(Object.keys(appearance.editions), 'appearance')
  between([...new Set(earlyReviewRows.map(row => row.eraId))], 'coverage rows')
  assert.deepEqual(packet.proposedEditions, ['c1120'])
  const timeline = editions('en')
  const positions = timelinePositions(timeline.map(({ year }) => year))
  const at = timeline.findIndex(({ id }) => id === 'c1120')
  assert.equal(timeline[at].year, 1120)
  assert.ok(positions[at - 1] < positions[at] && positions[at] < positions[at + 1])
})

test('c. 1120 takes the packet’s title and note in both languages', () => {
  const { title, note } = packet.editionNotes.c1120
  for (const locale of ['en', 'it']) {
    const era = editions(locale).find(({ id }) => id === 'c1120')
    assert.equal(`${era.label} · ${era.title}`, title[locale])
    const depiction = locale === 'en' ? era.depiction : era.depictionIt
    const accuracy = locale === 'en' ? era.accuracy : era.accuracyIt
    assert.equal(`${depiction} ${accuracy}`, note[locale])
  }
})

test('c. 1120 has the three lagoon rows of c. 1100, each open until its independent review passes', () => {
  const rows = earlyReviewRows.filter(row => row.eraId === 'c1120')
  assert.deepEqual(rows.map(row => row.areaId), ['rivoalto', 'northern-lagoon', 'lido-mainland-edge'])
  for (const row of rows) {
    assert.equal(row.status, row.review.independent.status === 'passed' ? 'reviewed' : 'open', row.areaId)
    for (const locale of ['en', 'it']) assert.ok(row.geometry[locale] && row.gaps.every(gap => gap[locale]), row.areaId)
  }
  // Each row states its water-sensitive cells and area from the audit.
  const audit = auditEarlyPolygons().editions.find(({ eraId }) => eraId === 'c1120').terrain
  const words = {
    en: { 4: 'Four', 5: 'Five', 6: 'Six', 7: 'Seven', 8: 'Eight', 12: 'Twelve' },
    it: { 4: 'Quattro', 5: 'Cinque', 6: 'Sei', 7: 'Sette', 8: 'Otto', 12: 'Dodici' },
  }
  for (const row of rows) {
    const terrain = audit.filter(record => record.areaIds.includes(row.areaId))
    const sensitive = terrain.filter(record => record.sensitive)
    const km2 = (sensitive.flatMap(record => record.polygons).reduce((sum, part) => sum + part.areaM2, 0) / 1e6).toFixed(1)
    const text = row.gaps.map(gap => gap.en).join(' ')
    const testo = row.gaps.map(gap => gap.it).join(' ')
    // The Lido row counts its polygons in a sentence of its own, as at c. 1100.
    const [en, it] = row.areaId === 'lido-mainland-edge'
      ? [`${words.en[terrain.length]} schematic terrain polygons`, `${words.en[sensitive.length]} of them, covering about ${km2} km²`]
      : [`${words.en[sensitive.length]} of the ${terrain.length} terrain cells, covering about ${km2} km²`, '']
    assert.ok(text.includes(en) && text.includes(it), `${row.areaId}: ${text}`)
    assert.ok(testo.includes(`${words.it[sensitive.length]} `) && testo.includes(`circa ${km2.replace('.', ',')} km²`), `${row.areaId}: ${testo}`)
  }
})

test('the c. 1120 churches, market, mint and salt pans belong to the Rivoalto row, Murano and Torcello to the north, San Nicolò to the edge', () => {
  for (const id of ['c1120-rivoalto-made-ground-1', 'c1120-castello-salt-pans-1', 'rialto-market-block', 'rialto-mint', 'san-silvestro-vineyard',
    'san-provolo-early-church', 'san-basso-early-church', 'san-nicolo-dei-mendicoli-early-church', 'ducal-basilica', 'ducal-basilica-west']) {
    assert.deepEqual(earlyEvidence({ eraId: 'c1120', id }).areaIds, ['rivoalto'], id)
  }
  for (const id of ['c1120-murano-salt-pans-1', 'san-cipriano-di-murano-early-church', 'murano-san-salvatore-early-church', 'torcello-campanile', 'torcello-santa-fosca']) {
    assert.deepEqual(earlyEvidence({ eraId: 'c1120', id }).areaIds, ['northern-lagoon'], id)
  }
  assert.deepEqual(earlyEvidence({ eraId: 'c1120', id: 'medieval-lido-san-nicolo-church' }).areaIds, ['lido-mainland-edge'])
})

// The date grade of each church that c. 1120 keeps from c. 1100 (research/data/early-c1100-sites.json).
const recordedChurches = {
  'san-cassiano-early-church': 'B',
  'san-trovaso-early-church': 'B',
  'san-marcuola-early-church': 'B',
  'sant-agnese-early-church': 'B',
  'san-simeone-profeta-early-church': 'C',
  'san-daniele-early-church': 'C',
  'san-toma-early-church': 'B',
}

for (const [id, date] of Object.entries(recordedChurches)) {
  test(`c. 1120 keeps ${id} from c. 1100 once, with its own note and date grade ${date} in both languages`, () => {
    const inEdition = era => earlySiteFeatures(era).features.filter(({ properties }) => properties.id === id)
    const [before] = inEdition('c1100')
    const found = inEdition('c1120')
    assert.ok(before, 'drawn at c. 1100')
    assert.equal(found.length, 1)
    assert.deepEqual(found[0].geometry, before.geometry)
    const { grades, note } = found[0].properties
    assert.deepEqual(grades, { position: 'C', footprint: 'C', height: 'D', roof: 'D', appearance: 'D', date })
    assert.match(note.en, new RegExp(`date ${date}\\)`))
    assert.match(note.it, new RegExp(`data ${date}\\)`))
    for (const locale of ['en', 'it']) assert.notEqual(note[locale], before.properties.note[locale], locale)
    // Each church has a record before 1100 that names or implies it, so no note may say that nothing earlier was read.
    assert.doesNotMatch(note.en, /no earlier record/i)
    assert.doesNotMatch(note.it, /alcuna (attestazione|fonte) precedente/i)
    assert.deepEqual(earlyEvidence({ eraId: 'c1120', id }).areaIds, ['rivoalto'])
  })
}

test('c. 1120 keeps San Daniele tentative, with no monastery or lake', () => {
  assert.deepEqual([...sites.keys()].filter(id => /daniele/.test(id)), ['san-daniele-early-church'])
  assert.ok(!earlyLandscape('c1120').features.some(({ properties }) => /daniele/.test(properties.zone)))
  const { note, sourceIds } = sites.get('san-daniele-early-church').properties
  for (const id of ['corner-daniele-1084', 'corner-daniele-1119']) assert.ok(sourceIds.includes(id), id)
  assert.match(note.en, /1084.*1119.*Neither record says where the church stood.*inference/)
  assert.match(note.it, /1084.*1119.*Nessuno dei due documenti dice dove sorgesse la chiesa.*inferenza/)
  assert.doesNotMatch(note.en, /monaster|Cistercian|\blake\b/i)
  assert.doesNotMatch(note.it, /monaster|cistercens|\blago\b/i)
})

test('c. 1120 dates San Tomà by the confinio of 1110 (B), and says that no record describes the building', () => {
  const { note, sourceIds } = sites.get('san-toma-early-church').properties
  for (const id of ['gelichi-ferri-moine-2017', 'corner-toma-1110', 'corner-toma-1110-date', 'dorigo-1995-buildings']) assert.ok(sourceIds.includes(id), id)
  assert.match(note.en, /1096.*1110.*confinio S\. Thome.*1121.*date B\).*no record describes the building/)
  assert.match(note.it, /1096.*1110.*confinio S\. Thome.*1121.*data B\).*nessuna fonte descrive l’edificio/)
})

test('San Giacomo dall’Orio stands from c. 1120, dated by the confinium in Luprio of March 1120 (B), in unknown materials', () => {
  const id = 'san-giacomo-dall-orio-early-church'
  for (const era of ['c1120', 'c1160']) {
    const found = earlySiteFeatures(era).features.filter(({ properties }) => properties.id === id)
    assert.equal(found.length, 1, era)
    const { kind, grades, note } = found[0].properties
    assert.equal(kind, 'building', era)
    assert.deepEqual(grades, { position: 'C', footprint: 'C', height: 'D', roof: 'D', appearance: 'D', date: 'B' }, era)
    for (const locale of ['en', 'it']) {
      assert.match(note[locale], /1120/, `${era} ${locale}`)
      assert.match(note[locale], /Luprio/, `${era} ${locale}`)
    }
    const { wall, roof } = appearanceFor(era, id)
    assert.deepEqual([wall.value, wall.grade, roof.value, roof.grade], ['unspecified', 'D', 'unspecified', 'D'], era)
  }
})

test('the reader and the catalogue open every c. 1120 place, terrain cell and review without throwing', () => {
  for (const locale of ['en', 'it']) {
    const eras = editions(locale)
    const era = eras.find(({ id }) => id === 'c1120')
    const places = placesForEra(era, locale)
    for (const id of ['ponte-di-rialto', 'palazzo-ducale', 'basilica-di-san-marco', 'early-torcello', 'early-olivolo', 'early-murano', 'early-malamocco']) {
      assert.ok(places.some(place => place.id === id), id)
    }
    for (const place of places) {
      const state = readState(`?era=c1120&view=3d&place=${place.id}`, eras, allPlaces)
      assert.equal(state.place, place.id)
      const observation = nearestObservation(place, era.year)
      const card = earlyStory(era, place, observation, state, locale, '/')
      assert.ok(card.includes(h(observation.title[locale])), `${locale} ${place.id}`)
    }
    const state = readState('?era=c1120&view=3d', eras, allPlaces)
    assert.ok(earlyEditionNotes(era, locale).includes(locale === 'en' ? 'Relief' : 'Rilievo'))
    const review = earlyReview(era, state, locale)
    for (const areaId of ['rivoalto', 'northern-lagoon', 'lido-mainland-edge']) assert.ok(review.includes(`data-area-id="${areaId}"`))
    const card = earlyLandscapeCard('c1120-rivoalto-made-ground-1', era, { water: 'working' }, locale)
    assert.match(card, locale === 'en' ? /Made ground of c\. 1120/ : /Terreni di riporto del 1120 circa/)
    // The name of the new settlement predates the decree concerning the old cathedral.
    const malamocco = placeForEra(era, 'early-malamocco', locale)
    assert.equal(malamocco.name, locale === 'en' ? 'New Malamocco' : 'Malamocco nuova')
    const story = earlyStory(era, malamocco, malamocco.observations[0], readState('?era=c1120&place=early-malamocco', eras, allPlaces), locale, '/')
    assert.ok(story.includes(h(locale === 'en' ? 'New Malamocco and the submerged cathedral' : 'Malamocco nuova e la cattedrale sommersa')))
    assert.match(story, /1107.*Stefano Badoer.*Novo Metamauco.*1110.*Chioggia Maggiore/s)
    for (const leaf of [72, 82, 83]) assert.ok(story.includes('bub_gb_jVY1AK4B_sgC/page/n' + leaf + '/'))
    assert.ok(story.includes('bsb10004153?page=85'))
    assert.ok(story.includes(h(locale === 'en' ? 'Vianelli · The decree of 1110' : 'Vianelli · Il decreto del 1110')))
    // The battle and the later diversion are distinct. The abbey card links both ends of Henry V’s privilege.
    const cited = id => {
      const [entry] = placeForEra(era, id, locale).observations
      return [entry.url, ...(entry.citations ?? []).map(({ url }) => url)]
    }
    for (const url of ['https://archive.org/details/rerumitalicarums121card/page/227/mode/1up', 'https://doi.org/10.4000/geomorphologie.9815']) assert.ok(cited('early-fusina').includes(url), url)
    assert.deepEqual(cited('early-sant-ilario'), [
      'https://archive.org/details/ecclesiaeveneta00pasqgoog/page/n127/mode/1up',
      'https://archive.org/details/ecclesiaeveneta00pasqgoog/page/n116/mode/1up',
      'https://www.digitale-sammlungen.de/en/view/bsb10004159?page=383',
      'https://www.digitale-sammlungen.de/en/view/bsb10004159?page=385',
    ])
  }
})

test('c. 1120 shows the conjectural-houses switch and opens on the lagoon, as no bridge yet crosses the Grand Canal', () => {
  const eras = editions('en')
  const state = readState('?era=c1120&view=3d&settlement=hidden', eras, allPlaces)
  assert.equal(state.settlement, hiddenSettlement)
  assert.equal(new URL(stateURL(state, 'https://example.org/')).searchParams.get('settlement'), hiddenSettlement)
  assert.deepEqual(readState('?era=c1120&view=3d', eras, allPlaces).camera, readState('?era=c1100&view=3d', eras, allPlaces).camera)
  assert.equal(readState('?era=c1120&area=lido-mainland-edge', eras, allPlaces).area, 'lido-mainland-edge')
  const era = eras.find(({ id }) => id === 'c1120')
  const controls = earlyStory(era, placesForEra(era)[0], nearestObservation(placesForEra(era)[0], 1120), state, 'en', '/')
  assert.ok(controls.includes('data-early-settlement'))
})

test('the c. 1120 landmarks: the campanile shaft without height or bell chamber, no Rialto bridge, salt pans where the Arsenale will be', () => {
  const row = id => earlyLandmarksForEra('c1120').find(({ siteId }) => siteId === id)
  assert.equal(row('campanile-di-san-marco').state, 'present')
  assert.match(row('campanile-di-san-marco').note.en, /1117.*1148–1156/s)
  assert.equal(row('ponte-di-rialto').state, 'absent')
  assert.equal(row('arsenale').state, 'absent')
  assert.match(row('arsenale').note.en, /1104.*salt pan built in 1106/s)
  assert.equal(row('san-stae').state, 'absent')
})

test('the ducal centre at c. 1120: the Contarini church, its bare brick narthex, the castle’s plans and the campanile base, with no grade D', () => {
  const basilica = sites.get('ducal-basilica').properties
  assert.deepEqual(basilica.grades, { position: 'A', footprint: 'C', height: 'C', roof: 'C', appearance: 'C', date: 'B' })
  assert.match(basilica.note.en, /8 October 1094.*5 April 1106/s)
  const narthex = sites.get('ducal-basilica-west').properties
  assert.deepEqual(narthex.grades, { position: 'C', footprint: 'C', height: 'C', roof: 'C', appearance: 'C', date: 'C' })
  assert.match(narthex.note.en, /in atrio ducalis capele.*1102/s)
  assert.deepEqual(earlyDucalLandmarks('c1120').map(({ id }) => id), ['ducal-basilica', 'ducal-basilica-west'])
  assert.equal(earlyRoofForm('c1120', 'ducal-basilica-west')?.form, 'terrace')
  // Bare brick: no marble or bronze on the narthex or the church.
  for (const id of ['ducal-basilica', 'ducal-basilica-west']) {
    const fields = appearanceFor('c1120', id)
    assert.equal(fields.wall.value, 'altinella-brick', id)
    for (const field of Object.values(fields)) assert.ok(!['marble', 'bronze', 'lead'].includes(field?.value), `${id} ${field?.value}`)
  }
  assert.ok(!sites.has('ducal-basilica-west-marble') && !sites.has('ducal-campanile'))
  for (const id of ['ducal-castrum', 'ducal-castrum-towers', 'ducal-castrum-hall', 'ducal-campanile-base']) {
    const { properties } = sites.get(id)
    assert.deepEqual([properties.kind, properties.height, properties.grades.height, properties.grades.roof], ['surface', 0, 'N', 'N'], id)
  }
  for (const { properties } of sites.values()) {
    if (!['ducal-centre', 'torcello'].includes(properties.site)) continue
    for (const [attribute, grade] of Object.entries(properties.grades)) assert.notEqual(grade, 'D', `${properties.id} ${attribute}`)
    for (const field of Object.values(appearanceFor('c1120', properties.id))) if (field?.grade) assert.notEqual(field.grade, 'D', properties.id)
  }
})

test('Torcello at c. 1120: the Orseolo cathedral with the campanile and Santa Fosca of c. 1200, all C, in reused Roman flanged tiles', () => {
  for (const id of ['torcello-cathedral-orseolo', 'torcello-campanile', 'torcello-santa-fosca']) {
    assert.ok(sites.has(id), id)
    assert.equal(appearanceFor('c1120', id).roof.value, 'roman-flanged-roof-tile', id)
    assert.equal(appearanceFor('c1200', id).roof.value, 'clay-roof-tile', id)
    assert.ok(drawsEarlyRoof('c1120', id), id)
  }
  for (const id of ['torcello-campanile', 'torcello-santa-fosca']) {
    const { properties, geometry } = sites.get(id)
    assert.deepEqual(properties.grades, { position: 'C', footprint: 'C', height: 'C', roof: 'C', appearance: 'C', date: 'C' }, id)
    const later = earlySiteFeatures('c1200').features.find(({ properties: p }) => p.id === id)
    assert.deepEqual(geometry, later.geometry, id)
    assert.equal(properties.height, later.properties.height, id)
    assert.equal(earlyRoofForm('c1120', id)?.form, earlyRoofForm('c1200', id)?.form, id)
  }
  assert.match(sites.get('torcello-santa-fosca').properties.note.en, /Lorenzoni/)
  assert.ok(!sites.has('torcello-cathedral-first'))
  // San Nicolò al Lido as at c. 1100, without the tower of 1100.
  assert.ok(sites.has('medieval-lido-san-nicolo-church'))
  assert.equal(appearanceFor('c1120', 'medieval-lido-san-nicolo-church').roof.value, 'roman-flanged-roof-tile')
  assert.ok(![...sites.keys()].some(id => /san-nicolo.*tower/.test(id)))
  assert.ok(!sites.has('medieval-lido-san-nicolo-church-ground'))
  // Corrections B: both have been drawn since c. 1100 on the same datings, the cathedral note qualifies them by the default
  // reading, and the cathedral's ground carries cited C grades and the modelled level.
  for (const id of ['torcello-campanile', 'torcello-santa-fosca']) {
    const { note } = /** @type {any} */ (earlySiteRecord(id, 'c1120')).properties
    assert.match(note.en, /drawn since c\. 1100, on the same dating/, id)
    assert.match(note.it, /dal 1100 circa, sulla stessa datazione/, id)
    assert.doesNotMatch(note.en + note.it, /leaves it out|tralascia|reading of c\. 1100|lettura del 1100/, id)
  }
  assert.match(/** @type {any} */ (earlySiteRecord('torcello-cathedral-orseolo', 'c1120')).properties.note.en, /In the default reading the campanile/)
  assert.equal(/** @type {any} */ (earlySiteRecord('ducal-castrum-hall', 'c1120')).properties.grades.date, 'C')
  const ground = /** @type {any} */ (earlyLandscape('c1120').features.find(({ properties }) => properties.zone === 'torcello-cathedral-ground')).properties
  assert.deepEqual(ground.grades, { position: 'C', footprint: 'C', height: 'C', roof: 'N', appearance: 'C', date: 'C' })
  for (const locale of ['en', 'it']) {
    assert.ok(ground.note[locale].includes(`+${ground.surfaceM.toFixed(2).replace('.', locale === 'it' ? ',' : '.')} m ZMPS`), locale)
  }
})

test('what must not appear at c. 1120', () => {
  const ids = [...sites.keys()]
  const terrain = earlyLandscape('c1120').features
  // No burned-area outline, ruin or rebuilt form for the fires; San Pietro di Castello stands as at c. 1100.
  assert.ok(!ids.some(id => /burn|ruin|fire|scorch/.test(id)), 'burned outlines')
  assert.ok(!terrain.some(({ properties }) => /burn|fire/.test(properties.zone)), 'burned terrain')
  assert.deepEqual(sites.get('olivolo-early-cathedral').geometry, earlySiteFeatures('c1100').features.find(({ properties }) => properties.id === 'olivolo-early-cathedral').geometry)
  // No geometry for old Metamauco; no houses at New Malamocco.
  assert.ok(!ids.some(id => /malamocco|metamauco/.test(id)), 'Metamauco geometry')
  assert.ok(!terrain.some(({ properties }) => /malamocco|metamauco/.test(properties.zone) && !/inlet/.test(properties.zone)), 'Metamauco terrain')
  assert.ok(!settlement('c1120').features.some(({ properties }) => /malamocco/.test(properties.setting ?? '')))
  // No Arsenale, Rialto bridge, Carità, or the foundations after 1120.
  for (const pattern of [/arsenale/, /rialto-(boats|timber|bridge)/, /carita/, /donato/, /clemente/, /santo-spirito/, /san-daniele-(?!early-church$)/, /broglio/, /scolastica/, /san-secondo/, /paludo/]) {
    assert.ok(!ids.some(id => pattern.test(id)), String(pattern))
  }
  assert.equal(placeForEra('c1120', 'ponte-di-rialto', 'en').type, 'locator')
  // No height, bell chamber or spire on the campanile.
  assert.ok(!ids.some(id => /ducal-campanile$|belfry|bell-chamber|spire/.test(id)))
  assert.equal(sites.get('ducal-campanile-base').properties.height, 0)
  // No marble skin, raised domes or horses on San Marco, no marble or bronze on its narthex, no enlarged Piazza.
  assert.ok(!ids.some(id => /marble|horses|ziani|piazza/.test(id)))
  // No curved clay tile on any building or site; no Luprio salt pans; no Brenta mouth at Fusina.
  for (const { properties } of settlement('c1120').features) assert.notEqual(properties.roof, 'clay-roof-tile', properties.id)
  for (const id of ids) assert.notEqual(appearanceFor('c1120', id).roof?.value, 'clay-roof-tile', id)
  assert.ok(!terrain.some(({ properties }) => properties.zone === 'rivoalto-salt-pans'))
  assert.ok(!terrain.some(({ properties }) => /brenta/.test(properties.zone)))
  // Santa Scolastica has no volume, and no house stands in the market block or the vineyard (early-settlement-c1120.test.js).
  assert.ok(!earlySiteRecord('santa-scolastica-early-church', 'c1120'))
})

test('c. 1120 masonry takes the altinella brick, and no material appears before its first year', () => {
  assert.equal(landmarkMaterialId('brick', 'c1120', 'unregistered'), 'altinella-brick')
  for (const { properties } of settlement('c1120').features) {
    for (const key of ['wall', 'roof']) {
      if (properties[key]) assert.ok(periodMaterials[properties[key]].firstYear <= 1120, `${properties.id} ${properties[key]}`)
    }
  }
  for (const { properties } of earlySiteFeatures('c1120').features) {
    for (const field of Object.values(appearanceFor('c1120', properties.id))) {
      if (periodMaterials[field?.value]) assert.ok(periodMaterials[field.value].firstYear <= 1120, `${properties.id} ${field.value}`)
    }
  }
})

test('the c. 1120 place notes describe c. 1120 alone: c. 1100 and c. 1200 keep the notes they had before', () => {
  const dated = placesForEra('c1120').filter(place => place.observations.some(({ year }) => year === 1120))
  assert.ok(dated.length >= 7, String(dated.length))
  for (const other of ['c1100', 'c1200', 'c1346']) {
    const shown = new Map(placesForEra(other).map(place => [place.id, place.observations[0]]))
    for (const place of dated) {
      const observation = shown.get(place.id)
      if (observation) assert.notEqual(observation.year, 1120, `${other} ${place.id}`)
    }
  }
})

test('the rights checker gives the c. 1120 settlement export the row of the other conjectural exports', () => {
  const hits = rowsFor('assets/early-settlement-c1120-BFD4iS2P.geojson')
  assert.equal(hits.length, 1)
  assert.match(rightsRows[hits[0]][0], /early-settlement-c1120-/)
  assert.deepEqual(rowsFor('assets/early-settlement-c1100-BFD4iS2P.geojson'), hits)
})

test('the two contested c. 1120 readings switch from the reader and restore from a shared link', () => {
  for (const [locale, path] of [['en', '/'], ['it', '/it/']]) {
    const eras = editions(locale)
    const era = eras.find(({ id }) => id === 'c1120')
    for (const [key, placeId, other] of [['narthex', 'basilica-di-san-marco', /Without the narthex|Senza nartece/],
      ['fosca', 'early-torcello', /Late 12th century .*Forlati and Brunetti|Fine del XII secolo .*Forlati e Brunetti/]]) {
      const { value, site } = c1120Readings[key]
      const start = readState(`?era=c1120&place=${placeId}&view=3d&${key}=invalid`, eras, allPlaces)
      assert.equal(start[key], '', `${key} invalid`)
      const place = placeForEra(era, placeId, locale)
      const story = state => earlyStory(era, place, nearestObservation(place, era.year), state, locale, path)
      // The default reading draws the site; the switch names the other reading and each reading's sources.
      assert.match(story(start), new RegExp(`<select id="c1120-${key}" data-c1120-${key}>`))
      assert.ok(story(start).includes(`value="" selected>`))
      assert.match(story(start), other)
      assert.ok(story(start).includes(`data-review-feature="${site}"`))
      const { sources } = earlySiteRecord(site, 'c1120')
      const cited = key === 'narthex' ? ['dandolo-pastorello', 'lorenzoni-1992', 'procuratoria-facade'] : ['lorenzoni-1992', 'torcello-forlati-brunetti-1937', 'santa-fosca-gift']
      for (const id of cited) assert.ok(story(start).includes(`href="${h(sources[id].url)}"`), `${key} cites ${id}`)
      // The link carries the other reading, and opening it restores it.
      const url = stateURL({ ...start, [key]: value }, 'https://example.org' + path)
      assert.equal(url.searchParams.get(key), value)
      const reopen = readState(url.search, eras, allPlaces)
      assert.equal(reopen[key], value)
      assert.ok(story(reopen).includes(`value="${value}" selected>`))
      assert.ok(!story(reopen).includes(`data-review-feature="${site}"`))
      assert.equal(alternativeReading('c1120', reopen), site)
      // Both readings also apply at c. 1100, and neither at c. 1050.
      assert.equal(stateURL({ ...reopen, era: 'c1100' }, url).searchParams.get(key), value)
      assert.equal(stateURL({ ...reopen, era: 'c1050' }, url).searchParams.has(key), false)
      assert.equal(readState(`?era=c1200&${key}=${value}`, eras, allPlaces)[key], '')
      // Comparing c. 1120 with today keeps it.
      const today = stateURL({ ...reopen, era: 'today', view: 'today', compareFrom: 'c1120', compareView: '3d' }, url)
      assert.equal(readState(today.search, eras, allPlaces)[key], value)
    }
    // Both readings at once.
    const both = readState('?era=c1120&view=3d&narthex=absent&fosca=later', eras, allPlaces)
    assert.equal(alternativeReading('c1120', both), 'ducal-basilica-west,torcello-santa-fosca')
    assert.equal(alternativeReading('c1120', readState('?era=c1120&view=3d', eras, allPlaces)), '')
  }
})

test('the later dating of Santa Fosca keeps the tower in every affected edition and in shared comparisons', () => {
  const site = 'torcello-santa-fosca'
  for (const locale of ['en', 'it']) {
    const eras = editions(locale)
    const href = 'https://example.org' + (locale === 'it' ? '/it/' : '/')
    for (const id of ['c1100', 'c1120', 'c1160']) {
      const era = eras.find(e => e.id === id)
      const place = placeForEra(era, 'early-torcello', locale)
      const state = readState('?era=' + id + '&view=3d&place=early-torcello&fosca=later', eras, allPlaces)
      assert.equal(alternativeReading(id, state), site)
      assert.equal(earlySiteRecord(site, id, 'dorigo', site), undefined)
      assert.ok(earlySiteRecord('torcello-campanile', id, 'dorigo', site))
      const story = earlyStory(era, place, nearestObservation(place, era.year), state, locale, href)
      assert.ok(story.includes('value="later" selected>'))
      assert.match(story, /Forlati.*Brunetti/s)
      assert.match(story, /Trevisan.*1095–1125.*Tigler/s)
      assert.ok(story.includes('https://air.uniud.it/handle/11390/1088669'))
      assert.match(story, /1011\/12/)
      assert.ok(!story.includes('data-review-feature="' + site + '"'))
      assert.ok(story.includes('torcello_(Enciclopedia-Italiana)'))
      assert.ok(!story.includes('no source read') && !story.includes('nessuna fonte letta'))
      const normal = stateURL(state, href)
      const today = stateURL({ ...state, era: 'today', view: 'today', compareFrom: id, compareView: 'flat' }, normal)
      for (const url of [normal, today]) assert.equal(readState(url.search, eras, allPlaces).fosca, 'later')
      for (const era of ['c1050', 'c1200', 'c1346']) {
        assert.ok(!stateURL({ ...state, era }, normal).searchParams.has('fosca'))
        assert.equal(readState('?era=' + era + '&fosca=later', eras, allPlaces).fosca, '')
      }
    }
    const full = readState('?era=c1160&view=3d&torcello=cathedral-only&fosca=later&batario=filled', eras, allPlaces)
    assert.equal(full.fosca, '')
    assert.equal(alternativeReading('c1160', full), 'torcello-campanile,torcello-santa-fosca,batario-filled-1156')
    assert.ok(!stateURL(full, href).searchParams.has('fosca'))
  }
})

test('the c. 1100 Santa Fosca choice changes only that building in plan, 3D and relief', () => {
  const id = 'torcello-santa-fosca'
  const era = 'c1100'
  for (const flat of [true, false]) {
    const sites = arcades => earlyStyle(era, { flat, arcades }).sources['early-sites'].data.features.map(f => f.properties.id)
    assert.ok(sites('').includes(id))
    assert.deepEqual(sites(id), sites('').filter(site => site !== id))
  }
  const features = earlySiteFeatures(era, 'dorigo', id).features
  const meshes = earlySceneLandmarks(era, features, 'dorigo', id).map(m => m.id)
  assert.ok(meshes.includes('torcello-campanile') && !meshes.includes(id))
  const count = arcades => terraces(era, 'working', { reading: 'dorigo', arcades }).flatMap(t => t.footprints).length
  assert.equal(count(id), count('') - 1)
})

test('each c. 1120 reading leaves its site out of the flat view, the 3D meshes and the relief', () => {
  const ids = Object.values(c1120Readings).map(({ site }) => site)
  for (const [alternative, absent] of [['', []], ['ducal-basilica-west', ['ducal-basilica-west']],
    ['torcello-santa-fosca', ['torcello-santa-fosca']], ['ducal-basilica-west,torcello-santa-fosca', ids]]) {
    const { features } = earlySiteFeatures('c1120', 'dorigo', alternative)
    for (const id of ids) assert.equal(features.some(({ properties }) => properties.id === id), !absent.includes(id), `${alternative}: ${id}`)
    for (const flat of [true, false]) {
      const drawn = earlyStyle('c1120', { flat, arcades: alternative }).sources['early-sites'].data.features.map(({ properties }) => properties.id)
      for (const id of ids) assert.equal(drawn.includes(id), !absent.includes(id), `${flat ? 'flat' : '3d'} ${alternative}: ${id}`)
    }
    // The narthex's façade and Santa Fosca's walls and roof go with their sites.
    const meshes = earlySceneLandmarks('c1120', features, 'dorigo', alternative).map(({ id }) => id)
    for (const id of ids) assert.equal(meshes.includes(id), !absent.includes(id), `meshes ${alternative}: ${id}`)
    assert.ok(meshes.includes('ducal-basilica') && meshes.includes('torcello-campanile'))
    // The relief levels no terrace for a site the reading leaves out.
    const footprints = terraces('c1120', 'working', { reading: 'dorigo', arcades: alternative }).flatMap(({ footprints }) => footprints).length
    assert.equal(footprints, terraces('c1120', 'working').flatMap(({ footprints }) => footprints).length - absent.length, alternative)
  }
  // The inventories and the other editions keep every record.
  for (const id of ids) {
    assert.ok(earlySiteFeatures('c1120').features.some(({ properties }) => properties.id === id))
    assert.ok(earlySiteRecord(id, 'c1120'))
  }
  assert.deepEqual(earlySiteFeatures('c1200', 'dorigo', 'ducal-basilica-west,torcello-santa-fosca').features.map(({ properties }) => properties.id),
    earlySiteFeatures('c1200', 'dorigo', '').features.map(({ properties }) => properties.id))
})

test('Torcello’s campanile and Santa Fosca stand whole on one ground at every zoom of the c. 1120 relief', () => {
  for (const water of /** @type {const} */ (['low', 'working', 'high'])) {
    const style = earlyStyle('c1120', { water })
    const volume = featureFilter(/** @type {any} */ (style.layers.find(({ id }) => id === 'early-site-volume')).filter)
    const { features } = earlySiteFeatures('c1120', 'dorigo', '', { water })
    const roofs = earlyRoofLandmarks('c1120', features)
    for (const id of ['torcello-campanile', 'torcello-santa-fosca']) {
      const { properties } = features.find(({ properties: p }) => p.id === id)
      // The map extrudes no part of the tower, which MapLibre would stand on each zoom's relief.
      assert.ok(!volume.filter({ zoom: 11 }, { type: 3, properties, geometry: [] }), `${water} ${id} extruded`)
      // Its mesh draws the walls from the ground to the eaves and the roof above them, one model on one ground.
      const roof = roofs.find(landmark => landmark.id === id)
      assert.equal(roof.checkExtrusions, false)
      const model = roof.build(false)
      const parts = new Map(model.children.map(mesh => [mesh.material.name, mesh]))
      for (const name of ['landmark-wall', 'landmark-roof']) assert.ok(parts.has(name), `${id} ${name}`)
      const wall = parts.get('landmark-wall').geometry
      wall.computeBoundingBox()
      assert.ok(Math.abs(wall.boundingBox.min.z) < 1e-6 && wall.boundingBox.max.z >= properties.height - 1e-6, `${id} walls from the ground`)
      const top = parts.get('landmark-roof').geometry
      top.computeBoundingBox()
      assert.ok(top.boundingBox.min.z >= properties.height - 1e-6, `${id} roof above the eaves`)
      // On the relief, shaft and roof share the zoom 14 ground under the tower, whatever the zoom of the map.
      const ground = reliefHeight('c1120', water, roof.coordinate)
      const placed = onRelief(roof, 'c1120', water).build(false)
      assert.equal(placed.userData.ground ?? 0, ground > 0 ? ground : 0, `${water} ${id}`)
      // It stands as a scene model: only the zoom 14 relief levels the ground under it.
      assert.ok(earlyMeshSites('c1120').includes(id))
      for (const mesh of model.children) {
        mesh.geometry.dispose()
        mesh.material.dispose()
      }
    }
  }
  // c. 1200 has no relief, so its towers keep their extruded shafts under the roof.
  assert.ok(!earlyMeshSites('c1200').includes('torcello-campanile'))
})
