// Where the open-source project lives, and the pre-filled correction form behind "Suggest an edit".
export const repository = 'https://github.com/AuvreyDurelle/vx-interactive-old-map'
export const contributingGuide = repository + '/blob/main/CONTRIBUTING.md'

/**
 * GitHub fills an issue form's text fields from query parameters named by their ids
 * (.github/ISSUE_TEMPLATE/correction.yml).
 * @param {{ place: { id: string, name: string }, edition: { label: string, title: string }, link: string }} target
 */
export function suggestEditURL({ place, edition, link }) {
  const url = new URL(repository + '/issues/new')
  url.searchParams.set('template', 'correction.yml')
  url.searchParams.set('title', `Correction: ${place.name} · ${edition.label}`)
  url.searchParams.set('place', `${place.name} (${place.id})`)
  url.searchParams.set('edition', `${edition.label} · ${edition.title}`)
  url.searchParams.set('view', link)
  return url.href
}
