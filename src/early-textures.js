import maplibregl from 'maplibre-gl'

// Illustrative ground and water textures for the early lagoon scenes. They are drawn
// in the browser and served as a sprite through a local protocol, so no file loads.
const protocol = 'early-texture'
/** @type {import('maplibre-gl').SpriteSpecification} */
export const earlyTextureSprite = [{ id: 'lagoon', url: protocol + '://lagoon' }]
export const texture = name => 'lagoon:' + name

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
      const pans = noise(size, 10, 34, 2)
      const spartina = hex('#2c4424')
      const salicornia = hex('#9b6a42')
      const pool = hex('#3f625f')
      const rim = hex('#c3c49c')
      paintField(context, size, 2, (x, y) => {
        const p = near ? pans(x, y) : 0
        if (p > 0.76) return [pool, Math.min(0.85, (p - 0.76) * 9)]
        if (p > 0.73) return [rim, (p - 0.73) * 4]
        const v = community(x, y)
        if (v < 0.45) return [spartina, Math.min(0.3, (0.45 - v) * 1.4)]
        const r = red(x, y)
        if (r > 0.6) return [salicornia, Math.min(0.2, (r - 0.6) * 1.1)]
        return null
      })
      // Vegetation grain: thousands of small clumps, each with a shaded side.
      const tones = ['#2a3f22', '#465f32', '#647b43', '#8c9a5b', '#b0b273', '#8f7448']
      for (let i = 0; i < 14000; i++) {
        const x = next() * size
        const y = next() * size
        if (near && pans(x, y) > 0.71) continue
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
      // A few smooth tidal creeks (ghebi) with silty banks.
      const creeks = Array.from({ length: near ? 3 : 0 }, () => ({
        path: meander(next, next() * size, next() * size, next() * Math.PI * 2, 120 + next() * 160, 3, 0.14), width: 2.2,
      }))
      taperedStrokes(context, size, ratio, creeks, [
        { colour: '#c4b88c', alpha: 0.3, scale: 1, add: 2.2 },
        { colour: '#3a5c5a', alpha: 0.75, scale: 1 },
        { colour: '#b0ceca', alpha: 0.35, scale: 0.4, offset: [-0.3, -0.3] },
      ], 0.7)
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
      // A few shrubs with a shadow cast to the north-east.
      for (let i = 0; i < (near ? 90 : 0); i++) {
        const x = next() * size
        const y = next() * size
        const r = 1.4 + next() * 2.2
        wrapped(size, x, y, r + 3, (cx, cy) => {
          context.globalAlpha = 0.28
          context.fillStyle = '#2a2c18'
          context.beginPath()
          context.arc(cx + r * 0.7, cy - r * 0.6, r, 0, Math.PI * 2)
          context.fill()
          context.globalAlpha = 0.55
          context.fillStyle = '#4c5a2f'
          context.beginPath()
          context.arc(cx, cy, r, 0, Math.PI * 2)
          context.fill()
          context.globalAlpha = 0.35
          context.fillStyle = '#9fa865'
          context.beginPath()
          context.arc(cx - r * 0.3, cy + r * 0.25, r * 0.45, 0, Math.PI * 2)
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
    draw(context, size, ratio, near) {
      const next = random(51)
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
      if (!near) return
      context.lineCap = 'round'
      context.lineJoin = 'round'
      // Worn tracks across open ground.
      for (let i = 0; i < 5; i++) {
        const path = meander(next, next() * size, next() * size, next() * Math.PI * 2, 160 + next() * 200, 4, 0.05)
        context.lineWidth = 3
        context.strokeStyle = 'rgba(236, 226, 202, 0.28)'
        strokePath(context, size, path)
        context.lineWidth = 1
        context.strokeStyle = 'rgba(112, 96, 72, 0.12)'
        strokePath(context, size, path, [0.8, 1.2])
      }
      // Scattered kitchen gardens and orchards, each with a few trees beside it.
      for (let i = 0; i < 9; i++) {
        const x = next() * size
        const y = next() * size
        const w = 12 + next() * 26
        const h = 9 + next() * 18
        const angle = (next() - 0.5) * 0.7
        const tone = ['rgba(108, 124, 70, 0.42)', 'rgba(132, 128, 76, 0.36)', 'rgba(124, 104, 70, 0.3)'][Math.floor(next() * 3)]
        wrapped(size, x, y, Math.hypot(w, h), (cx, cy) => {
          context.save()
          context.translate(cx, cy)
          context.rotate(angle)
          context.fillStyle = tone
          context.fillRect(-w / 2, -h / 2, w, h)
          context.fillStyle = 'rgba(64, 56, 38, 0.14)'
          for (let r = -h / 2 + 1.5; r < h / 2; r += 3) context.fillRect(-w / 2, r, w, 0.8)
          context.restore()
        })
        for (let t = 0; t < 3 + next() * 5; t++) {
          const tx = x + (next() - 0.5) * (w + 22)
          const ty = y + (next() - 0.5) * (h + 22)
          const r = 1.4 + next() * 2.2
          wrapped(size, tx, ty, r + 4, (cx, cy) => {
            context.globalAlpha = 0.26
            context.fillStyle = '#2b2a1c'
            context.beginPath()
            context.arc(cx + r * 0.8, cy - r * 0.7, r, 0, Math.PI * 2)
            context.fill()
            context.globalAlpha = 0.62
            context.fillStyle = '#4f6034'
            context.beginPath()
            context.arc(cx, cy, r, 0, Math.PI * 2)
            context.fill()
            context.globalAlpha = 0.35
            context.fillStyle = '#93a061'
            context.beginPath()
            context.arc(cx - r * 0.3, cy + r * 0.3, r * 0.5, 0, Math.PI * 2)
            context.fill()
          })
        }
      }
      context.globalAlpha = 1
    },
  },
}

/** @type {Map<number, {index: object, sheet: OffscreenCanvas}>} */
const atlases = new Map()

function atlas(ratio) {
  // Each texture has a detailed close-up version and a calmer one for wider views.
  /** @type {[string, {size: number, draw: (...args: any[]) => void}, boolean][]} */
  const entries = Object.entries(textures).flatMap(([name, texture]) =>
    [[name, texture, true], [name + '-far', texture, false]])
  const column = Math.max(...entries.map(([, { size }]) => size)) * ratio
  const sheet = new OffscreenCanvas(column * 2, column * Math.ceil(entries.length / 2))
  const context = sheet.getContext('2d')
  const index = {}
  for (const [i, [name, { size, draw }, near]] of entries.entries()) {
    const x = (i % 2) * column
    const y = Math.floor(i / 2) * column
    const tile = new OffscreenCanvas(size * ratio, size * ratio)
    const tileContext = tile.getContext('2d')
    tileContext.scale(ratio, ratio)
    draw(tileContext, size, ratio, near)
    context.drawImage(tile, x, y)
    index[name] = { x, y, width: size * ratio, height: size * ratio, pixelRatio: ratio }
  }
  return { index, sheet }
}

maplibregl.addProtocol(protocol, async ({ url }) => {
  const ratio = url.includes('@2x') ? 2 : 1
  if (!atlases.has(ratio)) atlases.set(ratio, atlas(ratio))
  const { index, sheet } = atlases.get(ratio)
  // An ImageBitmap skips encoding and decoding a PNG.
  return { data: url.endsWith('.json') ? index : await createImageBitmap(sheet) }
})
