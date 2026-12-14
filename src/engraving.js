import maplibregl from 'maplibre-gl'
import { botera1500Appearance } from './city-evidence.js'
import * as THREE from 'three'
import { benvenuti1913 } from './benvenuti-1913.js'
import { alaNapoleonicaId, alaNapoleonicaStoneSwatch } from './ala-napoleonica-1913.js'
import { castello5136Frontage } from './castello-5136-1846-frontage.js'
import { gradeColors } from './grade-colors.js'
import { planarShadow, shadowFade, shadowMaterial, shadowOpacity } from './ground-relief.js'
import { keyLight } from './key-light.js'
import { formentiSouthWallId, parcel2091WallId } from './domestic-facades.js'
import { fraternaFrontage } from './fraterna-1913-frontage.js'
import { gradenigo1997 } from './gradenigo-1997-evidence.js'
import { fregnanCourtyard, fregnanWallId } from './giudecca-domestic-facades.js'
import { giudeccaEarlyFrontage } from './giudecca-early-frontages.js'
import { grandCanalMouthSurfaceColour } from './grand-canal-mouth.js'
import { mendicantiFrontage } from './mendicanti-1913-frontage.js'
import { mosto1913 } from './mosto-1913-frontage.js'
import { condulmer1997 } from './ordinary-review.js'
import { appearanceFieldsFor, appearanceFor, periodMaterials } from './period-materials.js'
import { dolfin1913 } from './rialto-right-bank-1913.js'
import { ghettoNuovoFrontage } from './ghetto-nuovo-frontage.js'
import { grana1913Frontage } from './grana-1913-frontage.js'
import { isRialtoTodayWall, rialtoTodayFrontage } from './rialto-today-frontage.js'
import { isRamoQuintoTodayWall, ramoQuintoTodayFrontage } from './ramo-quinto-today-frontage.js'
import { pontePiccoloFrontage } from './ponte-piccolo-frontage.js'
import { santElenaFrontage } from './sant-elena-frontage.js'
import { campo1501Frontage } from './santa-croce-campo-frontage.js'
import { santaCroceFrontage } from './santa-croce-c1729-frontage.js'
import { hasSanLucaFrontage, sanLucaFrontage } from './san-luca-frontage.js'
import { marketRoof1997 } from './san-polo-market-1997.js'

/** The evidence key and attribute grades that a pipeline wall passes to its roof picks. @param {Record<string, any>} properties */
function pipelineTags(properties) {
  return Object.fromEntries(['evidence_id', 'event_ids', 'position_grade', 'footprint_grade', 'height_grade', 'roof_grade',
    'appearance_grade', 'date_grade'].filter(key => properties[key] !== undefined).map(key => [key, properties[key]]))
}

const registeredFacadeWalls = new Map([
  [fregnanCourtyard.id, fregnanWallId],
  [pontePiccoloFrontage.id, pontePiccoloFrontage.wallId],
  [santElenaFrontage.id, santElenaFrontage.wallId],
  [campo1501Frontage.id, campo1501Frontage.wallId],
  [grana1913Frontage.id, grana1913Frontage.wallId],
  [ghettoNuovoFrontage.id, ghettoNuovoFrontage.wallId],
  [rialtoTodayFrontage.id, rialtoTodayFrontage.wallId],
  [ramoQuintoTodayFrontage.id, ramoQuintoTodayFrontage.wallId],
])

/**
 * The library material a named landmark part is drawn in, or undefined when the part
 * keeps the colour of its geometry. Recessed openings ('ink') keep their shadow colour.
 * @param {string} part @param {string} eraId @param {string} id
 * @returns {string | undefined}
 */
export function landmarkMaterialId(part, eraId, id) {
  if (part === 'ink') return undefined
  if (eraId === '1913' && id === alaNapoleonicaId && part === 'wall') return 'masonry'
  if (part === 'facade') return giudeccaEarlyFrontage(eraId, id)?.appearance.wall.value
  const appearance = appearanceFor(eraId, id)
  const exact = appearanceFieldsFor(eraId, id)
  const wall = appearance.wall.value
  const early = ['421', 'c540', 'c700', 'c840', 'c1000', 'c1050'].includes(eraId)
  const brick = early ? 'reused-roman-brick' : ['c1100', 'c1120', 'c1160', 'c1200'].includes(eraId) ? 'altinella-brick' : 'gothic-brick'
  const trim = appearance.trim.value
  // A generic timber trim never stands in for a monument's authored stone.
  const authoredStone = exact.includes('trim') || trim !== 'timber' ? trim : undefined
  const stoneWall = exact.includes('wall') && ['istrian-stone', 'euganean-stone', 'marble', 'verona-red-stone'].includes(wall)
  return {
    wood: 'timber', iron: 'iron', lead: 'lead', bronze: 'patinated-bronze', gilt: 'gilded-copper',
    brick: exact.includes('wall') && wall.endsWith('-brick') ? wall : brick,
    wall, foundation: appearance.foundation?.value, roof: appearance.roof.value, trim, stone: stoneWall ? wall : authoredStone,
    tread: appearance.tread?.value,
  }[part]
}

