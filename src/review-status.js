// The four pre-900 editions require an archaeology decision alongside the independent review.
const archaeologyEras = new Set(['421', 'c540', 'c700', 'c840'])

export function reviewStatus(stages, edition) {
  const decisions = [stages?.independent?.status]
  if (archaeologyEras.has(edition)) decisions.push(stages?.archaeology?.status)
  if (decisions.includes('corrections-required')) return 'corrections'
  return decisions.every(status => status === 'passed') ? 'passed' : 'pending'
}
