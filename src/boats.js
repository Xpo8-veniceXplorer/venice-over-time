// The edition's boats on the water of the 3D city: one instanced mesh for each vessel type, read from the placements
// scripts/boats.mjs bakes into public/city/boats/<edition>.json. Large vessels show from afar; small boats only near the
// map centre once the city is close enough for them to read. Each instance carries its graded record for the reader.
import maplibregl from 'maplibre-gl'
import { Color, InstancedMesh, MathUtils, MeshStandardMaterial, Object3D } from 'three'
import { boatGeometry } from './boat-forms.js'
import { boatEvidence, boatGrade, boatPlacement } from './boat-evidence.js'
import { boatRecords } from './boat-records.js'
import { gradeColors } from './grade-colors.js'
import { quayDepth } from './ground-relief.js'
import { releasePath } from './release-path.js'

const { MercatorCoordinate } = maplibregl

// Vessels this long read from the whole city; smaller boats only within `smallBoatsReach` of the centre, from
// `smallBoatsMinZoom`, as a gondola is under a pixel wide below it.
export const largeBoatM = 20
export const smallBoatsMinZoom = 15.5
export const smallBoatsReach = 700

/** Whether an edition has boats to draw. @param {string} eraId */
export const hasBoats = eraId => Boolean(boatRecords[eraId])

/**
 * Float the edition's boats at the water's level, below the quays.
 * @param {Pick<import('maplibre-gl').Map, 'getCenter' | 'getZoom' | 'on' | 'off' | 'triggerRepaint'>} map
 * @param {import('three').Scene} scene
 * @param {string} eraId
 * @param {import('maplibre-gl').MercatorCoordinate} origin
 * @param {number} scale
 * @param {{grade?: string, rows?: any[][], waterZ?: number}} [options] The inspected attribute, which colours each boat
 *   by its grade; the placements when they are already loaded; and the water's height in the scene, by default the
 *   foot of the city's quay walls.
 * @returns {() => void}
 */
export function attachBoats(map, scene, eraId, origin, scale, { grade, rows, waterZ = -quayDepth } = {}) {
  const record = boatRecords[eraId]
  if (!record) return () => {}
  let detached = false
  let remove = () => {}
  const mount = (/** @type {any[][]} */ placements) => {
    if (!detached) remove = mountBoats(map, scene, eraId, origin, scale, placements, grade, waterZ)
  }
  if (rows) mount(rows)
  else {
    fetch(releasePath(`/city/boats/${eraId}.json`)).then(response => response.ok ? response.json() : Promise.reject(new Error(response.statusText)))
      .then(({ boats }) => mount(boats)).catch(error => console.error('Boats for ' + eraId + ' did not load', error))
  }
  return () => {
    detached = true
    remove()
  }
}

function mountBoats(map, scene, eraId, origin, scale, rows, grade, waterZ) {
  const record = boatRecords[eraId]
  const transform = new Object3D()
  const batches = []
  const byType = new Map()
  for (const placement of rows.map(boatPlacement)) {
    if (!byType.has(placement.type)) byType.set(placement.type, [])
    byType.get(placement.type).push(placement)
  }
  for (const [type, placements] of byType) {
    const form = record.types[type].form
    const records = placements.map(placement => {
      const anchor = MercatorCoordinate.fromLngLat(placement.coordinate)
      const ratio = anchor.meterInMercatorCoordinateUnits() / scale
      transform.position.set((anchor.x - origin.x) / scale, (origin.y - anchor.y) / scale, waterZ)
      transform.rotation.z = MathUtils.degToRad(90 - placement.bearing)
      transform.scale.setScalar(ratio)
      transform.updateMatrix()
      const evidence = boatEvidence(eraId, placement)
      return { x: anchor.x, y: anchor.y, matrix: transform.matrix.clone(), evidence,
        colour: grade ? new Color(gradeColors[boatGrade(evidence, grade)] ?? '#8a8a8a') : undefined }
    })
    const material = new MeshStandardMaterial({ vertexColors: !grade, roughness: 1, flatShading: true })
    const mesh = new InstancedMesh(boatGeometry(form), material, records.length)
    mesh.name = `boats/${type}`
    mesh.count = 0
    mesh.visible = false
    mesh.userData.boats = []
    scene.add(mesh)
    batches.push({ mesh, records, visible: [], large: form.lengthM >= largeBoatM })
  }

  let last = ''
  function update() {
    const zoom = map.getZoom()
    const center = map.getCenter()
    const near = zoom >= smallBoatsMinZoom
    const key = near ? `${center.lng.toFixed(6)},${center.lat.toFixed(6)}` : 'far'
    if (key === last) return
    last = key
    const anchor = MercatorCoordinate.fromLngLat(center)
    const reach = smallBoatsReach * anchor.meterInMercatorCoordinateUnits()
    let changed = false
    for (const batch of batches) {
      const { mesh, records, visible, large } = batch
      const shown = large ? records : near ? records.filter(({ x, y }) => (anchor.x - x) ** 2 + (anchor.y - y) ** 2 <= reach * reach) : []
      if (shown.length === visible.length && shown.every((item, i) => item === visible[i])) continue
      shown.forEach(({ matrix, colour }, i) => {
        mesh.setMatrixAt(i, matrix)
        if (colour) mesh.setColorAt(i, colour)
      })
      batch.visible = shown
      mesh.count = shown.length
      mesh.visible = shown.length > 0
      mesh.userData.boats = shown.map(({ evidence }) => evidence)
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
      mesh.computeBoundingBox()
      mesh.computeBoundingSphere()
      changed = true
    }
    if (changed) map.triggerRepaint()
  }
  map.on('move', update)
  update()

  return () => {
    map.off('move', update)
    for (const { mesh } of batches) {
      scene.remove(mesh)
      mesh.dispose()
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  }
}
