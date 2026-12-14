// One point cloud marks the edition's people from afar. Nearby, the same placements become animated
// figures grouped by activity and clothing, each with a graded record for the reader.
import maplibregl from 'maplibre-gl'
import {
  BufferAttribute, BufferGeometry, Color, InstancedMesh, MathUtils, Matrix4, Mesh, MeshStandardMaterial, Object3D,
  Points, ShaderMaterial,
} from 'three'
import { figureGeometry, walkingPoseTypes } from './figure-forms.js'
import { gradeColors } from './grade-colors.js'
import { personEvidence, personGrade, personPlacement } from './people-evidence.js'
import { hasPeople, onPeopleShown, peopleShown } from './people-switch.js'
import { releasePath } from './release-path.js'

const { MercatorCoordinate } = maplibregl

export { hasPeople, peopleEditionIds } from './people-switch.js'
// Use a dot while a figure is too small to read, and beyond the radius of the detailed meshes.
const peopleDetailZoom = 16.5
export const peopleReach = 600

/** @typedef {Pick<import('maplibre-gl').Map, 'getCenter' | 'getZoom' | 'getPixelRatio' | 'on' | 'off' | 'triggerRepaint' | 'project' | 'getCanvas'>} PeopleMap */

/** Walk the checked line both ways, turning on the spot at each end. A full stride covers one metre.
 * @param {number} walkM Signed distance along the figure's bearing. @param {number} time @param {boolean} cart */
export function walkingPose(walkM, time, cart) {
  const length = Math.abs(walkM)
  const leg = length + (cart ? 2.2 : 1.3)
  const back = time % (2 * leg) >= leg
  const t = time % leg
  const travel = Math.min(t, length)
  const distance = Math.sign(walkM) * (back ? length - travel : travel)
  const turn = Math.PI * (Number(back !== (walkM < 0)) + MathUtils.smoothstep(t, length, leg))
  return { distance, turn, stride: Math.sin(2 * Math.PI * travel) }
}

/**
 * Stand the edition's people on its ground.
 * @param {PeopleMap} map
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
 * @param {PeopleMap} map
 * @param {import('three').Scene} scene
 * @param {{record: any, people: any[][]}} baked
 * @param {import('maplibre-gl').MercatorCoordinate} origin
 * @param {number} scale
 * @param {{grade?: string, ground?: (lngLat: number[]) => number, settlement: boolean}} options
 */
