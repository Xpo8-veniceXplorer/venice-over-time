import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Raycaster, Vector3 } from 'three'
import surveys from '../research/data/surveys.json' with { type: 'json' }
import { landmarkDefinitions, landmarkModels } from '../src/city-landmarks.js'

function models(era) {
  return Object.fromEntries(landmarkModels(era).map(({ id, model }) => [id, model]))
}

test('landmark chronology distinguishes absences, predecessors and replacements', () => {
  const early = models('1500')
  const ughi = models('c1729')
  const later = models('1846')
  const iron = models('c1863')
  const baedeker = models('1913')
  const satellite = models('1997')
  const today = models('today')

  assert.match(early['ponte-di-rialto'].name, /raised leaves/)
  assert.match(ughi['ponte-di-rialto'].name, /shop rows/)
  assert.match(early['campanile-di-san-marco'].name, /temporary timber cap/)
  assert.match(iron['campanile-di-san-marco'].name, /before the 1902 collapse/)
  assert.match(baedeker['campanile-di-san-marco'].name, /rebuilt in 1912/)
  assert.match(early['san-stae'].name, /inferred medieval/i)
  assert.match(ughi['san-stae'].name, /Rossi/)
  assert.match(ughi['ponte-delle-guglie'].name, /before the pinnacles/)
  assert.match(later['ponte-delle-guglie'].name, /with stone pinnacles/)
  assert.ok(ughi['il-redentore'] && ughi['santa-maria-della-salute'])
  assert.equal(early['il-redentore'], undefined)
  assert.match(early['santa-maria-della-salute'].name, /Trinità/)
  assert.equal(later['ponte-dell-accademia'], undefined)
  assert.match(iron['ponte-dell-accademia'].name, /Iron/)
  assert.match(satellite['ponte-dell-accademia'].name, /Timber/)
  assert.equal(satellite['ponte-della-costituzione'], undefined)
  assert.ok(today['ponte-della-costituzione'])
})

test('bridge meshes expose a navigable main channel below their decks', () => {
  const today = models('today')
  for (const id of ['ponte-di-rialto', 'ponte-delle-guglie', 'ponte-dell-accademia', 'ponte-della-costituzione']) {
    const model = today[id]
    model.updateMatrixWorld(true)
    const underDeck = new Raycaster(new Vector3(0, -16, 1.5), new Vector3(0, 1, 0))
    const deck = new Raycaster(new Vector3(0, 0, 30), new Vector3(0, 0, -1))
    assert.equal(underDeck.intersectObject(model).length, 0, id)
    assert.ok(deck.intersectObject(model).length, id)
  }
})

test('the c. 1729 San Stae entrance projects with paired columns and a split pediment', () => {
  const portal = models('c1729')['san-stae']
  const previous = models('1500')['san-stae']
  const next = models('1846')['san-stae']
  const front = (model, x, z) => new Raycaster(new Vector3(x, 24, z), new Vector3(0, -1, 0))
    .intersectObject(model)[0]

  for (const side of [-1, 1]) {
    assert.ok(front(portal, side * 2.95, 4.5).point.y > 20.6)
    assert.ok(front(portal, side * 2.05, 10.43).point.y > 20.8)
    assert.ok(front(previous, side * 2.95, 4.5).point.y < 20)
    assert.ok(front(next, side * 2.95, 4.5).point.y < 20)
  }
  assert.ok(front(portal, 0, 10.43).point.y < 20)
  assert.equal(front(portal, 0, 4.5).object.material.name, 'landmark-ink')
})

test('edition landmarks have unique IDs, finite geometry and merged material geometry', () => {
  for (const era of ['1500', ...surveys.map(({ id }) => id), 'today']) {
    const landmarks = landmarkModels(era)
    assert.equal(new Set(landmarks.map(({ id }) => id)).size, landmarks.length, era)
    for (const { id, coordinate, bearing, model } of landmarks) {
      const { min, max } = new Box3().setFromObject(model)
      assert.ok([...coordinate, bearing, ...min, ...max].every(Number.isFinite), id)
      assert.ok(max.z > 0, id)
      const materialLimit = era === '1913' && id === 'fondaco-dei-tedeschi' ? 8 : 7
      assert.ok(model.children.length >= 1 && model.children.length <= materialLimit, id)
    }
  }
})

