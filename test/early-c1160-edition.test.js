import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { featureFilter } from '@maplibre/maplibre-gl-style-spec'
import appearance from '../research/data/period-appearance.json' with { type: 'json' }
import { auditEarlyPolygons } from '../scripts/audit-early-polygons.mjs'
import { editionIds } from '../scripts/research-directory.mjs'
import { allPlaces, editions, nearestObservation, placeForEra } from '../src/catalog.js'
import { earlyDucalLandmarks } from '../src/early-ducal.js'
import { earlyLandscape } from '../src/early-landscape.js'
import { earlyCoverageRows, earlyEditionIds, reliefEditions } from '../src/early-editions.js'
import { earlyFeatureCard, earlyLandscapeCard, earlyStory } from '../src/early-reader.js'
import { earlySceneLandmarks } from '../src/early-reconstruction.js'
import { reliefHeight, terraces } from '../src/early-relief.js'
import { earlyRoofForm } from '../src/early-roof-forms.js'
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'
import { earlyMeshSites, earlyStyle } from '../src/early-style.js'
import { appearanceFor } from '../src/period-materials.js'
import { peopleEditionIds } from '../src/people-switch.js'
import { alternativeReading, c1160Readings, readState, settlementEditions, stateURL } from '../src/state.js'

globalThis.location ??= /** @type {any} */ (new URL('https://example.com'))

const packet = JSON.parse(readFileSync(new URL('../research/data/early-1160.json', import.meta.url), 'utf8'))
const sites = new Map(earlySiteFeatures('c1160').features.map(feature => [feature.properties.id, feature]))

test('Malamocco has one dated oath and one permission to transfer the see in both editions', () => {
  const prior = JSON.parse(readFileSync(new URL('../research/data/early-1120.json', import.meta.url), 'utf8'))
  for (const current of [prior, packet]) {
    const anchors = current.anchors.filter(row => /Metamauco|New Malamocco|Chioggia Maggiore/.test(row.label.en))
    for (const [id, year, leaf] of [['novo-metamauco-oath', 1107, 72], ['see-to-chioggia', 1110, 82]]) {
      const event = anchors.find(row => row.id === id)
      assert.deepEqual([event.earliest, event.latest, event.grade, event.secondaryOnly], [year, year, 'A', false])
      assert.ok(event.sourceIds.some(key => current.sources[key].url.includes('bub_gb_jVY1AK4B_sgC/page/n' + leaf + '/')))
    }
    assert.equal(anchors.filter(row => row.sourceIds.includes('vianelli-1790')).length, 1)
    assert.ok(!current.anchors.some(row => row.id === 'metamauco-lost'))
  }
  assert.ok(!prior.openItems.some(row => row.id === 'c1120-new-malamocco'))
})

test('the c. 1160 record separates the proposed years of the cut from the later peace terms', () => {
  const cut = packet.anchors.find(row => row.id === 'brenta-1143')
  assert.deepEqual([cut.earliest, cut.latest, cut.grade, cut.secondaryOnly], [1142, 1143, 'C', false])
  assert.ok(cut.sourceIds.includes('brenta-pact'))
  assert.match(cut.primaryRecord, /338.*damage.*no date/)
  assert.match(cut.note, /1144 or 1146/)
})

