// Roofs fitted to the outlines of the c. 1200 and c. 1346 site volumes listed in early-roof-forms.js.
// MapLibre extrudes the walls to the eaves (the feature height) and these meshes add the roof above.
// The basilica draws its own walls so that the aisles can stand lower than the nave, and a tower on the relief draws its
// own so that its shaft stands on the roof's ground (towerMeshVolumes). Each roof keeps
// its covering's full pitch: unlike the block roofs, a site roof has no 4.5 m limit on its rise.
import maplibregl from 'maplibre-gl'
import { BufferGeometry, ExtrudeGeometry, Float32BufferAttribute, Shape, ShapeUtils, Vector2 } from 'three'
import { apexTriangles, roofPitch, roofTriangles } from './early-block-roofs.js'
import { drawsEarlyRoof, earlyRoofForm, towerMeshVolumes } from './early-roof-forms.js'
import { LandmarkGeometry } from './landmark-geometry.js'
import { appearanceFor } from './period-materials.js'

// The aisle eaves stand at 0.75 of the nave eaves, the 6.75 m to 9 m of the atlas model of San Nicolò
// al Lido that the c. 1200 and c. 1346 church type also uses (research/data/period-city/medieval-landmarks.json).
export const aisleShare = 0.75
// A drum over a centrally planned church, as on the surviving Santa Fosca: a gable covers the plan and
// the drum rises through it to carry a conical roof. The proportions are schematic.
export const drum = { radiusShare: 0.2, aboveRidge: 2, sides: 16 }
// The walls of an unroofed building site, open above.
export const openWall = 0.6

/** The covering's pitch from the period library, as for the block roofs. @param {string} eraId @param {string} id */
export function earlyRoofPitch(eraId, id) {
  return roofPitch[appearanceFor(eraId, id).roof.value] ?? roofPitch['clay-roof-tile']
}

/** Outer rings of a feature's parts in metres east and north of the centre, open and anticlockwise. */
export function localParts(geometry, centre, scale) {
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates
  return polygons.map(([outer]) => {
    const points = outer.map(([lng, lat]) => {
      const point = maplibregl.MercatorCoordinate.fromLngLat([lng, lat])
      return new Vector2((point.x - centre.x) / scale, (centre.y - point.y) / scale)
    })
    if (points[0].equals(points.at(-1))) points.pop()
    return ShapeUtils.isClockWise(points) ? points.reverse() : points
  })
}

/** The long axis of the smallest rectangle around a ring: its angle from east and the rectangle's sides. */
export function longAxis(ring) {
  let best
  for (let index = 0; index < ring.length; index++) {
    const edge = ring[(index + 1) % ring.length].clone().sub(ring[index])
    if (!edge.lengthSq()) continue
    const angle = Math.atan2(edge.y, edge.x)
    const along = new Vector2(Math.cos(angle), Math.sin(angle))
    const across = new Vector2(-along.y, along.x)
    const u = ring.map(point => point.dot(along))
    const v = ring.map(point => point.dot(across))
    const length = Math.max(...u) - Math.min(...u)
    const width = Math.max(...v) - Math.min(...v)
    if (!best || length * width < best.length * best.width) {
      best = length >= width ? { angle, length, width } : { angle: angle + Math.PI / 2, length: width, width: length }
    }
  }
  return best
}

// Degrees clockwise from north for a direction given as an angle anticlockwise from east.
const bearingOf = angle => 90 - angle * 180 / Math.PI

/** The part of a ring where point · normal <= limit (Sutherland–Hodgman against one half-plane). */
function clip(ring, normal, limit) {
  const out = []
  for (let index = 0; index < ring.length; index++) {
    const a = ring[index]
    const b = ring[(index + 1) % ring.length]
    const da = a.dot(normal) - limit
    const db = b.dot(normal) - limit
    if (da <= 0) out.push(a)
    if (da * db < 0) out.push(a.clone().lerp(b, da / (da - db)))
  }
  return out
}

