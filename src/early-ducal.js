import { ExtrudeGeometry, LatheGeometry, Shape, SphereGeometry, Vector2 } from 'three'
import { LandmarkGeometry } from './landmark-geometry.js'
import { churchReadings, defaultChurchReading } from './state.js'

/** @type {[number, number]} */
const ducalAnchor = [12.3397, 45.4345]
/** @type {[number, number]} */
const campanileAnchor = [12.33905, 45.43404]
const bearing = -16

// The x axis runs from the west front towards the apses. Heights share the polygon layer's datum.
function westProfile(g, points, x, depth, tone, upperTone = tone) {
  const shape = new Shape(points.map(([y, z]) => new Vector2(y, z)))
  const geometry = new ExtrudeGeometry(shape, { depth, bevelEnabled: false })
  g.add(geometry.rotateX(Math.PI / 2).rotateZ(Math.PI / 2).translate(x, 0, 0), tone, upperTone)
}

function eastWestRoof(g, west, east, y, eaves, width, rise, wall = 'roof') {
  westProfile(g, [[y - width / 2, eaves], [y + width / 2, eaves], [y, eaves + rise]],
    west, east - west, wall, 'roof')
}

function roundedHead(centre, spring, radius, rise) {
  return Array.from({ length: 13 }, (_, index) => {
    const angle = Math.PI * index / 12
    return [centre + radius * Math.cos(angle), spring + rise * Math.sin(angle)]
  })
}

function archPanel(centre, base, spring, halfSpan, rise) {
  return [[centre - halfSpan, base], [centre + halfSpan, base], ...roundedHead(centre, spring, halfSpan, rise)]
}

/**
 * One bay of the west front before its marble: a shallow blind arch in brick on the wall at x, with a door where one is given.
 * The Procuratoria counts four entrances and, in the southern bay, a later chapel's window. Sizes and mouldings are inferred (C).
 */
function brickBay(g, x, y, spring, halfSpan, rise, door) {
  const edge = .4
  // The backs reach into the wall, whose outer bays turn away slightly at the corners.
  westProfile(g, archPanel(y, .15, spring, halfSpan, rise), x - .08, .4, 'brick')
  westProfile(g, [[y + halfSpan, .15], [y + halfSpan + edge, .15],
    ...roundedHead(y, spring, halfSpan + edge, rise + edge),
    [y - halfSpan - edge, .15], [y - halfSpan, .15],
    ...roundedHead(y, spring, halfSpan, rise).reverse()], x - .26, .58, 'brick')
  if (door) westProfile(g, archPanel(y, .15, door.spring, door.halfSpan, door.halfSpan), x - .14, .12, 'ink')
}

const mainDoor = { spring: 3.9, halfSpan: 1.5 }
const sideDoor = { spring: 2.7, halfSpan: 1.1 }

function firstChurch(reading, overview) {
  const g = new LandmarkGeometry(overview)
  const roof = (west, east, y, eaves, width, rise) => eastWestRoof(g, west, east, y, eaves, width, rise, 'wall')
  if (reading === 'cattaneo') {
    g.box(8, 0, 7.95, 54, 10, 4, 'wall', 'roof')
    roof(-19, 35, 0, 11.95, 10, 3)
    for (const y of [-8, 8]) roof(-19, 35, y, 7.95, 6, 1.3)
  } else if (reading === 'forlati') {
    g.round(20, 3, 9.95, 6.8, 6.8, 2, 'wall')
    g.dome(20, 3, 11.95, 6.8, 6, 'roof')
    roof(-15, 13, 2.5, 9.95, 16, 2.8)
    roof(27, 38, 1, 9.95, 12, 2.4)
    for (const y of [-10, 18]) g.gable(17.5, y, 9.95, 23, 12, 2.4, 'wall', 'roof')
  } else if (reading === 'dorigo') {
    g.round(27.5, 1, 6.95, 4.7, 4.7, 1.1, 'wall')
    g.dome(27.5, 1, 8.05, 4.7, 4, 'roof')
    roof(14, 23, 1, 6.95, 13, 1.6)
    roof(32, 41, 1, 6.95, 12, 1.6)
  } else {
    g.box(1, 1, 9.95, 42, 11, 3.5, 'wall', 'roof')
    roof(-20, 36, 1, 9.95, 11, 2)
    roof(-20, 22, 1, 13.45, 11, 3)
    g.gable(18, 2, 10.9, 16, 36, 3.3, 'wall', 'roof')
  }
  return g.finish('First San Marco, ' + reading)
}