test('San Gregorio keeps the marsh sale, way to church and later house in their own editions', () => {
  const sale = packet.anchors.find(row => row.id === 'san-gregorio-marsh-1140')
  assert.deepEqual([sale.earliest, sale.latest, sale.grade, sale.secondaryOnly], [1140, 1140, 'A', false])
  const church = 'san-gregorio-early-church'
  const district = 'medieval-dorsoduro-early'
  for (const locale of /** @type {const} */ (['en', 'it'])) {
    const before = earlyFeatureCard(church, 'c1120', 'forlati', locale)
    const after = earlyFeatureCard(church, 'c1160', 'forlati', locale)
    const later = earlyFeatureCard(district, 'c1200', 'forlati', locale)
    assert.match(before, /1106/)
    assert.doesNotMatch(before, /Vitale Cauco|bsb10004159[?]page=38[89]/)
    assert.match(after, /1106.*1140.*Ugerio.*Vitale Cauco/s)
    assert.match(after, locale === 'en' ? /bridge there if necessary/ : /All’occorrenza.*piede di un ponte/)
    for (const src of sale.sourceIds) assert.ok(after.includes(packet.sources[src].url))
    assert.doesNotMatch(after, /1165|Bona /)
    assert.match(later, /1165.*Bona.*1197/s)
    assert.match(later, /bsb10004159[?]page=391/)
    for (const eraId of ['c1000', 'c1050', 'c1100', 'c1120', 'c1160']) {
      const cell = earlyLandscape(eraId, 'working').features.find(f => f.properties.zone === 'san-gregorio-marsh')
      assert.equal(cell.properties.classification, 'marsh')
      assert.equal(cell.properties.grades.footprint, 'D')
      const text = earlyLandscapeCard(cell.properties.id, { id: eraId, label: eraId }, { water: 'working' }, locale)
      if (eraId === 'c1160') {
        assert.match(text, /1140.*100.*150.*Canal Vigano.*25/s)
        assert.ok(text.includes(packet.sources['gregorio-sale'].url))
      } else assert.doesNotMatch(text, /Canal Vigano|bsb10004159[?]page=388/)
    }
  }
})

test('c. 1160 sits after c. 1120 and before c. 1200 wherever the editions are listed', () => {
  for (const list of [editions('en').map(({ id }) => id), earlyEditionIds, editionIds, reliefEditions, settlementEditions, peopleEditionIds,
    Object.keys(appearance.editions)]) {
    const at = list.indexOf('c1160')
    assert.ok(list.indexOf('c1120') >= 0 && list.indexOf('c1120') < at)
    if (list.includes('c1200')) assert.ok(at < list.indexOf('c1200'))
  }
})

test('c. 1160 takes the packet’s title and note in both languages', () => {
  const { title, note } = packet.editionNotes.c1160
  for (const locale of ['en', 'it']) {
    const era = editions(locale).find(({ id }) => id === 'c1160')
    assert.equal(`${era.label} · ${era.title}`, title[locale])
    assert.equal(`${locale === 'en' ? era.depiction : era.depictionIt} ${locale === 'en' ? era.accuracy : era.accuracyIt}`, note[locale])
  }
})

test('the three c. 1160 rows state their water-sensitive cells and area from the audit', () => {
  const rows = earlyCoverageRows.filter(row => row.eraId === 'c1160')
  assert.deepEqual(rows.map(row => row.areaId), ['rivoalto', 'northern-lagoon', 'lido-mainland-edge'])
  const audit = auditEarlyPolygons().editions.find(({ eraId }) => eraId === 'c1160').terrain
  for (const row of rows) {
    const sensitive = audit.filter(record => record.areaIds.includes(row.areaId) && record.sensitive)
    const km2 = (sensitive.flatMap(record => record.polygons).reduce((sum, part) => sum + part.areaM2, 0) / 1e6).toFixed(1)
    assert.ok(row.gaps.some(gap => gap.en.includes(`${km2} km²`)), row.areaId)
    assert.ok(row.gaps.some(gap => gap.it.includes(`${km2.replace('.', ',')} km²`)), row.areaId)
  }
})

test('the c. 1160 readings switch from the reader, say which reading the scene shows and restore from a shared link', () => {
  for (const [locale, path] of [['en', '/'], ['it', '/it/']]) {
    const eras = editions(locale)
    const era = eras.find(({ id }) => id === 'c1160')
    for (const [key, placeId] of [['narthex', 'basilica-di-san-marco'], ['batario', 'basilica-di-san-marco'], ['torcello', 'early-torcello']]) {
      const { value } = c1160Readings[key]
      const start = readState(`?era=c1160&place=${placeId}&view=3d&${key}=invalid`, eras, allPlaces)
      assert.equal(start[key] ?? '', '', key)
      const place = placeForEra(era, placeId, locale)
      const story = state => earlyStory(era, place, nearestObservation(place, era.year), state, locale, path)
      assert.match(story(start), new RegExp(`<select id="c1160-${key}" data-c1160-${key}>`))
      const url = stateURL({ ...start, [key]: value }, 'https://example.org' + path)
      assert.equal(url.searchParams.get(key), value)
      const reopen = readState(url.search, eras, allPlaces)
      assert.equal(reopen[key], value)
      assert.ok(story(reopen).includes(`value="${value}" selected>`))
      assert.match(story(reopen), locale === 'en' ? /The card text above describes the default reading/ : /descrive la lettura predefinita/)
      assert.equal(stateURL({ ...reopen, era: 'c1200' }, url).searchParams.has(key), false)
      const today = stateURL({ ...reopen, era: 'today', view: 'today', compareFrom: 'c1160', compareView: '3d' }, url)
      assert.equal(readState(today.search, eras, allPlaces)[key], value)
    }
  }
})

