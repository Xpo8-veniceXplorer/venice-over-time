// One point cloud marks the edition's people from afar. Nearby, the same placements become animated
// figures grouped by activity and clothing, each with a graded record for the reader.
import maplibregl from 'maplibre-gl'
import {
  BufferAttribute, BufferGeometry, Color, InstancedMesh, MathUtils, Matrix4, Mesh, MeshStandardMaterial, Object3D,
  Points, ShaderMaterial,
} from 'three'
import { figureGeometry, walkingPoseTypes, workHands } from './figure-forms.js'
import { workLoadGeometry } from './early-work-loads.js'
import { workLoad, workStep } from './early-work-motion.js'
import { gradeColors } from './grade-colors.js'
import { personEvidence, personGrade, personPlacement } from './people-evidence.js'
import { unpackPeople } from './people-packing.js'
import { hasPeople, onPeopleShown, peopleShown } from './people-switch.js'
import { releasePath } from './release-path.js'
import { fetchAgain } from './fetch-again.js'

const { MercatorCoordinate } = maplibregl

export { hasPeople, peopleEditionIds } from './people-switch.js'
// Use a dot while a figure is too small to read, and beyond the radius of the detailed meshes.
const peopleDetailZoom = 16.5
export const peopleReach = 600
// A walker can stand this far from its anchor: the longest walk the bake allows, 20 m, with a figure's reach to spare.
const viewPadM = 25

