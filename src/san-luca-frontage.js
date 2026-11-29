const tile = { x: 35013, y: 23462, extent: 4096 }

export const sanLucaFrontage = {
  id: 'san-luca-calle-dei-fabbri',
  wallId: 'osm-19269990-0a66cfcfbd881ba0',
  // The short northeast edge of the stock wall opens onto Calle dei Fabbri.
  edge: [2544, 748, 2564, 780].map((point, i) => point + (i % 2 ? tile.y : tile.x) * tile.extent),
  editions: {
    '1500': {
      pointed: true,
      note: {
        en: 'The atlas places a pair of narrow pointed windows and a plain lane entrance on the short face along Calle dei Fabbri. The wall takes the two storeys of the 1500 roof unit, which leave no room for an upper light. Mansueti’s San Lio houses supply the comparison for the window forms.',
        it: 'Sul breve fronte lungo Calle dei Fabbri l’atlante colloca due strette finestre a sesto acuto e un semplice ingresso dalla calle. Il muro ha i due piani dell’unità di tetto del 1500, che non lasciano spazio a un’apertura superiore. Le case di San Lio dipinte da Mansueti offrono il confronto per la forma delle finestre.',
      },
    },
    c1729: {
      pointed: false,
      note: {
        en: 'The atlas places two rows of rectangular windows and a plain central entrance on the short face along Calle dei Fabbri. Canaletto’s painted canal fronts supply the comparison for the rectangular openings.',
        it: 'Sul breve fronte lungo Calle dei Fabbri l’atlante colloca due file di finestre rettangolari e un semplice ingresso centrale. I fronti sul canale dipinti da Canaletto offrono il confronto per le aperture rettangolari.',
      },
    },
  },
}

export const sanLucaSources = {
  'san-luca-calle-dei-fabbri': {
    kind: 'map',
    title: { en: 'Calle dei Fabbri, OpenStreetMap way 180933259', it: 'Calle dei Fabbri, tracciato OpenStreetMap 180933259' },
    url: 'https://www.openstreetmap.org/way/180933259',
    note: {
      en: 'The modern lane alignment locates the exposed edge of the atlas wall. The historic parcel boundary and entrance position remain unverified.',
      it: 'Il tracciato moderno della calle localizza il lato esposto del muro dell’atlante. Restano da verificare il confine storico della particella e la posizione dell’ingresso.',
    },
  },
}

/** @param {string} edition */
export function hasSanLucaFrontage(edition) {
  return Object.hasOwn(sanLucaFrontage.editions, edition)
}