test('each c. 1160 reading leaves out or draws its sites in both views, the meshes and the relief', () => {
  const ids = ['ducal-basilica-west', 'torcello-campanile', 'torcello-santa-fosca']
  const filled = 'c1160-rio-batario-filled'
  for (const [state, absent, drawn] of [[{}, [], false], [{ narthex: 'absent' }, ['ducal-basilica-west'], false],
    [{ fosca: 'later' }, ['torcello-santa-fosca'], false],
    [{ torcello: 'cathedral-only' }, ['torcello-campanile', 'torcello-santa-fosca'], false], [{ batario: 'filled' }, [], true]]) {
    const alternative = alternativeReading('c1160', state)
    const { features } = earlySiteFeatures('c1160', 'dorigo', alternative)
    const has = id => features.some(({ properties }) => properties.id === id)
    for (const id of ids) assert.equal(has(id), !absent.includes(id), `${alternative}: ${id}`)
    assert.equal(has(filled), drawn, alternative)
    for (const flat of [true, false]) {
      const shown = earlyStyle('c1160', { flat, arcades: alternative }).sources['early-sites'].data.features.map(({ properties }) => properties.id)
      for (const id of ids) assert.equal(shown.includes(id), !absent.includes(id), `${flat} ${alternative}: ${id}`)
    }
    const meshes = earlySceneLandmarks('c1160', features, 'dorigo', alternative).map(({ id }) => id)
    for (const id of ids) assert.equal(meshes.includes(id), !absent.includes(id), `meshes ${alternative}: ${id}`)
    const footprints = terraces('c1160', 'working', { reading: 'dorigo', arcades: alternative }).flatMap(({ footprints }) => footprints).length
    // The filled rio adds one terrace of its own.
    assert.equal(footprints, terraces('c1160', 'working').flatMap(({ footprints }) => footprints).length - absent.length + Number(drawn), alternative)
  }
})

