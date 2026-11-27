import { bilingual as bi } from '../evidence-sources.js'
import { carminiEdition, carminiPlaceId, carminiTowerId } from '../carmini-1846-evidence.js'

const ramoQuintoPhoto = {
  title: bi('Alfonso Bussolin · Ramo Quinto de le Case Nove', 'Alfonso Bussolin · Ramo Quinto de le Case Nove'),
  url: 'https://www.conoscerevenezia.it/wp-content/uploads/photo-gallery/CSDD1983/DSC_5898.JPG',
  rights: bi('Conoscere Venezia · CC BY-NC-SA 4.0', 'Conoscere Venezia · CC BY-NC-SA 4.0'),
}
const formentiSouthPhotos = [
  {
    title: bi('Alfonso Bussolin · Case Nuove, looking west', 'Alfonso Bussolin · Case Nuove, vista verso ovest'),
    url: ramoQuintoPhoto.url,
    rights: ramoQuintoPhoto.rights,
  },
  {
    title: bi('Alfonso Bussolin · Case Nuove, looking east', 'Alfonso Bussolin · Case Nuove, vista verso est'),
    url: 'https://www.conoscerevenezia.it/wp-content/uploads/photo-gallery/CSDD1983/DSC_5892.JPG',
    rights: ramoQuintoPhoto.rights,
  },
]