export function centroid(ring) {
  let area = 0
  const sum = new Vector2()
  for (let index = 0; index < ring.length; index++) {
    const a = ring[index]
    const b = ring[(index + 1) % ring.length]
    const cross = a.x * b.y - b.x * a.y
    area += cross
    sum.x += (a.x + b.x) * cross
    sum.y += (a.y + b.y) * cross
  }
  return sum.divideScalar(3 * area)
}

/** A triangle list as geometry. Roof faces turn upward. Gable walls are drawn from both sides. */
function surface(positions, faces) {
  const values = []
  for (let index = 0; index < positions.length; index += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = positions.slice(index, index + 9)
    const up = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)
    if (faces === 'roof' && up < 0) values.push(ax, ay, az, cx, cy, cz, bx, by, bz)
    else values.push(ax, ay, az, bx, by, bz, cx, cy, cz)
    if (faces === 'gable') values.push(ax, ay, az, cx, cy, cz, bx, by, bz)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(values, 3))
  // The extruded walls carry texture coordinates, and merged parts must share their attributes.
  geometry.setAttribute('uv', new Float32BufferAttribute(new Float32Array(values.length / 3 * 2), 2))
  geometry.computeVertexNormals()
  return geometry
}

export function addRoof(geometry, { roof, gables }) {
  if (roof.length) geometry.add(surface(roof, 'roof'), 'roof')
  if (gables.length) geometry.add(surface(gables, 'gable'), 'wall')
}

export function walls(geometry, ring, height, base = 0) {
  const shape = new Shape(ring)
  geometry.add(new ExtrudeGeometry(shape, { depth: height, bevelEnabled: false }).translate(0, 0, base), 'wall')
}

/** Nave and aisles: the middle half of the width rises to the eaves and the outer quarters lean against it. */
export function basilica(geometry, ring, eaves, pitch) {
  const { angle } = longAxis(ring)
  const across = new Vector2(-Math.sin(angle), Math.cos(angle))
  const offsets = ring.map(point => point.dot(across))
  const low = Math.min(...offsets)
  const high = Math.max(...offsets)
  const aisle = (high - low) / 4
  const ridge = bearingOf(angle)
  const aisleEaves = eaves * aisleShare
  const nave = clip(clip(ring, across, high - aisle), across.clone().negate(), -(low + aisle))
  walls(geometry, nave, eaves)
  addRoof(geometry, roofTriangles([nave.map(({ x, y }) => [x, y])], eaves, ridge, pitch, 0, Infinity))
  // The ridge bearing's right-hand side is the negative across direction, so each lean-to rises toward the nave.
  for (const [part, shed] of /** @type {[Vector2[], number][]} */ ([
    [clip(ring, across, low + aisle), -1], [clip(ring, across.clone().negate(), -(high - aisle)), 1]])) {
    walls(geometry, part, aisleEaves)
    addRoof(geometry, roofTriangles([part.map(({ x, y }) => [x, y])], aisleEaves, ridge, pitch, shed, Infinity))
  }
}

/** A gable over the whole plan, a drum rising through its ridge and the drum's conical roof. */
export function centralDrum(geometry, ring, eaves, pitch) {
  const centre = centroid(ring)
  const { angle, width } = longAxis(ring)
  const radius = width * drum.radiusShare
  const circle = Array.from({ length: drum.sides }, (_, index) => {
    const turn = 2 * Math.PI * index / drum.sides
    return centre.clone().add(new Vector2(Math.cos(turn), Math.sin(turn)).multiplyScalar(radius))
  })
  // Every face of the gable falls at the pitch, so neither the arms nor the portico are flat.
  const lower = roofTriangles([ring.map(({ x, y }) => [x, y])], eaves, bearingOf(angle), pitch, 0, Infinity)
  addRoof(geometry, lower)
  const ridge = Math.max(...lower.roof.filter((_, index) => index % 3 === 2))
  const top = ridge + drum.aboveRidge
  walls(geometry, circle, top - eaves, eaves)
  // The cone keeps the covering's pitch across each face of the polygonal drum.
  const rise = radius * Math.cos(Math.PI / drum.sides) * Math.tan(pitch * Math.PI / 180)
  addRoof(geometry, apexTriangles([circle.map(({ x, y }) => [x, y])], top, [centre.x, centre.y], rise))
}

