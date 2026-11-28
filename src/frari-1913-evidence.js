import { addReference, bilingual as bi } from './evidence-sources.js'

export const frari1913Id = 'osm-8154422202-d4c62db875f9a624'
export const frari1913Edition = '1913'

const shaft = addReference('frari-osm-shaft', 'OpenStreetMap · 157571079 v3', 'OpenStreetMap contributors',
  'https://www.openstreetmap.org/way/157571079/history/3', { rights: bi('ODbL 1.0', 'ODbL 1.0') })
const crown = addReference('frari-osm-crown', 'OpenStreetMap · 815442220 v1', 'OpenStreetMap contributors',
  'https://www.openstreetmap.org/way/815442220/history/1', { rights: bi('ODbL 1.0', 'ODbL 1.0') })
const survey = addReference('frari-2016-survey', 'Pavlovic, Trevisani and Cecchi · 2016, § II and figs. 3–4', 'Zenodo',
  'https://zenodo.org/records/1127517')
const photograph = addReference('frari-alinari-1907', 'Alinari · Chiesa di S. Maria dei Frari, in Molmenti, Venezia, p. 36', 'Internet Archive',
  'https://archive.org/details/venezia00molm/page/36/mode/1up', {
    publication: bi('1907', '1907'),
    limits: bi('The photograph was published in 1907. Its exposure may predate the 1904 repairs.',
      'La fotografia fu pubblicata nel 1907. La ripresa potrebbe precedere gli interventi del 1904.'),
  })
const restoration = addReference('frari-restoration', 'Cavaggioni, Lionello and Squassina · Loggia 23, pp. 93–103', 'Universitat Politècnica de València',
  'https://doi.org/10.4995/loggia.2010.3039')
const basilica = addReference('frari-basilica-tower', 'Il campanile', 'Basilica dei Frari', 'https://www.basilicadeifrari.it/il-campanile/')

export const frari1913Evidence = {
  form: bi('Frari campanile', 'Campanile dei Frari'),
  note: bi(
    'The modern study gives 50.45 m at the top of the shaft and 56.60 m at the terrace above the belfry. The atlas uses these as nominal levels above the modelled ground. The basilica’s c. 70 m refers to the overall tower and has no stated datum. The 1913 finial height, roof covering, tilt and exact dimensions remain unresolved.',
    'Lo studio moderno indica 50,45 m alla sommità del fusto e 56,60 m alla terrazza sopra la cella campanaria. L’atlante adotta queste quote nominali a partire dal suolo modellato. I circa 70 m indicati dalla basilica si riferiscono all’altezza complessiva della torre, senza un riferimento altimetrico dichiarato. Per il 1913 restano da verificare la quota del coronamento metallico, il manto di copertura, l’inclinazione e le misure esatte.'),
  sourceIds: [shaft, crown, survey, photograph, restoration, basilica],
  attributes: {
    position: { grade: 'C', sourceIds: [shaft, crown, restoration], note: bi(
      'The two mapped parts share one site. The model keeps the shaft vertical because the 1913 tilt after the 1904 repairs is unresolved.',
      'Le due parti cartografate occupano lo stesso sito. Il modello mantiene il fusto verticale perché l’inclinazione nel 1913, dopo gli interventi del 1904, resta incerta.') },
    footprint: { grade: 'C', sourceIds: [shaft, crown, survey], note: bi(
      'The mapped shaft is approximately 9.40 × 9.06 m, close to the modern survey’s 9.40 × 9.20 m. The mapped octagon gives the approximate crown envelope.',
      'La sagoma cartografata del fusto misura circa 9,40 × 9,06 m, vicina ai 9,40 × 9,20 m del rilievo moderno. L’ottagono cartografato indica l’ingombro approssimativo del coronamento.') },
    height: { grade: 'C', sourceIds: [survey, basilica], note: bi(
      'The modern section supports the nominal shaft and terrace levels. The 1913 ground datum and the exact finial endpoint remain unverified.',
      'La sezione moderna documenta le quote nominali del fusto e della terrazza. Restano da verificare il riferimento al suolo nel 1913 e la quota esatta della sommità metallica.') },
    roof: { grade: 'C', sourceIds: [photograph, survey], note: bi(
      'The roof eave near 62 m and the finial transition near 66 m follow estimated proportions. The period roof finish, metal alloy and exact dimensions remain grade D.',
      'La gronda intorno a 62 m e l’attacco del coronamento metallico intorno a 66 m derivano da proporzioni stimate. Il manto di copertura dell’epoca, la lega metallica e le misure esatte restano di grado D.') },
    appearance: { grade: 'B', sourceIds: [photograph, basilica], note: bi(
      'The photograph shows paired shaft recesses, a brick belfry with three open arches and pale trim, a balustraded terrace and an inset polygonal crown. Colours, trim dimensions and the pattern on hidden faces remain grade D.',
      'La fotografia mostra riquadri rientranti accoppiati sul fusto, una cella campanaria in mattoni con tre arcate aperte e finiture chiare, una terrazza con balaustra e un coronamento poligonale arretrato. Tinte, misure delle finiture e disposizione sui lati non visibili restano di grado D.') },
    date: { grade: 'B', sourceIds: [photograph, restoration, basilica], note: bi(
      'The polygonal crown followed the lightning strike of 1490. The 1907 publication and the repair history support the form shown for 1913.',
      'Il coronamento poligonale risale alla fase successiva al fulmine del 1490. La pubblicazione del 1907 e la storia degli interventi documentano la forma ripresa per il 1913.') },
  },
}
