import assert from 'node:assert/strict'
import test from 'node:test'
import { featureFilter } from '@maplibre/maplibre-gl-style-spec'
import { Box3, Mesh } from 'three'
import { earlyEditions } from '../src/early-editions.js'
import { earlySceneLandmarks } from '../src/early-reconstruction.js'
import { earlyRoofForm, earlyRoofForms } from '../src/early-roof-forms.js'
import { aisleShare, earlyRoofPitch } from '../src/early-roof-meshes.js'
import { earlySiteFeatures } from '../src/early-sites.js'
import { earlyStyle } from '../src/early-style.js'
import { landmarkMaterialId } from '../src/engraving.js'
import { arcadeReading } from '../src/grand-canal-arcades.js'
import { periodMaterials } from '../src/period-materials.js'

const eras = ['c1200', 'c1346']
const year = Object.fromEntries(earlyEditions('en').map(({ id, year }) => [id, year]))

// The early detailed sites and the early features of the city detailed sites, as in
// test/detailed-site-grades.test.js.
const detailedSites = new Set(['torcello', 'ducal-centre', 'medieval-arsenale'])
const detailed = ({ id, site }) => detailedSites.has(site) || id === 'ducal-campanile' || id === 'medieval-rialto-boats' ||
  id.startsWith('medieval-rialto-timber-') || id === 'medieval-guglie-timber' || id === 'medieval-san-stae'

// Every record of the edition, including the optional Ca’ Loredan reading.
const volumes = era => earlySiteFeatures(era).features.filter(({ properties }) =>
  properties.height > (properties.base ?? 0))

function bounds(group, tone) {
  const box = new Box3()
  group.traverse(part => {
    if (part instanceof Mesh && part.material.name === 'landmark-' + tone) box.expandByObject(part)
  })
  return box
}

test('no detailed-site volume after 900 keeps a flat placeholder top or a grade D height or roof', () => {
  for (const era of eras) {
    for (const { properties } of volumes(era)) {
      if (!detailed(properties)) continue
      const { id, grades } = properties
      const form = earlyRoofForm(era, id)?.form
      assert.ok(form, `${era}/${id} has a flat top with no recorded roof form`)
      assert.notEqual(grades.height, 'D', `${era}/${id} height`)
      assert.match(grades.roof, form === 'none' ? /^N$/ : /^[ABC]$/, `${era}/${id} roof`)
    }
  }
})

test('an ordinary volume keeps a flat top only with roof grade D', () => {
  for (const era of eras) {
    for (const { properties: { id, site, grades } } of volumes(era)) {
      if (detailed({ id, site }) || earlyRoofForm(era, id)) continue
      assert.equal(grades.roof, 'D', `${era}/${id}`)
    }
  }
})

test('each recorded roof form belongs to a volume of its edition and each modelled roof is in the scene', () => {
  for (const era of eras) {
    const features = earlySiteFeatures(era).features
    const landmarks = earlySceneLandmarks(era, features, undefined, arcadeReading)
    for (const [id, { form }] of Object.entries(earlyRoofForms[era])) {
      const feature = features.find(({ properties }) => properties.id === id)
      assert.ok(feature && feature.properties.height > (feature.properties.base ?? 0), `${era}/${id}`)
      if (form === 'terrace' || form === 'none') continue
      const landmark = landmarks.find(landmark => landmark.id === id)
      assert.ok(landmark, `${era}/${id} has no model`)
      if (form === 'mesh') continue
      // The drawn roof rises above the eaves at the feature's height, in the period covering.
      const { height } = feature.properties
      const roof = bounds(landmark.build(false), 'roof')
      assert.ok(roof.max.z > height + 1 && roof.min.z <= height + 1e-6, `${era}/${id}`)
      const covering = landmarkMaterialId('roof', era, id)
      assert.ok(periodMaterials[covering].firstYear <= year[era] && covering !== 'istrian-stone', `${era}/${id}: ${covering}`)
      assert.ok(landmark.build(true).children.length, `${era}/${id} overview`)
    }
  }
})

test('Torcello’s cathedral, campanile and Santa Fosca have their roofs in c. 1200 and c. 1346', () => {
  for (const era of eras) {
    const features = earlySiteFeatures(era).features
    const landmarks = earlySceneLandmarks(era, features)
    const model = id => landmarks.find(landmark => landmark.id === id).build(false)
    const height = id => features.find(({ properties }) => properties.id === id).properties.height
    const pitch = earlyRoofPitch(era, 'torcello-cathedral-orseolo')
    assert.equal(pitch, 22)

    // The nave rises to its 14 m eaves and a ridge above them. The aisles lean against it from lower eaves.
    const cathedral = model('torcello-cathedral-orseolo')
    const roof = bounds(cathedral, 'roof')
    const walls = bounds(cathedral, 'wall')
    const eaves = height('torcello-cathedral-orseolo')
    assert.equal(walls.min.z, 0)
    assert.ok(Math.abs(roof.min.z - eaves * aisleShare) < 1e-6)
    assert.ok(roof.max.z > eaves + 2.5 && roof.max.z < eaves + 3.2, `${era} nave ridge ${roof.max.z}`)
    // Its walls are part of the model, so the flat extrusion is left out of the map style.
    const style = earlyStyle(era)
    const volume = featureFilter(style.layers.find(layer => layer.id === 'early-site-volume').filter)
    const record = id => ({ type: 3, properties: style.sources['early-sites'].data.features
      .find(({ properties }) => properties.id === id).properties })
    assert.ok(!volume.filter({ zoom: 17.5 }, record('torcello-cathedral-orseolo')))

    // The pavilion roof of the tower and the central roof of Santa Fosca sit on their extrusions.
    for (const [id, low, high] of [['torcello-campanile', 1.5, 2], ['torcello-santa-fosca', 4.4, 4.6]]) {
      assert.ok(volume.filter({ zoom: 17.5 }, record(id)), id)
      const cap = bounds(model(id), 'roof')
      assert.ok(Math.abs(cap.min.z - height(id)) < 1e-6, `${era}/${id}`)
      assert.ok(cap.max.z - height(id) > low && cap.max.z - height(id) < high, `${era}/${id} rise ${cap.max.z - height(id)}`)
    }
    for (const id of ['torcello-cathedral-orseolo', 'torcello-campanile', 'torcello-santa-fosca']) {
      assert.equal(landmarkMaterialId('roof', era, id), 'clay-roof-tile', `${era}/${id}`)
      assert.equal(earlyRoofForm(era, id)?.form, id === 'torcello-cathedral-orseolo' ? 'basilica' : 'pyramid')
    }
  }
})

test('drawn roofs take the pitch of their period covering', () => {
  assert.equal(earlyRoofPitch('c1200', 'medieval-san-silvestro-palace'), 30)
  assert.equal(earlyRoofPitch('c1346', 'medieval-san-silvestro-palace'), 22)
})
