import { bilingual as bi } from '../evidence-sources.js'
import { alaNapoleonicaId } from '../ala-napoleonica-1913.js'
import { alaNapoleonica1886Id } from '../ala-napoleonica-c1886.js'

/** @type {import('./index.js').EvidenceCard[]} */
export default [
  {
    id: 'rialto-today-bridge-facing-house',
    edition: 'today',
    slot: 'appearance',
    match: {
      feature: 'ordinary-building',
      tier: 'wall',
      base: 0,
      height: 20.62,
      range: 'exact',
      building: 'ctrn-2847779-7af0516f14ca3c0f',
      facade: 'rialto-today-bridge-facing-house',
    },
    marker: 'rialto-today-frontage',
    title: bi('House beside Rialto Bridge', 'Casa presso il ponte di Rialto'),
    blocks: [
      {
        findings: [
          {
            label: bi('Visible elevation', 'Prospetto visibile'),
            grade: 'B',
            gradeLabel: 'depicted',
            note: bi(
              'On 5 April 2024 the short bridge-facing elevation shows two high rectangular windows, two arched windows with dark shutters and pale guards, and a pale cornice on a cream wall. The crown of a lower arch is visible beneath the left guard, just above the bridge coping.',
              'Il 5 aprile 2024 il prospetto corto rivolto verso il ponte mostra due finestre rettangolari alte sulla parete, due finestre ad arco con imposte scure e parapetti chiari, e una cornice chiara di gronda su fondo crema. Sotto il parapetto sinistro si vede la sommità di un altro arco, appena sopra la copertina del ponte.',
            ),
          },
          {
            label: bi('Placement and rendering', 'Corrispondenza e resa'),
            grade: 'C',
            gradeLabel: 'inferred',
            note: bi(
              'The fenced terrace and small roofed enclosure visible on 11 December help identify the building. The April view guides the relative proportions on the northwest edge of CTRN unit 2847779. The tones are illustrative.',
              'La terrazza recintata e il piccolo volume coperto visibili l’11 dicembre aiutano a riconoscere l’edificio. La foto di aprile guida le proporzioni relative sul lato nord-ovest dell’unità CTRN 2847779. Le tinte sono indicative.',
            ),
          },
          {
            label: bi('Evidence limits', 'Limiti del riscontro'),
            grade: 'D',
            gradeLabel: 'unresolved',
            note: bi(
              'The bridge hides the rest of the lower arch and much of the wall below, represented as a plain surface. The uses of individual floors, measured dimensions, materials and exact colours remain unknown.',
              'Il ponte nasconde il resto dell’arco inferiore e gran parte della parete sottostante, resa come superficie priva di dettagli. Restano da verificare gli usi dei singoli piani, le misure reali, i materiali e i colori esatti.',
            ),
          },
        ],
      },
    ],
    sources: [
      {
        title: bi('Rialto from the north · 5 April 2024', 'Rialto da nord · 5 aprile 2024'),
        url: 'https://commons.wikimedia.org/wiki/File:Pont_du_Rialto_vu_depuis_le_grand_canal.jpg',
        rights: bi('Alex Sirac · CC BY 4.0', 'Alex Sirac · CC BY 4.0'),
      },
      {
        title: bi('Rialto from the southwest · 11 December 2024', 'Rialto da sud-ovest · 11 dicembre 2024'),
        url: 'https://commons.wikimedia.org/wiki/File:Ponte_di_Rialto_Venice_1.jpg',
        rights: bi('kallerna · CC BY-SA 4.0', 'kallerna · CC BY-SA 4.0'),
      },
      {
        title: bi('Residential footprint 450089509', 'Sagoma residenziale 450089509'),
        url: 'https://www.openstreetmap.org/way/450089509',
        rights: bi('OpenStreetMap contributors · ODbL', 'Contributori OpenStreetMap · ODbL'),
      },
    ],
  },
  {
    id: 'san-giorgio-1997-campanile',
    edition: '1997',
    slot: 'intro',
    match: { heightSource: 'san-giorgio-1970-local-model' },
    text: bi(
      'Two sheets from Silvio Mazzoleni’s 1970 survey put the roof seat around 56–57 m and the cladding apex around 69–70.5 m above the respective drawn church grades. The reading envelopes are 54–59 m for the seat and 66–73 m for the apex. The two readings give a rise of 13.3–13.5 m within a 12–15 m envelope. The model uses a 13.3 m rise and an approximate local zero transferred from the drawn church grade. The tower threshold, vertical offset and tie to ZMPS remain unknown. Bon’s August 1997 photograph shows green cladding, a pale open belfry, a balustrade and the summit angel. Exact hues and member dimensions remain unverified. The model omits the replacement bronze, collar and mount because their dimensions are unverified.',
      'Due tavole del rilievo di Silvio Mazzoleni del 1970 collocano l’imposta della copertura a circa 56–57 m e la punta del rivestimento a circa 69–70,5 m sopra i rispettivi piani di campagna disegnati per la chiesa. Gli intervalli di lettura sono 54–59 m per l’imposta e 66–73 m per la punta. Le due letture danno un rialzo di 13,3–13,5 m entro un intervallo di 12–15 m. Il modello usa un rialzo di 13,3 m e uno zero locale ricavato in modo approssimativo dal piano di campagna disegnato per la chiesa. Restano ignoti la quota della soglia del campanile, lo scarto altimetrico e il raccordo allo ZMPS. La fotografia di Bon dell’agosto 1997 mostra il rivestimento verde, la cella campanaria chiara e aperta, la balaustra e l’angelo sommitale. Le tinte esatte e le dimensioni degli elementi restano da verificare. Il modello omette la copia in bronzo, il collare e il supporto perché le loro dimensioni non sono verificate.',
    ),
    sources: [
      {
        title: bi('Bon · San Giorgio Maggiore, August 1997', 'Bon · San Giorgio Maggiore, agosto 1997'),
        url: 'https://commons.wikimedia.org/wiki/File:Venice_(178278658).jpg',
        rights: bi('CC BY 2.0', 'CC BY 2.0'),
      },
    ],
    tileRoofGrade: true,
  },
  {
    id: 'san-giorgio-1913-campanile',
    edition: '1913',
    slot: 'record',
    match: { sample: ['osm-3978244592-6130e9187370a4aa', 'osm-7772233822-b93d68e722cba9d2'] },
    marker: 'historical-note',
    title: bi(
      'Campanile · reported height and visible crown',
      'Campanile · altezza riportata e coronamento visibile',
    ),
    blocks: [
      {
        paragraphs: bi(
          'Cesare Augusto Levi reported the rebuilt campanile as about 63 m high in 1890. The measurement endpoints are unspecified. Its absolute height in 1913 remains unverified (grade D). The period photographs show the visible tower crown above the separate crossing lantern; they do not establish a common height datum.',
          'Nel 1890 Cesare Augusto Levi indicò per il campanile ricostruito un’altezza di circa 63 m. I punti di riferimento della misura non sono specificati. L’altezza assoluta nel 1913 resta da verificare (grado D). Le fotografie d’epoca mostrano il coronamento visibile del campanile sopra la distinta lanterna della crociera; non stabiliscono un riferimento altimetrico comune.',
        ),
      },
    ],
    sources: [
      {
        title: bi('Cesare Augusto Levi · I campanili di Venezia (1890), §67, p. 42', 'Cesare Augusto Levi · I campanili di Venezia (1890), §67, p. 42'),
        url: 'https://archive.org/download/icampanilidivene00levi/page/n43',
      },
    ],
  },
  {
    id: 'san-marco-ala-napoleonica-c1886-place',
    edition: 'c1886',
    slot: 'place',
    match: { place: 'piazza-san-marco' },
    feature: alaNapoleonica1886Id,
  },
  {
    id: 'san-marco-ala-napoleonica-1913-place',
    edition: '1913',
    slot: 'place',
    match: { place: 'piazza-san-marco' },
    feature: alaNapoleonicaId,
  },
]
