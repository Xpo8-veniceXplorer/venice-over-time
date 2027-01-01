import faceGroups from './rialto-coppi-faces.json' with { type: 'json' }
import { appearanceFor } from './period-materials.js'

export const rialtoCoppiChunk = '0_0'
const tile = 'clay-roof-tile'

/** @param {string} eraId */
export function hasRialtoCoppi(eraId) {
  return (eraId === '1500' || eraId === 'c1729' || eraId === 'today') && appearanceFor(eraId).roof.value === tile
}

/** @param {string} key */
function planeBasis(key) {
  const [x, y, z, bx, by, bz, cx, cy, cz] = key.split(',').map(Number)
  const ax = bx - x
  const ay = by - y
  const az = bz - z
  const dx = cx - x
  const dy = cy - y
  const dz = cz - z
  const nx = ay * dz - az * dy
  const ny = az * dx - ax * dz
  const nz = ax * dy - ay * dx
  const horizontal = Math.hypot(nx, ny)
  const length = Math.hypot(horizontal, nz)
  const east = nx / horizontal
  const north = ny / horizontal
  // x runs along the eave. y runs down the true pitched surface.
  return { x, y, z, east, north, cosine: nz / length, sine: horizontal / length }
}

/** @param {number[] | Int32Array | Float32Array} values @param {number} offset @param {number} scale */
function faceKey(values, offset, scale) {
  return values.slice(offset, offset + 9).map(value => value * scale).join(',')
}

/**
 * Exact baked triangles from the two Rialto roof groups studied in the trial.
 * The largest triangle in each plane supplies one basis for all its triangles,
 * so the 1/16 m source quantization cannot give each triangle its own phase.
 *
 * @param {number[] | Float32Array} positions
 * @param {[number, number, number, number[] | Int32Array, number[] | Int32Array, string?][]} batches
 * @param {string} eraId
 * @param {number} edition
 * @param {number} quantization
 */
export function rialtoCoppiCoordinates(positions, batches, eraId, edition, quantization) {
  const planes = new Map()
  const anchors = new Set()
  // Each edition keys its own triangles: the walls' heights differ between 1500 and c. 1729.
  for (const keys of faceGroups[eraId === 'today' || eraId === 'c1729' ? eraId : '1500']) {
    const plane = planeBasis(keys[0])
    for (const key of keys) {
      planes.set(key, plane)
      anchors.add(Number(key.slice(0, key.indexOf(','))))
    }
  }

  // A keyed roof can have explicit material evidence independently of its colour.
  for (const [first, last, , vertices, , id] of batches) {
    if (!id || edition < first || edition > last || appearanceFor(eraId, id).roof.value === tile) continue
    for (let i = 0; i < vertices.length; i += 9) {
      if (anchors.has(vertices[i])) planes.delete(faceKey(vertices, i, 1))
    }
  }

  let coordinates
  for (let i = 0; i < positions.length; i += 9) {
    if (!anchors.has(positions[i] * quantization)) continue
    const plane = planes.get(faceKey(positions, i, quantization))
    if (!plane) continue
    coordinates ??= new Float32Array(positions.length)
    for (let j = i; j < i + 9; j += 3) {
      const x = positions[j] - plane.x / quantization
      const y = positions[j + 1] - plane.y / quantization
      const z = positions[j + 2] - plane.z / quantization
      coordinates[j] = x * -plane.north + y * plane.east
      coordinates[j + 1] = (x * plane.east + y * plane.north) * plane.cosine - z * plane.sine
      coordinates[j + 2] = 1
    }
  }
  return coordinates
}

const fragment = `
  uniform float coppiFade;
  varying vec3 vCoppi;

  float coppiWave(float cycles, float footprint) {
    return (1.0 - smoothstep(0.29, 0.49, footprint)) * cos(6.2831853 * cycles);
  }

  float coppiVariation(vec2 cell) {
    vec3 value = fract(vec3(cell.xyx) * 0.1031);
    value += dot(value, value.yzx + 33.33);
    return fract((value.x + value.y) * value.z) - 0.5;
  }

  float coppiShade(vec2 metres) {
    vec2 courses = metres / vec2(0.23, 0.34);
    vec2 footprint = max(abs(dFdx(courses)), abs(dFdy(courses)));
    float capDetail = 1.0 - smoothstep(0.29, 0.49, footprint.x);
    float caps = capDetail * cos(6.2831853 * courses.x);
    float overlap = coppiWave(courses.y + 0.10 * caps, footprint.y + 0.63 * footprint.x * capDetail);

    // Broader tonal variation stays visible when individual coppi fall below
    // pixel size. Its own derivative bounds the fading of this variation.
    vec2 wear = metres / vec2(0.90, 1.35);
    vec2 wearPixel = fwidth(wear);
    vec2 cell = floor(wear);
    vec2 blend = smoothstep(vec2(0.0), vec2(1.0), fract(wear));
    float low = mix(coppiVariation(cell), coppiVariation(cell + vec2(1.0, 0.0)), blend.x);
    float high = mix(coppiVariation(cell + vec2(0.0, 1.0)), coppiVariation(cell + 1.0), blend.x);
    float weathering = mix(low, high, blend.y) * (1.0 - smoothstep(0.35, 0.65, max(wearPixel.x, wearPixel.y)));
    return 0.093 * caps + 0.045 * overlap + 0.17 * weathering;
  }
`

/** @param {import('three').MeshStandardMaterial} base */
export function rialtoCoppiMaterial(base) {
  const material = base.clone()
  const fade = { value: 0 }
  material.onBeforeCompile = shader => {
    shader.uniforms.coppiFade = fade
    shader.vertexShader = `attribute vec3 coppi;
      varying vec3 vCoppi;
      ${shader.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vCoppi = coppi;')
    shader.fragmentShader = (fragment + shader.fragmentShader).replace('#include <color_fragment>', `
      #include <color_fragment>
      if (vCoppi.z > 0.5) {
        diffuseColor.rgb *= 1.0 + coppiFade * coppiShade(vCoppi.xy);
      }
    `)
  }
  material.customProgramCacheKey = () => 'rialto-coppi'
  return { material, fade }
}
