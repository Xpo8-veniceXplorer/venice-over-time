import assert from 'node:assert/strict'
import test from 'node:test'
import { featureFilter } from '@maplibre/maplibre-gl-style-spec'
import { Raycaster, Vector3 } from 'three'
import { earlyEditions, earlyPlaces } from '../src/early-editions.js'
import { earlyFeatureCard, earlyStory } from '../src/early-reader.js'
import { donatoPartGrade, earlySceneLandmarks } from '../src/early-reconstruction.js'
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'
import { earlyStyle } from '../src/early-style.js'
import { donatoEras, donatoId, donatoPlinth } from '../src/murano-donato.js'
import { earlyRoofForm } from '../src/early-roof-forms.js'
import { appearanceFieldsFor, appearanceFor, periodAppearanceSources } from '../src/period-materials.js'
import { reviewCamera } from '../src/review-cameras.js'

const channel = 'medieval-murano-donato-channel'
const stock = 'medieval-murano-donato-blocks'
const ground = 'medieval-murano-donato-ground'
const medieval = ['c1200', 'c1346']

function inside(ring, [x, y]) {
  let contained = false
  for (let i = 1; i < ring.length; i++) {
    const [a, b] = ring[i - 1]
    const [c, d] = ring[i]
    if ((b > y) !== (d > y) && x < a + (c - a) * (y - b) / (d - b)) contained = !contained
  }
  return contained
}

test('both medieval editions register the apse off the canal and apart from adjacent stock', () => {
  for (const era of medieval) {
    const features = earlySiteFeatures(era).features
    const geometry = id => features.find(({ properties }) => properties.id === id).geometry.coordinates
    const [outline] = geometry(donatoId)
    const [bank] = geometry(ground)
    const [water] = geometry(channel)
    const blocks = geometry(stock)
    for (const point of outline) {
      assert.ok(inside(bank, point))
      assert.ok(!inside(water, point))
      assert.ok(blocks.every(([ring]) => !inside(ring, point)))
    }
    assert.ok(inside(outline, [12.3574321, 45.4574686]))
    assert.ok(!inside(outline, [12.357660, 45.4574686]))
    for (const [locale, label, pavement, date] of [
      ['en', 'Canal-facing apse', 'Interior mosaic pavement', 'September 1141'],
      ['it', 'Abside sul canale', 'Pavimento musivo interno', 'settembre 1141'],
    ]) {
      const card = earlyFeatureCard(donatoId, era, undefined, locale)
      assert.ok(card.includes(label))
      assert.equal(card.includes(`<h4>${pavement}</h4>`), era === 'c1200')
      assert.ok(card.includes(date))
      for (const source of Object.values(earlySiteRecord(donatoId, era).sources)) assert.ok(card.includes(source.url))
    }
  }
  for (const era of ['421', 'c540', 'c700', 'c840', '1500', 'today']) {
    assert.equal(earlySiteRecord(donatoId, era), undefined)
    assert.ok(!earlySceneLandmarks(era, earlySiteFeatures(era).features).some(({ id }) => id === donatoId))
  }
})

test('ordinary view retains the pickable arcade and leaves the stock extrusion selectable', () => {
  for (const era of medieval) {
    for (const water of ['low', 'working', 'high']) {
      const style = earlyStyle(era, { water })
      const { features } = style.sources['early-sites'].data
      const feat = id => ({ type: 3, properties: features.find(f => f.properties.id === id).properties })
      const volume = featureFilter(style.layers.find(layer => layer.id === 'early-site-volume').filter)
      assert.ok(!volume.filter({ zoom: 17.5 }, feat(donatoId)))
      assert.ok(!volume.filter({ zoom: 17.5 }, feat(channel)))
      assert.ok(volume.filter({ zoom: 17.5 }, feat(stock)))
      assert.ok(!earlyStyle(era, { water, terrainReference: true }).sources['early-sites'])
      const landmark = earlySceneLandmarks(era, features, undefined, '', water).find(({ id }) => id === donatoId)
      assert.ok(landmark.pickable && landmark.checkExtrusions)
      for (const overview of [true, false]) {
        const model = landmark.build(overview)
        // The nave and aisle walls carry their own tone, so review mode grades them apart from the apse.
        assert.ok(model.children.some(mesh => mesh.material.name === 'landmark-donato-nave'))
        const towardsChurch = new Vector3(0, -1, 0)
        const hit = (x, z) => new Raycaster(new Vector3(x, 16, z), towardsChurch).intersectObject(model)[0]
        const brick = hit(0, 1.4)
        // One wall stands behind the blind bay and the open gallery (Rahtgens, figs. 5a-7a).
        assert.equal(brick.object.material.name, 'landmark-donato-brick')
        assert.ok(brick.point.y < donatoPlinth[3][1] - 0.45)
        for (const z of [1.4, 6]) assert.ok(Math.abs(hit(0, z).point.y - 3.4) < 0.01, `${era}: wall at ${z}`)
        assert.equal(hit(0.97, 1.4).object.material.name, 'landmark-donato-marble')
        assert.equal(hit(14, 2), undefined)
        for (const mesh of model.children) {
          mesh.geometry.dispose()
          mesh.material.dispose()
        }
      }
    }
  }
})

