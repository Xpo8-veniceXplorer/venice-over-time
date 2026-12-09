import { bilingual as bi } from '../evidence-sources.js'
import domesticSources from '../../research/data/domestic-facade-sources.json' with { type: 'json' }
import { camerlenghiSource } from '../camerlenghi-1913.js'
import { santaSofiaFrontageHolds } from '../santa-sofia-frontage-evidence.js'

const metres = locale => new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const santaSofiaGroup = bi(
  'B · The 1500 woodcut depicts a row along the Grand Canal. C · Ughi’s plan locates the reach between Campo Santa Sofia and the Rio dei Santi Apostoli.',
  'B · La xilografia del 1500 raffigura una schiera lungo il Canal Grande. C · La pianta di Ughi colloca il tratto tra Campo Santa Sofia e il rio dei Santi Apostoli.',
)
const santaSofiaStatus = bi(
  'D · The individual 1500 elevation, heights, openings, roof and finishes remain unresolved.',
  'D · Prospetto, altezze, aperture, copertura e finiture del singolo edificio nel 1500 restano da verificare.',
)

const mendicantiPlate = {
  title: bi('Auguste Léon · Canal des Medicanti et Scuola Grande, A 4 021 / IF56348', 'Auguste Léon · Canal des Medicanti et Scuola Grande, A 4 021 / IF56348'),
  url: 'https://opendata.hauts-de-seine.fr/explore/dataset/archives-de-la-planete/table/?q=IF56348',
  rights: bi(
    'Musée départemental Albert-Kahn, Archives de la Planète · Public domain',
    'Musée départemental Albert-Kahn, Archives de la Planète · Pubblico dominio',
  ),
}

const rightBankAutochrome = {
  title: {
    en: `${camerlenghiSource.title} · October 1912 · ${camerlenghiSource.inventory}`,
    it: `${camerlenghiSource.title} · ottobre 1912 · ${camerlenghiSource.inventory}`,
  },
  url: camerlenghiSource.url,
  rights: {
    en: `Archives de la Planète, Département des Hauts-de-Seine, musée Albert-Kahn · ${camerlenghiSource.rights}`,
    it: `Archives de la Planète, Département des Hauts-de-Seine, musée Albert-Kahn · ${camerlenghiSource.rights}`,
  },
}
const rightBankComparison = {
  title: bi(
    'Grand Canal from Rialto Bridge, 1927 · comparison of the façades',
    'Canal Grande dal ponte di Rialto, 1927 · confronto dei prospetti',
  ),
  url: 'https://fortepan.hu/en/photos/?id=11916',
  rights: bi('FOTO:FORTEPAN / Kurutz Márton · CC BY-SA 3.0', 'FOTO:FORTEPAN / Kurutz Márton · CC BY-SA 3.0'),
}

const ghettoNuovoPhotos = [
  {
    title: bi('Marc Ryckaert · 22 May 2014, R05', 'Marc Ryckaert · 22 maggio 2014, R05'),
    url: 'https://commons.wikimedia.org/wiki/File:Campo_del_Ghetto_Nuovo_R05.jpg',
    rights: bi('CC BY-SA 4.0', 'CC BY-SA 4.0'),
  },
  {
    title: bi('Marc Ryckaert · 22 May 2014, R06', 'Marc Ryckaert · 22 maggio 2014, R06'),
    url: 'https://commons.wikimedia.org/wiki/File:Campo_del_Ghetto_Nuovo_R06.jpg',
    rights: bi('CC BY-SA 4.0', 'CC BY-SA 4.0'),
  },
]
const ghettoNuovoFootprint = {
  title: bi('OpenStreetMap · building footprint 138841474', 'OpenStreetMap · sagoma dell’edificio 138841474'),
  url: 'https://www.openstreetmap.org/way/138841474',
  rights: bi('ODbL 1.0', 'ODbL 1.0'),
}
const aerial = domesticSources['domestic-1996-aerial']

