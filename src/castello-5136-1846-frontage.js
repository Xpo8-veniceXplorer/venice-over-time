import { BoxGeometry, CubicBezierCurve, CylinderGeometry, ExtrudeGeometry, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, PlaneGeometry, Shape, Vector2 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const castello5136Frontage = {
  id: 'castello-5136-ruskin-1846',
  edition: '1846',
  wallId: 'osm-20223010-0028a9aabbad89c6',
  tileKey: '35014/23461',
  proxyHeight: 12.4,
  // Global z16/4096 coordinates, west to east, opposite the baked ring winding.
  edge: [[143420996, 96100124], [143421280, 96100088]],
  span: [0, .253],
  // Schematic height of the main-storey relief and its selectable band, in model metres.
  band: [4.6, 8.9],
}

/** @param {number} originX @param {number} originY @param {number} metresPerUnit @param {number} fade */
export function castello5136Meshes(originX, originY, metresPerUnit, fade) {
  const { edge: [[ax, ay], [bx, by]], span: [west, east], band: [bottom, top] } = castello5136Frontage
  const dx = bx - ax
  const dy = ay - by
  const length = Math.hypot(dx, dy) * metresPerUnit
  const bearing = Math.atan2(dy, dx)
  const origin = [(ax - originX) * metresPerUnit, (originY - ay) * metresPerUnit]
  const spring = 7.55
  const sill = 4.85
  const moulding = .12
  /** @type {import('three').BufferGeometry[]} */
  const parts = []

  // The profile picks lie within the two photographic registrations. The third head
  // stops just east of its point, at the break visible above the modern window.
  for (const [centre, halfSpan, arm] of [[.082, .0245, 1], [.131, .0245, 1], [.180, .0245, .22]]) {
    const half = length * halfSpan
    /** @param {number} rim @param {number} side @param {number} extent */
    function outline(rim, side, extent) {
      const curve = new CubicBezierCurve(new Vector2(side * (half + rim), spring),
        new Vector2(side * (half + rim) * .89, spring + .65),
        new Vector2(side * half * .38, spring + .61), new Vector2(0, spring + 1.12 + rim))
      return Array.from({ length: 11 }, (_, i) => curve.getPoint(1 - extent * i / 10))
    }
    const shape = new Shape([
      ...outline(moulding / 2, -1, 1).reverse(), ...outline(moulding / 2, 1, arm).slice(1),
      ...outline(-moulding / 2, 1, arm).reverse(), ...outline(-moulding / 2, -1, 1).slice(1),
    ])
    parts.push(new ExtrudeGeometry(shape, { depth: .14, bevelEnabled: false })
      .rotateX(Math.PI / 2).translate(centre * length, -.012, 0))
  }

  for (const fraction of [.1065, .1555]) {
    const x = fraction * length
    const shaft = new CylinderGeometry(.075, .09, spring - sill - .30, 10)
      .rotateX(Math.PI / 2).translate(x, -.065, (sill + spring) / 2)
    const base = new BoxGeometry(.24, .19, .15).translate(x, -.065, sill + .075)
    const capital = new BoxGeometry(.26, .22, .15).translate(x, -.065, spring - .075)
    for (const part of [shaft, base, capital]) {
      parts.push(part.toNonIndexed())
      part.dispose()
    }
  }

  const geometry = mergeGeometries(parts)
  for (const part of parts) part.dispose()
  const relief = new Mesh(geometry, new MeshStandardMaterial({ color: '#c4b8a7', roughness: 1, transparent: true, opacity: fade }))
  relief.name = castello5136Frontage.id
  // Select the wall between the relief pieces with a front-facing, render-invisible plane.
  const pickBand = new Mesh(new PlaneGeometry((east - west) * length, top - bottom)
    .rotateX(Math.PI / 2).translate((east + west) * length / 2, -.025, (top + bottom) / 2),
  new MeshBasicMaterial({ visible: false }))
  for (const mesh of [relief, pickBand]) {
    mesh.position.set(origin[0], origin[1], 0)
    mesh.rotation.z = bearing
  }
  return { relief, pickBand }
}
