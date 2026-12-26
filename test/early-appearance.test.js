import assert from 'node:assert/strict'
import test from 'node:test'
import { Color, createExpression, featureFilter, validateStyleMin } from '@maplibre/maplibre-gl-style-spec'
import { editions } from '../src/catalog.js'
import { earlyEditionIds } from '../src/early-editions.js'
import { finishLandmarkMesh } from '../src/engraving.js'
import { ordinaryEarlyRoof } from '../src/early-appearance.js'
import { absorbedBlock } from '../src/early-block-ids.js'
import { gradeColors } from '../src/grade-colors.js'
import { earlyStyle } from '../src/early-style.js'
import { earlyFeatureCard, earlyReview } from '../src/early-reader.js'
import { earlyOrdinaryRoofs } from '../src/early-reconstruction.js'
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'
import { appearanceFieldsFor, appearanceFor, periodAppearanceSources, periodMaterials } from '../src/period-materials.js'
import { defaultChurchReading } from '../src/state.js'

// The selection that shows a record: its own alternative reading, or none for a record of the default scene.
const selection = (id, era) => earlySiteRecord(id, era).properties.alternative ?? ''

test('one representative roof per remaining ordinary group uses the eaves, dated material and water gate', () => {
  for (const era of earlyEditionIds) {
    const { features } = earlySiteFeatures(era)
    const working = earlyOrdinaryRoofs(era, features)
    const high = earlyOrdinaryRoofs(era, features, 'high')
    // Block groups replace the representative groups everywhere but Giudecca.
    const count = { c1200: 1, c1346: 1 }[era] ?? 0
    assert.equal(working.length, count, era)
    assert.ok(working.every(({ id }) => id.startsWith('medieval-giudecca-') && !absorbedBlock(era, id)), era)
    assert.deepEqual(high.map(({ id }) => id), working.filter(({ id }) => !ordinaryEarlyRoof(era, id).marshAtHigh).map(({ id }) => id), era)
    assert.deepEqual(earlyOrdinaryRoofs(era, features, 'low').map(m => m.id), working.map(m => m.id))
    for (const { id, pickable, build } of working) {
      const feature = features.find(f => f.properties.id === id)
      const { part, material, marshAtHigh } = ordinaryEarlyRoof(era, id)
      const appearance = appearanceFor(era, id)
      assert.ok(pickable && feature.geometry.coordinates[part])
      assert.equal(appearance.roof.value, material)
      assert.equal(appearance.roof.grade, 'C')
      assert.equal(high.some(roof => roof.id === id), !marshAtHigh)
      for (const overview of [false, true]) {
        const { children } = build(overview)
        assert.equal(children.length, 2)
        assert.deepEqual(children.map(({ material }) => material.name).sort(), ['landmark-roof', 'landmark-wall'])
        for (const mesh of children) {
          const { geometry, material } = mesh
          finishLandmarkMesh(mesh, era, id)
          const roof = material.name === 'landmark-roof'
          assert.equal(material.color.getHexString(), (roof ? periodMaterials[appearance.roof.value].baseColor : appearance.colour.value).slice(1))
          geometry.computeBoundingBox()
          assert.equal(geometry.boundingBox.min.z, feature.properties.height)
          assert.ok(geometry.boundingBox.max.z > feature.properties.height)
          geometry.dispose()
          material.dispose()
        }
      }
      assert.match(earlyFeatureCard(id, era, undefined, 'en'), /One existing schematic volume/)
      assert.match(earlyFeatureCard(id, era, undefined, 'it'), /Un volume schematico già presente/)
    }
  }
})

test('the warehouse keeps its ground plan and top, with a rendered mixed wall and unresolved roof', () => {
  const era = 'c700'
  const id = 'torcello-port-warehouse'
  const style = earlyStyle(era)
  assert.deepEqual(validateStyleMin(style), [])
  const feature = style.sources['early-sites'].data.features.find(f => f.properties.id === id)
  const shaped = { type: 3, properties: feature.properties }
  const lower = style.layers.find(layer => layer.id === 'early-site-volume')
  const upper = style.layers.find(layer => layer.id === 'early-site-upper-wall')
  const cap = style.layers.find(layer => layer.id === 'early-site-roof-cap')
  function rendered(layer, key) {
    return createExpression(layer.paint['fill-extrusion-' + key]).value.evaluate({ zoom: 17 }, shaped)
  }
  assert.equal(rendered(lower, 'height'), rendered(upper, 'base'))
  assert.equal(rendered(upper, 'height'), rendered(cap, 'base'))
  assert.equal(rendered(cap, 'height'), 4)
  assert.equal(rendered(lower, 'color'), periodMaterials['reused-roman-brick'].baseColor)
  assert.equal(rendered(upper, 'color'), periodMaterials['plastered-timber'].baseColor)
  const { roof } = appearanceFor(era, id)
  assert.equal(rendered(cap, 'color'), periodMaterials[roof.value].baseColor)
  const gradeCap = earlyStyle(era, { grade: 'appearance' }).layers.find(layer => layer.id === cap.id)
  assert.deepEqual(rendered(gradeCap, 'color'), createExpression(gradeColors.D).value.evaluate({ zoom: 17 }, shaped))
  assert.equal(roof.grade, 'D')
  assert.match(earlyFeatureCard(id, era, undefined, 'en'), /Plastered timber · C/)
  assert.match(earlyFeatureCard(id, era, undefined, 'it'), /Legno intonacato · C/)
  assert.ok(featureFilter(upper.filter).filter({ zoom: 17 }, shaped))
  assert.ok(style.sources['early-sites'].data.features.filter(f => f.properties.id !== id)
    .every(f => !featureFilter(upper.filter).filter({ zoom: 17 }, { type: 3, properties: f.properties })))
  assert.ok(!earlyStyle(era, { flat: true }).layers.find(layer => layer.id === upper.id))
  assert.ok(!earlyStyle(era, { flat: true }).layers.find(layer => layer.id === cap.id))
})

