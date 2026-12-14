// The c. 1600 edition: one edition table for the bake and the front end, the slot filter of the tiles, c. 1600 in every
// edition list, the features that stand in c. 1600 and no change before its date
// (research/notes/city/period-city-1600.md#how-the-bake-builds-it).
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { featureFilter } from '@maplibre/maplibre-gl-style-spec'
import eventList from '../research/data/period-city/events.json' with { type: 'json' }
import packet from '../research/data/period-city/c1600.json' with { type: 'json' }
import build from '../research/data/period-city/c1600-build.json' with { type: 'json' }
import overrides from '../research/data/period-city/bake-overrides.json' with { type: 'json' }
import appearance from '../research/data/period-appearance.json' with { type: 'json' }
import palettes from '../research/data/period-palettes.json' with { type: 'json' }
import { editions } from '../src/catalog.js'
import { editionAtSlot, editionBit, editionSlot, editionTable, evidenceEditionIds } from '../src/evidence-editions.js'
import { cityStyle } from '../src/city-style.js'
import { landmarkDefinitions } from '../src/city-landmarks.js'
import { featureEvidence, revisionIds } from '../src/city-evidence.js'
import { islandCoverage } from '../src/island-evidence.js'
import { siteStates } from '../src/burano-torcello-evidence.js'
import { santAndreaFortState } from '../src/sant-andrea-fort-evidence.js'
import { santErasmoWorkStands, tezonGrandeId } from '../src/sant-erasmo-works-evidence.js'
import { muranoCampanileId, muranoDonatoId, muranoDonatoStates } from '../src/murano-evidence.js'
import { povegliaTowerEditions, povegliaTowerId, sanLazzaroStates } from '../src/minor-islands-evidence.js'
import { lidoSanNicolo, lidoSanNicoloStates } from '../src/lido-san-nicolo.js'
import { landmarkDefinitions as definitionsAt } from '../src/city-landmarks.js'
import { Scene } from 'three'
import maplibregl from 'maplibre-gl'
import fixturesC1600 from '../research/data/period-city/campo-fixtures-c1600.json' with { type: 'json' }
import { campoFixtureEvidence, campoFixtureForms, campoFixtures1500, campoFixturesFor } from '../src/campo-fixture-evidence.js'
import { attachCampoFixtures } from '../src/campo-fixtures-1500.js'
import boats1500 from '../research/data/boats/1500.json' with { type: 'json' }
import boatsC1600 from '../research/data/boats/c1600.json' with { type: 'json' }
import boatsC1729 from '../research/data/boats/c1729.json' with { type: 'json' }
import { boatEditionIds } from '../src/boat-records.js'
import { featureCard } from '../src/review-reader.js'
import { c1600Surface, carryBackNote, landmarkEvents, parcelEvents } from '../src/c1600-cards.js'
import { fittingForm } from '../src/roof-fitting-placement.js'
import fittingRules from '../research/data/roof-fitting-rules.json' with { type: 'json' }
import gaps from '../research/directory/gaps/c1600-edition.json' with { type: 'json' }
import cardIndex from '../research/data/period-city/c1600-cards.json' with { type: 'json' }
import { editions as catalogEditions } from '../src/catalog.js'
import sanMarcoC1729 from '../research/data/period-city/c1600.json' with { type: 'json' }
import { appearanceFor } from '../src/period-materials.js'
import { basilicaId, dogesPalaceId, loggettaId, piazzettaColumnsId } from '../src/san-marco-models.js'
import cutouts from '../research/data/period-city/landmark-cutouts.json' with { type: 'json' }
import { editionIds } from '../scripts/research-directory.mjs'
import { plannedReviewRecords } from '../scripts/review-cameras.mjs'

globalThis.location ??= /** @type {any} */ (new URL('https://example.org'))
const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const slot = editionSlot('c1600')
const events = Object.fromEntries(eventList.events.map(event => [event.id, event]))

const root = new URL('../public/city/tiles/16/', import.meta.url)
const walls = readdirSync(root).flatMap(x => readdirSync(new URL(x + '/', root)).flatMap(file => {
  const layer = new VectorTile(new Pbf(Uint8Array.from(readFileSync(new URL(`${x}/${file}`, root))))).layers.buildings
  return Array.from({ length: layer?.length ?? 0 }, (_, i) => layer.feature(i).properties).filter(p => p.tier === 'wall')
}))
const standing = (id, at = slot) => walls.filter(p => p.building_id === id && p.first <= at && at <= p.last)
const revisions = JSON.parse(read('public/city/revisions.geojson')).features.map(({ properties }) => properties)
const surfaceAt = (id, at = slot) => revisions.some(p => p.id === id && p.first <= at && at <= p.last)

test('estimated island groups keep their own sources in c. 1600 and do not claim to be traced', () => {
  for (const [group, year] of [['sant-erasmo-punta-vela', '1552'], ['minor-islands-tezon', '1565']]) {
    const [wall] = standing('island-block-' + group)
    assert.ok(wall, group)
    for (const [lang, label] of [['en', 'Illustrative building group'], ['it', 'Gruppo di edifici indicativo']]) {
      const html = featureCard('c1600', 'ordinary-building', lang, wall)
      assert.ok(html.includes(label) && html.includes(year), group + ' ' + lang)
    }
  }
})

test('the bake and the front end share one edition table, with c. 1600 at slot 0.5 and bit 8', () => {
  const python = [...read('scripts/period_city/slots.py').matchAll(/\('([a-z0-9]+)', (\d+), ([\d.]+), (\d+)\)/g)]
    .map(([, id, year, at, bit]) => ({ id, year: Number(year), slot: Number(at), bit: Number(bit) }))
  assert.deepEqual(editionTable, python)
  assert.deepEqual([editionSlot('c1600'), editionBit('c1600'), editionAtSlot(0.5)], [0.5, 8, 'c1600'])
  assert.deepEqual(evidenceEditionIds.slice(0, 3), ['1500', 'c1600', 'c1729'])
  assert.equal(editionSlot('c1200'), -1)
})