/** @type {import('./index.js').EvidenceCard[]} */
export default [
  {
    id: 'cannaregio-mendicanti-house-1913',
    edition: '1913',
    slot: 'card',
    match: {
      feature: 'ordinary-building',
      tier: 'wall',
      building: 'osm-18041640-8190a9f3167c9a8f',
      facade: 'cannaregio-mendicanti-house-1913',
    },
    title: bi(
      'House on the Cannaregio bank of the Rio dei Mendicanti',
      'Casa sulla sponda di Cannaregio del Rio dei Mendicanti',
    ),
    recordId: 'osm-18041640-8190a9f3167c9a8f / cannaregio-mendicanti-house-1913',
    blocks: [
      {
        findings: [
          {
            label: bi('Date', 'Data'),
            grade: 'B',
            gradeLabel: 'depicted',
            sources: [mendicantiPlate],
            note: bi(
              'Auguste Léon’s October 1912 autochrome records the state used for the 1913 edition. The exact exposure day and the dates of alterations remain unknown.',
              'L’autocromia di Auguste Léon dell’ottobre 1912 documenta lo stato adottato per l’edizione del 1913. Restano ignoti il giorno esatto dello scatto e le date delle modifiche.',
            ),
          },
          {
            label: bi('Visible form and appearance', 'Forma e aspetto visibili'),
            grade: 'B',
            gradeLabel: 'depicted',
            sources: [mendicantiPlate],
            note: bi(
              'The plate shows a pale balustrade over deep brackets, an arched water door, a light horizontal band and smaller dark openings. The lower wall has mottled warm grey and brown tones. The model uses approximate dimensions and illustrative tints. The photograph crops the upper façade and roof.',
              'La lastra mostra una balaustra chiara su mensole aggettanti, una porta d’acqua ad arco, una fascia orizzontale chiara e aperture scure più piccole. Il muro inferiore presenta toni screziati grigio caldo e bruni. Il modello usa dimensioni approssimative e tinte indicative. La fotografia taglia il registro superiore e il tetto.',
            ),
          },
          {
            label: bi('Position and footprint', 'Posizione e sagoma in pianta'),
            grade: 'C',
            gradeLabel: 'inferred',
            note: bi(
              'Flip the digitized plate horizontally to match the view north from Ponte Rosso. The Scuola Grande di San Marco and the campo landing line up on the Castello bank to the right, with the arch of Ponte Cavallo ahead. The house is across the canal from the campo, on the left. The mapped wall and the 1808 Cannaregio parcel 3460 support an approximate fit to the northern portion of its east face.',
              'Ribaltando orizzontalmente la lastra digitalizzata si ritrova la veduta verso nord da Ponte Rosso. La Scuola Grande di San Marco e la riva del campo coincidono sulla sponda di Castello a destra, con l’arco di Ponte Cavallo di fronte. La casa è sulla sponda opposta al campo, a sinistra. Il muro cartografato e la particella 3460 del catasto del 1808 a Cannaregio permettono di collocare approssimativamente il tratto settentrionale del prospetto est.',
            ),
          },
          {
            label: bi('Height and roof', 'Altezza e tetto'),
            grade: 'C',
            gradeLabel: 'inferred',
            note: bi(
              'The atlas wall stands at the 15.5 m that the parcel pipeline estimates for the 1808 parcel 8462 beneath it, as in c. 1729–c. 1886, under an inferred pitched roof. The historical height and roof form remain unverified. Balcony depth, exact materials and shades remain unresolved.',
              'Il muro dell’atlante è alto 15,5 m secondo la stima della pipeline particellare per la particella 8462 del 1808 sottostante, come nel 1729–1886 circa, sotto un tetto a falde dedotto. Restano da verificare l’altezza storica e la forma del tetto. Restano da accertare l’aggetto del balcone, i materiali e le tinte esatte.',
            ),
          },
        ],
      },
    ],
    sources: [
      mendicantiPlate,
      {
        title: bi(
          'Conoscere Venezia · Repeat view from Ponte Rosso',
          'Conoscere Venezia · Veduta di confronto da Ponte Rosso',
        ),
        url: 'https://www.conoscerevenezia.it/wp-content/uploads/photo-gallery/Rio-dei-Mendicanti/DSC_0577.jpg',
        rights: bi('Published photograph · DSC_0577', 'Fotografia pubblicata · DSC_0577'),
      },
      {
        title: bi('1808 cadastre · Cannaregio parcel 3460', 'Catasto del 1808 · Particella 3460 di Cannaregio'),
        url: 'https://doi.org/10.5281/zenodo.16761169',
        rights: bi(
          'EPFL digital edition · Archivio di Stato di Venezia, Sommarioni, reg. 2, p. 143',
          'Edizione digitale EPFL · Archivio di Stato di Venezia, Sommarioni, reg. 2, p. 143',
        ),
      },
      {
        title: bi(
          'OpenStreetMap · Modern footprint, way 447751912 v2',
          'OpenStreetMap · Sagoma attuale, way 447751912 v2',
        ),
        url: 'https://www.openstreetmap.org/way/447751912/history/2',
        rights: bi('ODbL 1.0', 'ODbL 1.0'),
      },
    ],
  },
  ...Object.entries(santaSofiaFrontageHolds).map(/** @returns {import('./index.js').EvidenceCard} */ ([building, { area, building: built, court, note, sources }]) => ({
    id: 'cannaregio-santa-sofia-1500-' + building,
    edition: '1500',
    slot: 'section',
    match: { feature: 'ordinary-building', tier: 'wall', base: 0, range: 'within', building },
    marker: 'santa-sofia-hold',
    title: bi('Santa Sofia waterfront · appearance on hold', 'Fronte di Santa Sofia · aspetto da verificare'),
    blocks: [
      { text: santaSofiaGroup },
      { text: {
        en: `Of the ${metres('en').format(area)} m² modern footprint, ${metres('en').format(built)} m² overlaps the frontage’s built parcels and ${metres('en').format(court)} m² overlaps courts in the 1808 cadastre.`,
        it: `Dei ${metres('it').format(area)} m² della sagoma moderna, ${metres('it').format(built)} m² ricadono nelle particelle edificate del fronte e ${metres('it').format(court)} m² nelle corti del catasto del 1808.`,
      } },
      { text: note },
      { text: santaSofiaStatus },
    ],
    sources: ['1500', 'c1729', 'cadastre-1808', 'today', ...sources],
  })),
  {
    id: 'cannaregio-mosto-1913-canal-front',
    edition: '1913',
    slot: 'section',
    match: {
      feature: 'ordinary-building',
      tier: 'wall',
      base: 0,
      range: 'within',
      building: 'osm-19269730-c711f427fe6cb9bd',
      flag: 'mostoFrontage',
    },
    marker: 'rialto-right-bank-evidence',
    title: bi('Ca’ da Mosto in the 1912 autochrome', 'Ca’ da Mosto nell’autocromia del 1912'),
    blocks: [
      {
        text: bi(
          'The October 1912 autochrome shows only part of the Grand Canal elevation. The atlas wall stands at the 12.4 m that the parcel pipeline estimates for the 1808 parcel beneath it.',
          'L’autocromia dell’ottobre 1912 mostra solo una parte del prospetto sul Canal Grande. Il muro dell’atlante è alto 12,4 m secondo la stima della pipeline particellare per la particella del 1808 sottostante.',
        ),
      },
      {
        text: bi(
          'The visible strip is scaled to the height of the atlas’s joined wall. The shades, positions and dimensions of the openings are illustrative. The ground-level openings and roof profile remain unresolved.',
          'Il tratto visibile è scalato all’altezza del volume murario accorpato dell’atlante. Le tinte, le posizioni e le dimensioni delle aperture sono indicative. Le aperture a livello dell’acqua e il profilo del tetto restano da verificare.',
        ),
      },
      {
        findings: [
          {
            label: bi('Visible elevation', 'Prospetto visibile'),
            grade: 'B',
            gradeLabel: 'depicted',
            note: bi(
              'Dark rectangular upper openings and pale horizontal bands appear above the shaded lower arcade. Shade and canal traffic partly obscure the base, and the plate gives only a partial view of the roof.',
              'Sopra l’arcata inferiore in ombra si vedono aperture rettangolari scure e fasce orizzontali chiare. L’ombra e le imbarcazioni nascondono in parte la base, e la lastra mostra il tetto solo parzialmente.',
            ),
          },
          {
            label: bi('Evidence limits', 'Limiti del riscontro'),
            grade: 'D',
            gradeLabel: 'unresolved',
            note: bi(
              'Exact colours, materials, eaves height, returns and unseen roof surfaces remain unresolved.',
              'Restano da verificare le tinte esatte, i materiali, la quota di gronda, i risvolti e le parti del tetto fuori campo.',
            ),
          },
        ],
      },
    ],
    sources: [rightBankAutochrome, rightBankComparison],
  },
  {
    id: 'cannaregio-dolfin-1913-canal-front',
    edition: '1913',
    slot: 'section',
    match: {
      feature: 'ordinary-building',
      tier: 'wall',
      base: 0,
      range: 'within',
      building: 'osm-19269730-821931ceb79590b1',
      flag: 'dolfinFrontage',
    },
    marker: 'rialto-right-bank-evidence',
    title: bi('Palazzo Dolfin in the 1912 autochrome', 'Palazzo Dolfin nell’autocromia del 1912'),
    blocks: [
      {
        text: bi(
          'The October 1912 autochrome shows only part of the Grand Canal elevation. The atlas wall stands at the 12.4 m that the parcel pipeline estimates for the 1808 parcel beneath it.',
          'L’autocromia dell’ottobre 1912 mostra solo una parte del prospetto sul Canal Grande. Il muro dell’atlante è alto 12,4 m secondo la stima della pipeline particellare per la particella del 1808 sottostante.',
        ),
      },
      {
        text: bi(
          'The 3D view fits these details to the registered canal-facing strip of the atlas wall, scaled to its height. The shades and dimensions are illustrative.',
          'La vista 3D riproduce questi dettagli sul tratto del muro dell’atlante corrispondente al prospetto sul canale, scalati alla sua altezza. Le tinte e le dimensioni sono indicative.',
        ),
      },
      {
        findings: [
          {
            label: bi('Visible elevation', 'Prospetto visibile'),
            grade: 'B',
            gradeLabel: 'depicted',
            note: bi(
              'The visible strip beside Ca’ da Mosto shows tall, narrow arched openings in two rows, a muted brown-grey surface and a pale corner strip.',
              'Il tratto visibile accanto a Ca’ da Mosto mostra due file di aperture alte e strette ad arco, una superficie di tono grigio-bruno smorzato e una fascia chiara all’angolo.',
            ),
          },
          {
            label: bi('Visible roof silhouette', 'Sagoma visibile del tetto'),
            grade: 'B',
            gradeLabel: 'depicted',
            note: bi(
              'The silhouette of a raised, roofed structure is visible above the eaves. Its exact position, dimensions, construction and covering are uncertain.',
              'Sopra la gronda si staglia la sagoma di una struttura rialzata e coperta. Restano incerti la posizione esatta, le dimensioni, la struttura e il manto di copertura.',
            ),
          },
          {
            label: bi('Evidence limits', 'Limiti del riscontro'),
            grade: 'D',
            gradeLabel: 'unresolved',
            note: bi(
              'Exact colours, materials, eaves height, returns and unseen roof surfaces remain unresolved.',
              'Restano da verificare le tinte esatte, i materiali, la quota di gronda, i risvolti e le parti del tetto fuori campo.',
            ),
          },
        ],
      },
    ],
    sources: [rightBankAutochrome, rightBankComparison],
  },
  {
    id: 'cannaregio-benvenuti-1913-canal-front',
    edition: '1913',
    slot: 'section',
    match: {
      feature: 'ordinary-building',
      tier: 'wall',
      base: 0,
      range: 'within',
      building: 'osm-20223010-6caf6755ebc17357',
      flag: 'benvenutiFrontage',
    },
    marker: 'rialto-right-bank-evidence',
    title: bi('Casa Sernagiotto in the 1912 autochrome', 'Casa Sernagiotto nell’autocromia del 1912'),
    blocks: [
      {
        text: bi(
          'The October 1912 autochrome shows only part of the Grand Canal elevation.',
          'L’autocromia dell’ottobre 1912 mostra solo una parte del prospetto sul Canal Grande.',
        ),
      },
      {
        text: bi(
          'Tassini identifies the Sernagiotto family as the builders and Giovanni Battista Benvenuti as the designer. The 3D view fits the visible strip to the canal-facing edge of the atlas wall, which stands at the 15.5 m that the pipeline estimates for the 1808 parcel beneath it. The shades and dimensions are illustrative.',
          'Tassini attribuisce la costruzione alla famiglia Sernagiotto e il progetto a Giovanni Battista Benvenuti. La vista 3D adatta il tratto visibile al lato sul canale del muro dell’atlante, alto 15,5 m secondo la stima della pipeline per la particella del 1808 sottostante. Le tinte e le dimensioni sono indicative.',
        ),
      },
      {
        findings: [
          {
            label: bi('Visible elevation', 'Prospetto visibile'),
            grade: 'B',
            gradeLabel: 'depicted',
            note: bi(
              'Toward the right of the plate, pale piers frame the shadowed canal-level portico, with rows of narrow openings above. The 1927 view corroborates the bays and upper openings. The full extent on the right is uncertain.',
              'Verso il margine destro della lastra, pilastri chiari scandiscono il portico in ombra a livello del canale, con file di aperture strette ai piani superiori. La veduta del 1927 conferma le campate e le aperture superiori. L’estensione del prospetto verso destra resta incerta.',
            ),
          },
          {
            label: bi('Evidence limits', 'Limiti del riscontro'),
            grade: 'D',
            gradeLabel: 'unresolved',
            note: bi(
              'Exact colours, materials, eaves height, returns and unseen roof surfaces remain unresolved.',
              'Restano da verificare le tinte esatte, i materiali, la quota di gronda, i risvolti e le parti del tetto fuori campo.',
            ),
          },
        ],
      },
    ],
    sources: [
      rightBankAutochrome,
      rightBankComparison,
      {
        title: bi('Giuseppe Tassini, Curiosità veneziane (1872), p. 712', 'Giuseppe Tassini, Curiosità veneziane (1872), p. 712'),
        url: 'https://archive.org/details/bub_gb_O6jAykzH6-sC/page/712/mode/1up',
        rights: bi('Public domain', 'Pubblico dominio'),
      },
    ],
  },
  {
    id: 'cannaregio-ghetto-nuovo-today-west-range',
    edition: 'today',
    slot: 'section',
    match: {
      feature: 'ordinary-building',
      tier: 'wall',
      building: 'osm-22985720-c726e98f86a3f8f3',
      facade: 'ghetto-nuovo-west-apartments',
    },
    marker: 'ghetto-nuovo-frontage',
    title: bi(
      'Campo del Ghetto Nuovo · west-side apartments',
      'Campo del Ghetto Nuovo · abitazioni sul lato occidentale',
    ),
    blocks: [
      {
        grade: 'B',
        label: 'depicted',
        text: bi(
          'The 22 May 2014 photographs show two upper rows of four rectangular openings with pale surrounds in the section nearest the memorial.',
          'Le fotografie del 22 maggio 2014 mostrano due file superiori di quattro aperture rettangolari con cornici chiare nel tratto vicino al memoriale.',
        ),
      },
      {
        grade: 'C',
        label: 'inferred',
        text: bi(
          'The end beside the memorial and the alignment along the campo place the openings on the northern section of the east-facing wall of footprint 138841474. The modeled proportions and shades are illustrative.',
          'L’estremità presso il memoriale e l’allineamento sul campo collocano le aperture sul tratto settentrionale del prospetto orientale della sagoma 138841474. Le proporzioni e le tinte del modello sono indicative.',
        ),
      },
      {
        grade: 'D',
        label: 'unresolved',
        text: bi(
          'Dimensions, surround material and exact colours remain unresolved.',
          'Restano da verificare dimensioni, materiale delle cornici e colori esatti.',
        ),
      },
    ],
    sources: [ghettoNuovoFootprint, ...ghettoNuovoPhotos],
  },
  {
    id: 'cannaregio-ghetto-nuovo-1997-west-range',
    edition: '1997',
    slot: 'section',
    match: {
      feature: 'ordinary-building',
      tier: 'wall',
      building: 'osm-22985720-c726e98f86a3f8f3',
      facade: 'ghetto-nuovo-west-apartments',
    },
    marker: 'ghetto-nuovo-frontage',
    title: bi(
      'Campo del Ghetto Nuovo · west-side apartments',
      'Campo del Ghetto Nuovo · abitazioni sul lato occidentale',
    ),
    blocks: [
      {
        grade: 'C',
        label: 'inferred',
        text: bi(
          'The AIMA mosaic shows the range on the west side of the campo. The index at the frontage returns frame 127160w, dated August 1996. The 2014 photos provide a modern comparison.',
          'Il mosaico AIMA mostra il corpo di fabbrica sul lato occidentale del campo. L’indice al centro del prospetto restituisce il fotogramma 127160w, datato agosto 1996. Le fotografie del 2014 servono da confronto moderno.',
        ),
      },
      {
        grade: 'D',
        label: 'unresolved',
        text: bi(
          'The openings, finishes and colours of the elevation on 17 September 1997 remain unresolved.',
          'Restano da verificare aperture, finiture e colori del prospetto al 17 settembre 1997.',
        ),
      },
    ],
    sources: [
      { title: aerial.title, url: aerial.url, rights: bi('Reference citation', 'Citazione della fonte') },
      ...ghettoNuovoPhotos,
    ],
  },
]
