import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Raycaster, Vector3 } from 'three'
import { earlyDucalLandmarks } from '../src/early-ducal.js'

const build = (era, id, overview) => earlyDucalLandmarks(era).find(item => item.id === id).build(overview)
const firstHit = (group, y, z) =>
  new Raycaster(new Vector3(-30, y, z), new Vector3(1, 0, 0)).intersectObject(group)[0]
const tone = (group, y, z) => firstHit(group, y, z)?.object.material.name

test('the brick west front has four doors in five blind arches, with the southern bay closed', () => {
  for (const era of ['c1120', 'c1160', 'c1200']) {
    for (const overview of [false, true]) {
      const front = build(era, 'ducal-basilica-west', overview)
      const at = era + (overview ? ' overview' : '')
      assert.deepEqual([-11.5, -4.7, 2, 8.7, 15.5].map(y => tone(front, y, 2)),
        ['landmark-brick', ...Array(4).fill('landmark-ink')], at)
      for (const y of [-11.5, -4.7, 2, 8.7, 15.5]) {
        // Brick closes each arch above its door, and the moulding stands in front of that face.
        const face = firstHit(front, y, 6.2)
        const edge = firstHit(front, y + (y === 2 ? 3.2 : 2.7), 2)
        assert.equal(face?.object.material.name, 'landmark-brick', at + ' ' + y)
        assert.equal(edge?.object.material.name, 'landmark-brick', at + ' ' + y)
        assert.ok(face.point.x - edge.point.x > .1, at + ' ' + y)
      }
      const { min, max } = new Box3().setFromObject(front)
      // Shallow relief on the narthex wall at x = -25.5, between its ends and below its terrace at 10 m.
      assert.ok(min.x > -25.8 && max.x < -24.8, at)
      assert.ok(min.y > -15.9 && max.y < 19.9 && min.z > 0 && max.z < 10, at)
    }
  }
})

test('the church has its own west door, which the narthex hides where one is drawn', () => {
  for (const era of ['c1100', 'c1120', 'c1160', 'c1200']) {
    for (const overview of [false, true]) {
      const church = build(era, 'ducal-basilica', overview)
      const door = firstHit(church, 2, 2)
      assert.equal(door?.object.material.name, 'landmark-ink', era)
      // In front of the church wall at x = -20 and behind the narthex wall.
      assert.ok(door.point.x < -20 && door.point.x > -20.5, era)
      assert.equal(tone(church, 2, 8), 'landmark-brick', era)
      assert.equal(firstHit(church, 2, 10), undefined, era)
    }
  }
})

test('the marble front of c. 1346 keeps its open portals and no brick bays', () => {
  for (const overview of [false, true]) {
    const front = build('c1346', 'ducal-basilica-west-marble', overview)
    assert.ok(!front.children.some(mesh => mesh.material.name === 'landmark-brick'))
    for (const y of [-11.5, -4.7, 2, 8.7, 15.5]) assert.equal(tone(front, y, 6.2), 'landmark-ink')
    assert.equal(firstHit(build('c1346', 'ducal-basilica', overview), 2, 2), undefined)
  }
})
