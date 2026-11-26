import audit from '../public/reviews/district-audits/giudecca-1913.json' with { type: 'json' }

export const giudecca1913Audit = {
  record: '/reviews/district-audits/giudecca-1913.json',
  label: {
    en: 'Download the Giudecca fixed-sample audit',
    it: 'Scarica la verifica del campione della Giudecca',
  },
}

const target = {
  center: [12.33201, 45.42476],
  // At the standard bearing the neighboring extrusion obscures the wall.
  bearing: 90,
  label: { en: 'Draw 9 · Corrected wall target', it: 'Estrazione n. 9 · Punto corretto sul muro' },
  note: {
    en: 'The frozen point lies 18.57 m outside this fragment. The atlas frames the released wall at 12.33201° E, 45.42476° N. Its historical attribution remains open.',
    it: 'Il punto fissato si trova 18,57 m fuori da questo frammento. L’atlante inquadra il muro pubblicato a 12,33201° E, 45,42476° N. L’attribuzione storica resta aperta.',
  },
}

export function giudecca1913Target(eraId, id) {
  if (eraId === '1913' && id === 'osm-1388010670-43eb866cb603c690') return target
}

const sites = { ...audit.easternShore.sites, ...audit.westernIndustry.sites }
const dispositionStatus = {
  omitted: { en: 'Stock volume omitted in 1913', it: 'Volume indicativo omesso nel 1913' },
  'provisionally-withheld': { en: 'Provisionally withheld in 1913', it: 'Escluso in via provvisoria nel 1913' },
  held: { en: 'Stock geometry under review', it: 'Geometria indicativa da verificare' },
}

export function giudecca1913Disposition(eraId, id) {
  if (eraId === '1913' && Object.hasOwn(sites, id)) return sites[id]
}

export function giudecca1913DispositionLabel(site, locale) {
  const draw = locale === 'it' ? 'Estrazione n.' : 'Draw'
  return `${draw} ${site.draw} · ${site.title[locale]} · ${dispositionStatus[site.model][locale]}`
}

export function giudecca1913Source(id) {
  return audit.sources[id]
}
