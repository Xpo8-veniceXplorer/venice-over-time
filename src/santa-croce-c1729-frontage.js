export const santaCroceFrontageSources = {
  'canaletto-scalzi-1726': {
    kind: 'painting',
    title: {
      en: 'Canaletto, The Grand Canal looking West with the Scalzi and San Simeone Piccolo, c. 1726–27 (RCIN 407267)',
      it: 'Canaletto, Il Canal Grande verso ovest con gli Scalzi e San Simeone Piccolo, 1726–27 circa (RCIN 407267)',
    },
    url: 'https://commons.wikimedia.org/wiki/File:Canaletto_-_The_Grand_Canal_with_the_Scalzi_and_S._Simeone_Piccolo_RCIN_407267.jpg',
    note: {
      en: 'The domestic fronts at the left of the painting show closely spaced rectangular upper windows. They provide a nearby comparison for the inland frontage.',
      it: 'Le facciate delle case a sinistra nel dipinto mostrano finestre rettangolari ravvicinate ai piani superiori. Offrono un confronto vicino per il prospetto sulla calle interna.',
    },
  },
}

export const santaCroceFrontage = {
  id: 'santa-croce-c1729-south-frontage',
  edition: 'c1729',
  wallId: 'osm-20804300-e914268fea54670d',
  source: /** @type {const} */ ('canaletto-scalzi-1726'),
  // South edge of the stock wall in the z16 global tile grid, extent 4096.
  start: [143409092, 96095795],
  end: [143409152, 96095792],
  spacing: 1.45,
  note: {
    en: 'For the housing between San Simeon Grande and San Giacomo, the model pairs upper windows on the south wall along the lane. The 1808 boundary for parcel 11313 runs roughly 1–2 m north of this edge. The pair draws on Canaletto’s nearby canal-side houses as a period comparison. The actual openings, number of storeys and date of the individual wall remain unverified.',
    it: 'Nelle abitazioni tra San Simeon Grande e San Giacomo, il modello raggruppa a coppie le finestre ai piani superiori del muro sud lungo la calle. Il confine della particella 11313 nel catasto del 1808 corre circa 1–2 m più a nord. La coppia si ispira alle case vicine sul canale raffigurate da Canaletto. Le aperture effettive, il numero di piani e la data del singolo muro restano da verificare.',
  },
}
