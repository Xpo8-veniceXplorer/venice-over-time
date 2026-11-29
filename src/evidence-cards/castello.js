import { bilingual as bi } from '../evidence-sources.js'
import { paradisoHouse, paradisoSources } from '../paradiso-house.js'
import { sanLorenzo1500 } from '../san-lorenzo-evidence.js'

/** @type {import('./index.js').EvidenceCard[]} */
export default [
  {
    id: 'castello-rio-pieta-arched-frontage-1913',
    edition: '1913',
    slot: 'card',
    match: { feature: 'castello-rio-pieta-arched-frontage-1913' },
    title: bi('Arched house front on the Rio della Pietà', 'Prospetto con finestre ad arco sul Rio della Pietà'),
    recordId: 'castello-rio-pieta-arched-frontage-1913 / osm-19269730-9eeceed61e81c698',
    blocks: [
      {
        grade: 'B',
        label: 'depicted',
        text: bi(
          'Auguste Léon’s October 1912 autochrome shows a warm-toned canal front with two rows of round-arched bays, a projecting balcony and narrow openings near the water. The 1913 scene shows the visible canal-facing portion.',
          'L’autocromia di Auguste Léon dell’ottobre 1912 mostra un fronte sul rio dai toni caldi, con due ordini di aperture ad arco a tutto sesto, un balcone sporgente e aperture strette vicino all’acqua. La scena del 1913 mostra il tratto visibile del prospetto sul rio.',
        ),
      },
      {
        grade: 'C',
        label: 'inferred',
        text: bi(
          'The view looks north toward Ponte de Sant’Antonin, with its bell tower to the right. Later photographs and the modern bank place this front approximately on a 16 m stretch of a larger mapped block.',
          'La veduta guarda a nord verso il ponte de Sant’Antonin, con il campanile sulla destra. Le fotografie successive e la sponda attuale consentono di collocare il prospetto su un tratto di circa 16 m di un isolato cartografato più esteso.',
        ),
      },
      {
        grade: 'D',
        label: 'placeholder',
        text: bi(
          'The scene compresses the visible openings into a schematic 5 m wall. Exact heights, opening dimensions, finishes, roof form and the remaining faces are unresolved. The October 1912 appearance is carried forward approximately to 1913.',
          'Nella scena le aperture visibili sono adattate a un muro schematico di 5 m. Restano da verificare le altezze esatte, le dimensioni delle aperture, le finiture, la forma del tetto e gli altri prospetti. L’aspetto dell’ottobre 1912 è riproposto in via indicativa per il 1913.',
        ),
      },
    ],
    sources: [
      {
        title: bi(
          'Auguste Léon · October 1912 · A 4 015 (IF56342)',
          'Auguste Léon · ottobre 1912 · A 4 015 (IF56342)',
        ),
        url: 'https://collections.albert-kahn.hauts-de-seine.fr/document/rio-della-pieta-et-campanile-sant-antonin/617a7a43cf8b8968b337e725',
        rights: bi('Archives de la Planète · Musée départemental Albert-Kahn · CC0', 'Archives de la Planète · Musée départemental Albert-Kahn · CC0'),
      },
      {
        title: bi('Abxbay · Canal frontage and bell tower, 2021', 'Abxbay · Prospetto sul rio e campanile, 2021'),
        url: 'https://commons.wikimedia.org/wiki/File:Rio_pieta_chiesa_sant_antonin.jpg',
        rights: bi('Abxbay · CC BY-SA 4.0', 'Abxbay · CC BY-SA 4.0'),
      },
      {
        title: bi('Modern building outline and bank', 'Sagoma dell’isolato e sponda attuali'),
        url: 'https://www.openstreetmap.org/way/138803935',
        rights: bi('OpenStreetMap contributors · ODbL', 'Contributori di OpenStreetMap · ODbL'),
      },
    ],
  },
  {
    id: sanLorenzo1500.id,
    edition: sanLorenzo1500.edition,
    slot: 'card',
    match: { feature: sanLorenzo1500.id },
    title: sanLorenzo1500.title,
    recordId: sanLorenzo1500.id,
    blocks: [{ findings: sanLorenzo1500.findings }],
    sources: sanLorenzo1500.sources,
  },
  {
    id: 'castello-5136-ruskin-1846',
    edition: '1846',
    slot: 'card',
    match: {
      feature: 'ordinary-building',
      tier: 'wall',
      building: 'osm-20223010-0028a9aabbad89c6',
      facade: 'castello-5136-ruskin-1846',
    },
    title: bi('Castello 5136 · Palazzo Donà-Ottoboni', 'Castello 5136 · Palazzo Donà-Ottoboni'),
    recordId: 'osm-20223010-0028a9aabbad89c6 / castello-5136-ruskin-1846',
    blocks: [
      {
        grade: 'C',
        label: 'inferred',
        text: bi(
          'The relief infers that two pointed arch profiles, the visible fragment of a third and two shafts already survived in 1846. They occupy the western 7.6 m of the south wall on Calle Larga San Lorenzo. Their elevations, dimensions and tone are schematic. The atlas represents the wall as a solid mass at the 12.4 m that the pipeline estimates for the 1808 parcel beneath it.',
          'Il rilievo ipotizza che nel 1846 si conservassero già due profili di archi a sesto acuto, il frammento visibile di un terzo e due fusti di colonna. Occupano i 7,6 m occidentali del muro sud su Calle Larga San Lorenzo. Quote, dimensioni e tonalità sono schematiche. L’atlante rappresenta il muro come un volume pieno, alto 12,4 m secondo la stima della pipeline per la particella del 1808 sottostante.',
        ),
      },
      {
        grade: 'B',
        label: 'depicted',
        text: bi(
          'Ruskin’s House Book 2 (1849–50) records three surviving arches, a fourth trace, brick blocking, circles with beasts and a foliate band. The 2002 and 2006 photographs show two complete heads, part of the third and two shafts at civic number 5136. The 1808 cadastre and the Austrian survey locate the built corner.',
          'Nel taccuino House Book 2 (1849–50) Ruskin annota tre archi superstiti, la traccia di un quarto, la tamponatura in mattoni, tondi con animali e una fascia a foglie. Le fotografie del 2002 e del 2006 mostrano due archi completi, parte del terzo e due fusti al civico 5136. Il catasto del 1808 e il rilievo austriaco localizzano l’edificio d’angolo.',
        ),
      },
      {
        grade: 'D',
        label: 'placeholder',
        text: bi(
          'The 1846 state of the brick blocking and the exposure and exact positions of the circles and foliate band are unresolved. The model omits these details. Stone type, wall finish, historical height and roof form also remain unresolved.',
          'Restano da accertare lo stato della tamponatura in mattoni nel 1846, la visibilità e la posizione esatta dei tondi e della fascia a foglie. Il modello omette questi dettagli. Restano da accertare anche il tipo di pietra, la finitura del muro, l’altezza storica e la forma del tetto.',
        ),
      },
    ],
    sources: [
      {
        title: bi('John Ruskin · House Book 2, pp. 36L–36', 'John Ruskin · House Book 2, pp. 36L–36'),
        url: 'https://www.lancaster.ac.uk/fass/ruskin/eSoV/transcripts/h2/h2p36t.html',
        rights: bi(
          'Lancaster University transcription · RF1996P1618',
          'Trascrizione della Lancaster University · RF1996P1618',
        ),
      },
      {
        title: bi(
          'Lancaster University · House No. 75 and repeat photographs',
          'Lancaster University · Casa n. 75 e fotografie di confronto',
        ),
        url: 'https://www.lancaster.ac.uk/fass/ruskin/eSoV/notes/h2houseno75.html',
        rights: bi(
          'Published identification and photographs, 2002 and 2006',
          'Identificazione e fotografie pubblicate, 2002 e 2006',
        ),
      },
      {
        title: bi('1808 cadastre · San Severo parcel 3840', 'Catasto del 1808 · San Severo, particella 3840'),
        url: 'https://doi.org/10.5281/zenodo.16761169',
        rights: bi('EPFL digital edition · CC BY 4.0', 'Edizione digitale EPFL · CC BY 4.0'),
      },
      {
        title: bi('Austrian cadastre · Castello III, lot 1621', 'Catasto austriaco · Castello III, particella 1621'),
        url: 'https://asve.arianna4.cloud/patrimonio/19befcbb-a930-46eb-856c-74d1c25c7da8',
        rights: bi(
          'Archivio di Stato di Venezia · ASVE_MA_003237, series 1838–46',
          'Archivio di Stato di Venezia · ASVE_MA_003237, serie 1838–46',
        ),
      },
    ],
  },
  {
    id: 'castello-grana-1913-a1',
    edition: '1913',
    slot: 'card',
    match: {
      feature: 'ordinary-building',
      tier: 'wall',
      building: 'osm-19269730-87304d160c7b11de',
      facade: 'castello-grana-1913-a1',
    },
    title: bi('Ponte de la Grana · Southwest house front', 'Ponte de la Grana · Prospetto sud-ovest della casa'),
    recordId: 'osm-19269730-87304d160c7b11de / castello-grana-1913-a1',
    blocks: [
      {
        grade: 'B',
        label: 'depicted',
        text: bi(
          'Auguste Léon’s October 1912 autochrome shows five upper bays in pale surrounds. From the far end towards the bridge-side corner, three appear shuttered and closed, followed by two darker openings whose shutter leaves are unresolved. The 1913 view carries forward that observation.',
          'L’autocromia di Auguste Léon dell’ottobre 1912 mostra cinque aperture al piano superiore con cornici chiare. Dall’estremità verso l’angolo presso il ponte, tre sembrano avere gli scuri chiusi, seguite da due aperture più scure in cui la posizione delle ante resta incerta. La vista del 1913 riprende questa osservazione.',
        ),
      },
      {
        grade: 'C',
        label: 'inferred',
        text: bi(
          'A photograph from 2021 corroborates the order of the bays and the corner beside the bridge. The five centres are placed approximately along the 6.2 m southwest face of the atlas wall.',
          'Una fotografia del 2021 conferma la sequenza delle aperture e l’angolo presso il ponte. I cinque centri sono collocati in modo approssimativo lungo il prospetto sud-ovest di 6,2 m del muro dell’atlante.',
        ),
      },
      {
        grade: 'D',
        label: 'placeholder',
        text: bi(
          'The 5 m wall height, opening dimensions, relief and colours are schematic. The return window, foreground windows, threshold behind the parapet and chimney placement remain unresolved.',
          'L’altezza di 5 m del muro, le dimensioni delle aperture, gli aggetti e le tinte sono schematici. Restano da verificare la finestra sul risvolto, quelle in primo piano, la soglia dietro il parapetto e la posizione del comignolo.',
        ),
      },
    ],
    sources: [
      {
        title: bi('Auguste Léon · Rio San Martin et pont de la grana (A 4 017 / IF56344)', 'Auguste Léon · Rio San Martin et pont de la grana (A 4 017 / IF56344)'),
        url: 'https://opendata.hauts-de-seine.fr/explore/dataset/archives-de-la-planete/table/?q=IF56344',
        rights: bi(
          'October 1912 · Musée départemental Albert-Kahn, Archives de la Planète · CC0 1.0',
          'Ottobre 1912 · Musée départemental Albert-Kahn, Archives de la Planète · CC0 1.0',
        ),
      },
      {
        title: bi('Abxbay · Bridge and corner, 2021', 'Abxbay · Ponte e angolo della casa, 2021'),
        url: 'https://commons.wikimedia.org/wiki/File:Salizada_del_Pignater_Venice_07.jpg',
        rights: bi('CC BY-SA 4.0', 'CC BY-SA 4.0'),
      },
    ],
  },
  {
    id: 'castello-fraterna-1913-west-fragment',
    edition: '1913',
    slot: 'card',
    match: {
      feature: 'ordinary-building',
      tier: 'wall',
      building: 'osm-20223010-4d073c9cbcd833a1',
      facade: 'castello-fraterna-1913-west-fragment',
      base: 0,
      height: 15,
      range: 'exact',
    },
    title: bi(
      'Campiello de la Fraterna · Fragment of the west façade',
      'Campiello de la Fraterna · Frammento del prospetto ovest',
    ),
    recordId: 'osm-20223010-4d073c9cbcd833a1 / castello-fraterna-1913-west-fragment',
    blocks: [
      {
        grade: 'B',
        label: 'depicted',
        text: bi(
          'Auguste Léon’s October 1912 autochrome shows two complete round-headed openings and part of a third, with muted blue shutters below the darker grey-green shutters of the rectangular openings above. The upper wall is light grey to grey-beige with a faint violet cast. The pale, warmer ground-floor wall carries the Trattoria alla R. Marina sign, which identifies the business at the time of the exposure. The lower-right edge of the plate cuts through a separate rectangular opening. Its use and survival into 1913 are unknown, and the model leaves that part of the wall plain.',
          'L’autocromia di Auguste Léon dell’ottobre 1912 mostra due aperture a tutto sesto complete e parte di una terza, con scuri azzurri smorzati. Più in alto, le aperture rettangolari hanno scuri grigio-verdi più scuri. La parete superiore ha toni dal grigio chiaro al grigio-beige, con una lieve dominante violacea. Sulla parete chiara e più calda del piano terra, l’insegna della Trattoria alla R. Marina identifica l’attività al momento dello scatto. Il margine inferiore destro della lastra taglia un’altra apertura rettangolare. La sua funzione e la sua permanenza nel 1913 restano incerte. Il modello lascia liscia questa parte della parete.',
        ),
      },
      {
        grade: 'C',
        label: 'inferred',
        text: bi(
          'The wellhead, the lane beside the house and the stacked openings match the 2018 repeat. They place the photographed fragment on the west face of Castello 3347–3348. The 1913 scene carries the October 1912 observation onto the existing schematic wall. The placement and scale within the face are approximate.',
          'La vera da pozzo, la calle accanto alla casa e la disposizione delle aperture corrispondono alla fotografia di confronto del 2018. Il frammento fotografato si trova sul prospetto ovest di Castello 3347–3348. La scena del 1913 riporta l’osservazione dell’ottobre 1912 sul muro schematico esistente. Posizione e scala sul prospetto sono approssimative.',
        ),
      },
      {
        grade: 'D',
        label: 'placeholder',
        text: bi(
          'The exact exposure day and any repainting or alterations between October 1912 and 1913 are unknown. The 15 m wall is a model proxy. Opening dimensions, recess depths, exact colours and finish materials remain unresolved, along with the full historic bay count, eaves, roof and other elevations.',
          'Il giorno esatto dello scatto ed eventuali ridipinture o modifiche tra l’ottobre 1912 e il 1913 restano ignoti. Il muro di 15 m è schematico. Restano da accertare le dimensioni e la profondità delle aperture, le tinte esatte e i materiali delle finiture, oltre al numero complessivo delle campate storiche, alla gronda, al tetto e agli altri prospetti.',
        ),
      },
    ],
    sources: [
      {
        title: bi('Auguste Léon · Trattoria (alla R. Marina) place de la Fraterna (A 4 033 / IF56361)', 'Auguste Léon · Trattoria (alla R. Marina) place de la Fraterna (A 4 033 / IF56361)'),
        url: 'https://collections.albert-kahn.hauts-de-seine.fr/document/trattoria-alla-r-marina-place-de-la-fraterna/617a7a43cf8b8968b337e737',
        rights: bi(
          'October 1912 · Archives de la Planète · Musée départemental Albert-Kahn / Département des Hauts-de-Seine · CC0 1.0',
          'Ottobre 1912 · Archives de la Planète · Musée départemental Albert-Kahn / Département des Hauts-de-Seine · CC0 1.0',
        ),
      },
      {
        title: bi('Abxbay · Repeat photograph, 11 August 2018', 'Abxbay · Fotografia di confronto, 11 agosto 2018'),
        url: 'https://commons.wikimedia.org/wiki/File:Campiello_fraterna_venezia_01.jpg',
        rights: bi('CC BY-SA 4.0', 'CC BY-SA 4.0'),
      },
    ],
  },
  {
    id: paradisoHouse.id,
    edition: paradisoHouse.edition,
    slot: 'card',
    match: { feature: 'ordinary-building', tier: 'wall', building: paradisoHouse.wallId },
    title: paradisoHouse.title,
    recordId: `${paradisoHouse.id} / ${paradisoHouse.wallId}`,
    blocks: [
      {
        grade: 'B',
        label: 'depicted',
        text: bi(
          'In his 1849–50 notebook Ruskin records three narrow openings and a wider one, all of his second order. The sketch facing p. 5 shows the wider one at right. On p. 65 he draws the pointed water door. Lot 723 on sheet Castello II (Austrian cadastral series, 1838–1846) depicts a canal-side footprint northwest of Ponte del Paradiso. The 1808 parcel 2692 and civic address 5744 help locate it.',
          'Nel taccuino del 1849–50 Ruskin annota tre aperture strette e una più larga, tutte del suo secondo ordine. Lo schizzo a fronte di p. 5 mostra la più larga a destra. A p. 65 è disegnata la porta d’acqua a sesto acuto. La particella 723 del foglio Castello II (serie catastale austriaca, 1838–1846) raffigura una sagoma sul rio, a nord-ovest del Ponte del Paradiso. La particella 2692 del 1808 e il civico 5744 aiutano a localizzarla.',
        ),
      },
      {
        grade: 'C',
        label: 'inferred',
        text: bi(
          'The model infers continuity of the four openings back to 1846. Their position is approximate on the atlas wall, which spans several parcels. The water door is documented in the source.',
          'Per il 1846 si ipotizza la continuità delle quattro aperture. La loro posizione è approssimativa sul muro dell’atlante, che accorpa più particelle. La porta d’acqua è documentata nella fonte.',
        ),
      },
      {
        grade: 'D',
        label: 'placeholder',
        text: bi(
          'Model contrast and colours are illustrative. Opening elevations and widths, finishes, the roof and other elevations remain unverified.',
          'Contrasto e tinte del modello sono indicativi. Restano da verificare le quote e le larghezze, le finiture, la copertura e gli altri prospetti.',
        ),
      },
      {
        view: {
          label: bi('3D view of the frontage', 'Veduta 3D del fronte'),
          params: {
            era: paradisoHouse.edition,
            view: '3d',
            place: 'teatro-malibran',
            cam: paradisoHouse.near,
          },
        },
      },
    ],
    sources: paradisoSources,
    sourcesDetails: true,
  },
  {
    id: 'castello-bragora-1913-frontage',
    edition: '1913',
    slot: 'appearance',
    match: {
      feature: 'ordinary-building',
      tier: 'wall',
      base: 0,
      range: 'within',
      building: 'osm-19269730-85198f5bbbd31cdc',
    },
    marker: 'bragora-frontage-evidence',
    title: bi('Domestic frontage at Campo Bandiera e Moro', 'Fronte residenziale in Campo Bandiera e Moro'),
    blocks: [
      {
        text: bi(
          'The October 1912 autochrome shows the northern part of the west elevation on the east side of the campo, across the alley from Palazzo Gritti Badoer. The 1913 detail uses approximate positions and dimensions on the larger schematic block, whose placeholder wall height is 5 m.',
          'L’autocromia dell’ottobre 1912 mostra il tratto nord del prospetto ovest, sul lato orientale del campo, oltre la calle che lo separa da Palazzo Gritti Badoer. I dettagli del 1913 hanno posizioni e dimensioni indicative sull’isolato schematico più esteso, con muri di altezza convenzionale pari a 5 m.',
        ),
      },
      {
        findings: [
          {
            label: bi('Visible wall finish and colour', 'Finitura e colore visibili'),
            grade: 'B',
            gradeLabel: 'depicted',
            note: bi(
              'The plate shows a weathered, muted reddish-brown finish with pale worn patches near the ground, light narrow surrounds and darker shutters around some rectangular openings.',
              'La lastra mostra una finitura bruno-rossastra attenuata e degradata, con chiazze chiare vicino a terra, cornici sottili e chiare e imposte più scure in corrispondenza di alcune aperture rettangolari.',
            ),
          },
          {
            label: bi('Façade and roof details', 'Dettagli della facciata e del tetto'),
            grade: 'B',
            gradeLabel: 'depicted',
            note: bi(
              'The plate shows three upper window rows over the ground floor, two clear entrances and three dormer-like projections on the visible tiled-looking roof slope. Laundry obscures several openings and the right edge cuts off the rest of the frontage.',
              'La lastra mostra tre file di finestre sopra il piano terra, due ingressi ben visibili e tre sporgenze simili ad abbaini sulla falda che appare rivestita di tegole. Il bucato nasconde alcune aperture e il margine destro taglia il resto del prospetto.',
            ),
          },
          {
            label: bi('Materials', 'Materiali'),
            grade: 'C',
            gradeLabel: 'inferred',
            note: bi(
              'Lime plaster, stone surrounds and clay roof tiles are plausible readings. The binder, stone type, and tile fabric are uncertain.',
              'Intonaco a calce, cornici in pietra e tegole in cotto sono letture plausibili. Restano incerti il legante, il tipo di pietra e l’impasto delle tegole.',
            ),
          },
          {
            label: bi('Exact shades and unseen surfaces', 'Tinte esatte e superfici fuori campo'),
            grade: 'D',
            gradeLabel: 'unresolved',
            note: bi(
              'Lighting, weathering and the scan cast limit colour precision. The southern part of the west elevation, the side and courtyard walls, and most of the roof are outside this view.',
              'Illuminazione, degrado e dominante della scansione limitano la precisione cromatica. Restano fuori campo il tratto sud del prospetto ovest, le pareti laterali e dei cortili e gran parte della copertura.',
            ),
          },
        ],
      },
    ],
    sources: [
      {
        title: bi(
          'Auguste Léon, Place Bandiera et Moro, October 1912 · A 4 010 (IF56337)',
          'Auguste Léon, Place Bandiera et Moro, ottobre 1912 · A 4 010 (IF56337)',
        ),
        url: 'https://collections.albert-kahn.hauts-de-seine.fr/document/place-bandiera-et-moro/617a7a43cf8b8968b337e658',
        rights: bi('Archives de la Planète, Département des Hauts-de-Seine, musée Albert-Kahn · CC0', 'Archives de la Planète, Département des Hauts-de-Seine, musée Albert-Kahn · CC0'),
      },
    ],
  },
  {
    id: 'castello-papadopoli-c1886-plate-56',
    edition: 'c1886',
    slot: 'section',
    match: {
      feature: 'ordinary-building',
      tier: 'wall',
      base: 0,
      range: 'within',
      building: 'osm-20223010-ad2bb690f152cc28',
    },
    marker: 'historical-note',
    title: bi(
      'Palazzo Marcello–Pindemonte–Papadopoli · Draw 48',
      'Palazzo Marcello–Pindemonte–Papadopoli · Estrazione n. 48',
    ),
    blocks: [
      {
        paragraphs: bi(
          'B · Ongania’s plate 56 shows tall openings, some with arched heads, projecting balconies, and sill and cornice bands on the palazzo at left. The plate was published by 1893. The exposure date, the exact placement of the photographed bays on the atlas wall and their continuity back to c. 1886 remain open, along with dimensions, materials, colours, roof form and the unseen elevations.',
          'B · La tavola 56 di Ongania mostra, sul palazzo a sinistra, aperture alte, alcune ad arco, balconi aggettanti e fasce di davanzale e di cornice. La tavola fu pubblicata entro il 1893. Restano da accertare la data della ripresa, la posizione esatta delle campate fotografate sul muro dell’atlante e la loro continuità fino al 1886 circa, oltre a dimensioni, materiali, colori, forma del tetto e prospetti non visibili.',
        ),
      },
    ],
    sources: [
      {
        title: bi('Ferdinando Ongania · Calli e canali, plate 56', 'Ferdinando Ongania · Calli e canali, tavola 56'),
        url: 'https://archive.org/details/gri_33125000913786/page/n126/mode/1up',
        rights: bi('Getty Research Institute copy · 1893', 'Esemplare del Getty Research Institute · 1893'),
      },
      {
        title: bi(
          'Plate 56 caption · Rio o Canale di S. Marina',
          'Didascalia della tavola 56 · Rio o Canale di S. Marina',
        ),
        url: 'https://archive.org/details/gri_33125000913786/page/n12/mode/1up',
        rights: bi('Ongania’s list of plates', 'Elenco delle tavole di Ongania'),
      },
      {
        title: bi('Giuseppe Tassini · Curiosità veneziane, pp. 419–420', 'Giuseppe Tassini · Curiosità veneziane, pp. 419–420'),
        url: 'https://books.google.com/books?id=O6jAykzH6-sC&pg=PA420',
        rights: bi('1872 edition · property identification', 'Edizione del 1872 · identificazione della proprietà'),
      },
    ],
  },
  {
    id: 'castello-6218-1846',
    edition: '1846',
    slot: 'section',
    match: {
      feature: 'ordinary-building',
      tier: 'wall',
      base: 0,
      range: 'within',
      building: 'osm-19269730-13c6cad667f24749',
    },
    marker: 'castello-6218-evidence',
    open: true,
    title: bi('Castello 6218 · Calle Trevisana o Cicogna', 'Castello 6218 · Calle Trevisana o Cicogna'),
    blocks: [
      {
        grade: 'B',
        label: 'depicted',
        text: bi(
          'In 1849–50 Ruskin recorded two fourth-order windows on each of the first two upper storeys of House No. 76 and wood casing on the shaft at the lower of those storeys.',
          'Nel 1849–50 Ruskin annotò due finestre del quarto ordine sia al primo sia al secondo piano della casa n. 76 e un rivestimento in legno sul fusto del piano inferiore.',
        ),
      },
      {
        grade: 'C',
        label: 'inferred',
        text: bi(
          'The model wall on the east side of Calle Trevisana o Cicogna spans the mapped positions of two present-day doorways, 6218 and 6219. Austrian lot 411 probably corresponds to the rental house on 1808 parcel 3546. A local affine fit of the Austrian sheet to five corners in the 1808 cadastre places the lot 411 frontage about 2.5–2.7 m east of the model wall. Six withheld corners give a root-mean-square error of 1.60 m. The precise division between the houses remains uncertain.',
          'Sulla parete del modello, sul lato est di Calle Trevisana o Cicogna, ricadono le posizioni cartografiche di due ingressi odierni, 6218 e 6219. La particella austriaca 411 corrisponde probabilmente alla casa d’affitto registrata nel 1808 alla particella 3546. Una registrazione affine locale della mappa austriaca su cinque vertici del catasto del 1808 colloca il fronte della particella 411 circa 2,5–2,7 m a est della parete del modello. Lo scarto quadratico medio sui sei vertici di controllo esclusi dal calcolo è di 1,60 m. Il confine preciso tra le due case resta incerto.',
        ),
      },
      {
        grade: 'D',
        label: 'unresolved',
        text: bi(
          'The 1849–50 observation is three to four years later than 1846 and does not establish the windows’ state in 1846. The 1846 opening positions and widths, their elevations, the wall finish and the state of the arches, shafts, wood casing, shutters and blocking remain unresolved. The window relief is left unplaced.',
          'L’osservazione del 1849–50 è successiva al 1846 di tre o quattro anni e non dimostra lo stato delle finestre nel 1846. Per il 1846 restano da verificare la posizione e la larghezza delle aperture, le quote, le finiture e lo stato degli archi, dei fusti, del rivestimento ligneo, degli scuri e delle tamponature. Il modello lascia il rilievo delle finestre in sospeso.',
        ),
      },
    ],
    sources: [
      {
        title: bi('John Ruskin · House Book 2, pp. 37L–37', 'John Ruskin · House Book 2, pp. 37L–37'),
        url: 'https://www.lancaster.ac.uk/fass/ruskin/eSoV/transcripts/h2/h2p37f.html',
        rights: bi(
          'Lancaster University facsimile · RF1996P1618',
          'Facsimile della Lancaster University · RF1996P1618',
        ),
      },
      {
        title: bi(
          'House No. 76 and the 2006 comparison photograph',
          'Casa n. 76 e fotografia di confronto del 2006',
        ),
        url: 'https://www.lancaster.ac.uk/fass/ruskin/eSoV/notes/h2houseno76.html',
        rights: bi(
          'Lancaster University · editorial identification',
          'Lancaster University · identificazione dei curatori',
        ),
      },
      {
        title: bi(
          '1808 cadastre · Santa Maria Formosa, parcel 3546',
          'Catasto del 1808 · Santa Maria Formosa, particella 3546',
        ),
        url: 'https://doi.org/10.5281/zenodo.16761169',
        rights: bi('EPFL digital edition · CC BY 4.0', 'Edizione digitale EPFL · CC BY 4.0'),
      },
      {
        title: bi('Austrian cadastre · Castello II, lot 411', 'Catasto austriaco · Castello II, particella 411'),
        url: 'https://asve.arianna4.cloud/patrimonio/e4853284-b19a-453d-bae9-ca39c805a4bc',
        rights: bi(
          'Archivio di Stato di Venezia · ASVE_MA_003236, series 1838–46',
          'Archivio di Stato di Venezia · ASVE_MA_003236, serie 1838–46',
        ),
      },
      {
        title: bi(
          'Castello II crop used for the affine fit',
          'Dettaglio di Castello II usato per la registrazione affine',
        ),
        url: 'https://asvenezia.jarvis.memooria.org/images/iiif/db/bfce5c73-542d-4af8-abe4-d9c5da655876/8620,4130,1120,1600/1120,/0/default.jpg',
        rights: bi(
          'Archivio di Stato di Venezia · sheet detail',
          'Archivio di Stato di Venezia · dettaglio della mappa',
        ),
      },
    ],
  },
  {
    id: 'castello-querini-1913-square-front',
    edition: '1913',
    slot: 'section',
    match: {
      feature: 'ordinary-building',
      tier: 'wall',
      base: 0,
      range: 'within',
      building: 'osm-19269730-e441812e00ec301d',
    },
    marker: 'querini-1913-evidence',
    title: bi(
      'Campiello Querini Stampalia · south façade facing the square',
      'Campiello Querini Stampalia · prospetto sud sulla piazzetta',
    ),
    blocks: [
      {
        text: bi(
          'The October 1912 autochrome guides the 3D treatment of the square-facing wall fragment by the canal corner, near the present-day Castello 5258 address. The 1808 parcel evidence concerns the west wall along Rio del Mondo Novo.',
          'L’autocromia dell’ottobre 1912 guida il modello 3D del tratto di muro sulla piazzetta presso l’angolo con il rio, vicino all’attuale civico Castello 5258. Il riscontro catastale del 1808 riguarda il muro ovest sul Rio del Mondo Novo.',
        ),
      },
      {
        grade: 'B',
        label: 'depicted',
        text: bi(
          'The fragment near the corner shows two upper shuttered windows, a low barred opening and a short strip of tiled-looking roof. The wall appears pale cream-grey, with a mottled greyer band at the base.',
          'Nel tratto vicino all’angolo si vedono due finestre con imposte al piano superiore, un’apertura con inferriata al piano terra e una breve fascia di copertura dall’aspetto di coppi. La parete appare grigio crema chiaro, con una fascia più grigia e marezzata alla base.',
        ),
      },
      {
        grade: 'D',
        label: 'unresolved',
        text: bi(
          'The atlas wall height of 5 m and the roof geometry are schematic. The rendered shades and opening positions are illustrative. Historic wall and eaves heights, materials, exact colours, roof form and appearance in 1913 remain unresolved. The positions of the doorway, raised bay and other photographed openings relative to the mapped wall boundary are uncertain. The canal wall’s openings and finishes remain unknown.',
          'L’altezza di 5 m del muro e la geometria della copertura nel modello sono schematiche. Le tinte e le posizioni delle aperture nel modello sono indicative. Restano da accertare l’altezza e la quota di gronda storiche, i materiali, le tinte esatte, la forma della copertura e l’aspetto nel 1913. La posizione della porta, del corpo rialzato e delle altre aperture fotografate rispetto al limite cartografato resta incerta, così come le aperture e le finiture del muro sul rio.',
        ),
      },
    ],
    sources: [
      {
        title: bi(
          'Auguste Léon · October 1912 · A 4 028 (IF56355)',
          'Auguste Léon · ottobre 1912 · A 4 028 (IF56355)',
        ),
        url: 'https://collections.albert-kahn.hauts-de-seine.fr/document/campielo-querimi-a-cote-de-l-eglise-santa-maria-formosa/617a7a43cf8b8968b337e732',
        rights: bi('Archives de la Planète, musée Albert-Kahn · CC0', 'Archives de la Planète, musée Albert-Kahn · CC0'),
      },
      {
        title: bi(
          'Lothar John · 6 May 2013 · location comparison',
          'Lothar John · 6 maggio 2013 · confronto per la localizzazione',
        ),
        url: 'https://commons.wikimedia.org/wiki/File:Castello,_30100_Venezia,_Italy_-_panoramio_(110).jpg',
        rights: bi('Wikimedia Commons · CC BY-SA 3.0', 'Wikimedia Commons · CC BY-SA 3.0'),
      },
      {
        title: bi(
          'Abxbay · 11 August 2017 · location comparison',
          'Abxbay · 11 agosto 2017 · confronto per la localizzazione',
        ),
        url: 'https://commons.wikimedia.org/wiki/File:Priv_bridge_on_clo_querini.jpg',
        rights: bi('Wikimedia Commons · CC BY-SA 4.0', 'Wikimedia Commons · CC BY-SA 4.0'),
      },
    ],
  },
  {
    id: 'castello-calle-orbi-c1863-corner',
    edition: 'c1863',
    slot: 'section',
    match: { feature: 'ordinary-building', building: 'osm-19269730-cd36371d1833614f', parcelEdges: true },
    marker: 'calle-orbi-c1863-evidence',
    title: bi('Calle dei Orbi by the bridge · c. 1863', 'Calle dei Orbi presso il ponte · 1863 circa'),
    blocks: [
      {
        grade: 'B',
        label: 'depicted',
        text: bi(
          'Giambattista Cecchini’s plate, catalogued to 1863, shows two round-headed upper openings on the house at the campo approach to Ponte de Ruga Giuffa. Below them, a balcony wraps around the corner onto the canal side.',
          'Nella veduta di Giambattista Cecchini, catalogata al 1863, la casa all’imbocco del Ponte de Ruga Giuffa dal campo presenta due aperture superiori ad arco a tutto sesto. Più in basso un balcone gira l’angolo sul lato del rio.',
        ),
      },
      {
        grade: 'D',
        label: 'unresolved',
        text: bi(
          'The view documents this corner fragment. The full opening layout, dimensions, materials, colour and installation date of the openings and balcony remain unverified.',
          'La veduta documenta questo tratto d’angolo. Restano da verificare la disposizione completa delle aperture, le dimensioni, i materiali, il colore e la data di realizzazione delle aperture e del balcone.',
        ),
      },
    ],
    sources: [
      {
        title: bi('Giambattista Cecchini · Santa Maria Formosa (1863), Marciana 138.c.64', 'Giambattista Cecchini · Santa Maria Formosa (1863), Marciana 138.c.64'),
        url: 'https://www.europeana.eu/item/447/GEO0002960',
        rights: bi('Citation only.', 'Solo citazione.'),
      },
    ],
  },
  {
    id: 'castello-santa-giustina-c1886',
    edition: 'c1886',
    slot: 'section',
    match: { feature: 'ordinary-building', tier: 'wall', building: 'osm-19269990-5ddc7c024f31b27e' },
    marker: 'santa-giustina-evidence',
    open: true,
    title: bi('Santa Giustina · naval school', 'Santa Giustina · scuola della Marina'),
    blocks: [
      {
        grade: 'B',
        text: bi(
          'In 1872 Giuseppe Tassini describes the former church and adjoining convent as a naval educational establishment and identifies Longhena’s surviving west front, erected in 1640.',
          'Nel 1872 Giuseppe Tassini descrive l’ex chiesa e il convento adiacente come casa di educazione della Marina e identifica la facciata occidentale superstite di Longhena, innalzata nel 1640.',
        ),
      },
      {
        grade: 'C',
        text: bi(
          'The 1722 engraving after Carlevarijs and Didier Descouens’s photograph of 15 May 2012 support the continuity of the west façade’s dressed stonework, including four Corinthian half-columns, the projecting main cornice and three lower openings: a central round-arched portal and two rectangular side openings. The sample point lies on the north wing beside Calle del Te Deum, about 40 m from the west façade. Austrian cadastral sheet III (1838–1846 series) supports the wing and courtyard layout at block scale.',
          'L’incisione del 1722 da Carlevarijs e la fotografia di Didier Descouens del 15 maggio 2012 suggeriscono la continuità della facciata occidentale in pietra lavorata, con quattro semicolonne corinzie, il cornicione principale aggettante e tre aperture inferiori: un portale centrale a tutto sesto e due aperture laterali rettangolari. Il punto campionato ricade nell’ala nord presso Calle del Te Deum, a circa 40 m dalla facciata occidentale. Il foglio III del catasto austriaco (serie 1838–1846) documenta la disposizione dell’ala e del cortile alla scala dell’isolato.',
        ),
      },
      {
        grade: 'D',
        text: bi(
          'The north wing’s elevation and roof remain unresolved. The west façade’s exact crown, opening dimensions, grilles, glazing, door leaves and surface finish around 1886 remain uncertain.',
          'Il prospetto e la copertura dell’ala nord restano da verificare. Per il 1886 circa restano incerti il profilo esatto del coronamento della facciata occidentale, le dimensioni delle aperture, le inferriate, i vetri, i battenti del portale e la finitura superficiale.',
        ),
      },
    ],
    sources: [
      {
        title: bi('Giuseppe Tassini · Curiosità veneziane (1872), p. 343', 'Giuseppe Tassini · Curiosità veneziane (1872), p. 343'),
        url: 'https://archive.org/details/bub_gb_O6jAykzH6-sC/page/n355/mode/1up',
        rights: bi('Digitised historical text', 'Testo storico digitalizzato'),
      },
      {
        title: bi(
          'V&A · Santa Giustina, engraving after Carlevarijs (1722)',
          'V&A · Santa Giustina, incisione da Carlevarijs (1722)',
        ),
        url: 'https://collections.vam.ac.uk/item/O597513/',
        rights: bi('Museum catalogue · E.736-1949', 'Catalogo del museo · E.736-1949'),
      },
      {
        title: bi(
          'Didier Descouens · West façade, 15 May 2012',
          'Didier Descouens · Facciata occidentale, 15 maggio 2012',
        ),
        url: 'https://commons.wikimedia.org/?curid=19501622',
        rights: bi('Wikimedia Commons · CC BY-SA 3.0', 'Wikimedia Commons · CC BY-SA 3.0'),
      },
      {
        title: bi('Archivio di Stato di Venezia · Castello III (ASVE_MA_003237)', 'Archivio di Stato di Venezia · Castello III (ASVE_MA_003237)'),
        url: 'https://asve.arianna4.cloud/patrimonio/19befcbb-a930-46eb-856c-74d1c25c7da8',
        rights: bi('Archival catalogue', 'Catalogo d’archivio'),
      },
    ],
  },
  {
    id: 'sant-elena-calle-bainsizza-1',
    edition: 'today',
    slot: 'section',
    match: {
      feature: 'ordinary-building',
      tier: 'wall',
      building: 'osm-1388002970-7713250e7ddb8329',
      facade: 'sant-elena-calle-bainsizza-1',
    },
    marker: 'sant-elena-frontage',
    open: true,
    title: bi('Calle Bainsizza 1 · Sant’Elena', 'Calle Bainsizza 1 · Sant’Elena'),
    blocks: [
      {
        grade: 'B',
        text: bi(
          'The 16 November 2019 photograph shows one upper window with dark shutters, a pale projecting sill on two brackets, and a pale moulded band below it.',
          'La fotografia del 16 novembre 2019 mostra una finestra al piano superiore con imposte scure, un davanzale chiaro sporgente su due mensole e una fascia modanata chiara sottostante.',
        ),
      },
      {
        grade: 'C',
        text: bi(
          'The street sign and house number locate the fragment at the west end of the Calle Bainsizza face. The relief uses approximate dimensions and illustrative shades. The top of the window is cropped in the photograph.',
          'La targa della calle e il numero civico collocano il frammento all’estremità occidentale del fronte su Calle Bainsizza. Il rilievo usa dimensioni approssimative e tinte indicative. La fotografia taglia la parte superiore della finestra.',
        ),
      },
      {
        grade: 'D',
        text: bi(
          'Exact dimensions, materials and shades remain unverified. The evidence covers this fragment in Today. The rest of the building and its appearance in 1997 remain open.',
          'Restano da verificare dimensioni esatte, materiali e tinte. Il riscontro riguarda questo frammento nella veduta odierna. Il resto dell’edificio e il suo aspetto nel 1997 restano da verificare.',
        ),
      },
    ],
    sources: [
      {
        title: bi(
          'GodeNehler · Calle Bainsizza, 16 November 2019',
          'GodeNehler · Calle Bainsizza, 16 novembre 2019',
        ),
        url: 'https://commons.wikimedia.org/w/index.php?title=File:Venedig_Calle_Bainsizza-5389.jpg&oldid=1208052595',
        rights: bi('Wikimedia Commons · CC BY-SA 4.0', 'Wikimedia Commons · CC BY-SA 4.0'),
      },
      {
        title: bi('OpenStreetMap · Calle Bainsizza 1', 'OpenStreetMap · Calle Bainsizza 1'),
        url: 'https://www.openstreetmap.org/node/13674832148/history',
        rights: bi('ODbL 1.0', 'ODbL 1.0'),
      },
    ],
  },
]