test('Fondaco roof distinguishes an inferred predecessor, open court and later glazed cover', () => {
  const id = 'fondaco-dei-tedeschi'
  const early = models('1500')[id]
  const rebuilt = models('c1729')[id]
  const satellite = models('1997')[id]
  assert.match(early.name, /inferred/i)

  const courtyard = new Raycaster(new Vector3(0, 0, 30), new Vector3(0, 0, -1))
  assert.ok(courtyard.intersectObject(rebuilt)[0].point.z < 1)
  assert.ok(courtyard.intersectObject(satellite)[0].point.z > 20)

  const portico = new Raycaster(new Vector3(0, 30, 2), new Vector3(0, -1, 0))
  assert.ok(portico.intersectObject(rebuilt)[0].point.y < 20)
  const pier = new Raycaster(new Vector3(2.44, 30, 2), new Vector3(0, -1, 0))
  assert.ok(pier.intersectObject(rebuilt)[0].point.y > 23)
})

test('1913 Fondaco retains the canal arcade and shows a glazed court cover at both levels of detail', () => {
  const definition = era => landmarkDefinitions(era).find(({ id }) => id === 'fondaco-dei-tedeschi')
  const site = definition('1913')
  assert.deepEqual(site.coordinate, [12.33669, 45.438257])
  assert.equal(site.bearing, -75)
  const cast = (model, origin, direction) => new Raycaster(new Vector3(...origin), new Vector3(...direction))
    .intersectObject(model)[0]
  const down = (model, x, y) => cast(model, [x, y, 30], [0, 0, -1])
  const material = hit => hit.object.material.name

  for (const overview of [false, true]) {
    const model = site.build(overview)
    const front = (x, z) => cast(model, [x, 30, z], [0, -1, 0])
    for (const x of [-9.76, -4.88, 0, 4.88, 9.76]) {
      assert.ok(front(x, 2).point.y < 20)
      assert.ok(front(x + 2.44, 2).point.y > 23)
    }
    for (const x of [-18.27, 18.27]) assert.ok(front(x, 6.89).point.y > 24)
    assert.equal(material(down(model, 1, 2)), 'landmark-glass')
    assert.equal(material(down(model, 1, 0)), 'landmark-iron')
    assert.equal(material(down(model, -13.86, 21.45)), 'landmark-brick')
    assert.equal(material(down(model, 1, 21)), 'landmark-roof')

    if (!overview) {
      for (const z of [9, 14, 19]) {
        for (const x of [-20.96, -0.95, 0.95, 20.96]) assert.equal(material(front(x, z)), 'landmark-ink')
        assert.equal(material(front(0, z)), 'landmark-stone')
      }
      assert.equal(material(front(-13.91, 14)), 'landmark-wood')
    }

    assert.ok(down(definition('c1886').build(overview), 1, 2).point.z < 1)
    for (const era of ['1997', 'today']) {
      const later = definition(era).build(overview)
      assert.equal(material(down(later, 1, 2)), 'landmark-lead')
      assert.equal(material(down(later, 1, 21)), era === 'today' ? 'landmark-wood' : 'landmark-roof')
    }
  }
})

test('the early Rialto shops occupy the fixed ramps and leave the lifting span clear', () => {
  const bridge = models('1500')['ponte-di-rialto']
  const down = (x,y) => new Raycaster(new Vector3(x,y,16), new Vector3(0,0,-1)).intersectObject(bridge)
  for (const x of [-12, 12]) for (const y of [-2.65,2.65]) {
    const roof = down(x,y)[0].point.z
    assert.ok(roof > down(x,0)[0].point.z + 2.6)
  }
  assert.deepEqual(down(0,0), [])
})

test('overview meshes retain every landmark silhouette with fewer triangles', () => {
  for (const era of ['1500', 'today']) {
    let totalDetail = 0, totalOverview = 0
    for (const site of landmarkDefinitions(era)) {
      const detailed = site.build(false), overview = site.build(true)
      const vertices = model => model.children.reduce((sum, part) => sum + part.geometry.attributes.position.count, 0)
      totalDetail += vertices(detailed)
      totalOverview += vertices(overview)
      assert.ok(vertices(overview) > 0 && vertices(overview) <= vertices(detailed), site.id)
      const bounds = new Box3().setFromObject(overview)
      assert.ok(bounds.max.z > 1 && bounds.min.z < 0.001, site.id)
    }
    assert.ok(totalOverview < totalDetail)
  }
})

