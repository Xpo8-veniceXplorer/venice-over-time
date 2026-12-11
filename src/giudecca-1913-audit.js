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
    en: 'The audit found the frozen point 18.57 m outside the fragment that the Redentore’s circular clearance left. The clearance now follows the church’s plan, so the whole building stands and the point lies 4.01 m inside it. The atlas frames the released wall at 12.33201° E, 45.42476° N. Its historical attribution remains open.',
    it: 'La verifica ha trovato il punto fissato 18,57 m fuori dal frammento lasciato dallo sgombero circolare attorno al Redentore. Lo sgombero ora segue la pianta della chiesa, perciò l’edificio è intero e il punto vi cade 4,01 m all’interno. L’atlante inquadra il muro pubblicato a 12,33201° E, 45,42476° N. L’attribuzione storica resta aperta.',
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