/** @typedef {Pick<import('maplibre-gl').Map, 'getCenter' | 'getZoom' | 'getPixelRatio' | 'on' | 'off' | 'triggerRepaint' | 'project' | 'getCanvas'> &
 *   Partial<Pick<import('maplibre-gl').Map, 'getBounds'>>} PeopleMap */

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
  // A scene replaced while it loads, as when the slider passes its date, leaves the connection to the next one.
  const loading = new AbortController()
  let remove = () => {}
  fetchAgain(releasePath(`/city/people/${eraId}.json`), { signal: loading.signal })
    .then(response => response.ok ? response.json() : Promise.reject(new Error(response.statusText)))
    .then(unpackPeople)
    .then(baked => {
      if (!loading.signal.aborted) remove = mountPeople(map, scene, baked, origin, scale, { grade, ground, settlement })
    })
    .catch(error => {
      if (!loading.signal.aborted) console.error('People for ' + eraId + ' did not load', error)
    })
  return () => {
    loading.abort()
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
  const grip = new Matrix4()
  const byActivity = new Map()
  for (const placement of people.map(personPlacement)) {
    const evidence = personEvidence(record, placement)
    if (!settlement && evidence.conjectural) continue
    // Vary the crowd's clothing without a draw call per person. Keep early cloth in undyed tones.
    const { form, work } = evidence
    const variant = !grade && form.dressTones ? placement.bearing % (form.dressTones.length + 1) : 0
    // A handful of participants have their own gestures and shared load. Everyone else stays instanced by outfit.
    const key = work ? placement.id : variant ? placement.activity + '-' + variant : placement.activity
    if (!byActivity.has(key)) {
      const outfit = variant ? { ...form, colours: { ...form.colours, top: form.dressTones[variant - 1] } } : form
      byActivity.set(key, { form: outfit, work, placements: [] })
    }
    byActivity.get(key).placements.push({ placement, evidence })
  }
  const batches = []
  let dotCount = 0
  for (const [activity, { form, work, placements }] of byActivity) {
    const records = placements.map(({ placement, evidence }) => {
      const anchor = MercatorCoordinate.fromLngLat(placement.coordinate)
      return { x: anchor.x, y: anchor.y, z: ground?.(placement.coordinate) ?? 0, anchor, placement,
        matrix: /** @type {import('three').Matrix4 | undefined} */ (undefined),
        heights: /** @type {number[]} */ ([]), phase: placement.bearing / 360, evidence,
        stepClock: -1, stepElements: new Float64Array(placement.walkM ? 16 : 0), stride: 0, dot: dotCount++, slot: -1, posedClock: -1,
        colour: grade ? new Color(gradeColors[personGrade(evidence, grade)] ?? '#8a8a8a') : undefined }
    })
    const material = new MeshStandardMaterial({ vertexColors: !grade, roughness: 1, flatShading: true })
    const mesh = new InstancedMesh(figureGeometry(form, Boolean(motionPreference || work)), material, records.length)
    const stroke = new Mesh(mesh.geometry, material)
    if (motionPreference || work) {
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
    // The people nearby change as the map moves, so draw the whole batch. Its bounds are dropped when it changes, and the
    // renderer works them out again for sorting, or a pick for its first test, when next needed.
    mesh.frustumCulled = false
    mesh.count = 0
    mesh.visible = false
    mesh.userData.people = []
    scene.add(mesh)
    // As a child of its owner's batch a load follows the same visibility, picking and disposal rules.
    const kind = work && workLoad(work)
    const load = kind ? new InstancedMesh(workLoadGeometry(kind), material, 1) : undefined
    if (load) {
      load.name = `people/load/${kind}`
      load.frustumCulled = false
      load.userData.people = mesh.userData.people
      if (records[0].colour) load.setColorAt(0, records[0].colour)
      mesh.add(load)
    }
    const carrier = Boolean(work) || walkingPoseTypes.includes(form.pose)
    batches.push({ mesh, stroke, records, carrier, load, active: /** @type {number[]} */ ([]), visible: /** @type {typeof records} */ ([]) })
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
  function stepAt(item, distance, turn) {
    step.makeRotationZ(turn).setPosition(0, distance, 0).premultiply(matrixOf(item))
    const { heights } = item
    if (heights.length) {
      const d = Math.abs(distance), j = Math.floor(d)
      step.elements[14] = MathUtils.lerp(heights[j], heights[Math.ceil(d)], d - j)
    }
  }
  /** @param {(typeof batches)[number]['records'][number]} item */
  function walkingStep(item) {
    // The clock stands still while the map moves, so every move until the next frame reuses the step already worked out.
    if (item.stepClock === clock) {
      step.fromArray(item.stepElements)
      return item.stride
    }
    const { placement: { walkM }, evidence: { form: { pose } } } = item
    const { distance, turn, stride } = walkingPose(walkM, timeOf(item.phase), pose === 'cart')
    stepAt(item, distance, turn + (pose === 'yoke' ? 0.12 * stride : 0))
    item.stepClock = clock
    item.stepElements.set(step.elements)
    item.stride = stride
    return stride
  }

  /** Reading the motion setting is slow, so a loop passes it in.
   * @param {(typeof batches)[number]} batch @param {number} i @param {boolean} [motion] */
  function pose({ mesh, stroke, visible, carrier, load }, i, motion = moving()) {
    const item = visible[i]
    item.posedClock = clock
    const { placement: { walkM }, phase, evidence } = item
    const kind = evidence.form.pose
    if (evidence.work) {
      const frame = workStep(evidence.work, item.placement, motion ? clock : null)
      stepAt(item, frame.distance, frame.turn)
      mesh.setMatrixAt(i, step)
      const weights = stroke.morphTargetInfluences
      weights[0] = kind === 'walk' ? frame.stride : frame.stroke * (1 - frame.release)
      if (kind === 'offer') weights[1] = frame.release
      if (kind === 'lower') weights[1] = frame.stride
      if (load) {
        const [, y, z] = workHands(evidence.form, frame.stroke)
        grip.makeTranslation(0, kind === 'offer' ? 0.54 + frame.transfer : y, z)
        load.setMatrixAt(0, grip.premultiply(step))
        load.instanceMatrix.needsUpdate = true
        load.boundingSphere = null
      }
    } else if (!motion) {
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
    lagging = everyone
    if (walkingDots.length) {
      for (const item of walkingDots) positionDot(item, true)
      positions.needsUpdate = true
    }
    for (const batch of batches) {
      const { mesh, active } = batch
      if (!active.length) continue
      for (const i of active) pose(batch, i, true)
      mesh.morphTexture.needsUpdate = true
      // The bounds only sort meshes of one material. Just a load shares its carrier's, so the other bounds may trail by a walk.
      if (batch.carrier) mesh.instanceMatrix.needsUpdate = true
      if (batch.load) mesh.boundingSphere = null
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
      const zoom = map.getZoom()
      const closeScale = zoom > 18 ? 512 * 2 ** zoom * scale : 0
      for (const batch of batches) {
        batch.active.length = 0
        batch.visible.forEach(({ placement }, i) => {
          const { x, y } = map.project(placement.coordinate)
          // A walk may start off-screen. At the closest zoom even a single metre spans 38 px.
          const pad = Math.max(40, (Math.abs(placement.walkM) + 2) * closeScale)
          if (x >= -pad && x <= clientWidth + pad && y >= -pad && y <= clientHeight + pad) batch.active.push(i)
        })
      }
      const inView = viewTest()
      walkingDots = walkers.filter((item, i) => inView(anchors[2 * i], anchors[2 * i + 1]) && shownDots.array[item.dot])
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

  // The map draws at device resolution. Keep the dots round and legible even at a steep pitch. Every person keeps one dot
  // slot, drawn only while the person is not a figure, so a move touches only the people who change between the two.
  const positions = new BufferAttribute(new Float32Array(dotCount * 3), 3)
  const shownDots = new BufferAttribute(new Float32Array(dotCount), 1)
  const colours = new BufferAttribute(new Float32Array(dotCount * 3), 3)
  const walkers = batches.flatMap(({ records }) => records.filter(item => item.placement.walkM))
  // Their anchors side by side, so that a move can pass over the thousands out of view without reading each record.
  const anchors = new Float64Array(walkers.flatMap(({ placement }) => placement.coordinate))
  // On frames already drawn for nearby figures, keep walkers in view beyond 600 m on the same clock.
  let walkingDots = /** @type {typeof walkers} */ ([])
  const everyone = walkers.map((_, i) => i)
  // The walkers whose dots the animation may have left behind the clock, by their place among the walkers.
  let lagging = /** @type {number[]} */ ([])
  const moving = () => Boolean(motionPreference && !motionPreference.matches)
  /** Put a person's dot at their current step, or where they stand. Reading the motion setting is slow, so a loop passes
   * it in. @param {(typeof batches)[number]['records'][number]} item @param {boolean} [motion] */
  function positionDot(item, motion = moving()) {
    item.posedClock = clock
    if (item.placement.walkM && (motion || item.evidence.work)) {
      if (item.evidence.work) {
        const { distance, turn } = workStep(item.evidence.work, item.placement, motion ? clock : null)
        stepAt(item, distance, turn)
      } else walkingStep(item)
      positions.setXYZ(item.dot, step.elements[12], step.elements[13], step.elements[14] + 1.2)
    } else {
      positions.setXYZ(item.dot, (item.x - origin.x) / scale, (origin.y - item.y) / scale, item.z + 1.2)
    }
  }
  for (const { records } of batches) {
    for (const item of records) {
      positionDot(item)
      if (item.colour) colours.setXYZ(item.dot, item.colour.r, item.colour.g, item.colour.b)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', positions)
  geometry.setAttribute('color', colours)
  geometry.setAttribute('shown', shownDots)
  const dots = new Points(geometry, new ShaderMaterial({
    transparent: true, depthWrite: false, vertexColors: true,
    uniforms: { diameter: { value: 0 } },
    vertexShader: `
      uniform float diameter;
      attribute float shown;
      varying vec3 ink;
      void main() {
        // A person drawn as a figure leaves their dot outside the view.
        gl_Position = shown > .5 ? projectionMatrix * modelViewMatrix * vec4(position, 1.) : vec4(2., 2., 2., 1.);
        gl_PointSize = diameter * shown;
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
  dots.visible = false
  scene.add(dots)
  let dotsShown = 0

  /** Write a figure into its slot. @param {(typeof batches)[number]} batch @param {number} i @param {boolean} motion */
  function place(batch, i, motion) {
    const item = batch.visible[i]
    if (!motionPreference || !batch.carrier) batch.mesh.setMatrixAt(i, matrixOf(item))
    if (item.colour) batch.mesh.setColorAt(i, item.colour)
    if (motionPreference || item.evidence.work) pose(batch, i, motion)
    batch.mesh.userData.people[i] = item.evidence
  }
  /** @param {(typeof batches)[number]} batch @param {(typeof batches)[number]['records'][number]} item @param {boolean} motion */
  function show(batch, item, motion) {
    item.slot = batch.visible.push(item) - 1
    place(batch, item.slot, motion)
  }
  /** Fill the leaving figure's slot with the last one.
   * @param {(typeof batches)[number]} batch @param {(typeof batches)[number]['records'][number]} item @param {boolean} motion */
  function hide(batch, item, motion) {
    const last = batch.visible.pop()
    batch.mesh.userData.people.pop()
    if (last !== item) {
      batch.visible[item.slot] = last
      last.slot = item.slot
      place(batch, last.slot, motion)
    }
    item.slot = -1
  }

  /** Whether an anchor is in the part of the map in view. The bounds widen by the longest walk and a figure's reach, since
   * a walker can be in view while its anchor is not. Without bounds, everyone counts as in view. */
  function viewTest() {
    const [[west, south], [east, north]] = map.getBounds?.().toArray() ?? [[-180, -90], [180, 90]]
    const padLat = viewPadM / 111320, padLng = padLat / Math.cos(map.getCenter().lat * Math.PI / 180)
    /** @param {number} lng @param {number} lat */
    return (lng, lat) => lng >= west - padLng && lng <= east + padLng && lat >= south - padLat && lat <= north + padLat
  }
  /** Put the dots that come into view on the current step. The others wait for the move that brings them in. */
  function catchUp() {
    const inView = viewTest()
    const motion = moving()
    lagging = lagging.filter(i => {
      if (!inView(anchors[2 * i], anchors[2 * i + 1])) return true
      const item = walkers[i]
      if (item.posedClock !== clock && shownDots.array[item.dot]) {
        positionDot(item, motion)
        positions.needsUpdate = true
      }
      return false
    })
  }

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
    if (lagging.length) catchUp()
    const key = near ? `${center.lng.toFixed(6)},${center.lat.toFixed(6)}` : enabled ? 'dots' : 'hidden'
    if (!reset && key === last) return
    last = key
    const anchor = MercatorCoordinate.fromLngLat(center)
    const reach = peopleReach * anchor.meterInMercatorCoordinateUnits()
    let dotsChanged = false
    const motion = moving()
    // A figure the animation left behind catches up in view; one beyond it waits for the move that brings it in.
    const inView = viewTest()
    for (const batch of batches) {
      const { mesh, records } = batch
      let changed = reset
      // A new motion setting re-poses every figure in record order and puts every dot back on its step.
      if (reset) {
        for (const item of batch.visible) item.slot = -1
        batch.visible.length = 0
        mesh.userData.people.length = 0
      }
      for (const item of records) {
        const figure = near && (anchor.x - item.x) ** 2 + (anchor.y - item.y) ** 2 <= reach * reach
        if (figure && item.slot < 0) {
          show(batch, item, motion)
          changed = true
        } else if (figure && motionPreference && item.posedClock !== clock) {
          // A figure the animation left out of view since the clock last moved catches up as it comes into view.
          if (inView(item.placement.coordinate[0], item.placement.coordinate[1])) {
            pose(batch, item.slot, motion)
            changed = true
          }
        } else if (!figure && item.slot >= 0) {
          hide(batch, item, motion)
          changed = true
        }
        const dot = enabled && !figure ? 1 : 0
        if (shownDots.array[item.dot] !== dot || (reset && dot)) {
          // A person who turns back into a dot takes the step their figure had reached.
          if (dot) positionDot(item, motion)
          dotsShown += dot - shownDots.array[item.dot]
          shownDots.array[item.dot] = dot
          dotsChanged = true
        }
      }
      if (!changed) continue
      if (mesh.morphTexture) mesh.morphTexture.needsUpdate = true
      mesh.count = batch.visible.length
      mesh.visible = mesh.count > 0
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
      mesh.boundingBox = null
      mesh.boundingSphere = null
    }
    if (dotsChanged) {
      positions.needsUpdate = true
      shownDots.needsUpdate = true
    }
    dots.visible = dotsShown > 0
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
    for (const { mesh, load } of batches) {
      scene.remove(mesh)
      load?.dispose()
      load?.geometry.dispose()
      mesh.dispose()
      mesh.geometry.dispose()
      const material = /** @type {import('three').Material} */ (mesh.material)
      material.dispose()
    }
  }
}
