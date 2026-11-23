// The sample clock runs on MapLibre render events so an idle animation frame
// from the browser can't count as a rendered city frame.
export function frameDistribution(stamps) {
  const intervals = stamps.slice(1).map((end, index) => end - stamps[index])
  const sorted = intervals.toSorted((a,b) => a - b)
  if (!intervals.length || sorted[0] <= 0) return null
  const percentile = fraction => sorted[Math.ceil(fraction * sorted.length) - 1]
  return {
    frames: intervals.length,
    fps: +(1000 * intervals.length / (stamps.at(-1) - stamps[0])).toFixed(1),
    medianMs: +percentile(.5).toFixed(1),
    p95Ms: +percentile(.95).toFixed(1),
    worstMs: +sorted.at(-1).toFixed(1),
  }
}

export function measureOrbit(map, signal) {
  return new Promise((resolve, reject) => {
    const stamps = []
    let peakHeapBytes = null
    function render() {
      stamps.push(performance.now())
      const heap = /** @type {Performance & {memory?:{usedJSHeapSize:number}}} */ (performance).memory
      if (heap) peakHeapBytes = Math.max(peakHeapBytes ?? 0, heap.usedJSHeapSize)
    }
    function cleanup() {
      map.off('render', render)
      map.off('moveend', finish)
      signal.removeEventListener('abort', cancel)
      clearTimeout(timer)
    }
    function cancel() {
      cleanup()
      map.stop()
      reject(new Error('Orbit interrupted'))
    }
    function finish() {
      const reachedEnd = Math.abs(map.getBearing() - 100) < .1
      const frames = frameDistribution(stamps)
      cleanup()
      if (!frames || !reachedEnd) reject(new Error('Orbit interrupted'))
      else resolve({ ...frames, peakHeapBytes })
    }
    const timer = setTimeout(cancel, 30000)
    if (signal.aborted) return cancel()
    signal.addEventListener('abort', cancel, {once:true})
    map.on('render', render)
    map.on('moveend', finish)
    map.rotateTo(100, { duration: 5000, easing: t => t, essential: true })
  })
}
