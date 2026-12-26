import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'
import { Box3, Raycaster, Vector3 } from 'three'
import { earlySceneLandmarks } from '../src/early-reconstruction.js'
import { onRelief, reliefHeight } from '../src/early-relief.js'
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'
import { earlyMeshSites } from '../src/early-style.js'
import { muranoDonatoId, muranoDonatoLandmarks } from '../src/murano-donato-editions.js'
import { donatoChoir, donatoEras, donatoId, donatoLevels, donatoPlinth, donatoTransept, naveLength, naveWidth } from '../src/murano-donato.js'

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
    for (let y = -naveLength + 0.1; y < donatoChoir.east; y += 0.5) near(top(model, 0, y).point.z, donatoLevels.naveApex, `main ridge at ${y}`)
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

test('the choir roof ends at its gable and the aisle roofs at the chapel fronts', () => {
  const model = build()
  near(top(model, 0, donatoChoir.east - 0.05).point.z, donatoLevels.naveApex, 'choir ridge')
  const apse = top(model, 0, 1)
  assert.equal(apse.object.material.name, 'landmark-donato-roof')
  assert.ok(apse.point.z > 10.1 && apse.point.z < 13.3)
  // The roofs are continuous from the west front to the east wall.
  for (const x of [0.1, -9, 9]) for (let y = -naveLength + 0.1; y < 0; y += 0.5) {
    assert.equal(top(model, x, y)?.object.material.name, 'landmark-donato-roof', `${x}, ${y}`)
  }
})

test('the gable and aisle fronts are masonry and only the slopes carry the roof', () => {
  const { aisleEaves, aisleRidge, naveEaves, naveApex, transeptEaves, transeptApex } = donatoLevels
  const wall = 'landmark-donato-nave'
  for (const era of donatoEras) for (const overview of [false, true]) {
    const label = `${era} ${overview ? 'overview' : 'close'}`
    const model = build(overview, era)
    const front = (origin, direction, axis, expected, place) => {
      const hit = new Raycaster(new Vector3(...origin), new Vector3(...direction)).intersectObject(model)[0]
      near(hit.point[axis], expected, `${label}: ${place}`)
      assert.equal(hit.object.material.name, wall, `${label}: ${place}`)
    }
    // West and east: the nave or choir gable and both aisle ends.
    for (const [x, z] of [[0, 14.5], [-3, 15], [3, 15], [0, 16.9], [-8, 8], [8, 8], [-6.5, 9.5], [6.5, 9.5], [-11, 7.3], [11, 7.3]]) {
      front([x, -60, z], [0, 1, 0], 'y', -naveLength, `west front at ${x}, ${z}`)
      // The high choir gable stands behind the chapel fronts.
      front([x, 20, z], [0, -1, 0], 'y', z > naveEaves ? donatoChoir.east : 0, `east front at ${x}, ${z}`)
    }
    // The transept fronts stand at the edge of its roof, 0.3 m beyond the walls.
    for (const side of [-1, 1]) for (const [offset, z] of [[0, 14.4], [-2, 15], [2, 15], [0, 16.8]]) {
      front([side * 40, crossing + offset, z], [-side, 0, 0], 'x', side * (naveWidth / 2 + 0.3), `transept front ${side} at ${offset}, ${z}`)
    }
    // No upright face keeps the roof tone, and every upward slope of the body does.
    const pitch = (rise, run) => run / Math.hypot(rise, run)
    const slopes = [
      pitch(naveApex - naveEaves, 6.4), pitch(aisleRidge - aisleEaves, naveWidth / 2 + 0.3 - 6.1),
      pitch(transeptApex - transeptEaves, (donatoTransept[1] - donatoTransept[0]) / 2 + 0.3),
    ]
    const found = new Set()
    for (const { geometry, material } of model.children) {
      const normal = geometry.getAttribute('normal')
      for (let vertex = 0; vertex < normal.count; vertex += 3) {
        const z = normal.getZ(vertex)
        if (material.name === roofOf(era)) {
          assert.ok(Math.abs(z) > 0.01, `${label}: upright roof face`)
          for (const [i, slope] of slopes.entries()) if (Math.abs(z - slope) < 1e-4) found.add(i)
        } else if (material.name === wall) assert.ok(z < 1e-6 || z > 0.999, `${label}: sloping wall face`)
      }
    }
    assert.equal(found.size, slopes.length, `${label}: roof slopes`)
  }
})