test('c. 1600 appears in every edition list, between 1500 and c. 1729', () => {
  const between = ids => ids.indexOf('c1600') === ids.indexOf('1500') + 1 && ids.indexOf('c1729') === ids.indexOf('c1600') + 1
  for (const locale of ['en', 'it']) assert.ok(between(editions(locale).map(({ id }) => id)), locale)
  assert.ok(between(editionIds), 'research directory')
  // Integer-like keys sort first in a JavaScript object, so these two are checked by membership.
  assert.ok(Object.hasOwn(appearance.editions, 'c1600') && Object.hasOwn(palettes, 'c1600'), 'appearance and palettes')
  const cameras = plannedReviewRecords().flatMap(({ photos }) => photos).filter(({ eraId }) => eraId === 'c1600')
  assert.ok(cameras.some(({ place }) => place === 'ponte-di-rialto') && cameras.some(({ district }) => district), 'review cameras')
  assert.ok(existsSync(new URL('../public/city/shore/c1600/', import.meta.url)), 'shore tiles')
  const [en, it] = ['en', 'it'].map(locale => editions(locale).find(({ id }) => id === 'c1600'))
  assert.equal(en.title, packet.editionNote.title.en.split(' · ')[1])
  assert.equal(it.title, packet.editionNote.title.it.split(' · ')[1])
  assert.equal(en.url, packet.sourceImages.find(({ recommended }) => recommended).url)
})

test('the city style draws a tile feature in c. 1600 when its run includes slot 0.5', () => {
  const drawn = (era, first, last) => {
    const layer = cityStyle(era).layers.find(({ id }) => id === 'city-buildings')
    return featureFilter(/** @type {any} */ (layer).filter).filter({ zoom: 16 }, /** @type {any} */ ({
      type: 3, properties: { tier: 'wall', first, last, building_id: 'osm-1-a', height: 10, base: 0 } }))
  }
  assert.deepEqual([[0, 0], [0, 0.5], [0.5, 1], [1, 1], [0, 7], [0.5, 0.5]].map(([first, last]) => drawn('c1600', first, last)),
    [false, true, true, false, true, true])
  assert.deepEqual([[0, 0.5], [0.5, 1], [1, 5]].map(([first, last]) => drawn('c1729', first, last)), [false, true, true])
  assert.deepEqual([[0, 0.5], [0.5, 1], [0, 0]].map(([first, last]) => drawn('1500', first, last)), [true, false, true])
})

test('c. 1600 builds every c. 1729 run back to slot 0.5 outside the dated sites', () => {
  const units = walls.filter(p => String(p.building_id).startsWith('roof-epfl1808-'))
  const builtBack = units.filter(p => p.first === slot)
  assert.ok(builtBack.length > 10000, `${builtBack.length} roof units built back`)
  assert.ok(units.filter(p => p.first === 1 && p.last === 1).length < 500)
  assert.ok(overrides.c1600.walls['outside-sites']['from-c1729'] > 14000)
})

test('inside the site of a change after 1600, c. 1600 shows the 1500 state', () => {
  // San Moisè, rebuilt 1632–1668: the present outline stands in for the earlier church as in 1500, not as in c. 1729.
  const moise = standing('osm-1388025550-c18bd917c55a731f')
  assert.ok(moise.length && moise.every(p => p.first === 0 && p.last === slot && p.event_ids.includes('san-moise-rebuilt')))
  // Ca' Pesaro, 1628–1710: its stock does not stand; the 1808 roof unit that 1500 draws on its site does.
  assert.equal(standing('osm-19269990-9a1db32037494d5c').length, 0)
  assert.ok(standing('roof-epfl1808-983-block-cedc34e845cf7e00').every(p => p.first === 0))
  assert.ok(standing('roof-epfl1808-983-block-cedc34e845cf7e00').length)
  // The Trinità and the earlier customs house stand on the Salute and Dogana sites; the c. 1729 units there do not.
  assert.ok(standing('block-before-trinita-cleared-for-salute').length)
  assert.ok(standing('block-before-dogana-da-mar-built').length)
  assert.equal(standing('roof-epfl1808-5769-block-31abc285c7b83230').filter(p => p.first === 1).length, 0)
  // The hall of the Teatro San Moisè (1620–40) is not drawn; its site is marked as in 1500.
  assert.equal(standing('roof-epfl1808-14557-block-f07d4503ac5a4253').length, 0)
  assert.ok(surfaceAt('teatro-san-moise-built-site'))
  for (const id of packet.revertFromC1729EventIds.filter(id => id !== 'ghetto-novissimo'))
    assert.equal(overrides.c1600.treatments[id], 'revert', id)
})

test('works under way in 1600 are marked as sites and the Procuratie Nuove keep ten arcades', () => {
  // The Prigioni Nuove, 1589–1614: neither the c. 1729 block nor any earlier wall stands; a site locator does.
  assert.equal(standing('roof-epfl1808-15796-block-645312517dbc7bb8').length, 0)
  for (const id of ['prigioni-nuove-built', 'san-pietro-di-castello-rebuilt', 'san-lorenzo-rebuilt', 'san-nicola-da-tolentino-built',
    'san-luca-rebuilt', 'teatro-san-luca-built', 'procuratie-nuove-built']) {
    assert.ok(surfaceAt(`${id}-site-c1600`), id)
    assert.ok(!surfaceAt(`${id}-site-c1600`, 0) && !surfaceAt(`${id}-site-c1600`, 1), id)
  }
  assert.equal(walls.filter(p => p.first <= slot && slot <= p.last && String(p.event_ids).includes('san-nicola-da-tolentino-built')).length, 0)
  // The Procuratie Nuove range stands only in its ten eastern arcades, on cards of its own.
  const procuratie = standing('osm-176512910-07658f2688430445')
  assert.ok(procuratie.length && procuratie.every(p => p.first === slot && p.last === slot && p.event_ids === 'procuratie-nuove-built'))
  assert.equal(standing('san-marco-c1729-procuratie-nuove-west-wing').length, 0)
  assert.equal(build.treatments['procuratie-nuove-built'].arcades, 10)
  // The sacche behind the Fondamente Nove are bare reclaimed ground.
  assert.ok(revisions.some(p => p.id === 'fondamente-nove-sacche-filled-site-c1600' && p.kind === 'reclaimed' && p.first === slot))
  assert.ok(surfaceAt('san-giorgio-maggiore-facade-c1600'))
})