test('Accademia keeps both ribs along Miozzi’s 48 m chord and 6 m rise', () => {
  for (const era of ['1997', 'today']) {
    const bridge = landmarkDefinitions(era).find(site => site.id === 'ponte-dell-accademia')
    for (const overview of [false, true]) {
      const wood = bridge.build(overview).children.find(({ material }) => material.name === 'landmark-wood')
      const across = (x, z) => new Raycaster(new Vector3(x, -10, z), new Vector3(0, 1, 0)).intersectObject(wood)
      for (const x of [-23, -8, 1, 8, 23]) {
        const z = 0.4 + 6 * (1 - (x / 24) ** 2)
        const hits = across(x, z)
        assert.ok(hits.some(({ point }) => point.y < -1.7) && hits.some(({ point }) => point.y > 1.7), era)
      }
      for (const x of [-25, 25]) assert.deepEqual(across(x, 1.13), [], era)
    }
  }
})

test('Accademia iron editions keep the open lattice on the flat span and lower guards on the stairs', () => {
  const definition = era => landmarkDefinitions(era).find(({ id }) => id === 'ponte-dell-accademia')
  assert.equal(definition('1846'), undefined)
  for (const overview of [false, true]) {
    for (const era of ['c1863', 'c1886', '1913']) {
      const model = definition(era).build(overview)
      const iron = model.children.find(({ material }) => material.name === 'landmark-iron')
      const across = (x, z) => new Raycaster(new Vector3(x, -10, z), new Vector3(0, 1, 0)).intersectObject(iron)
      const bothSides = hits => hits.some(({ point }) => point.y < -1.6) && hits.some(({ point }) => point.y > 1.6)

      assert.ok(bothSides(across(0, 8.28)), era)
      const pitch = 52 / (overview ? 8 : 16)
      assert.ok(bothSides(across(-26 + pitch / 4, 6.955)), era)
      assert.deepEqual(across(-26 + pitch / 2, 6.955), [], era)
      assert.deepEqual(across(0, 4.8), [], era)
      for (const x of [-31.5, 31.5]) {
        assert.ok(bothSides(across(x, 4.16)), era)
        assert.deepEqual(across(x, 4.85), [], era)
      }
    }
    for (const era of ['1997', 'today']) {
      const model = definition(era).build(overview)
      assert.match(model.name, /Timber-clad/)
      assert.ok(model.children.some(({ material }) => material.name === 'landmark-wood'))
      assert.ok(model.children.every(({ material }) => material.name !== 'landmark-iron'))
    }
  }
})

test('Guglie shows four timber pile rows and a distinct central section in 1500', () => {
  const bridge = models('1500')['ponte-delle-guglie']
  const across = x => new Raycaster(new Vector3(x, -5, 0.15), new Vector3(0, 1, 0)).intersectObject(bridge)
  const surface = x => new Raycaster(new Vector3(x, 0, 12), new Vector3(0, 0, -1)).intersectObject(bridge)[0].point.z

  for (const x of [-10, -5.3, 5.3, 10]) {
    const hits = across(x).map(({ point }) => point.y)
    assert.ok(hits.some(y => y < -1) && hits.some(y => Math.abs(y) < 0.4) && hits.some(y => y > 1))
  }
  for (const x of [-7, 0, 7]) assert.deepEqual(across(x), [])
  assert.ok(surface(0) > surface(-3) && surface(0) > surface(3))
})

test('the 1987 Guglie ramps exchange sides at the crown', () => {
  const definition = era => landmarkDefinitions(era).find(({ id }) => id === 'ponte-delle-guglie')
  const surface = (bridge, x, y) =>
    new Raycaster(new Vector3(x, y, 12), new Vector3(0, 0, -1)).intersectObject(bridge)[0].point.z
  for (const overview of [false, true]) {
    const historical = definition('1913').build(overview)
    assert.ok(Math.abs(surface(historical, -8, 1.8) - surface(historical, -8, -1.8)) < 1e-9)

    for (const era of ['1997', 'today']) {
      const bridge = definition(era).build(overview)
      for (const x of [6.4, 8, 10]) {
        assert.ok(surface(bridge, -x, 1.8) < surface(bridge, -x, -1.8))
        assert.ok(surface(bridge, x, -1.8) < surface(bridge, x, 1.8))
      }
    }
  }
})