test('the filled Rio Batario stands at the ground beside it, and the default reading leaves it water', () => {
  const alternative = alternativeReading('c1160', { batario: 'filled' })
  const { geometry, properties } = /** @type {any} */ (earlySiteFeatures('c1160', 'dorigo', alternative).features
    .find(({ properties }) => properties.id === 'c1160-rio-batario-filled'))
  const [ring] = geometry.coordinates
  const inside = (/** @type {number[]} */ [x, y]) => ring.slice(1).filter((/** @type {number[]} */ [bx, by], /** @type {number} */ i) => {
    const [ax, ay] = ring[i]
    return (ay > y) !== (by > y) && x < ax + (y - ay) * (bx - ax) / (by - ay)
  }).length % 2 === 1
  // On the axis read from di Lenardo et al. (2025, fig. 1), registered on nine control points.
  const studies = [[12.338597, 45.434118], [12.338529, 45.434268], [12.338426, 45.434508]]
  for (const point of studies) assert.ok(inside(point), String(point))
  // The Rio del Cappello beyond the axis was still water in the 1808 register, so the filling leaves it out.
  const cappello = [12.33816, 45.434915]
  assert.ok(!inside(cappello))
  // The note gives the area drawn.
  const [perLongitude, perLatitude] = [111195 * Math.cos(45.4343 * Math.PI / 180), 111195]
  const area = Math.abs(ring.slice(1).reduce((/** @type {number} */ sum, /** @type {number[]} */ [bx, by], /** @type {number} */ i) => {
    const [ax, ay] = ring[i].map((/** @type {number} */ value, /** @type {number} */ axis) => value - ring[0][axis])
    return sum + ax * (by - ring[0][1]) - (bx - ring[0][0]) * ay
  }, 0)) / 2 * perLongitude * perLatitude
  const stated = Number(properties.note.en.match(/about ([\d,]+) m²/)?.[1].replace(',', ''))
  assert.ok(Math.abs(area - stated) < 20, `${area.toFixed(0)} m² drawn, ${stated} m² in the note`)
  for (const water of /** @type {const} */ (['low', 'working', 'high'])) {
    const ground = reliefHeight('c1160', water, properties.raisesTo, { reading: 'dorigo', arcades: alternative })
    assert.ok(ground > 0.5, `${water} ground ${ground}`)
    for (const point of studies) {
      assert.equal(reliefHeight('c1160', water, point, { reading: 'dorigo', arcades: '' }), 0, `${water} ${point}`)
      assert.ok(Math.abs(reliefHeight('c1160', water, point, { reading: 'dorigo', arcades: alternative }) - ground) < 0.01, `${water} ${point}`)
    }
    // The square keeps its level, and the basin just beyond the rio's mouth, the palace dock and the Cappello stay water, in both readings.
    for (const [place, at] of [['square', [12.3393, 45.4344]], ['basin', [12.33868, 45.4338]], ['dock', sites.get('c1160-ducal-dock').geometry.coordinates],
      ['cappello', cappello]]) {
      const levels = ['', alternative].map(arcades => reliefHeight('c1160', water, at, { reading: 'dorigo', arcades }))
      assert.equal(levels[0], levels[1], `${water} ${place}`)
      assert.equal(levels[0] > 0.5, place === 'square', `${water} ${place}`)
    }
  }
})

test('the campanile stands at its full height without its head, the towers whole on one ground, and no grade D on the detailed sites', () => {
  const campanile = sites.get('ducal-campanile').properties
  assert.equal(campanile.height, 60)
  assert.deepEqual(campanile.grades, { position: 'A', footprint: 'C', height: 'C', roof: 'N', appearance: 'C', date: 'B' })
  assert.equal(earlyRoofForm('c1160', 'ducal-campanile')?.form, 'none')
  assert.deepEqual(earlyDucalLandmarks('c1160').map(({ id }) => id), ['ducal-basilica', 'ducal-basilica-west'])
  assert.ok(!sites.has('ducal-campanile-base') && !sites.has('murano-santa-maria-early-church'))
  for (const id of ['torcello-campanile', 'torcello-santa-fosca']) assert.ok(earlyMeshSites('c1160').includes(id), id)
  const volume = featureFilter(/** @type {any} */ (earlyStyle('c1160').layers.find(({ id }) => id === 'early-site-volume')).filter)
  assert.ok(volume.filter({ zoom: 11 }, { type: 3, properties: sites.get('ducal-campanile').properties, geometry: [] }))
  for (const { properties } of sites.values()) {
    if (!['ducal-centre', 'torcello'].includes(properties.site)) continue
    for (const [attribute, grade] of Object.entries(properties.grades)) assert.notEqual(grade, 'D', `${properties.id} ${attribute}`)
  }
  const donato = earlySiteRecord('medieval-murano-donato-apse', 'c1160').properties
  assert.deepEqual([donato.grades.date, donato.grades.roof], ['B', 'C'])
  assert.equal(appearanceFor('c1160', 'medieval-murano-donato-apse').roof.value, 'roman-flanged-roof-tile')
  assert.match(donato.note.en, /September 1141/)
})

