import maplibregl from 'maplibre-gl'

// Illustrative ground and water textures for the early lagoon scenes. They are drawn
// in the browser and served as a sprite through a local protocol, so no file loads.
const protocol = 'early-texture'
/** @type {import('maplibre-gl').SpriteSpecification} */
export const earlyTextureSprite = [{ id: 'lagoon', url: protocol + '://lagoon' }]
// The city editions draw only their bare ground and their water, so their sprite leaves the rest unpainted.
const cityUrl = protocol + '://city'
const cityTextures = ['settled-far', 'water', 'water-far']
/** @type {import('maplibre-gl').SpriteSpecification} */
export const cityTextureSprite = [{ id: 'lagoon', url: cityUrl }]
export const texture = name => 'lagoon:' + name
// Browsers without OffscreenCanvas or createImageBitmap keep the plain fills.
export const texturesSupported = () =>
  typeof globalThis.OffscreenCanvas === 'function' && typeof globalThis.createImageBitmap === 'function'

/** @param {number} seed */
function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Value noise that repeats every `size` pixels, so the texture tiles without seams.
function noise(size, cells, seed, octaves = 3) {
  const layers = Array.from({ length: octaves }, (_, octave) => {
    const n = cells << octave
    const next = random(seed + octave * 101)
    return { n, values: Float32Array.from({ length: n * n }, next) }
  })
  const smooth = t => t * t * (3 - 2 * t)
  return (x, y) => {
    let total = 0
    let weight = 0
    let amplitude = 1
    for (const { n, values } of layers) {
      const u = (x / size) * n
      const v = (y / size) * n
      const x0 = Math.floor(u)
      const y0 = Math.floor(v)
      const fx = smooth(u - x0)
      const fy = smooth(v - y0)
      const at = (i, j) => values[((j % n + n) % n) * n + ((i % n + n) % n)]
      const top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * fx
      const bottom = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * fx
      total += (top + (bottom - top) * fy) * amplitude
      weight += amplitude
      amplitude *= 0.5
    }
    return total / weight
  }
}

const hex = colour => [1, 3, 5].map(i => Number.parseInt(colour.slice(i, i + 2), 16))

/**
 * Paint a smooth overlay. `shade` returns [rgb, alpha] for a point in CSS pixels. It is
 * sampled once per `cell` pixels and the canvas smooths it up; a wrapped border keeps
 * the smoothed edges seamless.
 */
function paintField(context, size, cell, shade) {
  const cells = size / cell
  const coarse = new OffscreenCanvas(cells + 2, cells + 2)
  const coarseContext = coarse.getContext('2d')
  const image = coarseContext.createImageData(cells + 2, cells + 2)
  for (let j = 0; j < cells + 2; j++) {
    for (let i = 0; i < cells + 2; i++) {
      const result = shade(((i - 0.5) * cell + size) % size, ((j - 0.5) * cell + size) % size)
      if (!result) continue
      const [[r, g, b], alpha] = result
      image.data.set([r, g, b, Math.round(Math.min(1, alpha) * 255)], (j * (cells + 2) + i) * 4)
    }
  }
  coarseContext.putImageData(image, 0, 0)
  context.save()
  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = 'high'
  context.drawImage(coarse, 1, 1, cells, cells, 0, 0, size, size)
  context.restore()
}

/** Fine light and dark speckle from a small repeating tile. */
function paintGrain(context, size, ratio, strength, seed) {
  const next = random(seed)
  const pixels = 64 * ratio
  const tile = new OffscreenCanvas(pixels, pixels)
  const tileContext = tile.getContext('2d')
  const image = tileContext.createImageData(pixels, pixels)
  for (let i = 0; i < pixels * pixels; i++) {
    const tone = next() > 0.5 ? 255 : 30
    image.data.set([tone, tone, tone * 0.9, next() * strength * 255], i * 4)
  }
  tileContext.putImageData(image, 0, 0)
  context.save()
  context.setTransform(1, 0, 0, 1, 0, 0)
  context.fillStyle = context.createPattern(tile, 'repeat')
  context.fillRect(0, 0, size * ratio, size * ratio)
  context.restore()
}

