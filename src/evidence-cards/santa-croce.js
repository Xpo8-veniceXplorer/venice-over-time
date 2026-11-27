import { bilingual as bi } from '../evidence-sources.js'
import { evidenceSources } from '../evidence-sources.js'
import { gradenigo1997 } from '../gradenigo-1997-evidence.js'
import { sanSimeonPlates, sanSimeonWalls } from '../san-simeon-1913-evidence.js'

const unresolvedLabel = { B: 'depicted', C: 'inferred', D: 'unresolved' }

/** @type {import('./index.js').EvidenceCard[]} */
export default [
  ...[...sanSimeonWalls].map(/** @returns {import('./index.js').EvidenceCard} */ ([building, { title, findings }]) => ({
    id: 'santa-croce-san-simeon-1913-' + building,
    edition: '1913',
    slot: 'appearance',
    match: { feature: 'ordinary-building', tier: 'wall', base: 0, range: 'within', building },
    marker: 'san-simeon-1913-evidence',
    heading: title,
    title: bi('October 1912 autochromes', 'Autocromie dell’ottobre 1912'),
    blocks: [{ findings: findings.map(finding => ({ ...finding, gradeLabel: unresolvedLabel[finding.grade] })), nested: true }],
    sources: sanSimeonPlates,
    sourcesHeading: true,
  })),
  {
    id: 'santa-croce-ponte-croce-c1729-chimney',
    edition: 'c1729',
    slot: 'section',
    match: {
      feature: 'ordinary-building',
      tier: 'wall',
      base: 0,
      range: 'within',
      building: 'osm-20804300-2f35176fd10fb478',
    },
    marker: 'ponte-croce-chimney-evidence',
    title: bi('Chimney by Ponte della Croce', 'Comignolo presso il ponte della Croce'),
    blocks: [
      {
        grade: 'B',
        label: 'depicted',
        text: bi(
          'Canaletto’s view, dated about 1726–27, shows a narrow chimney with a slightly wider cap above the low roofline near Ponte della Croce.',
          'La veduta di Canaletto, datata al 1726–27 circa, raffigura un comignolo stretto con una sommità un poco più larga sopra il tetto basso presso il ponte della Croce.',
        ),
      },
      {
        grade: 'C',
        label: 'inferred',
        text: bi(
          'The 1740 register records houses and shops at the east bridgehead on the San Simeone Piccolo side. Of the linked 1808 parcels, 12306 is the leading candidate and adjoining 12305 remains plausible.',
          'I Catastici del 1740 documentano case e botteghe all’imbocco orientale del ponte, sul lato di San Simeone Piccolo. Tra le particelle del 1808 collegate a queste voci, la 12306 è la candidata principale e l’adiacente 12305 resta plausibile.',
        ),
      },
      {
        grade: 'D',
        label: 'unresolved',
        text: bi(
          'In the local alignment, the two points picked at the canal mouth on Ughi’s map fall 27.15 m and 28.57 m from the corresponding 1808 cadastral points. The chimney’s roof, mounting point and dimensions remain unresolved.',
          'Nell’allineamento locale, i due punti scelti all’imbocco del rio sulla pianta di Ughi distano 27,15 m e 28,57 m dai rispettivi punti del catasto del 1808. Restano da accertare il tetto, il punto di appoggio e le dimensioni del comignolo.',
        ),
      },
    ],
    sources: [
      {
        title: bi(
          'Canaletto · Grand Canal looking west · Royal Collection RCIN 407267',
          'Canaletto · Canal Grande verso ovest · Royal Collection RCIN 407267',
        ),
        url: 'https://col.rct.uk/collection/407267/the-grand-canal-looking-west-with-the-scalzi-and-san-simeone-piccolo',
      },
      {
        title: bi(
          '1740 land register · Ponte della Croce entries',
          'Catastici del 1740 · voci del ponte della Croce',
        ),
        url: 'https://github.com/epfl-timemachine/venice-1740-landregister/blob/6a01d71595738e168c9290b490c4b1bb408067a7/1740_Catastici_2026-05-12.tsv',
        rights: evidenceSources['catastici-1740'].rights,
      },
      'cadastre-1808',
      'c1729',
    ],
  },
  {
    id: 'santa-croce-casa-zane-1846',
    edition: '1846',
    slot: 'section',
    match: {
      feature: 'ordinary-building',
      tier: 'wall',
      base: 0,
      range: 'within',
      building: 'osm-20223010-e6d950de06605680',
    },
    marker: 'casa-zane-1846-evidence',
    title: bi('Casa degli Zane · Santa Croce 2172', 'Casa degli Zane · Santa Croce 2172'),
    blocks: [
      {
        grade: 'B',
        label: 'depicted',
        text: bi(
          'In 1849–50 Ruskin described a row of Gothic arches on the Campo Santa Maria Mater Domini frontage. The c. 1851–53 daguerreotype and the 2002 and 2006 photographs show all four Gothic surrounds, the sill, four crosses and eight roundels above the heads.',
          'Nel 1849–50 Ruskin descrive una fila di archi gotici nel prospetto su Campo Santa Maria Mater Domini. Il dagherrotipo del 1851–53 circa e le fotografie del 2002 e del 2006 mostrano le quattro cornici della quadrifora, il davanzale, quattro croci e otto tondi sopra gli archi.',
        ),
      },
      {
        grade: 'C',
        label: 'inferred',
        text: bi(
          'The surrounds, sill and ornaments are inferred to have been present in 1846 based on the evidence from a few years later. The 1808 cadastre records a rental house and court at parcel 10839 along the same frontage.',
          'La presenza delle cornici, del davanzale e degli ornamenti nel 1846 è inferita dalla loro documentazione di pochi anni successiva. Il catasto del 1808 registra una casa e corte d’affitto alla particella 10839 sullo stesso fronte.',
        ),
      },
      {
        grade: 'D',
        label: 'placeholder',
        text: bi(
          'The group’s placement remains unresolved between the two model segments that meet near 2172 and 2173. The model shows schematic massing. The 1846 glazing, doorway, exact finish, hue, stone type and relief depth remain unverified.',
          'La posizione della quadrifora resta incerta tra i due segmenti che si raccordano vicino ai civici 2172 e 2173. Il modello mostra un volume indicativo. Nel 1846 restano da verificare vetrate, porta, finitura, colore, tipo di pietra e profondità del rilievo.',
        ),
      },
    ],
    sources: [
      {
        title: bi('John Ruskin · House Book 2, p. 25', 'John Ruskin · House Book 2, p. 25'),
        url: 'https://www.lancaster.ac.uk/fass/ruskin/eSoV/transcripts/h2/h2p25t.html',
        rights: bi('Lancaster University transcription', 'Trascrizione della Lancaster University'),
      },
      {
        title: bi('Casa degli Zane · Daguerreotype, c. 1851–53', 'Casa degli Zane · Dagherrotipo, 1851–53 circa'),
        url: 'https://commons.wikimedia.org/wiki/File:Daguerreotype-venice.jpg',
        rights: bi(
          'Wikimedia Commons reproduction · public domain',
          'Riproduzione su Wikimedia Commons · pubblico dominio',
        ),
      },
      {
        title: bi(
          'House No. 70 · Identification and repeat photographs',
          'Casa n. 70 · Identificazione e fotografie di confronto',
        ),
        url: 'https://www.lancaster.ac.uk/fass/ruskin/eSoV/notes/h2no70.html',
        rights: bi(
          'Lancaster University · 2002 and 2006 photographs',
          'Lancaster University · fotografie del 2002 e del 2006',
        ),
      },
      {
        title: bi('1808 cadastre · Parcel 10839', 'Catasto del 1808 · Particella 10839'),
        url: 'https://doi.org/10.5281/zenodo.16761169',
        rights: bi('EPFL digital edition · CC BY 4.0', 'Edizione digitale EPFL · CC BY 4.0'),
      },
    ],
  },
  {
    id: 'santa-croce-1997-later-photograph-osm-20223010-fe01fa54505a6669',
    edition: '1997',
    slot: 'section',
    match: {
      feature: 'ordinary-building',
      tier: 'wall',
      base: 0,
      range: 'within',
      building: 'osm-20223010-fe01fa54505a6669',
    },
    marker: 'santa-croce-frontage-evidence',
    title: bi('Later photograph · 21 September 2006', 'Fotografia successiva · 21 settembre 2006'),
    blocks: [
      {
        grade: 'B',
        label: 'depicted',
        text: bi(
          'Visible upper-floor openings above the Capitan Uncino awning on Campo San Giacomo dall’Orio (Santa Croce 1501) are rectangular.',
          'Le aperture visibili ai piani superiori, sopra la tenda del Capitan Uncino sul campo San Giacomo dall’Orio (Santa Croce 1501), sono rettangolari.',
        ),
      },
      {
        text: bi(
          'The frontage appearance on 17 September 1997 remains unverified (grade D).',
          'L’aspetto del prospetto al 17 settembre 1997 resta da verificare (grado D).',
        ),
      },
    ],
    sources: [
      {
        title: bi('Manfred Heyde · Campo San Giacomo dall’Orio', 'Manfred Heyde · Campo San Giacomo dall’Orio'),
        url: 'https://commons.wikimedia.org/wiki/File:Venice_Campo_S._Giacomo_dell_Orio.jpg',
        rights: bi('Wikimedia Commons · CC BY-SA 4.0', 'Wikimedia Commons · CC BY-SA 4.0'),
      },
    ],
  },
  {
    id: 'santa-croce-1997-later-photograph-osm-20804300-8ce3c9e69bebc9af',
    edition: '1997',
    slot: 'section',
    match: {
      feature: 'ordinary-building',
      tier: 'wall',
      base: 0,
      range: 'within',
      building: 'osm-20804300-8ce3c9e69bebc9af',
    },
    marker: 'santa-croce-frontage-evidence',
    title: bi('Later photograph · 13 August 2007', 'Fotografia successiva · 13 agosto 2007'),
    blocks: [
      {
        grade: 'B',
        label: 'depicted',
        text: bi(
          'The visible part of the Rio Novo frontage south of Sotoportego de Cà Bernardo shows rectangular upper-floor openings above the wooden bridge at Tre Ponti.',
          'Nel tratto visibile del prospetto sul rio Novo, a sud del sotoportego de Cà Bernardo, si vedono aperture rettangolari ai piani superiori, sopra il ponte di legno dei Tre Ponti.',
        ),
      },
      {
        text: bi(
          'The frontage appearance on 17 September 1997 remains unverified (grade D).',
          'L’aspetto del prospetto al 17 settembre 1997 resta da verificare (grado D).',
        ),
      },
    ],
    sources: [
      {
        title: bi('Michael Paraskevas · Rio Novo at Tre Ponti', 'Michael Paraskevas · Rio Novo ai Tre Ponti'),
        url: 'https://commons.wikimedia.org/wiki/File:Hotel_Arlecchino_Venezia_-_Rio_Nuovo_-_panoramio.jpg',
        rights: bi('Panoramio / Wikimedia Commons · CC BY-SA 3.0', 'Panoramio / Wikimedia Commons · CC BY-SA 3.0'),
      },
    ],
  },
  {
    id: 'santa-croce-gradenigo-1997-garden-front',
    edition: gradenigo1997.edition,
    slot: 'section',
    match: {
      feature: 'ordinary-building',
      tier: 'wall',
      base: 0,
      range: 'within',
      building: gradenigo1997.wallId,
      flag: 'gradenigoFrontage',
    },
    marker: 'gradenigo-frontage-evidence',
    title: bi('Palazzo Gradenigo · garden façade', 'Palazzo Gradenigo · facciata sul giardino'),
    blocks: [
      {
        grade: 'B',
        label: 'depicted',
        text: bi(
          'The September 1988 slide and the 14 August 2012 photograph show the same two round-headed openings with pale surrounds and balustrades below two rows of rectangular windows.',
          'La diapositiva del settembre 1988 e la fotografia del 14 agosto 2012 mostrano le stesse due aperture a tutto sesto con cornici chiare e balaustre, sormontate da due file di finestre rettangolari.',
        ),
      },
      {
        grade: 'C',
        label: 'inferred',
        text: bi(
          'The matching openings and trim on either side of 17 September 1997 support continuity of this part of the façade. The model fits their proportions to the schematic atlas wall.',
          'La corrispondenza di aperture e cornici nelle due riprese, prima e dopo il 17 settembre 1997, fa ritenere che questa porzione della facciata si sia conservata. Il modello ne adatta le proporzioni al muro schematico dell’atlante.',
        ),
      },
      {
        grade: 'D',
        label: 'unresolved',
        text: bi(
          'Exact opening dimensions, wall finish and colour, eaves height and roof geometry remain unverified for 1997.',
          'Per il 1997 restano da verificare le dimensioni esatte delle aperture, la finitura e il colore del muro, la quota di gronda e la geometria della copertura.',
        ),
      },
    ],
    sources: [
      {
        title: bi(
          'Françoise Astorg Bollack and Tom Killian · September 1988 · slide 002995',
          'Françoise Astorg Bollack e Tom Killian · settembre 1988 · diapositiva 002995',
        ),
        url: 'https://archive.org/details/bollack-killian-slides-002995',
        rights: bi('Bollack and Killian Collection · CC BY 4.0', 'Collezione Bollack e Killian · CC BY 4.0'),
      },
      {
        title: bi('Abxbay · Palazzo Gradenigo · 14 August 2012', 'Abxbay · Palazzo Gradenigo · 14 agosto 2012'),
        url: 'https://commons.wikimedia.org/wiki/File:Pal_gradenigo_rio_marin_venice.JPG',
        rights: bi('Wikimedia Commons · CC BY-SA 3.0', 'Wikimedia Commons · CC BY-SA 3.0'),
      },
    ],
  },
  {
    id: 'santa-croce-campo-1501',
    edition: 'today',
    slot: 'section',
    match: {
      feature: 'ordinary-building',
      tier: 'wall',
      building: 'osm-20223010-fe01fa54505a6669',
      facade: 'santa-croce-campo-1501',
    },
    marker: 'santa-croce-campo-1501',
    open: true,
    title: bi('Santa Croce 1501 · Campo San Giacomo dall’Orio', 'Santa Croce 1501 · Campo San Giacomo dall’Orio'),
    blocks: [
      {
        grade: 'B',
        label: 'depicted',
        text: bi(
          'Manfred Heyde’s photograph of 21 September 2006 shows a yellow-ochre, plaster-like finish on the house above the Capitan Uncino awning. The upper openings are rectangular, with dark green shutters and pale stone-like trim. Two taller openings are visible immediately above the awning.',
          'La fotografia di Manfred Heyde del 21 settembre 2006 mostra una finitura giallo ocra, dall’aspetto di intonaco, sulla casa sopra la tenda del Capitan Uncino. Le aperture superiori sono rettangolari, con imposte verde scuro e finiture chiare dall’aspetto lapideo. Subito sopra la tenda si vedono due aperture più alte.',
        ),
      },
      {
        grade: 'C',
        label: 'inferred',
        text: bi(
          'The mapped entrance and parcel corners identify the same campo face in the current atlas. Today uses the 2006 window pattern as a continuity inference, with approximate proportions and colours fitted to the atlas wall. The present condition of the finish is unverified.',
          'L’ingresso cartografato e gli angoli della sagoma individuano lo stesso fronte sul campo nell’atlante odierno. La veduta odierna ripropone lo schema delle finestre del 2006 come ipotesi di continuità, con proporzioni e colori indicativi adattati al muro dell’atlante. Lo stato attuale della finitura resta da verificare.',
        ),
      },
      {
        grade: 'D',
        label: 'unresolved',
        text: bi(
          'Trees partly obscure the upper storeys and the awning hides the door and shopfront. The exact dimensions, render composition, stone type, other faces and the attribution of roof fittings remain unresolved. The frontage appearance on 17 September 1997 also remains unresolved.',
          'Gli alberi nascondono parte dei piani superiori e la tenda copre la porta e la vetrina. Restano da verificare le dimensioni esatte, la composizione dell’intonaco, il tipo di pietra, gli altri prospetti e l’attribuzione degli elementi sul tetto. Anche l’aspetto del fronte al 17 settembre 1997 resta da verificare.',
        ),
      },
    ],
    sources: [
      {
        title: bi(
          'Manfred Heyde · Campo San Giacomo dall’Orio, 21 September 2006',
          'Manfred Heyde · Campo San Giacomo dall’Orio, 21 settembre 2006',
        ),
        url: 'https://commons.wikimedia.org/wiki/File:Venice_Campo_S._Giacomo_dell_Orio.jpg',
        rights: bi('Wikimedia Commons · CC BY-SA 4.0', 'Wikimedia Commons · CC BY-SA 4.0'),
      },
      {
        title: bi('OpenStreetMap · building outline', 'OpenStreetMap · sagoma dell’edificio'),
        url: 'https://www.openstreetmap.org/way/331813870/history/2',
        rights: bi('ODbL 1.0', 'ODbL 1.0'),
      },
      {
        title: bi(
          'OpenStreetMap · entrance at Santa Croce 1501',
          'OpenStreetMap · ingresso al civico 1501 di Santa Croce',
        ),
        url: 'https://www.openstreetmap.org/node/762194307/history/5',
        rights: bi('ODbL 1.0', 'ODbL 1.0'),
      },
    ],
  },
  {
    id: 'santa-croce-chioverete-1997-southeast-front',
    edition: '1997',
    slot: 'section',
    match: { feature: 'ordinary-building', tier: 'wall', building: 'osm-18047380-aa91d5a16d30a405' },
    marker: 'chioverete-frontage-evidence',
    title: bi('Later photograph · 21 April 2009', 'Fotografia successiva · 21 aprile 2009'),
    blocks: [
      {
        grade: 'B',
        label: 'depicted',
        text: bi(
          'The visible part of the southeast frontage on Ramo de le Chioverete, in the left foreground, shows rectangular lower windows, arched openings above and a projecting balustraded balcony.',
          'Nel tratto visibile del prospetto sud-est sul Ramo de le Chioverete, in primo piano a sinistra, si vedono finestre rettangolari ai livelli inferiori, aperture ad arco più in alto e un balcone aggettante con balaustra.',
        ),
      },
      {
        text: bi(
          'The frontage appearance on 17 September 1997 remains unverified (grade D).',
          'L’aspetto del prospetto al 17 settembre 1997 resta da verificare (grado D).',
        ),
      },
    ],
    sources: [
      {
        title: bi('Lothar John · Ramo de le Chioverete', 'Lothar John · Ramo de le Chioverete'),
        url: 'https://commons.wikimedia.org/wiki/File:Santa_Croce,_30100_Venezia,_Italy_-_panoramio_(52).jpg',
        rights: bi('Panoramio / Wikimedia Commons · CC BY-SA 3.0', 'Panoramio / Wikimedia Commons · CC BY-SA 3.0'),
      },
    ],
  },
  {
    id: 'santa-croce-tobacco-c1863-rio-front',
    edition: 'c1863',
    slot: 'trace',
    match: { trace: 'santa-croce-rio-sant-andrea-west-c1863' },
    marker: 'historical-note',
    title: bi('Tobacco works · canal frontage', 'Manifattura dei tabacchi · fronte sul rio'),
    blocks: [
      {
        paragraphs: bi(
          'The north wing of the tobacco works faced the canal from the south bank of the western reach, west of the bend below Campo Sant’Andrea. Austrian cadastral sheet IV (1838–1846 series) identifies lot 64 and shows a long straight edge, a setback and a short western projection. The wing corresponds to building way/17412 in EPFL’s 1808 parcel 12507. The straight edge and western projection align with Ettling’s works-side bank at map scale. Ettling labels the factory in the western court and the Royal Wax Work in a separate court nearer the bend. The 1846 and c. 1886 plans corroborate the built frontage at map scale. Ettling’s survey date is unknown. The exact c. 1863 wall line, offset from the bank, dimensions, setback and end returns remain open, along with wall height, openings, materials, finishes, eaves and roof form and covering.',
          'Il corpo settentrionale della manifattura si affacciava sulla sponda sud del tratto occidentale del rio, a ovest della curva sotto Campo Sant’Andrea. Il foglio IV del catasto austriaco (serie 1838–1846) identifica la particella 64 e mostra un lungo tratto rettilineo, un arretramento e una breve sporgenza a ovest. Il corpo corrisponde all’edificio way/17412 della particella 12507 del catasto EPFL del 1808. Il tratto rettilineo e la sporgenza occidentale si allineano alla sponda della manifattura nella pianta di Ettling, alla scala della carta. Ettling indica la fabbrica nella corte occidentale e la fabbrica della cera in una corte distinta verso la curva. Le piante del 1846 e del 1886 circa confermano la presenza del fronte edificato alla scala cartografica. La data del rilievo di Ettling è ignota. Per il 1863 circa restano da verificare la linea esatta del muro, la distanza dalla sponda, le dimensioni, l’arretramento e i risvolti alle estremità, oltre ad altezza, aperture, materiali, finiture, gronde, forma e manto della copertura.',
        ),
      },
    ],
    sources: [
      {
        title: bi(
          'Archivio di Stato di Venezia · Santa Croce IV, lot 64 (ASVE_MA_003264)',
          'Archivio di Stato di Venezia · Santa Croce IV, particella 64 (ASVE_MA_003264)',
        ),
        url: 'https://asvenezia.jarvis.memooria.org/images/iiif/db/aef7f1bc-3704-4a4b-a896-eb760b899778/7550,4625,2400,2250/1100,/0/default.jpg',
        rights: bi(
          'Plan comparison. Permission to republish the archival image remains open.',
          'Confronto in pianta. Resta da verificare l’autorizzazione a ripubblicare l’immagine d’archivio.',
        ),
      },
      {
        title: bi(
          'Theodor Ettling · Santa Croce detail, c. 1863 (Boston Public Library)',
          'Theodor Ettling · dettaglio di Santa Croce, 1863 circa (Boston Public Library)',
        ),
        url: 'https://iiif.digitalcommonwealth.org/iiif/2/commonwealth:0g359h94w/1060,1640,920,940/920,/0/default.jpg',
        rights: bi(
          'No known copyright or use restrictions per the BPL catalogue.',
          'Il catalogo BPL non indica restrizioni note sul diritto d’autore o sul riutilizzo.',
        ),
      },
    ],
  },
  {
    id: 'santa-croce-san-zan-degola-1500-woodcut',
    edition: '1500',
    slot: 'trace',
    match: { trace: 'santa-croce-san-zan-degola-core-1500' },
    marker: 'historical-note',
    title: bi('San Zan Degolà in the 1500 woodcut', 'San Zan Degolà nella xilografia del 1500'),
    blocks: [
      {
        paragraphs: bi(
          'The inscription and tall campanile beside the crossing, east of the rio, identify San Giovanni Decollato in the print (B, depicted). The tower’s exact base and dimensions remain unknown. The nearby wall runs roughly parallel to the south edge of the flat outline inferred from four 1808 cadastral vertices. Its apparent western turn and the point where a roof hides it to the east miss the corresponding corners. The wall, its openings and the nearby pitched roofs remain unassigned to the church.',
          'L’iscrizione e l’alto campanile, presso l’attraversamento sulla riva orientale del rio, identificano San Giovanni Decollato nella stampa (B, raffigurato). Restano incerti la posizione esatta della base e le dimensioni del campanile. Il muro vicino corre quasi parallelo al lato sud della sagoma in pianta inferita da quattro vertici catastali del 1808. L’apparente svolta a ovest e il punto in cui un tetto nasconde il muro a est non coincidono con i vertici corrispondenti. L’attribuzione alla chiesa del muro, delle sue aperture e dei tetti a falde vicini resta incerta.',
        ),
      },
    ],
    sources: ['1500'],
  },
]
