import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { featureFilter } from '@maplibre/maplibre-gl-style-spec'
import appearance from '../research/data/period-appearance.json' with { type: 'json' }
import histories from '../research/data/place-histories.json' with { type: 'json' }
import { auditEarlyPolygons } from '../scripts/audit-early-polygons.mjs'
import { editionIds } from '../scripts/research-directory.mjs'
import { allPlaces, editions, nearestObservation, placeForEra, placesForEra } from '../src/catalog.js'
import { earlyDucalLandmarks } from '../src/early-ducal.js'
import { earlyCoverageRows, earlyEditionIds, reliefEditions } from '../src/early-editions.js'
import { earlyLandscape, earlyLandscapeSources, earlySeaLevels } from '../src/early-landscape.js'
import { earlyFeatureCard, earlyReview, earlyStory } from '../src/early-reader.js'
import { earlySceneLandmarks } from '../src/early-reconstruction.js'
import { terraces } from '../src/early-relief.js'
import { earlyRoofLandmarks } from '../src/early-roof-meshes.js'
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'
import { earlyStyle } from '../src/early-style.js'
import { finishLandmarkMesh } from '../src/engraving.js'
import { appearanceFor, periodMaterials } from '../src/period-materials.js'
import { peopleEditionIds } from '../src/people-switch.js'
import { alternativeReading, c1050Readings, readState, settlementEditions, stateURL } from '../src/state.js'

globalThis.location ??= /** @type {any} */ (new URL('https://example.com'))

const packet = JSON.parse(readFileSync(new URL('../research/data/early-1050.json', import.meta.url), 'utf8'))
const sites = new Map(earlySiteFeatures('c1050').features.map(feature => [feature.properties.id, feature]))
const detailed = ['ducal-centre', 'torcello', 'rialto-market']

test('c. 1050 sits after c. 1000 and before c. 1100 wherever the editions are listed', () => {
  for (const list of [editions('en').map(({ id }) => id), earlyEditionIds, editionIds, reliefEditions, settlementEditions, peopleEditionIds,
    Object.keys(appearance.editions)]) {
    const at = list.indexOf('c1050')
    assert.equal(list[at - 1], 'c1000', String(list))
    assert.equal(list[at + 1], 'c1100', String(list))
  }
})

test('c. 1050 takes the packet’s title and note in both languages', () => {
  const { title, note } = packet.editionNotes.c1050
  for (const locale of ['en', 'it']) {
    const era = editions(locale).find(({ id }) => id === 'c1050')
    assert.equal(`${era.label} · ${era.title}`, title[locale])
    assert.equal(`${locale === 'en' ? era.depiction : era.depictionIt} ${locale === 'en' ? era.accuracy : era.accuracyIt}`, note[locale])
  }
})

test('the three c. 1050 rows state their water-sensitive cells and area from the audit', () => {
  const rows = earlyCoverageRows.filter(row => row.eraId === 'c1050')
  assert.deepEqual(rows.map(row => row.areaId), ['rivoalto', 'northern-lagoon', 'lido-mainland-edge'])
  const audit = auditEarlyPolygons().editions.find(({ eraId }) => eraId === 'c1050').terrain
  for (const row of rows) {
    const sensitive = audit.filter(record => record.areaIds.includes(row.areaId) && record.sensitive)
    const km2 = (sensitive.flatMap(record => record.polygons).reduce((sum, part) => sum + part.areaM2, 0) / 1e6).toFixed(1)
    assert.ok(row.gaps.some(gap => gap.en.includes(`${km2} km²`)), row.areaId)
    assert.ok(row.gaps.some(gap => gap.it.includes(`${km2.replace('.', ',')} km²`)), row.areaId)
  }
})

