import { addReference, bilingual as bi } from './evidence-sources.js'

export const alaNapoleonica1886Id = 'san-marco-ala-napoleonica-piazza-c1886'
const hallwyl = addReference('ala-napoleonica-hallwyl-103009', 'Venezia. Piazza S. Marco · 103009', 'Hallwylska museet',
  'https://commons.wikimedia.org/?curid=44820786', {
    record: '103009', acquisition: 'inspected', depiction: bi('Album dated 1880–81', 'Album datato 1880–81'),
    limits: bi('The Procuratie frame the west-end façade. A flagpole obscures several bays.',
      'Le Procuratie inquadrano il prospetto occidentale. Un pennone nasconde alcune campate.'),
  })
const salviati = addReference('ala-napoleonica-salviati-eaa-59', 'Paolo Salviati · Piazza S. Marco',
  'DeGolyer Library, Southern Methodist University', 'https://digitalcollections.smu.edu/digital/collection/eaa/id/59', {
    record: 'Ricordo di Venezia · eaa/59', acquisition: 'inspected',
    depiction: bi('Albumen print, c. 1880–90', 'Stampa all’albumina, 1880–90 circa'),
    limits: bi('The near-frontal view resolves both rows of arches and the attic. Shadows and shutters limit the reading of individual openings.',
      'La veduta quasi frontale permette di leggere le due file di archi e l’attico. Ombre e imposte limitano la lettura delle singole aperture.'),
  })
const photos = [hallwyl, salviati]
const registration = bi(
  'The relief follows the straight Piazza-facing edge of the tiled wall. Its span and alignment follow the approximate modern outline.',
  'Il rilievo segue il lato rettilineo verso la Piazza del muro nei tasselli. La larghezza e l’allineamento riprendono la sagoma moderna approssimativa.')

export const alaNapoleonica1886Evidence = {
  id: alaNapoleonica1886Id, area: 'san-marco', state: 'present',
  form: bi('Ala Napoleonica · Piazza façade', 'Ala Napoleonica · prospetto sulla Piazza'),
  note: bi(
    'The two photographs identify the façade that closes the west end of Piazza San Marco between the Procuratie. The relief represents only that visible face. The returns, rear block and internal arcade depth remain unresolved.',
    'Le due fotografie identificano il prospetto che chiude a ovest Piazza San Marco tra le Procuratie. Il rilievo rappresenta solo quel prospetto visibile. Restano da verificare i risvolti, il corpo retrostante e la profondità interna del portico.'),
  attributes: {
    position: { grade: 'C', sourceIds: ['today'], note: registration },
    footprint: { grade: 'C', sourceIds: ['today'], note: registration },
    height: { grade: 'C', sourceIds: [...photos, 'arpav-ctrn-edifici'], note: bi(
      'The 19.01 m top follows the wall, which stands at the surveyed eaves of the present building (CTRN), carried back on the assumption that the 1810s front persisted. The two levels and attic are scaled to it in the relative proportions the photographs guide. The heights of the individual levels and bays remain unverified.',
      'La sommità a 19,01 m segue il muro, alto quanto la gronda rilevata dell’edificio attuale (CTRN), riportata indietro nell’ipotesi che il prospetto degli anni 1810 sia rimasto. I due livelli e l’attico vi sono scalati nelle proporzioni relative suggerite dalle fotografie. Restano da verificare le quote dei singoli livelli e delle campate.') },
    roof: { grade: 'D', sourceIds: photos, note: bi(
      'A pitched plane is visible behind the attic. The atlas uses schematic roof massing. Exact roof geometry, pitch and covering remain unresolved.',
      'Dietro l’attico si vede una falda. L’atlante usa un volume di copertura schematico. Restano da verificare la geometria esatta, la pendenza e il manto.') },
    appearance: { grade: 'B', sourceIds: photos, note: bi(
      'The model shows fifteen arch bays on each level, the intervening balustrade and the attic’s repeated fields and long central relief. The panels and recesses are schematic. Exact materials, finishes and colours remain unresolved.',
      'Il modello mostra quindici campate ad arco per livello, la balaustra intermedia e l’attico con specchiature ripetute e un lungo rilievo centrale. Pannelli e arretramenti sono schematici. Restano da verificare materiali, finiture e colori esatti.') },
    date: { grade: 'B', sourceIds: photos, note: bi(
      'The catalogue intervals of 1880–81 and c. 1880–90 support the visible late nineteenth-century form. Exact exposure dates remain unresolved.',
      'Gli intervalli di catalogo 1880–81 e 1880–90 circa documentano la forma visibile di fine Ottocento. Restano da verificare le date esatte degli scatti.') },
  },
  sourceIds: [...photos, 'today', 'arpav-ctrn-edifici'], events: [],
}
