import { quayDepth } from './ground-relief.js'
import { LandmarkGeometry } from './landmark-geometry.js'

function rail(g, half, width, segments, deck, { tone = 'wood', height = 1.2, cross = false } = {}) {
  for (const side of [-1, 1]) {
    const y = side * (width / 2 - 0.24)
    for (let i = 0; i <= segments; i++) {
      const x = half * (2 * i / segments - 1)
      const z = deck(x)
      g.box(x, y, z - 0.08, 0.25, 0.35, height + 0.12, tone)
      if (i === segments) break
      const nextX = half * (2 * (i + 1) / segments - 1)
      const nextZ = deck(nextX)
      g.beam([x, y, z + height], [nextX, y, nextZ + height], 0.32, 0.23, tone)
      if (cross) {
        g.beam([x, y, z + 0.15], [nextX, y, nextZ + height], 0.16, 0.18, tone)
        g.beam([x, y, z + height], [nextX, y, nextZ + 0.15], 0.16, 0.18, tone)
      }
    }
  }
}

function continuousDeck(g, half, width, segments, top, bottom, tone) {
  const xs = Array.from({ length: segments + 1 }, (_, i) => half * (2 * i / segments - 1))
  g.profile([...xs.map(x => [x, bottom(x)]), ...xs.toReversed().map(x => [x, top(x)])], 0, width, tone)
}

function treads(g, half, width, count, deck, tone = 'trim', upperTone = tone, thickness = 0.19) {
  const step = half / count
  for (let i = 0; i < count; i++) {
    const x = step * (i + 0.5)
    for (const sign of [-1, 1]) {
      g.box(sign * x, 0, deck(x) - thickness, step + 0.02, width, thickness, tone, upperTone)
    }
  }
}

export function timberRialto(overview = false) {
  const g = new LandmarkGeometry(overview)
  const land = 23
  const pivot = 5
  const deck = x => 0.45 + (land - Math.abs(x)) * 0.235
  for (const side of [-1, 1]) {
    g.profile([
      [side * land, 0], [side * pivot, deck(pivot) - 0.65],
      [side * pivot, deck(pivot)], [side * land, deck(land)],
    ], 0, 7, 'wood')

    for (const x of [5, 10.5, 16, 21]) {
      const high = deck(x) - 0.35
      for (const y of [-3.1, 3.1]) {
        g.box(side * x, y, -0.35, 0.83, 0.83, high + 0.35, 'wood')
        if (x < 21) g.beam([side * x, y, 0.4], [side * (x + 5), y, deck(x + 5) - 0.35], 0.44, 0.46)
        g.beam([side * x, y, high], [side * x, -y, 0.25], 0.34, 0.4)
        g.box(side * x, y, deck(x) - 0.12, 0.23, 0.21, 1.42, 'wood')
      }
      g.box(side * x, 0, high - 0.3, 0.65, 7.6, 0.5, 'wood')
    }

    // Carpaccio's 1496 painting shows boarded shops along the fixed ramps.
    // Keep the movable leaves and the central pedestrian passage clear.
    for (const bank of [-1, 1]) {
      const start = side * 6.1, end = side * 20.5
      const profile = (low, high) => [
        [start, deck(start) + low], [end, deck(end) + low],
        [end, deck(end) + high], [start, deck(start) + high],
      ]
      g.profile(profile(0, 2.65), bank * 3.32, 0.24, 'wood')
      g.profile(profile(2.65, 2.91), bank * 2.58, 1.95, 'roof')
      for (const x of [6.2, 11, 15.7, 20.4]) {
        g.box(side * x, bank * 1.75, deck(x), 0.18, 0.18, 2.7, 'wood')
      }
    }
    for (const y of [-3.1, 3.1]) {
      g.beam([side * land, y, deck(land) + 1.24], [side * pivot, y, deck(pivot) + 1.24], 0.26, 0.26)
      g.beam([side * pivot, y, deck(pivot)], [side * 1.7, y, 9.5], 0.33, 0.38)
    }

    g.profile([
      [side * pivot, deck(pivot) - 0.3], [side * 1.7, 9.22],
      [side * 1.7, 9.58], [side * pivot, deck(pivot)],
    ], 0, 6.5, 'wood')
  }
  return g.finish('Timber Rialto with raised leaves and boarded shop ranges')
}

