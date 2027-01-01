// The build packs each roof chunk (public/roofscape/*.json.gz) into a smaller JSON with exactly the same batches,
// and roofscape.js unpacks it. Most of a chunk is one roof drawn again for other editions, often only higher or lower,
// so a face (a triangle or a ridge) whose plan stands earlier in the chunk names that place and its change in height.
// Each string holds one small whole number per character.

/** @typedef {import('./roofscape.js').RoofBatch} RoofBatch */
/** @typedef {[number, number, number, number, number, ...unknown[]]} PackedBatch A batch with the lengths of its two lists in their places. */
/** @typedef {{ batches: PackedBatch[], faces: string, jumps: number[], rises: string, corners: string, x: string, y: string, z: string }} PackedRoofs */

// The first printable character after the quotation mark, which JSON escapes.
const base = 35
// The values of `faces`: new corners, the plan after the last one copied, or the plan `jumps` leads to.
const fresh = 0, onward = 1, jump = 2
// How many of a batch's corners back a new face can repeat one, so that each takes one byte.
const reach = 90

/** @param {number[]} values */
function text(values) {
  let out = ''
  for (const value of values) {
    if (value + base > 0xffff) throw new Error('Roof value out of range: ' + value)
    out += String.fromCharCode(value + base)
  }
  return out
}
/** A signed whole number as an unsigned one. @param {number} value */
function fold(value) {
  if (!Number.isInteger(value)) throw new Error('Roof value is not a whole number: ' + value)
  return value < 0 ? -2 * value - 1 : 2 * value
}
/** The signed number that `fold` turned into `value`. @param {number} value */
const unfold = value => value >>> 1 ^ -(value & 1)

/** @param {RoofBatch[]} batches @returns {PackedRoofs} */
export function packRoofs(batches) {
  const faces = [], jumps = [], rises = [], corners = [], x = [], y = [], z = []
  /** Every coordinate so far, as unpackRoofs rebuilds them. @type {number[]} */
  const out = []
  /** Where each plan last stood in `out`. @type {Map<string, number>} */
  const plans = new Map()
  let next = 0
  const pack = (/** @type {number[] | Int32Array} */ values, /** @type {number} */ size) => {
    /** @type {Map<string, number>} */
    const seen = new Map()
    let count = 0
    for (let i = 0; i < values.length; i += size) {
      const start = out.length
      let plan = ''
      let follows = next + size <= start
      for (let j = 0; j < size; j += 3) {
        plan += values[i + j] + ',' + values[i + j + 1] + ','
        follows &&= out[next + j] === values[i + j] && out[next + j + 1] === values[i + j + 1]
      }
      const from = follows ? next : plans.get(plan)
      faces.push(follows ? onward : from === undefined ? fresh : jump)
      if (from !== undefined && !follows) jumps.push((from - next) / 3)
      for (let j = 0; j < size; j += 3) {
        const a = values[i + j], b = values[i + j + 1], c = values[i + j + 2]
        if (from !== undefined) rises.push(fold(c - out[from + j + 2]))
        else {
          const corner = a + ',' + b + ',' + c
          const back = count - seen.get(corner)
          if (back <= reach) corners.push(back)
          else {
            corners.push(0)
            x.push(fold(a - (out.at(-3) ?? 0)))
            y.push(fold(b - (out.at(-2) ?? 0)))
            z.push(fold(c - (out.at(-1) ?? 0)))
            seen.set(corner, count++)
          }
        }
        out.push(a, b, c)
      }
      if (from !== undefined) next = from + size
      plans.set(plan, start)
    }
  }
  for (const batch of batches) pack(batch[3], 9)
  for (const batch of batches) pack(batch[4], 6)
  return {
    batches: batches.map(([first, last, bin, vertices, lines, ...rest]) => [first, last, bin, vertices.length, lines.length, ...rest]),
    faces: text(faces), jumps, rises: text(rises), corners: text(corners), x: text(x), y: text(y), z: text(z),
  }
}

/** The batches that packRoofs took, with their lists as views of one array. @param {PackedRoofs} packed @returns {RoofBatch[]} */
export function unpackRoofs({ batches, faces, jumps, rises, corners, x, y, z }) {
  const out = new Int32Array(batches.reduce((sum, batch) => sum + batch[3] + batch[4], 0))
  /** Where each new corner of the current list stands in `out`. */
  const seen = new Int32Array(out.length / 3)
  let at = 0, face = 0, jumped = 0, rise = 0, corner = 0, placed = 0, next = 0
  const unpack = (/** @type {number} */ length, /** @type {number} */ size) => {
    const start = at
    let count = 0
    while (at < start + length) {
      const kind = faces.charCodeAt(face++) - base
      if (kind === jump) next += jumps[jumped++] * 3
      for (const end = at + size; at < end; at += 3) {
        if (kind !== fresh) {
          out[at] = out[next]
          out[at + 1] = out[next + 1]
          out[at + 2] = out[next + 2] + unfold(rises.charCodeAt(rise++) - base)
          next += 3
          continue
        }
        const back = corners.charCodeAt(corner++) - base
        if (back) {
          const from = seen[count - back]
          out[at] = out[from]
          out[at + 1] = out[from + 1]
          out[at + 2] = out[from + 2]
        } else {
          seen[count++] = at
          out[at] = (at && out[at - 3]) + unfold(x.charCodeAt(placed) - base)
          out[at + 1] = (at && out[at - 2]) + unfold(y.charCodeAt(placed) - base)
          out[at + 2] = (at && out[at - 1]) + unfold(z.charCodeAt(placed++) - base)
        }
      }
    }
    return out.subarray(start, at)
  }
  const vertices = batches.map(batch => unpack(batch[3], 9))
  const lines = batches.map(batch => unpack(batch[4], 6))
  return batches.map(([first, last, bin, , , ...rest], i) =>
    /** @type {RoofBatch} */ ([first, last, bin, vertices[i], lines[i], ...rest]))
}
