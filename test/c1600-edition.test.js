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
import { lidoSanNicoloStates } from '../src/lido-san-nicolo.js'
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
  const giustinian = id => id.startsWith('island-block-murano-palazzo-giustinian') || later.includes(id)
  const island = at => new Set(walls.filter(p => String(p.building_id).startsWith('island-') && p.first <= at && at <= p.last)
    .map(p => p.building_id))
  const late = island(editionSlot('c1729'))
  assert.ok([...late].some(giustinian))
  assert.deepEqual([...island(slot)].sort(), [...late].filter(id => !giustinian(id)).sort())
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
  assert.match(featureEvidence('c1729', 'sant-erasmo-lazzaretto-nuovo').note.en, /stands from c\. 1729/)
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
