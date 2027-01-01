// The edition's boats on the water of the 3D city: one instanced mesh for each vessel type, state and detail, read from
// the placements scripts/boats.mjs bakes into public/city/boats/<edition>.json. Large vessels show from afar; small boats
// only near the map centre once the city is close enough for them to read. Each instance carries its graded record for
// the reader. In the plain view the boats rock on the water, and a boat under way whose type has a
// speed and which has a baked route travels it, rowing, with its wake behind it (src/boat-motion.js).
import maplibregl from 'maplibre-gl'
import {
  AdditiveBlending, Box3, Color, DataTexture, InstancedBufferAttribute, InstancedMesh,
  LinearFilter, LinearMipmapLinearFilter, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PlaneGeometry,
  Sphere, Vector3,
} from 'three'
import { boatGeometry } from './boat-forms.js'
import { boatEvidence, boatGrade, boatPlacement, islandBoatAreas } from './boat-evidence.js'
import {
  boatDetail, boatPose, boatRoute, boatSpeed, boatsAnimate, highDetailMinZoom, idShare, kelvinAngle, rowingInfluence,
  slowFrames, speedUp, swayFrequency, swayShare, tooSlowToAnimate,
} from './boat-motion.js'
import { boatEditionIds, loadBoatRecord } from './boat-records.js'
import { gradeColors } from './grade-colors.js'
import { quayDepth } from './ground-relief.js'
import { releasePath } from './release-path.js'
import { fetchAgain } from './fetch-again.js'

const { MercatorCoordinate } = maplibregl

// A device found too slow to draw the moving boats keeps them still for the rest of the page's life, in every edition.
let slowDevice = false

// Looking straight down, MapLibre sets its far plane barely beyond the map's ground, which would cut off the floors of
// boats on the water below the quays. A boat's depth is kept just inside the far plane, which changes no other view.
const farChunk = '#include <project_vertex>'
/** @param {{vertexShader: string}} shader */
function keepBeforeFar(shader) {
  shader.vertexShader = shader.vertexShader.replace(farChunk, `${farChunk}
gl_Position.z = min(gl_Position.z, 0.99999 * gl_Position.w);`)
}

// Vessels this long read from the whole city; smaller boats only within `smallBoatsReach` of the centre, from
// `smallBoatsMinZoom`, as a gondola is under a pixel wide below it. Either is drawn only within this many metres of
// the view, enough for the longest vessel lying across its edge.
export const largeBoatM = 20
export const smallBoatsMinZoom = 15.5
export const smallBoatsReach = 700
// The island fleets are sparse enough to see the traffic across the whole of Murano or Burano.
const islandBoatsMinZoom = 14
const islandBoatsReach = 1100
const viewMarginM = 60

/** Whether an edition has boats to draw. @param {string} eraId */
export const hasBoats = eraId => boatEditionIds.includes(eraId)

// Each state is its own mesh: moored or at a berth, or under way with its crew aboard, its sails set in open water.
/** @type {Record<string, import('./boat-forms.js').BoatOptions>} */
const states = { moored: {}, 'under-way': { underWay: true, sails: 'furled' }, 'under-sail': { underWay: true, sails: 'set' } }
/** @param {import('./boat-evidence.js').BoatPlacement} placement */
const stateOf = placement => placement.rule !== 'under-way' ? 'moored' : placement.water === 'open' ? 'under-sail' : 'under-way'
const details = /** @type {const} */ (['high', 'low'])

// The boats move at most 30 times a second, whatever the display's rate; a frame may come this early for its jitter.
const frameMs = 1000 / 30
const frameJitterMs = 2
// Wakes lie just above the water.
const wakeLift = 0.05
// Pale broken water, added to the water's own colour, a faster boat's wake the brighter.
const foam = new Color('#ece8e0')
const fullWakeSpeed = 3
// The most a boat heaves, in metres, rolls and pitches, in radians, in open water.
const heaveM = 0.04
const rollRad = 0.035
const pitchRad = 0.0175
const strokeStart = Object.assign(new Mesh(), { morphTargetInfluences: [0] })

/**
 * Float the edition's boats at the water's level, below the quays.
 * @param {Pick<import('maplibre-gl').Map, 'getBounds' | 'getCenter' | 'getZoom' | 'on' | 'off' | 'triggerRepaint'>} map
 * @param {import('three').Scene} scene
 * @param {string} eraId
 * @param {import('maplibre-gl').MercatorCoordinate} origin
 * @param {number} scale
 * @param {{grade?: string, waterZ?: number}} [options] The inspected attribute, which colours each boat by its grade
 *   and keeps it still, and the water's height in the scene, by default the foot of the city's quay walls.
 * @returns {() => void}
 */