test('the c. 1050 reading switches at Torcello, says which reading the scene shows and restores from a shared link', () => {
  const { value } = c1050Readings.cathedral
  for (const [locale, path] of [['en', '/'], ['it', '/it/']]) {
    const eras = editions(locale)
    const era = eras.find(({ id }) => id === 'c1050')
    const start = readState('?era=c1050&place=early-torcello&view=3d&cathedral=invalid', eras, allPlaces)
    assert.equal(start.cathedral, '')
    const place = placeForEra(era, 'early-torcello', locale)
    const story = state => earlyStory(era, place, nearestObservation(place, era.year), state, locale, path)
    assert.match(story(start), /<select id="c1050-cathedral" data-c1050-cathedral>/)
    assert.match(story(start), locale === 'en' ? /The scene shows: The raised church/ : /La scena mostra: La chiesa sopraelevata/)
    const url = stateURL({ ...start, cathedral: value }, 'https://example.org' + path)
    assert.equal(url.searchParams.get('cathedral'), value)
    const reopen = readState(url.search, eras, allPlaces)
    assert.equal(reopen.cathedral, value)
    assert.ok(story(reopen).includes(`value="${value}" selected>`))
    assert.match(story(reopen), locale === 'en' ? /The card text above describes the default reading/ : /descrive la lettura predefinita/)
    assert.equal(stateURL({ ...reopen, era: 'c1100' }, url).searchParams.has('cathedral'), false)
    const today = stateURL({ ...reopen, era: 'today', view: 'today', compareFrom: 'c1050', compareView: '3d' }, url)
    assert.equal(readState(today.search, eras, allPlaces).cathedral, value)
    // The card's evidence button opens the feature the active reading draws, and the review panel selects it.
    for (const [state, target] of [[start, 'torcello-cathedral-orseolo'], [reopen, 'c1050-torcello-cathedral-works']]) {
      const buttons = [...story(state).matchAll(/data-review-feature="([^"]+)"/g)].map(([, id]) => id)
      assert.deepEqual(buttons, [target], state.cathedral)
      assert.ok(earlyReview(era, state, locale, target).includes(`value="${target}" selected`), state.cathedral)
    }
  }
})

test('the c. 1050 reading leaves out the raised cathedral and draws its plan in both views, the meshes and the relief', () => {
  const works = 'c1050-torcello-cathedral-works'
  for (const [state, raised] of [[{}, true], [{ cathedral: 'works' }, false]]) {
    const alternative = alternativeReading('c1050', state)
    const { features } = earlySiteFeatures('c1050', 'dorigo', alternative)
    const has = id => features.some(({ properties }) => properties.id === id)
    assert.deepEqual([has('torcello-cathedral-orseolo'), has(works)], [raised, !raised], alternative)
    for (const flat of [true, false]) {
      const shown = earlyStyle('c1050', { flat, arcades: alternative }).sources['early-sites'].data.features.map(({ properties }) => properties.id)
      assert.deepEqual([shown.includes('torcello-cathedral-orseolo'), shown.includes(works)], [raised, !raised], `${flat} ${alternative}`)
    }
    const meshes = earlySceneLandmarks('c1050', features, 'dorigo', alternative).map(({ id }) => id)
    assert.equal(meshes.some(id => id.includes('torcello-cathedral-orseolo')), raised, alternative)
    const footprints = terraces('c1050', 'working', { reading: 'dorigo', arcades: alternative }).flatMap(({ footprints }) => footprints).length
    assert.equal(footprints, terraces('c1050', 'working').flatMap(({ footprints }) => footprints).length - Number(!raised), alternative)
  }
  const plan = earlySiteRecord(works, 'c1050').properties
  assert.deepEqual([plan.kind, plan.height, plan.grades.height, plan.grades.roof, plan.grades.date], ['surface', 0, 'N', 'N', 'C'])
})

