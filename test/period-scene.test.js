import assert from 'node:assert/strict'
import test from 'node:test'
import { setTimeout } from 'node:timers/promises'
import { Color } from 'three'
import { conjecturalTone } from '../src/early-block-groups.js'
import { earlyPiazzaId, earlyPiazzaPattern } from '../src/early-piazza.js'
import { gradeColors } from '../src/grade-colors.js'
import { appearanceFor, periodMaterials } from '../src/period-materials.js'
import { installSceneDoubles } from './support/scene-entry.js'

async function waitFor(predicate) {
  for (let i = 0; i < 100 && !predicate(); i++) await setTimeout(10)
  assert.ok(predicate())
}

const cases = [
  ['421', '12.41,45.55,14.8,0,0'],
  ['c540', '12.39982,45.54632,16,40,0'],
  ['c700', '12.41,45.55,14.8,0,0'],
  ['c840', '12.3397,45.4345,16,40,0'],
  ['c1200', '12.3397,45.4345,16,40,0'],
  ['c1346', '12.3397,45.4345,16,40,0'],
  ['1500', '12.335939,45.438053,14.8,40,0'],
  ['c1729', '12.33472,45.43057,16,40,0'],
  ['1846', '12.335939,45.438053,14.8,40,0'],
  ['c1863', '12.328944,45.431685,14.8,40,0'],
  ['c1886', '12.328944,45.431685,14.8,40,0'],
  ['1913', '12.328944,45.431685,14.8,40,0'],
  ['1997', '12.328944,45.431685,14.8,40,0'],
  ['today', '12.335939,45.438053,14.8,40,0'],
]

function material(scene, model, part) {
  const group = scene.children.find(object => object.name.startsWith(model))
  assert.ok(group, model)
  const mesh = group.children.find(child => child.material?.name === 'landmark-' + part)
  assert.ok(mesh, part)
  return mesh
}

function assertFinish(mesh, palette, colour = palette.baseColor) {
  assert.equal(mesh.material.color.getHexString(), colour.slice(1))
  assert.equal(mesh.material.roughness, palette.roughness)
  assert.equal(mesh.material.metalness, palette.metalness)
}

