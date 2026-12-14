// Giving and sponsorship on the About page. Paste a Stripe Payment Link beside an amount to take card payments for
// it; an amount without one opens an email to the project instead. A sponsor appears on the board only once they have
// agreed to it: add { name, line, since, url? }, where line is building, research, review or running, since is a
// YYYY-MM-DD date, and url is the link a procuratore or doge chose.
export const paymentLinks = {
  once: { 3: '', 8: '', 20: '', 50: '' },
  monthly: { 10: '', 50: '', 250: '' },
}

export const tiers = [
  { id: 'patrizio', amount: 10 },
  { id: 'procuratore', amount: 50 },
  { id: 'doge', amount: 250, places: 3 },
]

/** @type {Record<string, { name: string, line: string, since: string, url?: string }[]>} */
export const sponsors = { patrizio: [], procuratore: [], doge: [] }
