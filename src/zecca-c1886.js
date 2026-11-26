import { addReference, bilingual as bi } from './evidence-sources.js'

const frati = 'https://archive.org/details/labibliotecamarc00frat/page/'
const title = 'Luigi Frati · La Biblioteca Marciana di Venezia'
const court = addReference('zecca-frati-court', title, 'Ateneo Veneto', frati + '8/mode/1up', {
  record: '1909 · p. 8', acquisition: 'inspected',
  limits: bi('Frati locates the former cistern and Apollo statue in the court converted to a public reading room.',
    'Frati colloca l’antica cisterna e la statua di Apollo nel cortile trasformato in sala pubblica di lettura.'),
})
const opening = addReference('zecca-frati-opening', title, 'Ateneo Veneto', frati + '52/mode/1up', {
  record: '1909 · p. 52', acquisition: 'inspected',
  limits: bi('The library formally inaugurated its new seat on 27 April 1905.',
    'La biblioteca inaugurò ufficialmente la nuova sede il 27 aprile 1905.'),
})
const roof = addReference('zecca-court-modern-roof', 'Zecca · part 810808821', 'OpenStreetMap',
  'https://www.openstreetmap.org/way/810808821', {
    acquisition: 'inspected', rights: bi('ODbL 1.0', 'ODbL 1.0'),
    limits: bi('Maps a raised metal roof over the former courtyard in the modern building.',
      'Cartografa una copertura metallica sopraelevata sull’antico cortile nell’edificio odierno.'),
  })

export const zeccaCourt = {
  id: 'osm-8108088212-fff9be87f88c691c',
  edition: 'c1886',
  title: bi('Zecca · open courtyard', 'Zecca · cortile scoperto'),
  omission: bi('Later courtyard volume omitted around 1886', 'Volume successivo del cortile omesso per il 1886 circa'),
  plan: ['cadastre-1808', roof],
  conversion: [court, opening],
  note: bi(
    'The 1808 cadastre places a courtyard here. In 1909 Frati describes its conversion into the Marciana’s public reading room and dates the formal opening of the new seat to 27 April 1905. The c. 1886 model leaves the courtyard open within the enclosing ranges. Exact court edges, paving, wellhead geometry and the relation of today’s roof to the first reading-room roof remain unresolved.',
    'Il catasto del 1808 colloca qui un cortile. Nel 1909 Frati ne descrive la trasformazione in sala pubblica di lettura della Marciana e data al 27 aprile 1905 l’inaugurazione ufficiale della nuova sede. Nel modello del 1886 circa il cortile è scoperto tra i corpi di fabbrica perimetrali. Restano da verificare il perimetro esatto, la pavimentazione, la forma della vera da pozzo e la corrispondenza tra il tetto attuale e la prima copertura della sala.'),
}