export function stoneRialto(overview = false, today = false) {
  const g = new LandmarkGeometry(overview)
  // Tav. III, fig. 1, and Tav. IV: the stepped lanes stop at the end piers,
  // where the shop rows end, 22.915 m from the centre.
  const half = 6.83 / 2 + 6 * 3.25
  // Rondelet 1841, p. 26: 22.93 m between the balustrades, whose inner faces
  // rail() sets 0.415 m inside the deck's edges. The central street is 6.45 m
  // and each shop row 5.01 m, which leaves the side lanes 3.22 m.
  const width = 23.75
  const street = 6.45
  const depth = 5.01
  // Tav. IV measures from mean water. In Today use the same waterline as the
  // boats and quay walls. The historical models retain their original datum.
  const level = today ? -quayDepth : 0
  const radius = 19.22
  const crown = level + 7.5
  const centre = crown - radius
  const arc = angle => [radius * Math.cos(angle), centre + radius * Math.sin(angle)]
  // The abutment faces stand 27.6 m apart at the water. The right face splays
  // to meet the arc where the circle is 28.83 m wide, Rondelet's chord. The
  // left face rises almost vertically to meet it higher, so the opening 6.39 m
  // below the crown is about 28.2 m.
  const water = 13.8
  const spring = [Math.PI - Math.acos((water + 0.1) / radius), Math.acos(28.83 / 2 / radius)]
  const intrados = Array.from({ length: 33 }, (_, i) => arc(spring[0] + (spring[1] - spring[0]) * i / 32))
  const top = crown + 1.7
  // Tav. IV: the balustrade falls 0.26 m per metre from the end piers and
  // rounds over the crown within 4.8 m of the centre, so 21.24 m out the lane
  // is 4.9 m below its level at the crown and 3.87 m above the water at the end piers.
  const fall = 0.26
  const rounding = 4.8
  const deck = x => top - fall * (Math.abs(x) < rounding ? x * x / (2 * rounding) : Math.abs(x) - rounding / 2)
  const upper = Array.from({ length: 49 }, (_, i) => {
    const x = half * (1 - i / 24)
    // The ramp rises up to 0.11 m across half a tread. Bed the entire
    // photographed pavement in the stone support, including its downhill lip.
    return [x, deck(x) - (today ? 0.22 : 0)]
  })
  const base = level - 0.35
  g.profile([[-half, base], [-water, base], [-water, level], ...intrados, [water, level], [water, base], [half, base], ...upper], 0, width)
  // Tav. III draws about 52 treads on each half of a side lane.
  treads(g, half, width - 0.5, today ? 52 : 28, deck, 'trim', today ? 'tread' : 'trim', today ? 0.44 : 0.19)

  // Tav. III, fig. 1: beyond the end piers a landing crosses the bridge, 26.2 m
  // out at San Polo and 26.5 m at San Marco. At San Marco, Today's buildings
  // stand from 24.55 m and those of 1846–1913 from 24.73 m, so it stops at 24.5 m.
  const landing = deck(half)
  const reach = { sanPolo: 26.2, sanMarco: 24.5 }
  g.box(-(half + reach.sanPolo) / 2, 0, -0.35, reach.sanPolo - half, width, landing + 0.35)
  g.box((half + reach.sanMarco) / 2, 0, -0.35, reach.sanMarco - half, width, landing + 0.35)
  // Tav. III carries the north balustrade round the San Polo landing to the
  // north lane's flight. Elsewhere the plan's landings meet buildings that
  // the bake sets further off, so the same 1.15 m parapet closes those edges
  // and leaves the flights open.
  const parapet = (x0, x1, y0, y1) => g.box((x0 + x1) / 2, (y0 + y1) / 2, landing, x1 - x0, y1 - y0, 1.15, 'trim')
  const edge = width / 2 - 0.25
  parapet(-reach.sanPolo, -half, edge, width / 2)
  parapet(-reach.sanPolo, 0.25 - reach.sanPolo, 7.6, edge)
  parapet(-reach.sanPolo, 0.25 - reach.sanPolo, -width / 2, -2.5)
  parapet(reach.sanMarco - 0.25, reach.sanMarco, 2.7, width / 2)
  parapet(reach.sanMarco - 0.25, reach.sanMarco, -width / 2, -2.15)
  // Flights descend from the landings to the quay with Tav. IV's risers of
  // about 0.13 m and Tav. III's treads of about 0.32 m. Today the landing
  // stands 1.87 m above the quay, giving 14 risers instead of 30.
  const risers = Math.round(landing / 0.13)
  const rise = landing / risers
  const flight = (start, sign, middle, breadth, across = false) => {
    const points = [[start, 0]]
    for (let i = 1; i < risers; i++) {
      points.push([start + sign * (i - 1) * 0.32, landing - i * rise], [start + sign * i * 0.32, landing - i * rise])
    }
    points.push([start + sign * (risers - 1) * 0.32, 0])
    // Rotated a quarter turn, the profile runs across the bridge.
    if (across) g.profile(points, -middle, breadth, 'trim', 'trim', Math.PI / 2)
    else g.profile(points, middle, breadth, 'trim')
  }
  // Tav. III draws the San Polo street (G) and the north lane's flight (E)
  // leaving the landing side by side, and a south flight down to the Riva del
  // Vin. At San Marco the street (H) continues and both lanes turn down to the
  // rive. OpenStreetMap's steps follow the same plan. The model joins G and E
  // in one flight and gives G and H the same steps as the side flights, where
  // the plan draws the streets with a few broad breaks. The street flights
  // keep at least 0.18 m clear of the buildings of every stone edition.
  flight(-reach.sanPolo, -1, 2.55, 10.1)
  flight(reach.sanMarco, 1, 0.275, 4.85)
  flight(-width / 2, -1, -(half + reach.sanPolo) / 2, reach.sanPolo - half, true)
  for (const side of [-1, 1]) flight(side * width / 2, side, (half + reach.sanMarco) / 2, reach.sanMarco - half, true)
  for (const y of [-1, 1]) {
    const ring = Array.from({ length: 33 }, (_, i) => spring[0] + (spring[1] - spring[0]) * i / 32)
    g.profile([
      ...ring.map(angle => [(radius + 0.75) * Math.cos(angle), centre + (radius + 0.75) * Math.sin(angle)]),
      ...ring.toReversed().map(arc),
    ], y * (width / 2 + 0.07), 0.36, 'trim')
  }
  rail(g, half, width, 24, deck, { tone: 'trim', height: 1.15 })

  // Tav. IV: six bays of 3.25 m on each side of a 6.83 m loggia, under one
  // cornice 5.42 m above the lane that falls with the ramp. Each bay's roof
  // steps from the cornice at its upper end.
  const loggia = 6.83 / 2
  const bay = 3.25
  const cornice = x => deck(x) + 5.42
  for (const row of [-1, 1]) {
    const y = row * (street + depth) / 2
    for (const side of [-1, 1]) {
      const ends = Array.from({ length: 7 }, (_, i) => side * (loggia + i * bay))
      const along = Array.from({ length: 25 }, (_, i) => side * (loggia + i * bay / 4))
      const eaves = ends.slice(0, 6).map(x => cornice(x) + 0.15)
      g.profile([
        ...along.map(x => [x, deck(x) - 0.26]),
        ...ends.toReversed().flatMap((x, i) => i === 0 ? [[x, eaves[5]]] : i === 6 ? [[x, eaves[0]]] : [[x, eaves[6 - i]], [x, eaves[5 - i]]]),
      ], y, depth, 'stone')
      g.profile([
        ...along.map(x => [x, cornice(x) - 0.15]),
        ...along.toReversed().map(x => [x, cornice(x) + 0.15]),
      ], y, depth + 0.2, 'trim')
      for (let i = 0; i < 6; i++) {
        const x = (ends[i] + ends[i + 1]) / 2
        const z = deck(x) - 0.26
        if (today) {
          // The 2024 Fondaco view shows stepped slopes with the ridge along the row.
          const overhang = (depth + 0.25) / 2
          g.profile([[y - overhang, eaves[i]], [y + overhang, eaves[i]], [y, eaves[i] + 0.95]],
            -x, bay, 'roof', 'roof', Math.PI / 2)
        } else g.gable(x, y, eaves[i], bay, depth + 0.25, 0.95)
        g.archedPanel(x, y - row * (depth / 2 + 0.025), z + 0.32, 1.42, 2.56)
        g.archedPanel(x, y + row * (depth / 2 + 0.025), z + 1.25, 0.94, 1.5)
      }
    }
    // The opening is 4.46 m wide and rises 7.42 m above the deck, into the
    // cornice at 7.05–7.45 m. The pediment's apex is 8.73 m up.
    const opening = 4.46 / 2
    const springing = top + 7.42 - opening
    const band = [top + 7.05, top + 7.45]
    const pier = loggia - opening
    for (const x of [-1, 1]) g.box(x * (loggia - pier / 2), y, deck(loggia) - 0.26, pier, depth + 0.15, springing - deck(loggia) + 0.26, 'trim')
    const vault = from => Array.from({ length: 17 }, (_, i) => {
      const angle = Math.PI - from + (2 * from - Math.PI) * i / 16
      return [opening * Math.cos(angle), springing + opening * Math.sin(angle)]
    })
    g.profile([[-loggia, springing], ...vault(0), [loggia, springing], [loggia, band[1]], [-loggia, band[1]]], y, depth + 0.15, 'trim')
    const cut = Math.acos(Math.sqrt(opening ** 2 - (band[0] - springing) ** 2) / opening)
    g.profile([[-loggia - 0.18, band[0]], ...vault(cut), [loggia + 0.18, band[0]], [loggia + 0.18, band[1]], [-loggia - 0.18, band[1]]], y, depth + 0.35, 'trim')
    g.gable(0, y, band[1], 7.25, depth + 0.44, top + 8.73 - band[1], 'trim', today ? 'roof' : 'trim')
  }
  return g.finish('Stone Rialto with shop rows')
}

