/**
 * MapLibre 5 drapes the map over terrain through up to 30 textures of 2048 × 2048 px and gives each its own
 * depth and stencil buffer. It draws them one at a time and clears the stencil before each, and with terrain it
 * tests no depth there, so the first buffer serves them all. MapLibre 6.0.0 shares one itself.
 * The pool is private to MapLibre: if its shape changes, each texture keeps its own buffer.
 * @param {import('maplibre-gl').Map} map
 */
export function shareTerrainDepth(map) {
  // Each setTerrain, including the one after a lost context, starts a new pool before this event.
  map.on('terrain', () => {
    const pool = /** @type {any} */ (map.painter?.renderToTexture)?.pool
    if (typeof pool?._createObject !== 'function') return
    const create = pool._createObject
    let shared
    pool._createObject = id => {
      const object = create.call(pool, id)
      const attachment = object?.fbo?.depthAttachment
      const own = attachment?.get?.()
      if (!own) return object
      if (shared) {
        attachment.set(shared)
        map.painter.context.gl.deleteRenderbuffer(own)
      } else shared = own
      return object
    }
  })
}
