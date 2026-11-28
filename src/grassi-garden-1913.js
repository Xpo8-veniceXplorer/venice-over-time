import { bilingual as bi } from './evidence-sources.js'

export const grassiGarden1913 = {
  edition: '1913',
  id: 'osm-19269730-b85da4625c20c8c0',
  draw: 29,
  title: bi('Palazzo Grassi garden', 'Giardino di Palazzo Grassi'),
  chronology: bi(
    'Pinault Collection records a romantic garden laid out for Baron Simeone De Sina. An open-air theatre replaced it in the 1950s and was later covered. Tadao Ando’s adaptation kept the existing perimeter and height. The Teatrino reopened in 2013.',
    'La Pinault Collection documenta un giardino romantico allestito per il barone Simeone De Sina. Negli anni Cinquanta del Novecento gli subentrò un teatro all’aperto, coperto in seguito. L’intervento di Tadao Ando mantenne il perimetro e l’altezza esistenti. Il Teatrino riaprì nel 2013.',
  ),
  disposition: bi(
    'The 1913 scene omits the later theatre walls and roof. The fixed sample locates the garden approximately, with the 1911 photoplan as a check.',
    'La scena del 1913 omette i muri e la copertura del teatro successivo. Il campione fisso localizza il giardino in modo approssimativo, con il riscontro del fotopiano del 1911.',
  ),
  holds: bi(
    'The garden perimeter and any boundary walls remain unresolved. The location, footprint and height of the greenhouses, pergolas, fountains and other garden features also remain unresolved.',
    'Restano da verificare il perimetro del giardino e gli eventuali muri di cinta, oltre alla posizione, alla sagoma e all’altezza di serre, pergolati, fontane e altri elementi del giardino.',
  ),
  history: {
    title: bi('Pinault Collection · History of the Teatrino', 'Pinault Collection · Storia del Teatrino'),
    rights: bi('Owner’s account of the garden and theatre phases.', 'Cronologia del giardino e del teatro a cura della proprietà.'),
  },
  historyUrl: {
    en: 'https://www.pinaultcollection.com/palazzograssi/en/pinault-collection-venice',
    it: 'https://www.pinaultcollection.com/palazzograssi/it/la-pinault-collection-venezia',
  },
  photoplan: {
    title: bi('Tardivo balloon photoplan · 1911', 'Fotopiano aerostatico Tardivo · 1911'),
    url: 'https://www.conoscerevenezia.it/?p=123301',
    rights: bi('Regio Corpo di Aerostieri · CC BY-NC-SA 4.0.', 'Regio Corpo di Aerostieri · CC BY-NC-SA 4.0.'),
  },
}

export function grassiGardenDisposition(eraId, id) {
  if (eraId === grassiGarden1913.edition && id === grassiGarden1913.id) return grassiGarden1913
}
