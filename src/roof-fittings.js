import maplibregl from 'maplibre-gl'
import {
  BoxGeometry, InstancedMesh, LatheGeometry, MathUtils, MeshStandardMaterial, Object3D, Vector2,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { dieciSaviChimney } from './dieci-savi-chimney.js'
import { evidenceEditionIds } from './city-evidence.js'
import { ordinaryRoofFitting, roofHeightSampler } from './roof-fitting-placement.js'
import { roofFittingEvidence, carpaccioChimneys } from './roof-fitting-evidence.js'
import { appearanceFor } from './period-materials.js'
import { monumentIds, withoutIds } from './san-marco-models.js'

const { LngLat, MercatorCoordinate } = maplibregl

/** @typedef {'chimney' | 'altana'} RoofFittingKind */
/**
 * @typedef {object} RoofFittingPlacement
 * @property {string} featureId - ID of the supporting roof's feature.
 * @property {RoofFittingKind} kind
 * @property {import('./roof-fitting-placement.js').FittingForm} [form]
 * @property {string} [recordId]
 * @property {[number, number]} coordinate - Longitude and latitude of the fitting's centre.
 * @property {number} roofZ - Baked roof height in the scene's local units.
 * @property {number} width - Width in metres along the bearing.
 * @property {number} depth - Depth in metres across the bearing.
 * @property {number} height - Height in metres above the roof reference point.
 * @property {number} bearing - Degrees clockwise from north along the width axis.
 * @property {readonly string[]} editions - Edition IDs directly supported by evidence.
 */

export const roofFittingsMinZoom = 16.5
export const roofFittingsMaxDistance = 280

/** @type {readonly RoofFittingPlacement[]} */
export const rialtoRoofFittings = [dieciSaviChimney]

/** @param {number[][]} profile @param {number} sides */
function stack(profile, sides) {
  const square = sides === 4
  return new LatheGeometry(profile.map(([radius, z]) => new Vector2(radius * (square ? Math.SQRT2 : 1), z)),
    sides, square ? Math.PI / 4 : 0).rotateX(Math.PI / 2)
}

function chimneyGeometry() {
  return stack([[0, -0.24], [0.25, -0.24], [0.25, 0.62], [0.48, 0.94], [0.5, 0.94], [0.5, 1],
    [0.39, 1], [0.35, 0.92], [0.15, 0.63], [0, 0.63]], 4)
}

function funnelGeometry() {
  return stack([[0, -0.24], [0.16, -0.24], [0.16, 0.57], [0.21, 0.64], [0.48, 0.96],
    [0.5, 0.96], [0.5, 1], [0.42, 1], [0.14, 0.59], [0, 0.59]], 8)
}

function shortStackGeometry() {
  return stack([[0, -0.24], [0.34, -0.24], [0.34, 0.82], [0.5, 0.88], [0.5, 1],
    [0.30, 1], [0.23, 0.80], [0, 0.80]], 4)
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
  funnel: { geometry: funnelGeometry, color: '#b08a6e' },
  'short-stack': { geometry: shortStackGeometry, color: '#976147' },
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
  for (const key of /** @type {(keyof typeof fittings)[]} */ (Object.keys(fittings))) {
    const records = editionPlacements.filter(({ form, kind }) =>
      (form === 'funnel' || form === 'short-stack' ? form : kind) === key).map(placement => {
      const { featureId, coordinate, roofZ, width, depth, height, bearing } = placement
      const position = LngLat.convert(coordinate)
      const anchor = MercatorCoordinate.fromLngLat(position)
      const ratio = anchor.meterInMercatorCoordinateUnits() / scale
      transform.position.set((anchor.x - origin.x) / scale, (origin.y - anchor.y) / scale, roofZ)
      transform.rotation.z = MathUtils.degToRad(90 - bearing)
      transform.scale.set(width * ratio, depth * ratio, height * ratio)
      transform.updateMatrix()
      return { featureId, x: anchor.x, y: anchor.y, matrix: transform.matrix.clone(), placement }
    })
    if (!records.length) continue

    const { geometry, color } = fittings[key]
    const mesh = new InstancedMesh(geometry(), new MeshStandardMaterial({ color, roughness: 1, flatShading: true }), records.length)
    mesh.name = `roof-fittings/${key}`
    mesh.count = 0
    mesh.visible = false
    mesh.userData.featureIds = []
    mesh.userData.roofFittings = []
    scene.add(mesh)
    /** @type {typeof records} */
    const visible = []
    batches.push({ mesh, records, visible })
  }

  let lastCenter
  function update() {
    const center = map.getZoom() >= roofFittingsMinZoom ? map.getCenter() : null
    if (lastCenter === center || (center && lastCenter &&
        Math.abs(lastCenter.lng - center.lng) < 1e-8 && Math.abs(lastCenter.lat - center.lat) < 1e-8)) return
    lastCenter = center
    const anchor = center && MercatorCoordinate.fromLngLat(center)
    const distance = anchor ? roofFittingsMaxDistance * anchor.meterInMercatorCoordinateUnits() : 0
    const radiusSquared = distance * distance
    let changed = false
    for (const batch of batches) {
      const { mesh, records, visible } = batch
      const nearby = anchor ? records.filter(record =>
        (anchor.x - record.x) ** 2 + (anchor.y - record.y) ** 2 <= radiusSquared) : []
      if (nearby.length === visible.length && nearby.every((record, index) => record === visible[index])) continue
      nearby.forEach(({ matrix }, index) => mesh.setMatrixAt(index, matrix))
      batch.visible = nearby
      mesh.count = nearby.length
      mesh.visible = nearby.length > 0
      mesh.userData.featureIds = nearby.map(({ featureId }) => featureId)
      mesh.userData.roofFittings = nearby.map(({ placement }) => roofFittingEvidence(eraId, placement))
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
  }
}

/**
 * Use the already mounted roofs and canonical wall source. Wait for completed
 * map movement and source changes so rotating the same view reuses its batches.
 * @param {import('maplibre-gl').Map} map
 * @param {import('three').Scene} scene
 * @param {string} eraId
 * @param {import('maplibre-gl').MercatorCoordinate} origin
 * @param {number} scale
 */
export function attachCityRoofFittings(map, scene, eraId, origin, scale) {
  const edition = evidenceEditionIds.indexOf(eraId)
  const defaultFacade = appearanceFor(eraId).facade.value
  const painted = eraId === '1500' ? carpaccioChimneys : []
  const documented = rialtoRoofFittings.filter(({ editions }) => editions.includes(eraId))
  const reserved = new Set([...painted, ...documented].map(({ featureId }) => featureId))
  const samplers = new WeakMap()
  /** @type {import('three').Mesh[]} */
  let meshes = []
  let dispose = attachRoofFittings(map, scene, eraId, origin, scale, documented)
  let signature = ''
  let previousCenter
  let dirty = true
  const margin = 55

  function refresh() {
    if (map.getZoom() < roofFittingsMinZoom || !meshes.length || !map.getSource('buildings')) return
    const center = map.getCenter()
    if (!dirty && previousCenter.distanceTo(center) < margin) return
    previousCenter = center
    dirty = false
    const sample = (x, y) => {
      let z = -Infinity
      for (const mesh of meshes) {
        const { x: dx, y: dy } = mesh.parent.position
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
        const { min, max } = mesh.geometry.boundingBox
        const ratio = mesh.parent.scale.x
        if (x < min.x * ratio + dx || x > max.x * ratio + dx ||
            y < min.y * ratio + dy || y > max.y * ratio + dy) continue
        if (!samplers.has(mesh)) samplers.set(mesh, roofHeightSampler(mesh))
        z = Math.max(z, samplers.get(mesh)(x, y) ?? -Infinity)
      }
      return Number.isFinite(z) ? z : undefined
    }
    const featured = painted.flatMap(record => {
      const anchor = MercatorCoordinate.fromLngLat(record.coordinate)
      const roofZ = sample((anchor.x - origin.x) / scale, (origin.y - anchor.y) / scale)
      return roofZ === undefined ? [] : [{ ...record, roofZ }]
    })
    const range = roofFittingsMaxDistance + margin
    const longitude = range / 77000
    const latitude = range / 111000
    // Filter by the wall's anchor before MapLibre materializes source features.
    const features = map.querySourceFeatures('buildings', { sourceLayer: 'buildings', filter: ['all',
      ['==', ['get', 'tier'], 'wall'], ['==', ['get', 'base'], 0],
      ['<=', ['get', 'first'], edition], ['>=', ['get', 'last'], edition],
      ['>=', ['get', 'building_lon'], center.lng - longitude], ['<=', ['get', 'building_lon'], center.lng + longitude],
      ['>=', ['get', 'building_lat'], center.lat - latitude], ['<=', ['get', 'building_lat'], center.lat + latitude],
      withoutIds(monumentIds),
    ] })
    const ordinary = new Map()
    for (const wall of features) {
      const id = wall.properties.building_id
      if (ordinary.has(id)) continue
      const placement = ordinaryRoofFitting(wall, eraId, origin, scale, sample, reserved, defaultFacade)
      if (placement) ordinary.set(id, placement)
    }
    const placements = [...documented, ...featured, ...[...ordinary.values()]
      .sort((a, b) => a.featureId.localeCompare(b.featureId))]
    const next = placements.map(({ featureId, recordId, form, roofZ }) => [recordId ?? featureId, form, roofZ].join('/')).join(',')
    if (next === signature) return
    signature = next
    dispose()
    dispose = attachRoofFittings(map, scene, eraId, origin, scale, placements)
  }

  /** @param {import('maplibre-gl').MapSourceDataEvent} event */
  function sourceData(event) {
    if (event.sourceId === 'buildings' && event.sourceDataType === 'content') dirty = true
  }
  map.on('idle', refresh)
  map.on('sourcedata', sourceData)
  return {
    /** @param {import('three').Mesh[]} roofs */
    setRoofs(roofs) {
      if (roofs.length === meshes.length && roofs.every((roof, i) => roof === meshes[i])) return
      meshes = roofs
      dirty = true
    },
    remove() {
      map.off('idle', refresh)
      map.off('sourcedata', sourceData)
      dispose()
    },
  }
}
