// The paving of the open ground in each city edition: the campi, calli, fondamenta and courts. The
// campi were beaten earth until brick laid in herringbone within Istrian stone frames is recorded
// from 1264, and the 1500 woodcut shows it in the principal campi. Trachyte masegni replaced the
// brick from 1676, the main streets first, so c. 1729 keeps brick in the campi. From 1846 the model
// paves them in trachyte. The model lays the edition's material over all its open ground, and
// newly reclaimed ground is bare earth. Material C; scale, colour and joints illustrative.
// https://it.wikipedia.org/wiki/Masegno#Storia

// From this zoom the period scene steps each present-day bridge up over the water,
// in place of its flat fill.
export const bridgeDeckZoom = 15

/** The year of a city edition, as in its id; Today is the present. */
const editionYear = (/** @type {string} */ eraId) => eraId === 'today' ? Infinity : Number(eraId.replace(/^c/, ''))

/**
 * Brick before the trachyte repaving reaches the campi after c. 1729, so a c. 1600 edition keeps brick.
 * @param {string} eraId @returns {'brick' | 'trachyte'}
 */
export function cityGroundMaterial(eraId) {
  return editionYear(eraId) < 1800 ? 'brick' : 'trachyte'
}

/** The pattern of an edition's open ground, near or far. */
export const cityGroundPattern = (/** @type {string} */ eraId, far = false) =>
  `city-ground-${cityGroundMaterial(eraId)}${far ? '-far' : ''}`

// The far patterns draw below this zoom and the near ones from it.
export const cityGroundNearZoom = 16.5

/**
 * A fill-pattern for a fill whose colour, or `match` of colours, includes open ground. Outputs named in
 * `ground` take the edition's paving or bare earth; every other output keeps its colour as a solid
 * pattern, so the layer's features still paint over each other in order.
 * @param {string} eraId
 * @param {unknown} colour A colour or a `match` expression of colours.
 * @param {Record<string, 'paving' | 'earth'>} ground
 * @returns {import('maplibre-gl').DataDrivenPropertyValueSpecification<import('maplibre-gl').ResolvedImageSpecification>}
 */
export function cityGroundFill(eraId, colour, ground) {
  const image = (/** @type {string} */ value, /** @type {boolean} */ far) => ground[value] === 'earth'
    ? `city-ground-earth${far ? '-far' : ''}` : ground[value] ? cityGroundPattern(eraId, far) : 'city-solid-' + value
  const patterns = (/** @type {boolean} */ far) => Array.isArray(colour) && colour[0] === 'match'
    // ['match', input, label, output, ..., fallback]: swap each output for its pattern.
    ? colour.map((part, i) => i >= 3 && (i % 2 === 1 || i === colour.length - 1) ? image(part, far) : part)
    : image(/** @type {string} */ (colour), far)
  return /** @type {any} */ (['step', ['zoom'], patterns(true), cityGroundNearZoom, patterns(false)])
}

// Lit edges face the south-west key light; the pattern is aligned with the map, north up.
const lit = 9
const shade = -11

/** A repeatable random tone for a brick or slab. */
function tone(...keys) {
  let seed = 2166136261
  for (const key of keys) seed = Math.imul(seed ^ (key & 0xffff), 16777619)
  return ((seed >>> 0) % 1000) / 1000 - 0.5
}

/**
 * Trachyte slabs in running courses. Each course splits into slabs of varying length.
 * @param {number} size @param {number} course @param {number[]} lengths
 */
function trachyte(size, course, lengths, [r, g, b], strength) {
  const data = new Uint8ClampedArray(size * size * 4)
  for (let row = 0; row < size / course; row++) {
    // Rotate the slab lengths per course so the joints never line up.
    const slabs = []
    let x = 0
    for (let i = 0; x < size; i++) {
      const length = Math.min(lengths[(i + row * 3) % lengths.length], size - x)
      slabs.push([x, length])
      x += length
    }
    for (const [index, [x0, width]] of slabs.entries()) {
      const base = tone(row, index) * 14 * strength
      for (let ly = 0; ly < course; ly++) {
        for (let lx = 0; lx < width; lx++) {
          let shift = base + tone(row, index, lx, ly) * 5 * strength
          if (lx === 0 || ly === 0) shift = -22 * strength
          else if (lx === 1 || ly === course - 1) shift += lit * strength
          else if (lx === width - 1 || ly === 1) shift += shade * strength
          const i = ((row * course + ly) * size + x0 + lx) * 4
          data.set([r + shift, g + shift, b + shift * 1.1, 255], i)
        }
      }
    }
  }
  return data
}

