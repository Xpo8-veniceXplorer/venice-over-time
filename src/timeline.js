// The timeline places each edition by its year and groups the editions into era bands.
// Everything derives from the edition list, so an inserted edition finds its own place and band.

/** Positions from 0 to 1, one per ascending year. Each gap follows the years between two editions
 * but never falls below `minGap`, so editions a few years apart stay far enough apart to tap.
 * @param {number[]} years @param {number} [minGap] a fraction of the track */
export function timelinePositions(years, minGap = 0.75 / Math.max(1, years.length - 1)) {
  if (years.length < 2) return years.map(() => 0)
  const spans = years.slice(1).map((year, i) => year - years[i])
  const floor = Math.min(minGap, 1 / spans.length)
  // Find the scale at which the gaps max(floor, scale × span) fill the track. Clamping a gap
  // only lowers the scale left for the others, so the loop ends within one pass per gap.
  const clamped = new Set()
  let scale = 0
  for (let changed = true; changed;) {
    const free = spans.reduce((sum, span, i) => clamped.has(i) ? sum : sum + span, 0)
    scale = free ? (1 - clamped.size * floor) / free : 0
    changed = false
    spans.forEach((span, i) => {
      if (!clamped.has(i) && scale * span < floor) {
        clamped.add(i)
        changed = true
      }
    })
  }
  const gaps = spans.map((span, i) => clamped.has(i) ? floor : scale * span)
  const total = gaps.reduce((sum, gap) => sum + gap, 0)
  // Editions that all share one year, with no minimum gap, have no span to scale: space them evenly.
  if (!total) return years.map((_, i) => i / spans.length)
  let position = 0
  return [0, ...gaps.map(gap => (position += gap) / total)]
}

/** The index of the position nearest `fraction`. @param {number[]} positions @param {number} fraction */
export function nearestStop(positions, fraction) {
  return positions.reduce((best, position, i) =>
    Math.abs(position - fraction) < Math.abs(positions[best] - fraction) ? i : best, 0)
}

// Each band takes the editions dated before its end year. The Republic ends with its fall in 1797.
/** @type {[string, number][]} */
const bandEnds = [['lagoon', 900], ['medieval', 1500], ['republic', 1797], ['modern', Infinity]]

/** The era bands that hold at least one edition, with the index of their first and last edition.
 * @param {{year: number}[]} eras in date order */
export function eraBands(eras) {
  const bands = []
  eras.forEach((era, i) => {
    const id = bandEnds.find(([, end]) => era.year < end)[0]
    const band = bands.at(-1)
    if (band?.id === id) band.last = i
    else bands.push({ id, first: i, last: i })
  })
  return bands
}