// Approximate centres on the surviving quincunx. The published 28.5 m is the inner central apex.
const domes = [
  { x: 12, y: 2, radius: 8.5, low: 9.5, high: 19, drum: 4.5 },
  { x: -8.5, y: 2, radius: 8.7, low: 8.5, high: 15, drum: 3 },
  { x: 34, y: 1, radius: 7.4, low: 7.2, high: 14, drum: 3 },
  { x: 12, y: 22, radius: 7.1, low: 7, high: 14, drum: 3 },
  { x: 12, y: -20.5, radius: 7.1, low: 7, high: 14, drum: 3 },
]

function contariniRoof(raised, overview) {
  const g = new LandmarkGeometry(overview)
  const spring = 18.95
  for (const { x, y, radius, low, high, drum } of domes) {
    if (!raised) {
      g.dome(x, y, spring, radius, low + 0.6, 'brick')
      continue
    }
    const rise = high - drum
    g.round(x, y, spring, radius, radius, drum, 'stone')
    const profile = [[1, 0], [1.04, .16], [1.01, .37], [.87, .60],
      [.64, .80], [.36, .93], [.14, 1]]
    const shell = new LatheGeometry(profile.map(([r, z]) => new Vector2(r * radius, z * rise)), overview ? 12 : 32)
    g.add(shell.rotateX(Math.PI / 2).translate(x, y, spring + drum), 'lead')
    g.round(x, y, spring + high - .05, .14 * radius, .16 * radius, 1.8, 'ink')
    g.dome(x, y, spring + high + 1.74, .17 * radius, .9, 'lead')
  }
  // The door from the west into the nave. The narthex hides it wherever one is drawn.
  if (!raised) brickBay(g, -20, 2, 5.4, 3, 3.8, mainDoor)
  return g.finish(raised ? 'Lead-covered outer domes' : 'Low masonry domes')
}

/** One gilded horse on its plinth, facing west. The city model from 1500 reuses it on its own terrace. */
export function horse(g, y, x = -23.6, plinth = 11.35, base = 9.96) {
  g.box(x, y, base, 2.4, 1.5, plinth - base, 'trim')
  const volume = (dx, dz, width, depth, height) => {
    const body = new SphereGeometry(1, 10, 7)
    g.add(body.scale(width, depth, height).translate(x + dx, y, plinth + dz), 'gilt')
  }
  volume(0, 1.35, 1.04, .37, .44)
  volume(-.62, 1.78, .37, .24, .62)
  volume(-1.02, 2.22, .39, .23, .23)
  for (const side of [-1, 1]) {
    const legY = y + side * .23
    g.beam([x + .62, legY, plinth + 1.34], [x + .8, legY, plinth], .15, .16, 'gilt')
    g.beam([x - .65, legY, plinth + 1.35], [x - .75 - side * .19, legY, plinth], .14, .16, 'gilt')
    g.beam([x - 1, y + side * .11, plinth + 2.27], [x - .95, y + side * .14, plinth + 2.53], .12, .11, 'gilt')
  }
  g.beam([x + .85, y, plinth + 1.57], [x + 1.35, y, plinth + .52], .15, .16, 'gilt')
}