test('the ducal centre stands as at c. 1000, the Torcello cathedral raised, and no detailed site carries a D', () => {
  assert.deepEqual(earlyDucalLandmarks('c1050'), [])
  // Each edition's own ducal features, so a c. 1000 feature missing at c. 1050 fails.
  const ducal = features => features.filter(({ properties }) => properties.site === 'ducal-centre').map(({ properties }) => properties.id).toSorted()
  const ducal1050 = ducal([...sites.values()])
  assert.deepEqual(ducal1050, ducal(earlySiteFeatures('c1000').features))
  for (const id of ducal1050) {
    const { kind, height, grades } = earlySiteRecord(id, 'c1050').properties
    assert.deepEqual([kind, height, grades.height, grades.roof], ['surface', 0, 'N', 'N'], id)
  }
  assert.ok(sites.has('ducal-first-dorigo') && sites.has('ducal-first-dorigo-atrium') && !sites.has('ducal-basilica'))
  const torcello = earlySiteRecord('torcello-cathedral-orseolo', 'c1050').properties
  assert.ok(Object.values(torcello.grades).every(grade => grade === 'C'))
  // The ground the cathedral stands on is dated and cited from the same works, and its modelled level, which the relief
  // draws, is the note's schematic setting of the raised occupation ground; terrain has no roof.
  const ground = earlyLandscape('c1050').features.find(({ properties }) => properties.zone === 'torcello-cathedral-ground').properties
  assert.deepEqual(ground.grades, { ...torcello.grades, roof: 'N' })
  for (const id of ['torcelloRenewal1008', 'lorenzoniTorcello', 'torcello-occupation', 'housleyFloors', 'torcelloBaptistery', 'cornerSantaFosca1011']) {
    assert.ok(earlyLandscapeSources[id] && ground.sourceIds.includes(id), id)
  }
  const above = (ground.surfaceM - earlySeaLevels.c1050.working).toFixed(2)
  for (const [locale, comma] of [['en', '.'], ['it', ',']]) {
    assert.match(ground.note[locale], /1008/)
    assert.ok(ground.note[locale].includes(`+${ground.surfaceM.toFixed(2).replace('.', comma)} m ZMPS, ${above.replace('.', comma)} m`), locale)
    assert.doesNotMatch(ground.note[locale], /40 m/)
  }
  assert.ok(!sites.has('torcello-cathedral-first'))
  for (const { properties } of sites.values()) {
    if (!detailed.includes(properties.site)) continue
    for (const [attribute, grade] of Object.entries(properties.grades)) assert.notEqual(grade, 'D', `${properties.id} ${attribute}`)
    assert.notEqual(appearanceFor('c1050', properties.id).colour.grade, 'D', properties.id)
  }
  // The deeds of 1038 and 1051 date the two churches new at c. 1050 and the market ground.
  for (const id of ['san-stin-early-church', 'san-giovanni-elemosinario-early-church', 'rialto-market-block']) {
    assert.equal(earlySiteRecord(id, 'c1050').properties.grades.date, 'B', id)
  }
  assert.equal(sites.get('rialto-forum').geometry.type, 'Point')
  for (const id of ['c1050-rialto-aurio-stalls', 'c1050-rialto-butchers-stalls', 'c1050-rialto-garden']) {
    const record = earlySiteRecord(id, 'c1050')
    assert.equal(record.properties.kind, 'locator', id)
    for (const locale of ['en', 'it']) assert.match(record.properties.note[locale], /pp\. 317–319/, id)
  }
})

test('San Trovaso is a point at the later parish core at c. 1050 only, with no building or ground drawn', () => {
  const id = 'c1050-san-trovaso-church'
  const { parishCores: cores } = JSON.parse(readFileSync(new URL('../research/data/period-city/medieval-edges.json', import.meta.url), 'utf8'))
  const { geometry, properties } = sites.get(id)
  assert.deepEqual(geometry, { type: 'Point', coordinates: cores.find(core => core.id === 'san-trovaso').coordinate })
  assert.deepEqual([properties.kind, properties.height], ['locator', 0])
  assert.deepEqual(properties.grades, { position: 'C', footprint: 'N', height: 'N', roof: 'N', appearance: 'N', date: 'B' })
  const record = earlySiteRecord(id, 'c1050')
  assert.equal(record.sources['corner-trovaso-1041'].url, packet.sources['corner-trovaso-1041'].url)
  for (const [locale, limits] of [['en', [/June 1041/, /not yet located/, /may have been elsewhere/, /no building or ground is drawn/, /no evidence of the ground/]],
    ['it', [/giugno 1041/, /non ancora localizzato/, /poteva trovarsi altrove/, /non sono disegnati né edifici né terreno/, /non prova su quale suolo/]]]) {
    for (const limit of [/rivo mennolario/, /pp\. 240–242/, ...limits]) assert.match(properties.note[locale], limit)
    assert.doesNotMatch(properties.note[locale], /1028|Barbarigo|Caravello|1106/)
    assert.ok(earlyFeatureCard(id, 'c1050', undefined, locale).includes(properties.label[locale]), locale)
  }
  for (const era of earlyEditionIds.filter(era => era !== 'c1050')) assert.equal(earlySiteRecord(id, era), undefined, era)
  // Fill and line layers cannot draw a point, so the circle is the only mark, in 2D and 3D.
  for (const flat of [true, false]) {
    const style = earlyStyle('c1050', { flat })
    const shown = style.sources['early-sites'].data.features.find(feature => feature.properties.id === id)
    const layers = style.layers.filter(layer => layer.source === 'early-sites' &&
      (!layer.filter || featureFilter(layer.filter).filter({ zoom: 17 }, { type: 1, properties: shown.properties, geometry: [] })))
    assert.deepEqual(layers.filter(({ type }) => type !== 'line' && type !== 'fill').map(layer => layer.id), ['early-site-locator'], String(flat))
  }
  const { features } = earlySiteFeatures('c1050')
  assert.ok(!earlySceneLandmarks('c1050', features).some(landmark => landmark.id.includes('trovaso')))
})