test('Murano offers the canal approach in both languages for the three modeled editions', () => {
  const place = earlyPlaces.find(({ id }) => id === 'early-murano')
  for (const locale of ['en', 'it']) {
    for (const era of earlyEditions(locale)) {
      const story = earlyStory(era, place, place.observations[0], { water: 'working' }, locale, '#')
      // c. 1160 draws the apse of c. 1200 with the floor of 1141.
      assert.equal(story.includes('data-approach="murano-donato"'), ['c1160', ...medieval].includes(era.id))
      assert.equal(story.includes(`data-review-feature="${donatoId}"`), ['c1160', 'c1200'].includes(era.id))
    }
  }
  const camera = reviewCamera(place, 'murano-donato')
  assert.ok(camera.zoom > 17 && camera.zoom <= 18 && camera.bearing < 0)
  assert.ok(Math.abs(camera.center[0] - 12.357391) < 0.0001)
})

test('c. 1200 distinguishes apse fabric from nearby housing and the schematic ground', () => {
  const era = 'c1200'
  const { wall, trim, colour, roof } = appearanceFor(era, donatoId)
  assert.deepEqual([wall.grade, trim.grade, colour.grade, roof.grade], ['B', 'B', 'C', 'C'])
  // The apse cone, the nave, choir and transept gables and the aisle lean-tos follow the surveys Rahtgens prints, as at
  // c. 1160, and are drawn by the church's own model. Local supply of curved tiles is documented by 1197.
  assert.equal(roof.value, 'clay-roof-tile')
  for (const edition of medieval) assert.equal(earlySiteRecord(donatoId, edition).properties.grades.roof, 'C', edition)
  // Santi Maria e Donato is a detailed site after 900, so neither the church nor its ground keeps a grade D.
  for (const edition of medieval) for (const id of [donatoId, ground]) {
    assert.ok(!Object.values(earlySiteRecord(id, edition).properties.grades).includes('D'), `${edition}/${id}`)
    const fields = appearanceFor(edition, id)
    for (const field of appearanceFieldsFor(edition, id)) assert.notEqual(fields[field].grade, 'D', `${edition}/${id}/${field}`)
  }
  const style = earlyStyle(era, { grade: 'appearance' })
  const properties = id => style.sources['early-sites'].data.features.find(f => f.properties.id === id).properties
  assert.equal(properties(donatoId).material_grade, 'B')
  assert.deepEqual([properties(ground).height_grade, properties(ground).roof_grade, properties(ground).appearance_grade], ['N', 'N', 'C'])
  assert.deepEqual([properties(stock).height, properties(stock).roof_grade, properties(stock).appearance_grade, properties(stock).wall_colour],
    [4.5, 'D', 'D', '#8b8277'])
  for (const field of ['wall', 'trim', 'colour', 'roof', 'facade']) assert.equal(appearanceFor(era, stock)[field].grade, 'D', field)
  assert.equal(appearanceFor(era, stock).facade.value, 'none')
  assert.equal(earlySiteRecord(stock, 'c1346').properties.grades.roof, 'D')
  assert.equal(earlySiteRecord('medieval-murano-furnace-workshops', era), undefined)
  assert.match(earlyFeatureCard(stock, era, undefined, 'en'), /No façade type assigned · D · Placeholder/)
  assert.match(earlyFeatureCard(stock, era, undefined, 'it'), /Nessun tipo di facciata assegnato · D · Segnaposto/)
})