// The geometry names the physical part. Recessed openings keep their shadow colour.
function landmarkFinish(material, eraId, id) {
  const part = material.name.replace('landmark-', '')
  if (part === 'ink') {
    material.color.set('#393939')
    return
  }
  const materialId = landmarkMaterialId(part, eraId, id)
  const finish = periodMaterials[materialId]
  if (!finish) return
  if (eraId === '1913' && id === alaNapoleonicaId && part === 'wall') {
    material.color.set(alaNapoleonicaStoneSwatch)
    material.roughness = finish.roughness
    return
  }
  if (part === 'facade') {
    material.color.set(giudeccaEarlyFrontage(eraId, id).appearance.colour.value)
    material.roughness = finish.roughness
    material.metalness = finish.metalness
    return
  }
  const appearance = appearanceFor(eraId, id)
  const exact = appearanceFieldsFor(eraId, id)
  const wall = appearance.wall.value
  const stoneWall = exact.includes('wall') && ['istrian-stone', 'euganean-stone', 'marble', 'verona-red-stone'].includes(wall)
  const useWallColour = exact.includes('colour') && materialId === wall &&
    (['wall', 'stone', 'brick', 'wood', 'iron'].includes(part) || (part === 'trim' && stoneWall))
  const surfaceColour = grandCanalMouthSurfaceColour(eraId, id, material.userData.surface)
  const memberColour = { foundation: appearance.foundationColour?.value, tread: appearance.treadColour?.value }[part]
  material.color.set(surfaceColour ?? memberColour ?? (useWallColour ? appearance.colour.value : finish.baseColor))
  material.roughness = finish.roughness
  material.metalness = finish.metalness
}

// Named painted surfaces share the physical material's draw and lighting properties.
export function finishLandmarkMesh(mesh, eraId, id, gradeFor) {
  const material = mesh.material
  if (gradeFor) {
    material.vertexColors = false
    const grade = gradeFor(id, material.name.replace('landmark-', ''))
    material.color.set(grade === 'N' ? '#dedcd4' : gradeColors[grade])
    return
  }
  landmarkFinish(material, eraId, id)
  const ranges = mesh.geometry.userData.surfaceRanges
  if (!ranges) return
  const colour = mesh.geometry.getAttribute('color')
  const finish = material.clone()
  for (const { surface, start, count } of ranges) {
    finish.userData.surface = surface
    landmarkFinish(finish, eraId, id)
    for (let i = start; i < start + count; i++) colour.setXYZ(i, finish.color.r, finish.color.g, finish.color.b)
  }
  finish.dispose()
  colour.needsUpdate = true
  material.vertexColors = true
  material.color.set(0xffffff)
}

function extrusionPoint(coordinate, height, matrix) {
  const m = maplibregl.MercatorCoordinate.fromLngLat(coordinate, height)
  return new THREE.Vector3((m.x - matrix[12]) / matrix[0], (m.y - matrix[13]) / matrix[5], m.z / matrix[10])
}

// MapLibre returns extrusion hits front to back with evaluated paint heights. Compare the
// closest vector surface to the Three.js mesh along the same click ray, in model metres.
// On the early relief MapLibre raises each extrusion by the ground under its footprint, which `ground` gives.
function extrusionBeforeMesh(feature, hit, localToMercator, ground = undefined) {
  if (feature?.layer.type !== 'fill-extrusion') return false
  const geometry = feature.geometry
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
  const matrix = localToMercator.elements
  const intersection = new THREE.Vector3()
  const closer = (a, b, c) => hit.ray.intersectTriangle(a, b, c, false, intersection) &&
    hit.ray.origin.distanceToSquared(intersection) < hit.distance ** 2

  for (const polygon of polygons) {
    const lift = ground?.(polygon[0]) ?? 0
    const base = (feature.layer.paint['fill-extrusion-base'] ?? 0) + lift
    const top = feature.layer.paint['fill-extrusion-height'] + lift
    const rings = polygon.map(ring => ring.slice(0, -1).map(coordinate => extrusionPoint(coordinate, top, matrix)))
    for (const ring of rings) {
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i], b = ring[(i + 1) % ring.length]
        const lowA = new THREE.Vector3(a.x, a.y, top ? a.z * base / top : 0)
        const lowB = new THREE.Vector3(b.x, b.y, top ? b.z * base / top : 0)
        if (closer(a, b, lowB) || closer(a, lowB, lowA)) return true
      }
    }
    const contours = rings.map(ring => ring.map(v => new THREE.Vector2(v.x, v.y)))
    const vertices = rings.flat()
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(contours[0], contours.slice(1)))
      if (closer(vertices[a], vertices[b], vertices[c])) return true
  }
  return false
}

