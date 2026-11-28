import { addReference, bilingual as bi } from './evidence-sources.js'

export const sanGiorgioCrossingId = 'osm-3978244582-ff984173b2dd1d17'

const plan = addReference('san-giorgio-crossing-osm', 'OpenStreetMap · way 397824458', 'OpenStreetMap contributors',
  'https://www.openstreetmap.org/way/397824458', { rights: bi('ODbL 1.0', 'ODbL 1.0') })
const bertottiSection = addReference('san-giorgio-bertotti-section', 'Bertotti Scamozzi · 1783, IV, tav. VII', 'Getty Research Institute',
  'https://archive.org/details/gri_33125010848519/page/n43/mode/1up')
const south = addReference('san-giorgio-mazzoleni-south', 'Silvio Mazzoleni · 1970, R0000089', 'CISA Andrea Palladio',
  'https://mediateca.palladiomuseum.org/palladio/immagine.php?id=8557')
const transverse = addReference('san-giorgio-mazzoleni-transverse', 'Silvio Mazzoleni · 1970, R0000083', 'CISA Andrea Palladio',
  'https://mediateca.palladiomuseum.org/palladio/immagine.php?id=8547')
const earlyPhoto = addReference('san-giorgio-albumen', 'San Giorgio Maggiore · 1851–1900, RP-F-F02135', 'Rijksmuseum',
  'https://www.rijksmuseum.nl/en/collection/RP-F-F02135')
const cuville = addReference('san-giorgio-cuville-1918', 'Fernand Cuville · 23 April 1918, A 19 349 X', 'Musée départemental Albert-Kahn',
  'https://opendata.hauts-de-seine.fr/api/explore/v2.1/catalog/datasets/archives-de-la-planete/records?where=identifiant_fakir%3D%22IF56504%22',
  { rights: bi('CC0', 'CC0') })

export const sanGiorgioCrossingEvidence = {
  form: bi('San Giorgio Maggiore crossing dome and lantern', 'Cupola della crociera e lanterna di San Giorgio Maggiore'),
  note: bi(
    'The 1913 model places the spring near 28 m, the shell crown at 35–36 m and the lantern cap at 40–42 m above approximate local exterior grade. The historic ground datum, finial, campanile’s absolute height and western breakwater alignment remain unresolved.',
    'Nel modello del 1913 l’imposta è a circa 28 m, la sommità della calotta a 35–36 m e quella della copertura della lanterna a 40–42 m, sopra un piano di campagna locale approssimativo. Restano da verificare il riferimento altimetrico storico, il coronamento, l’altezza assoluta del campanile e il tracciato occidentale del frangiflutti.'),
  sourceIds: [plan, bertottiSection, south, transverse, earlyPhoto, cuville],
  attributes: {
    position: { grade: 'C', sourceIds: [plan, transverse], note: bi(
      'The mapped drum and its central opening locate the crossing axis. The historical plan registration is approximate.',
      'Il tamburo cartografato e la sua apertura centrale individuano l’asse della crociera. La registrazione planimetrica storica è approssimativa.') },
    footprint: { grade: 'C', sourceIds: [plan, south, transverse], note: bi(
      'The two 1970 drawings bound the shell near 14 m across. The lower crossing follows the released footprint, with an approximate roof junction.',
      'Le due tavole del 1970 indicano una calotta larga circa 14 m. La parte bassa della crociera segue la sagoma pubblicata, con un raccordo approssimativo alla copertura.') },
    height: { grade: 'C', sourceIds: [bertottiSection, south], note: bi(
      'The 1783 section reads 28.2, 35.8 and 41.2 m above interior pavement. The 1970 south elevation gives 27.6, 35.4 and 40.5 m above its drawn exterior grade. The relationship between these references and the 1913 ground level is unknown.',
      'Nella sezione del 1783 si leggono 28,2, 35,8 e 41,2 m sopra il pavimento interno. Il prospetto sud del 1970 indica 27,6, 35,4 e 40,5 m sopra il piano di campagna disegnato. Il rapporto tra questi riferimenti e la quota del suolo nel 1913 è ignoto.') },
    roof: { grade: 'B', sourceIds: [bertottiSection, south, earlyPhoto, cuville], note: bi(
      'The curved shell supports a distinct lantern capped above its tall openings. The lantern cap is the highest point modelled. The 1913 covering, colour and finial details remain unresolved.',
      'La calotta curva sostiene una lanterna distinta, coperta sopra le aperture slanciate. La sommità modellata coincide con quella della copertura della lanterna. Manto, colore e dettagli del coronamento nel 1913 restano da verificare.') },
    appearance: { grade: 'B', sourceIds: [earlyPhoto, cuville], note: bi(
      'The photographs show the dome, lantern and lower roof turrets as separate forms. Lantern pier spacing and finishes in the model are schematic.',
      'Le fotografie mostrano cupola, lanterna e torrette minori della copertura come forme distinte. La disposizione dei pilastrini della lanterna e le finiture nel modello sono schematiche.') },
    date: { grade: 'B', sourceIds: [earlyPhoto, cuville], note: bi(
      'The pre-1900 photograph and Cuville’s 1918 view bracket 1913 and support the profile. The measured drawings date from 1783 and 1970.',
      'La fotografia anteriore al 1900 e la veduta di Cuville del 1918 delimitano il 1913 e documentano il profilo. I disegni di rilievo risalgono al 1783 e al 1970.') },
  },
}