/** Sets of short parallel crests, for ripple marks on mud and sand. */
function ripples(context, size, next, sets, { spacing, length, colour, highlight }) {
  context.lineCap = 'round'
  for (let i = 0; i < sets; i++) {
    const x = next() * size
    const y = next() * size
    const angle = 0.4 + (next() - 0.5) * 0.6
    const along = [Math.cos(angle), Math.sin(angle)]
    const across = [-along[1], along[0]]
    const crests = 4 + Math.floor(next() * 6)
    for (let c = 0; c < crests; c++) {
      const reach = length * (0.5 + next() * 0.5) * (1 - Math.abs(c - crests / 2) / crests)
      const ox = x + across[0] * c * spacing
      const oy = y + across[1] * c * spacing
      const wobble = (next() - 0.5) * spacing
      wrapped(size, ox, oy, reach + spacing, (cx, cy) => {
        for (const [style, shift] of [[colour, 0], [highlight, 0.7]]) {
          context.strokeStyle = style
          context.beginPath()
          context.moveTo(cx - along[0] * reach + across[0] * shift, cy - along[1] * reach + across[1] * shift)
          context.quadraticCurveTo(cx + across[0] * (wobble + shift), cy + across[1] * (wobble + shift),
            cx + along[0] * reach + across[0] * shift, cy + along[1] * reach + across[1] * shift)
          context.stroke()
        }
      })
    }
  }
}

/** Draw a shape again across each edge it touches, so it wraps around the tile. */
function wrapped(size, x, y, reach, draw) {
  for (const dx of [-size, 0, size]) {
    for (const dy of [-size, 0, size]) {
      if (x + dx + reach < 0 || x + dx - reach > size || y + dy + reach < 0 || y + dy - reach > size) continue
      draw(x + dx, y + dy)
    }
  }
}

/** A meandering path as a list of points, for creeks and rills. */
function meander(next, x, y, heading, length, step = 2, wander = 0.35) {
  const points = [[x, y]]
  let turn = 0
  for (let travelled = 0; travelled < length; travelled += step) {
    turn = turn * 0.8 + (next() - 0.5) * wander
    heading += turn
    x += Math.cos(heading) * step
    y += Math.sin(heading) * step
    points.push([x, y])
  }
  return points
}

function strokePath(context, size, points, offset = [0, 0]) {
  const [x0, y0] = points[0]
  const reach = points.reduce((max, [x, y]) => Math.max(max, Math.abs(x - x0), Math.abs(y - y0)), 0) + 4
  wrapped(size, x0, y0, reach, (x, y) => {
    context.beginPath()
    for (const [index, [px, py]] of points.entries()) {
      const tx = px - x0 + x + offset[0]
      const ty = py - y0 + y + offset[1]
      if (index) context.lineTo(tx, ty)
      else context.moveTo(tx, ty)
    }
    context.stroke()
  })
}

/**
 * Stroke tapering paths. Each pass is drawn opaque on its own layer and then laid down
 * at its alpha, so overlapping segments do not bead where they meet.
 * @param {{path: number[][], width: number}[]} paths
 * @param {{colour: string, alpha: number, scale: number, add?: number, offset?: number[]}[]} passes
 */
function taperedStrokes(context, size, ratio, paths, passes, taper = 0.75) {
  for (const { colour, alpha, scale, add = 0, offset } of passes) {
    const layer = new OffscreenCanvas(size * ratio, size * ratio)
    const layerContext = layer.getContext('2d')
    layerContext.scale(ratio, ratio)
    layerContext.lineCap = 'round'
    layerContext.lineJoin = 'round'
    layerContext.strokeStyle = colour
    for (const { path, width } of paths) {
      for (let k = 1; k < path.length; k++) {
        layerContext.lineWidth = width * (1 - (k / path.length) * taper) * scale + add
        strokePath(layerContext, size, [path[k - 1], path[k]], offset)
      }
    }
    context.save()
    context.setTransform(1, 0, 0, 1, 0, 0)
    context.globalAlpha = alpha
    context.drawImage(layer, 0, 0)
    context.restore()
  }
}

