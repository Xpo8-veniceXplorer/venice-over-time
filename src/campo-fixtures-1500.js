// Meshes for the wellheads and the flagstaff of the 1500 edition, of c. 1600 and the wellheads later editions keep
// (src/campo-fixture-evidence.js), standing on the ground of their campo. Each part is one instanced mesh whose instances name their records for picking.
import maplibregl from 'maplibre-gl'
import { BoxGeometry, CylinderGeometry, InstancedMesh, LatheGeometry, MeshStandardMaterial, Object3D, Vector2 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { campoFixtureEvidence, campoFixtureForms, campoFixturesFor } from './campo-fixture-evidence.js'

const { MercatorCoordinate } = maplibregl
const { wellhead, flagstaff } = campoFixtureForms

/** A square solid of revolution about the vertical axis, from [half width, height] pairs in metres. */
function squareLathe(/** @type {number[][]} */ profile) {
  return new LatheGeometry(profile.map(([half, z]) => new Vector2(half * Math.SQRT2, z)), 4, Math.PI / 4).rotateX(Math.PI / 2)
}

/** An Istrian stone wellhead in the Gothic capital form, its mouth open, on one square step. */
export function wellheadGeometry() {
  const [stepWidth, stepHeight] = wellhead.step
  const [width, height] = wellhead.vera
  const [half, top] = [width / 2, stepHeight + height]
  const step = new BoxGeometry(stepWidth, stepWidth, stepHeight).translate(0, 0, stepHeight / 2)
  const vera = squareLathe([[0, stepHeight], [half * 0.82, stepHeight], [half * 0.82, stepHeight + 0.12],
    [half * 0.72, stepHeight + 0.2], [half * 0.76, top - 0.3], [half, top - 0.1], [half, top],
    [half * 0.7, top], [half * 0.7, top - 0.25], [0, top - 0.25]])
  const geometry = mergeGeometries([step, vera])
  step.dispose()
  vera.dispose()
  return geometry
}

/** The stone pedestal of the flagstaff. */
export function pedestalGeometry() {
  const [width, height] = flagstaff.pedestal
  const half = width / 2
  return squareLathe([[0, 0], [half, 0], [half, 0.25], [half * 0.85, 0.35], [half * 0.7, height - 0.3],
    [half * 0.85, height - 0.2], [half * 0.85, height], [0, height]])
}

/** The timber mast, tapering from the pedestal's top to the height the print shows. */
export function mastGeometry() {
  const [diameter, top] = flagstaff.mast
  const base = flagstaff.pedestal[1]
  return new CylinderGeometry(diameter * 0.35, diameter / 2, top - base, 10).rotateX(Math.PI / 2)
    .translate(0, 0, (base + top) / 2)
}

const parts = [
  { name: 'wellhead', kind: 'wellhead', geometry: wellheadGeometry, color: '#e4ded2' },
  { name: 'pedestal', kind: 'flagstaff', geometry: pedestalGeometry, color: '#e4ded2' },
  { name: 'mast', kind: 'flagstaff', geometry: mastGeometry, color: '#7d5f43' },
]

/**
 * Stand the edition's wellheads and flagstaff on the ground (z 0) of the scene. Other editions get nothing.
 * @param {import('three').Scene} scene
 * @param {string} eraId
 * @param {import('maplibre-gl').MercatorCoordinate} origin
 * @param {number} scale
 * @returns {() => void}
 */
export function attachCampoFixtures(scene, eraId, origin, scale) {
  const drawn = campoFixturesFor(eraId)
  if (!drawn.length) return () => {}
  const transform = new Object3D()
  const meshes = parts.filter(({ kind }) => drawn.some(fixture => fixture.kind === kind)).map(({ name, kind, geometry, color }) => {
    const fixtures = drawn.filter(fixture => fixture.kind === kind)
    const mesh = new InstancedMesh(geometry(), new MeshStandardMaterial({ color, roughness: 1, flatShading: true }), fixtures.length)
    mesh.name = `campo-fixtures/${name}`
    fixtures.forEach(({ coordinate }, index) => {
      const anchor = MercatorCoordinate.fromLngLat(/** @type {[number, number]} */ (coordinate))
      const ratio = anchor.meterInMercatorCoordinateUnits() / scale
      transform.position.set((anchor.x - origin.x) / scale, (origin.y - anchor.y) / scale, 0)
      transform.scale.setScalar(ratio)
      transform.updateMatrix()
      mesh.setMatrixAt(index, transform.matrix)
    })
    mesh.userData.campoFixtures = fixtures.map(fixture => campoFixtureEvidence(fixture, eraId))
    mesh.computeBoundingSphere()
    scene.add(mesh)
    return mesh
  })
  return () => {
    for (const mesh of meshes) {
      scene.remove(mesh)
      mesh.dispose()
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  }
}
