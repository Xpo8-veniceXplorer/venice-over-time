import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Color, Triangle, Vector3 } from 'three'
import { figureGeometry, figureReach, figureTriangles, workHands } from '../src/figure-forms.js'

const colours = { skin: '#b98463', hair: '#3a2b20', top: '#7d4b33', bottom: '#4c4a5a', prop: '#ffffff', load: '#000000' }
const grips = { offer: 0.26, lower: 0.25, gather: 0.16 }
const forms = [{ heightM: 1.55, dress: 'skirt' }, { heightM: 1.67, dress: 'hose', hat: true }]

test('the hoe narrows at the shaft and both palms stay on it through the stroke', () => {
  const form = { ...forms[1], pose: 'hoe', hoeWidthM: 0.12, colours }
  const geometry = figureGeometry(form, true)
  const { position, color } = geometry.attributes
  const [target] = geometry.morphAttributes.position
  assert.equal(figureReach(form), 1.25)
  for (const stroke of [0, 0.5, 1]) {
    const palms = [new Box3(), new Box3()]
    const edge = new Box3(), socket = new Box3(), shaft = new Box3()
    for (let i = 0; i < position.count; i++) {
      const p = new Vector3().fromBufferAttribute(position, i).lerp(new Vector3().fromBufferAttribute(target, i), stroke)
      const hex = new Color().fromBufferAttribute(color, i).getHexString()
      if (hex === '554e44') (p.z < stroke * 0.2 + 0.01 ? edge : socket).expandByPoint(p)
      if (hex === 'ffffff') shaft.expandByPoint(p)
      if (hex === 'b98463' && p.z < 1.16) palms[Number(p.z > 1)].expandByPoint(p)
    }
    const cutting = edge.getSize(new Vector3())
    assert.ok(Math.abs(edge.min.z - stroke * 0.2) < 1e-6 && Math.abs(cutting.x - 0.12) < 1e-6)
    assert.ok(cutting.y < socket.getSize(new Vector3()).y && cutting.x > socket.getSize(new Vector3()).x)
    assert.ok(shaft.intersectsBox(socket))
    const grip = palms[1].getCenter(new Vector3())
    assert.ok(shaft.containsPoint(grip))
    assert.ok(grip.lerp(socket.getCenter(new Vector3()), 0.22).distanceTo(palms[0].getCenter(new Vector3())) < 1e-6)
  }
})

test('the shared loads move between the palms at the intended pickup and release heights', () => {
  for (const [pose, start, end] of [
    ['offer', [0, 0.39, 1], [0, 0.69, 1]],
    ['lower', [0, 0.42, 0.9], [0, 0.56, 0.146]],
    ['gather', [0, 0.61, 0.11], [0, 0.39, 0.57]],
  ]) {
    const form = { ...forms[1], pose, colours }
    for (const motion of [-1, -0.5, 0, 0.5, 1]) {
      const expected = new Vector3().fromArray(start).lerp(new Vector3().fromArray(end), (motion + 1) / 2)
      assert.ok(expected.distanceTo(new Vector3(...workHands(form, motion))) < 1e-6, pose)
    }
  }
})

for (const pose of Object.keys(grips)) test(`${pose} keeps both hands on a separate load and both feet planted through the morph`, () => {
  for (const outfit of forms) {
    const form = { ...outfit, pose, colours }
    const geometry = figureGeometry(form, true)
    const rest = geometry.getAttribute('position')
    const [target] = geometry.morphAttributes.position
    const reach = figureReach(form)
    assert.equal(target.count, rest.count)
    const frozen = figureTriangles(form)
    assert.deepEqual(frozen, figureTriangles({ ...form, colours: { ...colours, prop: '#112233', load: '#445566' } }))
    const skin = new Color(colours.skin).toArray()
    const heights = []
    for (const motion of [-1, -0.5, 0, 0.5, 1]) {
      const { positions, colours: tones } = figureTriangles(form, motion)
      assert.equal(positions.length, rest.count * 3)
      assert.deepEqual(tones, frozen.colours)
      const vertices = []
      const palms = [new Box3(), new Box3()]
      const [, y, z] = workHands(form, motion)
      for (let i = 0; i < rest.count; i++) {
        const base = new Vector3().fromBufferAttribute(rest, i)
        const point = base.clone().lerp(new Vector3().fromBufferAttribute(target, i), motion)
        vertices.push(point)
        assert.ok(point.distanceTo(new Vector3().fromArray(positions, 3 * i)) < 1e-6)
        assert.ok(point.z >= 0 && Math.hypot(point.x, point.y) <= reach)
        if (base.z === 0) assert.deepEqual(point, base)
        // The only exposed skin below the face is the pair of hands.
        if (point.z < z + 0.1 && skin.every((c, j) => tones[3 * i + j] === c)) {
          palms[Number(point.x > 0)].expandByPoint(point)
        }
      }
      for (let i = 0; i < vertices.length; i += 3) {
        assert.ok(new Triangle(vertices[i], vertices[i + 1], vertices[i + 2]).getArea() > 1e-8)
      }
      const bounds = new Box3().setFromPoints(vertices)
      assert.equal(bounds.min.z, 0)
      heights.push(bounds.max.z)
      for (const [i, palm] of palms.entries()) {
        const contact = new Vector3((i ? 1 : -1) * grips[pose], y, z)
        assert.ok(palm.getCenter(new Vector3()).distanceTo(contact) < 1e-6)
      }
    }
    if (pose === 'lower') assert.ok(heights[0] > heights[2] && heights[2] > heights[4])
    if (pose === 'gather') assert.ok(heights[0] < heights[2] && heights[2] < heights[4])
    geometry.dispose()
  }
})
