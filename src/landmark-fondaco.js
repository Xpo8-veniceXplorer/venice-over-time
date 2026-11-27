import { LandmarkGeometry } from './landmark-geometry.js'

export function fondaco(year, overview = false) {
  const g = new LandmarkGeometry(overview)
  if (year < 1505) {
    // The predecessor occupied the site. Its exact perimeter and elevation are uncertain.
    g.box(0, 12, 0, 41, 20, 14, 'brick')
    g.beam([0, 2, 13.8], [0, 12, 17.6], 41.6, 0.65, 'roof')
    g.beam([0, 12, 17.6], [0, 22, 13.8], 41.6, 0.65, 'roof')
    return g.finish('Inferred Fondaco before the 1505 fire')
  }

  // The historic plan puts the open courtyard at about 40% of the block width.
  const is1913 = year === 1913
  const covered = year >= 1997
  const height = 21.8
  const front = 23.75
  const back = -23.5
  const courtyard = 9.65
  const halfWidth = 23.55
  const porticoHalf = 12.2
  const porticoBack = 19.2
  const wingWidth = halfWidth - courtyard

  for (const side of [-1, 1]) {
    const x = side * (halfWidth + courtyard) / 2
    g.box(x, (back + porticoBack) / 2, 0, wingWidth, porticoBack - back, height, 'stone')
    g.box(side * (halfWidth + porticoHalf) / 2, (front + porticoBack) / 2, 0, halfWidth - porticoHalf, front - porticoBack, height, 'stone')
    g.gable(x, 0.125, height, wingWidth + 0.25, front - back + 0.28, 3.2)
  }
  g.box(0, (back - courtyard) / 2, 0, courtyard * 2, -back - courtyard, height, 'stone')
  g.box(0, (porticoBack + courtyard) / 2, 0, courtyard * 2, porticoBack - courtyard, height, 'stone')
  g.box(0, (front + porticoBack) / 2, 6.2, porticoHalf * 2, front - porticoBack, height - 6.2, 'stone')

  for (const side of [-1, 1]) {
    const outer = side > 0 ? front : back
    const inner = side * courtyard
    const mid = (outer + inner) / 2
    if (side > 0 && year >= 2016) {
      g.box(0, (outer + mid) / 2, height, courtyard * 2, outer - mid, 0.42, 'wood')
      g.box(0, outer - 0.65, height + 0.42, courtyard * 2, 0.21, 1.08, 'trim')
    } else {
      g.beam([0, outer, height - 0.1], [0, mid, height + 3.2], courtyard * 2 + 0.32, 0.58, 'roof')
    }
    g.beam([0, mid, height + 3.2], [0, inner, height - 0.1], courtyard * 2 + 0.32, 0.58, 'roof')
  }

  // Five large canal loading arches. Cut the portico opening through the
  // facade thickness in each bay and recess the wall behind it.
  const pitch = porticoHalf * 2 / 5
  const radius = 2.06
  const spring = 3.65
  const porticoDepth = 0.94
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * pitch
    const points = [[x - pitch / 2, spring], [x - radius, spring]]
    for (let j = 1; j <= 12; j++) {
      const a = Math.PI * (1 - j / 12)
      points.push([x + radius * Math.cos(a), spring + radius * Math.sin(a)])
    }
    points.push([x + pitch / 2, spring], [x + pitch / 2, 6.42], [x - pitch / 2, 6.42])
    g.profile(points, front - 0.25, porticoDepth)
    g.arch(x, front + 0.23, spring, radius * 2, radius, 0.25, 0.32)
    for (const edge of [-1, 1]) {
      const pier = x + edge * (pitch / 2 + radius) / 2
      g.box(pier, front - 0.25, 0, pitch / 2 - radius, porticoDepth, spring, 'trim')
    }
    g.archedPanel(x, porticoBack + 0.14, 0.45, 2.7, 4.25)
  }

  g.box(0, front + 0.04, 6.4, halfWidth * 2, 0.52, 0.35, 'trim')
  g.box(0, front + 0.04, 12.33, halfWidth * 2, 0.42, 0.35, 'trim')
  g.box(0, front + 0.07, 21.58, halfWidth * 2, 0.65, 0.56, 'trim')
  for (let i = -11; i <= 11; i++) {
    const x = i * 1.99
    g.box(x, front + 0.05, 22.12, 0.77, 0.7, 0.86, 'trim')
    g.gable(x, front + 0.05, 22.98, 0.77, 0.7, 0.51, 'trim')
  }
  const windowCenters = is1913
    ? [-20.96, ...[-15.7, -10.5, -5.1, 0, 5.3, 10.7, 15.8].flatMap(x => [x - 0.95, x + 0.95]), 20.96]
    : Array.from({ length: 17 }, (_, i) => (i - 8) * 2.62)
  for (const x of windowCenters) {
    g.archedPanel(x, front + 0.05, 7.56, 1.13, 3.18)
    g.box(x, front + 0.05, 13.55, 1.19, 0.24, 2.21, 'ink')
    g.box(x, front + 0.05, 18.1, 1.19, 0.24, 2.15, 'ink')
    g.box(x, front + 0.22, 17.88, 1.48, 0.44, 0.23, 'trim')
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      g.box(side * (15.2 + i * 2.8), front + 0.03, 2.12, 1.22, 0.24, 1.5, 'ink')
    }
    g.box(side * 18.27, front + 0.28, 6.74, 10.56, 0.82, 0.37, 'trim')
  }

  if (is1913) {
    // Filippi shows exterior shutters and slender stacks with simple caps.
    if (!overview) {
      for (const [window, z] of [[2, 13.55], [6, 13.55], [11, 13.55], [5, 18.1], [13, 18.1]]) {
        for (const side of [-1, 1]) {
          g.box(windowCenters[window] + side * 0.84, front + 0.19, z, 0.42, 0.16, 2.1, 'wood')
        }
      }
    }
    for (const [x, top] of [[-14.3, 25.4], [-5.7, 24.95], [4.6, 25.25], [13.8, 25.55]]) {
      const shoulder = top - 0.16
      g.profile([
        [x - 0.37, height], [x + 0.37, height], [x + 0.37, shoulder], [x + 0.49, shoulder],
        [x + 0.49, top], [x - 0.49, top], [x - 0.49, shoulder], [x - 0.37, shoulder],
      ], front - 2.3, 0.8, 'brick')
    }
  }

  if (year === 1729) {
    // Canaletto’s c. 1727 view records conspicuous flared chimney caps.
    for (let i = -4; i <= 4; i++) {
      const x = i * 4.85
      g.box(x, front - 1.88, 22.1, 0.7, 0.84, 2.63, 'brick')
      g.round(x, front - 1.88, 24.73, 0.46, 0.72, 0.68, 'brick', 4, Math.PI / 4)
    }
  }

  g.box(0, 0, 0, courtyard * 2, courtyard * 2, 0.28, 'trim')
  g.round(0, -6.8, 0.28, 0.75, 0.75, 0.82)
  if (is1913) {
    // The cover is documented. Its section and framing use schematic dimensions.
    const eave = height - 0.08
    const ridge = height + 0.68
    const span = courtyard * 2 + 0.35
    for (const side of [-1, 1]) {
      g.beam([0, side * courtyard, eave], [0, 0, ridge], span, 0.12, 'glass')
      g.box(0, side * courtyard, eave, span, 0.16, 0.19, 'iron')
      if (!overview) {
        for (let i = -3; i <= 3; i++) {
          const x = i * 3.2
          g.beam([x, side * courtyard, eave + 0.07], [x, 0, ridge + 0.07], 0.12, 0.12, 'iron')
        }
      }
    }
    g.box(0, 0, ridge, span, 0.16, 0.16, 'iron')
    return g.finish('Fondaco dei Tedeschi with a schematic iron-and-glass courtyard cover')
  }

  if (covered) {
    // Show the covered courtyard at the scale of the roof opening.
    g.box(0, 0, 20.65, courtyard * 2 + 0.35, courtyard * 2 + 0.35, 0.48, 'lead')
    for (let i = -4; i <= 4; i++) g.box(i * 2.1, 0, 21.09, 0.15, courtyard * 2, 0.18, 'trim')
  }

  return g.finish(covered ? 'Fondaco dei Tedeschi with a covered courtyard' : 'Fondaco dei Tedeschi with a canal portico and open courtyard')
}
