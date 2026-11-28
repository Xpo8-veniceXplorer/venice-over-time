import assert from 'node:assert/strict'
import test from 'node:test'
import { featureFilter } from '@maplibre/maplibre-gl-style-spec'
import maplibregl from 'maplibre-gl'
import { Box3, Mesh, Raycaster, Vector3 } from 'three'
import { earlyEditions } from '../src/early-editions.js'
import { earlySceneLandmarks } from '../src/early-reconstruction.js'
import { earlyRoofForm, earlyRoofForms } from '../src/early-roof-forms.js'
import { aisleShare, drum, earlyRoofPitch } from '../src/early-roof-meshes.js'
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

// A flat top is allowed only where its evidence says so. Changing the registry means changing this list.
const flatTops = {
  // The Procuratoria describes the terrace that divides the west front of San Marco into two orders.
  terrace: ['c1200/ducal-basilica-west', 'c1346/ducal-basilica-west-marble', 'c1346/ducal-basilica-narthex-turns'],
  // Poggibonsi's drawing shows crenellated palace towers. Dorigo records merlons on the Arsenale walls
  // and towers at the corners and the water gate, which the 1500 view shows crenellated.
  crenellated: eras.flatMap(era => ['ducal-ziani-towers', 'medieval-arsenale-walls', 'medieval-arsenale-corner-towers',
    'medieval-arsenale-water-gate'].map(id => `${era}/${id}`)).concat('c1346/medieval-arsenale-gorne-wall',
    'c1346/medieval-arsenale-north-wall'),
  // Open timber crossings, and the Gothic basin works drawn as arches on a low base.
  none: ['c1200/medieval-rialto-boats', 'c1346/medieval-rialto-timber-decks', 'c1346/medieval-rialto-timber-leaves',
    'c1346/medieval-rialto-timber-piles', 'c1346/medieval-guglie-timber', 'c1346/ducal-gothic-basin-works'],
  // Dandolo's Baptistery works, with no recorded roof, drawn as walls open above.
  walls: ['c1346/ducal-baptistery-works'],
}

// Every record of the edition, including the optional Ca’ Loredan reading.
const volumes = era => earlySiteFeatures(era).features.filter(({ properties }) =>
  properties.height > (properties.base ?? 0))

/** Each mesh's triangles as world points, with its tone. */
function triangles(group, tone = '') {
  const found = []
  group.updateMatrixWorld(true)
  group.traverse(part => {
    if (!(part instanceof Mesh) || (tone && part.material.name !== 'landmark-' + tone)) return
    const position = part.geometry.getAttribute('position')
    const index = part.geometry.index
    const count = index ? index.count : position.count
    for (let i = 0; i < count; i += 3) {
      found.push([0, 1, 2].map(k => new Vector3().fromBufferAttribute(position, index ? index.getX(i + k) : i + k)
        .applyMatrix4(part.matrixWorld)))
    }
  })
  return found
}

const slope = ([a, b, c]) => {
  const normal = b.clone().sub(a).cross(c.clone().sub(a))
  return { area: normal.length() / 2, angle: Math.acos(Math.abs(normal.normalize().z)) * 180 / Math.PI }
}

/** The feature's outer rings in the landmark's local metres. */
function outline(feature, landmark) {
  const centre = maplibregl.MercatorCoordinate.fromLngLat(landmark.coordinate)
  const scale = centre.meterInMercatorCoordinateUnits()
  const { geometry } = feature
  return (geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates).map(([outer]) => outer.map(lngLat => {
    const point = maplibregl.MercatorCoordinate.fromLngLat(lngLat)
    return [(point.x - centre.x) / scale, (centre.y - point.y) / scale]
  }))
}

const ringArea = ring => Math.abs(ring.slice(1).reduce((sum, [x, y], i) => sum + ring[i][0] * y - x * ring[i][1], 0)) / 2

function inside(rings, { x, y }) {
  for (const ring of rings) {
    let crossings = 0
    for (let i = 0; i < ring.length - 1; i++) {
      const [[ax, ay], [bx, by]] = [ring[i], ring[i + 1]]
      // A point on an edge counts as inside.
      const t = ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)
      const [px, py] = [ax + Math.max(0, Math.min(1, t)) * (bx - ax), ay + Math.max(0, Math.min(1, t)) * (by - ay)]
      if (Math.hypot(x - px, y - py) < 0.05) return true
      if ((ay > y) !== (by > y) && x < ax + (y - ay) * (bx - ax) / (by - ay)) crossings++
    }
    if (crossings % 2) return true
  }
  return false
}