test('nothing stands in c. 1600 before its date', () => {
  // A change between 1500 and c. 1729 that began after 1600, other than a demolition, which a wall cites while it stands.
  const later = id => events[id] && events[id].earliest > 1600 && events[id].kind !== 'demolition' &&
    events[id].effect.before.includes(0) && events[id].effect.after.includes(1)
  for (const p of walls.filter(p => p.first <= slot && slot <= p.last)) {
    for (const id of String(p.event_ids ?? '').split(',').filter(later)) {
      // A wall that cites a later change stands only as the earlier state that 1500 also draws.
      assert.ok(p.first <= 0, `${p.building_id} cites ${id} (${events[id].earliest}) but first stands in slot ${p.first}`)
    }
  }
  // A site locator named after a later construction marks the site before it, as at San Cassiano, so only the sites
  // c. 1600 marks for works under way and the surfaces of a change are checked.
  for (const p of revisions.filter(p => p.first <= slot && slot <= p.last && p.first > 0)) {
    const event = Object.keys(events).find(id => p.id.startsWith(id))
    if (!event || (p.kind === 'site-locator' && !p.id.endsWith('-site-c1600'))) continue
    assert.ok(events[event].earliest <= 1600, `${p.id} first stands after 1500 for an event of ${events[event].earliest}`)
  }
  const landmarks = new Map(landmarkDefinitions('c1600').map(definition => [definition.id, definition]))
  assert.ok(!landmarks.has('ponte-dell-accademia'))
  assert.match(landmarks.get('santa-maria-della-salute')?.build(false).name ?? '', /Trinità/)
  assert.ok(landmarks.has('il-redentore'))
  assert.match(landmarks.get('ponte-di-rialto').build(false).name, /stone|pietra/i)
  assert.equal(appearance.editions.c1600, appearance.editions['1500'])
})

test('the San Marco models stand in c. 1600 in their 1600 state, with no podium, gate or Ponte dei Sospiri', () => {
  // The palace's evidence and appearance follow c. 1729's except where the model changes: the bridge is not drawn.
  const palace = featureEvidence('c1600', dogesPalaceId)
  assert.match(palace.attributes.date.note.en, /not drawn/)
  assert.match(palace.attributes.date.note.it, /non è disegnato/)
  assert.doesNotMatch(featureEvidence('c1729', dogesPalaceId).attributes.date.note.en, /not drawn/)
  // The Loggetta stands without the podium and portals of 1663 or Gai's gate of 1735–37.
  const loggetta = featureEvidence('c1600', loggettaId)
  assert.doesNotMatch(loggetta.attributes.position.note.en, /podium in front/)
  assert.doesNotMatch(loggetta.attributes.appearance.note.en, /gate/)
  assert.match(loggetta.attributes.date.note.en, /came later/)
  assert.match(featureEvidence('c1729', loggettaId).attributes.position.note.en, /podium in front/)
  // Every model graded A, B or C, and each takes its appearance in c. 1600.
  for (const id of [dogesPalaceId, basilicaId, piazzettaColumnsId, loggettaId]) {
    for (const [attribute, { grade }] of Object.entries(featureEvidence('c1600', id).attributes)) {
      assert.match(grade, id === piazzettaColumnsId && attribute === 'roof' ? /^N$/ : /^[ABC]$/, `${id} ${attribute}`)
    }
  }
  assert.equal(appearanceFor('c1600', 'loggetta-del-sansovino').wall.value, 'marble')
  assert.equal(appearanceFor('c1600', 'ponte-di-rialto').facade.value, 'rialto-stone-bridge')
  // The models draw themselves over the tiles rather than through a cut-out, so no landmark reverts for them.
  const sites = new Set(Object.keys(cutouts.sites))
  for (const id of [dogesPalaceId, basilicaId, piazzettaColumnsId, loggettaId]) assert.ok(!sites.has(id), id)
  for (const { cutouts: names } of Object.values(build.landmarkReverts)) for (const name of names) assert.ok(sites.has(name), name)
})