/**
 * Brick laid in herringbone, as chevrons in vertical bands, framed by Istrian stone.
 * @param {number} size @param {number} band Width of a chevron band in pixels.
 */
function brick(size, band, [r, g, b], frame, strength) {
  const data = new Uint8ClampedArray(size * size * 4)
  const length = band
  const width = band / 2
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4
      if (frame && (x < frame || y < frame)) {
        // The Istrian stone band, lit on its south-west edges.
        const edge = x === frame - 1 || y === 0 ? lit : x === 0 || y === frame - 1 ? shade : 0
        data.set([224 + edge, 218 + edge, 204 + edge, 255], i)
        continue
      }
      const rising = Math.floor(x / band) % 2 === 0
      const along = rising ? x + y : x - y + size
      const across = rising ? x - y + size : x + y
      const course = Math.floor(across / width)
      const step = along + (course % 2) * width
      const id = [course % (2 * size / width), Math.floor(step / length) % (2 * size / length), rising ? 1 : 0]
      let shift = tone(...id) * 22 * strength
      // Pale sand joints, with a lit and a shaded edge on each brick.
      if (across % width === 0 || step % length === 0 || x % band === 0) shift = 34 * strength
      else if (across % width === 1) shift += shade * strength
      else if (across % width === width - 1) shift += lit * strength
      data.set([r + shift, g + shift * 0.8, b + shift * 0.7, 255], i)
    }
  }
  return data
}

/**
 * Bare earth: a soft mottle that repeats with the tile, with grit and small stones.
 * @param {number} size @param {number} cell Mottle cell in pixels; divides the size.
 */
function earth(size, cell, [r, g, b], strength) {
  const data = new Uint8ClampedArray(size * size * 4)
  const cells = size / cell
  const corner = (/** @type {number} */ cx, /** @type {number} */ cy) => tone(cx % cells, cy % cells, 31)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const [cx, cy] = [Math.floor(x / cell), Math.floor(y / cell)]
      const [fx, fy] = [x / cell - cx, y / cell - cy].map(t => t * t * (3 - 2 * t))
      const mottle = (corner(cx, cy) * (1 - fx) + corner(cx + 1, cy) * fx) * (1 - fy) +
        (corner(cx, cy + 1) * (1 - fx) + corner(cx + 1, cy + 1) * fx) * fy
      const grit = tone(x, y, 37)
      let shift = mottle * 22 * strength + tone(x, y, 41) * 6 * strength
      if (grit > 0.46) shift += 26 * strength
      else if (grit < -0.47) shift -= 30 * strength
      data.set([r + shift, g + shift * 0.95, b + shift * 0.85, 255], (y * size + x) * 4)
    }
  }
  return data
}

const patterns = {
  'city-ground-trachyte': () => ({ width: 64, height: 64, data: trachyte(64, 8, [14, 11, 16, 12, 10, 13, 15, 9, 16], [190, 186, 177], 1) }),
  'city-ground-trachyte-far': () => ({ width: 32, height: 32, data: trachyte(32, 4, [7, 6, 8, 5, 6], [196, 191, 182], 0.7) }),
  'city-ground-brick': () => ({ width: 64, height: 64, data: brick(64, 8, [170, 114, 94], 3, 1) }),
  'city-ground-brick-far': () => ({ width: 32, height: 32, data: brick(32, 4, [176, 122, 102], 1, 0.7) }),
  'city-ground-earth': () => ({ width: 64, height: 64, data: earth(64, 16, [184, 166, 136], 1) }),
  'city-ground-earth-far': () => ({ width: 32, height: 32, data: earth(32, 8, [188, 170, 140], 0.7) }),
}

/** The pattern image MapLibre asks for when the style first draws it, or a solid colour as `city-solid-#rrggbb`. */
export function cityGroundImage(id) {
  const solid = /^city-solid-#([0-9a-f]{6})$/i.exec(id)
  if (solid) {
    const rgb = Number.parseInt(solid[1], 16)
    const data = new Uint8ClampedArray(4 * 4 * 4)
    for (let i = 0; i < data.length; i += 4) data.set([rgb >> 16, (rgb >> 8) & 255, rgb & 255, 255], i)
    return { width: 4, height: 4, data }
  }
  return Object.hasOwn(patterns, id) ? patterns[id]() : undefined
}