test('Santo Stefano and San Martino di Murano become tentative locators at c. 1050, absent at c. 1000 and attested at c. 1100', () => {
  const { churches, noDisc } = packet.builtGround.c1050.parts.find(({ id }) => id === 'church-discs')
  const anchor = packet.anchors.find(({ id }) => id === 'murano-chapels-1054')
  assert.deepEqual([anchor.earliest, anchor.latest, anchor.grade, anchor.afterWindow], [1054, 1054, 'A', true])
  const grades = { position: 'C', footprint: 'N', height: 'N', roof: 'N', appearance: 'N' }
  const landmarks = earlySceneLandmarks('c1050', earlySiteFeatures('c1050').features)
  const later = new Map(earlySiteFeatures('c1100').features.map(feature => [feature.properties.id, feature]))
  for (const [name, church, coordinates] of [['santo-stefano', 'Santo Stefano', [12.35315, 45.4552]], ['san-martino', 'San Martino', [12.35819, 45.45786]]]) {
    const id = 'medieval-murano-' + name
    assert.equal(earlySiteRecord(id, 'c1000'), undefined, id)
    assert.ok(sites.has(id), id)
    assert.deepEqual(sites.get(id).geometry, { type: 'Point', coordinates }, id)
    assert.deepEqual(later.get(id).geometry, sites.get(id).geometry, id)
    const { properties, sources } = earlySiteRecord(id, 'c1050')
    assert.deepEqual([properties.kind, properties.height], ['locator', 0], id)
    // Testimony of 1054 about older practice makes use by July 1051 probable; c. 1100 has records on both sides.
    assert.deepEqual(properties.grades, { ...grades, date: 'C' }, id)
    assert.deepEqual(earlySiteRecord(id, 'c1100').properties.grades, { ...grades, date: 'B' }, id)
    assert.ok(properties.sourceIds.includes('murano-1054'), id)
    assert.equal(sources['murano-1054'].url, packet.sources['murano-1054'].url, id)
    // No reserved ground and no volume.
    assert.ok(!churches.includes('murano-' + name) && Object.hasOwn(noDisc, 'murano-' + name), id)
    assert.ok(!landmarks.some(landmark => landmark.id.includes('murano-' + name)), id)
    for (const [locale, limits] of [['en', [/January 1054/, /probabl|may |possibl|uncertain/, /approximate/]],
      ['it', [/gennaio 1054/, /probabil|forse|potrebbe|possibil|incert/, /indicativa|approssimativa/]]]) {
      for (const limit of limits) assert.match(properties.note[locale], limit, `${id} ${locale}`)
      const card = earlyFeatureCard(id, 'c1050', undefined, locale)
      assert.ok(card.includes(properties.label[locale]) && card.includes(church) && card.includes('1054'), `${id} ${locale}`)
    }
  }
  for (const [locale, path] of [['en', '/'], ['it', '/it/']]) {
    const eras = editions(locale)
    const story = eraId => {
      const era = eras.find(({ id }) => id === eraId)
      const place = placeForEra(era, 'early-murano', locale)
      const state = readState(`?era=${eraId}&place=early-murano`, eras, allPlaces)
      return earlyStory(era, place, nearestObservation(place, era.year), state, locale, path)
    }
    for (const [eraId, links] of [['c1000', 0], ['c1050', 1], ['c1100', 1]]) {
      const card = story(eraId)
      for (const id of ['medieval-murano-santo-stefano', 'medieval-murano-san-martino']) {
        assert.equal(card.split(`data-review-feature="${id}"`).length - 1, links, `${eraId} ${locale} ${id}`)
      }
    }
    assert.match(story('c1050'), /1054.*Santo Stefano.*San Martino/s)
    assert.match(story('c1050'), locale === 'en' ? /schematic.*cannot identify.*De Arcones/s : /schematici.*Nessuno.*De Arcones/s)
    assert.doesNotMatch(story('c1050'), /first marks them around 1100|La carta le indica a partire dal 1100/)
  }
})

