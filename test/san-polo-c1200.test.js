import assert from 'node:assert/strict'
import test from 'node:test'
import { setTimeout } from 'node:timers/promises'
import { copy } from '../src/copy.js'
import { allPlaces, editions, nearestObservation } from '../src/catalog.js'
import { earlyFeatureCard, earlyLandscapeCard, earlyStory } from '../src/early-reader.js'
import { earlyLandscape } from '../src/early-landscape.js'
import { alternativeReading, insideFootprint, readState } from '../src/state.js'
import { installSceneDoubles } from './support/scene-entry.js'

const overlaps = [
  ['medieval-grand-canal', 'c1200-medieval-grand-canal-1'],
  ['medieval-rialto-west-bank', 'c1200-rialto-west-bank-1'],
]
const waters = ['low', 'working', 'high']
// The flats around the town split into many parts between the dated built ground.
const flatsParts = earlyLandscape('c1200').features.filter(({ properties }) => properties.zone === 'rivoalto-flats').length

async function waitFor(predicate) {
  for (let i = 0; i < 100 && !predicate(); i++) await setTimeout(10)
  assert.ok(predicate())
}

test('ordinary map selection opens both layers of c. 1200 Rialto evidence', async t => {
  const app = installSceneDoubles()
  t.after(() => app.hooks.deregister())
  const dialog = app.get('dialog-content')
  const previousElement = globalThis.Element
  globalThis.Element = dialog.constructor
  t.after(() => { globalThis.Element = previousElement })

  let focus
  dialog.querySelector('.review-panel > h2').focus = () => { focus = 'terrain' }
  dialog.querySelector('#early-feature-record h3').focus = () => { focus = 'site' }
  dialog.querySelector('.review-panel h3').focus = () => { focus = 'block' }
  function follow(attribute, id) {
    const button = new globalThis.Element()
    button.dataset[attribute] = id
    button.hasAttribute = () => false
    button.closest = selector => selector === 'button' || selector === '#info' ? button : null
    const event = new Event('click')
    Object.defineProperty(event, 'target', { value: button })
    document.dispatchEvent(event)
  }

  for (const water of waters) {
    const loads = app.maps.at(-1)?.styleLoads ?? 0
    await app.open('/?era=c1200&view=3d&cam=12.3359,45.438,16,40,0&water=' + water)
    await waitFor(() => app.maps.at(-1)?.styleLoads > loads)
    const map = app.maps.at(-1)
    const hit = (source, layer, id) => {
      const feature = map.getSource(source).data.features.find(f => f.properties.id === id)
      assert.ok(feature, id)
      return { ...feature, source, layer: map.getLayer(layer) }
    }
    for (const [siteId, terrainId] of overlaps) {
      dialog.innerHTML = ''
      map.foreground = [hit('early-sites', 'early-site', siteId), hit('early-landscape', 'early-landscape', terrainId)]
      map.fire('click', { point: app.click, lngLat: map.getCenter() })
      await waitFor(() => dialog.innerHTML.includes('c1200 / ' + siteId))
      assert.ok(dialog.innerHTML.includes(`data-early-terrain="${terrainId}"`), terrainId)
      follow('earlyTerrain', terrainId)
      await waitFor(() => focus === 'terrain')
      assert.ok(dialog.innerHTML.includes(`class="record-id">${terrainId}</p>`))
      assert.ok(dialog.innerHTML.includes(copy.en.early.waterOptions[water]))
      assert.ok(dialog.innerHTML.includes('ZMPS'))
      assert.ok(dialog.innerHTML.includes(`data-review-feature="${siteId}"`))
      follow('reviewFeature', siteId)
      await waitFor(() => focus === 'site')
      assert.ok(dialog.innerHTML.includes('c1200 / ' + siteId))
      app.get('info').close()
    }

    // Block groups replace the representative San Polo volumes. Units the terrain puts wholly
    // on marsh at high water stay drawn, standing in the water.
    await waitFor(() => map.getSource('early-blocks').data.features.length > 0)
    const flats = hit('early-landscape', 'early-landscape', 'c1200-rivoalto-flats-1')
    const builtGround = hit('early-landscape', 'early-landscape', 'c1200-built-ground-san-polo-1')
    const stableGround = hit('early-landscape', 'early-landscape', 'c1200-rivoalto-north-2')
    const on = (ground, { geometry: { coordinates: [ring] } }) => {
      const vertices = ring.slice(0, -1)
      const centre = [0, 1].map(axis => vertices.reduce((sum, p) => sum + p[axis], 0) / vertices.length)
      const [outer, ...holes] = ground.geometry.coordinates
      return insideFootprint(centre, outer) && holes.every(hole => !insideFootprint(centre, hole))
    }
    const units = map.getSource('early-blocks').data.features
      .filter(({ properties }) => properties.area === 'san-polo' && properties.kind === 'roof-unit')
    const wholly = (ground, { geometry: { coordinates: [ring] } }) => {
      const [outer, ...holes] = ground.geometry.coordinates
      return ring.every(point => insideFootprint(point, outer) && holes.every(hole => !insideFootprint(point, hole)))
    }
    assert.ok(units.some(unit => wholly(builtGround, unit)))
    const unit = units.find(unit => on(stableGround, unit))
    assert.ok(unit, 'a San Polo unit on stable ground')
    map.foreground = [{ ...unit, source: 'early-blocks', layer: map.getLayer('early-block-volume') }, stableGround]
    map.fire('click', { point: app.click, lngLat: map.getCenter() })
    await waitFor(() => dialog.innerHTML.includes('c1200 / ' + unit.properties.id))
    assert.ok(dialog.innerHTML.includes('House in a block group'))
    // The house links to its group record.
    follow('earlyBlock', unit.properties.block_id)
    await waitFor(() => focus === 'block' && dialog.innerHTML.includes('c1200 / ' + unit.properties.block_id))
    assert.ok(dialog.innerHTML.includes('Block group'))
    app.get('info').close()

    for (const fragment of [flats, hit('early-landscape', 'early-landscape', 'c1200-rivoalto-flats-2')]) {
      map.foreground = [fragment]
      map.fire('click', { point: app.click, lngLat: map.getCenter() })
      await waitFor(() => dialog.innerHTML.includes(`class="record-id">${fragment.id}</p>`))
      app.get('info').close()
    }
  }
})