test('the island areas are built back from c. 1729, with the changes after 1600 in their 1500 state', () => {
  const record = overrides.c1600.islands
  assert.deepEqual(Object.keys(record), ['burano-torcello', 'lido', 'minor-islands', 'murano', 'sant-erasmo'])
  // Each area's landmark models take the states the bake derives.
  assert.deepEqual(siteStates('c1600'), record['burano-torcello'].landmarks)
  assert.equal(siteStates('c1600')['san-martino-bell-tower'], 'earlier-tower')
  assert.equal(santAndreaFortState('c1600'), record['sant-erasmo'].landmarks['forte-sant-andrea'])
  assert.equal(santErasmoWorkStands('c1600', tezonGrandeId), record['sant-erasmo'].landmarks[tezonGrandeId] === 'standing')
  assert.equal(muranoDonatoStates.c1600, record.murano.landmarks[muranoDonatoId])
  assert.equal(povegliaTowerEditions.includes('c1600'), record['minor-islands'].landmarks['poveglia-bell-tower'] === 'present')
  assert.equal(sanLazzaroStates.c1600, record['minor-islands'].landmarks['san-lazzaro-degli-armeni'])
  assert.equal(lidoSanNicoloStates.c1600, record.lido.landmarks['san-nicolo'])
  // Outside the reverted block group and kept outlines, the island walls of c. 1600 are those of c. 1729: Palazzo
  // Giustinian (1689), Santa Maria Elisabetta (parish of 1627) and Malamocco's bell tower (17th century) stand from c. 1729.
  const later = build.islands.events.lido['santa-maria-elisabetta-church'].keep.concat(build.islands.unlisted.lido['malamocco-bell-tower'].keep)
  const after1600 = ['murano-palazzo-giustinian', 'burano-torcello-rosario-houses', 'burano-torcello-mazzorbo-bank',
    'burano-torcello-denaix-blocks', 'sant-erasmo-boarie', 'minor-islands-poveglia-house']
  const laterIsland = id => after1600.some(group => id.startsWith('island-block-' + group)) || later.includes(id)
  const island = at => new Set(walls.filter(p => String(p.building_id).startsWith('island-') && p.first <= at && at <= p.last)
    .map(p => p.building_id))
  const late = island(editionSlot('c1729'))
  for (const group of after1600) assert.ok([...late].some(id => id.startsWith('island-block-' + group)), group)
  // Inside the site of Burano's Denaix blocks, which c. 1600 reverts, 1500's conjectural parish rows stand instead.
  const restored = [...island(slot)].filter(id => !late.has(id))
  assert.ok(restored.length > 0 && restored.every(id => id.startsWith('island-block-burano-torcello-parish-rows')), restored.join(' '))
  assert.deepEqual([...island(slot)].filter(id => late.has(id)).sort(), [...late].filter(id => !laterIsland(id)).sort())
  // So are their dated surfaces, in the bake and in the reader.
  const surfaces = at => revisions.filter(p => p.area && p.first <= at && at <= p.last).map(p => p.id).sort()
  assert.deepEqual(surfaces(slot), surfaces(editionSlot('c1729')))
  const read = eraId => revisionIds(eraId).filter(id => surfaces(editionSlot('c1729')).includes(id)).sort()
  assert.deepEqual(read('c1600'), read('c1729'))
  // The area cards say so in a note of their own and keep c. 1729's grades.
  assert.match(islandCoverage('murano', 'c1600').note.en, /built back from c\. 1729.*Palazzo Giustinian/)
  for (const area of ['murano', 'burano-torcello', 'sant-erasmo', 'lido', 'minor-islands']) {
    assert.deepEqual(islandCoverage(area, 'c1600').grades, islandCoverage(area, 'c1729').grades, area)
    assert.notEqual(islandCoverage(area, 'c1600').note.en, islandCoverage(area, 'c1729').note.en, area)
  }
  // The review of 7eb2636d8: San Lazzaro's card does not apply Mekhitar's rebuilding of 1717–1740 to 1600, and the
  // Lazzaretto Nuovo locator has the Tezon Grande standing in c. 1600.
  assert.doesNotMatch(islandCoverage('minor-islands', 'c1600').note.en, /1717–1740/)
  assert.match(featureEvidence('c1600', 'sant-erasmo-lazzaretto-nuovo').note.en, /stands in c\. 1600 as its own model/)
  assert.match(featureEvidence('c1729', 'sant-erasmo-lazzaretto-nuovo').note.en, /stands from c\. 1600 as its own model/)
  assert.match(build.islands.events['sant-erasmo']['se-old-church'].reason.en, /rebuilt in 1120 and pulled down/)
  // Santi Maria e Donato holds its south annex, of the 16th or 17th century, and records the baptistery that stood until
  // 1719; Poveglia's tower, first shown in 1735–1738, is held.
  const donato = featureEvidence('c1600', muranoDonatoId)
  assert.match(donato.note.en + ' ' + Object.values(donato.attributes).map(({ note }) => note.en).join(' '), /1535 and 1653/)
  assert.equal(muranoDonatoStates.c1600, 'before-south-range')
  assert.ok(!povegliaTowerEditions.includes('c1600'))
  assert.ok(!definitionsAt('c1600').some(({ id }) => id === povegliaTowerId))
  // The Lido's San Nicolò stands as the basilica with the monastery round the cloister of 1530.
  assert.ok(definitionsAt('c1600').some(({ id }) => id === 'lido-san-nicolo-1600'))
  // The island models are graded A to C, or N: no D in a detailed site. Burano's earlier tower is carried from the
  // woodcut of 1500, so its date is C in c. 1600.
  const models = ['torcello-cathedral', 'santa-fosca', 'torcello-bell-tower', 'san-martino-burano', 'santa-caterina-bell-tower',
    'san-martino-bell-tower', 'forte-sant-andrea', tezonGrandeId, muranoDonatoId, muranoCampanileId, 'lido-san-nicolo-1600']
  for (const id of models) {
    const evidence = featureEvidence('c1600', id)
    assert.ok(evidence, id)
    for (const [attribute, { grade, note }] of Object.entries(evidence.attributes)) {
      assert.match(grade, /^[ABCN]$/, `${id} ${attribute}`)
      assert.ok(note.en && note.it, `${id} ${attribute}`)
    }
  }
  assert.equal(featureEvidence('c1600', 'san-martino-bell-tower').attributes.date.grade, 'C')
  assert.equal(featureEvidence('1500', 'san-martino-bell-tower').attributes.date.grade, 'B')
  assert.match(featureEvidence('c1600', 'forte-sant-andrea').attributes.date.note.en, /carried back to c\. 1600/)
})