export function attachBoats(map, scene, eraId, origin, scale, { grade, waterZ = -quayDepth } = {}) {
  if (!hasBoats(eraId)) return () => {}
  // A scene replaced while it loads, as when the slider passes its date, leaves the connection to the next one.
  const loading = new AbortController()
  let remove = () => {}
  const placements = fetchAgain(releasePath(`/city/boats/${eraId}.json`), { signal: loading.signal })
    .then(response => response.ok ? response.json() : Promise.reject(new Error(response.statusText)))
  Promise.all([loadBoatRecord(eraId), placements]).then(([record, { boats, routes = {} }]) => {
    if (!loading.signal.aborted) remove = mountBoats(map, scene, record, origin, scale, boats, routes, grade, waterZ)
  }).catch(error => {
    if (!loading.signal.aborted) console.error('Boats for ' + eraId + ' did not load', error)
  })
  return () => {
    loading.abort()
    remove()
  }
}

/**
 * @typedef {object} Boat
 * @property {string} id
 * @property {number} x Its shipped place in the scene.
 * @property {number} y
 * @property {number} ratio Scene units to the metre at its place.
 * @property {import('three').Matrix4} matrix Its shipped place and heading.
 * @property {ReturnType<typeof boatEvidence>} evidence
 * @property {Color | undefined} colour Its grade's colour in an inspection.
 * @property {number[]} sway How it rocks: its phase, its share of the most a boat rocks, and how often, in hertz.
 * @property {import('./boat-motion.js').BoatRoute | undefined} route
 * @property {ReturnType<typeof boatPose> | undefined} [pose]
 */

/**
 * @param {Parameters<typeof attachBoats>[0]} map @param {import('three').Scene} scene @param {any} record
 * @param {import('maplibre-gl').MercatorCoordinate} origin @param {number} scale @param {any[]} rows
 * @param {Record<string, number[][]>} routes @param {string | undefined} grade @param {number} waterZ
 */
