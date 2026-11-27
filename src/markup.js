// HTML helpers with no evidence imports, safe for the startup bundle.
import { releasePath } from './release-path.js'

export function escape(value) {
  return String(value).replace(
    /[&<>"']/g,
    (char) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        char
      ],
  )
}
export const icon = (name, prefix = releasePath('')) =>
  '<svg class="icon" aria-hidden="true"><use href="' + prefix + '/pocket.svg#i-' +
  name +
  '"></use></svg>'
export const illustration = (id, prefix = releasePath('')) =>
  '<svg class="illustration" aria-hidden="true"><use href="' + prefix + '/pocket.svg#' +
  id +
  '" width="100%" height="100%"></use></svg>'
export function placeIcon(place) {
  if (['site', 'edge', 'locator', 'future-site'].includes(place.type)) return 'cols'
  if (/rialto|ponte|bridge/.test(place.id)) return 'bridge'
  if (/arsenale|porto|dogana/.test(place.id)) return 'anchor'
  if (/stazione|lucia/.test(place.id)) return 'train'
  if (/chiesa|santa|san-|madonna|redentore/.test(place.id)) return 'church'
  return 'cols'
}
