import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Raycaster, Vector3 } from 'three'
import { earlySceneLandmarks } from '../src/early-reconstruction.js'
import { onRelief, reliefHeight } from '../src/early-relief.js'
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'
import { earlyMeshSites } from '../src/early-style.js'
import { muranoDonatoId, muranoDonatoLandmarks } from '../src/murano-donato-editions.js'
import { donatoEras, donatoId, donatoLevels, donatoTransept, naveLength, naveWidth } from '../src/murano-donato.js'

// Every model here comes from the scene's own landmark list, so the tests follow what the map draws.
const sceneLandmarks = (era, water = 'working') =>
  earlySceneLandmarks(era, earlySiteFeatures(era, undefined, '', { water }).features, undefined, '', water).filter(({ id }) => id === donatoId)
const build = (overview = false, era = 'c1200') => sceneLandmarks(era)[0].build(overview)
const roofOf = era => era === 'c1160' ? 'landmark-donato-flanged-roof' : 'landmark-donato-roof'
/** Each triangle of a model as three [x, y, z] corners in millimetres. */
const trianglesOf = model => model.children.flatMap(({ geometry }) => {
  const position = geometry.getAttribute('position')
  return Array.from({ length: position.count / 3 }, (_, i) => [0, 1, 2].map(corner =>
    [position.getX(i * 3 + corner), position.getY(i * 3 + corner), position.getZ(i * 3 + corner)].map(value => Math.round(value * 1000))))
})
const down = new Vector3(0, 0, -1)
const top = (model, x, y) => new Raycaster(new Vector3(x, y, 60), down).intersectObject(model)[0]
const near = (actual, expected, message) => assert.ok(Math.abs(actual - expected) < 0.02, `${message}: ${actual} for ${expected}`)
const crossing = (donatoTransept[0] + donatoTransept[1]) / 2

test('the transept crosses the body near nave height, flush with the aisle walls', () => {
  for (const overview of [false, true]) {
    const model = build(overview)
    for (const x of [-11.9, -8, 8, 11.9]) near(top(model, x, crossing).point.z, donatoLevels.transeptApex, `ridge at ${x}`)
    // The main ridge runs unbroken over the crossing (Rahtgens, figs. 5-7).
    for (let y = -naveLength + 0.1; y < 0; y += 0.5) near(top(model, 0, y).point.z, donatoLevels.naveApex, `main ridge at ${y}`)
    // The arms stand above the aisle roofs on both sides of them.
    for (const y of [donatoTransept[0] - 1, donatoTransept[1] + 1]) for (const x of [-9, 9]) {
      const z = top(model, x, y).point.z
      assert.ok(z > donatoLevels.aisleEaves && z < donatoLevels.aisleRidge, `aisle roof at ${x}, ${y}: ${z}`)
    }
    const side = (y, z) => new Raycaster(new Vector3(40, y, z), new Vector3(-1, 0, 0)).intersectObject(model)[0]
    near(side(crossing, 12).point.x, naveWidth / 2, 'transept end wall')
    near(side(crossing, 3).point.x, naveWidth / 2, 'transept foot')
    near(side(-25, 3).point.x, naveWidth / 2, 'aisle wall')
    near(side(-25, 12).point.x, 6.1, 'clerestory wall')
  }
})

test('the choir and aisle roofs meet the east wall above the unchanged apse', () => {
  const model = build()
  near(top(model, 0, -0.5).point.z, donatoLevels.naveApex, 'choir ridge')
  const apse = top(model, 0, 1)
  assert.equal(apse.object.material.name, 'landmark-donato-roof')
  assert.ok(apse.point.z > 8.9 && apse.point.z < 10.3)
  // The roofs are continuous from the west front to the east wall.
  for (const x of [0.1, -9, 9]) for (let y = -naveLength + 0.1; y < 0; y += 0.5) {
    assert.equal(top(model, x, y)?.object.material.name, 'landmark-donato-roof', `${x}, ${y}`)
  }
})

test('outside the crossing roof the early body has the massing of c. 1500 and nothing else', () => {
  const early = build()
  const later = muranoDonatoLandmarks('1500').find(({ id }) => id === muranoDonatoId).build(false)
  for (let x = -12.7; x < 13; x += 1.3) for (let y = -naveLength + 0.2; y < 6; y += 0.9) {
    const [a, b] = [top(early, x, y), top(later, x, y)]
    // The later model stops the nave roof at the transept; the early one carries it across.
    if (Math.abs(x) < 6.4 && y > donatoTransept[0] - 0.3 && y < donatoTransept[1] + 0.3) {
      assert.ok(a.point.z >= b.point.z - 0.02, `${x}, ${y}`)
      continue
    }
    assert.equal(Boolean(a), Boolean(b), `${x}, ${y}`)
    if (a) near(a.point.z, b.point.z, `${x}, ${y}`)
  }
  // No tower, and none of the openings the later model draws on the west front.
  assert.ok(early.children.every(({ geometry }) => {
    geometry.computeBoundingBox()
    return geometry.boundingBox.max.z <= donatoLevels.naveApex + 0.001
  }))
  assert.deepEqual(early.children.map(({ material }) => material.name.replace('landmark-donato-', '')).sort(),
    ['brick', 'marble', 'nave', 'red-brick', 'roof'])
})