function mountBoats(map, scene, record, origin, scale, rows, routes, grade, waterZ) {
  const transform = new Object3D()
  const time = { value: 0 }
  /** @param {number} lng @param {number} lat */
  const scenePoint = (lng, lat) => {
    const point = MercatorCoordinate.fromLngLat([lng, lat])
    return [(point.x - origin.x) / scale, (origin.y - point.y) / scale]
  }

  // A boat rocks on the water in its vertex shader, about its waterline amidships, its normals with it.
  const rockChunks = ['#include <common>', '#include <defaultnormal_vertex>', '#include <project_vertex>']
  /** @param {{vertexShader: string, uniforms: Record<string, {value: unknown}>}} shader */
  function rock(shader) {
    if (!rockChunks.every(chunk => shader.vertexShader.includes(chunk))) return
    shader.uniforms.uTime = time
    shader.vertexShader = shader.vertexShader
      .replace(rockChunks[0], `${rockChunks[0]}
attribute vec3 boatSway;
uniform float uTime;`)
      .replace(rockChunks[1], `float boatPhase = 6.2831853 * boatSway.z * uTime + boatSway.x;
float boatRoll = boatSway.y * ${rollRad} * sin(0.83 * boatPhase + 1.9);
float boatPitch = boatSway.y * ${pitchRad} * sin(1.27 * boatPhase + 0.6);
mat3 boatRock = mat3(1.0, 0.0, 0.0, 0.0, cos(boatRoll), sin(boatRoll), 0.0, -sin(boatRoll), cos(boatRoll))
  * mat3(cos(boatPitch), 0.0, -sin(boatPitch), 0.0, 1.0, 0.0, sin(boatPitch), 0.0, cos(boatPitch));
objectNormal = boatRock * objectNormal;
${rockChunks[1]}`)
      .replace(rockChunks[2], `transformed = boatRock * transformed;
transformed.z += boatSway.y * ${heaveM} * sin(boatPhase);
${rockChunks[2]}`)
    keepBeforeFar(shader)
  }
  // Matte finishes and the glossy lacquer and ironwork; one plain material in an inspection.
  const materials = () => {
    if (grade) return Object.assign(new MeshStandardMaterial({ roughness: 1 }), { onBeforeCompile: keepBeforeFar })
    return [0.85, 0.3].map(roughness => Object.assign(new MeshStandardMaterial({ vertexColors: true, roughness, metalness: 0 }),
      { onBeforeCompile: rock }))
  }

  /** @param {import('three').BufferGeometry} geometry @param {number} capacity @param {string} name */
  function boatMesh(geometry, capacity, name) {
    const mesh = new InstancedMesh(geometry, materials(), capacity)
    if (!grade) geometry.setAttribute('boatSway', new InstancedBufferAttribute(new Float32Array(capacity * 3), 3))
    // The rowers' pose for each instance, made while the mesh holds them all.
    if (geometry.morphAttributes.position) for (let i = 0; i < capacity; i++) mesh.setMorphAt(i, strokeStart)
    mesh.name = name
    mesh.count = 0
    mesh.visible = false
    mesh.userData.boats = []
    scene.add(mesh)
    return mesh
  }

  /** @type {Map<string, import('./boat-evidence.js').BoatPlacement[]>} */
  const byGroup = new Map()
  for (const placement of rows.map(boatPlacement)) {
    const key = placement.type + '/' + stateOf(placement)
    if (!byGroup.has(key)) byGroup.set(key, [])
    byGroup.get(key).push(placement)
  }
  const groups = [...byGroup].map(([key, placements]) => {
    const [type, state] = key.split('/')
    const form = record.types[type].form
    /** @type {Boat[]} */
    const boats = placements.map(placement => {
      const [x, y] = scenePoint(...placement.coordinate)
      const ratio = MercatorCoordinate.fromLngLat(placement.coordinate).meterInMercatorCoordinateUnits() / scale
      const heading = MathUtils.degToRad(90 - placement.bearing)
      transform.position.set(x, y, waterZ)
      transform.rotation.z = heading
      transform.scale.setScalar(ratio)
      transform.updateMatrix()
      const evidence = boatEvidence(record, placement)
      // An inspection keeps every boat at its shipped place.
      const path = grade || placement.rule !== 'under-way' ? undefined : routes[placement.id]
      const route = path && boatRoute(path.map(([lng, lat]) => scenePoint(lng, lat)), path.map(([, , clearM]) => clearM * ratio), {
        length: form.lengthM * ratio, start: [x, y], heading,
        speed: form.speedKmh && boatSpeed(placement.id, form.speedKmh) * speedUp * ratio,
      })
      return {
        id: placement.id, x, y, ratio, matrix: transform.matrix.clone(), evidence, route,
        colour: grade ? new Color(gradeColors[boatGrade(evidence, grade)] ?? '#8a8a8a') : undefined,
        sway: [2 * Math.PI * idShare(placement.id, 5), swayShare(placement.water, Boolean(route), form.lengthM),
          swayFrequency(placement.id, form.lengthM)],
      }
    })
    const geometries = Object.fromEntries(details.map(detail => [detail, boatGeometry(form, { ...states[state], detail })]))
    const meshes = Object.fromEntries(details.map(detail => [detail, boatMesh(geometries[detail], boats.length, `boats/${key}/${detail}`)]))
    const movers = boats.filter(({ route }) => route)
    // Picking and culling test a mesh's bounding sphere, which covers its moving boats' whole routes, so it is not
    // recomputed as they move.
    let moverSphere
    if (movers.length) {
      geometries.high.computeBoundingSphere()
      const { center, radius } = geometries.high.boundingSphere
      const box = new Box3()
      for (const { route } of movers) for (const [x, y] of route.points) box.expandByPoint(new Vector3(x, y, waterZ))
      moverSphere = box.expandByScalar((center.length() + radius + form.beamM) * Math.max(...movers.map(({ ratio }) => ratio)))
        .getBoundingSphere(new Sphere())
    }
    return {
      large: form.lengthM >= largeBoatM, form, meshes, movers, moverSphere,
      still: boats.filter(({ route }) => !route), shown: { high: [], low: [] }, dirty: true,
    }
  })

  // Each moving boat's wake: the arms running back from its bow at Kelvin's angle, and the wash behind its stern.
  const moverCount = groups.reduce((sum, { movers }) => sum + movers.length, 0)
  const wakes = moverCount && !grade ? [kelvinWake(), sternWash()].map(texture => {
    const mesh = new InstancedMesh(new PlaneGeometry(1, 1).translate(-0.5, 0, 0),
      Object.assign(new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, blending: AdditiveBlending }),
        { onBeforeCompile: keepBeforeFar }), moverCount)
    mesh.setColorAt(0, foam)
    mesh.count = 0
    mesh.visible = false
    mesh.frustumCulled = false
    mesh.raycast = () => {}
    scene.add(mesh)
    return mesh
  }) : []
  const [kelvin, wash] = wakes
  const tint = new Color()
  /** @param {InstancedMesh} mesh @param {number} x @param {number} y @param {number} heading @param {number} length @param {number} width @param {number} strength */
  function placeWake(mesh, x, y, heading, length, width, strength) {
    transform.position.set(x, y, waterZ + wakeLift)
    transform.rotation.z = heading
    transform.scale.set(length, width, 1)
    transform.updateMatrix()
    mesh.setMatrixAt(mesh.count, transform.matrix)
    mesh.setColorAt(mesh.count++, tint.copy(foam).multiplyScalar(strength))
  }
  /** @param {{form: import('./boat-forms.js').BoatForm}} group @param {Boat} boat */
  function wake({ form }, { ratio, pose, route }) {
    if (!(pose.share > 0)) return
    const strength = pose.share * Math.min(1, route.speed / ratio / fullWakeSpeed)
    const [length, beam] = [form.lengthM * ratio, form.beamM * ratio]
    const [cos, sin] = [Math.cos(pose.heading), Math.sin(pose.heading)]
    // The arms run back until they meet the banks, which lie at least the clearance beyond the hull's side.
    const side = pose.clear + beam / 2
    const arms = Math.min(4 * length, side / Math.tan(kelvinAngle))
    placeWake(kelvin, pose.x + cos * length / 2, pose.y + sin * length / 2, pose.heading, arms, 2 * arms * Math.tan(kelvinAngle),
      0.9 * strength)
    placeWake(wash, pose.x - cos * length / 2, pose.y - sin * length / 2, pose.heading, 2 * length, Math.min(2 * beam, 2 * side),
      0.35 * strength)
  }

  /** @param {InstancedMesh} mesh @param {number} i @param {Boat} boat @param {import('three').Matrix4} matrix @param {number} stroke */
  function write(mesh, i, boat, matrix, stroke) {
    mesh.setMatrixAt(i, matrix)
    if (boat.colour) mesh.setColorAt(i, boat.colour)
    const sway = mesh.geometry.getAttribute('boatSway')
    if (sway) /** @type {Float32Array} */ (sway.array).set(boat.sway, i * 3)
    if (mesh.morphTexture) mesh.morphTexture.image.data.set([1 - stroke, stroke], i * 2)
    mesh.userData.boats[i] = boat.evidence
  }
  /** @param {InstancedMesh} mesh @param {number} count */
  function finish(mesh, count) {
    mesh.count = count
    mesh.visible = count > 0
    mesh.userData.boats.length = count
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    const sway = mesh.geometry.getAttribute('boatSway')
    if (sway) sway.needsUpdate = true
    if (mesh.morphTexture) mesh.morphTexture.needsUpdate = true
  }

  let view = { zoom: 0, near: false, x: 0, y: 0, metre: 1, west: 0, south: 0, east: 0, north: 0 }
  /**
   * The detail a boat at a scene point shows at, or none outside the view or beyond the small boats' reach.
   * @param {boolean} large @param {Boat} boat @param {number} x @param {number} y
   */
  function detailAt(large, boat, x, y) {
    if (x < view.west || x > view.east || y < view.south || y > view.north) return
    const distance = Math.hypot(x - view.x, y - view.y) / view.metre
    if (!large && !(view.near && distance <= smallBoatsReach) &&
      !(view.zoom >= islandBoatsMinZoom && distance <= islandBoatsReach && islandBoatAreas.includes(boat.evidence.area))) return
    return boatDetail(view.zoom, distance)
  }
  /** The still boats in view, rewritten only when they change. @param {typeof groups[number]} group */
  function placeStill(group) {
    /** @type {Record<string, Boat[]>} */
    const shown = { high: [], low: [] }
    for (const boat of group.still) {
      const detail = detailAt(group.large, boat, boat.x, boat.y)
      if (detail) shown[detail].push(boat)
    }
    for (const detail of details) {
      const [list, before] = [shown[detail], group.shown[detail]]
      if (list.length === before.length && list.every((boat, i) => boat === before[i])) continue
      list.forEach((boat, i) => write(group.meshes[detail], i, boat, boat.matrix, 0))
      group.shown[detail] = list
      group.dirty = true
    }
  }

  let clock = 0
  let running = false
  // The moving boats follow the still ones in each mesh, rewritten every frame with their wakes.
  function placeMovers() {
    for (const mesh of wakes) mesh.count = 0
    for (const group of groups) {
      if (!group.movers.length && !group.dirty) continue
      const counts = { high: group.shown.high.length, low: group.shown.low.length }
      for (const boat of group.movers) {
        const pose = boat.pose = boatPose(boat.route, clock)
        const detail = detailAt(group.large, boat, pose.x, pose.y)
        if (!detail) continue
        transform.position.set(pose.x, pose.y, waterZ)
        transform.rotation.z = pose.heading
        transform.scale.setScalar(boat.ratio)
        transform.updateMatrix()
        write(group.meshes[detail], counts[detail]++, boat, transform.matrix, rowingInfluence(boat.id, clock, boat.route.speed / boat.ratio))
        if (running) wake(group, boat)
      }
      for (const detail of details) finish(group.meshes[detail], counts[detail])
      if (!group.dirty) continue
      for (const mesh of Object.values(group.meshes)) {
        mesh.computeBoundingSphere()
        if (group.moverSphere) mesh.boundingSphere.union(group.moverSphere)
      }
      group.dirty = false
    }
    for (const mesh of wakes) {
      mesh.visible = mesh.count > 0
      mesh.instanceMatrix.needsUpdate = true
      mesh.instanceColor.needsUpdate = true
    }
  }

  let last = ''
  function update() {
    const zoom = map.getZoom()
    const center = map.getCenter()
    const near = zoom >= smallBoatsMinZoom
    const bounds = map.getBounds()
    const key = [center.lng, center.lat, ...bounds.toArray().flat()].map(value => value.toFixed(6)).join() +
      (zoom >= highDetailMinZoom) + near + (zoom >= islandBoatsMinZoom)
    if (key !== last) {
      last = key
      const anchor = MercatorCoordinate.fromLngLat(center)
      const [x, y] = scenePoint(center.lng, center.lat)
      const metre = anchor.meterInMercatorCoordinateUnits() / scale
      const [west, south] = scenePoint(bounds.getWest(), bounds.getSouth()).map(value => value - viewMarginM * metre)
      const [east, north] = scenePoint(bounds.getEast(), bounds.getNorth()).map(value => value + viewMarginM * metre)
      view = { zoom, near, x, y, metre, west, south, east, north }
      for (const group of groups) placeStill(group)
      placeMovers()
      map.triggerRepaint()
    }
    gate()
  }

  const reducedMotion = grade || typeof matchMedia !== 'function' ? undefined : matchMedia('(prefers-reduced-motion: reduce)')
  let frame = 0
  let lastFrame = 0
  let nextFrame = 0
  // MapLibre draws only on demand, so the boats ask for each frame while they animate. While it loads or the camera
  // moves it draws anyway and the boats move with its frames, asking for none of their own so as never to slow a load.
  let settled = false
  // Another view covers the map (geography.js), perhaps since before these boats arrived.
  let covered = Boolean(/** @type {{ covered?: boolean }} */ (map).covered)
  /** @type {number[]} */
  const frames = []
  const settle = () => {
    if (settled) return
    settled = true
    frames.length = 0
  }
  const unsettle = () => {
    settled = false
  }
  function gate() {
    const animate = !slowDevice && boatsAnimate({
      grade: Boolean(grade), reducedMotion: Boolean(reducedMotion?.matches), hidden: document.hidden || covered, zoom: map.getZoom(),
    })
    if (animate === running) return
    running = animate
    if (running) {
      // Time spent still, as behind a hidden tab, says nothing of how fast the device draws: measure afresh.
      lastFrame = nextFrame = performance.now()
      frames.length = 0
      frame = requestAnimationFrame(tick)
    } else {
      cancelAnimationFrame(frame)
      // Still boats leave no wake.
      placeMovers()
      map.triggerRepaint()
    }
  }
  const cover = () => {
    covered = true
    gate()
  }
  const uncover = () => {
    covered = false
    gate()
  }
  /** @param {number} now */
  function tick(now) {
    frame = requestAnimationFrame(tick)
    if (settled) {
      frames.push(now)
      if (frames.length > slowFrames) frames.shift()
      if (tooSlowToAnimate(frames)) {
        slowDevice = true
        gate()
        return
      }
    }
    if (now < nextFrame - frameJitterMs) return
    // Each frame is due a thirtieth of a second after the last was due, never piling up after a stall.
    nextFrame = Math.max(nextFrame + frameMs, now)
    // After a stall the boats move on no more than a tenth of a second.
    clock += Math.min(0.1, (now - lastFrame) / 1000)
    lastFrame = now
    time.value = clock
    placeMovers()
    if (settled) map.triggerRepaint()
  }

  map.on('move', update)
  if (!grade) {
    map.on('idle', settle)
    map.on('movestart', unsettle)
    map.on('dataloading', unsettle)
    map.on('cover', cover)
    map.on('uncover', uncover)
    document.addEventListener('visibilitychange', gate)
    reducedMotion?.addEventListener('change', gate)
  }
  update()

  return () => {
    map.off('move', update)
    map.off('idle', settle)
    map.off('movestart', unsettle)
    map.off('dataloading', unsettle)
    map.off('cover', cover)
    map.off('uncover', uncover)
    cancelAnimationFrame(frame)
    running = false
    document.removeEventListener('visibilitychange', gate)
    reducedMotion?.removeEventListener('change', gate)
    for (const { meshes } of groups) {
      for (const mesh of Object.values(meshes)) {
        scene.remove(mesh)
        mesh.dispose()
        mesh.geometry.dispose()
        for (const material of [mesh.material].flat()) material.dispose()
      }
    }
    for (const mesh of wakes) {
      scene.remove(mesh)
      mesh.dispose()
      mesh.geometry.dispose()
      const material = /** @type {MeshBasicMaterial} */ (mesh.material)
      material.map.dispose()
      material.dispose()
    }
  }
}