test('what must not appear at c. 1160', () => {
  const ids = [...sites.keys()]
  for (const pattern of [/arsenale/, /ziani/, /farsetti/, /loredan/, /rialto-boats/, /patriarch/, /columns/, /procuratie/, /malamocco-new|new-malamocco-(?:ground|blocks)/,
    /santa-scolastica/, /san-secondo/, /san-giacomo-in-paludo/, /san-clemente/, /carita.*1200/]) {
    assert.ok(!ids.some(id => pattern.test(id)), String(pattern))
  }
  assert.ok(!earlySceneLandmarks('c1160', [...sites.values()]).some(({ id }) => /^ducal-campanile|ziani|gothic/.test(id)))
  assert.ok(!earlySiteFeatures('c1160', 'dorigo', '').features.some(({ properties }) => properties.id === 'c1160-rio-batario-filled'))
  for (const id of ids.filter(id => /-early-church$/.test(id))) {
    const { roof } = appearanceFor('c1160', id)
    assert.notEqual(roof.value, 'clay-roof-tile', id)
  }
  assert.equal(sites.get('santa-ternita-early-church').properties.kind, 'locator')
  assert.equal(sites.get('san-matteo-di-rialto-early-church').properties.kind, 'building')
})

test('c. 1160 dates San Daniele by the gift to Fruttuaria of 1138 (B), with its place on the western bank still inferred', () => {
  const { grades, note, sourceIds } = sites.get('san-daniele-early-church').properties
  assert.deepEqual([grades.position, grades.date], ['C', 'B'])
  assert.ok(sourceIds.includes('corner-daniele-1138'))
  assert.match(note.en, /1138.*Fruttuaria.*western bank.*inferred/)
  assert.match(note.it, /1138.*Fruttuaria.*riva occidentale.*dedotto/)
})

test('the records the c. 1160 review corrected say what their sources support', () => {
  const record = id => /** @type {any} */ (earlySiteRecord(id, 'c1160')).properties
  // The Donato ground and canal and the two pievi are carried back from c. 1200. The baptistery is a label only.
  for (const id of ['medieval-murano-donato-ground', 'medieval-murano-donato-channel']) assert.notEqual(sites.get(id)?.geometry.type, 'Point', id)
  for (const id of ['medieval-burano-pievi', 'medieval-mazzorbo-pieve']) assert.equal(sites.get(id)?.properties.kind, 'locator', id)
  assert.ok(!sites.has('medieval-torcello-groups'))
  assert.equal(sites.get('torcello-baptistery')?.properties.kind, 'locator')
  // Ground has no height or roof; its settled surface is an inference (C), not a D, on a detailed record after 900.
  assert.deepEqual(['height', 'roof', 'appearance'].map(key => record('medieval-murano-donato-ground').grades[key]), ['N', 'N', 'C'])
  const mazzorbo = record('medieval-mazzorbo-pieve').note
  assert.ok(/^The pieve of Mazzorbo/.test(mazzorbo.en) && /^La pieve di Mazzorbo/.test(mazzorbo.it) && !/1151/.test(mazzorbo.en + mazzorbo.it))
  // The relief cuts the Donato canal to the water through the raised Murano flats.
  for (const water of /** @type {const} */ (['low', 'working', 'high'])) assert.equal(reliefHeight('c1160', water, [12.35775, 45.4578]), 0, water)
  assert.ok(!record('torcello-santa-fosca').note.en.includes('switches to it. The roofs'))
  assert.deepEqual(['san-salvador-early-church', 'san-toma-early-church'].map(id => record(id).grades.date), ['B', 'B'])
  for (const era of ['c1120', 'c1160']) {
    const rialto = earlySiteRecord('san-salvador-early-church', era)
    const murano = earlySiteRecord('murano-san-salvatore-early-church', era)
    assert.equal(rialto.properties.grades.date, era === 'c1160' ? 'B' : 'C')
    assert.ok(rialto.properties.sourceIds.includes('cipriano-land'))
    assert.match(rialto.sources['cipriano-land'].url, /bsb10004161[?]page=204$/)
    assert.ok(!murano.properties.sourceIds.includes('cipriano-land'))
    for (const locale of ['en', 'it']) {
      const text = rialto.properties.note[locale]
      assert.match(text, /1109.*Pietro Gradenigo.*de confinio S. Salvatoris.*Murano.*San Salvador.*Rialto.*[(]C[)]/s)
      assert.equal(/(?:March|marzo) 1153.*2153/s.test(text), era === 'c1160')
      assert.doesNotMatch(murano.properties.note[locale], /1109|Gradenigo/)
    }
  }
  const dock = record('c1160-ducal-dock')
  assert.deepEqual([dock.kind, dock.grades.position, dock.grades.footprint, dock.grades.date], ['locator', 'C', 'N', 'C'])
  const square = era => /** @type {any} */ (earlyLandscape(era).features.find(({ properties }) => properties.zone === 'san-marco-campanile-ground')).properties
  assert.deepEqual(['footprint', 'height', 'appearance'].map(key => square('c1160').grades[key]), ['C', 'C', 'C'])
  // Corrections B gives c. 1000, c. 1100 and c. 1120 the same cited grades.
  for (const era of ['c1000', 'c1100', 'c1120']) assert.deepEqual(['footprint', 'height', 'appearance'].map(key => square(era).grades[key]), ['C', 'C', 'C'], era)
  for (const field of ['wall', 'trim', 'facade']) assert.ok(!appearanceFor('c1160', 'ducal-campanile')[field].sourceIds.includes('campanile-cap'), field)
  const nicolo = /** @type {any} */ (earlySiteRecord('medieval-lido-san-nicolo-church', 'c1160'))
  assert.match(nicolo.sources['translatio-nicolai-278'].url, /ldpd_10824499_000\/page\/n435/)
  for (const locale of /** @type {const} */ (['en', 'it'])) {
    assert.match(nicolo.properties.note[locale], /278–280/)
    const brenta = record('medieval-brenta-north-course')
    assert.match(brenta.note[locale], /Simonetti.*1142.*1143.*1143–1146/s)
    assert.ok(['simonetti-2022', 'brenta-pact'].every(key => brenta.sourceIds.includes(key)))
    const malamocco = nearestObservation(/** @type {any} */ (placeForEra('c1160', 'early-malamocco', locale)), 1160)
    assert.match(malamocco.text[locale], /1159.*Bartolomeo Signolo.*San Nicolò.*Domenico Bugati.*1160.*1107.*Novo Metamauco/s)
  }
  // The church of 1141 is roofed in the colour of reused Roman flanged tiles.
  const donato = /** @type {any} */ (earlySceneLandmarks('c1160', [...sites.values()]).find(({ id }) => id === 'medieval-murano-donato-apse'))
  const model = donato.build(false)
  const names = new Set(model.children.map(mesh => mesh.material.name))
  assert.ok(names.has('landmark-donato-flanged-roof') && !names.has('landmark-donato-roof'))
  const roof = model.children.find(mesh => mesh.material.name === 'landmark-donato-flanged-roof')
  assert.equal('#' + roof.material.color.getHexString(), appearance.materials['roman-flanged-roof-tile'].baseColor)
})