test('Sparesera describes the measured oak foundation and keeps the later courtyard material unresolved', () => {
  const timber = 'lio-piccolo-timber-building'
  const oak = appearanceFor('421', timber).surface
  assert.deepEqual(oak.sourceIds, ['lio-cottica-timber'])
  const english = earlyFeatureCard(timber, '421', undefined, 'en')
  assert.match(english, /seven oak foundation posts about 40–50 cm in diameter/)
  assert.match(english, /submerged finds in the Rigà canal come from a separate excavation/)
  assert.match(english, /standing walls, roof and use of the timber building around 421 remain uncertain/)
  const italian = earlyFeatureCard(timber, '421', undefined, 'it')
  assert.match(italian, /sette pali di fondazione in quercia, del diametro di circa 40–50 cm/)
  assert.match(italian, /resti sommersi del canale Rigà provengono da un’altra indagine/)
  assert.match(italian, /Restano incerti l’alzato delle pareti, la copertura e l’uso dell’edificio ligneo intorno al 421/)
  const id = 'lio-piccolo-brick-courtyard'
  assert.equal(appearanceFor('c540', id).wall.grade, 'D')
  assert.match(earlyFeatureCard(id, 'c540', undefined, 'en'), /Unknown material · D · Placeholder/)
  assert.match(earlyFeatureCard(id, 'c540', undefined, 'it'), /Materiale ignoto · D · Segnaposto/)
})

test('excavation indications stay at grade and Murano and Malamocco keep unknown coverings', () => {
  for (const [era, id, material] of [
    ['421', 'lio-piccolo-timber-building', 'timber'],
    ['c700', 'ca-foscari-reclamation', 'woven-branches'],
    ['c700', 'torcello-cathedral-first', 'cocciopesto'],
  ]) {
    const { surface } = appearanceFor(era, id)
    const { properties } = earlyStyle(era).sources['early-sites'].data.features.find(f => f.properties.id === id)
    assert.equal(surface.value, material)
    assert.equal(properties.height, 0)
    assert.equal(properties.material_grade, surface.grade)
    assert.equal(properties.colour_grade, 'C')
    assert.match(earlyFeatureCard(id, era, undefined, 'en'), /Material indicated by the marker/)
    assert.match(earlyFeatureCard(id, era, undefined, 'it'), /Materiale indicato dal segno in pianta/)
  }
  for (const era of ['c1200', 'c1346']) {
    for (const id of ['medieval-murano-donato-blocks', 'medieval-new-malamocco-blocks']) {
      const appearance = appearanceFor(era, id)
      assert.equal(appearance.roof.grade, 'D')
      assert.equal(appearance.wall.grade, 'D')
      assert.match(earlyFeatureCard(id, era, undefined, 'en'), /Unknown material · D/)
      assert.match(earlyFeatureCard(id, era, undefined, 'it'), /Materiale ignoto · D/)
    }
  }
})

test('the c. 700 Area 5000 locator records clay make-up and leaves the finished floor uncertain', () => {
  for (const locale of ['en', 'it']) {
    const italian = locale === 'it'
    const quay = earlyFeatureCard('torcello-port-bank-evidence', 'c700', undefined, locale)
    const house = 'torcello-canal-housing-evidence'
    const firstHouse = earlyFeatureCard(house, 'c700', undefined, locale, selection(house, 'c700'))
    assert.match(quay, /US 5155.*5119/)
    assert.match(quay, /Trombin/)
    assert.match(quay, /Malaguti/)
    assert.match(firstHouse, italian ? /fotopiano dello scavo del 2018/ : /photo-plan of the 2018 excavation/)
    assert.match(firstHouse, italian ? /Riporto di argilla gialla · C/ : /Yellow clay make-up · C/)
    assert.doesNotMatch(firstHouse, /Area 6000/)
  }
})