test('outside the crossing roof and the east end of the choir the early body has the massing of c. 1500 and nothing else', () => {
  const early = build()
  const later = muranoDonatoLandmarks('1500').find(({ id }) => id === muranoDonatoId).build(false)
  for (let x = -12.7; x < 13; x += 1.3) for (let y = -naveLength + 0.2; y < 0; y += 0.9) {
    const [a, b] = [top(early, x, y), top(later, x, y)]
    // The later model stops the nave roof at the transept; the early one carries it across.
    if (Math.abs(x) < 6.4 && y > donatoTransept[0] - 0.3 && y < donatoTransept[1] + 0.3) {
      assert.ok(a.point.z >= b.point.z - 0.02, `${x}, ${y}`)
      continue
    }
    // The later model carries the high choir to the chapel fronts; the early one roofs that bay with the apse.
    if (Math.abs(x) < 6.4 && y > donatoChoir.east) {
      assert.ok(a.point.z > 9.8 && a.point.z < 13.3 && a.point.z < b.point.z, `${x}, ${y}`)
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
    // The roofs overhang the 24.1 m walls by 0.3 m a side; the apse eaves reach 4.55 m past the east wall.
    const extents = [-12.35, -37.6, 0, 12.35, 4.549, 17.1]
    for (const [i, value] of [...min.toArray(), ...max.toArray()].entries()) near(value, extents[i], `${label} extent ${i}`)
    const triangles = trianglesOf(model)
    const keys = triangles.map(corners => corners.map(String).sort().join(' '))
    assert.equal(new Set(keys).size, keys.length, `${label}: no triangle is drawn twice`)
    // The old body: aisle walls at x 11.5 and 6.6 m high, a nave 5.5 m to each side, and ridges at 8.25 and 14.1 m.
    // Behind the apse, whose arches cross some of these heights.
    const points = triangles.flat().filter(([, y]) => y < -1000)
    assert.ok(!points.some(([x, , z]) => Math.abs(x) === 11500 || [6600, 8250, 11100, 14100].includes(z)), `${label}: old body`)
    assert.deepEqual(model.children.map(({ material }) => material.name).filter(name => /roof/.test(name)), [roofOf(era)], label)
  }
})

test('the apse cone runs into the high choir wall with no gap, below the choir roof', () => {
  for (const era of donatoEras) for (const overview of [false, true]) {
    const model = build(overview, era)
    for (let x = -5.75; x <= 5.75; x += 0.25) {
      const cone = top(model, x, donatoChoir.east + 0.002)
      assert.equal(cone.object.material.name, roofOf(era), `${era}: ${x}`)
      // The cone meets the wall between 10.1 m at its sides and 13.3 m on the axis.
      assert.ok(cone.point.z > 10.1 && cone.point.z < 13.31, `${era}: cone at ${x}: ${cone.point.z}`)
      const wall = new Raycaster(new Vector3(x, 20, cone.point.z + 0.02), new Vector3(0, -1, 0)).intersectObject(model)[0]
      near(wall.point.y, donatoChoir.east, `${era}: choir wall over the cone at ${x}`)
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
    assert.ok(properties.sourceIds.includes('rahtgens') && sources.rahtgens.url.includes('sdonatozumuranou00raht'), era)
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

// The apse of c. 1160 to c. 1346 against Rahtgens' figs. 5a-7a, drawn in 1862.
const eachEarlyApse = check => {
  for (const era of donatoEras) for (const overview of [false, true]) check(build(overview, era), `${era} ${overview ? 'overview' : 'close'}`, era, overview)
}
/** The seven bays: the middle of each plinth face, its width, its outward normal and its direction. */
const bays = donatoPlinth.slice(1).map((end, i) => {
  const start = donatoPlinth[i]
  const width = Math.hypot(end[0] - start[0], end[1] - start[1])
  const along = [(end[0] - start[0]) / width, (end[1] - start[1]) / width]
  return { width, along, out: [-along[1], along[0]], middle: [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2] }
})
/** What a level ray towards a bay meets: its material and its distance behind the plinth face. */
const intoBay = (model, { along, out, middle }, offset, z) => {
  const origin = [0, 1].map(axis => middle[axis] + along[axis] * offset + out[axis] * 3)
  const hit = new Raycaster(new Vector3(...origin, z), new Vector3(-out[0], -out[1], 0)).intersectObject(model)[0]
  return { material: hit.object.material.name, depth: hit.distance - 3 }
}
const recess = donatoPlinth[3][1] - 3.4

test('the early apse roof follows the profile of 1862', () => {
  eachEarlyApse((model, label, era) => {
    const roofs = model.children.filter(({ material }) => material.name === roofOf(era))
    const points = roofs.flatMap(({ geometry }) => {
      const position = geometry.getAttribute('position')
      return Array.from({ length: position.count }, (_, i) => new Vector3().fromBufferAttribute(position, i))
    })
    const has = (...target) => points.some(point => point.distanceTo(new Vector3(...target)) < 0.001)
    assert.ok(has(0, donatoChoir.east, 13.3), `${label}: apex`)
    // The last plinth corner lies 9 cm behind the chapel fronts, where the skirt has already turned.
    for (const [x, y] of donatoPlinth.slice(0, -1)) assert.ok(has(x * 1.045, y * 1.045, 10.1), `${label}: edge at ${x}`)
    near(top(model, 0, donatoChoir.east + 0.001).point.z, 13.3, `${label}: roof at the choir wall`)
    const edge = donatoPlinth[3][1] * 1.045
    const run = edge - donatoChoir.east
    near(Math.atan2(3.2, run) * 180 / Math.PI, 26.2, `${label}: pitch`)
    for (const y of [-1.5, -0.5, 0.5, 2, 4, 4.5]) near(top(model, 0, y).point.z, 10.1 + 3.2 * (edge - y) / run, `${label}: slope at ${y}`)
    // The tip meets the choir wall below its head.
    assert.ok(13.3 < donatoLevels.naveEaves, label)
    // From below, the overhang is closed all round.
    for (const { middle } of bays) {
      const [x, y] = middle.map(value => value * 1.04)
      const soffit = new Raycaster(new Vector3(x, y, 0.5), new Vector3(0, 0, 1)).intersectObject(model)[0]
      assert.equal(soffit.object.material.name, roofOf(era), `${label}: soffit`)
      near(soffit.point.z, 10.1, `${label}: soffit`)
    }
  })
})

test('the high choir stands 1.95 m behind the chapels and the apse roof closes the bay between', () => {
  const nave = 'landmark-donato-nave'
  const front = donatoPlinth[3][1]
  eachEarlyApse((model, label, era) => {
    const east = (x, z) => new Raycaster(new Vector3(x, 20, z), new Vector3(0, -1, 0)).intersectObject(model)[0]
    near(front - east(8, 6).point.y, 4.35, `${label}: plinth to chapel`)
    for (const [x, z] of [[-6, 13.9], [0, 13.9], [6, 13.9], [0, 16]]) {
      near(front - east(x, z).point.y, 6.3, `${label}: plinth to choir at ${x}, ${z}`)
      assert.equal(east(x, z).object.material.name, nave, label)
    }
    for (const side of [-1, 1]) {
      // Brick closes the bay beside the apse in the plane of the chapels, and its sides above their roofs.
      for (const z of [7.05, 7.15, 8.5, 9.95, 10.08]) {
        near(east(side * 6.05, z).point.y, 0, `${label}: bay front at ${z}`)
        assert.equal(east(side * 6.05, z).object.material.name, nave, label)
      }
      for (const y of [-1.9, -1, -0.05]) {
        const flank = new Raycaster(new Vector3(side * 20, y, 10.05), new Vector3(-side, 0, 0)).intersectObject(model)[0]
        near(flank.point.x, side * donatoChoir.half, `${label}: bay side at ${y}`)
        assert.equal(flank.object.material.name, nave, label)
        assert.equal(top(model, side * 6.05, y).object.material.name, roofOf(era), `${label}: bay roof at ${y}`)
      }
    }
    // The cone and its underside: every edge is shared by two faces, or lies on the choir wall that closes the volume.
    const faces = trianglesOf({ children: model.children.filter(({ material }) => material.name === roofOf(era)) })
      .filter(corners => corners.every(([, y, z]) => y >= -1950 && z >= 10100 && z <= 13300))
    const edges = new Map()
    let volume = 0
    for (const corners of faces) {
      for (const [i, corner] of corners.entries()) {
        const key = [corner, corners[(i + 1) % 3]].map(String).sort().join(' ')
        edges.set(key, [...edges.get(key) ?? [], [corner, corners[(i + 1) % 3]]])
      }
      const [a, b, c] = corners.map(([x, y, z]) => new Vector3(x, y + 1950, z).divideScalar(1000))
      volume += a.dot(b.cross(c)) / 6
    }
    for (const [key, uses] of edges) {
      if (uses.length === 1) assert.ok(uses[0].every(([, y]) => y === -1950), `${label}: open edge ${key}`)
      else {
        assert.equal(uses.length, 2, `${label}: ${key}`)
        assert.notDeepEqual(uses[0], uses[1], `${label}: faces turn the same way at ${key}`)
      }
    }
    // A cone holds a third of its base times its height.
    const rim = faces.filter(corners => corners.every(([, , z]) => z === 10100))
    const base = rim.reduce((sum, [a, b, c]) => sum + Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2e6, 0)
    assert.ok(base > 50, label)
    near(volume, base * 3.2 / 3, `${label}: roof volume`)
  })
})

test('the raised course closes the 0.45 m between the cornice and the roof edge', () => {
  eachEarlyApse((model, label) => {
    for (const [i, bay] of bays.entries()) for (const offset of [-0.9, 0, 0.9]) {
      for (const z of [9.67, 9.88, 10.08]) {
        const course = intoBay(model, bay, offset, z)
        assert.equal(course.material, 'landmark-donato-brick', `${label}: bay ${i} at ${z}`)
        near(course.depth, 0, `${label}: bay ${i} at ${z}`)
      }
      const cornice = intoBay(model, bay, offset, 9.63)
      assert.equal(cornice.material, 'landmark-donato-red-brick', `${label}: bay ${i} cornice`)
      assert.ok(cornice.depth < -0.05, `${label}: bay ${i} cornice stands forward`)
    }
  })
})

test('seven niches and seven gallery bays open onto one wall near y 3.4', () => {
  assert.equal(bays.length, 7)
  eachEarlyApse((model, label) => {
    for (const [i, bay] of bays.entries()) {
      for (const z of [0.6, 2.3, 3, 5.7, 7, 8]) for (const offset of [-0.3, 0, 0.3]) {
        const wall = intoBay(model, bay, offset, z)
        near(wall.depth, recess, `${label}: bay ${i} at ${z}`)
        assert.equal(wall.material, 'landmark-donato-brick', `${label}: bay ${i} at ${z}`)
      }
      // The spandrels between the orders are solid.
      for (const z of [3.7, 4.2, 5, 8.7, 9.3]) assert.ok(intoBay(model, bay, 0, z).depth < 0.1, `${label}: bay ${i} spandrel at ${z}`)
    }
    // Low piers part the niches. The gallery passes behind its shafts from bay to bay.
    for (const [i, [x, y]] of donatoPlinth.slice(1, -1).entries()) {
      const turn = (2.5 - i) * Math.PI / 8
      const out = new Vector3(-Math.sin(turn), Math.cos(turn), 0)
      const behind = new Vector3(x, y, 0).addScaledVector(out, -0.75)
      const along = new Vector3(Math.cos(turn), Math.sin(turn), 0)
      const across = z => new Raycaster(behind.clone().addScaledVector(along, -0.6).setZ(z), along, 0, 1.2).intersectObject(model)
      assert.ok(across(1.4).length > 0, `${label}: pier ${i}`)
      assert.equal(across(6.4).length, 0, `${label}: gallery passage ${i}`)
    }
  })
})

test('the shafts take the measured levels and stand on the plinth and the gallery floor', () => {
  eachEarlyApse((model, label) => {
    for (const [i, bay] of bays.entries()) for (const side of [-1, 1]) {
      const offset = side * ((bay.width - 0.65) / 2 + 0.1)
      // Shaft and capital fronts, each a little behind the plinth face.
      const at = z => intoBay(model, bay, offset, z)
      for (const z of [0.23, 0.48, 0.52, 2.16, 2.2, 2.41, 5.67, 5.88, 5.92, 7.38, 7.42, 7.68]) {
        assert.equal(at(z).material, 'landmark-donato-marble', `${label}: bay ${i} at ${z}`)
        assert.ok(at(z).depth > 0.05 && at(z).depth < 0.2, `${label}: bay ${i} at ${z}: ${at(z).depth}`)
      }
      // Base to shaft, shaft to capital: the face steps at each measured level.
      for (const [level, foot] of [[0.5, true], [2.18, false], [5.9, true], [7.4, false]]) {
        const [below, above] = [at(level - 0.01).depth, at(level + 0.01).depth]
        assert.ok(foot ? above > below + 0.01 : below > above + 0.02, `${label}: bay ${i} step at ${level}`)
      }
      for (const spring of [2.45, 7.72]) assert.match(at(spring).material, /^landmark-donato-(red-)?brick$/, `${label}: bay ${i} spring at ${spring}`)
      assert.equal(at(5.63).material, 'landmark-donato-red-brick', `${label}: bay ${i} gallery floor edge`)
    }
    // No marble stands beyond the plinth.
    const marble = model.children.find(({ material }) => material.name === 'landmark-donato-marble').geometry.getAttribute('position')
    for (let v = 0; v < marble.count; v++) for (const { out, middle } of bays) {
      const reach = (marble.getX(v) - middle[0]) * out[0] + (marble.getY(v) - middle[1]) * out[1]
      assert.ok(reach < 0.001, `${label}: marble ${reach} m beyond the plinth`)
    }
    const floor = new Raycaster(new Vector3(0, 3.6, 7), down).intersectObject(model)[0].point.z
    near(floor, 5.65, `${label}: gallery floor`)
    const foot = new Raycaster(new Vector3(0, 3.6, 2), down).intersectObject(model)[0].point.z
    near(foot, 0.21, `${label}: niche floor`)
  })
})

test('the apse runs into the east wall at both sides, from the ground to the roof', () => {
  eachEarlyApse((model, label) => {
    // A level ray along the east wall, 1 cm in front of it, meets each side of the apse close to its plinth face.
    for (const side of [-1, 1]) for (const z of [0.1, 1, 3, 4.5, 5.4, 6.5, 8.5, 9.5, 9.9]) {
      const hit = new Raycaster(new Vector3(side * 20, 0.01, z), new Vector3(-side, 0, 0)).intersectObject(model)[0]
      assert.ok(Math.abs(hit.point.x) > 4.5 && Math.abs(hit.point.x) < 6, `${label}: side ${side} at ${z}: ${hit.point.x}`)
    }
    // Looking at the church square on, every ray across the apse and beside it stops at a wall.
    for (let x = -6; x <= 6; x += 0.2) for (let z = 0.1; z < 14.2; z += 0.47) {
      const hit = new Raycaster(new Vector3(x, 20, z), new Vector3(0, -1, 0)).intersectObject(model)[0]
      assert.ok(hit && hit.point.y > (z < 10.1 ? 0 : donatoChoir.east) - 0.001, `${label}: ${x}, ${z}`)
    }
  })
})

test('the editions from 1500 keep their church unchanged to the millimetre', () => {
  // Fingerprints of the model before the early apse took the levels of 1862.
  const [plain, annexes, chapel, restored] = ['bdc60b893d6216ab', 'db1994f2d355aa9b', '0d686f0d615c7125', '644f41f165ce412b']
  const [plainFar, annexesFar, chapelFar] = ['93c63b639b49fb7f', '4e5c6ca1064ab174', '24984a049d5b9fb6']
  for (const [era, close, far] of [
    ['1500', plain, plainFar], ['c1600', plain, plainFar], ['c1729', annexes, annexesFar], ['1846', chapel, chapelFar], ['c1863', chapel, chapelFar],
    ['c1886', restored, plainFar], ['1913', restored, plainFar], ['1997', restored, plainFar], ['today', restored, plainFar],
  ]) for (const [overview, expected] of /** @type {const} */ ([[false, close], [true, far]])) {
    const model = muranoDonatoLandmarks(era).find(({ id }) => id === muranoDonatoId).build(overview)
    const hash = createHash('sha256')
    for (const { geometry, material } of model.children) {
      hash.update(material.name + material.color.getHexString())
      hash.update(Array.from(geometry.getAttribute('position').array, value => Math.round(value * 1000)).join())
    }
    assert.equal(hash.digest('hex').slice(0, 16), expected, `${era} ${overview ? 'overview' : 'close'}`)
  }
})