function westFront(raised, overview) {
  const g = new LandmarkGeometry(overview)
  const bays = [-11.5, -4.7, 2, 8.7, 15.5]
  for (const [index, y] of bays.entries()) {
    const central = index === 2
    const width = central ? 3.0 : 2.5
    const spring = central ? 5.4 : 4.7
    const rise = central ? 3.8 : 2.4
    if (raised) westProfile(g, archPanel(y, .15, spring, width, rise), -25.55, .12, 'ink')
    // The southern bay (index 0) stays blind.
    else brickBay(g, -25.5, y, spring, width, rise, central ? mainDoor : index > 0 && sideDoor)
    if (raised) {
      if (central) {
        // The Procuratoria dates three stepped archivolts to the mid-13th century.
        // The widths and setbacks fit the schematic opening.
        const offsets = [0, .20, .43, .68]
        for (let band = 0; band < offsets.length - 1; band++) {
          const inner = offsets[band]
          const outer = offsets[band + 1]
          const front = -25.66 - band * .24
          const depth = -24.98 - front
          const trim = [...roundedHead(y, spring, width + outer, rise + outer),
            ...roundedHead(y, spring, width + inner, rise + inner).reverse()]
          westProfile(g, trim, front, depth, 'trim')
          for (const side of [-1, 1]) {
            g.box(front + depth / 2, y + side * (width + (inner + outer) / 2), .15,
              depth, outer - inner, spring - .15, 'trim')
          }
        }
      } else {
        const trim = [...roundedHead(y, spring, width + .52, rise + .52),
          ...roundedHead(y, spring, width, rise).reverse()]
        westProfile(g, trim, -25.78, .68, 'trim')
        for (const side of [-1, 1]) {
          g.box(-25.43, y + side * (width + .24), .15, .66, .47, spring - .15, 'trim')
        }
      }
      // The silhouette of the upper front precedes its late-medieval Gothic crowning.
      westProfile(g, archPanel(y, 10, 11.6, width, central ? 3.3 : 2.5), -20.2, .45, 'trim')
      westProfile(g, archPanel(y, 10.45, 11.6, width - .45, central ? 2.85 : 2.05), -20.31, .16, 'ink')
    }
  }
  if (raised) {
    g.box(-23.9, 2, 9.97, 3.1, 9.1, .3, 'trim')
    for (const y of [-1.6, .8, 3.2, 5.6]) horse(g, y)
  }
  return g.finish(raised ? 'Marble west front and four bronze horses' : 'West entrance')
}

function campanileHead(overview) {
  const g = new LandmarkGeometry(overview)
  g.box(0, 0, 59.97, 12.7, 12.7, .9, 'trim')
  const floor = 60.87
  g.box(0, 0, floor, 2.6, 2.6, 6.8, 'ink')
  for (const side of [-1, 1]) {
    for (const offset of [-5.5, -1.8, 1.8, 5.5]) {
      g.box(offset, side * 5.5, floor, 1, 1, 6.8, 'trim')
      if (Math.abs(offset) < 5) g.box(side * 5.5, offset, floor, 1, 1, 6.8, 'trim')
    }
    for (const offset of [-3.65, 0, 3.65]) {
      g.arch(offset, side * 5.5, 65.55, 2.6, 1.4, .5, 1, 'trim')
      const rim = [...roundedHead(offset, 65.55, 1.8, 1.9),
        ...roundedHead(offset, 65.55, 1.3, 1.4).reverse()]
      westProfile(g, rim, side * 5.5 - .5, 1, 'trim')
    }
  }
  g.box(0, 0, 67.64, 12.7, 12.7, 1.3, 'trim')
  g.round(0, 0, 68.9, 8, .18, 17, 'gilt', 4, Math.PI / 4)
  return g.finish('Medieval belfry and copper-clad spire')
}

function zianiWing(basin, overview) {
  const g = new LandmarkGeometry(overview)
  if (basin) {
    eastWestRoof(g, -8, 64, -101, 14.97, 22, 4.2)
    for (let x = 2; x <= 54; x += 5.2) {
      g.archedPanel(x, -112.02, .2, 3.85, 7.4)
      g.archedPanel(x, -112.02, 8.7, 2.6, 4.1)
    }
  } else {
    g.gable(-.5, -59.5, 13.97, 15, 61, 3.6)
    for (let y = -84; y < -42; y += 5.2) {
      westProfile(g, archPanel(y, .2, 4.9, 1.9, 1.9), -8.13, .19, 'ink')
      westProfile(g, archPanel(y, 8.4, 11.1, 1.25, 1.25), -8.13, .19, 'ink')
    }
  }
  return g.finish(basin ? 'Ziani basin wing roof and Romanesque openings' : 'Ziani Piazzetta roof and Romanesque openings')
}

function zianiTowers(overview) {
  const g = new LandmarkGeometry(overview)
  for (const [x, y, width, depth] of [[-2.5, -32.5, 11, 11], [57, -71.5, 12, 13]]) {
    const merlons = []
    for (const side of [-1, 1]) {
      for (const along of [-1, 0, 1]) merlons.push([x + along * (width / 2 - .6), y + side * (depth / 2 - .45), 19.96, 1.2, .9, 1])
      merlons.push([x + side * (width / 2 - .45), y, 19.96, .9, 1.2, 1])
    }
    g.boxes(merlons, 'brick')
  }
  return g.finish('Crenellated towers of the older palace')
}