/** Walls along each edge of the outline, open above. */
function openWalls(geometry, ring, height) {
  for (let index = 0; index < ring.length; index++) {
    const a = ring[index]
    const b = ring[(index + 1) % ring.length]
    // The ring runs anticlockwise, so the inside lies to the left of each edge.
    const inward = new Vector2(a.y - b.y, b.x - a.x).normalize().multiplyScalar(openWall)
    walls(geometry, [a, b, b.clone().add(inward), a.clone().add(inward)], height)
  }
}

/**
 * Landmarks that draw the roofs of the edition's listed volumes.
 * @param {string} eraId
 * @param {ReturnType<typeof import('./early-sites.js').earlySiteFeatures>['features']} features
 */
export function earlyRoofLandmarks(eraId, features) {
  const towers = towerMeshVolumes(eraId)
  return features.flatMap(({ geometry, properties }) => {
    const { id, height } = properties
    if (!drawsEarlyRoof(eraId, id) || (geometry.type !== 'Polygon' && geometry.type !== 'MultiPolygon')) return []
    const { form, ridge } = /** @type {import('./early-roof-forms.js').RoofForm} */ (earlyRoofForm(eraId, id))
    const rings = geometry.type === 'Polygon' ? geometry.coordinates : geometry.coordinates.flat()
    const points = rings.flat().map(([lng, lat]) => maplibregl.MercatorCoordinate.fromLngLat([lng, lat]))
    const xs = points.map(({ x }) => x)
    const ys = points.map(({ y }) => y)
    const centre = new maplibregl.MercatorCoordinate((Math.min(...xs) + Math.max(...xs)) / 2,
      (Math.min(...ys) + Math.max(...ys)) / 2, 0)
    const scale = centre.meterInMercatorCoordinateUnits()
    const parts = localParts(geometry, centre, scale)
    const pitch = earlyRoofPitch(eraId, id)
    return [{
      id,
      coordinate: /** @type {[number, number]} */ (centre.toLngLat().toArray()),
      bearing: 0,
      pickable: true,
      // A basilica, open walls and a tower on the relief replace their extrusions. The other roofs sit on one.
      checkExtrusions: form !== 'basilica' && form !== 'walls' && !towers.includes(id),
      build(overview) {
        const mesh = new LandmarkGeometry(overview)
        for (const ring of parts) {
          if (towers.includes(id)) walls(mesh, ring, height)
          if (form === 'basilica') basilica(mesh, ring, height, pitch)
          else if (form === 'walls') openWalls(mesh, ring, height)
          else if (form === 'drum') centralDrum(mesh, ring, height, pitch)
          else if (form === 'pyramid') {
            // A pavilion over a tower's square plan: each face falls at the pitch to its eaves.
            const rise = longAxis(ring).width / 2 * Math.tan(pitch * Math.PI / 180)
            const apex = centroid(ring)
            addRoof(mesh, apexTriangles([ring.map(({ x, y }) => [x, y])], height, [apex.x, apex.y], rise))
          } else {
            const { angle } = longAxis(ring)
            const bearing = bearingOf(ridge === 'across' ? angle + Math.PI / 2 : angle)
            addRoof(mesh, roofTriangles([ring.map(({ x, y }) => [x, y])], height, bearing, pitch, 0, Infinity))
          }
        }
        return mesh.finish('Inferred roof form')
      },
    }]
  })
}
