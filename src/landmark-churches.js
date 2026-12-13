import { BoxGeometry, ExtrudeGeometry, Matrix4, Shape } from 'three'
import { LandmarkGeometry } from './landmark-geometry.js'
import { redentoreEntranceDetails } from './giudecca-early-frontages.js'

function plinth(g, x, y, width, depth, levels, rise) {
  for (let i = 0; i < levels; i++) {
    g.box(x, y - i * 0.24, i * rise, width - i * 0.6, depth - i * 0.48, rise, 'trim')
  }
}

function column(g, x, y, z, radius, height, tone = 'trim') {
  g.box(x, y, z, radius * 2.65, radius * 2.65, 0.45, tone)
  g.round(x, y, z + 0.45, radius, radius * 0.78, height - 0.9, tone, 12)
  g.box(x, y, z + height - 0.45, radius * 2.35, radius * 2.35, 0.45, tone)
}

function pediment(g, y, z, width, rise, depth, tone = 'stone', trim = 'trim') {
  g.gable(0, y, z, width, depth, rise, tone)
  g.box(0, y, z - 0.55, width + 0.6, depth + 0.48, 0.65, trim)
  for (const sign of [-1, 1]) {
    g.beam([sign * (width / 2 + 0.35), y, z], [0, y, z + rise + 0.38], 0.56, depth + 0.48, trim)
  }
}

function lantern(g, x, y, z, radius, height, capRise = radius * 0.72) {
  g.round(x, y, z, radius * 1.04, radius * 1.04, 0.64)
  g.round(x, y, z + 0.64, radius * 0.77, radius * 0.77, height - 0.64, 'stone', 12)
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4
    const px = x + Math.cos(angle) * radius * 0.8
    const py = y + Math.sin(angle) * radius * 0.8
    g.round(px, py, z + 0.5, 0.2, 0.16, height - 0.49, 'trim', 6)
  }
  g.round(x, y, z + height, radius * 0.97, radius * 0.97, 0.5)
  g.dome(x, y, z + height + 0.5, radius * 0.92, capRise)
  g.round(x, y, z + height + 0.55 + capRise, 0.22, 0.08, 1.25, 'ink', 8)
}

function finial(g, x, y, z, scale = 1) {
  g.box(x, y, z, 0.95 * scale, 0.95 * scale, 0.48 * scale, 'trim')
  g.round(x, y, z + 0.48 * scale, 0.31 * scale, 0.23 * scale, 1.02 * scale, 'trim', 8)
  g.round(x, y, z + 1.5 * scale, 0.25 * scale, 0, 0.42 * scale, 'trim', 8)
}

function cross(g, x, y, z, height) {
  g.box(x, y, z, 0.2, 0.2, height, 'ink')
  g.box(x, y, z + height * 0.64, height * 0.64, 0.2, 0.2, 'ink')
}

function saluteWindowedDrum(g, radius, base, height) {
  const halfBay = Math.PI / 16
  const halfBayWidth = radius * Math.sin(halfBay)
  const halfWidth = 1.2
  const sill = 0.8
  const head = 8
  const depth = 0.7
  // The dark backing gives the jambs a schematic recess.
  const backing = new BoxGeometry(3.4, 0.2, head - sill + 0.4)
    .translate(0, radius - depth, base + (head + sill) / 2)

  // Each arch straddles two facets of the existing 32-sided drum.
  const faces = [-1, 1].map(side => {
    const wall = new Shape()
    wall.moveTo(0, 0)
    wall.lineTo(side * halfBayWidth, 0)
    wall.lineTo(side * halfBayWidth, height)
    wall.lineTo(0, height)
    wall.lineTo(0, head)
    for (let step = 1; step <= 6; step++) {
      const angle = step * Math.PI / 12
      wall.lineTo(side * halfWidth * Math.sin(angle), head - halfWidth * (1 - Math.cos(angle)))
    }
    wall.lineTo(side * halfWidth, sill)
    wall.lineTo(0, sill)
    wall.closePath()
    return new ExtrudeGeometry(wall, { depth, bevelEnabled: false })
      .applyMatrix4(new Matrix4().makeShear(0, side * Math.tan(halfBay / 2), 0, 0, 0, 0))
      .rotateX(Math.PI / 2).translate(0, radius, base)
  })
  for (let i = 0; i < 16; i++) {
    const turn = (2 * i + 1) * halfBay - Math.PI / 2
    for (const face of faces) {
      g.add(face.clone().rotateZ(turn).translate(0, 12, 0), 'stone')
    }
    g.add(backing.clone().rotateZ(turn).translate(0, 12, 0), 'ink')
  }
  for (const face of faces) face.dispose()
  backing.dispose()
}

