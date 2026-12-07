import maplibregl from 'maplibre-gl'
import {
  BufferGeometry, DoubleSide, ExtrudeGeometry, Float32BufferAttribute, Group,
  Mesh, MeshStandardMaterial, Path, Shape, Vector3,
} from 'three'
import market from '../research/data/san-polo-market-c1729.json' with { type: 'json' }

const { MercatorCoordinate } = maplibregl
const [ring] = market.feature.geometry.coordinates
const eaves = market.feature.properties.height
// Pair the traced canal and landward picks from northwest to southeast.
const sectionIndices = [[0, 1], [9, 2], [8, 3], [7, 4], [6, 5]]
const coordinate = /** @type {[number, number]} */ (ring[8])
// The arcade and two window rows were laid out for 11 m eaves. They scale with the surveyed eaves.
const rise = eaves / 11
const arcadeTop = 3.8 * rise

function surface(vertices, material) {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  geometry.computeVertexNormals()
  return new Mesh(geometry, material)
}

function rectangle(path, left, bottom, right, top) {
  path.moveTo(left, bottom)
  path.lineTo(right, bottom)
  path.lineTo(right, top)
  path.lineTo(left, top)
  path.closePath()
  return path
}

// The openings, number and depth of bays are illustrative.
function frontage(length, materials) {
  const group = new Group()
  const count = Math.round(length / 3.65)
  const bay = length / count
  const radius = bay * 0.34
  const spring = 1.82 * rise
  const arcade = new Shape()
  const upperWall = rectangle(new Shape(), 0, arcadeTop, length, eaves)
  arcade.moveTo(0, 0)
  for (let i = 0; i < count; i++) {
    const x = (i + 0.5) * bay
    arcade.lineTo(x - radius, 0)
    arcade.lineTo(x - radius, spring)
    arcade.absarc(x, spring, radius, Math.PI, 0, true)
    arcade.lineTo(x + radius, 0)
    for (const z of [4.4 * rise, 7.65 * rise]) {
      upperWall.holes.push(rectangle(new Path(), x - 0.47, z, x + 0.47, z + 1.42 * rise))
    }
  }
  arcade.lineTo(length, 0)
  arcade.lineTo(length, arcadeTop)
  arcade.lineTo(0, arcadeTop)
  arcade.closePath()

  function panel(shape, depth, offset, material) {
    const geometry = new ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 10 })
    geometry.rotateX(Math.PI / 2).translate(0, offset, 0)
    group.add(new Mesh(geometry, material))
  }
  panel(arcade, 0.34, 0, materials.trim)
  panel(upperWall, 0.22, 0, materials.wall)
  panel(rectangle(new Shape(), 0, 0, length, arcadeTop), 0.12, -1.42, materials.recess)
  panel(rectangle(new Shape(), 0, arcadeTop, length, eaves), 0.12, -0.25, materials.recess)
  panel(rectangle(new Shape(), 0, arcadeTop - 0.14, length, arcadeTop + 0.08), 0.16, 0.045, materials.trim)
  panel(rectangle(new Shape(), 0, eaves - 0.25, length, eaves), 0.15, 0.045, materials.wall)
  return group
}

function buildRange() {
  const group = new Group()
  group.name = 'Fabbriche Nuove market frontage'
  const materials = {
    wall: new MeshStandardMaterial({ color: market.colours.wall, side: DoubleSide }),
    trim: new MeshStandardMaterial({ color: market.colours.trim }),
    roof: new MeshStandardMaterial({ color: market.colours.roof, side: DoubleSide }),
    recess: new MeshStandardMaterial({ color: market.colours.recess }),
  }
  const anchor = MercatorCoordinate.fromLngLat(coordinate)
  const scale = anchor.meterInMercatorCoordinateUnits()
  const points = ring.map((position) => {
    const p = MercatorCoordinate.fromLngLat(/** @type {[number, number]} */ (position))
    return new Vector3((p.x - anchor.x) / scale, (anchor.y - p.y) / scale, eaves)
  })
  const front = sectionIndices.map(([canal]) => points[canal])
  const rear = sectionIndices.map(([, land]) => points[land])
  const ridge = front.map((p, i) => p.clone().lerp(rear[i], 0.5).setZ(eaves + market.roofRise))
  const last = front.length - 1
  ridge[0].lerp(ridge[1], 0.15)
  ridge[last].lerp(ridge[last - 1], 0.15)

  const roof = []
  const walls = []
  function triangle(into, a, b, c) {
    into.push(...a.toArray(), ...b.toArray(), ...c.toArray())
  }
  function quad(into, a, b, c, d) {
    triangle(into, a, b, c)
    triangle(into, a, c, d)
  }
  function wall(a, b) {
    quad(walls, a, b, b.clone().setZ(0), a.clone().setZ(0))
  }
  for (let i = 0; i < last; i++) {
    const a = front[i]
    const b = front[i + 1]
    const face = frontage(a.distanceTo(b), materials)
    face.position.set(a.x, a.y, 0)
    face.rotation.z = Math.atan2(b.y - a.y, b.x - a.x)
    group.add(face)
    wall(rear[i + 1], rear[i])
    // Both roof slopes meet the continuous eaves of the traced outline.
    quad(roof, a, ridge[i], ridge[i + 1], b)
    quad(roof, ridge[i], rear[i], rear[i + 1], ridge[i + 1])
  }
  wall(rear[0], front[0])
  wall(front[last], rear[last])
  triangle(roof, front[0], rear[0], ridge[0])
  triangle(roof, rear[last], front[last], ridge[last])
  group.add(surface(walls, materials.wall), surface(roof, materials.roof))
  return group
}

export const sanPoloMarketC1729 = {
  id: market.feature.properties.id, coordinate, bearing: 0, build: buildRange,
}
