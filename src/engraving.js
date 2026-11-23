import maplibregl from 'maplibre-gl'
import * as THREE from 'three'
import { evidenceGrade } from './city-evidence.js'
import { gradeColors } from './review-style.js'
import { landmarkModels } from './city-landmarks.js'
import { attachRoofscape } from './roofscape.js'

// Compute the hatch phase in the city's local meter grid. Derivatives soften
// the strokes and fade them when their spacing falls below a screen pixel.
function engrave(/** @type {THREE.MeshStandardMaterial} */ material) {
  material.polygonOffset = true
  material.polygonOffsetFactor = 1
  material.polygonOffsetUnits = 1
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = `varying vec3 vEngravingPosition;\n${shader.vertexShader}`.replace(
      '#include <project_vertex>',
      `#include <project_vertex>
      vEngravingPosition = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
    )
    shader.fragmentShader = `varying vec3 vEngravingPosition;
    float engravingStroke(float phase) {
      float rate = fwidth(phase);
      float width = max(0.025, rate * 0.5);
      float strokeDistance = abs(fract(phase) - 0.5);
      return (1.0 - smoothstep(0.07 - width, 0.07 + width, strokeDistance))
        * (1.0 - smoothstep(0.18, 0.52, rate));
    }
    ${shader.fragmentShader}`.replace(
      '#include <opaque_fragment>',
      `vec3 engravingNormal = normalize(cross(dFdx(vEngravingPosition), dFdy(vEngravingPosition)));
      float engravingLight = max(0.0, dot(engravingNormal, normalize(vec3(-0.5, -0.4, 0.8))));
      float hatching = engravingStroke(dot(vEngravingPosition, vec3(0.42, 0.61, -0.72)));
      float crosshatching = engravingStroke(dot(vEngravingPosition, vec3(-0.58, 0.43, -0.54)));
      outgoingLight *= 1.0 - hatching * mix(0.27, 0.07, engravingLight)
        - crosshatching * (1.0 - smoothstep(0.05, 0.55, engravingLight)) * 0.13;
      #include <opaque_fragment>`,
    )
  }
}

/** @param {string} eraId @param {string} [grade] @param {(busy:boolean)=>void} [onBusy] @returns {import('maplibre-gl').CustomLayerInterface} */
export function createEngravingLayer(eraId, grade = '', onBusy) {
  const scene = new THREE.Scene()
  const camera = new THREE.Camera()
  camera.matrixAutoUpdate = false
  camera.matrixWorldAutoUpdate = false
  const localToMercator = new THREE.Matrix4()
  const mapProjection = new THREE.Matrix4()
  /** @type {THREE.WebGLRenderer | undefined} */
  let renderer
  let disposeRoofs

  return {
    id: 'reconstruction-engraving',
    type: 'custom',
    renderingMode: '3d',
    onAdd(map, gl) {
      const landmarks = landmarkModels(eraId)
      if (!landmarks.length) return

      const origin = maplibregl.MercatorCoordinate.fromLngLat([12.335, 45.435])
      const scale = origin.meterInMercatorCoordinateUnits()
      // Model space is east/north/up, whereas Mercator y increases southward.
      localToMercator.makeScale(scale, -scale, scale)
      localToMercator.setPosition(origin.x, origin.y, 0)
      const ink = new THREE.LineBasicMaterial({ color: '#46352b' })
      /** @type {Set<THREE.MeshStandardMaterial>} */
      const engravedMaterials = new Set()
      for (const { id, coordinate, bearing, model } of landmarks) {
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
          const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
          for (const material of materials) {
            if (material instanceof THREE.MeshStandardMaterial && !engravedMaterials.has(material)) {
              if (grade) material.color.set(gradeColors[evidenceGrade(eraId, id, grade)])
              else engrave(material)
              engravedMaterials.add(material)
            }
          }
          const contour = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 27), ink)
          contour.renderOrder = 1
          mesh.add(contour)
        }
        scene.add(model)
      }
      const key = new THREE.DirectionalLight('#fff1d7', 1.48)
      key.position.set(-0.5, -0.4, 0.8)
      const ambient = new THREE.HemisphereLight('#fff6e6', '#aa8872', 1.62)
      ambient.position.set(0, 0, 1)
      scene.add(ambient, key)

      renderer = new THREE.WebGLRenderer({ canvas: map.getCanvas(), context: gl })
      renderer.autoClear = false
      if (!grade) disposeRoofs = attachRoofscape(map, scene, eraId, origin, scale, engrave, onBusy)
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
      renderer.render(scene, camera)
    },
    onRemove() {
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