export function salute(overview = false, depictedSurfaces = false, drumOpenings = false) {
  const g = new LandmarkGeometry(overview)
  const surfaceTone = (tone, id) => depictedSurfaces ? tone + ':' + id : tone
  plinth(g, 0, 33.7, 23, 8, 7, 0.24)
  g.round(0, 12, 0, 21.4, 21.4, 1.9, 'trim', 8, Math.PI / 8)
  g.round(0, 12, 1.9, 20.45, 20.45, 19.6, 'stone', 8, Math.PI / 8)
  g.round(0, 12, 21.5, 19.35, 18.3, 1.8, 'trim', 8, Math.PI / 8)
  const drumRadius = 13
  if (drumOpenings) saluteWindowedDrum(g, drumRadius, 23.3, 9.25)
  else g.round(0, 12, 23.3, drumRadius, drumRadius, 9.25, surfaceTone('stone', 'principal-drum-wall'), 32)
  g.round(0, 12, 32.55, 13.45, 13.45, 0.8)
  // Diedo, Tav. 214. From the outer springing to D is 71 Venetian feet.
  // B–C spans 24 feet and C–D spans the 11-foot timber lantern cap.
  const venetianFoot = 0.347735
  const springing = 33.35
  const lanternBase = springing + 36 * venetianFoot
  const capTop = springing + 71 * venetianFoot
  g.dome(0, 12, springing, 13.25, 13.4, surfaceTone('lead', 'principal-dome-shell'))
  lantern(g, 0, 12, lanternBase, 3.17, 24 * venetianFoot - 0.5, 11 * venetianFoot)
  finial(g, 0, 12, capTop + 0.57, 1.38)

  for (let i = 0; i < 8; i++) {
    const theta = Math.PI / 4 * i + Math.PI / 8
    const cos = Math.cos(theta)
    const sin = Math.sin(theta)
    const buttress = [[19.75, 22], [17.25, 22.8], [15.15, 24.4], [13.35, 27.2], [12.4, 29.7]]
    for (let j = 1; j < buttress.length; j++) {
      const [d0, z0] = buttress[j - 1]
      const [d1, z1] = buttress[j]
      g.beam([d0 * cos, 12 + d0 * sin, z0], [d1 * cos, 12 + d1 * sin, z1], 1.55, 1.55, 'trim')
    }
    finial(g, cos * 18.45, 12 + sin * 18.45, 22, 1.18)
    // Keep the paired trim on the buttress piers beside the drum openings.
    const trimOffset = drumOpenings ? 0.075 : 0.16
    for (const offset of [-trimOffset, trimOffset]) {
      const angle = theta + offset
      g.round(Math.cos(angle) * drumRadius, 12 + Math.sin(angle) * drumRadius, 23.6, 0.45, 0.35, 8.85, 'trim', 8)
    }
    for (let j = 0; j < 6; j++) {
      const a = Math.PI / 2 * j / 6
      const b = Math.PI / 2 * (j + 1) / 6
      const point = angle => [13.26 * cos * Math.cos(angle), 12 + 13.26 * sin * Math.cos(angle), 33.35 + 13.4 * Math.sin(angle)]
      g.beam(point(a), point(b), 0.22, 0.22, 'roof')
    }
  }

  g.box(0, 31, 1.4, 18.1, 8.2, 19.4)
  g.archedPanel(0, 35.18, 2.0, 5.8, 12.2)
  for (const x of [-7.05, -4.4, 4.4, 7.05]) column(g, x, 35.72, 1.5, 0.78, 17.7)
  g.arch(0, 35.2, 10.85, 5.8, 3.35, 0.64, 0.65)
  pediment(g, 34.4, 20.84, 19.7, 4.15, 2.1, surfaceTone('stone', 'entrance-pediment'))
  for (const x of [-8.9, 0, 8.9]) finial(g, x, 34.45, x === 0 ? 25.05 : 20.9)

  g.box(0, -14.7, 0, 26.3, 32.7, 15.7)
  g.round(0, -17.4, 15.7, 9.55, 9.55, 7.1, 'stone', 24)
  g.round(0, -17.4, 22.8, 9.77, 9.77, 0.72)
  g.dome(0, -17.4, 23.52, 9.42, 8.25, surfaceTone('lead', 'secondary-dome-shell'))
  lantern(g, 0, -17.4, 31.22, 1.85, 2.45)
  for (const x of [-14, 14]) {
    g.box(x, -15.8, 0, 5.05, 6.45, 24.0, 'brick')
    g.box(x, -15.8, 24, 5.6, 6.95, 0.67, 'trim')
    g.box(x, -15.8, 24.67, 5.2, 6.55, 3.1)
    g.archedPanel(x, -19.11, 25.05, 1.95, 2.26)
    g.round(x, -15.8, 27.77, 4.15, 0.25, 4.35, 'lead', 4, Math.PI / 4)
    cross(g, x, -15.8, 32.1, 1.38)
  }
  return g.finish('Santa Maria della Salute')
}

