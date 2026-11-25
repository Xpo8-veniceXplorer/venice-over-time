export const barbarigoFrontage = {
  edition: '1913',
  wallId: 'osm-19269730-b2739173ca103e06',
  // z16/35012/23462 merges the Rio side of the terrace wing and main front.
  // From the Grand Canal end to the inland end, the OSM main front projects
  // to fractions 0.500 and 0.998 of this wall (way 314484755).
  edge: /** @type {[[number, number], [number, number]]} */ ([
    [12.329787611961365, 45.43606253188884],
    [12.329310178756714, 45.436364611152015],
  ]),
  mainStart: .50,
  // Local fractions of the main span. Leave the clipped mouthward door and
  // far party line out. The visible lower ensemble fits the 5 m proxy wall.
  clip: [.15, .97],
  top: 4.88,
}

const barbarigoAutochromeCredit = 'Archives de la Planète, Département des Hauts-de-Seine, Musée départemental Albert-Kahn · CC0'
export const barbarigoSources = [
  {
    title: {
      en: 'Auguste Léon · October 1912 · A 4 020 S (IF56347)',
      it: 'Auguste Léon · ottobre 1912 · A 4 020 S (IF56347)',
    },
    url: 'https://collections.albert-kahn.hauts-de-seine.fr/document/un-palais/617a7a43cf8b8968b337e72a',
    rights: { en: barbarigoAutochromeCredit, it: barbarigoAutochromeCredit },
  },
  {
    title: {
      en: 'A 71 252 XS (IF59412) · second record of the same exposure',
      it: 'A 71 252 XS (IF59412) · seconda scheda della stessa ripresa',
    },
    url: 'https://collections.albert-kahn.hauts-de-seine.fr/document/un-palais/617a7a43cf8b8968b337f6e3',
    rights: { en: barbarigoAutochromeCredit, it: barbarigoAutochromeCredit },
  },
  {
    title: {
      en: 'Didier Descouens · 11 May 2015 · comparison of the Rio di San Polo façade',
      it: 'Didier Descouens · 11 maggio 2015 · confronto del prospetto sul Rio di San Polo',
    },
    url: 'https://commons.wikimedia.org/wiki/File:Palazzo_Barbarigo_della_Terrazza_(Venice)_rio_san_Polo.jpg',
    rights: { en: 'Wikimedia Commons', it: 'Wikimedia Commons' },
  },
]
