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
  const half = 24
  const width = 21.5
  const span = 31.8
  const deck = x => 1.15 + 7.3 * (1 - Math.abs(x / half) ** 1.4)
  const underside = x => Math.abs(x) < span / 2 ? 0.36 + 6.6 * Math.sqrt(1 - (2 * x / span) ** 2) : -0.35
  const inner = Array.from({ length: 33 }, (_, i) => {
    const angle = Math.PI * (32 - i) / 32
    const x = Math.cos(angle) * span / 2
    return [x, 0.36 + 6.6 * Math.sin(angle)]
  })
  const upper = Array.from({ length: 49 }, (_, i) => {
    const x = half * (1 - i / 24)
    // The ramp rises up to 0.19 m across half a tread. Bed the entire
    // photographed pavement in the stone support, including its downhill lip.
    return [x, deck(x) - (today ? 0.20 : 0)]
  })
  g.profile([[-half, underside(-half)], [-span / 2, -0.35], ...inner, [span / 2, -0.35], [half, -0.35], ...upper], 0, width)
  treads(g, half, width - 0.5, 28, deck, 'trim', today ? 'tread' : 'trim', today ? 0.40 : 0.19)
  for (const y of [-10.82, 10.82]) g.arch(0, y, 0.36, span, 6.6, 0.75, 0.36, 'trim', 32)
  rail(g, half, width, 24, deck, { tone: 'trim', height: 1.15 })

  for (const row of [-1, 1]) {
    const y = row * 5.6
    for (const side of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const x = side * (3.65 + i * 2.72)
        const z = deck(x) - 0.26
        g.box(x, y, z, 2.76, 4.65, 3.52, 'stone')
        g.gable(x, y, z + 3.45, 3.05, 4.9, 0.95)
        g.archedPanel(x, y - row * 2.35, z + 0.32, 1.42, 2.56)
        g.archedPanel(x, y + row * 2.35, z + 1.25, 0.94, 1.5)
      }
    }
    for (const x of [-2.9, 2.9]) g.box(x, y, 8.15, 0.8, 4.8, 4.1, 'trim')
    g.arch(0, y, 10.62, 5.0, 2.25, 0.65, 4.8)
    g.gable(0, y, 13.47, 7.25, 5.25, 1.7, 'trim', today ? 'roof' : 'trim')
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