export function redentore(overview = false, periodFrontage = false) {
  const g = new LandmarkGeometry(overview)
  const facing = periodFrontage ? 'facade' : 'stone'
  const facingTrim = periodFrontage ? 'facade' : 'trim'
  plinth(g, 0, 34, 27, 10, 8, 0.26)
  g.box(0, 12, 1.5, 28.8, 46, 17.0, 'brick')
  g.box(0, 12, 1.5, 18.2, 46.4, 21.4, 'stone')
  g.gable(0, 12, 22.9, 19.0, 45.5, 4.1)
  g.box(0, 34.8, 1.6, 26.6, 1.95, 16.1, facingTrim)
  pediment(g, 35.1, 17.7, 27.4, 5.1, 1.9, facing, facingTrim)
  if (periodFrontage) redentoreEntranceDetails(g)
  else {
    g.box(0, 36.0, 1.6, 16.25, 1.23, 20.75, facing)
    g.archedPanel(0, 36.7, 2.15, 4.9, 9.65)
  }
  for (const x of [-6.74, -3.42, 3.42, 6.74]) column(g, x, 37.0, 2.1, 0.78, 19.15, facingTrim)
  pediment(g, 36.7, 21.65, 17.2, 4.7, 1.47, facing, facingTrim)
  cross(g, 0, 36.65, 26.45, 2.05)
  for (const x of [-11.7, 11.7]) finial(g, x, 35.8, 17.65, 1.12)

  g.round(0, -12.2, 0, 14.4, 14.4, 19.8, 'brick', 16)
  g.round(0, -12.2, 19.8, 11.55, 11.55, 11.35, 'stone', 24)
  g.round(0, -12.2, 31.15, 11.83, 11.83, 0.86)
  g.dome(0, -12.2, 32.01, 11.62, 11.2)
  lantern(g, 0, -12.2, 42.68, 2.4, 3.6)
  g.round(0, -26.75, 0, 8.75, 8.75, 16.2, 'brick', 16)
  g.dome(0, -26.75, 16.2, 8.8, 3.7, 'roof')
  for (const x of [-11.2, 11.2]) {
    g.round(x, -21.2, 0, 2.8, 2.8, 30.0, 'brick', 12)
    g.round(x, -21.2, 30, 2.99, 2.99, 0.7, 'trim', 12)
    g.round(x, -21.2, 30.7, 2.6, 0.35, 5.75, 'lead', 12)
    finial(g, x, -21.2, 36.45, 0.73)
  }
  return g.finish('Il Redentore')
}

/** Extrudes a profile of [y, z] points along local X, centred on x. */
function alongX(g, points, x, length, tone) {
  g.profile(points, -x, length, tone, tone, Math.PI / 2)
}

// Centroid of the mapped bell tower, OSM way 1041600655, in the San Stae
// frame. The EPFL 1808 tower polygon lies 2.2 m away, so every edition keeps
// the tower here.
export const sanStaeBellTowerSite = [-7.3, -16.2]

// The 1500 woodcut, as read by Veneziamuseo, shows the old church with its
// façade on the salizada, its apse on the Rio de San Stae and its left flank
// to the Grand Canal. Local -X faces the salizada. The crenellated tower
// without a roof stands right of the façade, on the mapped bell-tower site.
function medievalSanStae(g) {
  const [west, east, south, north] = [-11, 15, -12, 6]
  const length = east - west
  const middle = (west + east) / 2
  const centre = (south + north) / 2
  g.box(middle, centre, 0, length, north - south, 7, 'brick')
  g.box(middle, centre, 7, length, 8, 3.6, 'brick')
  alongX(g, [[centre - 4.3, 10.6], [centre + 4.3, 10.6], [centre, 13.6]], middle, length + 0.6, 'roof')
  for (const side of [-1, 1]) {
    const outer = centre + side * 9.3
    const inner = centre + side * 4
    alongX(g, [[outer, 7], [inner, 7], [inner, 9.2]], middle, length + 0.4, 'roof')
  }
  g.round(east, centre, 0, 3.6, 3.6, 8.6, 'brick', 10)
  const door = [[centre - 1.4, 0], [centre + 1.4, 0]]
  for (let i = 0; i <= 10; i++) {
    const angle = Math.PI * i / 10
    door.push([centre + 1.4 * Math.cos(angle), 3.8 + 1.4 * Math.sin(angle)])
  }
  alongX(g, door, west - 0.1, 0.24, 'ink')

  const [x, y] = sanStaeBellTowerSite
  const [size, height] = [6.9, 21]
  g.box(x, y, 0, size, size, height, 'brick')
  // The merlons are the depicted feature. One notched parapet per face keeps
  // them at both detail levels.
  const half = size / 2
  const parapet = [[-half, height], [half, height]]
  for (const centre of [2.95, 0.98, -0.98, -2.95]) {
    const [left, right] = [centre - 0.5, centre + 0.5]
    if (right < half) parapet.push([right, height + 0.3])
    parapet.push([right, height + 1.2], [left, height + 1.2])
    if (left > -half) parapet.push([left, height + 0.3])
  }
  for (const side of [-1, 1]) {
    g.profile(parapet.map(([a, z]) => [x + a, z]), y + side * (half - 0.3), 0.6, 'brick')
    alongX(g, parapet.map(([a, z]) => [y + a, z]), x + side * (half - 0.3), 0.6, 'brick')
  }
  if (g.overview) return
  for (const offset of [-2.2, 2.2]) {
    g.archedPanel(x + offset, y - size / 2 - 0.1, 15.2, 1.2, 3.6)
    g.archedPanel(x + offset, y + size / 2 + 0.1, 15.2, 1.2, 3.6)
  }
}

