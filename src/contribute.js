// Where the open-source project lives, and the pre-filled issue behind "Suggest an edit".
export const repository = 'https://github.com/AuvreyDurelle/vx-interactive-old-map'
export const contributingGuide = repository + '/blob/main/CONTRIBUTING.md'

/** @param {{ place: { id: string, name: string }, edition: { label: string, title: string }, link: string }} target */
export function suggestEditURL({ place, edition, link }) {
  const url = new URL(repository + '/issues/new')
  url.searchParams.set('title', `Correction: ${place.name} · ${edition.label}`)
  url.searchParams.set('body', [
    `**Place:** ${place.name} (\`${place.id}\`)`,
    `**Edition:** ${edition.label} · ${edition.title}`,
    `**View:** ${link}`,
    '',
    '**What is wrong or missing?**',
    '',
    '',
    '**Source** (a link, archive reference or citation, if you have one):',
    '',
  ].join('\n'))
  return url.href
}
