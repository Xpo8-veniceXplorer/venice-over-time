// The side rudders of the conjectural ships, c. 700 to c. 1160 (src/early-boats.js).
import assert from 'node:assert/strict'
import test from 'node:test'
import { rigTriangles, steeringTriangles } from '../src/early-boats.js'
import { hullOutline } from '../src/early-settlement-water.js'

const pointsOf = values => Array.from({ length: values.length / 3 }, (_, i) => values.slice(i * 3, i * 3 + 3))
const ships = [
  { name: 'merchant ship', halfLength: 7.5, halfWidth: 2.5, freeboard: 1.3, mast: 10.5 },
  { name: 'coaster', halfLength: 5.5, halfWidth: 1.8, freeboard: 1, mast: 8 },
]

for (const { name, halfLength, halfWidth, freeboard, mast } of ships) {
  test(`${name}: a rudder on each quarter, outside the hull, down to the water and clear of the rig`, () => {
    for (let degrees = 0; degrees < 360; degrees += 45) {
      const [ux, uy] = [Math.cos(degrees * Math.PI / 180), Math.sin(degrees * Math.PI / 180)]
      const outline = hullOutline({ centre: [30, -20], u: [ux, uy], halfLength, halfWidth, fullBow: true })
      // Metres along the keel, to port and up.
      const local = values => pointsOf(values).map(([x, y, z]) => [(x - 30) * ux + (y + 20) * uy, (y + 20) * ux - (x - 30) * uy, z])
      // The full beam runs from 0.4 of the way to the stern to half the way to the bow.
      const corners = local(outline.flatMap(([x, y]) => [x, y, 0]))
      for (const [i, share] of [1, 0.5, -0.4, -1, -0.4, 0.5].entries()) {
        assert.ok(Math.abs(corners[i][0] - share * halfLength) < 1e-9, `${degrees}°: corner ${i}`)
      }
      const steering = local(steeringTriangles(outline, freeboard))
      const [port, starboard] = [steering.slice(0, steering.length / 2), steering.slice(steering.length / 2)]
      assert.ok(port.every(([, across]) => across > 0) && starboard.every(([, across]) => across < 0), `${degrees}°`)
      for (const [along, across, z] of steering) {
        assert.ok(along > -halfLength && along < -0.5 * halfLength, `${degrees}°: on the quarter, none on the sternpost`)
        assert.ok(Math.abs(across) < halfWidth, `${degrees}°: within the beam`)
        // The gunwale narrows evenly from the full beam, 0.4 of the half-length aft, to the stern.
        if (z <= freeboard) assert.ok(Math.abs(across) > halfWidth * (along + halfLength) / (0.6 * halfLength), `${degrees}°: outside the planks`)
      }
      assert.ok(Math.abs(Math.min(...port.map(([, , z]) => z))) < 1e-9, `${degrees}°: the blade meets the water`)
      const rig = local(rigTriangles(outline, freeboard, mast))
      const [pole, yard] = [rig.slice(0, rig.length / 2), rig.slice(rig.length / 2)]
      assert.ok(Math.max(...steering.map(([along]) => along)) < Math.min(...pole.map(([along]) => along)), `${degrees}°: aft of the mast`)
      assert.ok(Math.max(...steering.map(([, , z]) => z)) < Math.min(...yard.map(([, , z]) => z)), `${degrees}°: below the yard`)
      pointsOf(steeringTriangles(outline, freeboard, 2)).forEach(([, , z], i) => assert.ok(Math.abs(z - steering[i][2] - 2) < 1e-9))
    }
  })
}