test('the stripped Area 5000 house has no active c. 840 floor or hearth', () => {
  const ids = ['torcello-canal-timber-houses', 'torcello-canal-house-hearth']
  const era = 'c840'
  for (const id of ids) {
    assert.equal(earlySiteRecord(id, era), undefined)
    assert.deepEqual(appearanceFieldsFor(era, id), [])
  }
  for (const water of ['low', 'working', 'high']) {
    for (const grade of ['', 'date', 'appearance', 'material', 'colour']) {
      const sites = earlyStyle(era, { water, grade }).sources['early-sites'].data.features
      assert.deepEqual(sites.filter(f => f.properties.site === 'torcello').map(f => f.properties.id),
        ['torcello-cathedral-first', 'torcello-baptistery-first'])
    }
  }
  for (const locale of ['en', 'it']) {
    const edition = editions(locale).find(({ id }) => id === era)
    const panel = earlyReview(edition, { reading: defaultChurchReading }, locale)
    assert.match(panel, locale === 'it'
      ? /matrice stratigrafica.*Rapporto storico/s
      : /phase matrix.*Historical review report/s)
    for (const id of ids) assert.ok(!panel.includes(`value="${id}"`))
  }
})

test('early surface paint and its bilingual record follow the same dated material evidence', () => {
  const cases = [
    ['421', 'san-francesco-north-bank-palisades', 'timber', 'san-francesco-revetment-timber', 0.16],
    ['c540', 'torcello-port-bank', 'reused-marly-limestone', 'torcello-scavata-surfaces', 0.16],
    ['c700', 'ca-foscari-reclamation', 'woven-branches', 'rivoalto-reclamation-materials', 0.16],
    ['c700', 'torcello-port-bank-evidence', 'reused-marly-limestone', 'torcello-scavata-surfaces', 0.16],
    ['c700', 'torcello-canal-housing-evidence', 'yellow-clay-make-up', 'torcello-scavata-surfaces', 0.16],
  ]
  for (const [era, id, material, sourceId, alpha] of cases) {
    const arcades = selection(id, era)
    const { surface } = appearanceFor(era, id)
    assert.equal(surface.value, material, id)
    assert.equal(surface.grade, 'C', id)
    assert.ok(surface.sourceIds.includes(sourceId), id)
    for (const water of ['low', 'working', 'high']) {
      const style = earlyStyle(era, { water, arcades })
      const { properties } = style.sources['early-sites'].data.features.find(f => f.properties.id === id)
      const fill = style.layers.find(layer => layer.id === 'early-site')
      const feature = { type: 3, properties }
      const globals = { zoom: 17 }
      assert.ok(featureFilter(fill.filter).filter(globals, feature), id)
      assert.equal(properties.height, 0, id)
      assert.equal(properties.roof_grade, id === 'torcello-canal-housing-evidence' ? 'D' : 'N', id)
      assert.equal(properties.material_grade, surface.grade, id)
      assert.equal(properties.colour_grade, 'C', id)
      const actual = Color.parse(createExpression(fill.paint['fill-color']).value.evaluate(globals, feature))
      const swatch = Color.parse(periodMaterials[material].baseColor)
      assert.deepEqual(actual, new Color(swatch.r * alpha, swatch.g * alpha, swatch.b * alpha, alpha), id)
    }
    for (const locale of ['en', 'it']) {
      const card = earlyFeatureCard(id, era, undefined, locale, arcades)
      assert.ok(card.includes(surface.note[locale]), id)
      assert.ok(card.includes(periodAppearanceSources[sourceId].url), id)
    }
  }
})

test('at c. 1000 the first Torcello church shows the mosaic floor of 864–867, and c. 700 and c. 840 its cocciopesto', () => {
  const id = 'torcello-cathedral-first'
  const surface = era => appearanceFor(era, id).surface
  assert.equal(surface('c700').value, 'cocciopesto')
  assert.equal(surface('c840').value, 'cocciopesto')
  assert.equal(surface('c1000').value, 'mosaic')
  assert.equal(surface('c1000').grade, 'C')
  // The map tint follows the floor, and so do the reader’s note and the floor’s record in both languages.
  const tint = era => earlyStyle(era).sources['early-sites'].data.features.find(({ properties }) => properties.id === id).properties.surfaceColour
  assert.equal(tint('c700'), tint('c840'))
  assert.notEqual(tint('c1000'), tint('c840'))
  const { note } = earlySiteRecord(id, 'c1000').properties
  assert.match(note.en, /ninth-century mosaic floor, attributed to Bishop Deusdedit II \(864–867\) largely from its style/)
  assert.match(note.it, /pavimento a mosaico del IX secolo, attribuito al vescovo Deusdedit II \(864–867\) soprattutto in base allo stile/)
  assert.match(surface('c1000').note.en, /mosaic floor laid about 0\.30 m above the first church’s cocciopesto under Bishop Deusdedit II \(864–867\)/)
  assert.match(surface('c1000').note.it, /pavimento a mosaico posato circa 0,30 m sopra il cocciopesto/)
  assert.match(earlyFeatureCard(id, 'c1000', undefined, 'en'), /mosaic floor laid/)
  assert.match(earlyFeatureCard(id, 'c1000', undefined, 'it'), /pavimento a mosaico posato/)
})
