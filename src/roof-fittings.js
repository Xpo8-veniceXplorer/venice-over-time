import maplibregl from 'maplibre-gl'
import {
  BoxGeometry, InstancedMesh, LatheGeometry, MathUtils, MeshStandardMaterial, Object3D, Vector2,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const { LngLat, MercatorCoordinate } = maplibregl

/** @typedef {'chimney' | 'altana'} RoofFittingKind */
/**
 * @typedef {object} RoofFittingPlacement
 * @property {string} featureId - ID of the supporting roof's feature.
 * @property {RoofFittingKind} kind
 * @property {[number, number]} coordinate - Longitude and latitude of the fitting's centre.
 * @property {number} roofZ - Baked roof height in the scene's local units.
 * @property {number} width - Width in metres along the bearing.
 * @property {number} depth - Depth in metres across the bearing.
 * @property {number} height - Height in metres above the roof reference point.
 * @property {number} bearing - Degrees clockwise from north along the width axis.
 * @property {readonly string[]} editions - Edition IDs directly supported by evidence.
 */

export const roofFittingsMinZoom = 16.5
export const roofFittingsMaxDistance = 350

/** @type {readonly RoofFittingPlacement[]} */
export const rialtoRoofFittings = [
  // Palazzo dei Dieci Savi, canal slope nearest the bridge. Gerda Arendt and
  // kallerna show the flared stack in their 2024 photographs. Its horizontal
  // position is registered against the AGEA 2012 aerial and the city wall tile.
  { featureId: 'osm-20223010-54bfc881731a438c', kind: 'chimney', coordinate: [12.3355716, 45.4382119],
    roofZ: 15.833, width: 1.15, depth: 0.96, height: 2.6, bearing: 46, editions: ['today'] },
]

function chimneyGeometry() {
  // The Dieci Savi fumaioli have square shafts and flared caps.
  const profile = [
    [0, -0.12], [0.25, -0.12], [0.25, 0.62], [0.48, 0.94],
    [0.5, 0.94], [0.5, 1], [0.39, 1], [0.35, 0.92], [0.15, 0.63], [0, 0.63],
  ]
  return new LatheGeometry(profile.map(([radius, z]) => new Vector2(radius * Math.SQRT2, z)), 4, Math.PI / 4)
    .rotateX(Math.PI / 2)
}

function altanaGeometry() {
  const parts = []
  function box(x, y, z, width, depth, height) {
    parts.push(new BoxGeometry(width, depth, height).translate(x, y, z))
  }
  box(0, 0, 0.52, 1, 1, 0.08)
  for (const x of [-0.46, 0.46]) {
    for (const y of [-0.46, 0.46]) box(x, y, 0.28, 0.05, 0.05, 1.44)
  }
  for (const edge of [-0.46, 0.46]) {
    for (const z of [0.75, 0.96]) {
      box(0, edge, z, 0.92, 0.035, 0.04)
      box(edge, 0, z, 0.035, 0.92, 0.04)
    }
  }
  const geometry = mergeGeometries(parts)
  for (const part of parts) part.dispose()
  return geometry
}

const fittings = {
  chimney: { geometry: chimneyGeometry, color: '#945841' },
  altana: { geometry: altanaGeometry, color: '#634634' },
}

/**
 * Mount individually documented fittings for one edition, within walking distance of the map centre.
 * @param {Pick<import('maplibre-gl').Map, 'getCenter' | 'getZoom' | 'on' | 'off' | 'triggerRepaint'>} map
 * @param {import('three').Scene} scene
 * @param {string} eraId
 * @param {import('maplibre-gl').MercatorCoordinate} origin
 * @param {number} scale
 * @param {readonly RoofFittingPlacement[]} placements
 * @returns {() => void}
 */
export function attachRoofFittings(map, scene, eraId, origin, scale, placements) {
  const editionPlacements = placements.filter(({ editions }) => editions.includes(eraId))
  if (!editionPlacements.length) return () => {}

  const transform = new Object3D()
  const batches = []
  for (const kind of /** @type {RoofFittingKind[]} */ (Object.keys(fittings))) {
    const records = editionPlacements.filter(placement => placement.kind === kind).map(placement => {
      const { featureId, coordinate, roofZ, width, depth, height, bearing } = placement
      const position = LngLat.convert(coordinate)
      const anchor = MercatorCoordinate.fromLngLat(position)
      const ratio = anchor.meterInMercatorCoordinateUnits() / scale
      transform.position.set((anchor.x - origin.x) / scale, (origin.y - anchor.y) / scale, roofZ)
      transform.rotation.z = MathUtils.degToRad(90 - bearing)
      transform.scale.set(width * ratio, depth * ratio, height * ratio)
      transform.updateMatrix()
      return { featureId, position, matrix: transform.matrix.clone() }
    })
    if (!records.length) continue

    const { geometry, color } = fittings[kind]
    const mesh = new InstancedMesh(geometry(), new MeshStandardMaterial({ color, roughness: 1, flatShading: true }), records.length)
    mesh.name = `roof-fittings/${kind}`
    mesh.count = 0
    mesh.visible = false
    mesh.userData.featureIds = []
    scene.add(mesh)
    /** @type {typeof records} */
    const visible = []
    batches.push({ mesh, records, visible })
  }

  function update() {
    const center = map.getZoom() >= roofFittingsMinZoom ? map.getCenter() : null
    let changed = false
    for (const batch of batches) {
      const { mesh, records, visible } = batch
      const nearby = center ? records.filter(record => center.distanceTo(record.position) <= roofFittingsMaxDistance) : []
      if (nearby.length === visible.length && nearby.every((record, index) => record === visible[index])) continue
      nearby.forEach(({ matrix }, index) => mesh.setMatrixAt(index, matrix))
      batch.visible = nearby
      mesh.count = nearby.length
      mesh.visible = nearby.length > 0
      mesh.userData.featureIds = nearby.map(({ featureId }) => featureId)
      mesh.instanceMatrix.needsUpdate = true
      mesh.computeBoundingBox()
      mesh.computeBoundingSphere()
      changed = true
    }
    if (changed) map.triggerRepaint()
  }

  map.on('move', update)
  update()

  let detached = false
  return () => {
    if (detached) return
    detached = true
    map.off('move', update)
    for (const { mesh } of batches) {
      scene.remove(mesh)
      mesh.dispose()
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
    map.triggerRepaint()
  }
}