test('the raised Torcello cathedral renders in masonry under reused Roman flanged tiles, each graded C', () => {
  const id = 'torcello-cathedral-orseolo'
  const { wall, roof, colour } = appearanceFor('c1050', id)
  assert.deepEqual([wall.value, roof.value, colour.value], ['masonry', 'roman-flanged-roof-tile', '#9b7966'])
  for (const field of [wall, roof, colour]) {
    assert.equal(field.grade, 'C')
    assert.match(field.note.en, /1050/)
    assert.match(field.note.it, /1050/)
  }
  const landmark = earlyRoofLandmarks('c1050', earlySiteFeatures('c1050').features).find(roof => roof.id === id)
  const colours = Object.fromEntries(landmark.build(false).children.map(mesh => {
    finishLandmarkMesh(mesh, 'c1050', id)
    return [mesh.material.name, '#' + mesh.material.color.getHexString()]
  }))
  assert.deepEqual(colours, { 'landmark-wall': '#9b7966', 'landmark-roof': periodMaterials['roman-flanged-roof-tile'].baseColor })
})

test('the hall’s survival after 976 is inferred, and the Torcello notes give the campanile’s and Santa Fosca’s real dating', () => {
  const hall = earlySiteRecord('ducal-castrum-hall', 'c1050').properties
  assert.equal(hall.grades.date, 'C')
  assert.match(hall.note.en, /survived the fire of 976[\s\S]*inferred/)
  assert.match(hall.note.it, /sopravvissuta all’incendio del 976[\s\S]*dedotto/)
  const torcello = placeForEra(editions('en').find(({ id }) => id === 'c1050'), 'early-torcello', 'en').observations[0]
  for (const [note, century] of [[earlySiteRecord('torcello-cathedral-orseolo', 'c1050').properties.note.en, /11th century/],
    [earlySiteRecord('torcello-cathedral-orseolo', 'c1050').properties.note.it, /XI secolo/], [torcello.text.en, /11th century/], [torcello.text.it, /XI secolo/]]) {
    assert.doesNotMatch(note, /before 1100|prima del 1100/)
    assert.match(note, century)
    assert.match(note, /1011/)
  }
})

test('the Altino oath is later evidence in c. 1050 and the decree dates the next account', () => {
  const oath = packet.anchors.find(({ id }) => id === 'altino-oath-1052')
  assert.deepEqual([oath.earliest, oath.latest, oath.grade, oath.afterWindow], [1052, 1052, 'A', true])
  assert.ok(oath.earliest > packet.window.latest)
  for (const locale of ['en', 'it']) {
    const it = locale === 'it'
    const before = placeForEra('c1050', 'early-altinum', locale).observations[0]
    assert.equal(before.year, 1050)
    assert.match(before.text[locale], it ? /1024.*decreto successivo.*1052.*incerto l’anno/ : /1024.*later decree.*1052.*year uncertain/)
    const later = placeForEra('c1100', 'early-altinum', locale)
    assert.equal(later.type, 'locator')
    const [decree] = later.observations
    assert.equal(decree.year, 1052)
    assert.match(decree.text[locale], it ? /14 gennaio.*Vitale.*Sant’Ilario.*a Treviso/ : /14 January.*Vitale.*Sant’Ilario.*at Treviso/)
    assert.equal(decree.url, packet.sources['altino-oath'].url)
    assert.ok(decree.citations.some(({ url }) => url === packet.sources['altino-decree'].url))
    for (const id of ['c1120', 'c1160']) {
      const place = placeForEra(id, 'early-altinum', locale)
      assert.equal(place.type, 'locator')
      const [estates] = place.observations
      assert.equal(estates.year, 1106)
      assert.match(estates.text[locale], it ? /1105.*1106.*dubita.*autenticità/ : /1105.*1106.*questions.*authenticity/)
      assert.match(estates.url, /nuovoarchiviovenetons27/)
    }
  }
})