test('the 1913 Campanile has four open round-headed west bays in both meshes', () => {
  const tower = era => landmarkDefinitions(era).find(({ id }) => id === 'campanile-di-san-marco')
  const face = (model, y, z, side = -1) =>
    new Raycaster(new Vector3(side * 20, y, z), new Vector3(-side, 0, 0))
      .intersectObject(model).some(({ point }) => side * point.x > 5)
  for (const overview of [false, true]) {
    const rebuilt = tower('1913').build(overview)
    // Donghi's 1.35 m base and 53.80 m shaft raise the belfry 1.4 m above the earlier probes.
    for (const bay of [-4.125, -1.375, 1.375, 4.125]) {
      assert.equal(face(rebuilt, bay, 59.4), false)
      assert.equal(face(rebuilt, bay, 64.2), false)
      assert.equal(face(rebuilt, bay + 0.9, 64.2), true)
      assert.equal(face(rebuilt, bay, 64.8), true)
    }
    for (const pier of [-2.75, 0, 2.75]) assert.equal(face(rebuilt, pier, 59.4), true)
    assert.equal(face(rebuilt, 1.85, 59.4, 1), true)
    assert.equal(face(rebuilt, 0, 59.4, 1), false)
    assert.equal(face(tower('c1886').build(overview), 1.6, 62.8), true)
    for (const era of ['1997', 'today']) {
      assert.equal(face(tower(era).build(overview), 0, 59.4), false, era)
    }
    const westSurface = z => new Raycaster(new Vector3(-20, 0, z), new Vector3(1, 0, 0))
      .intersectObject(rebuilt)[0].object.material.name
    assert.equal(westSurface(55.14), 'landmark-brick')
    assert.equal(westSurface(55.16), 'landmark-trim')
    assert.ok(Math.abs(new Box3().setFromObject(rebuilt).max.z - 100.06) < 0.01)
  }
})

test('the rebuilt tower and Salute lantern retain their documented heights at both detail levels', () => {
  for (const overview of [false,true]) {
    const site = id => landmarkDefinitions('today').find(feature => feature.id === id).build(overview)
    const tower = new Box3().setFromObject(site('campanile-di-san-marco'))
    assert.ok(Math.abs(tower.max.z - 100.06) < 0.01)
    const lead = site('santa-maria-della-salute').children.find(mesh => mesh.material.name === 'landmark-lead')
    const cap = new Box3().setFromObject(lead)
    assert.ok(Math.abs(cap.max.z - 33.35 - 71 * 0.347735) < 0.01)
  }
})

test('the old Campanile has four documented west belfry openings only in c. 1886', () => {
  const tower = era => landmarkDefinitions(era).find(({ id }) => id === 'campanile-di-san-marco')
  for (const overview of [false, true]) {
    const earlier = tower('c1863').build(overview)
    const corrected = tower('c1886').build(overview)
    function westFace(model, y, z) {
      return new Raycaster(new Vector3(-20, y, z), new Vector3(1, 0, 0))
        .intersectObject(model).some(({ point }) => point.x < -5)
    }
    for (const bay of [-4.125, -1.375, 1.375, 4.125]) {
      assert.equal(westFace(corrected, bay, 60), false)
      assert.equal(westFace(corrected, bay, 61.3), false)
      assert.equal(westFace(corrected, bay, 62.4), true)
    }
    assert.equal(westFace(earlier, -4.125, 62.4), false)
    for (const pier of [-2.75, 0, 2.75]) {
      assert.equal(westFace(corrected, pier, 59), true)
      assert.equal(westFace(earlier, pier, 59), false)
    }
    for (const model of [earlier, corrected]) {
      const east = new Raycaster(new Vector3(20, 1.85, 59), new Vector3(-1, 0, 0))
      assert.ok(east.intersectObject(model)[0].point.x > 5)
    }
    assert.deepEqual(new Box3().setFromObject(corrected), new Box3().setFromObject(earlier))
  }
})
