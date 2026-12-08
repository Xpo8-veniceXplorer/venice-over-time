// Grades and forms that the final reviews corrected for records in published tracing packets, whose bytes stay as
// published (research/data/tracing-publication.json). scripts/city-geography.py applies the same rows to the tiles.
import overlay from '../research/data/district-work/final-review-regrades.json' with { type: 'json' }

/** The corrected grade and reasoning of a packet record's attribute, if a final review corrected it.
 * @param {string} id @param {string} attribute */
export function finalRegrade(id, attribute) {
  return overlay.regrades.find(row => row.id === id && row.attribute === attribute)
}

/** A packet record that the atlas draws as a roof on open supports, with its height and reasoning. @param {string} id */
export function openRoof(id) {
  return overlay.openRoofs.find(row => row.id === id)
}