export function accademia(iron, overview = false) {
  const g = new LandmarkGeometry(overview)
  const half = 37
  const span = 52
  const width = iron ? 4 : 5.1
  if (iron) {
    // Revellini documents two 23-step approaches and about 5 m clear
    // beneath the central girder. The historic landing positions are inferred.
    const top = 5.63
    const approach = half - span / 2
    const deck = x => Math.min(top, 0.65 + (half - Math.abs(x)) * (top - 0.65) / approach)
    continuousDeck(g, half, width, 48, deck, x => deck(x) - 0.63, 'iron')
    for (let step = 0; step < 23; step++) {
      const x = half - (step + 0.5) * approach / 23
      for (const side of [-1,1]) g.box(x * side, 0, deck(x) - 0.10, approach / 23, width - 0.32, 0.20, 'wood')
    }
    // The Naya and Rijksmuseum photographs show straight side girders
    // above the level span, with a separate lower guard on each stair.
    const spanEnd = span / 2
    const chord = top + 2.65
    const guard = 1.02
    const bays = overview ? 8 : 16
    const pitch = span / bays
    for (const side of [-1, 1]) {
      const y = side * (width / 2 - 0.24)
      g.beam([-spanEnd, y, chord], [spanEnd, y, chord], 0.28, 0.20, 'iron')
      g.beam([-spanEnd, y, top + guard], [spanEnd, y, top + guard], 0.12, 0.10, 'iron')
      for (let i = 0; i < bays; i++) {
        const x = -spanEnd + i * pitch
        const peak = [x + pitch / 2, y, chord]
        g.beam([x, y, top], peak, 0.11, 0.11, 'iron')
        g.beam(peak, [x + pitch, y, top], 0.11, 0.11, 'iron')
      }
      for (const end of [-1, 1]) {
        const x = end * spanEnd
        const bank = end * half
        g.box(x, y, top - 0.58, 0.37, 0.37, 3.32, 'iron')
        g.beam([x, y, top + guard], [bank, y, deck(bank) + guard], 0.13, 0.12, 'iron')
        for (let i = 1; i <= 5; i++) {
          const post = x + (bank - x) * i / 5
          g.box(post, y, deck(post), 0.10, 0.13, guard, 'iron')
        }
      }
    }
    for (const x of [-27, 27]) g.box(x, 0, -0.35, 1.85, width + 0.75, deck(x) - 0.28, 'stone')
    return g.finish('Iron Ponte della Carità')
  }

  const deck = x => 0.48 + 7.6 * (1 - (x / half) ** 2)
  continuousDeck(g, half, width, 48, deck, x => deck(x) - 0.79, 'wood')
  treads(g, half, width - 0.28, 36, deck, 'wood')
  rail(g, half, width, 24, deck, { height: 1.33, cross: true })
  // Miozzi’s report of 24 March 1932 gives the twin arches a 48 m chord and a
  // 6 m rise. The 1986 steel structure kept the profile.
  const chord = 48
  for (const side of [-1, 1]) {
    const y = side * (width / 2 - 0.42)
    const curve = x => 0.4 + 6 * (1 - (x / (chord / 2)) ** 2)
    g.box(side * (chord / 2 + 1.2), 0, -0.35, 3.0, width + 0.4, 2.85)
    const segments = overview ? 9 : 18
    for (let i = 0; i < segments; i++) {
      const a = chord * (i / segments - 0.5)
      const b = a + chord / segments
      g.beam([a, y, curve(a)], [b, y, curve(b)], 0.66, 0.8, 'wood')
      g.beam([a, y, curve(a)], [b, y, deck(b) - 0.62], 0.32, 0.34, 'wood')
      g.beam([a, y, curve(a)], [a, y, deck(a) - 0.57], 0.42, 0.43, 'wood')
      g.beam([a, y, curve(a)], [a, -y, curve(a)], 0.33, 0.4, 'wood')
    }
  }
  return g.finish('Timber-clad Accademia with the replacement steel structure')
}

