const credit = 'Archives de la Planète, Département des Hauts-de-Seine, musée Albert-Kahn · CC0'

export const sanSimeonPlates = [
  {
    title: {
      en: 'Auguste Léon, Église San Simeon Piccolo, October 1912 · A 4 011 (IF56338)',
      it: 'Auguste Léon, Église San Simeon Piccolo, ottobre 1912 · A 4 011 (IF56338)',
    },
    url: 'https://collections.albert-kahn.hauts-de-seine.fr/document/eglise-san-simeon-piccolo/617a7a43cf8b8968b337e659',
    rights: { en: credit, it: credit },
  },
  {
    title: {
      en: 'Auguste Léon, Église San Simeon Piccolo, October 1912 · A 4 029 (IF56356)',
      it: 'Auguste Léon, Église San Simeon Piccolo, ottobre 1912 · A 4 029 (IF56356)',
    },
    url: 'https://collections.albert-kahn.hauts-de-seine.fr/document/eglise-san-simeon-piccolo/617a7a43cf8b8968b337e733',
    rights: { en: credit, it: credit },
  },
]

export const sanSimeonWalls = new Map([
  ['osm-20804300-0bbe2e9068a1bad4', {
    title: { en: 'San Simeon Piccolo · Canal portico', it: 'San Simeon Piccolo · Portico sul Canal Grande' },
    findings: [
      {
        grade: 'B',
        label: { en: 'Visible portico and stairs', it: 'Portico e scalinata visibili' },
        note: {
          en: 'In both plates the canal-facing columns, pediment surrounds and exposed stair treads and cheeks have the appearance of dressed stone, from pale ash-grey to buff. A 4 011 shows the near northeast return. A 4 029 shows the southwest return. The deeper values under the pediment include shadow.',
          it: 'In entrambe le lastre le colonne verso il canale, le cornici del frontone e le parti visibili dei gradini e delle spallette hanno l’aspetto della pietra lavorata, dal grigio cenere al beige chiaro. La A 4 011 mostra il fianco nord-est. La A 4 029 mostra il fianco sud-ovest. Sotto il frontone le tonalità sono più scure anche per effetto dell’ombra.',
        },
      },
      {
        grade: 'C',
        label: { en: 'Modern plan used in the atlas', it: 'Sagoma moderna usata nell’atlante' },
        note: {
          en: 'The rectangular model footprint locates the portico. Its closed volume simplifies the open colonnade and stair. The 3D view suggests the pale stone of the steps and trim with schematic bands on the front and near parts of the returns.',
          it: 'La sagoma rettangolare del modello individua il portico. Il volume chiuso semplifica il colonnato aperto e la scalinata. La vista 3D suggerisce la pietra chiara dei gradini e delle cornici con fasce schematiche sul fronte e sulle parti più vicine dei fianchi.',
        },
      },
      {
        grade: 'C',
        label: { en: 'Historical height', it: 'Altezza storica' },
        note: {
          en: 'The atlas draws the portico at 18.8 m, the eaves that the CTRN survey gives for its present outline, carried back on the assumption that the church of 1718–38 persisted. The plates show the profile in perspective. A dated height measurement is still needed.',
          it: 'Nell’atlante il portico è alto 18,8 m, la gronda che il rilievo CTRN dà per la sua sagoma attuale, riportata indietro nell’ipotesi che la chiesa del 1718–38 sia rimasta. Le lastre mostrano il profilo in prospettiva. Serve ancora una misura d’epoca.',
        },
      },
      {
        grade: 'D',
        label: { en: 'Exact hue, stone type and other surfaces', it: 'Tinta esatta, tipo di pietra e altre superfici' },
        note: {
          en: 'The scan cast and shade limit the colour reading. The stone type, deep recesses, back and portico roof covering remain unresolved.',
          it: 'La dominante delle scansioni e l’ombra limitano la lettura del colore. Restano da accertare il tipo di pietra, le parti in fondo al portico, il retro e il manto del tetto del portico.',
        },
      },
    ],
  }],
  ['osm-8154422150-df3a776b84ba4d50', {
    title: { en: 'San Simeon Piccolo · Canal-side rotunda', it: 'San Simeon Piccolo · Rotonda verso il canale' },
    findings: [
      {
        grade: 'B',
        label: { en: 'Visible rotunda wall and cornice', it: 'Parete visibile della rotonda e cornicione' },
        note: {
          en: 'The exposed wall above and beside the portico has a mottled grey finish with a lighter cornice. The low northeast flank is visible to the left in A 4 011. The southwest flank is visible to the right in A 4 029. The portico hides the intervening lower wall.',
          it: 'La parete visibile sopra e ai lati del portico ha una finitura grigia a chiazze e un cornicione più chiaro. La A 4 011 mostra in basso a sinistra il fianco nord-est. La A 4 029 mostra a destra il fianco sud-ovest. Il portico nasconde la parte bassa della parete tra i due fianchi.',
        },
      },
      {
        grade: 'B',
        label: { en: 'Dome and lantern in the photographs', it: 'Cupola e lanterna nelle fotografie' },
        note: {
          en: 'The visible dome has a cool grey, seamed sheet covering. A 4 011 crops the dome. A 4 029 shows the full silhouette from this angle, including the darker lantern and cap. The atlas represents the roof with simplified massing.',
          it: 'Il manto visibile della cupola appare grigio freddo, con giunti tra le lastre. La A 4 011 taglia la cupola. La A 4 029 ne mostra l’intero profilo da questo lato, compresi la lanterna e il cupolino più scuri. Nell’atlante la copertura è resa con un volume schematico.',
        },
      },
      {
        grade: 'C',
        label: { en: 'Modern plan used in the atlas', it: 'Sagoma moderna usata nell’atlante' },
        note: {
          en: 'The polygon locates the rotunda. Its facets and roof tiers approximate the mass and give a wall pick for this record. The 3D view uses illustrative greys and a lighter cornice on the canal-facing wall above the portico.',
          it: 'Il poligono individua la rotonda. Le facce e i livelli della copertura approssimano il volume. Selezionando la parete si apre questa scheda. La vista 3D usa toni grigi indicativi e un cornicione più chiaro sulla parete verso il canale sopra il portico.',
        },
      },
      {
        grade: 'C',
        label: { en: 'Historical height', it: 'Altezza storica' },
        note: {
          en: 'The atlas draws the rotunda wall at 30 m, the height that OpenStreetMap tags for its present outline, carried back on the assumption that the church of 1718–38 persisted. The complete profile in A 4 029 establishes the order of the cornice, dome and lantern. Their metric heights still need a dated measurement.',
          it: 'Nell’atlante la parete della rotonda è alta 30 m, l’altezza che OpenStreetMap indica per la sua sagoma attuale, riportata indietro nell’ipotesi che la chiesa del 1718–38 sia rimasta. Il profilo completo nella A 4 029 mostra la successione di cornicione, cupola e lanterna. Le loro quote richiedono ancora una misura d’epoca.',
        },
      },
      {
        grade: 'D',
        label: { en: 'Exact hue, composition and hidden surfaces', it: 'Tinta esatta, composizione e superfici nascoste' },
        note: {
          en: 'The plates leave the exact hue, the wall finish composition and the dome sheet metal alloy unresolved. The back of the rotunda, annexes and far side of the dome are outside the documented surfaces.',
          it: 'Le lastre lasciano da accertare la tinta esatta, la composizione della finitura muraria e la lega delle lastre della cupola. Il retro della rotonda, gli annessi e il lato opposto della cupola restano fuori dalle superfici documentate.',
        },
      },
    ],
  }],
])