/** @type {import('./index.js').EvidenceCard[]} */
export default [
  {
    id: 'giustinian-recanati-water-gate',
    edition: '1913',
    slot: 'card',
    match: { feature: 'giustinian-recanati-water-gate' },
    title: bi(
      'Palazzo Giustinian Recanati water gate and steps',
      'Porta d’acqua e gradini di Palazzo Giustinian Recanati',
    ),
    recordId: 'giustinian-recanati-water-gate / osm-18047380-4ec99163f30016a9',
    blocks: [
      {
        grade: 'B',
        label: 'depicted',
        text: bi(
          'Auguste Léon’s October 1912 autochrome shows a tall round-headed water gate and steps descending into Rio degli Ognissanti, just west of Ponte Trevisan. The 1913 comparison covers the gate and the visible part of its stair.',
          'L’autocromia di Auguste Léon dell’ottobre 1912 mostra una porta d’acqua alta con arco a tutto sesto e gradini che scendono nel Rio degli Ognissanti, poco a ovest di Ponte Trevisan. Il confronto per il 1913 riguarda la porta e la parte visibile della scala.',
        ),
      },
      {
        grade: 'C',
        label: 'inferred',
        text: bi(
          'The mapped canal-facing wall and the projection in the modern shoreline locate the fragment approximately.',
          'Il muro cartografato sul rio e la sporgenza nella linea di riva attuale consentono di localizzare il frammento in modo approssimativo.',
        ),
      },
      {
        grade: 'D',
        label: 'unresolved',
        text: bi(
          'Opening dimensions, tread depths and elevations, submerged steps, stone type and exact colours remain unresolved. The model uses schematic dimensions and colours.',
          'Restano da verificare le dimensioni dell’apertura, le pedate e le quote dei gradini, i gradini sommersi, il tipo di pietra e le tinte esatte. Nel modello le dimensioni e le tinte sono indicative.',
        ),
      },
    ],
    sources: [
      {
        title: bi('Auguste Léon, Un canal · A 71 253 (IF59413)', 'Auguste Léon, Un canal · A 71 253 (IF59413)'),
        url: 'https://collections.albert-kahn.hauts-de-seine.fr/document/un-canal/617a7a43cf8b8968b337f6e4',
        rights: bi('Archives de la Planète, Département des Hauts-de-Seine, Musée départemental Albert-Kahn · CC0', 'Archives de la Planète, Département des Hauts-de-Seine, Musée départemental Albert-Kahn · CC0'),
      },
      {
        title: bi('Modern shoreline registration', 'Riferimento cartografico della riva attuale'),
        url: 'https://www.openstreetmap.org/way/1232484228',
        rights: bi('OpenStreetMap contributors · ODbL', 'Contributori di OpenStreetMap · ODbL'),
      },
    ],
  },
  {
    id: 'ramo-quinto-today-east-face',
    edition: 'today',
    slot: 'appearance',
    match: {
      feature: 'ordinary-building',
      tier: 'wall',
      base: 0,
      height: 15,
      range: 'exact',
      building: 'osm-20804300-53dc9ee65759e2ef',
      facade: 'ramo-quinto-today-east-face',
    },
    marker: 'ramo-quinto-today-frontage',
    title: bi('Ramo Quinto · east elevation', 'Ramo Quinto · prospetto est'),
    blocks: [
      {
        findings: [
          {
            label: bi('Photographed elevation', 'Prospetto fotografato'),
            grade: 'B',
            gradeLabel: 'depicted',
            note: bi(
              'Alfonso Bussolin’s DSC_5898, taken on 18 December 2017 at 10:06:26, shows four levels of rectangular openings with dark shutters, pale trim and an apparently reddish wall surface. The Ramo Quinto street plaque and the short north return identify the east elevation.',
              'Nella foto DSC_5898 di Alfonso Bussolin del 18 dicembre 2017 alle 10:06:26 si vedono quattro livelli di aperture rettangolari con imposte scure, cornici chiare e una superficie muraria apparentemente rossastra. Il nizioleto del Ramo Quinto e il breve risvolto a nord identificano il prospetto est.',
            ),
          },
          {
            label: bi('Placement and rendering', 'Corrispondenza e resa'),
            grade: 'C',
            gradeLabel: 'inferred',
            note: bi(
              'The model follows relative proportions on the 22.19 m east edge alone, from (2384, 920) to (2392, 1132) in tile 16/35009/23463, wall 121. The footprint matches OpenStreetMap way 138843252 v4. The 15 m atlas extrusion is schematic and the tones are illustrative.',
              'Il modello riprende le proporzioni relative sul solo lato est di 22,19 m, da (2384, 920) a (2392, 1132) nella tessera 16/35009/23463, parete 121. La sagoma corrisponde all’elemento OpenStreetMap 138843252 v4. L’altezza di 15 m deriva dall’estrusione schematica dell’atlante e le tinte sono indicative.',
            ),
          },
          {
            label: bi('Evidence limits', 'Limiti del riscontro'),
            grade: 'D',
            gradeLabel: 'unresolved',
            note: bi(
              'Continuity after the photograph, measured heights, materials, pigments and exact colours remain unknown. The model is limited to the visible east elevation.',
              'Restano da verificare la continuità dell’aspetto dopo lo scatto, le altezze reali, i materiali, i pigmenti e i colori esatti. Il modello si limita al prospetto est visibile.',
            ),
          },
        ],
      },
    ],
    sources: [ramoQuintoPhoto],
  },
  {
    id: 'dorsoduro-ramo-quinto-1997-east-face',
    edition: '1997',
    slot: 'section',
    match: {
      feature: 'ordinary-building',
      tier: 'wall',
      base: 0,
      building: 'osm-20804300-53dc9ee65759e2ef',
    },
    marker: 'ramo-quinto-frontage-evidence',
    title: bi('Later photograph · 18 December 2017', 'Fotografia successiva · 18 dicembre 2017'),
    blocks: [
      {
        grade: 'B',
        label: 'depicted',
        text: bi(
          'The east face of the block on the west side of Ramo Quinto shows four rows of rectangular windows, dark shutters and light trim against a reddish wall surface.',
          'Sulla facciata est dell’edificio sul lato ovest del Ramo Quinto si vedono quattro file di finestre rettangolari, imposte scure e cornici chiare su una superficie rossastra.',
        ),
      },
      {
        text: bi(
          'The openings, finishes and height of this wall on 17 September 1997 remain unverified (grade D).',
          'Al 17 settembre 1997 restano da verificare le aperture, le finiture e l’altezza di questa facciata (grado D).',
        ),
      },
    ],
    sources: [ramoQuintoPhoto],
  },
  {
    id: 'dorsoduro-formenti-south-1997',
    edition: '1997',
    slot: 'section',
    match: {
      feature: 'ordinary-building',
      tier: 'wall',
      base: 0,
      range: 'exact',
      building: 'osm-20804300-22dc23d32e279751',
    },
    marker: 'formenti-south-frontage-evidence',
    title: bi('Later photographs · 18 December 2017', 'Fotografie successive · 18 dicembre 2017'),
    blocks: [
      {
        grade: 'B',
        label: 'depicted',
        text: bi(
          'Looking west along Calle de le Case Nuove, the block beyond the red Ramo Quinto building shows rectangular openings with light surrounds against a pale yellow wall surface near its northeast corner. The reverse view shows a strip of the west façade with rectangular openings.',
          'Guardando verso ovest lungo Calle de le Case Nuove, l’edificio oltre il corpo rosso del Ramo Quinto mostra aperture rettangolari con cornici chiare su una superficie giallo chiaro presso l’angolo nord-est. La ripresa in senso opposto mostra un tratto del prospetto ovest con aperture rettangolari.',
        ),
      },
      {
        text: bi(
          'The openings, wall and trim materials and colours, storey count and eaves height on 17 September 1997 remain unverified (grade D).',
          'Al 17 settembre 1997 restano da verificare le aperture, i materiali e i colori di muri e cornici, il numero di piani e la quota di gronda (grado D).',
        ),
      },
    ],
    sources: formentiSouthPhotos,
  },
  {
    id: 'dorsoduro-formenti-south-today',
    edition: 'today',
    slot: 'section',
    match: {
      feature: 'ordinary-building',
      tier: 'wall',
      base: 0,
      range: 'exact',
      building: 'osm-20804300-22dc23d32e279751',
    },
    marker: 'formenti-south-today-evidence',
    title: bi(
      'Formenti South · photographs from 18 December 2017',
      'Formenti Sud · fotografie del 18 dicembre 2017',
    ),
    blocks: [
      {
        grade: 'B',
        label: 'depicted',
        text: bi(
          'In the westward view, behind the red Ramo Quinto building, the strip near the northeast corner shows a pale yellow wall and rectangular openings with light surrounds. The reverse view shows only part of the west face, with rectangular openings.',
          'Nella vista verso ovest, dietro l’edificio rosso del Ramo Quinto, si vede un tratto di parete dalla superficie giallo chiaro con aperture rettangolari e cornici chiare presso l’angolo nord-est. La ripresa in senso opposto mostra solo parte del prospetto ovest, con aperture rettangolari.',
        ),
      },
      {
        grade: 'D',
        label: 'unresolved',
        text: bi(
          'Full elevations, exact colours, and wall and surround materials remain unverified.',
          'Restano da verificare i prospetti completi, le tinte esatte e i materiali della parete e delle cornici.',
        ),
      },
    ],
    sources: formentiSouthPhotos,
  },
  {
    id: 'dorsoduro-ponte-renier-c1863-north-front',
    edition: 'c1863',
    slot: 'section',
    match: {
      feature: 'ordinary-building',
      tier: 'wall',
      base: 0,
      range: 'within',
      building: 'osm-20901570-76246bef9cc7a54f',
    },
    marker: 'ponte-renier-frontage',
    title: bi('Frontage north of Ponte Renier', 'Fronte a nord del ponte Renier'),
    blocks: [
      {
        text: bi(
          'The Austrian cadastre shows a building fronting the canal on lot 941, just north of Ponte Renier. Its correspondence with this frontage around 1863 is inferred. The exact wall line, height and appearance at that date remain uncertain. The 2008 and 2015 photographs show the façade on those dates.',
          'Il catasto austriaco mostra un edificio affacciato sul rio nella particella 941, subito a nord del ponte Renier. La corrispondenza con questo fronte intorno al 1863 è dedotta. Restano incerti l’allineamento esatto del muro, l’altezza e l’aspetto a quella data. Le fotografie del 2008 e del 2015 documentano la facciata a quelle date.',
        ),
      },
      {
        text: bi(
          'C · Inferred frontage correspondence. D · Exact wall placement and appearance unresolved.',
          'C · Corrispondenza dedotta del fronte. D · Allineamento esatto e aspetto irrisolti.',
        ),
      },
    ],
    sources: [
      {
        title: bi('Austrian cadastre · sheet V', 'Catasto austriaco · foglio V'),
        url: 'https://asve.arianna4.cloud/patrimonio/06f972de-bfb7-47d7-ac91-a7b391bbd35f',
      },
      {
        title: bi('2008', '2008'),
        url: 'https://commons.wikimedia.org/wiki/File:Venezia_Rio_Santa_Margherita_Ponte_Renier_20080212.jpg',
      },
      {
        title: bi('2015', '2015'),
        url: 'https://commons.wikimedia.org/wiki/File:Rio_di_Santa_Margherita_(Venise).jpg',
      },
    ],
  },
  {
    id: 'dorsoduro-carmini-1846-campanile',
    edition: carminiEdition,
    slot: 'place',
    match: { place: carminiPlaceId },
    feature: carminiTowerId,
  },
]
