// Going back to the 3D city from another view of its edition would rebuild its scene and shader programs, so the
// finished map stays, at rest, while the other view covers it. Its memory goes back once a return is unlikely or the
// browser may need it.
export const keepMs = 120000

export function coveredMap() {
  let map
  let edition = ''
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let timer
  // Beside the kept city, another map takes more memory than loading the city did. Phones and tablets have the least to
  // spare, so there only the woodcut, which is no map, keeps it.
  const touch = matchMedia('(pointer: coarse)')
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
    /** Keep a finished city of the edition behind the view that opens, or destroy any other map. */
    cover(next, era, view) {
      if ((touch.matches && view !== 'print') || !next.cover(era, drop)) return next.destroy()
      map = next
      edition = era.id
      timer = setTimeout(drop, keepMs)
      document.addEventListener('visibilitychange', onVisibility)
    },
    /** The kept map once its edition's 3D view opens, for the caller to uncover. Another edition destroys it. */
    take(era, city) {
      if (era.id !== edition) drop()
      else if (city) return release()
    },
  }
}
