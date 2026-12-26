import { ExtrudeGeometry, Shape } from 'three'
import { caDaMosto } from './ca-da-mosto.js'
import { arcadeModelsFor, arcadeReading, loredan, timberHouse } from './grand-canal-arcades.js'
import { LandmarkGeometry } from './landmark-geometry.js'

function bays(width, sections, counts, centralBayWeight = 1) {
  const total = sections.reduce((sum, section) => sum + section, 0)
  let left = -width / 2
  return sections.flatMap((section, index) => {
    const sectionWidth = section * width / total
    const count = counts[index]
    const weight = index === 1 ? centralBayWeight : 1
    const regular = count ? sectionWidth / (count - 1 + weight) : sectionWidth
    let edge = left
    left += sectionWidth
    const segment = Array.from({ length: count || 1 }, (_, i) => {
      const span = count && i === Math.floor(count / 2) ? regular * weight : regular
      const opening = { left: edge, span, solid: !count }
      edge += span
      return opening
    })
    return segment
  })
}

function arcade(geometry, model, { below, top, counts, paired, portico }) {
  const { width } = model
  const sections = portico ? model.porticoSections ?? model.sections : model.sections
  const cusped = !portico && model.cuspedLoggia
  const stoneDepth = portico ? 0.44 : 0.32
  const thickness = portico ? 0.23 : 0.13
  const floor = below + (portico ? 0.20 : 0.48)
  const spring = top - (portico ? 2.16 : 1.08)
  const segments = bays(width - 0.72, sections, counts, portico ? 1.26 : 1)
  for (const { left, span, solid } of segments) {
    const x = left + span / 2
    if (solid) {
      geometry.box(x, 0.27, below, span, 0.54, top - below, 'brick')
      continue
    }
    const half = span / 2 - thickness
    const rise = half * (portico ? 1.02 : 1.17)
    const curve = Array.from({ length: 17 }, (_, i) => {
      const angle = Math.PI - Math.PI * i / 16
      const across = Math.cos(angle)
      const cusp = cusped ? 0.20 * (1 - Math.abs(across)) ** 3 : 0
      return [x + (half + thickness) * across, spring + (rise + thickness) * Math.sin(angle) + cusp]
    })
    if (cusped) {
      // The loggia arch has a cusped extrados around a rounded opening.
      const inner = Array.from({ length: 17 }, (_, i) => {
        const angle = Math.PI * i / 16
        return [x + half * Math.cos(angle), spring + rise * Math.sin(angle)]
      })
      geometry.profile([...curve, ...inner], 0.18, stoneDepth, 'trim')
    } else {
      geometry.arch(x, 0.18, spring, half * 2, rise, thickness, stoneDepth)
    }
    geometry.profile([[left, spring], ...curve, [left + span, spring], [left + span, top], [left, top]], 0.30, 0.5, 'brick')
  }

  const openingEdges = new Set(segments.flatMap(({ left, span, solid }) => solid ? [] : [left, left + span])
    .map(edge => Number(edge.toFixed(5))))
  for (const [index, edge] of [...openingEdges].entries()) {
    const radius = portico ? 0.16 : 0.079
    const double = paired === 'all' || (paired === 'ends' && [3, 10].includes(index))
    for (const offset of double ? [-0.10, 0.10] : [0]) {
      const x = edge + offset
      geometry.round(x, 0.18, floor, radius, radius * 0.82, spring - floor - 0.13)
      if (cusped) geometry.round(x, 0.18, spring - 0.13, radius * 0.9, radius * 1.5, 0.15, 'trim', 4, Math.PI / 4)
      else geometry.box(x, 0.18, spring - 0.13, radius * 2.45, radius * 2.45, 0.15, 'trim')
    }
  }
  geometry.box(0, 1.51, below, width, 3.02, floor - below, 'brick')
  geometry.box(0, 0.18, top - 0.10, width, 0.58, 0.14, 'trim')
}

function palace(geometry, id, model, overview) {
  const { width, depth, eaves, ridgeRise, portico, loggia } = model
  geometry.box(0, (depth + 3) / 2, 0, width, depth - 3, eaves, 'brick')
  for (const side of [-1, 1]) {
    geometry.box(side * (width / 2 - 0.18), 1.5, 0, 0.36, 3, eaves, 'brick')
  }
  if (ridgeRise) {
    // The pitched cap runs parallel to the canal front. The covering is a neutral placeholder.
    const profile = new Shape().moveTo(0, 0).lineTo(depth, 0).lineTo(depth / 2, ridgeRise)
    const cap = new ExtrudeGeometry(profile, { depth: width, bevelEnabled: false })
    geometry.add(cap.rotateX(Math.PI / 2).rotateZ(Math.PI / 2).translate(-width / 2, 0, eaves), 'brick', 'roof')
  } else {
    // Give the schematic cap thickness so the brick wall tops stay beneath its surface.
    geometry.box(0, depth / 2, eaves, width, depth, 0.08, 'roof')
  }
  if (overview) {
    geometry.box(0, 1.5, 0, width, 3, eaves, 'brick')
    return
  }
  const floor = 5.2
  geometry.box(0, 3.01, 0.2, width - 0.72, 0.12, eaves - 0.2, 'ink')
  arcade(geometry, model, { below: 0, top: floor, counts: portico, paired: '', portico: true })
  const paired = id === caDaMosto ? '' : id === loredan ? 'ends' : 'all'
  arcade(geometry, model, { below: floor, top: eaves, counts: loggia, paired, portico: false })
}

function house(geometry, model, overview) {
  const { width, depth, eaves, ridgeRise } = model
  geometry.box(0, depth / 2 + 0.26, 0, width, depth - 0.52, eaves, 'wood')
  geometry.gable(0, depth / 2, eaves, width + 0.38, depth + 0.40, ridgeRise, 'wood', 'roof')
  if (overview) return
  geometry.box(0, 0.10, 0, width, 0.20, eaves, 'wood')
  geometry.box(0.6, -0.01, 0.1, 1.05, 0.10, 2.02, 'ink')
  for (const x of [-2.1, 2.1]) geometry.box(x, -0.01, 2.63, 0.83, 0.10, 0.77, 'ink')
  for (const x of [-3.6, -1.25, 1.28, 3.6]) geometry.box(x, -0.02, 0.08, 0.13, 0.18, eaves - 0.08, 'ink')
  geometry.box(0, -0.025, 2.39, width, 0.16, 0.14, 'ink')
}

export function earlyArcadeLandmarks(eraId, reading) {
  return Object.entries(arcadeModelsFor(eraId)).filter(([id]) => id !== loredan || reading?.split(',').includes(arcadeReading)).map(([id, model]) => ({
    id,
    coordinate: /** @type {[number, number]} */ (model.front),
    bearing: model.bearing,
    pickable: true,
    build(overview) {
      const geometry = new LandmarkGeometry(overview)
      if (id === timberHouse) house(geometry, model, overview)
      else palace(geometry, id, model, overview)
      return geometry.finish(id)
    },
  }))
}