test('each part of the church model takes its review grade from the record of its edition, and none is D', () => {
  for (const era of donatoEras) {
    const roofTone = era === 'c1160' ? 'donato-flanged-roof' : 'donato-roof'
    const model = earlySceneLandmarks(era, earlySiteFeatures(era).features).find(({ id }) => id === donatoId).build(false)
    const tones = model.children.map(mesh => mesh.material.name.replace('landmark-', ''))
    // c. 1160 carries the marble trim back by inference (C). The later editions keep the recorded grade (B).
    assert.deepEqual(Object.fromEntries(tones.map(tone => [tone, donatoPartGrade(era, 'material', tone)])), {
      'donato-brick': 'B', 'donato-red-brick': 'B', 'donato-marble': era === 'c1160' ? 'C' : 'B', 'donato-nave': 'C', [roofTone]: 'C',
    }, era)
    assert.equal(donatoPartGrade(era, 'height', roofTone), undefined, era)
    assert.equal(earlySiteRecord(donatoId, era).properties.grades.roof, 'C', era)
    // The roofs, and the plain nave, aisle, choir and transept walls, are inferred (C).
    assert.deepEqual([roofTone, 'donato-nave'].map(tone => donatoPartGrade(era, 'appearance', tone)), ['C', 'C'], era)
    for (const mode of ['appearance', 'material', 'colour']) {
      for (const tone of tones) assert.match(donatoPartGrade(era, mode, tone) ?? '', /^[ABC]$/, `${era}/${mode}/${tone}`)
    }
  }
  // The c. 1346 card gives the evidence for the walls, the marble trim and the roof covering in both languages.
  for (const [locale, patterns] of [
    ['en', [/plain masses in the same brick/, /any change by 1346 is unknown/, /marble shafts and inlay/, /curved clay tiles in 1197/]],
    ['it', [/masse lisce dello stesso laterizio/, /modifiche entro il 1346 restano ignote/, /fusti e intarsi in marmo/, /canone in coppi del 1197/]],
  ]) {
    const card = earlyFeatureCard(donatoId, 'c1346', undefined, locale)
    for (const pattern of patterns) assert.match(card, pattern, `${locale} ${pattern}`)
  }
})

test('the finishes of all three editions cite Rahtgens, record the early openings and assert none', () => {
  const rahtgens = periodAppearanceSources['murano-donato-rahtgens']
  assert.match(rahtgens.url, /sdonatozumuranou00raht/)
  for (const era of ['c1160', ...medieval]) {
    const { wall, trim, colour, roof, facade } = appearanceFor(era, donatoId)
    assert.deepEqual([wall, trim, colour, roof, facade].map(({ grade }) => grade), ['B', era === 'c1160' ? 'C' : 'B', 'C', 'C', 'C'], era)
    assert.equal(facade.value, 'none', era)
    assert.equal(roof.value, era === 'c1160' ? 'roman-flanged-roof-tile' : 'clay-roof-tile', era)
    assert.equal(earlyRoofForm(era, donatoId)?.form, 'mesh', era)
    for (const field of [wall, trim, colour, roof, facade]) {
      assert.ok(field.sourceIds.includes('murano-donato-rahtgens'), era)
      assert.doesNotMatch(field.note.en, /no record gives/, era)
      assert.doesNotMatch(field.note.it, /nessuna fonte ne dà/, era)
    }
    assert.match(facade.note.en, /blind arches and windows on the transept.*zigzag frieze.*could not establish/, era)
    assert.match(facade.note.it, /arcate cieche e finestre antiche sul transetto.*fregio a zigzag.*non poté stabilire/, era)
    for (const [locale, patterns] of [
      ['en', [/draws no doors or windows there/, /gables of nave, choir and transept/, /timbers to the fourteenth or fifteenth century/]],
      ['it', [/non vi disegna porte né finestre/, /due falde di navata, coro e transetto/, /capriate al XIV o XV secolo/]],
    ]) {
      const card = earlyFeatureCard(donatoId, era, undefined, locale)
      for (const pattern of patterns) assert.match(card, pattern, `${era} ${locale} ${pattern}`)
      assert.ok(card.includes(rahtgens.title[locale]), `${era} ${locale}`)
    }
  }
})