test('c. 1600 keeps the wellheads and the San Luca flagstaff of 1500 on open ground, with their date at C', () => {
  // Every fixture of 1500 is decided once, and each one kept stands clear of every c. 1600 and c. 1729 wall.
  const decided = [...fixturesC1600.standing, ...fixturesC1600.held.map(({ id }) => id)]
  assert.deepEqual(decided.toSorted(), campoFixtures1500.map(({ id }) => id).toSorted())
  const kept = campoFixturesFor('c1600')
  assert.deepEqual(kept.map(({ id }) => id), fixturesC1600.standing)
  assert.equal(kept.length, 16)
  const inRing = ([px, py], ring) => {
    let inside = false
    for (let i = 1; i < ring.length; i++) {
      const [ax, ay] = ring[i - 1]
      const [bx, by] = ring[i]
      if ((ay > py) !== (by > py) && px < ax + (bx - ax) * (py - ay) / (by - ay)) inside = !inside
    }
    return inside
  }
  const n = 2 ** 16
  for (const fixture of kept) {
    const [lng, lat] = fixture.coordinate
    const half = (fixture.kind === 'wellhead' ? campoFixtureForms.wellhead.step[0] : campoFixtureForms.flagstaff.pedestal[0]) / 2
    const corners = [[0, 0], [-half, -half], [-half, half], [half, -half], [half, half]]
      .map(([east, north]) => [lng + east / 78100, lat + north / 111200])
    const [x, y] = [Math.floor((lng + 180) / 360 * n), Math.floor((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * n)]
    for (const at of [slot, editionSlot('c1729')]) {
      const rings = []
      for (const tx of [x - 1, x, x + 1]) {
        for (const ty of [y - 1, y, y + 1]) {
          const path = new URL(`../public/city/tiles/16/${tx}/${ty}.pbf`, import.meta.url)
          if (!existsSync(path)) continue
          const layer = new VectorTile(new Pbf(Uint8Array.from(readFileSync(path)))).layers.buildings
          for (let i = 0; i < (layer?.length ?? 0); i++) {
            const feature = layer.feature(i)
            const { tier, first, last } = feature.properties
            if (tier !== 'wall' || first > at || last < at) continue
            const geometry = feature.toGeoJSON(tx, ty, 16).geometry
            rings.push(...(geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates))
          }
        }
      }
      assert.ok(rings.length > 20, `${fixture.id}: walls around it`)
      for (const point of corners) {
        assert.ok(!rings.some(([outer, ...holes]) => inRing(point, outer) && !holes.some(hole => inRing(point, hole))),
          `${fixture.id} stands inside a wall in slot ${at}`)
      }
    }
    // The woodcut dates it in 1500 (B); c. 1600 carries it, so C. The other grades are those of 1500.
    const early = campoFixtureEvidence(fixture)
    const late = campoFixtureEvidence(fixture, 'c1600')
    assert.equal(early.grades.date.grade, 'B')
    assert.equal(late.grades.date.grade, 'C')
    assert.ok(late.grades.date.reason.en && late.grades.date.reason.it)
    for (const attribute of ['position', 'footprint', 'height', 'roof', 'appearance']) assert.deepEqual(late.grades[attribute], early.grades[attribute])
  }
  // The c. 1600 scene draws them, each instance naming its c. 1600 record.
  const origin = maplibregl.MercatorCoordinate.fromLngLat([12.335, 45.435])
  const scene = new Scene()
  const remove = attachCampoFixtures(scene, 'c1600', origin, origin.meterInMercatorCoordinateUnits())
  assert.deepEqual(scene.children.map(mesh => [mesh.name, mesh.count]),
    [['campo-fixtures/wellhead', 15], ['campo-fixtures/pedestal', 1], ['campo-fixtures/mast', 1]])
  assert.ok(scene.children[0].userData.campoFixtures.every(({ grades }) => grades.date.grade === 'C'))
  remove()
})

test('c. 1600 has boats of the types in use in 1600, between the densities of 1500 and c. 1729', () => {
  assert.ok(boatEditionIds.includes('c1600'))
  // Every type's supported years take in 1600, and none is graded B: no view of about 1600 has been read for boats.
  for (const [id, type] of Object.entries(boatsC1600.types)) {
    assert.ok(type.years[0] <= 1600 && 1600 <= type.years[1], id)
    for (const [attribute, { grade }] of Object.entries(type.grades)) assert.match(grade, /^[CD]$/, `${id} ${attribute}`)
  }
  // Each working density or count lies between the two neighbours', and each range takes in both of theirs.
  for (const [rule, key] of [['moored', 'per100m'], ['underWay', 'count']]) {
    for (const water of ['rio', 'canal', 'open']) {
      const [early, late, own] = [boats1500, boatsC1729, boatsC1600].map(record => record[rule][water][key])
      assert.ok(own[1] >= Math.min(early[1], late[1]) && own[1] <= Math.max(early[1], late[1]), `${rule} ${water}`)
      assert.ok(own[0] <= Math.min(early[0], late[0]) && own[2] >= Math.max(early[2], late[2]), `${rule} ${water}`)
    }
  }
  // No ship or galley is placed until a view of about 1600 is read for them.
  assert.deepEqual(boatsC1600.berths, [])
  assert.ok(boatsC1600.exclusions.some(({ reason }) => /c1600-boats-ships/.test(reason.en)))
  const shipped = JSON.parse(read('public/city/boats/c1600.json'))
  assert.equal(shipped.edition, 'c1600')
  assert.ok(shipped.boats.length > 2000)
})

// The 24 walls the independent review of 7eb2636d8 sampled in San Marco and Castello.
const reviewSample = ["roof-epfl1808-9956-block-f6026a77bfd4f6d6", "roof-epfl1808-10100-block-b2a0a2d239f6ea28", "roof-epfl1808-935-block-c84b6ae1bad274c8", "roof-epfl1808-11723-block-db1a4d1aa57a78e6", "roof-epfl1808-14813-block-10369d4c21b5780d", "roof-epfl1808-8605-block-e039fe0d8463911c", "osm-8136903510-a105f13634df534a", "roof-epfl1808-7657-block-329944897cc8ead9", "roof-epfl1808-14946-block-f07d4503ac5a4253", "roof-epfl1808-6552-block-960fccf455f8a511", "roof-epfl1808-12169-block-8aae6960764c7046", "osm-19269850-bb8ff4f4f053c5a4", "roof-epfl1808-6179-block-a84ee9e2feda41ff", "roof-epfl1808-8981-block-1f81639b88ac5f38", "roof-epfl1808-6298-block-a84ee9e2feda41ff", "roof-epfl1808-6051-block-a2993a45a774d5bb", "roof-epfl1808-10149-block-5fb2f78bc29fcb87", "roof-epfl1808-8810-way-4121-block-636d618103a6d789", "roof-epfl1808-6279-block-a84ee9e2feda41ff", "roof-epfl1808-7567-block-b3dea41e6974cf9b", "roof-epfl1808-8688-block-4d97c0688aff7f63", "roof-epfl1808-9871-block-fc0b20c45e6aa2ad", "roof-epfl1808-7457-block-eacd7be8f8c80e87", "roof-epfl1808-7546-block-fef56665703d8332"]

test('a c. 1600 wall card says why the wall stands in 1600, with its date at C at most', () => {
  for (const id of reviewSample) {
    const p = standing(id)[0]
    assert.ok(p, id)
    for (const [locale, reason] of [['en', /no dated change between (them|1600 and c\. 1729) touches its site/], ['it', /nessun cambiamento datato fra/]]) {
      const html = featureCard('c1600', 'ordinary-building', locale, p)
      assert.match(html, reason, `${id} ${locale}`)
    }
  }
  // The runs a wall of c. 1600 can belong to, and a piece drawn for c. 1600 alone, with the bake's index.
  const form = { en: 'Building from the 1808 cadastre', it: 'Edificio dal catasto del 1808' }
  const note = (/** @type {Record<string, unknown>} */ properties) => carryBackNote(properties, form)?.en
  const [notTwin] = cardIndex.notTwins
  const keptBy = (/** @type {(key: string) => boolean} */ test) => Object.entries(cardIndex.kept).find(([, key]) => test(key))?.[0]
  assert.match(note({ first: 0.5, last: 5, building_id: notTwin }), /first stands on this outline in c\. 1729 \(“Building from the 1808 cadastre”/)
  assert.match(note({ first: 0.5, last: 1, building_id: 'twinned-in-1500' }), /c\. 1729 state \(“Building from the 1808 cadastre”.*stands on the same outline in 1500 and in c\. 1729, and no dated change between 1600 and c\. 1729/)
  assert.match(note({ first: 0, last: 1 }), /stands on the same outline and in the same form in 1500 and in c\. 1729/)
  assert.match(note({ first: 0, last: 0.5, building_id: keptBy(key => key === 'band') }), /keeps the 1500 state here: its c\. 1729 successor reaches into the Fondamente Nove band/)
  const byEvent = keptBy(key => Object.hasOwn(events, key))
  assert.match(note({ first: 0, last: 0.5, building_id: byEvent }), new RegExp(`a change dated after 1600, ${events[cardIndex.kept[byEvent]].title.en.replace(/[()]/g, '.')} \\(\\d{4}`))
  assert.equal(note({ first: 0.5, last: 0.5 }), undefined)
  assert.match(note({ first: 0.5, last: 0.5, c1600_from: 'twin', c1600_reason: 'band' }), /stands on the same outline in 1500.*cut at the band/)
  assert.match(note({ first: 0.5, last: 0.5, c1600_from: 'c1729', c1600_reason: 'facade' }), /first stands on this outline.*cut at the strip/)
})

test('job G: the c. 1600 cards of the band, Ca’ Vendramin and the islands read as their tiles and evidence say', () => {
  // A house kept in its 1500 state behind the band names its c. 1729 successor; unit 11122 is cut at the band.
  const restored = overrides.c1600.gaveWay.early
  assert.ok(restored.length >= 8)
  for (const id of restored) {
    const p = standing(id).find(({ first, last }) => first < slot && last === slot)
    assert.ok(p, id)
    assert.match(featureCard('c1600', 'ordinary-building', 'en', p), /successor reaches into the Fondamente Nove band/, id)
  }
  const cut = walls.find(p => /^roof-epfl1808-11122-/.test(p.building_id) && p.first === slot && p.last === slot)
  assert.equal(cut.c1600_reason, 'band')
  assert.match(featureCard('c1600', 'ordinary-building', 'en', cut), /cut at the band/)
  // Ca' Vendramin's tiles carry footprint D in c. 1600 only, and no wall the card caps at C keeps A or B on its tile.
  const vendramin = walls.filter(p => p.building_id.startsWith('roof-epfl1808-11522-'))
  assert.ok(vendramin.some(p => p.first === slot && p.last === slot))
  for (const p of vendramin) assert.equal(p.footprint_grade, p.first <= slot && slot <= p.last ? 'D' : 'C', `${p.first}–${p.last}`)
  const capped = walls.filter(p => p.first <= slot && slot <= p.last && typeof p.evidence_id === 'string' &&
    (p.first !== slot || p.last !== slot || p.c1600_from))
  assert.ok(capped.length > 15000)
  assert.deepEqual(capped.filter(p => ['A', 'B'].includes(p.date_grade)).map(p => p.building_id), [])
  for (const id of ['san-marco-c1729-san-geminiano', 'san-marco-c1729-procuratie-vecchie-west-wing', 'osm-4308969490-58f59cd31c6c6efb']) {
    assert.deepEqual(standing(id).map(p => p.date_grade), standing(id).map(() => 'C'), id)
  }
  // Each card's grades are its tile's, for every regraded or cut wall and a spread of the rest.
  const grade = (/** @type {string} */ html, /** @type {string} */ attribute) => html.match(new RegExp(`data-grade-attr="${attribute}"><dt>[^<]+</dt><dd><details><summary>([A-DN])`))?.[1]
  const sample = [...capped.filter(p => p.c1600_from), ...capped.filter((_, i) => i % 97 === 0)]
  for (const p of sample) {
    const html = featureCard('c1600', 'ordinary-building', 'en', p)
    for (const attribute of ['position', 'footprint', 'height', 'roof', 'appearance', 'date']) {
      assert.equal(grade(html, attribute), p[`${attribute}_grade`], `${p.building_id} ${attribute}`)
    }
  }
  // Ca' Vendramin's date row names the enlargement of 1614 in place of "no dated change", and a carried-back wall whose card
  // lists a change begun by c. 1729 but ended after it says that c. 1729 still draws the state before it.
  const vendraminCard = featureCard('c1600', 'ordinary-building', 'en', vendramin.find(p => p.first === slot))
  assert.match(vendraminCard, /the only change known on its site between 1600 and c\. 1729, Scamozzi’s enlargement of its garden wing in 1614/)
  assert.doesNotMatch(vendraminCard, /no dated change between 1600 and c\. 1729 touches its site/)
  const fosca = standing('osm-19270230-c1337699f15b621a').find(p => p.first === slot)
  assert.match(featureCard('c1600', 'ordinary-building', 'en', fosca), /Santa Fosca rebuilt \(1679–1741\), which the card lists, ends after c\. 1729, and c\. 1729 still draws the state before it/)
  // A site locator's height reads N in the grade view, as on its card.
  assert.equal(featureEvidence('c1600', 'teatro-san-moise-built-site').attributes.height.grade, 'N')
  // The index knows every surface standing in c. 1600.
  for (const p of revisions.filter(p => p.first <= slot && slot <= p.last)) assert.ok(Object.hasOwn(cardIndex.surfaces, p.id), p.id)
})

test('job G: San Nicolò in c. 1600 keeps its ranges clear of the basilica, draws its bell tower, and its cards say so', () => {
  const points = (/** @type {string} */ eraId) => {
    const out = /** @type {number[][]} */ ([])
    lidoSanNicolo(eraId)?.build(false).traverse((/** @type {any} */ item) => {
      const position = item.geometry?.getAttribute('position')
      for (let i = 0; i < (position?.count ?? 0); i++) out.push([position.getX(i), position.getY(i), position.getZ(i)])
    })
    return out
  }
  const model = points('c1600')
  // Nothing rises over the basilica's south aisle (local x 3.5–7 m, y 0–17.5 m) above its roofs, as in 1500.
  const overAisle = (/** @type {number[][]} */ list) => list.filter(([x, y, z]) => x > 3.6 && x < 6.9 && y > 0.1 && y < 17.4 && z > 9.5)
  assert.deepEqual(overAisle(model), [])
  assert.deepEqual(overAisle(points('1500')), [])
  // The fifteenth-century shaft rises to the belfry at the later tower's place.
  assert.ok(model.some(([x, y, z]) => Math.abs(x + 14.2) <= 3.1 && Math.abs(y + 44.4) <= 3.1 && z >= 28))
  const lidoNote = islandCoverage('lido', 'c1600').note
  assert.match(lidoNote.en, /bell tower beside it that Gallo’s drawing of 1559 shows/)
  assert.match(lidoNote.en, /Castel Vecchio/)
  assert.match(lidoNote.en, /Santa Maria Assunta/)
  const nicolo = featureEvidence('c1600', 'lido-san-nicolo-1600')
  assert.doesNotMatch(nicolo.note.en, /bell tower are not drawn/)
  assert.match(nicolo.note.en, /about 1620/)
  assert.ok(Object.values(nicolo.attributes).every(({ grade }) => grade === 'C'))
  assert.match(build.islands.events.lido['san-nicolo-church-1627'].note.en, /bell tower/)
  // Santa Maria Assunta's c. 1600 card carries the area's c. 1600 note, not c. 1729's.
  const assunta = standing('island-ctrn-0282c918-7c56-4bfd-b72f-992d5e6a8adc')[0]
  const html = featureCard('c1600', 'ordinary-building', 'en', assunta)
  assert.ok(html.includes(lidoNote.en.slice(0, 120)))
  assert.doesNotMatch(html, /Its church, Santa Maria Elisabetta’s church, a parish from 1627/)
  assert.match(html, /stands on the same outline in 1500 and in c\. 1729/)
  // San Lazzaro's note no longer reads Corner as giving the island in 1182.
  assert.doesNotMatch(islandCoverage('minor-islands', 'c1600').note.en, /1182/)
  // San Giorgio has a c. 1600 note of its own.
  assert.match(featureEvidence('c1600', 'san-giorgio-maggiore').note.en, /^In 1600 Palladio’s church of 1565 stands without its façade/)
})

test('the c. 1600 cards of the San Marco and Castello review read as the evidence allows', () => {
  // The edition note says what was compared, not a check against plans of 1597–1630.
  assert.doesNotMatch(sanMarcoC1729.editionNote.note.en, /checked against plans/)
  assert.match(sanMarcoC1729.editionNote.note.en, /Arzenti.*Scolari.*after 1631/)
  assert.match(catalogEditions('it').find(({ id }) => id === 'c1600').depiction ?? sanMarcoC1729.editionNote.note.it, /Arzenti/)
  // A site locator grades its outline C and the building it does not draw N; open water has no height; a surface
  // carried back from c. 1729 shows its appearance at C at most.
  const card = id => featureEvidence('c1600', id)
  const theatre = c1600Surface(card('teatro-san-moise-built-site'), { kind: 'site-locator', first: 0, last: 0.5 })
  assert.deepEqual(['footprint', 'height', 'roof', 'appearance'].map(a => theatre.attributes[a].grade), ['C', 'N', 'N', 'N'])
  const dock = c1600Surface(card('arsenale-before-dry-docks-c1729'), { kind: 'water', first: 0.5, last: 1 })
  assert.equal(dock.attributes.height.grade, 'N')
  const rio = c1600Surface(card('rio-de-castelo'), { kind: 'water', first: 0.5, last: 1 })
  assert.deepEqual([rio.attributes.height.grade, rio.attributes.appearance.grade], ['N', 'C'])
  assert.match(featureCard('c1600', 'teatro-san-moise-built-site', 'en', { kind: 'site-locator', first: 0, last: 0.5 }), /does not apply/)
  // The Zecca's card dates it by its own event, not the Library's on the next site.
  const zecca = standing('osm-4310036220-7d6cd0d7228a44fc')[0]
  const html = featureCard('c1600', 'ordinary-building', 'en', zecca)
  assert.match(html, /Zecca rebuilt by Sansovino/)
  assert.doesNotMatch(html, /Libreria Sansoviniana built on the Piazzetta/)
  // The Loggetta has no podium in its introduction and its date is C, as the event register grades it.
  const loggetta = featureEvidence('c1600', loggettaId)
  assert.doesNotMatch(loggetta.note.en, /balustraded podium\./)
  assert.equal(loggetta.attributes.date.grade, 'C')
  assert.equal(featureEvidence('c1729', loggettaId).attributes.date.grade, 'B')
  // The Procuratie Nuove's card says the ten arcades are drawn as a volume.
  assert.match(build.treatments['procuratie-nuove-built'].note.en, /arcades are not modelled/)
})

test('c. 1600 leaves out what it cannot draw: walls in open water, the façade works and the bare Fondamente Nove band', () => {
  const { gaveWay } = overrides.c1600
  // The two volumes in the water before San Giorgio's harbour wall stand in 1500 and c. 1729, not in c. 1600.
  for (const id of ['osm-21069800-7490a7aec69609a9', 'osm-21069800-cf5915124a271ac6']) {
    assert.ok(gaveWay.water.includes(id), id)
    assert.deepEqual(standing(id), [], id)
    assert.ok(standing(id, editionSlot('c1729')).length && standing(id, editionSlot('1500')).length, id)
  }
  // San Giorgio's church gives way to the façade strip, which spans its front.
  assert.ok(gaveWay.cut.includes('osm-8136074632-5e5380cbdfa68671'))
  assert.ok(standing('osm-8136074632-5e5380cbdfa68671').every(p => p.first === slot && p.last === slot))
  // San Francesco di Paola, begun in 1588 and described as rebuilt only in 1604, is a works site.
  assert.equal(build.treatments['san-francesco-di-paola-rebuilt'].treatment, 'site')
  assert.ok(surfaceAt('san-francesco-di-paola-rebuilt-site-c1600'))
  assert.ok(!walls.some(p => p.first <= slot && slot <= p.last && String(p.event_ids ?? '').includes('san-francesco-di-paola-rebuilt')))
})

test('the review of Cannaregio, Santa Croce and San Polo: old houses keep their 1500 state and nothing doubles up', () => {
  const { gaveWay } = overrides.c1600
  // The eight units whose c. 1729 state lies mostly in the Fondamente Nove band stand in their 1500 state, behind it.
  for (const id of ["roof-epfl1808-11095-way-20596-block-530e4796b5828514", "roof-epfl1808-11114-block-530e4796b5828514", "roof-epfl1808-11124-block-530e4796b5828514", "roof-epfl1808-11184-block-82244e52a76e9780", "roof-epfl1808-11230-block-c21bde1bcd5dd5ef", "roof-epfl1808-8079-block-2857cb2bc150c697", "roof-epfl1808-8394-block-f69dfdd1096a50f1", "roof-epfl1808-8414-block-7c02a5a4e9a4323a"]) {
    assert.ok(gaveWay.early.includes(id), id)
    assert.ok(standing(id).some(p => p.first <= editionSlot('1500') && p.last === slot), id)
    assert.ok(!standing(id).some(p => p.first === slot && p.last >= editionSlot('c1729')), id)
  }
  // Palazzo Mocenigo's c. 1729 piece, inside its 1500 state, leaves c. 1600, so one roof stands there.
  assert.deepEqual(gaveWay.nested, ['roof-epfl1808-1008-block-ac53ae93c3338e89'])
  const mocenigo = standing('roof-epfl1808-1008-block-ac53ae93c3338e89')
  assert.ok(mocenigo.length && mocenigo.every(p => p.first <= editionSlot('1500') && p.last === slot))
  // San Giovanni Grisostomo's bell tower, just finished in 1604 by Stringa's account, is works under way.
  assert.deepEqual(standing('osm-1629510362-14bba8ce62308626'), [])
  assert.ok(surfaceAt('san-giovanni-grisostomo-campanile-built-site-c1600'))
})

test('c. 1600 cards show the dated changes their parcels locate, and Ca’ Vendramin’s 1614 wing grades its footprint D', () => {
  // Each link follows the event row's parcel of 1808.
  for (const [event, parcel] of Object.entries(parcelEvents)) {
    assert.deepEqual(events[event].geometryRef.flatMap(ref => (ref.features ?? []).map(({ geometryId }) => geometryId)).filter((id, i, all) => all.indexOf(id) === i), [parcel], event)
    assert.ok(build.cardEvents.events[event], event)
    const wall = walls.find(p => String(p.building_id).startsWith(`roof-epfl1808-${parcel}-`) && p.first <= slot && slot <= p.last)
    assert.ok(wall, event)
    assert.match(featureCard('c1600', 'ordinary-building', 'en', wall), new RegExp(events[event].title.en), event)
  }
  // The Fabbriche Nuove's parcel draws no wall after 1500, so the market frontage model's card shows the change.
  for (const [landmark, linked] of Object.entries(landmarkEvents)) {
    for (const event of linked) {
      assert.equal(build.cardEvents.events[event].landmark, landmark)
      assert.match(featureCard('c1600', landmark, 'en', {}), new RegExp(events[event].title.en), event)
    }
  }
  const vendramin = walls.find(p => p.building_id === 'roof-epfl1808-11522-block-796d2eaef769114a' && p.first <= slot && slot <= p.last)
  const html = featureCard('c1600', 'ordinary-building', 'en', vendramin)
  assert.match(html, /data-grade-attr="footprint"><dt>Footprint<\/dt><dd><details><summary>D/)
  assert.match(html, /Scamozzi enlarged over the garden in 1614/)
  assert.deepEqual(gaps.find(({ id }) => id === 'c1600-ca-vendramin-wing').areaEditions, ['cannaregio/c1600'])
})

test('c. 1600 draws chimneys and altane in the forms both 1500 and c. 1729 draw, and the note says what the cards say', () => {
  const rule = fittingRules.editions.c1600
  for (const form of rule.chimney) {
    assert.ok(fittingRules.editions['1500'].chimney.includes(form) && fittingRules.editions.c1729.chimney.includes(form), form)
    assert.ok(fittingRules.forms[form].firstYear <= rule.year, form)
  }
  assert.deepEqual(rule.altana, ['timber-deck'])
  for (const id of [...fittingRules.editions['1500'].sourceIds, ...fittingRules.editions.c1729.sourceIds]) assert.ok(rule.sourceIds.includes(id), id)
  const drawn = Array.from({ length: 200 }, (_, i) => fittingForm('c1600', 'gothic-house', `wall-${i}`)).filter(Boolean)
  assert.ok(drawn.length > 100 && drawn.every(form => [...rule.chimney, ...rule.altana].includes(form)))
  // The research note describes the sentence the reader adds.
  const note = read('research/notes/city/period-city-1600.md')
  assert.match(note, /date row opens with the reason/)
  assert.match(carryBackNote({ first: slot, last: 1, building_id: 'x' }, { en: 'x', it: 'x' }).en, /no dated change between 1600 and c\. 1729 touches its site/)
  assert.match(note, /no dated change between 1600 and c\. 1729 touches its site/)
})

test('job E: San Giorgio’s façade strip spans its west front, and the Trinità card at c. 1600 cites its clearance', () => {
  const strip = JSON.parse(read('public/city/revisions.geojson')).features.find(({ properties }) => properties.id === 'san-giorgio-maggiore-facade-c1600')
  const ring = strip.geometry.type === 'Polygon' ? strip.geometry.coordinates[0] : strip.geometry.coordinates.flat(1)
  const metres = ([lng, lat]) => [lng * 111320 * Math.cos(45.43 * Math.PI / 180), lat * 110574]
  const points = ring.map(metres)
  const span = Math.max(...points.flatMap(a => points.map(b => Math.hypot(a[0] - b[0], a[1] - b[1]))))
  // The west front of OSM way 138804537 runs 34.7 m in three edges with two 2 m steps.
  assert.ok(span > 33 && span < 40, `${span} m`)
  const trinita = featureEvidence('c1600', 'santa-maria-della-salute')
  assert.equal(trinita.attributes.date.grade, 'C')
  assert.doesNotMatch(trinita.note.en, /grades the date B/)
  assert.match(trinita.note.en, /trinita-cleared-for-salute/)
  assert.ok(trinita.events.some(({ id }) => id === 'trinita-cleared-for-salute'))
  assert.ok(!featureEvidence('1500', 'santa-maria-della-salute').events.some(({ id }) => id === 'trinita-cleared-for-salute'))
})

test('the c. 1600 timeline entry links the packet’s first source image, Scolari’s plan', () => {
  const [scolari] = packet.sourceImages
  for (const locale of ['en', 'it']) {
    const entry = editions(locale).find(({ id }) => id === 'c1600')
    assert.equal(entry.url, scolari.url)
    assert.equal(entry.rights, scolari.licence)
  }
})
