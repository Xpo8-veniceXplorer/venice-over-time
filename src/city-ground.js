// The paving of the campi in each city edition, drawn as an illustrative pattern over the plain
// paving fill. The campi were beaten earth until brick laid in herringbone within Istrian stone
// frames is recorded from 1264, and the 1500 woodcut shows it in the principal campi. Trachyte
// masegni replaced the brick from 1676, the main streets first, so c. 1729 keeps brick in the campi.
// From 1846 the model paves them in trachyte. Material C; scale, colour and joints illustrative.
// https://it.wikipedia.org/wiki/Masegno#Storia

// From this zoom the period scene steps each present-day bridge up over the water,
// in place of its flat fill.
export const bridgeDeckZoom = 15

/** @param {string} eraId @returns {'brick' | 'trachyte'} */
export function cityGroundMaterial(eraId) {
  return ['1500', 'c1729'].includes(eraId) ? 'brick' : 'trachyte'
}

/** The pattern of an edition's campi, near or far. */
export const cityGroundPattern = (/** @type {string} */ eraId, far = false) =>
  `city-ground-${cityGroundMaterial(eraId)}${far ? '-far' : ''}`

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

const patterns = {
  'city-ground-trachyte': () => ({ width: 64, height: 64, data: trachyte(64, 8, [14, 11, 16, 12, 10, 13, 15, 9, 16], [190, 186, 177], 1) }),
  'city-ground-trachyte-far': () => ({ width: 32, height: 32, data: trachyte(32, 4, [7, 6, 8, 5, 6], [196, 191, 182], 0.45) }),
  'city-ground-brick': () => ({ width: 64, height: 64, data: brick(64, 8, [170, 114, 94], 3, 1) }),
  'city-ground-brick-far': () => ({ width: 32, height: 32, data: brick(32, 4, [176, 122, 102], 1, 0.4) }),
}

/** The pattern image MapLibre asks for when the style first draws it. */
export function cityGroundImage(id) {
  return Object.hasOwn(patterns, id) ? patterns[id]() : undefined
}
