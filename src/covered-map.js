// Going back to the 3D city from the woodcut would rebuild its scene and shader programs, so the finished map stays,
// at rest, while the woodcut covers it. Its memory goes back once a return is unlikely or the browser may need it.
export const keepMs = 120000

export function coveredMap() {
  let map
  let edition = ''
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let timer
  const release = () => {
    clearTimeout(timer)
    document.removeEventListener('visibilitychange', onVisibility)
    const kept = map
    map = undefined
    return kept
  }
  const drop = () => release()?.destroy()
  function onVisibility() {
    if (document.hidden) drop()
  }
  return {
    /** Keep a finished city of the edition shown, or destroy any other map. */
    cover(next, era) {
      if (!next.cover(era, drop)) return next.destroy()
      map = next
      edition = era.id
      timer = setTimeout(drop, keepMs)
      document.addEventListener('visibilitychange', onVisibility)
    },
    /** The kept map if it shows this edition, for the caller to uncover. Otherwise it is destroyed. */
    take(era, city) {
      if (city && era.id === edition) return release()
      drop()
    },
  }
}
