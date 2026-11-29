export const camerlenghiId = 'osm-19269990-0f41ec2fda59daaa'
// The 1913 wall stands at the surveyed eaves of the present palace (CTRN 2850058), carried back like dated stock
// (public/reviews/district-audits/bake-i4-corrections.json). The frontage is fitted to it.
export const camerlenghiEaves = 16.43
export const camerlenghiSource = {
  title: 'Auguste Léon · Grand Canal et palais des Camerlenghi',
  inventory: 'A 4 012 (IF56339)',
  url: 'https://collections.albert-kahn.hauts-de-seine.fr/document/grand-canal-et-palais-des-camerlenghi/617a7a43cf8b8968b337e65a',
  rights: 'CC0',
}

export const camerlenghiView = {
  camera: {
    center: /** @type {[number, number]} */ ([12.33611, 45.43868]),
    zoom: 18,
    pitch: 60,
    bearing: 343.5,
  },
  title: { en: 'Palazzo dei Camerlenghi in the 1912 autochrome', it: 'Palazzo dei Camerlenghi nell’autocromia del 1912' },
  label: { en: 'Show the palace in 3D', it: 'Mostra il palazzo in 3D' },
  taken: { en: 'October 1912', it: 'Ottobre 1912' },
  note: {
    en: 'The autochrome shows the pale warm-grey stone, light bands and darker shutters and grilles on the canal front and its return. The visible colour family and openings are depicted evidence (B). The rendered shades are illustrative and the exact hues are uncertain because of lighting, weathering and the scan’s colour cast. The model uses a modern survey height as a scale reference. The saved map view is elevated above the estimated canal-level camera.',
    it: 'L’autocromia mostra pietra grigio chiaro caldo, fasce chiare e imposte e grate più scure sul fronte sul canale e sul risvolto. La gamma cromatica visibile e le aperture sono raffigurate (B). Le tinte del modello sono indicative. I colori esatti sono incerti per la luce, il degrado superficiale e la dominante cromatica della scansione. Il modello usa come riferimento dimensionale una quota di rilievo moderna. La veduta salvata è più alta del punto di ripresa stimato sul canale.',
  },
}

export function hasCamerlenghiView(eraId, placeId) {
  return eraId === '1913' && placeId === 'ponte-di-rialto'
}