test('each early edition draws one church at the surveyed extents, without the lower body it replaces', () => {
  for (const era of ['c1160', 'c1200', 'c1346']) for (const overview of [false, true]) {
    const label = `${era} ${overview ? 'overview' : 'close'}`
    assert.equal(sceneLandmarks(era).length, 1, label)
    assert.ok(earlyMeshSites(era).includes(donatoId), `${era}: the mesh replaces the extrusion`)
    const model = build(overview, era)
    const { min, max } = new Box3().setFromObject(model)
    // The roofs overhang the 24.1 m walls by 0.3 m a side; the apse reaches 4.84 m past the east wall.
    const extents = [-12.35, -37.6, 0, 12.35, 4.84, 17.1]
    for (const [i, value] of [...min.toArray(), ...max.toArray()].entries()) near(value, extents[i], `${label} extent ${i}`)
    const triangles = trianglesOf(model)
    const keys = triangles.map(corners => corners.map(String).sort().join(' '))
    assert.equal(new Set(keys).size, keys.length, `${label}: no triangle is drawn twice`)
    // The old body: aisle walls at x 11.5 and 6.6 m high, a nave 5.5 m to each side, and ridges at 8.25 and 14.1 m.
    const points = triangles.flat()
    assert.ok(!points.some(([x, , z]) => Math.abs(x) === 11500 || [6600, 8250, 11100, 14100].includes(z)), `${label}: old body`)
    assert.deepEqual(model.children.map(({ material }) => material.name).filter(name => /roof/.test(name)), [roofOf(era)], label)
  }
})

test('the apse cone runs into the east wall with no gap, below the choir roof', () => {
  for (const era of donatoEras) for (const overview of [false, true]) {
    const model = build(overview, era)
    for (let x = -5; x <= 5; x += 0.25) {
      const cone = top(model, x, 0.002)
      assert.equal(cone.object.material.name, roofOf(era), `${era}: ${x}`)
      // The cone meets the wall between 9.09 m at its sides and 10.26 m on the axis.
      assert.ok(cone.point.z > 9 && cone.point.z < 10.3, `${era}: cone at ${x}: ${cone.point.z}`)
      const wall = new Raycaster(new Vector3(x, 20, cone.point.z + 0.02), new Vector3(0, -1, 0)).intersectObject(model)[0]
      near(wall.point.y, 0, `${era}: east wall over the cone at ${x}`)
      assert.equal(wall.object.material.name, 'landmark-donato-nave', `${era}: ${x}`)
    }
  }
})

test('the church stands on the ground under its whole outline at every water level', () => {
  for (const era of donatoEras) for (const overview of [false, true]) near(new Box3().setFromObject(build(overview, era)).min.z, 0, `${era} foot`)
  // Only c. 1160 of the three stands on the relief.
  const [outline] = earlySiteFeatures('c1160').features.find(f => f.properties.id === donatoId).geometry.coordinates
  for (const water of /** @type {const} */ (['low', 'working', 'high'])) {
    const [landmark] = sceneLandmarks('c1160', water)
    const foot = new Box3().setFromObject(onRelief(landmark, 'c1160', water).build(false)).min.z
    assert.ok(foot > 0, `${water}: the ground stands above the water`)
    // Along the outline and inwards to the middle of the church, so it neither floats nor sinks.
    const middle = [0, 1].map(axis => (outline[0][axis] + outline[2][axis]) / 2)
    for (const [i, a] of outline.slice(1).entries()) for (const t of [0, 0.25, 0.5, 0.75]) for (const inward of [0, 0.5, 1]) {
      const point = [0, 1].map(axis => {
        const edge = a[axis] + (outline[i][axis] - a[axis]) * t
        return edge + (middle[axis] - edge) * inward
      })
      near(reliefHeight('c1160', water, point), foot, `${water}: ground under edge ${i}`)
    }
  }
})

test('only c. 1160, c. 1200 and c. 1346 draw the early church', () => {
  assert.deepEqual(donatoEras, ['c1160', 'c1200', 'c1346'])
  for (const era of ['c1000', 'c1100', 'c1120', '1500', 'today']) {
    assert.equal(earlySiteRecord(donatoId, era), undefined, era)
    assert.deepEqual(sceneLandmarks(era), [], era)
  }
})

test('the records give the new height and source, and the wider outline stays on its bank', () => {
  const inside = (ring, [x, y]) => ring.slice(1).reduce((odd, [c, d], i) => {
    const [a, b] = ring[i]
    return (b > y) !== (d > y) && x < a + (c - a) * (y - b) / (d - b) ? !odd : odd
  }, false)
  for (const era of donatoEras) {
    const { properties, sources } = earlySiteRecord(donatoId, era)
    assert.equal(properties.height, donatoLevels.naveApex, era)
    assert.equal(properties.grades.height, 'C', era)
    assert.ok(properties.sourceIds.includes('rahtgens') && sources.rahtgens.url.includes('sdonatozumurano00rahtgoog'), era)
    const { features } = earlySiteFeatures(era)
    const shape = id => features.find(f => f.properties.id === id)?.geometry.coordinates
    const [outline] = shape(donatoId)
    for (const point of outline) {
      assert.ok(inside(shape('medieval-murano-donato-ground')[0], point), era)
      assert.ok(!inside(shape('medieval-murano-donato-channel')[0], point), era)
      assert.ok((shape('medieval-murano-donato-blocks') ?? []).every(([ring]) => !inside(ring, point)), era)
    }
  }
  for (const era of ['c1200', 'c1346']) {
    const { note } = earlySiteRecord(donatoId, era).properties
    assert.match(note.en, /transept of 14\.2 m/)
    assert.match(note.it, /transetto di 14,2 m/)
    // The date limits: the building, and the later roof timbers (Rahtgens, pp. 72, 75 and 96).
    assert.match(note.en, /first half of the twelfth century.*fourteenth or fifteenth century, so the first pitch is inferred/)
    assert.match(note.it, /prima metà del XII secolo.*XIV o XV secolo, perciò la pendenza originaria è dedotta/)
  }
})
