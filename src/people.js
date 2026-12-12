// The people at work of an edition, on the ground of its 3D scene: one instanced mesh for each kind of work, read from
// the placements and record scripts/people.mjs bakes into public/city/people/<edition>.json. A person is too small to
// read from afar, so they show only near the map's centre once the city is close. The switch in the map's tools hides
// or shows them (src/people-switch.js). Each instance carries its graded record for the reader.
import maplibregl from 'maplibre-gl'
import { Color, InstancedMesh, MathUtils, MeshStandardMaterial, Object3D } from 'three'
import { figureGeometry } from './figure-forms.js'
import { gradeColors } from './grade-colors.js'
import { personEvidence, personGrade, personPlacement } from './people-evidence.js'
import { hasPeople, onPeopleShown, peopleShown } from './people-switch.js'
import { releasePath } from './release-path.js'

const { MercatorCoordinate } = maplibregl

export { hasPeople, peopleEditionIds } from './people-switch.js'
// People show from this zoom, within this many metres of the map's centre: below it a person is under three pixels tall.
export const peopleMinZoom = 16.5
export const peopleReach = 600

/**
 * Stand the edition's people on its ground.
 * @param {Pick<import('maplibre-gl').Map, 'getCenter' | 'getZoom' | 'on' | 'off' | 'triggerRepaint'>} map
 * @param {import('three').Scene} scene
 * @param {string} eraId
 * @param {import('maplibre-gl').MercatorCoordinate} origin
 * @param {number} scale
 * @param {{grade?: string, ground?: (lngLat: number[]) => number, settlement?: boolean}} [options] The inspected
 *   attribute, which colours each person by its grade; the height of the ground at a point, by default the city's
 *   street level; and whether the conjectural settlement, and so the people of its plots and landings, is drawn.
 * @returns {() => void}
 */
export function attachPeople(map, scene, eraId, origin, scale, { grade, ground, settlement = true } = {}) {
  if (!hasPeople(eraId)) return () => {}
  let detached = false
  let remove = () => {}
  fetch(releasePath(`/city/people/${eraId}.json`))
    .then(response => response.ok ? response.json() : Promise.reject(new Error(response.statusText)))
    .then(baked => {
      if (!detached) remove = mountPeople(map, scene, baked, origin, scale, { grade, ground, settlement })
    })
    .catch(error => console.error('People for ' + eraId + ' did not load', error))
  return () => {
    detached = true
    remove()
  }
}

/**
 * @param {Pick<import('maplibre-gl').Map, 'getCenter' | 'getZoom' | 'on' | 'off' | 'triggerRepaint'>} map
 * @param {import('three').Scene} scene
 * @param {{record: any, people: any[][]}} baked
 * @param {import('maplibre-gl').MercatorCoordinate} origin
 * @param {number} scale
 * @param {{grade?: string, ground?: (lngLat: number[]) => number, settlement: boolean}} options
 */
export function mountPeople(map, scene, { record, people }, origin, scale, { grade, ground, settlement }) {
  const transform = new Object3D()
  const byActivity = new Map()
  for (const placement of people.map(personPlacement)) {
    // The people of the conjectural settlement's plots and landings go with it.
    if (!settlement && ['plots', 'landings'].includes(record.rules[placement.rule]?.anchors)) continue
    if (!byActivity.has(placement.activity)) byActivity.set(placement.activity, [])
    byActivity.get(placement.activity).push(placement)
  }
  const batches = []
  for (const [activity, placements] of byActivity) {
    const form = record.activities[activity].form
    const records = placements.map(placement => {
      const anchor = MercatorCoordinate.fromLngLat(placement.coordinate)
      const evidence = personEvidence(record, placement)
      return { x: anchor.x, y: anchor.y, anchor, placement, matrix: /** @type {import('three').Matrix4 | undefined} */ (undefined),
        evidence, colour: grade ? new Color(gradeColors[personGrade(evidence, grade)] ?? '#8a8a8a') : undefined }
    })
    const material = new MeshStandardMaterial({ vertexColors: !grade, roughness: 1, flatShading: true })
    const mesh = new InstancedMesh(figureGeometry(form), material, records.length)
    mesh.name = `people/${activity}`
    mesh.count = 0
    mesh.visible = false
    mesh.userData.people = []
    scene.add(mesh)
    batches.push({ mesh, records, visible: /** @type {typeof records} */ ([]) })
  }

  /** A person's matrix, made the first time they show: the relief's ground is costly to read, and most people of a
   * lagoon edition never come near the centre. @param {(typeof batches)[number]['records'][number]} item */
  function matrixOf(item) {
    if (!item.matrix) {
      const { anchor, placement } = item
      transform.position.set((anchor.x - origin.x) / scale, (origin.y - anchor.y) / scale, ground?.(placement.coordinate) ?? 0)
      // The figure faces along its model y axis; a bearing turns it clockwise from north.
      transform.rotation.z = MathUtils.degToRad(-placement.bearing)
      transform.scale.setScalar(anchor.meterInMercatorCoordinateUnits() / scale)
      transform.updateMatrix()
      item.matrix = transform.matrix.clone()
    }
    return item.matrix
  }

  let last = ''
  function update() {
    const zoom = map.getZoom()
    const center = map.getCenter()
    const near = peopleShown() && zoom >= peopleMinZoom
    const key = near ? `${center.lng.toFixed(6)},${center.lat.toFixed(6)}` : 'hidden'
    if (key === last) return
    last = key
    const anchor = MercatorCoordinate.fromLngLat(center)
    const reach = peopleReach * anchor.meterInMercatorCoordinateUnits()
    let changed = false
    for (const batch of batches) {
      const { mesh, records, visible } = batch
      const shown = near ? records.filter(({ x, y }) => (anchor.x - x) ** 2 + (anchor.y - y) ** 2 <= reach * reach) : []
      if (shown.length === visible.length && shown.every((item, i) => item === visible[i])) continue
      shown.forEach((item, i) => {
        mesh.setMatrixAt(i, matrixOf(item))
        if (item.colour) mesh.setColorAt(i, item.colour)
      })
      batch.visible = shown
      mesh.count = shown.length
      mesh.visible = shown.length > 0
      mesh.userData.people = shown.map(({ evidence }) => evidence)
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
      mesh.computeBoundingBox()
      mesh.computeBoundingSphere()
      changed = true
    }
    if (changed) map.triggerRepaint()
  }
  map.on('move', update)
  const unsubscribe = onPeopleShown(update)
  update()

  return () => {
    map.off('move', update)
    unsubscribe()
    for (const { mesh } of batches) {
      scene.remove(mesh)
      mesh.dispose()
      mesh.geometry.dispose()
      const material = /** @type {import('three').Material} */ (mesh.material)
      material.dispose()
    }
  }
}