// Evidence-only registration: intersect the existing wall, without adding a rendered mesh.
export function pickBoteraSurface(eraId, ray, features, localToMercator, roof) {
  const [wall] = features
  if (eraId !== '1500' || !ray || wall?.layer.id !== 'city-buildings' ||
      wall.properties.tier !== 'wall' || wall.properties.building_id !== botera1500Appearance.wallId) return
  const top = wall.layer.paint['fill-extrusion-height']
  const base = wall.layer.paint['fill-extrusion-base'] ?? 0
  const [a, b] = botera1500Appearance.endpoints.map(point => extrusionPoint(point, top, localToMercator.elements))
  const lowA = new THREE.Vector3(a.x, a.y, top ? a.z * base / top : 0)
  const lowB = new THREE.Vector3(b.x, b.y, top ? b.z * base / top : 0)
  const intersection = new THREE.Vector3()
  if (!ray.intersectTriangle(a, b, lowB, false, intersection) &&
      !ray.intersectTriangle(a, lowB, lowA, false, intersection)) return
  const distance = ray.origin.distanceTo(intersection)
  if ((roof && roof.distance < distance) || features.some(feature =>
    extrusionBeforeMesh(feature, { ray, distance: distance - 0.001 }, localToMercator))) return
  return { ...wall.properties, facade_id: botera1500Appearance.facadeId }
}

/**
 * A landmark is built while its anchor, or any part of its optional bounds, lies near the viewport.
 * @param {{coordinate: [number, number], bounds?: [number, number, number, number]}} landmark
 * @param {[number, number, number, number]} view West, south, east and north edges.
 */
export function landmarkNearView({ coordinate: [lng, lat], bounds = [lng, lat, lng, lat] }, [west, south, east, north]) {
  return bounds[2] >= west - .002 && bounds[0] <= east + .002 && bounds[3] >= south - .0014 && bounds[1] <= north + .0014
}

/**
 * @param {{id: string, coordinate: [number, number], bounds?: [number, number, number, number], bearing: number,
 *   pickable?: boolean, checkExtrusions?: boolean, build: (overview: boolean) => THREE.Group}[]} landmarks
 * @param {((id: string, tone: string) => keyof typeof gradeColors) | undefined} gradeFor
 * @param {string} eraId
 * @param {(map: import('maplibre-gl').Map, scene: THREE.Scene, origin: maplibregl.MercatorCoordinate, scale: number) => () => void} [attachRoofs]
 * @param {(ring: number[][]) => number} [ground] The ground under an extrusion's outer ring, where the map stands on relief.
 * @returns {import('maplibre-gl').CustomLayerInterface & {
 *   pickFaceRecord(point: { x: number, y: number }, canvas: HTMLCanvasElement, foreground?: import('maplibre-gl').MapGeoJSONFeature[]): string | undefined,
 *   pickLandmark(point: { x: number, y: number }, canvas: HTMLCanvasElement, foreground?: import('maplibre-gl').MapGeoJSONFeature[]): string | undefined,
 *   pickBoat(point: { x: number, y: number }, canvas: HTMLCanvasElement, foreground?: import('maplibre-gl').MapGeoJSONFeature[]): {id: 'boat', boat: object} | undefined,
 *   pickPerson(point: { x: number, y: number }, canvas: HTMLCanvasElement, foreground?: import('maplibre-gl').MapGeoJSONFeature[]): {id: 'person', person: object} | undefined,
 *   pickCityLandmark(point: { x: number, y: number }, map: import('maplibre-gl').Map): {
 *     layer: 'city-landmark' | 'city-buildings' | 'city-roof-fitting' | 'city-campo-fixture' | 'city-boat' | 'city-person', properties: object
 *   } | undefined,
 *   pickOrdinarySurface(point: { x: number, y: number }, canvas: HTMLCanvasElement, features: import('maplibre-gl').MapGeoJSONFeature[], map: import('maplibre-gl').Map): object | undefined
 * }}
 */