const textures = {
  water: {
    size: 256,
    draw(context, size, ratio, near) {
      const next = random(11)
      const swell = noise(size, 3, 12)
      const light = hex('#e4f1ea')
      const dark = hex('#1d4447')
      paintField(context, size, 4, (x, y) => {
        const v = swell(x, y)
        return v > 0.52 ? [light, (v - 0.52) * 0.42] : v < 0.48 ? [dark, (0.48 - v) * 0.42] : null
      })
      context.lineCap = 'round'
      for (let i = 0; i < (near ? 260 : 120); i++) {
        const x = next() * size
        const y = next() * size
        const gust = swell(x, y)
        if (next() > gust * 1.35) continue
        const length = near ? 4 + next() * 11 : 3 + next() * 5
        const angle = (next() - 0.5) * 0.45
        const bend = (next() - 0.5) * 3
        const dx = Math.cos(angle) * length / 2
        const dy = Math.sin(angle) * length / 2
        wrapped(size, x, y, length, (cx, cy) => {
          context.lineWidth = 0.7 + next() * 0.5
          context.strokeStyle = `rgba(232, 244, 238, ${0.1 + next() * 0.16})`
          context.beginPath()
          context.moveTo(cx - dx, cy - dy)
          context.quadraticCurveTo(cx, cy - bend, cx + dx, cy + dy)
          context.stroke()
          context.strokeStyle = `rgba(22, 56, 58, ${0.05 + next() * 0.07})`
          context.beginPath()
          context.moveTo(cx - dx, cy - dy + 1.1)
          context.quadraticCurveTo(cx, cy - bend + 1.1, cx + dx, cy + dy + 1.1)
          context.stroke()
        })
      }
    },
  },
  mudflat: {
    size: 512,
    draw(context, size, ratio, near) {
      const next = random(21)
      const mottle = noise(size, 3, 22, 5)
      const sheen = noise(size, 6, 24, 3)
      const wet = hex('#3f3a30')
      const dry = hex('#f1e9d4')
      const sky = hex('#c9d7d4')
      paintField(context, size, 4, (x, y) => {
        const v = mottle(x, y)
        const s = sheen(x, y)
        if (s > 0.66) return [sky, Math.min(0.2, (s - 0.66) * 1.6)]
        if (v < 0.47) return [wet, Math.min(0.3, (0.47 - v) * 0.9)]
        if (v > 0.53) return [dry, Math.min(0.26, (v - 0.53) * 0.7)]
        return null
      })
      paintGrain(context, size, ratio, 0.07, 23)
      context.lineWidth = 0.7
      if (near) ripples(context, size, next, 30, {
        spacing: 2.6, length: 9, colour: 'rgba(58, 52, 40, 0.08)', highlight: 'rgba(240, 236, 222, 0.09)',
      })
      context.lineCap = 'round'
      context.lineJoin = 'round'
      // Tapering drainage rills with a pale sheen on their wet beds.
      const rills = []
      for (let i = 0; i < (near ? 7 : 0); i++) {
        const trunk = meander(next, next() * size, next() * size, next() * Math.PI * 2, 90 + next() * 140, 3, 0.1)
        rills.push({ path: trunk, width: 1.3 + next() * 0.8 })
        for (let b = 0; b < 4; b++) {
          const [bx, by] = trunk[Math.floor(next() * trunk.length * 0.8)]
          rills.push({ path: meander(next, bx, by, next() * Math.PI * 2, 20 + next() * 45, 2.5, 0.16), width: 0.7 })
        }
      }
      taperedStrokes(context, size, ratio, rills, [
        { colour: '#3e3c32', alpha: 0.08, scale: 3, add: 2 },
        { colour: '#424639', alpha: 0.16, scale: 1.5 },
        { colour: '#c8d8d6', alpha: 0.32, scale: 0.7, offset: [-0.25, -0.35] },
      ])
    },
  },
  marsh: {
    size: 512,
    draw(context, size, ratio, near) {
      const next = random(31)
      const community = noise(size, 4, 32, 4)
      const red = noise(size, 7, 33, 3)
      const spartina = hex('#2c4424')
      const salicornia = hex('#9b6a42')
      paintField(context, size, 2, (x, y) => {
        const v = community(x, y)
        // Faint, so the cord-grass and glasswort patches do not read as dark blotches.
        if (v < 0.45) return [spartina, Math.min(0.15, (0.45 - v) * 0.7)]
        const r = red(x, y)
        if (r > 0.6) return [salicornia, Math.min(0.1, (r - 0.6) * 0.55)]
        return null
      })
      // Vegetation grain: thousands of small clumps, each with a shaded side.
      const tones = ['#2a3f22', '#465f32', '#647b43', '#8c9a5b', '#b0b273', '#8f7448']
      for (let i = 0; i < 14000; i++) {
        const x = next() * size
        const y = next() * size
        const r = near ? 0.45 + next() * 0.9 : 0.35 + next() * 0.45
        const tone = tones[Math.floor(next() * tones.length)]
        const alpha = 0.22 + next() * 0.38
        wrapped(size, x, y, r + 1, (cx, cy) => {
          context.globalAlpha = alpha * 0.45
          context.fillStyle = '#1d2a17'
          context.beginPath()
          context.arc(cx + r * 0.55, cy - r * 0.5, r, 0, Math.PI * 2)
          context.fill()
          context.globalAlpha = alpha
          context.fillStyle = tone
          context.beginPath()
          context.arc(cx, cy, r, 0, Math.PI * 2)
          context.fill()
        })
      }
      context.globalAlpha = 1
      // Decorative tidal creeks: branching, tapering channels that wind through the marsh.
      // They are texture only and map no surveyed creek.
      const creeks = []
      for (let i = 0; i < (near ? 5 : 4); i++) {
        const trunk = meander(next, next() * size, next() * size, next() * Math.PI * 2, 150 + next() * 170, 3, 0.22)
        creeks.push({ path: trunk, width: near ? 2.6 + next() * 1.2 : 1.8 + next() * 0.8 })
        for (let b = 0; b < 5; b++) {
          const [bx, by] = trunk[Math.floor(next() * trunk.length * 0.85)]
          const branch = meander(next, bx, by, next() * Math.PI * 2, 35 + next() * 70, 2.5, 0.3)
          creeks.push({ path: branch, width: near ? 1.2 + next() * 0.6 : 0.9 })
          const [tx, ty] = branch[Math.floor(branch.length / 2)]
          creeks.push({ path: meander(next, tx, ty, next() * Math.PI * 2, 15 + next() * 25, 2, 0.35), width: near ? 0.8 : 0.6 })
        }
      }
      context.lineCap = 'round'
      context.lineJoin = 'round'
      taperedStrokes(context, size, ratio, creeks, [
        { colour: '#25331f', alpha: 0.3, scale: 1, add: 1.6 },
        { colour: '#4f7f7a', alpha: 0.85, scale: 1 },
        { colour: '#c4d8d2', alpha: 0.3, scale: 0.4, offset: [-0.3, -0.35] },
      ], 0.6)
    },
  },
  land: {
    size: 512,
    draw(context, size, ratio, near) {
      const next = random(41)
      const mottle = noise(size, 5, 42, 5)
      const sand = hex('#f2e8cc')
      const grass = hex('#5f6b3c')
      paintField(context, size, 4, (x, y) => {
        const v = mottle(x, y)
        return v > 0.54 ? [sand, Math.min(0.3, (v - 0.54) * 0.9)] : v < 0.46 ? [grass, Math.min(0.34, (0.46 - v) * 1.1)] : null
      })
      paintGrain(context, size, ratio, 0.06, 43)
      for (let i = 0; i < (near ? 3600 : 6000); i++) {
        const x = next() * size
        const y = next() * size
        const r = near ? 0.4 + next() * 0.9 : 0.3 + next() * 0.4
        const alpha = 0.2 + next() * 0.35
        const tone = next() > 0.35 ? '#56633a' : '#a39a64'
        wrapped(size, x, y, r + 1, (cx, cy) => {
          context.globalAlpha = alpha
          context.fillStyle = tone
          context.beginPath()
          context.arc(cx, cy, r, 0, Math.PI * 2)
          context.fill()
        })
      }
      context.globalAlpha = 1
    },
  },
  dune: {
    size: 512,
    draw(context, size, ratio, near) {
      const next = random(61)
      const mottle = noise(size, 3, 62, 5)
      const sand = hex('#f6eedb')
      const hollow = hex('#7f7459')
      paintField(context, size, 4, (x, y) => {
        const v = mottle(x, y)
        if (v > 0.52) return [sand, Math.min(0.32, (v - 0.52) * 0.9)]
        if (v < 0.46) return [hollow, Math.min(0.2, (0.46 - v) * 0.7)]
        return null
      })
      paintGrain(context, size, ratio, 0.07, 64)
      // Wind ripples across the dunes.
      context.lineWidth = 0.8
      if (near) ripples(context, size, next, 22, {
        spacing: 3.6, length: 16, colour: 'rgba(110, 98, 72, 0.08)', highlight: 'rgba(255, 250, 236, 0.12)',
      })
      // Marram grass in loose clumps, and a few dark shrubs in the hollows.
      for (let i = 0; i < (near ? 4400 : 3600); i++) {
        const x = next() * size
        const y = next() * size
        if (mottle(x, y) > 0.5 && next() > 0.25) continue
        const r = near ? 0.35 + next() * 0.7 : 0.3 + next() * 0.35
        const alpha = 0.25 + next() * 0.35
        const tone = next() > 0.4 ? '#7d8450' : '#a6a066'
        wrapped(size, x, y, r + 1, (cx, cy) => {
          context.globalAlpha = alpha
          context.fillStyle = tone
          context.beginPath()
          context.arc(cx, cy, r, 0, Math.PI * 2)
          context.fill()
        })
      }
      for (let i = 0; i < (near ? 40 : 0); i++) {
        const x = next() * size
        const y = next() * size
        if (mottle(x, y) > 0.48) continue
        const r = 1.2 + next() * 1.8
        wrapped(size, x, y, r + 3, (cx, cy) => {
          context.globalAlpha = 0.22
          context.fillStyle = '#2a2c18'
          context.beginPath()
          context.arc(cx + r * 0.7, cy - r * 0.6, r, 0, Math.PI * 2)
          context.fill()
          context.globalAlpha = 0.55
          context.fillStyle = '#56633a'
          context.beginPath()
          context.arc(cx, cy, r, 0, Math.PI * 2)
          context.fill()
        })
      }
      context.globalAlpha = 1
    },
  },
  settled: {
    size: 512,
    // No trees or plots: the texture lies under the built city and open squares.
    draw(context, size, ratio) {
      const mottle = noise(size, 3, 52, 5)
      const dust = noise(size, 7, 53, 3)
      const earth = hex('#5f5140')
      const pale = hex('#efe6d0')
      const brick = hex('#9d6a50')
      paintField(context, size, 4, (x, y) => {
        const v = mottle(x, y)
        const d = dust(x, y)
        if (d > 0.66) return [brick, Math.min(0.12, (d - 0.66) * 0.7)]
        return v > 0.54 ? [pale, Math.min(0.18, (v - 0.54) * 0.6)] : v < 0.46 ? [earth, Math.min(0.16, (0.46 - v) * 0.6)] : null
      })
      paintGrain(context, size, ratio, 0.05, 54)
    },
  },
  // The open ground of the c. 1200 and c. 1346 city: beaten earth worn by traffic, brick dust and
  // stray grass, at the scale of a street rather than a district. Illustrative, like the others.
  ground: {
    size: 256,
    draw(context, size, ratio, near) {
      const next = random(71)
      const mottle = noise(size, 6, 72, 4)
      const wear = noise(size, 16, 73, 2)
      const verge = noise(size, 5, 74, 3)
      const earth = hex('#6a5944')
      const pale = hex('#f3ead6')
      const brick = hex('#a5694f')
      paintField(context, size, 2, (x, y) => {
        const v = mottle(x, y)
        const w = wear(x, y)
        if (w > 0.6) return [brick, Math.min(0.16, (w - 0.6) * 0.9)]
        return v > 0.56 ? [pale, Math.min(0.16, (v - 0.56) * 0.9)] : v < 0.47 ? [earth, Math.min(0.24, (0.47 - v) * 1.1)] : null
      })
      paintGrain(context, size, ratio, near ? 0.07 : 0.05, 75)
      // Grit, brick fragments and pebbles.
      const specks = ['#9a5f45', '#e9e0cc', '#4a3f31', '#b8a587']
      for (let i = 0; i < (near ? 1600 : 500); i++) {
        const x = next() * size
        const y = next() * size
        const r = 0.3 + next() * (near ? 0.35 : 0.25)
        context.globalAlpha = 0.15 + next() * 0.25
        context.fillStyle = specks[Math.floor(next() * specks.length)]
        wrapped(size, x, y, r + 1, (cx, cy) => {
          context.beginPath()
          context.arc(cx, cy, r, 0, Math.PI * 2)
          context.fill()
        })
      }
      // Grass where feet and carts pass less often.
      for (let i = 0; i < (near ? 900 : 300); i++) {
        const x = next() * size
        const y = next() * size
        if (verge(x, y) < 0.58) continue
        const r = 0.4 + next() * 0.6
        context.globalAlpha = 0.18 + next() * 0.2
        context.fillStyle = next() > 0.4 ? '#7f8653' : '#9d9a63'
        wrapped(size, x, y, r + 1, (cx, cy) => {
          context.beginPath()
          context.arc(cx, cy, r, 0, Math.PI * 2)
          context.fill()
        })
      }
      context.globalAlpha = 1
    },
  },
  // Kitchen gardens, vines and yards: beds in short rows among shrubs and small trees,
  // each shaded on the side away from the south-west light. Illustrative.
  plot: {
    size: 256,
    draw(context, size, ratio, near) {
      const next = random(81)
      const mottle = noise(size, 5, 82, 4)
      const green = hex('#5f6d3b')
      const earth = hex('#7a6447')
      paintField(context, size, 2, (x, y) => {
        const v = mottle(x, y)
        return v < 0.5 ? [green, Math.min(0.3, (0.5 - v) * 1.2)] : v > 0.56 ? [earth, Math.min(0.2, (v - 0.56) * 0.8)] : null
      })
      paintGrain(context, size, ratio, 0.05, 83)
      // Beds in short parallel rows, each patch turned to its own plot.
      context.lineCap = 'round'
      for (let i = 0; i < (near ? 28 : 16); i++) {
        const x = next() * size
        const y = next() * size
        const angle = (next() > 0.5 ? 0 : Math.PI / 2) + (next() - 0.5) * 0.3
        const along = [Math.cos(angle), Math.sin(angle)]
        const across = [-along[1], along[0]]
        const rows = 3 + Math.floor(next() * 4)
        const length = 7 + next() * 9
        for (let row = 0; row < rows; row++) {
          const ox = x + across[0] * row * 2.2
          const oy = y + across[1] * row * 2.2
          context.lineWidth = near ? 1.1 : 0.9
          context.strokeStyle = row % 2 ? 'rgba(138, 115, 83, 0.32)' : 'rgba(76, 92, 50, 0.4)'
          wrapped(size, ox, oy, length, (cx, cy) => {
            context.beginPath()
            context.moveTo(cx - along[0] * length / 2, cy - along[1] * length / 2)
            context.lineTo(cx + along[0] * length / 2, cy + along[1] * length / 2)
            context.stroke()
          })
        }
      }
      // Shrubs and small trees.
      for (let i = 0; i < (near ? 70 : 45); i++) {
        const x = next() * size
        const y = next() * size
        const r = (near ? 1.2 : 0.9) + next() * (near ? 1.4 : 0.8)
        const crown = next() > 0.3 ? '#56663a' : '#6d7744'
        wrapped(size, x, y, r + 3, (cx, cy) => {
          context.globalAlpha = 0.28
          context.fillStyle = '#25301b'
          context.beginPath()
          context.arc(cx + r * 0.6, cy - r * 0.55, r, 0, Math.PI * 2)
          context.fill()
          context.globalAlpha = 0.75
          context.fillStyle = crown
          context.beginPath()
          context.arc(cx, cy, r, 0, Math.PI * 2)
          context.fill()
          context.globalAlpha = 0.35
          context.fillStyle = '#a3aa6e'
          context.beginPath()
          context.arc(cx - r * 0.3, cy + r * 0.3, r * 0.45, 0, Math.PI * 2)
          context.fill()
        })
      }
      context.globalAlpha = 1
    },
  },
  // The plots of the conjectural settlement, c. 700 to c. 1160, a few metres wide and drawn over their own tints.
  // Each surface fills its tile evenly, so the smallest plot still shows it. Illustrative: no crop or row is recorded.
  // Garden: short uneven rows of leaf on dug soil. The rows break at differing points, some stand wider apart to walk between,
  // and the soil is left bare in patches.
  garden: {
    size: 256,
    draw(context, size, ratio, near) {
      const next = random(91)
      const mottle = noise(size, 10, 92, 3)
      const bend = noise(size, 4, 94, 2)
      const growth = noise(size, 9, 95, 2)
      const green = hex('#5f6d3b')
      const earth = hex('#7a6447')
      paintField(context, size, 2, (x, y) => {
        const v = mottle(x, y)
        return v < 0.48 ? [green, Math.min(0.2, (0.48 - v) * 0.9)] : v > 0.54 ? [earth, Math.min(0.24, (v - 0.54) * 1.1)] : null
      })
      paintGrain(context, size, ratio, 0.05, 93)
      const spacing = near ? 5.2 : 4
      const rows = []
      let depth = 0
      while (depth < size) {
        rows.push(depth)
        depth += spacing * (next() < 0.2 ? 1.35 + next() * 0.35 : 0.85 + next() * 0.3)
      }
      // Gather the plants first, so each tone is filled once however many there are.
      const soil = []
      const shade = []
      const leaves = [[], [], []]
      const step = near ? 2.4 : 2.8
      for (const row of rows) {
        const level = row * size / depth
        const start = next() * size
        // Lengths of planted row and of the gap after it, in turn.
        let planted = false
        let left = 0
        for (let along = 0; along < size - step / 2;) {
          const stride = step * (0.8 + next() * 0.4)
          const x = (start + along) % size
          const y = (level + (bend(x, level) - 0.5) * 10 + (next() - 0.5) * 1.1 + size) % size
          along += stride
          left -= stride
          if (left <= 0) {
            planted = !planted
            left = planted ? 12 + next() * 44 : 3 + next() * 8
          }
          soil.push([x, y, spacing * (0.3 + next() * 0.24)])
          const vigour = growth(x, y)
          if (!planted || vigour < 0.26 + next() * 0.12 || next() < 0.1) continue
          const r = (near ? 1.3 : 1) * (0.45 + vigour) * (0.7 + next() * 0.6)
          if (near) shade.push([x + r * 0.5, y - r * 0.5, r])
          leaves[Math.floor(next() * 3)].push([x, y, r])
        }
      }
      const fill = (dots, colour, alpha) => {
        context.globalAlpha = alpha
        context.fillStyle = colour
        context.beginPath()
        for (const [x, y, r] of dots) {
          wrapped(size, x, y, r + 1, (cx, cy) => {
            context.moveTo(cx + r, cy)
            context.arc(cx, cy, r, 0, Math.PI * 2)
          })
        }
        context.fill()
      }
      fill(soil, '#5c4830', near ? 0.24 : 0.16)
      fill(shade, '#25301b', 0.28)
      for (const [i, tone] of ['#465a2c', '#5f6d3b', '#7d8450'].entries()) fill(leaves[i], tone, near ? 0.7 : 0.5)
      context.globalAlpha = 1
    },
  },
  // Long rows over exposed soil at San Lorenzo. The vines vary in width and shade
  // along each run, with more space between rows than in the kitchen gardens.
  vineyard: {
    size: 256,
    draw(context, size, ratio, near) {
      const bend = noise(size, 4, 101, 2)
      const growth = noise(size, 18, 102)
      const spacing = near ? 16 : 8
      const earth = hex('#b1966c')
      const shade = hex('#334024')
      const leaf = hex('#526332')
      paintField(context, size, 2, (x, y) => {
        const row = y / spacing + 0.7 * (bend(x, y) - 0.5)
        const across = row - Math.round(row)
        const vigour = growth(x, y)
        const width = 0.08 + vigour * 0.28
        if (Math.abs(across) < width) return [vigour > 0.54 ? leaf : shade, 0.36 + vigour * 0.4]
        if (near && across > width && across < width + 0.09) return [shade, 0.3]
        return [earth, 0.26 + 0.34 * vigour]
      })
      paintGrain(context, size, ratio, 0.05, 103)
    },
  },
  // Stock pen: trampled, dunged earth, pale where it is worn and dark where it is wet, pocked by hooves. Nothing grows.
  pen: {
    size: 256,
    draw(context, size, ratio, near) {
      const next = random(111)
      const mottle = noise(size, 12, 112, 3)
      const dung = hex('#54402c')
      const worn = hex('#d9c6a2')
      paintField(context, size, 2, (x, y) => {
        const v = mottle(x, y)
        return v < 0.49 ? [dung, Math.min(0.36, (0.49 - v) * 1.8)] : v > 0.55 ? [worn, Math.min(0.26, (v - 0.55) * 1.3)] : null
      })
      paintGrain(context, size, ratio, 0.07, 113)
      for (let i = 0; i < (near ? 2200 : 700); i++) {
        const x = next() * size
        const y = next() * size
        const r = 0.45 + next() * (near ? 0.6 : 0.25)
        context.globalAlpha = 0.16 + next() * 0.26
        context.fillStyle = '#48351f'
        wrapped(size, x, y, r + 1, (cx, cy) => {
          context.beginPath()
          context.arc(cx, cy, r, 0, Math.PI * 2)
          context.fill()
        })
      }
      context.globalAlpha = 1
    },
  },
}

