import maplibregl from 'maplibre-gl'
import { BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, ShaderMaterial } from 'three'

// John the Deacon records the palace and San Marco repaired after 976. Only the eastern tower is
// named in the account of Otto III's visit. Use the edition's own plans, including the c. 1100 cut
// around the new basilica. The other towers and the possible surviving atrium stay on the ground.
function planRings({ geometry, properties: { id, kind, height } }) {
  if (kind !== 'surface' || height !== 0) return []
  if (id === 'ducal-castrum-towers') {
    const east = ([ring]) => Math.max(...ring.map(([lng]) => lng))
    return geometry.coordinates.reduce((a, b) => east(a) > east(b) ? a : b)
  }
  return ['ducal-castrum', 'ducal-castrum-hall', 'ducal-first-dorigo'].includes(id) ? geometry.coordinates : []
}

// Both vertices of a stroke sit on the plan. The ink fades over a fixed distance on screen when
// the map tilts, so no elevation, roof, shadow or picking surface is added to the reconstruction.
export function attachDucalPresence(map, scene, origin, scale, features, ground = undefined) {
  const positions = []
  const ends = []
  const indices = []
  for (const ring of features.flatMap(planRings)) {
    for (const [i, point] of ring.entries()) {
      const p = maplibregl.MercatorCoordinate.fromLngLat(point)
      const x = (p.x - origin.x) / scale
      const y = (origin.y - p.y) / scale
      const z = ground?.(point) ?? 0
      const next = ends.length
      positions.push(x, y, z, x, y, z)
      ends.push(0, 1)
      if (i) indices.push(next - 2, next, next + 1, next - 2, next + 1, next - 1)
    }
  }
  if (!positions.length) return

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('strokeEnd', new Float32BufferAttribute(ends, 1))
  geometry.setIndex(indices)
  const material = new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide, forceSinglePass: true,
    uniforms: { rise: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute float strokeEnd;
      uniform float rise;
      varying float fade;
      void main() {
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position.y += strokeEnd * rise * gl_Position.w;
        fade = 1.0 - strokeEnd;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float fade;
      void main() {
        gl_FragColor = vec4(0.27, 0.19, 0.14, 0.58 * fade * fade);
      }
    `,
  })
  const ink = new Mesh(geometry, material)
  ink.onBeforeRender = () => {
    const pixels = 32 * Math.min(1, 2 ** (map.getZoom() - 17))
    const tilt = Math.sin(map.getPitch() * Math.PI / 180)
    material.uniforms.rise.value = 2 * pixels * tilt / Math.max(1, map.getCanvas().clientHeight)
  }
  scene.add(ink)
}
