/**
 * Replaces the map's whole style and frees the pattern atlas of the old one, which MapLibre leaves on the
 * graphics card until 6.23.0. Every style has its own images, so the new one shares none of them.
 * @param {import('maplibre-gl').Map} map
 * @param {import('maplibre-gl').StyleSpecification} next
 */
export function replaceStyle(map, next) {
  const images = map.style?.imageManager
  map.setStyle(next, { diff: false })
  if (images !== map.style?.imageManager) images?.destroy?.()
}