// Each texture has a detailed close-up version and a calmer one, `-far`, for wider views. The city's come first, so its
// sprite is the top of the sheet.
const names = [...new Set([...cityTextures, ...Object.keys(textures).flatMap(name => [name, name + '-far'])])]
const textureOf = (/** @type {string} */ name) => textures[name.replace(/-far$/, '')]
// One pixel ratio for every screen keeps each tile's pattern atlas small; the
// textures are soft enough to scale up on dense screens.
const ratio = 1
const column = Math.max(...names.map(name => textureOf(name).size)) * ratio
const sheetHeight = (/** @type {string[]} */ sprite) => column * Math.ceil(sprite.length / 2)

/** Both sprites share one sheet, painted as they ask for it, so a change of edition paints no texture again.
 * @type {OffscreenCanvas | undefined} */
let sheet
/** @type {Set<string>} */
const painted = new Set()

maplibregl.addProtocol(protocol, async ({ url }) => {
  const sprite = url.startsWith(cityUrl) ? cityTextures : names
  const index = Object.fromEntries(sprite.map((name, i) => {
    const side = textureOf(name).size * ratio
    return [name, { x: (i % 2) * column, y: Math.floor(i / 2) * column, width: side, height: side, pixelRatio: ratio }]
  }))
  if (url.endsWith('.json')) return { data: index }
  sheet ??= new OffscreenCanvas(column * 2, sheetHeight(names))
  const context = sheet.getContext('2d')
  for (const name of sprite.filter(name => !painted.has(name))) {
    const { size, draw } = textureOf(name)
    const tile = new OffscreenCanvas(size * ratio, size * ratio)
    const tileContext = tile.getContext('2d')
    tileContext.scale(ratio, ratio)
    draw(tileContext, size, ratio, !name.endsWith('-far'))
    context.drawImage(tile, index[name].x, index[name].y)
    painted.add(name)
  }
  // An ImageBitmap skips encoding and decoding a PNG.
  return { data: await createImageBitmap(sheet, 0, 0, column * 2, sheetHeight(sprite)) }
})