test('c. 1200 San Polo cards name the source readings and distinguish terrain fragments in English and Italian', () => {
  // The Grand Canal bed is 1.35 m below the working level, the Rialto bank 0.80 m above it.
  const surfaces = [-0.65 - 1.35, -0.65 + 0.80]
  for (const locale of ['en', 'it']) {
    const eras = editions(locale)
    const era = eras.find(e => e.id === 'c1200')
    const later = eras.find(e => e.id === 'c1346')
    const site = id => earlyFeatureCard('medieval-' + id, era.id, undefined, locale)
    const landscape = (id, water) => earlyLandscapeCard(id, era, { water, terrainReference: false }, locale)
    assert.match(site('san-silvestro-palace'), /1164.*1156.*1182.*Minotto.*Corner.*Ca’ del Papa/)
    assert.match(site('san-polo-early'), /591.*c1200-built-ground-san-polo-1/)
    for (const water of waters) {
      for (const [index, [siteId, terrainId]] of overlaps.entries()) {
        const card = landscape(terrainId, water)
        assert.ok(earlyFeatureCard(siteId, era.id, undefined, locale).includes(`data-early-terrain="${terrainId}"`))
        assert.ok(!earlyFeatureCard(siteId, later.id, undefined, locale).includes('data-early-terrain'))
        assert.ok(card.includes(`data-review-feature="${siteId}"`))
        assert.ok(card.includes(new Intl.NumberFormat(locale, { minimumFractionDigits: 2 }).format(surfaces[index]) + ' m ZMPS'))
      }
      // The basin took the second southern piece, which lay off the Molo.
      for (const [zone, count] of [['flats', flatsParts], ['north', 2], ['south', 1]]) {
        for (let part = 1; part <= count; part++) {
          const id = `c1200-rivoalto-${zone}-${part}`
          const card = landscape(id, water)
          if (zone !== 'south') {
            assert.match(card, locale === 'en' ? /grade C.*c\. 1200 edition.*local date.*grade D/ : /grado C.*1200 circa.*data locale.*grado D/)
          }
          assert.ok(card.includes(`class="record-id">${id}</p>`))
        }
      }
    }
  }
})