export function mountPeople(map, scene, { record, people }, origin, scale, { grade, ground, settlement }) {
  const transform = new Object3D()
  const motionPreference = !grade && typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : undefined
  const step = new Matrix4()
  const byActivity = new Map()
  for (const placement of people.map(personPlacement)) {
    // The people of the conjectural settlement's plots, landings and houses go with it.
    if (!settlement && ['plots', 'landings', 'houses'].includes(record.rules[placement.rule]?.anchors)) continue
    // Vary the crowd's clothing without a draw call per person. Keep early cloth in undyed tones.
    const form = record.activities[placement.activity].form
    const variant = !grade && form.dressTones ? placement.bearing % (form.dressTones.length + 1) : 0
    const key = variant ? placement.activity + '-' + variant : placement.activity
    if (!byActivity.has(key)) {
      const outfit = variant ? { ...form, colours: { ...form.colours, top: form.dressTones[variant - 1] } } : form
      byActivity.set(key, { form: outfit, placements: [] })
    }
    byActivity.get(key).placements.push(placement)
  }
  const batches = []
  for (const [activity, { form, placements }] of byActivity) {
    const records = placements.map(placement => {
      const anchor = MercatorCoordinate.fromLngLat(placement.coordinate)
      const evidence = personEvidence(record, placement)
      return { x: anchor.x, y: anchor.y, z: ground?.(placement.coordinate) ?? 0, anchor, placement,
        matrix: /** @type {import('three').Matrix4 | undefined} */ (undefined),
        heights: /** @type {number[]} */ ([]), phase: placement.bearing / 360, evidence,
        stepClock: -1, stepElements: new Float64Array(placement.walkM ? 16 : 0), stride: 0,
        colour: grade ? new Color(gradeColors[personGrade(evidence, grade)] ?? '#8a8a8a') : undefined }
    })
    const material = new MeshStandardMaterial({ vertexColors: !grade, roughness: 1, flatShading: true })
    const mesh = new InstancedMesh(figureGeometry(form, Boolean(motionPreference)), material, records.length)
    const stroke = new Mesh(mesh.geometry, material)
    if (motionPreference) {
      // Size the pose texture before reducing the count to just the people nearby.
      mesh.setMorphAt(0, stroke)
      // Three's instanced raycast applies the matrix but omits the pose. Pick the moving limbs too.
      mesh.raycast = (ray, hits) => {
        for (let i = 0; i < mesh.count; i++) {
          mesh.getMatrixAt(i, stroke.matrixWorld).premultiply(mesh.matrixWorld)
          mesh.getMorphAt(i, stroke)
          const first = hits.length
          stroke.raycast(ray, hits)
          for (let j = first; j < hits.length; j++) {
            hits[j].object = mesh
            hits[j].instanceId = i
          }
        }
      }
    }
    mesh.name = `people/${activity}`
    mesh.count = 0
    mesh.visible = false
    mesh.userData.people = []
    scene.add(mesh)
    const carrier = walkingPoseTypes.includes(form.pose)
    batches.push({ mesh, stroke, records, carrier, active: /** @type {number[]} */ ([]), visible: /** @type {typeof records} */ ([]) })
  }

  /** Cache the placement and elevation samples for both representations on first use.
   * @param {(typeof batches)[number]['records'][number]} item */
  function matrixOf(item) {
    if (!item.matrix) {
      const { anchor, placement } = item
      transform.position.set((anchor.x - origin.x) / scale, (origin.y - anchor.y) / scale, item.z)
      // The figure faces along its model y axis; a bearing turns it clockwise from north.
      transform.rotation.z = MathUtils.degToRad(-placement.bearing)
      transform.scale.setScalar(anchor.meterInMercatorCoordinateUnits() / scale)
      transform.updateMatrix()
      item.matrix = transform.matrix.clone()
      // Sample the early relief just once per metre, never in the animation loop.
      if (ground && placement.walkM && motionPreference) {
        item.heights.push(transform.position.z)
        for (let i = 1; i <= Math.abs(placement.walkM); i++) {
          const d = Math.sign(placement.walkM) * i * anchor.meterInMercatorCoordinateUnits()
          const point = new MercatorCoordinate(anchor.x - d * Math.sin(transform.rotation.z), anchor.y - d * Math.cos(transform.rotation.z))
          item.heights.push(ground(point.toLngLat().toArray()))
        }
      }
    }
    return item.matrix
  }

  let clock = 0
  // The clock pauses during a zoom. Use the very same step for the last frame of a dot and the first of a mesh.
  const timeOf = phase => clock * (0.8 + 0.3 * phase) + phase * 8
  /** @param {(typeof batches)[number]['records'][number]} item */
  function walkingStep(item) {
    // The clock stands still while the map moves, so every move until the next frame reuses the step already worked out.
    if (item.stepClock === clock) {
      step.fromArray(item.stepElements)
      return item.stride
    }
    const { heights, placement: { walkM }, evidence: { form: { pose } } } = item
    const { distance, turn, stride } = walkingPose(walkM, timeOf(item.phase), pose === 'cart')
    step.makeRotationZ(turn + (pose === 'yoke' ? 0.12 * stride : 0)).setPosition(0, distance, 0).premultiply(matrixOf(item))
    if (heights.length) {
      const d = Math.abs(distance), j = Math.floor(d)
      step.elements[14] = MathUtils.lerp(heights[j], heights[Math.ceil(d)], d - j)
    }
    item.stepClock = clock
    item.stepElements.set(step.elements)
    item.stride = stride
    return stride
  }

  /** @param {(typeof batches)[number]} batch @param {number} i */
  function pose({ mesh, stroke, visible, carrier }, i) {
    const item = visible[i]
    const { placement: { walkM }, phase, evidence } = item
    const kind = evidence.form.pose
    if (motionPreference.matches) {
      if (carrier) mesh.setMatrixAt(i, matrixOf(item))
      stroke.morphTargetInfluences[0] = 0
    } else if (walkM) {
      stroke.morphTargetInfluences[0] = walkingStep(item)
      mesh.setMatrixAt(i, step)
    } else {
      // Work in place. Carriers without a clear walk shift their weight under the load.
      const beat = Math.sin(timeOf(phase) * (kind === 'kneel' ? 4 : kind === 'hoe' ? 2.5 : 1.5))
      if (carrier) {
        mesh.setMatrixAt(i, step.makeRotationZ(beat * 0.16).premultiply(matrixOf(item)))
        stroke.morphTargetInfluences[0] = 0
      } else {
        stroke.morphTargetInfluences[0] = (1 + beat) / 2
      }
    }
    mesh.setMorphAt(i, stroke)
  }

  // Use frames the map already draws. Only a settled, otherwise still map needs a new frame for people.
  const before = scene.onBeforeRender
  let timer, requested = 0, slow = 0, lastFrame = 0
  let dirty = true, running = false
  function pause() {
    clearTimeout(timer)
    requested = 0
    running = false
    scene.onBeforeRender = before
  }
  function tick() {
    const now = performance.now()
    if (now - lastFrame < 80) return
    clock += Math.min(0.2, (now - lastFrame) / 1000)
    lastFrame = now
    if (walkingDots.size) {
      walkingDots.forEach(positionDot)
      positions.needsUpdate = true
    }
    for (const batch of batches) {
      const { mesh, active } = batch
      if (!active.length) continue
      for (const i of active) pose(batch, i)
      mesh.morphTexture.needsUpdate = true
      if (batch.carrier) {
        mesh.instanceMatrix.needsUpdate = true
        mesh.computeBoundingSphere()
      }
    }
  }
  function idle() {
    if (requested) {
      slow = performance.now() - requested > 100 ? slow + 1 : 0
      requested = 0
    }
    if (slow >= 8) return pause()
    if (dirty) {
      dirty = false
      if (motionPreference.matches || document.hidden) return
      const { clientWidth, clientHeight } = map.getCanvas()
      for (const batch of batches) {
        batch.active.length = 0
        batch.visible.forEach(({ placement }, i) => {
          const { x, y } = map.project(placement.coordinate)
          // Include a walk just inside the edge of the canvas.
          if (x >= -40 && x <= clientWidth + 40 && y >= -40 && y <= clientHeight + 40) batch.active.push(i)
        })
      }
      running = batches.some(batch => batch.active.length)
      if (!running) return
      lastFrame = performance.now()
      scene.onBeforeRender = tick
    }
    if (!running) return
    clearTimeout(timer)
    timer = setTimeout(() => {
      requested = performance.now()
      map.triggerRepaint()
    }, 100)
  }

  // The map draws at device resolution. Keep the dots round and legible even at a steep pitch.
  const positions = new BufferAttribute(new Float32Array(people.length * 3), 3)
  // On frames already drawn for nearby figures, keep walkers beyond 600 m on the same clock.
  const walkingDots = new Map()
  function positionDot(item, index) {
    walkingStep(item)
    positions.setXYZ(index, step.elements[12], step.elements[13], step.elements[14] + 1.2)
  }
  const colours = new BufferAttribute(new Float32Array(people.length * 3), 3)
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', positions)
  geometry.setAttribute('color', colours)
  const dots = new Points(geometry, new ShaderMaterial({
    transparent: true, depthWrite: false, vertexColors: true,
    uniforms: { diameter: { value: 0 } },
    vertexShader: `
      uniform float diameter;
      varying vec3 ink;
      void main() {
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        gl_PointSize = diameter;
        ink = color;
      }`,
    fragmentShader: `
      varying vec3 ink;
      void main() {
        float edge = smoothstep(.28, .5, distance(gl_PointCoord, vec2(.5)));
        gl_FragColor = vec4(ink, 1. - edge);
        #include <colorspace_fragment>
      }`,
  }))
  dots.name = 'people/dots'
  dots.frustumCulled = false
  scene.add(dots)

  let last = ''
  function refresh(reset = false) {
    pause()
    slow = 0
    dirty = true
    const zoom = map.getZoom()
    const center = map.getCenter()
    const enabled = peopleShown()
    const near = enabled && zoom >= peopleDetailZoom
    const diameter = 2.25 + 0.75 * MathUtils.smoothstep(zoom, 12, peopleDetailZoom)
    dots.material.uniforms.diameter.value = map.getPixelRatio() * diameter
    const key = near ? `${center.lng.toFixed(6)},${center.lat.toFixed(6)}` : enabled ? 'dots' : 'hidden'
    if (!reset && key === last) return
    last = key
    const anchor = MercatorCoordinate.fromLngLat(center)
    const reach = peopleReach * anchor.meterInMercatorCoordinateUnits()
    let count = 0
    walkingDots.clear()
    for (const batch of batches) {
      const { mesh, records, visible } = batch
      const shown = []
      if (enabled) for (const item of records) {
        const { x, y, z, colour } = item
        if (near && (anchor.x - x) ** 2 + (anchor.y - y) ** 2 <= reach * reach) {
          shown.push(item)
        } else {
          if (item.placement.walkM && motionPreference && !motionPreference.matches) {
            positionDot(item, count)
            if (near) walkingDots.set(count, item)
          } else {
            positions.setXYZ(count, (x - origin.x) / scale, (origin.y - y) / scale, z + 1.2)
          }
          if (colour) colours.setXYZ(count, colour.r, colour.g, colour.b)
          count++
        }
      }
      if (!reset && shown.length === visible.length && shown.every((item, i) => item === visible[i])) continue
      batch.visible = shown
      shown.forEach((item, i) => {
        if (!motionPreference || !batch.carrier) mesh.setMatrixAt(i, matrixOf(item))
        if (item.colour) mesh.setColorAt(i, item.colour)
        if (motionPreference) pose(batch, i)
      })
      if (mesh.morphTexture) mesh.morphTexture.needsUpdate = true
      mesh.count = shown.length
      mesh.visible = shown.length > 0
      mesh.userData.people = shown.map(({ evidence }) => evidence)
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
      mesh.computeBoundingBox()
      mesh.computeBoundingSphere()
    }
    geometry.setDrawRange(0, count)
    dots.visible = count > 0
    positions.needsUpdate = true
    if (grade) colours.needsUpdate = true
    map.triggerRepaint()
  }
  const update = () => refresh()
  const preference = () => document.hidden ? pause() : refresh(true)
  if (motionPreference) {
    map.on('idle', idle)
    motionPreference.addEventListener('change', preference)
    document.addEventListener('visibilitychange', preference)
  }
  map.on('move', update)
  const unsubscribe = onPeopleShown(update)
  update()

  return () => {
    pause()
    if (motionPreference) {
      map.off('idle', idle)
      motionPreference.removeEventListener?.('change', preference)
      document.removeEventListener('visibilitychange', preference)
    }
    map.off('move', update)
    unsubscribe()
    scene.remove(dots)
    geometry.dispose()
    dots.material.dispose()
    for (const { mesh } of batches) {
      scene.remove(mesh)
      mesh.dispose()
      mesh.geometry.dispose()
      const material = /** @type {import('three').Material} */ (mesh.material)
      material.dispose()
    }
  }
}
