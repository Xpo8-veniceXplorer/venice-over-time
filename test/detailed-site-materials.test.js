import assert from 'node:assert/strict'
import test from 'node:test'
import { Color, Mesh } from 'three'
import { editions } from '../src/catalog.js'
import { detailedSiteIds } from '../src/city-evidence.js'
import { landmarkDefinitions } from '../src/city-landmarks.js'
import { earlySceneLandmarks } from '../src/early-reconstruction.js'
import { earlySiteFeatures } from '../src/early-sites.js'
import { finishLandmarkMesh, landmarkMaterialId } from '../src/engraving.js'
import { periodMaterials } from '../src/period-materials.js'

// The plan's three early detailed sites, and the early features that carry a city
// detailed site before 1500, as in test/detailed-site-grades.test.js.
const earlySites = new Set(['altinum', 'torcello', 'ducal-centre', 'medieval-arsenale'])
const earlyCityFeature = (/** @type {string} */ id) => ['ducal-campanile', 'medieval-rialto-boats', 'medieval-san-stae',
  'medieval-guglie-timber'].includes(id) || id.startsWith('medieval-rialto-timber-')

test('every tone drawn for a detailed site is a library material dated by its edition', () => {
  const undated = new Set()
  let tones = 0
  for (const { id: eraId, year } of editions('en')) {
    const later = year >= 1500
    const features = later ? [] : earlySiteFeatures(eraId).features
    const sites = new Map(features.map(({ properties }) => [properties.id, properties.site]))
    for (const { id, build } of later ? landmarkDefinitions(eraId) : earlySceneLandmarks(eraId, features)) {
      if (!(later ? detailedSiteIds.includes(id) : earlySites.has(sites.get(id)) || earlyCityFeature(id))) continue
      for (const overview of [false, true]) {
        build(overview).traverse(part => {
          if (!(part instanceof Mesh)) return
          const tone = part.material.name.replace('landmark-', '')
          // Recessed openings keep their shadow colour. They are not a surface.
          if (tone === 'ink') return
          tones++
          const materialId = landmarkMaterialId(tone, eraId, id)
          const material = periodMaterials[materialId]
          if (!material || material.firstYear > year) undated.add(`${eraId} ${id} ${tone}: ${materialId}`)
        })
      }
    }
  }
  assert.ok(tones > 500, `${tones} tones`)
  assert.deepEqual([...undated], [])
})

test('Rialto’s Today treads keep the photographed charcoal as trachyte', () => {
  const [bridge] = landmarkDefinitions('today').filter(({ id }) => id === 'ponte-di-rialto')
  const treads = []
  bridge.build(false).traverse(part => {
    if (part instanceof Mesh && part.material.name === 'landmark-tread') treads.push(part)
  })
  assert.ok(treads.length)
  for (const mesh of treads) {
    finishLandmarkMesh(mesh, 'today', 'ponte-di-rialto')
    assert.equal(mesh.material.color.getHexString(), new Color('#535658').getHexString())
    assert.equal(mesh.material.roughness, periodMaterials['euganean-stone'].roughness)
  }
})