export function sanStae(earlier, overview = false, portal = false) {
  const g = new LandmarkGeometry(overview)
  if (earlier) {
    medievalSanStae(g)
    return g.finish('Inferred medieval San Stae, nave parallel to the canal')
  }

  // The nave ends at the bell tower's front face, 0.3 m from the mapped rear
  // wall. OSM and the 1808 register both map the chancel about 10 m wide, with
  // the tower against its west wall, so the chancel and its roof stop there too.
  const [towerX, towerY] = sanStaeBellTowerSite
  // The shaft is 4.7 by 4.6 m.
  const rear = towerY + 2.3
  const chancelWidth = -2 * (towerX + 2.35)
  plinth(g, 0, 18.5, 19.5, 4.2, 4, 0.2)
  g.box(0, (rear + 18.75) / 2, 0, 23, 18.75 - rear, 14.7, 'brick')
  g.box(0, (rear + 18.825) / 2, 0, 15.6, 18.825 - rear, 18.4, 'brick')
  g.gable(0, (rear + 18.925) / 2, 18.4, 16.5, 18.925 - rear, 4.75)
  g.box(0, -17, 0, chancelWidth, 8.3, 12.15, 'brick')
  g.gable(0, -17, 12.15, chancelWidth, 8.8, 2.5)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      g.box(side * 11.55, -10 + i * 7.6, 1.5, 0.6, 0.7, 12.86, 'trim')
      g.box(side * 11.55, -6.2 + i * 7.6, 6.15, 0.36, 1.65, 3.25, 'ink')
    }
  }
  g.box(0, 19.1, 0.69, 20.6, 1.65, 16.2, 'trim')
  g.archedPanel(0, 20.01, 0.87, 4.1, 7.31)
  for (const x of [-8.62, -4.64, 4.64, 8.62]) column(g, x, 20.03, 0.8, 0.59, 15.9)
  for (const x of [-6.65, 6.65]) {
    g.archedPanel(x, 20.01, 5.1, 1.4, 3.85)
    finial(g, x, 20.4, 5.02, 0.84)
  }
  g.arch(0, 20.05, 5.7, 4.11, 2.48, 0.42, 0.45)
  if (portal) {
    // Lovisa, plate 46. The smaller order ends below the split pediment over the arch.
    for (const side of [-1, 1]) {
      column(g, side * 2.95, 20.28, 0.2, 0.39, 8.7)
      g.profile([[3.64, 9.83], [3.64, 10.1], [1.12, 11.28], [1.12, 10.37]]
        .map(([x, z]) => [side * x, z]), 20.34, 1.08, 'trim')
    }
    g.box(0, 20.29, 8.9, 6.95, 0.95, 0.65, 'stone')
    g.box(0, 20.34, 9.55, 7.45, 1.23, 0.28, 'trim')
  }
  pediment(g, 19.9, 16.92, 21.32, 4.4, 1.93)
  for (const x of [-10, 0, 10]) finial(g, x, 19.9, x === 0 ? 21.42 : 17.04, 1.2)

  g.box(towerX, towerY, 0, 4.7, 4.6, 24.2, 'brick')
  g.box(towerX, towerY, 24.2, 5.03, 4.93, 0.75)
  g.box(towerX, towerY, 24.95, 4.72, 4.65, 3.95, 'stone')
  g.archedPanel(towerX, towerY + 2.37, 25.45, 1.6, 2.85)
  g.round(towerX, towerY, 28.9, 3.65, 0.18, 4.22, 'lead', 4, Math.PI / 4)
  cross(g, towerX, towerY, 33.12, 1.25)
  return g.finish('San Stae with Rossi’s façade')
}
