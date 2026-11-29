import { addReference, bilingual as bi } from './evidence-sources.js'

export const fondacoTurchiId = 'fondaco-dei-turchi'
export const fondacoTurchiEdition = 'c1863'

const book = 'https://books.google.com/books?id=DFxHAAAAYAAJ'
const rights = bi('Public domain', 'Pubblico dominio')
const existingView = addReference('fondaco-turchi-1860-plate-i', 'Sagredo & Berchet, Il Fondaco dei Turchi in Venezia · Tavola I (1860)',
  'Giuseppe Civelli, Milan · Google Books', book + '&pg=PT2', {
    record: '1860 · Tavola I', publication: bi('1860', '1860'), acquisition: 'inspected', rights,
    limits: bi('The view drawn from life shows the canal front before the restoration. The lean-to and fence obscure the eastern part of the lower arcade.',
      'La veduta dal vero mostra il fronte sul canale prima del restauro. La casetta addossata e la recinzione nascondono la parte orientale del portico inferiore.'),
  })
const survey = addReference('fondaco-turchi-1860-survey', 'Federico Berchet, Lo stato attuale del Fondaco dei Turchi · pp. 55–58 (1860)',
  'Giuseppe Civelli, Milan · Google Books', book + '&pg=PA56', {
    record: '1860 · pp. 55–58', publication: bi('1860', '1860'), acquisition: 'inspected', rights,
    limits: bi('Berchet describes ten central arches, blocked lateral arches and partial closures of the lower loggia with boards and masonry.',
      'Berchet descrive dieci archi centrali, archi laterali murati e chiusure parziali del portico inferiore con assiti e muratura.'),
  })
const querena = addReference('fondaco-turchi-querena-1860', 'Luigi Querena, Fondaco dei Turchi',
  'Wikimedia Commons', 'https://commons.wikimedia.org/wiki/File:Luigi_Querena_Fondaco_dei_Turchi.jpg', {
    record: '1860', depiction: bi('Signed and dated 1860', 'Firmato e datato 1860'), acquisition: 'inspected', rights,
    limits: bi('The oblique painting shows exposed brick and surviving pale stone. The painted palette gives an impression of the contrast.',
      'Il dipinto di scorcio mostra mattoni a vista ed elementi superstiti in pietra chiara. La tavolozza del dipinto suggerisce il contrasto.'),
  })
const restored = addReference('fondaco-turchi-rijksmuseum', 'Venezia Fondaco dei Turchi · RP-F-F01093-CW',
  'Rijksmuseum', 'https://www.rijksmuseum.nl/en/collection/RP-F-F01093-CW', {
    record: 'RP-F-F01093-CW', depiction: bi('c. 1870 to c. 1890', '1870–1890 circa'), acquisition: 'inspected', rights,
    limits: bi('The photograph shows the restored façade from the opposite bank, with the raised end towers, merlons and reopened central arcade.',
      'La fotografia riprende dalla riva opposta il prospetto restaurato, con le torri laterali rialzate, i merli e il portico centrale riaperto.'),
  })

const edge = {
  grade: 'C', sourceIds: ['today', existingView],
  note: bi('The Grand Canal edge of the atlas’s modern-outline courtyard block supplies the alignment and about 42.4 m of frontage. The pre-restoration depth and quay line remain uncertain.',
    'Il lato sul Canal Grande dell’isolato a corte, ricavato nell’atlante da sagome moderne, fornisce l’allineamento e una larghezza di circa 42,4 m. Restano incerte la profondità e la linea della riva prima del restauro.'),
}

export const fondacoTurchiEvidence = {
  label: bi('Fondaco dei Turchi · lower canal arcade', 'Fondaco dei Turchi · portico inferiore sul canale'),
  note: bi('The c. 1863 model shows the lower Grand Canal arcade as recorded before Berchet’s restoration. The relief follows the existing schematic courtyard volume.',
    'Il modello del 1863 circa raffigura il portico inferiore sul Canal Grande documentato prima del restauro di Berchet. Il rilievo segue il volume schematico della corte già presente nell’atlante.'),
  attributes: {
    position: edge,
    footprint: edge,
    height: {
      grade: 'D', sourceIds: [existingView],
      note: bi('The relief covers the lowest 5 m of the atlas wall, which stands at the 12.4 m that the parcel pipeline estimates for the 1808 parcel beneath it. Bay widths, heights and recess depths are approximate and have no surveyed scale in this model.',
        'Il rilievo occupa i 5 m inferiori del muro dell’atlante, alto 12,4 m secondo la stima della pipeline particellare per la particella del 1808 sottostante. Larghezze, altezze e profondità delle campate sono indicative e prive di scala di rilievo nel modello.'),
    },
    roof: {
      grade: 'D', sourceIds: [existingView, restored],
      note: bi('The 1860 engraving shows an uninterrupted low roofline over the arcade. The restored photograph shows raised end towers and merlons. The atlas roof above this relief is schematic.',
        'L’incisione del 1860 mostra una linea di copertura bassa e continua sopra il portico. La fotografia dopo il restauro mostra le torri laterali rialzate e i merli. La copertura sopra questo rilievo è schematica.'),
    },
    appearance: {
      grade: 'B', sourceIds: [existingView, survey, querena],
      note: bi('The ten-bay central arcade is flanked by three blocked arches on each side. Berchet records partial closures with boards and masonry. The central shadows indicate recesses. The limits of the closures, the precise stone types and the historical colours remain unresolved. Brick and pale stone tones are illustrative (C).',
        'Il portico centrale a dieci campate è affiancato da tre archi murati per lato. Berchet documenta chiusure parziali con assiti e muratura. Le ombre centrali indicano rientranze. Restano da verificare l’estensione delle chiusure, i tipi di pietra e i colori storici. Le tinte del mattone e della pietra chiara sono indicative (C).'),
    },
    date: {
      grade: 'B', sourceIds: [existingView, survey, querena],
      note: bi('The view and survey were published in 1860 and Querena signed the painting that year. The c. 1863 edition carries forward the documented condition.',
        'La veduta e il rilievo furono pubblicati nel 1860, anno in cui Querena firmò il dipinto. L’edizione del 1863 circa ripropone lo stato documentato.'),
    },
  },
}