test('the c. 1200 Rialto reader offers the ferry by default and the boat bridge as its own reading, with or without Ca’ Loredan', () => {
  const boats = 'medieval-rialto-boats'
  const loredan = 'medieval-ca-loredan'
  const place = allPlaces.find(({ id }) => id === 'ponte-di-rialto')
  for (const [locale, shown] of [
    ['en', { ferry: /The scene shows: Open canal, ferry omitted/, bridge: /The scene shows: Bridge on boats/ }],
    ['it', { ferry: /La scena mostra: Canale libero, traghetto non disegnato/, bridge: /La scena mostra: Ponte su barche/ }],
  ]) {
    const eras = editions(locale)
    const era = eras.find(({ id }) => id === 'c1200')
    const empty = `<p>${copy[locale].early.noFeature}</p>`
    for (const arcades of ['', 'possible-loredan']) {
      for (const crossing of ['', 'boat-bridge']) {
        const query = `?era=c1200&view=3d&place=${place.id}&arcades=${arcades}&crossing=${crossing}`
        const label = `${locale} ${query}`
        const state = readState(query, eras, allPlaces)
        const story = earlyStory(era, place, nearestObservation(place, era.year), state, locale, '#terrain')
        const card = id => earlyFeatureCard(id, era.id, state.reading, locale, alternativeReading(era.id, state))

        // The control, the sentence below it and the record button agree on the crossing.
        const section = story.match(/<section[^>]*aria-labelledby="rialto-crossing-heading">.*?<\/section>/s)?.[0]
        assert.ok(section, label)
        assert.deepEqual([...section.matchAll(/<option value="([^"]*)"( selected)?>/g)].map(([, value, on]) => [value, Boolean(on)]),
          [['', !crossing], ['boat-bridge', Boolean(crossing)]], label)
        assert.match(section, crossing ? shown.bridge : shown.ferry, label)
        assert.doesNotMatch(section, crossing ? shown.ferry : shown.bridge, label)
        // Dandolo's evidence for the ferry stays in view under both readings.
        for (const evidence of ['Dandolo', '1264–1265', 'quartarolo', 'p. 11', 'archive.org/details/rerumitalicarums121card/page/313/']) {
          assert.ok(section.includes(evidence), `${label} ${evidence}`)
        }

        // Each reading opens only its own record, whatever the other one is set to.
        for (const [id, on] of [[boats, crossing], [loredan, arcades]]) {
          assert.equal(story.includes(`data-review-feature="${id}"`), Boolean(on), `${label} ${id}`)
          if (on) assert.ok(card(id).includes(`c1200 / ${id}</p>`), `${label} ${id}`)
          else assert.equal(card(id), empty, `${label} ${id}`)
        }
        if (!crossing) continue
        // The bridge's own note, before the grades and the source list.
        const note = card(boats).split('class="record-id"')[0]
        for (const evidence of ['1180', '1173', '1255', 'burchielle', 'Dandolo', '1264–1265', 'quartarolo']) {
          assert.ok(note.includes(evidence), `${label} ${evidence}`)
        }
        assert.ok(card(boats).includes('archive.org/details/rerumitalicarums121card/page/313/'), label)
      }
    }
  }
})
