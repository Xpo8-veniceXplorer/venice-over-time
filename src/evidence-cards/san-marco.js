import { bilingual as bi } from '../evidence-sources.js'
import { alaNapoleonicaId } from '../ala-napoleonica-1913.js'
import { alaNapoleonica1886Id } from '../ala-napoleonica-c1886.js'
import { rialtoTodayPhotos } from '../rialto-comparison-views.js'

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
      ...rialtoTodayPhotos,
      {
        title: bi('Residential footprint 450089509', 'Sagoma residenziale 450089509'),
        url: 'https://www.openstreetmap.org/way/450089509',
        rights: bi('OpenStreetMap contributors · ODbL', 'Contributori OpenStreetMap · ODbL'),
      },
    ],
  },
  {
    id: 'san-giorgio-1997-campanile',
    // Today carries the same model forward.
    edition: ['1997', 'today'],
    slot: 'intro',
    match: { heightSource: 'san-giorgio-1970-local-model' },
    text: bi(
      'Two sheets from Silvio Mazzoleni’s 1970 survey put the roof seat around 56–57 m and the cladding apex around 69–70.5 m above the respective drawn church grades. The reading envelopes are 54–59 m for the seat and 66–73 m for the apex. The two readings give a rise of 13.3–13.5 m within a 12–15 m envelope. The model uses a 13.3 m rise and an approximate local zero transferred from the drawn church grade. The tower threshold, vertical offset and tie to ZMPS remain unknown. Bon’s August 1997 photograph shows green cladding, a pale open belfry, a balustrade and the summit angel. Exact hues and member dimensions remain unverified. The model omits the replacement bronze, collar and mount because their dimensions are unverified. Today carries the same model forward; no later survey of the tower is used.',
      'Due tavole del rilievo di Silvio Mazzoleni del 1970 collocano l’imposta della copertura a circa 56–57 m e la punta del rivestimento a circa 69–70,5 m sopra i rispettivi piani di campagna disegnati per la chiesa. Gli intervalli di lettura sono 54–59 m per l’imposta e 66–73 m per la punta. Le due letture danno un rialzo di 13,3–13,5 m entro un intervallo di 12–15 m. Il modello usa un rialzo di 13,3 m e uno zero locale ricavato in modo approssimativo dal piano di campagna disegnato per la chiesa. Restano ignoti la quota della soglia del campanile, lo scarto altimetrico e il raccordo allo ZMPS. La fotografia di Bon dell’agosto 1997 mostra il rivestimento verde, la cella campanaria chiara e aperta, la balaustra e l’angelo sommitale. Le tinte esatte e le dimensioni degli elementi restano da verificare. Il modello omette la copia in bronzo, il collare e il supporto perché le loro dimensioni non sono verificate. Oggi riprende lo stesso modello; non si usa un rilievo più recente del campanile.',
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
    // The tower completed in 1791 stands from 1846. The bake draws the 1970 model there (research/notes/city/period-city.md).
    id: 'san-giorgio-1846-1913-campanile',
    edition: ['1846', 'c1863', 'c1886', '1913'],
    slot: 'intro',
    match: { heightSource: 'san-giorgio-1970-local-model' },
    text: bi(
      'The present campanile was completed on 24 December 1791 to Benedetto Buratti’s design, after the earlier tower fell in 1774 (Levi 1890), so it stands in this edition. The model carries back Silvio Mazzoleni’s 1970 survey of the same tower, as drawn in 1997 and Today. Two sheets put the roof seat around 56–57 m and the cladding apex around 69–70.5 m above the respective drawn church grades. The reading envelopes are 54–59 m for the seat and 66–73 m for the apex. The model uses a 13.3 m rise and an approximate local zero transferred from the drawn church grade. The tower threshold, vertical offset and tie to ZMPS remain unknown. In 1890 Levi gave the tower’s height as about 63 m without naming the measurement endpoints, and wrote that it was somewhat altered during the nineteenth century without saying how. The model apex is 68.8 m, 5.8 m above Levi’s figure, and the available evidence does not date the shape of the 1970 cap to this edition. The historical height and roof are both grade D. The colours and belfry details are those of the 1997 model; nothing dates them to this edition, so the appearance stays D.',
      'Il campanile attuale fu ultimato il 24 dicembre 1791 su disegno di Benedetto Buratti, dopo il crollo della torre precedente nel 1774 (Levi 1890), ed è quindi presente in questa edizione. Il modello riporta indietro il rilievo di Silvio Mazzoleni del 1970 dello stesso campanile, come nel 1997 e oggi. Due tavole collocano l’imposta della copertura a circa 56–57 m e la punta del rivestimento a circa 69–70,5 m sopra i rispettivi piani di campagna disegnati per la chiesa. Gli intervalli di lettura sono 54–59 m per l’imposta e 66–73 m per la punta. Il modello usa un rialzo di 13,3 m e uno zero locale ricavato in modo approssimativo dal piano di campagna disegnato per la chiesa. Restano ignoti la quota della soglia del campanile, lo scarto altimetrico e il raccordo allo ZMPS. Nel 1890 Levi indicò per il campanile un’altezza di circa 63 m senza specificare i punti di riferimento della misura, e scrisse che nel corso dell’Ottocento subì qualche modifica, senza precisarla. La punta del modello è a 68,8 m, 5,8 m sopra la misura di Levi, e le fonti disponibili non datano la forma della cuspide rilevata nel 1970 a questa edizione. L’altezza e la copertura storiche hanno entrambe grado D. Tinte e dettagli della cella campanaria sono quelli del modello del 1997; nulla li data a questa edizione, perciò l’aspetto resta D.',
    ),
    // The model reads sheets R0000084 and R0000083 (scripts/city-geography.py).
    sources: [
      'san-giorgio-levi-1890',
      {
        title: bi('Silvio Mazzoleni · 1970, R0000084', 'Silvio Mazzoleni · 1970, R0000084'),
        url: 'https://mediateca.palladiomuseum.org/palladio/immagine.php?id=8550',
      },
      'san-giorgio-mazzoleni-transverse',
    ],
    tileRoofGrade: true,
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
