/** @typedef {import('./period-materials.js').Appearance} Appearance */

export const cannaregioAppearanceSources = {
  'querena-fondaco-1860': {
    kind: 'painting',
    title: {
      en: 'Luigi Querena, Fondaco dei Turchi and the Grand Canal, oil painting signed and dated 1860 (public domain)',
      it: 'Luigi Querena, Fondaco dei Turchi e Canal Grande, dipinto a olio firmato e datato 1860 (pubblico dominio)',
    },
    url: 'https://commons.wikimedia.org/wiki/File:Luigi_Querena_Fondaco_dei_Turchi.jpg',
    note: {
      en: 'The view shows the openings and light trim. Its perspective and palette are interpreted.',
      it: 'La veduta raffigura le aperture e le cornici chiare. La prospettiva e la tavolozza sono interpretate.',
    },
  },
  'moroder-correr-2016': {
    kind: 'colour-photo',
    title: {
      en: 'Wolfgang Moroder, Palazzo Correr Contarini Zorzi and the adjoining house, 2016 (CC BY-SA 3.0)',
      it: 'Wolfgang Moroder, Palazzo Correr Contarini Zorzi e la casa adiacente, 2016 (CC BY-SA 3.0)',
    },
    url: 'https://commons.wikimedia.org/wiki/File:Palazzo_Correr_Contarini_Zorzi_Canal_Grande_Venezia.jpg',
    note: {
      en: 'The photograph identifies the short frontage next to the palazzo and shows its later alterations.',
      it: 'La fotografia localizza il breve fronte accanto al palazzo e mostra le modifiche successive.',
    },
  },
}

/** @type {Partial<Appearance> & Pick<Appearance, 'facade'>} */
const appearance = {
  facade: {
    value: 'nineteenth-century-domestic-frontage', grade: 'B',
    sourceIds: ['querena-fondaco-1860', 'domestic-1808-sommarioni', 'moroder-correr-2016'],
    note: {
      en: 'Querena’s 1860 view shows two pairs of narrow upper openings, a low central doorway and two small openings beside it on the canal front of the rental house recorded as parcel 7098 in 1808. The modern photograph helps locate the canal frontage. The west and east ends of the 1808 canal edge lie about 4.51 m and 4.74 m inland of the corresponding ends of the atlas wall. The c. 1863 model carries forward the arrangement shown in 1860, with approximate opening dimensions placed at fractions of the wall height, which the parcel pipeline estimates for the 1808 parcel beneath it.',
      it: 'Nella veduta di Querena del 1860, la facciata sul canale della casa d’affitto registrata nel 1808 alla particella 7098 presenta due coppie di aperture strette ai piani superiori, una porta centrale in basso e due piccole aperture ai lati. La fotografia moderna aiuta a localizzare il fronte sul canale. Gli estremi ovest ed est del fronte sul canale nella pianta del 1808 si trovano rispettivamente circa 4,51 m e 4,74 m più a terra dei corrispondenti estremi del muro nell’atlante. Il modello del 1863 circa riprende la disposizione raffigurata nel 1860, con aperture di dimensioni indicative collocate in proporzione all’altezza del muro, stimata dalla pipeline particellare per la particella del 1808 sottostante.',
    },
  },
  wall: {
    value: 'lime-plaster', grade: 'C', sourceIds: ['querena-fondaco-1860', 'doglioni-finishes'],
    note: {
      en: 'The painting shows a smooth rendered face. Lime plaster is an inference from Venetian practice.',
      it: 'Il dipinto raffigura una facciata intonacata e liscia. L’intonaco a calce è dedotto dalla pratica veneziana.',
    },
  },
  trim: {
    value: 'istrian-stone', grade: 'C', sourceIds: ['querena-fondaco-1860', 'lazzarini-istrian-stone'],
    note: {
      en: 'Querena shows light window trim. The stone type is inferred.',
      it: 'Querena raffigura cornici chiare alle finestre. Il tipo di pietra è inferito.',
    },
  },
  colour: {
    value: '#c8a580', grade: 'C', sourceIds: ['querena-fondaco-1860', 'doglioni-finishes'],
    note: {
      en: 'The model uses the edition’s illustrative lime-plaster colour. The exact wall colour in c. 1863 remains unknown (D).',
      it: 'Il modello usa la tinta indicativa dell’intonaco a calce prevista per l’edizione. Il colore esatto del muro nel 1863 circa resta indeterminato (D).',
    },
  },
}

export const cannaregioHouse = {
  id: 'osm-19269990-4054f9651a9c2df3',
  // Canal-facing edge of the canonical z16 wall. The ends are in west-to-east order.
  start: [12.326976656913757, 45.442639212844284],
  end: [12.327046394348145, 45.44263544904521],
  appearance,
}
