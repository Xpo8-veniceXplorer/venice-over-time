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