export function createPeriodSceneLayer(landmarks, gradeFor, eraId, attachRoofs, ground) {
  const scene = new THREE.Scene()
  const camera = new THREE.Camera()
  camera.matrixAutoUpdate = false
  camera.matrixWorldAutoUpdate = false
  const localToMercator = new THREE.Matrix4()
  const mapProjection = new THREE.Matrix4()
  /** @type {Map<THREE.Object3D, {id: string, checkExtrusions?: boolean}>} */
  const pickableMeshes = new Map()
  /** @type {THREE.WebGLRenderer | undefined} */
  let renderer
  let hasRendered = false
  let disposeLandmarks
  let disposeRoofs

  function clickRay(point, canvas) {
    if (!hasRendered || !canvas.clientWidth || !canvas.clientHeight) return
    // MapLibre click coordinates and canvas sizes are in CSS pixels.
    const x = 2 * point.x / canvas.clientWidth - 1
    const y = 1 - 2 * point.y / canvas.clientHeight
    const origin = new THREE.Vector3(x, y, -1).unproject(camera)
    return new THREE.Ray(origin, new THREE.Vector3(x, y, 0).unproject(camera).sub(origin).normalize())
  }

  function pick(point, canvas, matches) {
    const ray = clickRay(point, canvas)
    if (!ray) return
    const raycaster = new THREE.Raycaster(ray.origin, ray.direction)
    const meshes = []
    scene.traverseVisible(part => {
      if (matches(part)) meshes.push(part)
    })
    const hit = raycaster.intersectObjects(meshes, false)[0]
    return hit && { ...hit, ray }
  }

  function pickLandmarkHit(point, canvas) {
    if (pickableMeshes.size) return pick(point, canvas, part => pickableMeshes.has(part))
  }

  function rialtoForeground(point, map, landmark) {
    if (!map.getLayer('city-buildings')) return
    const options = { layers: ['city-buildings'] }
    const walls = map.queryRenderedFeatures([point.x, point.y], options)
    const foreground = walls.find(wall => extrusionBeforeMesh(wall, landmark, localToMercator))
    const roof = pick(point, map.getCanvas(), part => part.userData.ordinaryReviews)
    if (!roof || roof.distance >= landmark.distance || extrusionBeforeMesh(foreground, roof, localToMercator)) return foreground

    return wallUnderRoof(roof, map) ?? foreground
  }

  function wallUnderRoof(roof, map, point = roof.point) {
    // Find the wall footprint vertically below the sampled roof point.
    const { x, y, z } = point
    const matrix = localToMercator.elements
    const ground = new maplibregl.MercatorCoordinate(
      matrix[12] + matrix[0] * x, matrix[13] + matrix[5] * y,
    ).toLngLat()
    const vertical = { ray: new THREE.Ray(new THREE.Vector3(x, y, z), new THREE.Vector3(0, 0, -1)), distance: z }
    const owners = map.queryRenderedFeatures(map.project(ground), { layers: ['city-buildings'] })
      .filter(wall => extrusionBeforeMesh(wall, vertical, localToMercator))
    const owner = owners[0]
    return owner && owners.every(wall => wall.properties.building_id === owner.properties.building_id) ? owner : undefined
  }

  function wallUnderRoofInterior(roof, map) {
    // A quantized eave can overhang the wall. Sample the interior of the same roof triangle.
    if (!(roof.object instanceof THREE.Mesh) || !roof.face) return
    const { a, b, c } = roof.face
    const position = roof.object.geometry.getAttribute('position')
    const center = new THREE.Triangle().setFromAttributeAndIndices(position, a, b, c).getMidpoint(new THREE.Vector3())
    return wallUnderRoof(roof, map, roof.object.localToWorld(center))
  }

  function extrusionsForVisibleMesh(point, map, hit, wallId) {
    const layers = ['city-buildings', 'city-roofs', 'city-ridges'].filter(layer => map.getLayer(layer))
    const features = map.queryRenderedFeatures([point.x, point.y], { layers })
    if (features.some(feature => !(wallId && feature.layer.id === 'city-buildings' &&
      feature.properties.building_id === wallId) && extrusionBeforeMesh(feature, hit, localToMercator))) return
    const roof = pick(point, map.getCanvas(), part => part.userData.ordinaryReviews)
    if (roof && roof.distance < hit.distance) return
    return features
  }

  function pickDomesticFrontage(point, canvas, wall, id, faceField, roof) {
    const hit = pick(point, canvas, part => part.geometry?.userData[faceField] !== undefined)
    if (!(hit?.object instanceof THREE.Mesh) || (roof && roof.distance < hit.distance)) return
    const firstFace = hit.object.geometry.userData[faceField]
    if (hit.faceIndex < firstFace || hit.faceIndex > firstFace + 1) return
    return { ...wall.properties, facade_id: id }
  }

  function pickCondulmerFace(point, canvas, features, roof) {
    const [wall] = features
    const { edition, editionIndex, buildingId, laterPhoto: { edge } } = condulmer1997
    if (eraId !== edition || wall?.layer.id !== 'city-buildings' || wall.properties.building_id !== buildingId ||
        wall.properties.first !== editionIndex || wall.properties.last !== editionIndex) return
    const ray = clickRay(point, canvas)
    if (!ray) return
    const height = wall.layer.paint['fill-extrusion-height']
    const matrix = localToMercator.elements
    const [a, b] = edge.endpoints.map(coordinate => extrusionPoint(coordinate, height, matrix))
    const lowA = new THREE.Vector3(a.x, a.y, 0)
    const lowB = new THREE.Vector3(b.x, b.y, 0)
    const pointOnFace = new THREE.Vector3()
    if (!ray.intersectTriangle(a, b, lowB, false, pointOnFace) &&
        !ray.intersectTriangle(a, lowB, lowA, false, pointOnFace)) return
    const distance = ray.origin.distanceTo(pointOnFace)
    // Compare against the existing extrusions, including the other faces of this wall.
    // Allow a millimetre for roundoff on the coplanar e3 triangles.
    if ((roof && roof.distance < distance) ||
        features.some(feature => extrusionBeforeMesh(feature, { ray, distance: distance - 0.001 }, localToMercator))) return
    return { ...wall.properties, facade_id: edge.id }
  }

  function pickRegisteredFacade(point, map) {
    if (gradeFor || !['today', '1997', grana1913Frontage.edition].includes(eraId)) return
    const hit = pick(point, map.getCanvas(), part => registeredFacadeWalls.has(part.userData.facadeId))
    if (!hit) return
    const facadeId = hit.object.userData.facadeId
    const wall = extrusionsForVisibleMesh(point, map, hit)?.find(({ layer, properties }) =>
      layer.id === 'city-buildings' && properties.building_id === registeredFacadeWalls.get(facadeId) &&
      (facadeId !== rialtoTodayFrontage.id || isRialtoTodayWall(eraId, properties)) &&
      (facadeId !== ramoQuintoTodayFrontage.id || isRamoQuintoTodayWall(eraId, properties)))
    if (!wall) return
    return { layer: /** @type {const} */ ('city-buildings'),
      properties: { ...wall.properties, facade_id: facadeId } }
  }

  function pickRegisteredDomesticFrontage(point, map) {
    if (!['c1729', '1846'].includes(eraId) || gradeFor) return
    const hit = pick(point, map.getCanvas(), part => part instanceof THREE.Mesh && part.geometry.userData.frontageFaces)
    if (!hit || !(hit.object instanceof THREE.Mesh)) return
    const id = hit.object.geometry.userData.frontageFaces[hit.faceIndex]
    if (!id) return
    const wall = extrusionsForVisibleMesh(point, map, hit, id)?.find(feature =>
      feature.layer.id === 'city-buildings' && feature.properties.building_id === id)
    if (!wall) return
    // The strip and its stock wall are nearly coplanar. A nearer face of
    // the same building can still hide the registered 1846 edge.
    if (eraId === '1846' && extrusionBeforeMesh(wall, { ...hit, distance: hit.distance - 0.05 }, localToMercator)) return
    return { layer: /** @type {const} */ ('city-buildings'), properties: { ...wall.properties, facade_id: id } }
  }

  return {
    id: 'period-scene',
    type: 'custom',
    renderingMode: '3d',
    onAdd(map, gl) {
      // A scene with no landmarks still carries roofs, as the conjectural houses of c. 700.
      if (!landmarks.length && !attachRoofs) return

      const origin = maplibregl.MercatorCoordinate.fromLngLat([12.335, 45.435])
      const scale = origin.meterInMercatorCoordinateUnits()
      // Model space is east/north/up, whereas Mercator y increases southward.
      localToMercator.makeScale(scale, -scale, scale)
      localToMercator.setPosition(origin.x, origin.y, 0)
      function buildLandmark({ id, coordinate, bearing, pickable = false, checkExtrusions = false, build }, overview) {
        const model = build(overview)
        const anchor = maplibregl.MercatorCoordinate.fromLngLat(coordinate)
        model.position.set((anchor.x - origin.x) / scale, (origin.y - anchor.y) / scale, 0)
        model.rotation.z = -THREE.MathUtils.degToRad(bearing)
        const modelScale = anchor.meterInMercatorCoordinateUnits() / scale
        model.scale.setScalar(modelScale)
        /** @type {THREE.Mesh[]} */
        const meshes = []
        model.traverse((part) => {
          if (part instanceof THREE.Mesh) meshes.push(part)
        })
        for (const mesh of meshes) {
          if (pickable) pickableMeshes.set(mesh, { id, checkExtrusions })
          const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
          for (const material of materials) {
            if (material instanceof THREE.MeshStandardMaterial) {
              finishLandmarkMesh({ geometry: mesh.geometry, material }, eraId, id, gradeFor)
            }
          }
        }
        scene.add(model)
        if (landmarkShadow) {
          model.userData.shadow = landmarkShadowGroup(model, meshes)
          scene.add(model.userData.shadow)
        }
        return model
      }
      // The plain render flattens each landmark onto the ground along the key light.
      const landmarkShadow = gradeFor ? undefined : shadowMaterial()
      /** @param {THREE.Object3D} model @param {THREE.Mesh[]} meshes */
      function landmarkShadowGroup(model, meshes) {
        model.updateMatrixWorld(true)
        const group = new THREE.Group()
        // A landmark raised onto the early relief (early-relief.js) casts onto the ground it stands on.
        const ground = (model.userData.ground ?? 0) * model.scale.z
        const onGround = ground ? new THREE.Matrix4().makeTranslation(0, 0, ground).multiply(planarShadow)
          .multiply(new THREE.Matrix4().makeTranslation(0, 0, -ground)) : planarShadow
        for (const mesh of meshes) {
          if (mesh instanceof THREE.InstancedMesh) continue
          if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
          // Ground plates and water surfaces cast nothing.
          if (mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld).max.z - ground < 0.5) continue
          const shadow = new THREE.Mesh(mesh.geometry, landmarkShadow)
          shadow.matrixAutoUpdate = false
          shadow.matrix.multiplyMatrices(onGround, mesh.matrixWorld)
          shadow.renderOrder = -10
          shadow.raycast = () => {}
          group.add(shadow)
        }
        return group
      }
      // Keep visited levels available during this edition. Landmark geometry
      // is generated on first entry into the padded viewport.
      const models = new Map()
      function updateLandmarks() {
        const bounds = map.getBounds()
        const overview = map.getZoom() < 15.5
        for (const model of models.values()) model.visible = false
        if (landmarkShadow) landmarkShadow.opacity = shadowOpacity * shadowFade(map.getZoom())
        const view = /** @type {[number, number, number, number]} */ (bounds.toArray().flat())
        for (const item of landmarks) {
          if (!landmarkNearView(item, view)) continue
          const level = item.id + (overview ? '/overview' : '/detail')
          if (!models.has(level)) models.set(level, buildLandmark(item, overview))
          models.get(level).visible = true
        }
        for (const model of models.values()) if (model.userData.shadow) model.userData.shadow.visible = model.visible
      }
      updateLandmarks()
      map.on('move', updateLandmarks)
      disposeLandmarks = () => map.off('move', updateLandmarks)
      // Neutral daylight preserves the hue of the period finishes. Keep the evidence palette's lighting.
      const key = new THREE.DirectionalLight(gradeFor ? '#fff9f0' : '#ffffff', gradeFor ? 1.48 : 1.42)
      key.position.set(...keyLight)
      const ambient = gradeFor ? new THREE.HemisphereLight('#eef5fc', '#a99b8c', 1.62)
        : new THREE.HemisphereLight('#ffffff', '#9d9d9d', 1.48)
      ambient.position.set(0, 0, 1)
      scene.add(ambient, key)

      renderer = new THREE.WebGLRenderer({ canvas: map.getCanvas(), context: gl })
      renderer.autoClear = false
      disposeRoofs = attachRoofs?.(map, scene, origin, scale)
      map.triggerRepaint()
    },
    render(gl, { defaultProjectionData, projectionMatrix }) {
      if (!renderer || gl.isContextLost()) return

      camera.projectionMatrix.fromArray(projectionMatrix)
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
      // Compose with the MapLibre matrix in CPU precision, before WebGL
      // uniforms round to floats. A real view matrix keeps lighting correct.
      mapProjection.fromArray(defaultProjectionData.mainMatrix).multiply(localToMercator)
      camera.matrixWorldInverse.multiplyMatrices(camera.projectionMatrixInverse, mapProjection)
      camera.matrixWorld.copy(camera.matrixWorldInverse).invert()
      renderer.resetState()
      renderer.setViewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight)
      // The ground shadows mark the stencil so that overlapping shadows darken once.
      renderer.clearStencil()
      renderer.render(scene, camera)
      hasRendered = true
    },
    // A merged mesh whose triangles name their records, such as the early block roofs.
    pickFaceRecord(point, canvas, foreground = []) {
      const hit = pick(point, canvas, part => part instanceof THREE.Mesh && part.geometry.userData.faceRecords)
      if (!(hit?.object instanceof THREE.Mesh) || hit.faceIndex === undefined) return
      const landmark = pickLandmarkHit(point, canvas)
      if ((landmark && landmark.distance < hit.distance) ||
          foreground.some(feature => extrusionBeforeMesh(feature, hit, localToMercator, ground))) return
      const { ids, faces } = hit.object.geometry.userData.faceRecords
      return ids[faces[hit.faceIndex]]
    },
    // A boat of the early editions, unless a landmark, a roof or an extrusion stands in front of it.
    pickBoat(point, canvas, foreground = []) {
      const hit = pick(point, canvas, part => part.userData.boats?.length)
      if (!hit) return
      const landmark = pickLandmarkHit(point, canvas)
      const roof = pick(point, canvas, part => part instanceof THREE.Mesh && part.geometry.userData.faceRecords)
      if ((landmark && landmark.distance < hit.distance) || (roof && roof.distance < hit.distance) ||
          foreground.some(feature => extrusionBeforeMesh(feature, hit, localToMercator, ground))) return
      const record = hit.object.userData.boats[hit.instanceId]
      return record && { id: /** @type {const} */ ('boat'), boat: record }
    },
    // A person at work of the early editions, unless a landmark, a roof or an extrusion stands in front of them.
    pickPerson(point, canvas, foreground = []) {
      const hit = pick(point, canvas, part => part.userData.people?.length)
      if (!hit) return
      const landmark = pickLandmarkHit(point, canvas)
      const roof = pick(point, canvas, part => part instanceof THREE.Mesh && part.geometry.userData.faceRecords)
      if ((landmark && landmark.distance < hit.distance) || (roof && roof.distance < hit.distance) ||
          foreground.some(feature => extrusionBeforeMesh(feature, hit, localToMercator, ground))) return
      const record = hit.object.userData.people[hit.instanceId]
      return record && { id: /** @type {const} */ ('person'), person: record }
    },
    pickLandmark(point, canvas, foreground = []) {
      const hit = pickLandmarkHit(point, canvas)
      if (!hit) return
      const { id, checkExtrusions } = pickableMeshes.get(hit.object)
      if (checkExtrusions && foreground.some(feature => feature.properties.id !== id &&
          extrusionBeforeMesh(feature, hit, localToMercator, ground))) return
      return id
    },
    pickCityLandmark(point, map) {
      const canvas = map.getCanvas()
      const hit = pickLandmarkHit(point, canvas)
      const fitting = pick(point, canvas, part => part.userData.roofFittings?.length || part.userData.campoFixtures?.length)
      if (fitting && (!hit || fitting.distance < hit.distance) && extrusionsForVisibleMesh(point, map, fitting)) {
        const record = fitting.object.userData.roofFittings?.[fitting.instanceId]
        if (record) return { layer: 'city-roof-fitting', properties: { id: 'roof-fitting', roofFitting: record } }
        const fixture = fitting.object.userData.campoFixtures?.[fitting.instanceId]
        if (fixture) return { layer: 'city-campo-fixture', properties: { id: 'campo-fixture', campoFixture: fixture } }
      }
      const person = pick(point, canvas, part => part.userData.people?.length)
      const boat = pick(point, canvas, part => part.userData.boats?.length)
      if (person && (!hit || person.distance < hit.distance) && (!boat || person.distance < boat.distance) &&
          extrusionsForVisibleMesh(point, map, person)) {
        const record = person.object.userData.people[person.instanceId]
        if (record) return { layer: 'city-person', properties: { id: 'person', person: record } }
      }
      if (boat && (!hit || boat.distance < hit.distance) && extrusionsForVisibleMesh(point, map, boat)) {
        const record = boat.object.userData.boats[boat.instanceId]
        if (record) return { layer: 'city-boat', properties: { id: 'boat', boat: record } }
      }
      if (!hit) return pickRegisteredDomesticFrontage(point, map) ?? pickRegisteredFacade(point, map)
      const { id, checkExtrusions } = pickableMeshes.get(hit.object)
      if (checkExtrusions && !extrusionsForVisibleMesh(point, map, hit)) return
      // Resolve the dated foreground geometry before opening the Rialto card.
      const foreground = id === 'ponte-di-rialto' ? rialtoForeground(point, map, hit) : undefined
      if (foreground?.properties.building_id === rialtoTodayFrontage.wallId) {
        const facade = pickRegisteredFacade(point, map)
        if (facade) return facade
      }
      return foreground ? { layer: 'city-buildings', properties: foreground.properties }
        : { layer: 'city-landmark', properties: { id } }
    },
    pickOrdinarySurface(point, canvas, features, map) {
      if (gradeFor) return
      const [wall] = features
      if (wall?.layer.id === 'city-buildings' && wall.properties.building_id === sanLucaFrontage.wallId &&
          hasSanLucaFrontage(eraId)) {
        const roof = pick(point, canvas, part => part.userData.ordinaryReviews)
        if (roof && !extrusionBeforeMesh(wall, roof, localToMercator)) {
          const owner = wallUnderRoof(roof, map)
          if (owner) return { building_id: owner.properties.building_id, tier: 'roof' }
        }
        return pickDomesticFrontage(point, canvas, wall, sanLucaFrontage.id, 'laneFrontageFace', roof)
      }
      if (eraId === santaCroceFrontage.edition && wall?.layer.id === 'city-buildings' &&
          wall.properties.building_id === santaCroceFrontage.wallId) {
        const roof = pick(point, canvas, part => part.userData.ordinaryReviews)
        const frontage = pickDomesticFrontage(point, canvas, wall, santaCroceFrontage.id, 'pairedWindowFace', roof)
        if (frontage) return frontage
      }
      if (eraId === 'today' && wall?.layer.id === 'city-buildings' && wall.properties.building_id === formentiSouthWallId) {
        const roof = pick(point, canvas, part => part.userData.ordinaryReviews)
        if (roof && !extrusionBeforeMesh(wall, roof, localToMercator)) {
          const owner = wallUnderRoof(roof, map) ?? wallUnderRoofInterior(roof, map)
          return { building_id: owner?.properties.building_id, tier: 'roof' }
        }
      }
      if (eraId === 'today') {
        // A tapered cap with its own evidence, as the San Rocco dome has, rises above its wall.
        const cap = pick(point, canvas, part => part.userData.ordinaryReviews)
        const review = cap?.object.userData.ordinaryReviews.find(range =>
          range.surface && range.tags && cap.faceIndex >= range.start && cap.faceIndex < range.end)
        if (!review || features.slice(0, 1).some(feature => extrusionBeforeMesh(feature, cap, localToMercator))) return
        return { ...review.tags, building_id: review.id, tier: 'roof', ordinary_review: review.profile, wall_height: review.wallHeight, ...review.surface }
      }
      const resolveOrdinaryRoof = ['1500', 'c1600', 'c1729', '1846', 'c1863'].includes(eraId)
      const laneEdition = ['c1886', '1913', '1997'].includes(eraId)
      if (!resolveOrdinaryRoof && !laneEdition) return
      const dolfinWall = eraId === dolfin1913.edition && features.find(feature =>
        feature.layer.id === 'city-buildings' && feature.properties.building_id === dolfin1913.wallId)
      const benvenutiWall = eraId === benvenuti1913.edition && features.find(feature =>
        feature.layer.id === 'city-buildings' && feature.properties.building_id === benvenuti1913.wallId)
      const mostoWall = eraId === mosto1913.edition && features.find(feature =>
        feature.layer.id === 'city-buildings' && feature.properties.building_id === mosto1913.wallId)
      const gradenigoWall = eraId === gradenigo1997.edition && features.find(feature =>
        feature.layer.id === 'city-buildings' && feature.properties.building_id === gradenigo1997.wallId)
      const hit = pick(point, canvas, part => part.userData.ordinaryReviews ||
        part.userData.castello5136Wall || part.userData.fraternaWall || part.userData.mendicantiWall ||
        (dolfinWall && part.userData.dolfinFrontage) ||
        (benvenutiWall && part.userData.benvenutiFrontage) || (mostoWall && part.userData.mostoFrontage) ||
        (gradenigoWall && part.userData.gradenigoFrontage))
      const boteraFace = pickBoteraSurface(eraId, clickRay(point, canvas), features, localToMercator, hit)
      if (boteraFace) return boteraFace
      const condulmerFace = pickCondulmerFace(point, canvas, features, hit)
      if (condulmerFace) return condulmerFace
      if (!hit) return
      const { castello5136Wall, fraternaWall, mendicantiWall } = hit.object.userData
      const foreground = dolfinWall || benvenutiWall || mostoWall || gradenigoWall || castello5136Wall || fraternaWall || mendicantiWall
        ? features : features.slice(0, 1)
      if (foreground.some(feature => extrusionBeforeMesh(feature, hit, localToMercator))) return

      if (castello5136Wall) return { ...castello5136Wall, facade_id: castello5136Frontage.id }
      if (fraternaWall) return { ...fraternaWall, facade_id: fraternaFrontage.id }
      if (mendicantiWall) return { ...mendicantiWall, facade_id: mendicantiFrontage.id }
      if (dolfinWall && hit.object.userData.dolfinFrontage) return { ...dolfinWall.properties, dolfinFrontage: true }
      if (benvenutiWall && hit.object.userData.benvenutiFrontage) return { ...benvenutiWall.properties, benvenutiFrontage: true }
      if (mostoWall && hit.object.userData.mostoFrontage) return { ...mostoWall.properties, mostoFrontage: true }
      if (gradenigoWall && hit.object.userData.gradenigoFrontage) return { ...gradenigoWall.properties, gradenigoFrontage: true }
      const review = hit.object.userData.ordinaryReviews.find(range =>
        hit.faceIndex >= range.start && hit.faceIndex < range.end)
      const under = wallUnderRoof(hit, map)?.properties
      // A roof range with its own surface, such as the San Giorgio taper, keeps its evidence in every edition.
      if ((eraId === 'c1863' && !review?.surface) || !review) {
        // A neighbor can be first along the click ray behind the visible ridge.
        const owner = review?.id ?? under?.building_id
        // Pipeline roofs keep the evidence key and grades of the wall they cover.
        const evidence = under && under.building_id === owner ? pipelineTags(under) : {}
        if (resolveOrdinaryRoof && eraId !== '1846') {
          if (!owner) {
            // Quantized eaves can project just outside the footprint. Use the visible vector roof.
            const vectorRoof = features.find(feature => ['city-roofs', 'city-ridges'].includes(feature.layer.id))
            if (vectorRoof?.properties.building_id) return { ...vectorRoof.properties, schematicRoof: true }
            const inner = wallUnderRoofInterior(hit, map)?.properties
            if (inner) return { ...pipelineTags(inner), building_id: inner.building_id, tier: 'roof', schematicRoof: true }
          }
          return { ...evidence, building_id: owner, tier: 'roof', schematicRoof: true }
        }
        const frontWall = features.find(feature => feature.layer.id === 'city-buildings')
        if (owner && (resolveOrdinaryRoof || owner === parcel2091WallId || frontWall?.properties.building_id === parcel2091WallId ||
            marketRoof1997(eraId, frontWall?.properties.building_id))) {
          return { ...evidence, building_id: owner, tier: 'roof', schematicRoof: true }
        }
      }
      if (eraId === 'c1886' && review?.id !== parcel2091WallId && !review?.surface) return
      if (review) {
        // The roof bake records the wall's evidence, since a quantized eave can lie outside the vector wall.
        const evidence = review.tags ?? (under && under.building_id === review.id ? pipelineTags(under) : {})
        return { ...evidence, building_id: review.id, tier: 'roof', ordinary_review: review.profile, wall_height: review.wallHeight, ...review.surface }
      }
      // Resolve unreviewed roofs where the ordinary wall fallback would select a photographed frontage.
      const firstBuilding = features.find(feature => feature.layer.id === 'city-buildings')
      if (firstBuilding && (firstBuilding === dolfinWall || firstBuilding === benvenutiWall || firstBuilding === mostoWall)) {
        return { building_id: wallUnderRoof(hit, map)?.properties.building_id, tier: 'roof' }
      }
    },
    onRemove() {
      hasRendered = false
      pickableMeshes.clear()
      disposeLandmarks?.()
      disposeLandmarks = undefined
      disposeRoofs?.()
      disposeRoofs = undefined
      /** @type {Set<THREE.Material>} */
      const materials = new Set()
      /** @type {Set<THREE.BufferGeometry>} */
      const geometries = new Set()
      scene.traverse((part) => {
        if (!(part instanceof THREE.Mesh || part instanceof THREE.LineSegments)) return
        geometries.add(part.geometry)
        const partMaterials = Array.isArray(part.material) ? part.material : [part.material]
        for (const material of partMaterials) materials.add(material)
      })
      for (const geometry of geometries) geometry.dispose()
      for (const material of materials) material.dispose()
      scene.clear()
      renderer?.dispose()
      renderer = undefined
    },
  }
}