export function guglie(year, overview = false) {
  const g = new LandmarkGeometry(overview)
  const half = 14
  const width = 5.4
  if (year < 1580) {
    // The woodcut, as read in Tatano pp. 184–187, gives two timber ramps
    // on four pile rows. Set the movable section level for the static view.
    const pivot = 3
    const deckWidth = width - 0.8
    const deck = x => 0.42 + (half - Math.abs(x)) * 0.22
    for (const side of [-1, 1]) {
      g.profile([
        [side * half, -0.12], [side * (pivot + 0.12), deck(pivot) - 0.45],
        [side * (pivot + 0.12), deck(pivot)], [side * half, deck(half)],
      ], 0, deckWidth, 'wood')
      g.box(side * pivot, 0, deck(pivot) - 0.43, 0.25, deckWidth, 0.30, 'wood')
      for (const distance of [5.3, 10]) {
        for (const y of [-1.9, 0, 1.9]) {
          g.box(side * distance, y, -0.24, 0.44, 0.44, deck(distance) + 0.24, 'wood')
        }
      }
      for (const y of [-2.05, 2.05]) {
        for (const x of [pivot + 0.45, 6.5, 10, 13.6]) {
          g.box(side * x, y, deck(x) - 0.04, 0.22, 0.22, 1.04, 'wood')
        }
        g.beam([side * (pivot + 0.45), y, deck(pivot + 0.45) + 1],
          [side * 13.6, y, deck(13.6) + 1], 0.24, 0.24)
      }
    }
    g.box(0, 0, deck(pivot) - 0.43, 2 * (pivot - 0.12), deckWidth, 0.43, 'wood')
    return g.finish('Inferred early timber crossing at Guglie with a movable span')
  }

  const span = 21.5
  const deck = x => 0.55 + 4.0 * (1 - Math.abs(x / half) ** 1.42)
  const intrados = Array.from({ length: 25 }, (_, i) => {
    const angle = Math.PI * (24 - i) / 24
    return [Math.cos(angle) * span / 2, Math.sin(angle) * 3.35]
  })
  const assistedSteps = year >= 1987
  const landing = 1.5
  const top = Array.from({ length: 33 }, (_, i) => {
    const x = half * (1 - i / 16)
    return [x, deck(x) - (assistedSteps && Math.abs(x) > landing ? 0.15 : 0)]
  })
  g.profile([[-half, -0.3], [-span / 2, -0.3], ...intrados, [span / 2, -0.3], [half, -0.3], ...top], 0, width, 'brick')
  if (!assistedSteps) {
    treads(g, half, width - 0.6, 22, deck)
  } else {
    // Tatano's plan shows offset assisted-step lanes on opposite sides of
    // the crown, each alongside broader treads and a double handrail.
    const clearWidth = width - 0.6
    const rampWidth = 1.5
    for (const side of [-1, 1]) {
      const direction = -side
      const divider = direction * (clearWidth / 2 - rampWidth)
      for (const assisted of [false, true]) {
        const count = assisted ? 28 : 14
        const depth = assisted ? rampWidth : clearWidth - rampWidth
        const y = divider + (assisted ? direction : -direction) * depth / 2
        const tread = (half - landing) / count
        const surface = []
        const underside = []
        for (let step = 0; step < count; step++) {
          const outer = half - step * tread
          const inner = outer - tread
          const level = deck(inner) + 0.06
          underside.push([side * outer, deck(outer) - 0.18])
          if (assisted) {
            surface.push([side * outer, deck(outer) + 0.06],
              [side * (inner + tread * 0.17), (deck(outer) + level) / 2])
          } else {
            surface.push([side * outer, level])
          }
          surface.push([side * inner, level])
        }
        underside.push([side * landing, deck(landing) - 0.18])
        g.profile([...underside, ...surface.reverse()], y, depth, 'trim')
      }
      const posts = [landing, 4.5, 7.5, 10.5, 13.5]
      for (const x of posts) g.box(side * x, divider, deck(x), 0.12, 0.12, 1.02, 'iron')
      for (const [i, x] of posts.slice(0, -1).entries()) {
        const next = posts[i + 1]
        for (const height of [0.7, 1]) {
          g.beam([side * x, divider, deck(x) + height],
            [side * next, divider, deck(next) + height], 0.09, 0.09, 'iron')
        }
      }
    }
  }
  for (const y of [-width / 2, width / 2]) {
    g.arch(0, y, 0, span, 3.35, 0.48, 0.28)
    for (let i = 0; i < 20; i++) {
      const a = half * (i / 10 - 1)
      const b = a + half / 10
      g.beam([a, y, deck(a) + 0.42], [b, y, deck(b) + 0.42], 0.85, 0.47, 'trim')
    }
    if (year >= 1823) for (const x of [-12.3, 12.3]) {
      const z = deck(x)
      g.box(x, y, z, 0.93, 0.93, 0.78, 'trim')
      g.round(x, y, z + 0.78, 0.48, 0.12, 2.35, 'stone', 8)
      g.round(x, y, z + 3.13, 0.15, 0, 0.49, 'trim', 8)
    }
  }
  return g.finish(year >= 1823 ? 'Guglie with stone pinnacles' : 'Stone Guglie before the pinnacles')
}

export function costituzione(overview = false) {
  const g = new LandmarkGeometry(overview)
  const half = 47
  const deck = x => 0.52 + 8.65 * (1 - (x / half) ** 2)
  continuousDeck(g, half, 6.9, 42, deck, x => deck(x) - 0.52, 'trim')
  const arcHalf = 40.5
  const arc = x => 0.7 + 5.6 * (1 - (x / arcHalf) ** 2)
  for (const y of [-2.75, 0, 2.75]) {
    for (let i = 0; i < 28; i++) {
      const a = arcHalf * (i / 14 - 1)
      const b = a + arcHalf / 14
      g.beam([a, y, arc(a)], [b, y, arc(b)], 0.44, 0.55, 'brick')
      g.beam([a, y, arc(a)], [a, y, deck(a) - 0.4], 0.24, 0.31, 'brick')
    }
  }
  treads(g, half, 6.1, 45, deck, 'stone')
  rail(g, half, 6.9, 30, deck, { tone: 'lead', height: 1.2 })
  return g.finish('Ponte della Costituzione')
}