test('no detailed-site volume after 900 keeps a flat placeholder top or a grade D height or roof', () => {
  for (const era of eras) {
    for (const { properties } of volumes(era)) {
      if (!detailed(properties)) continue
      const { id, grades } = properties
      const form = earlyRoofForm(era, id)?.form
      assert.ok(form, `${era}/${id} has a flat top with no recorded roof form`)
      assert.notEqual(grades.height, 'D', `${era}/${id} height`)
      assert.match(grades.roof, form === 'none' || form === 'walls' ? /^N$/ : /^[ABC]$/, `${era}/${id} roof`)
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

test('flat tops, crenellations and roofless volumes are only those the evidence lists', () => {
  for (const [form, keys] of Object.entries(flatTops)) {
    const recorded = eras.flatMap(era => Object.entries(earlyRoofForms[era])
      .filter(([, entry]) => entry.form === form).map(([id]) => `${era}/${id}`))
    assert.deepEqual(recorded.sort(), keys.slice().sort(), form)
  }
})

test('each recorded roof form belongs to a volume of its edition and is drawn at both levels of detail', () => {
  for (const era of eras) {
    const features = earlySiteFeatures(era).features
    const landmarks = earlySceneLandmarks(era, features, undefined, arcadeReading)
    for (const [id, { form }] of Object.entries(earlyRoofForms[era])) {
      const key = `${era}/${id}`
      const feature = features.find(({ properties }) => properties.id === id)
      assert.ok(feature && feature.properties.height > (feature.properties.base ?? 0), key)
      if (form === 'terrace' || form === 'none') continue
      const landmark = landmarks.find(landmark => landmark.id === id)
      assert.ok(landmark, `${key} has no model`)
      const { height } = feature.properties
      if (form === 'walls') {
        // The walls replace the capped extrusion and stand open above, at both levels of detail.
        const style = earlyStyle(era)
        const volume = featureFilter(style.layers.find(layer => layer.id === 'early-site-volume').filter)
        const record = style.sources['early-sites'].data.features.find(({ properties }) => properties.id === id)
        assert.ok(!volume.filter({ zoom: 17.5 }, { type: 3, properties: record.properties }), key)
        const rings = outline(feature, landmark)
        const [x, y] = rings[0].slice(0, -1).reduce(([sx, sy], [px, py], _, all) => [sx + px / all.length, sy + py / all.length], [0, 0])
        for (const overview of [false, true]) {
          const model = landmark.build(overview)
          assert.ok(Math.abs(new Box3().setFromObject(model).max.z - height) < 1e-6, `${key} overview ${overview}`)
          const down = new Raycaster(new Vector3(x, y, height + 5), new Vector3(0, 0, -1))
          assert.deepEqual(down.intersectObject(model), [], `${key} overview ${overview}: the works are capped`)
        }
        continue
      }
      for (const overview of [false, true]) {
        const model = landmark.build(overview)
        const top = new Box3().setFromObject(model).max.z
        if (form === 'crenellated') {
          // The merlons reach the top of the volume.
          assert.ok(Math.abs(top - height) < 1.01, `${key} overview ${overview}: merlons reach ${top}`)
          continue
        }
        // A pitched or curved covering, not a flat cap, crowns the model.
        assert.ok(triangles(model).some(face => {
          const { area, angle } = slope(face)
          return area > 0.05 && angle > 3 && angle < 87 && Math.min(...face.map(({ z }) => z)) >= height / 2
        }), `${key} overview ${overview}: no sloped covering`)
        if (form === 'mesh') continue
        const roof = new Box3()
        for (const face of triangles(model, 'roof')) for (const point of face) roof.expandByPoint(point)
        assert.ok(roof.max.z > height + 1 && roof.min.z <= height + 1e-6, `${key} overview ${overview}`)
      }
      if (form === 'mesh') continue
      const covering = landmarkMaterialId('roof', era, id)
      assert.ok(periodMaterials[covering].firstYear <= year[era] && covering !== 'istrian-stone', `${key}: ${covering}`)
    }
  }
})

test('drawn roofs cover their outlines without overlapping and keep their covering’s pitch', () => {
  for (const era of eras) {
    const features = earlySiteFeatures(era).features
    const landmarks = earlySceneLandmarks(era, features)
    for (const [id, { form }] of Object.entries(earlyRoofForms[era])) {
      if (!['gable', 'pyramid', 'drum', 'basilica'].includes(form)) continue
      const key = `${era}/${id}`
      const feature = features.find(({ properties }) => properties.id === id)
      const landmark = landmarks.find(landmark => landmark.id === id)
      const rings = outline(feature, landmark)
      const model = landmark.build(false)
      const faces = triangles(model, 'roof')
      // A drum's cone stands on its walls above the gable. It covers the drum's own circle.
      const drumTop = form === 'drum' ? new Box3().setFromObject(model.children.find(mesh => mesh.material.name === 'landmark-wall')).max.z : Infinity
      const cone = faces.filter(face => Math.min(...face.map(({ z }) => z)) >= drumTop - 1e-6)
      const lower = faces.filter(face => !cone.includes(face))
      const projected = list => list.reduce((sum, [a, b, c]) => sum + Math.abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)) / 2, 0)
      // Projected roof faces add up to the outline's area and stay inside it, so none overlap.
      const area = rings.reduce((sum, ring) => sum + ringArea(ring), 0)
      const covered = projected(lower)
      assert.ok(Math.abs(covered - area) < area * 0.005, `${key}: roofs cover ${covered.toFixed(1)} of ${area.toFixed(1)} m²`)
      for (const face of faces) for (const point of face) assert.ok(inside(rings, point), `${key}: roof leaves the outline`)
      if (form === 'drum') {
        const radius = Math.max(...cone.flat().map(point => Math.hypot(point.x - cone[0][2].x, point.y - cone[0][2].y)))
        const circle = drum.sides / 2 * radius ** 2 * Math.sin(2 * Math.PI / drum.sides)
        assert.ok(Math.abs(projected(cone) - circle) < circle * 0.005, `${key}: the cone covers ${projected(cone).toFixed(1)} m²`)
        assert.ok(drumTop - Math.max(...lower.flat().map(({ z }) => z)) > drum.aboveRidge - 1e-6, `${key}: the drum clears the ridge`)
      } else assert.equal(cone.length, 0)
      // Every face, including the drum's cone and the gable below it, falls at the covering's pitch.
      const pitch = earlyRoofPitch(era, id)
      for (const face of faces) {
        const { area: faceArea, angle } = slope(face)
        if (faceArea < 0.01) continue
        assert.ok(Math.abs(angle - pitch) < (form === 'pyramid' ? 1 : 0.5), `${key}: a face falls at ${angle.toFixed(1)}° not ${pitch}°`)
      }
    }
  }
})

test('Torcello’s cathedral, campanile and Santa Fosca have their roofs in c. 1200 and c. 1346', () => {
  for (const era of eras) {
    const features = earlySiteFeatures(era).features
    const landmarks = earlySceneLandmarks(era, features)
    const model = id => landmarks.find(landmark => landmark.id === id).build(false)
    const height = id => features.find(({ properties }) => properties.id === id).properties.height
    const bounds = (group, tone) => {
      const box = new Box3()
      for (const face of triangles(group, tone)) for (const point of face) box.expandByPoint(point)
      return box
    }
    assert.equal(earlyRoofPitch(era, 'torcello-cathedral-orseolo'), 22)

    // The nave rises to its 14 m eaves and a ridge above them. The aisles lean against it from lower eaves.
    const cathedral = model('torcello-cathedral-orseolo')
    const roof = bounds(cathedral, 'roof')
    const eaves = height('torcello-cathedral-orseolo')
    assert.equal(bounds(cathedral, 'wall').min.z, 0)
    assert.ok(Math.abs(roof.min.z - eaves * aisleShare) < 1e-6)
    assert.ok(roof.max.z > eaves + 2.5 && roof.max.z < eaves + 3.2, `${era} nave ridge ${roof.max.z}`)
    // Its walls are part of the model, so the flat extrusion is left out of the map style.
    const style = earlyStyle(era)
    const volume = featureFilter(style.layers.find(layer => layer.id === 'early-site-volume').filter)
    const record = id => ({ type: 3, properties: style.sources['early-sites'].data.features
      .find(({ properties }) => properties.id === id).properties })
    assert.ok(!volume.filter({ zoom: 17.5 }, record('torcello-cathedral-orseolo')))

    // The tower's pavilion roof and Santa Fosca's drum sit on their extrusions.
    const tower = 'torcello-campanile'
    assert.ok(volume.filter({ zoom: 17.5 }, record(tower)))
    const cap = bounds(model(tower), 'roof')
    assert.ok(Math.abs(cap.min.z - height(tower)) < 1e-6 && cap.max.z - height(tower) > 1.5 && cap.max.z - height(tower) < 2)
    const fosca = 'torcello-santa-fosca'
    assert.ok(volume.filter({ zoom: 17.5 }, record(fosca)))
    const church = model(fosca)
    const drumTop = bounds(church, 'wall').max.z
    assert.ok(drumTop > height(fosca) + drum.aboveRidge + 4, `${era} Santa Fosca drum ${drumTop}`)
    assert.ok(bounds(church, 'roof').max.z > drumTop + 1.5, `${era} Santa Fosca cone`)
    for (const id of ['torcello-cathedral-orseolo', tower, fosca]) {
      assert.equal(landmarkMaterialId('roof', era, id), 'clay-roof-tile', `${era}/${id}`)
    }
    assert.deepEqual([tower, fosca, 'torcello-cathedral-orseolo'].map(id => earlyRoofForm(era, id)?.form), ['pyramid', 'drum', 'basilica'])
  }
})

test('drawn roofs take the pitch of their period covering', () => {
  assert.equal(earlyRoofPitch('c1200', 'medieval-san-silvestro-palace'), 30)
  assert.equal(earlyRoofPitch('c1346', 'medieval-san-silvestro-palace'), 22)
})