function pointedHead(centre, spring, halfSpan, rise) {
  const radius = (halfSpan ** 2 + rise ** 2) / (2 * halfSpan)
  return Array.from({ length: 13 }, (_, index) => {
    const offset = (index / 6 - 1) * halfSpan
    const distance = radius - halfSpan + Math.abs(offset)
    return [centre + offset, spring + Math.sqrt(Math.max(0, radius ** 2 - distance ** 2))]
  })
}

function gothicWorks(overview) {
  const g = new LandmarkGeometry(overview)
  const front = -111.25
  // A representative run of pointed arches makes the building site legible. Its progress is undated.
  const firstPier = 39
  const bays = 5
  const bay = 4.25
  const spring = 4.8
  for (let i = 0; i <= bays; i++) {
    const x = firstPier + i * bay
    g.box(x, front, 1.15, .85, .85, spring - 1.15, 'stone')
    g.box(x, front, spring - .27, 1.25, 1.25, .4, 'trim')
    if (i === bays) continue
    const mid = x + bay / 2
    const outer = pointedHead(mid, spring, bay / 2, 2.7)
    const inner = pointedHead(mid, spring, bay / 2 - .55, 2).reverse()
    g.profile([...outer, ...inner], front, 1.2, 'stone')
  }
  for (let x = -3.5; x < firstPier - 2; x += bay) {
    g.box(x, front, 1.15, 1.25, 1.25, .75, 'stone')
  }
  return g.finish('Pointed arcade under construction on the Molo')
}

/**
 * Additive details for the early ducal GeoJSON extrusions, in the engraving layer's local metres.
 * @returns {{id: string, coordinate: [number, number], bearing: number, pickable?: boolean, build: (overview: boolean) => import('three').Group}[]}
 */
export function earlyDucalLandmarks(eraId, reading = defaultChurchReading) {
  if (eraId === 'c840') {
    const selected = churchReadings.find(value => value === reading) ?? defaultChurchReading
    return [{ id: 'ducal-first-' + selected, coordinate: ducalAnchor, bearing, pickable: true,
      build: overview => firstChurch(selected, overview) }]
  }
  // c. 1100 draws the Contarini church of 1094 with the low brick domes of c. 1200 and its west door, and none of the later works.
  if (eraId === 'c1100') return [{ id: 'ducal-basilica', coordinate: ducalAnchor, bearing, build: overview => contariniRoof(false, overview) }]
  // c. 1120 adds the bare brick west narthex of c. 1200, without its later marble and bronze.
  if (eraId === 'c1120') return [
    { id: 'ducal-basilica', coordinate: ducalAnchor, bearing, build: overview => contariniRoof(false, overview) },
    { id: 'ducal-basilica-west', coordinate: ducalAnchor, bearing, build: overview => westFront(false, overview) },
  ]
  // c. 1160 keeps the church and narthex of c. 1120; the campanile's finished shaft is an extrusion, without its head.
  if (eraId === 'c1160') return [
    { id: 'ducal-basilica', coordinate: ducalAnchor, bearing, build: overview => contariniRoof(false, overview) },
    { id: 'ducal-basilica-west', coordinate: ducalAnchor, bearing, build: overview => westFront(false, overview) },
  ]
  if (eraId !== 'c1200' && eraId !== 'c1346') return []
  const raised = eraId === 'c1346'
  return [
    { id: 'ducal-basilica', coordinate: ducalAnchor, bearing, build: overview => contariniRoof(raised, overview) },
    { id: raised ? 'ducal-basilica-west-marble' : 'ducal-basilica-west', coordinate: ducalAnchor, bearing, build: overview => westFront(raised, overview) },
    { id: 'ducal-campanile', coordinate: campanileAnchor, bearing, build: campanileHead },
    { id: 'ducal-ziani-piazzetta', coordinate: ducalAnchor, bearing, build: overview => zianiWing(false, overview) },
    { id: 'ducal-ziani-towers', coordinate: ducalAnchor, bearing, build: zianiTowers },
    raised
      ? { id: 'ducal-gothic-basin-works', coordinate: ducalAnchor, bearing, build: gothicWorks }
      : { id: 'ducal-ziani-basin', coordinate: ducalAnchor, bearing, build: overview => zianiWing(true, overview) },
  ]
}
