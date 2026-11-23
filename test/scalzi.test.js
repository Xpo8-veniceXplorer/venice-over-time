import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Raycaster, Vector3 } from 'three'
import { scalziDefinition, scalziId } from '../src/landmark-scalzi.js'

const ray = (model, x, y, z, dx, dy, dz) =>
  new Raycaster(new Vector3(x, y, z), new Vector3(dx, dy, dz)).intersectObject(model)
const top = (model, x, y = 0) => ray(model, x, y, 12, 0, 0, -1)[0]?.point.z
const vertices = model => model.children.reduce((sum, mesh) => sum + mesh.geometry.attributes.position.count, 0)

test('Scalzi enters the atlas in iron and later shifts east to the stone alignment', () => {
  for (const year of [1500, 1729, 1846]) assert.equal(scalziDefinition(year), undefined)
  for (const year of [1863, 1886, 1913]) {
    const definition = scalziDefinition(year)
    assert.equal(definition.id, scalziId)
    assert.match(definition.build().name, /1858 iron/)
    assert.deepEqual(definition.coordinate, scalziDefinition(1858).coordinate)
  }
  for (const year of [1997, 2026]) {
    const definition = scalziDefinition(year)
    assert.equal(definition.id, scalziId)
    assert.match(definition.build().name, /1934 stone/)
    assert.deepEqual(definition.coordinate, scalziDefinition(1934).coordinate)
  }
  assert.ok(scalziDefinition(1913).coordinate[0] < scalziDefinition(1997).coordinate[0])
  assert.equal(scalziDefinition(1857), undefined)
  assert.match(scalziDefinition(1858).build().name, /iron/)
  assert.match(scalziDefinition(1933).build().name, /iron/)
  assert.match(scalziDefinition(1934).build().name, /stone/)
})

test('both iron levels preserve the low flat deck, bank stairs and open waterway', () => {
  const { build } = scalziDefinition(1858)
  const detail = build(false)
  const overview = build(true)
  assert.ok(vertices(overview) < vertices(detail) / 2)
  for (const model of [detail, overview]) {
    assert.equal(ray(model, 0, -22, 3.85, 0, 1, 0).length, 0)
    for (const x of [-19, 0, 19]) assert.ok(Math.abs(top(model, x) - 4.45) < 0.01)
    for (const x of [-25.9, 27.9]) {
      assert.ok(top(model, x, -9.75) > 0.12 && top(model, x, -9.75) < 0.55)
    }
    const bounds = new Box3().setFromObject(model)
    assert.ok([...bounds.min, ...bounds.max].every(Number.isFinite))
    assert.ok(bounds.max.z > 6)
  }
})

test('both stone levels preserve the arch clearance, stepped deck and flared landings', () => {
  const { build } = scalziDefinition(1934)
  const detail = build(false)
  const overview = build(true)
  assert.ok(vertices(overview) < vertices(detail) / 5)
  for (const model of [detail, overview]) {
    const bounds = new Box3().setFromObject(model)
    assert.ok([...bounds.min, ...bounds.max].every(Number.isFinite))
    assert.ok(bounds.min.x < -27.9 && bounds.max.x >= 28)
    assert.ok(bounds.min.y < -6 && bounds.max.y > 6)
    assert.equal(ray(model, 0, -12, 6.1, 0, 1, 0).length, 0)
    assert.ok(ray(model, 0, -12, 6.3, 0, 1, 0).length > 0)
    assert.equal(ray(model, -18.9, -12, 0.16, 0, 1, 0).length, 0)
    assert.ok(ray(model, -19.6, -12, 0.16, 0, 1, 0).length > 0)
    assert.ok(Math.abs(top(model, 0) - 7.05) < 0.01)
    assert.ok(top(model, -27.8) < 0.7 && top(model, 27.9) < 0.7)
    for (const x of [-26, 26]) assert.ok(top(model, x, 6.02) > 0.3)
  }
  assert.ok(Math.abs(top(detail, -4.4) - top(detail, -4.45)) < 0.001)
  assert.ok(top(detail, -4.4) - top(detail, -4.7) > 0.18)
})