test('Ammiana separates San Lorenzo from San Felice and dates the two fishing hearings', () => {
  const list = histories['early-ammiana'].find(row => row.year === 1064)
  assert.equal(list.grade, 'A')
  for (const locale of ['en', 'it']) {
    const notes = id => placeForEra(id, 'early-ammiana', locale).observations[0].text[locale]
    assert.match(list.text[locale], /San Lorenzo.*Piave.*1164.*1064/)
    assert.doesNotMatch(notes('c1050'), /Cenegia|1096/)
    assert.match(notes('c1100'), /1064.*1096.*Cenegia/)
    assert.doesNotMatch(notes('c1100'), /1105|1131/)
    assert.match(notes('c1120'), /1096.*Cenegia/)
    assert.doesNotMatch(notes('c1120'), /1105|Bono Aurio|1131/)
    assert.match(placeForEra('c1120', 'early-torcello', locale).observations[0].text[locale], /1105.*Bono Aurio.*Lido Albo/)
    assert.match(notes('c1160'), /1131.*Cenegia.*1153.*Filippo e Giacomo/)
  }
})

test('the island locators follow communities before the papal list and distinguish the witnesses afterwards', () => {
  const privilege = packet.anchors.find(({ id }) => id === 'torcello-pievi-1064')
  assert.deepEqual([privilege.earliest, privilege.grade, privilege.afterWindow], [1064, 'A', true])
  assert.match(privilege.note, /constructas et construendas/)
  for (const locale of ['en', 'it']) {
    const card = (era, id) => placeForEra(era, 'early-' + id, locale)?.observations[0]
    assert.equal(card('c700', 'burano'), undefined)
    assert.equal(card('c840', 'mazzorbo'), undefined)
    const pact = card('c840', 'burano')
    assert.match(pact.text[locale], /Buriani/)
    assert.match(pact.url, /840_PL/)
    assert.ok(pact.citations.some(({ url }) => url.includes('insediamenti-e-populi')))
    assert.match(card('c1000', 'burano').text[locale], /967.*983.*Orseolo/)
    assert.match(card('c1000', 'mazzorbo').text[locale], /Capello.*960/)
    const mazzorbo = card('c1050', 'mazzorbo').text[locale]
    assert.match(mazzorbo, /Capello.*960.*Dandolo.*1146/)
    assert.match(mazzorbo, /Giovanni Trono/)
    assert.doesNotMatch(mazzorbo, /1046/)
    for (const id of ['burano', 'mazzorbo']) {
      for (const era of ['c1000', 'c1050', 'c1100', 'c1120', 'c1160', 'c1200', 'c1346']) {
        assert.equal(placeForEra(era, 'early-' + id, locale).type, 'locator', era + id)
      }
      const list = card('c1100', id)
      assert.equal(list.year, 1064)
      assert.match(list.text[locale], id === 'burano' ? /ambas burianas/ : /maiorbiensem/)
      assert.match(list.url, /nuovoarchiviovenetons27/)
      assert.ok(list.citations.some(({ url }) => url.includes('wu.89097237788')))
      assert.doesNotMatch(list.text[locale], /1111|1151|1187/)
      assert.equal(card('c1200', id).year, 1187)
    }
    assert.equal(card('c1120', 'mazzorbo').year, 1111)
    assert.equal(card('c1160', 'burano').year, 1151)
    assert.doesNotMatch(card('c1160', 'mazzorbo').text[locale], /1151/)
  }
})

