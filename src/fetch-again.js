import maplibregl from 'maplibre-gl'

// A request that gets no answer, or loses its connection on the way, is asked for three more times over 5 seconds. Its
// promise stays open meanwhile, so the scene is still loading. An error answer, such as 404, or a cancelled request is
// passed on at once. MapLibre's workers run a copy of this function, so it may use nothing from this module.
/** @param {typeof globalThis.fetch} fetch @returns {typeof globalThis.fetch} */
function askAgain(fetch) {
  return async (request, options) => {
    for (let wait = 250; ; wait *= 4) {
      try {
        const response = await fetch(request, options)
        return new Response(await response.arrayBuffer(), response)
      } catch (error) {
        if (error.name === 'AbortError' || wait > 4000) throw error
        await new Promise(resolve => setTimeout(resolve, wait))
      }
    }
  }
}

export const fetchAgain = askAgain((request, options) => fetch(request, options))

// MapLibre fetches map tiles and GeoJSON files in its workers. Without this they are asked for once.
if (typeof Worker !== 'undefined') {
  const script = URL.createObjectURL(new Blob([`self.fetch = (${askAgain})(self.fetch.bind(self))`], { type: 'text/javascript' }))
  maplibregl.importScriptInWorkers(script).catch(error => console.error(error))
}
