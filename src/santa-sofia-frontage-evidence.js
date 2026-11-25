import { bilingual as bi } from './evidence-sources.js'

const citation = bi('Historical reference, citation only.', 'Riferimento storico, sola citazione.')
const foscari = {
  url: 'https://venezia.jc-r.net/palazzi/foscari-a-s-sofia.htm',
  title: bi('Jan-Christoph Rößler · Palazzo Foscari at Santa Sofia', 'Jan-Christoph Rößler · Palazzo Foscari a Santa Sofia'),
  rights: citation,
}
const santaSofiaView = {
  url: 'https://recherche.smb.museum/detail/867298',
  title: bi('Canaletto from Campo Santa Sofia, c. 1758–59 · Gemäldegalerie Streit.3',
    'Canaletto da Campo Santa Sofia, 1758–59 circa · Gemäldegalerie Streit.3'),
  rights: citation,
}
const colonne = {
  url: 'https://www.conoscerevenezia.it/?p=2781',
  title: bi('Gianjacopo Fontana, 1865 · Palazzo Michiel dalle Colonne', 'Gianjacopo Fontana, 1865 · Palazzo Michiel dalle Colonne'),
  rights: citation,
}
const brusa = {
  url: 'https://www.conoscerevenezia.it/?p=2783',
  title: bi('Gianjacopo Fontana, 1865 · Palazzo Michiel dal Brusà', 'Gianjacopo Fontana, 1865 · Palazzo Michiel dal Brusà'),
  rights: citation,
}
const smith = {
  url: 'https://www.treccani.it/enciclopedia/antonio-visentini_(Dizionario-Biografico)/',
  title: bi('Treccani · Antonio Visentini and the Smith façade', 'Treccani · Antonio Visentini e la facciata di palazzo Smith'),
  rights: citation,
}
const rialtoView = {
  url: 'https://col.rct.uk/collection/406017/the-grand-canal-looking-north-from-the-rialto',
  title: bi('Canaletto from near Rialto, c. 1726–27 · Royal Collection 406017',
    'Canaletto presso Rialto, 1726–27 circa · Royal Collection 406017'),
  rights: citation,
}
const mangilli = {
  url: 'https://www.conoscerevenezia.it/?p=2786',
  title: bi('Gianjacopo Fontana, 1865 · Palazzo Mangilli Valmarana', 'Gianjacopo Fontana, 1865 · Palazzo Mangilli Valmarana'),
  rights: citation,
}

/** @type {Record<string, { area: number, building: number, court: number, note: ReturnType<typeof bi>, sources: (typeof foscari)[] }>} */
export const santaSofiaFrontageHolds = {
  'osm-19269730-6bc29ff16551f6c3': {
    area: 866.35, building: 364.01, court: 54.46,
    note: bi(
      'Palazzetto Foscari occupies only part of this mass. Canaletto shows its pointed upper openings around 1758–59. The upper façade has a late medieval stylistic attribution, and the ground floor was altered. The stock volume also covers adjacent parcels.',
      'Il Palazzetto Foscari occupa solo una parte di questo volume. Canaletto raffigura le aperture a sesto acuto dei piani alti intorno al 1758–59. Il prospetto superiore ha un’attribuzione stilistica tardomedievale e il piano terra è stato modificato. Il volume comprende anche particelle adiacenti.',
    ),
    sources: [santaSofiaView, foscari],
  },
  'osm-19269730-256e661b6ea044ac': {
    area: 2086.62, building: 1057.03, court: 290.29,
    note: bi(
      'One modern mass combines the Michiel frontages with buildings and courts behind. Fontana reports late seventeenth-century work at Michiel dalle Colonne and rebuilding after the 1774 fire at Michiel dal Brusà.',
      'Un solo volume moderno raggruppa i fronti dei palazzi Michiel con edifici e corti retrostanti. Fontana riferisce lavori di fine Seicento a palazzo Michiel dalle Colonne e la ricostruzione di palazzo Michiel dal Brusà dopo l’incendio del 1774.',
    ),
    sources: [colonne, brusa],
  },
  'osm-19269730-1a6ea5d458145f32': {
    area: 256.68, building: 157.74, court: 0.32,
    note: bi(
      'This element also covers 33.44 m² of the public passage recorded under rooms in 1808 (parcel 5003). Whether a passage or a continuous wall stood here in 1500 remains unresolved.',
      'Questa sagoma comprende anche 33,44 m² del sottoportico pubblico registrato sotto alcune stanze nel 1808 (particella 5003). Resta da verificare se nel 1500 vi fosse un passaggio o un muro continuo.',
    ),
    sources: [],
  },
  'osm-19269730-fc8d0a08642a3cab': {
    area: 1220.93, building: 815.65, court: 93.2,
    note: bi(
      'The earlier house at the rio mouth was reworked for Joseph Smith. Antonio Visentini’s façade was complete in 1751, and Canaletto later painted it over the earlier front in his view toward Santa Sofia. Giuseppe Mangilli enlarged the palace after acquiring it in 1784.',
      'La casa precedente alla foce del rio fu rimaneggiata per Joseph Smith. La facciata di Antonio Visentini fu completata nel 1751 e Canaletto la dipinse poi sopra il fronte precedente nella veduta verso Santa Sofia. Giuseppe Mangilli ampliò il palazzo dopo averlo acquistato nel 1784.',
    ),
    sources: [rialtoView, smith, mangilli],
  },
}