test('app mounts period materials across the timeline and retains evidence, picking and print', async t => {
  const app = installSceneDoubles()
  t.after(() => app.hooks.deregister())
  let previousDraw
  for (const [era, cam] of cases) {
    const styleLoads = app.maps.at(-1)?.styleLoads ?? 0
    await app.open('/?era=' + era + '&view=3d&cam=' + cam)
    await waitFor(() => app.maps.at(-1)?.styleLoads > styleLoads)
    const map = app.maps.at(-1)
    const layer = map.getLayer('period-scene')
    // Every edition carries a scene: from 421 its people at work, from c. 700 the roofs of the conjectural houses.
    const ids = [...map.layers.keys()]
    assert.deepEqual(ids.filter(id => !id.startsWith('period-ground')), ['period-scene'], era)
    // The city editions lay their true-size ground under the scene (src/period-ground.js); the lagoon editions keep their own.
    const city = !map.style.sources['early-sites'] && era !== '421'
    assert.equal(ids[0] === 'period-ground', city, era)
    if (city) assert.equal(ids.at(-1), 'period-scene', era)
    if (previousDraw) {
      assert.equal(previousDraw.renderer.disposed, true, era)
      assert.equal(previousDraw.renderer.scene.children.length, 0, era)
      assert.equal(previousDraw.materialDisposed(), true, era)
      assert.equal(previousDraw.geometryDisposed(), true, era)
    }
    if (!layer) continue
    const renderer = app.draw()
    const scene = renderer.scene
    const key = scene.children.find(object => object.isDirectionalLight)
    const sky = scene.children.find(object => object.isHemisphereLight)
    assert.equal(key.color.getHexString(), 'ffffff', era)
    assert.equal(sky.color.getHexString(), 'ffffff', era)
    assert.equal(sky.groundColor.getHexString(), '9d9d9d', era)
    if (!map.style.sources['early-sites']) assert.equal(map.style.light.color, '#ffffff', era)
    let previousMaterial
    switch (era) {
      case '421':
        // 421 has no landmark of its own: its scene holds only the people at work, which arrive with their file.
        continue
      case 'c540': {
        const foundation = appearanceFor(era, 'altinum-episcopal-church').foundation
        assert.equal(foundation.grade, 'A')
        previousMaterial = material(scene, 'Inferred episcopal hall', 'foundation')
        assertFinish(previousMaterial, periodMaterials[foundation.value])
        assert.equal(layer.pickLandmark(app.click, map.getCanvas()), 'altinum-episcopal-church')
        break
      }
      case 'c700': {
        // The c. 700 scene holds only the roofs of its conjectural houses, in the paler tone of their thatch.
        await waitFor(() => scene.getObjectByName('early-block-roofs'))
        previousMaterial = scene.getObjectByName('early-block-roofs').children
          .find(child => child.material.name === 'early-block-roof-conjectural-reed-thatch')
        assert.equal('#' + previousMaterial.material.color.getHexString(), conjecturalTone(periodMaterials['reed-thatch'].baseColor))
        break
      }
      case 'c840':
        previousMaterial = material(scene, 'First San Marco', 'wall')
        assertFinish(previousMaterial, periodMaterials.masonry, '#a99e90')
        break
      case 'c1200':
        previousMaterial = material(scene, 'Low masonry domes', 'brick')
        assertFinish(previousMaterial, periodMaterials['altinella-brick'])
        break
      case 'c1346': {
        previousMaterial = material(scene, 'Lead-covered outer domes', 'lead')
        assertFinish(previousMaterial, periodMaterials.lead)
        assertFinish(material(scene, 'Marble west front', 'trim'), periodMaterials.marble, '#dfd0b7')
        map.fire('styleimagemissing', { id: earlyPiazzaPattern })
        const { data, width, height } = map.images.get(earlyPiazzaPattern)
        assert.equal(data.length, width * height * 4)
        assert.equal(new Set(data.filter((_, index) => index % 4 === 0)).size, 3)
        app.draw([12.33904, 45.43434])
        assert.equal(layer.pickLandmark(app.click, map.getCanvas()), undefined)
        const site = map.getSource('early-sites').data.features.find(f => f.properties.id === earlyPiazzaId)
        map.foreground = [{ ...site, source: 'early-sites', layer: map.getLayer('early-site') }]
        map.fire('click', { point: app.click, lngLat: map.getCenter() })
        await waitFor(() => app.get('dialog-content').innerHTML?.includes('c1346 / ' + earlyPiazzaId))
        map.foreground = []
        break
      }
      case '1500': {
        previousMaterial = material(scene, 'Timber Rialto', 'wood')
        assertFinish(previousMaterial, periodMaterials.timber, '#665448')
        const ramp = [12.33584, 45.43811]
        app.draw(ramp)
        assert.equal(layer.pickCityLandmark(app.click, map)?.properties.id, 'ponte-di-rialto')
        map.fire('click', { point: app.click, lngLat: map.getCenter() })
        assert.match(app.get('dialog-content').innerHTML, /Ponte di Rialto/)
        break
      }
      case 'c1729': {
        const mesh = material(scene, 'Santa Maria della Salute', 'lead')
        const { start } = mesh.geometry.userData.surfaceRanges.find(range => range.surface === 'principal-dome-shell')
        assert.equal(mesh.material.vertexColors, true)
        assert.equal(new Color().fromBufferAttribute(mesh.geometry.getAttribute('color'), start).getHexString(), '8b9295')
        previousMaterial = mesh
        break
      }
      case 'c1863':
      case 'c1886':
      case '1913':
        previousMaterial = material(scene, 'Iron Ponte della Carità', 'iron')
        assertFinish(previousMaterial, periodMaterials.iron)
        break
      case '1997':
        previousMaterial = material(scene, 'Timber-clad Accademia', 'wood')
        assertFinish(previousMaterial, periodMaterials.timber, '#8a684b')
        break
      default:
        previousMaterial = material(scene, 'Stone Rialto', 'stone')
        assertFinish(previousMaterial, periodMaterials['istrian-stone'], appearanceFor(era, 'ponte-di-rialto').colour.value)
    }
    let materialDisposed = false, geometryDisposed = false
    previousMaterial.material.addEventListener('dispose', () => { materialDisposed = true })
    previousMaterial.geometry.addEventListener('dispose', () => { geometryDisposed = true })
    previousDraw = { renderer, materialDisposed: () => materialDisposed, geometryDisposed: () => geometryDisposed }
  }

  const oldMap = app.maps.at(-1)
  let loads = oldMap.styleLoads
  await app.open('/?era=1500&view=3d&inspect=footprint&cam=' + cases[6][1])
  await waitFor(() => oldMap.styleLoads > loads)
  const cityOverlay = app.draw().scene
  const timber = material(cityOverlay, 'Timber Rialto', 'wood')
  assert.equal(oldMap.style.light.color, '#fff9ef')
  assert.equal(timber.material.color.getHexString(), gradeColors.C.slice(1))

  loads = oldMap.styleLoads
  await app.open('/?era=c540&view=3d&inspect=appearance&cam=' + cases[1][1])
  await waitFor(() => oldMap.styleLoads > loads)
  const inspection = app.draw()
  const found = material(inspection.scene, 'Inferred episcopal hall', 'foundation')
  assert.equal(found.material.vertexColors, false)
  assert.equal(found.material.color.getHexString(), gradeColors.A.slice(1))
  assert.equal(inspection.scene.children.find(object => object.isDirectionalLight).color.getHexString(), 'fff9f0')

  await app.open('/?era=1500&view=print')
  await waitFor(() => app.prints.length === 1)
  assert.equal(oldMap.removed, true)
  assert.equal(inspection.disposed, true)
  assert.equal(app.get('geography').hidden, true)
  assert.equal(app.get('print').hidden, false)
  assert.equal(app.prints[0].options.tileSources.getTileUrl(9, 0, 0), '/prints/1500-v1/9/0_0.webp')

  await app.open('/?era=1500&view=3d&cam=' + cases[6][1])
  await waitFor(() => app.maps.length === 2)
  assert.equal(app.prints[0].disposed, true)
  assert.deepEqual([...app.maps[1].layers.keys()].filter(id => !id.startsWith('period-ground')), ['period-scene'])
  assert.equal(app.get('map-status').hidden, true)

  await app.open('/?era=c540&view=flat&cam=' + cases[1][1])
  await waitFor(() => app.maps.length === 3)
  assert.equal(app.maps[1].removed, true)
  assert.equal(app.maps[2].layers.size, 0)
})