/**
 * A grey texture drawn from a function of its coordinates: u across its width, v up its height, each from 0 to 1.
 * @param {number} width @param {number} height @param {(u: number, v: number) => number} level
 */
function greyTexture(width, height, level) {
  const data = new Uint8Array(width * height * 4)
  for (let row = 0; row < height; row++) {
    for (let column = 0; column < width; column++) {
      const value = Math.round(255 * Math.min(1, Math.max(0, level((column + 0.5) / width, (row + 0.5) / height))))
      data.set([value, value, value, 255], 4 * (row * width + column))
    }
  }
  const texture = new DataTexture(data, width, height)
  texture.magFilter = LinearFilter
  texture.minFilter = LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}

// The wake textures' quads run from the bow or stern at u = 1 back to u = 0, across from v = 0 to 1.
/** The arms of a Kelvin wake from the apex at the bow, broken into short crests, with faint transverse waves between. */
function kelvinWake() {
  return greyTexture(256, 128, (u, v) => {
    const along = 1 - u
    const across = Math.abs(2 * v - 1)
    const arm = Math.exp(-(((across - along) / (0.02 + 0.07 * along)) ** 2))
    const crests = 0.6 + 0.4 * Math.cos(2 * Math.PI * (16 * along - 6 * across))
    const transverse = across < along ? 0.12 * Math.cos(22 * Math.PI * along) ** 2 * (1 - across / along) : 0
    return (arm * crests + transverse) * (1 - along) ** 1.5 * Math.min(1, along * 25)
  })
}

/** @param {number} x @param {number} y */
const hash = (x, y) => {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return value - Math.floor(value)
}
/** Smooth value noise. @param {number} x @param {number} y */
function noise(x, y) {
  const [ix, iy] = [Math.floor(x), Math.floor(y)]
  const [fx, fy] = [x - ix, y - iy].map(f => f * f * (3 - 2 * f))
  const top = hash(ix, iy) + (hash(ix + 1, iy) - hash(ix, iy)) * fx
  const bottom = hash(ix, iy + 1) + (hash(ix + 1, iy + 1) - hash(ix, iy + 1)) * fx
  return top + (bottom - top) * fy
}

/** Broken water spreading behind the stern and fading. */
function sternWash() {
  return greyTexture(128, 64, (u, v) => {
    const along = 1 - u
    const across = 2 * v - 1
    const band = Math.exp(-2.5 * (across / (0.4 + 0.6 * Math.sqrt(along))) ** 2)
    const broken = (0.6 * noise(along * 30, across * 6) + 0.4 * noise(along * 70, across * 14)) ** 1.5
    return band * broken * (1 - along) ** 2.5 * Math.min(1, along * 10)
  })
}
