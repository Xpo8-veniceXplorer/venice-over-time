// Where the open-source project lives, and the pre-filled corrections behind "Suggest an edit":
// a GitHub issue form, or an email for people without a GitHub account.
export const repository = 'https://github.com/AuvreyDurelle/vx-interactive-old-map'
export const contributingGuides = {
  en: repository + '/blob/main/CONTRIBUTING.md',
  it: repository + '/blob/main/CONTRIBUTING.it.md',
}
// A person reads this address and files each correction as an issue (CONTRIBUTING.md).
export const contact = 'contact@venicexplorer.com'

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

/**
 * The same correction as an email, with the correction form's bilingual fields in its body.
 * Mail clients read `+` literally, so the parts are percent-encoded rather than form-encoded.
 * @param {{ place: { id: string, name: string }, edition: { label: string, title: string }, link: string }} target
 */
export function suggestEditMail({ place, edition, link }) {
  const subject = `Correction: ${place.name} · ${edition.label}`
  const body = [
    `Place · Luogo: ${place.name} (${place.id})`,
    `Edition · Edizione: ${edition.label} · ${edition.title}`,
    `View · Vista: ${link}`,
    '',
    'What is wrong or missing? · Che cosa è sbagliato o manca?',
    '',
    '',
    'Source · Fonte:',
    '',
  ].join('\r\n')
  return `mailto:${contact}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}
