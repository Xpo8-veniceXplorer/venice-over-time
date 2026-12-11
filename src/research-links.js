// Links from the atlas into its research directory, which sits at research/ beside each language's entry page.
// They are built from ids alone, so the map never loads the directory.
import { escape as h } from './markup.js'

export const researchLabels = {
  en: { source: 'Catalogue', place: 'All research on this place', area: 'Research for this area at this date', trail: 'Evidence trail at this date' },
  it: { source: 'Repertorio', place: 'Tutta la ricerca su questo luogo', area: 'Ricerca per quest’area a questa data', trail: 'Percorso delle prove a questa data' },
}

/** @param {Record<string, string>} params such as { source: url }, { place: id } or { ae: 'giudecca/1846' } */
export const researchHref = params => 'research/?' + new URLSearchParams(params).toString()

/** @param {'source' | 'place' | 'area' | 'trail'} kind @param {Record<string, string>} params @param {string} locale */
export const researchLink = (kind, params, locale) =>
  `<a class="research-link" href="${h(researchHref(params))}">${h(researchLabels[locale === 'it' ? 'it' : 'en'][kind])}</a>`