test('corrections B: the c. 1160 Torcello notes say c. 1100 draws the campanile and Santa Fosca, and the cathedral ground is cited', () => {
  for (const id of ['torcello-campanile', 'torcello-santa-fosca']) {
    const { note } = /** @type {any} */ (earlySiteRecord(id, 'c1160')).properties
    assert.match(note.en, /drawn since c\. 1100, on the same dating/, id)
    assert.match(note.it, /dal 1100 circa, sulla stessa datazione/, id)
    assert.doesNotMatch(note.en + note.it, /leaves it out|tralascia|reading of c\. 1100|lettura del 1100/, id)
  }
  assert.match(/** @type {any} */ (earlySiteRecord('torcello-cathedral-orseolo', 'c1160')).properties.note.en, /In the default reading the campanile/)
  assert.equal(/** @type {any} */ (earlySiteRecord('ducal-castrum-hall', 'c1160')).properties.grades.date, 'C')
  const ground = /** @type {any} */ (earlyLandscape('c1160').features.find(({ properties }) => properties.zone === 'torcello-cathedral-ground')).properties
  assert.deepEqual(ground.grades, { position: 'C', footprint: 'C', height: 'C', roof: 'N', appearance: 'C', date: 'C' })
  for (const locale of ['en', 'it']) {
    assert.ok(ground.note[locale].includes(`+${ground.surfaceM.toFixed(2).replace('.', locale === 'it' ? ',' : '.')} m ZMPS`), locale)
  }
})
