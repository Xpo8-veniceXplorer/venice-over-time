import approach from '../research/data/railway-1846-approach.json' with { type: 'json' }
import { LandmarkGeometry } from './landmark-geometry.js'

function build(overview) {
  const g = new LandmarkGeometry(overview)
  const { masonryStart, masonryWidth: width, rampEnd, trackCentres } = approach
  const spring = 1.1
  const deck = 3.6
  const chord = 10
  const rise = 1.8
  const radius = ((chord / 2) ** 2 + rise ** 2) / (2 * rise)
  const steps = overview ? 8 : 16
  const headStart = -38
  const span = 10
  const spanWidth = 15.8
  const spanEnd = span / 2
  const headEnd = -spanEnd
  const landingEnd = spanEnd + 2
  let archEnd = headStart
  let balustrade

  // Novi gives the chord, rise, and pier widths. Combatti shows ordinary
  // spans grouped by broader piers and a solid head next to Colombola.
  for (let bay = 0; bay < 10; bay++) {
    const start = archEnd - chord
    const intrados = Array.from({ length: steps + 1 }, (_, i) => {
      const offset = chord * (i / steps - 0.5)
      return [start + chord / 2 + offset, spring + rise - radius + Math.sqrt(radius ** 2 - offset ** 2)]
    })
    g.profile([...intrados, [archEnd, deck], [start, deck]], 0, width, 'brick', 'tread')
    const wide = bay === 4
    const pierStart = bay === 9 ? masonryStart : start - (wide ? 14.33 : 3.12)
    const pier = start - pierStart
    const centre = (pierStart + start) / 2
    g.box(centre, 0, -0.3, pier, width, spring + 0.3, 'trim')
    g.box(centre, 0, spring, pier, width, deck - spring, 'brick', 'tread')
    if (wide) balustrade = [pierStart + 1, start - 1]
    archEnd = pierStart
  }

  const headLength = headEnd - headStart
  const headCentre = (headEnd + headStart) / 2
  g.box(headCentre, 0, -0.3, headLength, spanWidth, spring + 0.3, 'trim')
  g.box(headCentre, 0, spring, headLength, spanWidth, deck - spring, 'brick', 'tread')
  const [openStart, openEnd] = balustrade
  for (const side of [-1, 1]) {
    const y = side * (width / 2 - 0.18)
    const headEdge = side * (spanWidth / 2 - 0.18)
    g.box((masonryStart + headStart) / 2, y, deck - 0.27, headStart - masonryStart, 0.44, 0.27, 'trim')
    g.box(headCentre, headEdge, deck - 0.27, headLength, 0.44, 0.27, 'trim')
    for (const [start, end] of [[masonryStart, openStart], [openEnd, headStart]]) {
      g.box((start + end) / 2, y, deck, end - start, 0.36, 0.8, 'trim')
    }
    g.box(headCentre, headEdge, deck, headLength, 0.36, 0.8, 'trim')
    g.box((openStart + openEnd) / 2, y, deck + 0.65, openEnd - openStart, 0.36, 0.15, 'trim')
    for (let post = 1; post < 9; post++) {
      g.round(openStart + (openEnd - openStart) * post / 9, y, deck, 0.11, 0.085, 0.65, 'trim', 8)
    }
  }

  // The cityward span carried the rails across Colombola on larch beams.
  // Leave the full channel open below the deck in both levels of detail.
  g.box(0, 0, deck - 0.28, span, spanWidth, 0.28, 'wood')
  for (const y of [-7.4, -4.9, -2.45, 0, 2.45, 4.9, 7.4]) {
    g.box(0, y, deck - 0.62, span, 0.26, 0.34, 'wood')
  }
  g.box((spanEnd + landingEnd) / 2, 0, -0.3, landingEnd - spanEnd, spanWidth, deck + 0.3, 'trim', 'tread')
  g.profile([[landingEnd, 0], [rampEnd, 0], [landingEnd, deck]], 0, width, 'trim', 'tread')
  for (const centre of trackCentres) {
    for (const y of [centre - 0.72, centre + 0.72]) {
      g.box((masonryStart + landingEnd) / 2, y, deck, landingEnd - masonryStart, 0.075, 0.1, 'iron')
      g.beam([landingEnd, y, deck + 0.05], [rampEnd, y, 0.05], 0.075, 0.1, 'iron')
    }
  }
  return g.finish('1846 railway viaduct and Colombola timber span')
}

export const railwayApproach1846 = {
  id: 'railway-1846',
  coordinate: /** @type {[number, number]} */ (approach.colombola),
  bearing: approach.bearing,
  build,
}