test('c. 1050 keeps locators at Burano, Mazzorbo and Poveglia and dated entries at Malamocco, Fusina and Sant’Ilario', () => {
  for (const locale of ['en', 'it']) {
    const at = id => placesForEra(editions(locale).find(era => era.id === id), locale)
    const card = (id, placeId) => at(id).find(place => place.id === placeId)
    for (const id of ['early-burano', 'early-mazzorbo', 'early-poveglia']) {
      assert.equal(card('c1050', id).type, 'locator', id)
      assert.match(card('c1050', id).observations[0].text[locale], locale === 'en' ? /is a locator/ : /è un localizzatore/, id)
      // The terrain at the point is tidal flat at the working water, and each point changes class at one other level
      // at least (Burano and Mazzorbo to channel at high water, Poveglia to marsh at low water).
      assert.match(card('c1050', id).observations[0].text[locale], locale === 'en' ? /at the working water level/ : /con l’acqua di riferimento/, id)
      assert.equal(card('c1100', id).type, 'locator', id)
    }
    const urls = observation => [observation.url, ...(observation.citations ?? []).map(({ url }) => url)]
    // The 996 lease is of San Zaccaria's marshes to men of Poveglia, and the Capello's public acts need not be at Mazzorbo.
    assert.match(card('c1050', 'early-poveglia').observations[0].text[locale], /San Zaccaria/)
    assert.doesNotMatch(card('c1050', 'early-poveglia').observations[0].text[locale], /its canals|i suoi canali/)
    assert.match(card('c1050', 'early-mazzorbo').observations[0].text[locale], locale === 'en' ? /not necessarily at Mazzorbo/ : /non necessariamente a Mazzorbo/)
    const malamocco = card('c1050', 'early-malamocco').observations[0]
    assert.match(malamocco.text[locale], locale === 'en' ? /still inhabited[\s\S]*No excavation, core or survey locates[\s\S]*April 1110/ : /ancora abitata[\s\S]*Nessuno scavo, carotaggio o indagine localizza[\s\S]*aprile 1110/)
    assert.ok(urls(malamocco).some(url => url.includes('bub_gb_jVY1AK4B_sgC')), 'the decree of 1110')
    // The dated act concerns the transfer. The loss of the rest of the town remains undated.
    const loss = histories['early-malamocco'].find(({ year }) => year === 1110)
    assert.equal(loss.grade, 'A')
    assert.ok(loss.url.endsWith('/page/n82/mode/1up'))
    assert.match(loss.text[locale], locale === 'en'
      ? /April 1110.*authorised Bishop Enrico Grancarolo.*Chioggia Maggiore.*no date.*whole town/s
      : /aprile 1110.*autorizzò il vescovo Enrico Grancarolo.*Chioggia Maggiore.*Non specifica.*intero abitato/s)
    assert.doesNotMatch(loss.text[locale], /give no year|non danno l’anno/)
    assert.ok(loss.citations.some(({ url }) => url.includes('bub_gb_jVY1AK4B_sgC')))
    const fusina = card('c1050', 'early-fusina').observations[0]
    assert.match(fusina.text[locale], /Brondolo.*Chioggia.*Rialto.*Fusina 1.*1050/s)
    assert.match(fusina.text[locale], locale === 'en' ? /south of Fusina/ : /a sud di Fusina/)
    assert.doesNotMatch(fusina.text[locale], /here only after|qui la laguna solo/)
    const ilario = card('c1050', 'early-sant-ilario').observations[0]
    assert.match(ilario.text[locale], /1028.*Adviche.*Bono.*44.*Perarolo.*24.*Pedraga.*Dogaletto.*Una/s)
    assert.doesNotMatch(ilario.text[locale], /883|1143/)
    for (const link of ['page/n303/', 'page/n304/', 'venezia-2/', 'comune.mira.ve.it']) assert.ok(urls(ilario).some(url => url.includes(link)), link)
    for (const study of ['geomorphologie.9815', '2396_11', 'books.efr.53825']) assert.ok(urls(fusina).some(url => url.includes(study)), study)
  }
})

test('what must not appear at c. 1050', () => {
  const ids = [...sites.keys()]
  for (const pattern of [/ducal-basilica/, /^ducal-campanile$/, /san-nicolo/, /patriarch/, /san-benetto/, /torcello-campanile|santa-fosca/,
    /burano|mazzorbo/, /murano-san-salvatore|murano-san-cipriano|san-cipriano-di-murano|murano-san-martino-early-church/, /arsenale/, /castello-salt|1106/, /san-giacomo-di-rialto/, /mint/, /vineyard/,
    /confin/, /bell-tower|belfry/]) {
    assert.ok(!ids.some(id => pattern.test(id)), String(pattern))
  }
  for (const id of ids.filter(id => /-early-church$/.test(id))) {
    const { roof, wall } = appearanceFor('c1050', id)
    assert.notEqual(roof.value, 'clay-roof-tile', id)
    assert.notEqual(wall.value, 'altinella-brick', id)
  }
  // The people at work of c. 1050, from the c. 1000 record.
  assert.ok(peopleEditionIds.includes('c1050'))
  const people = JSON.parse(readFileSync(new URL('../public/city/people/c1050.json', import.meta.url), 'utf8'))
  assert.equal(people.edition, 'c1050')
  assert.ok(!people.people.some(([, activity]) => ['porter', 'pedestrian'].includes(activity)))
})
