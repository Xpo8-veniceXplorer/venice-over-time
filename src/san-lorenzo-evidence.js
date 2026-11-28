import { addReference, bilingual as bi } from './evidence-sources.js'

export const sanLorenzoDeck = {
  label: bi('Bridge roof', 'Copertura del ponte'),
  grade: 'N',
  note: bi('The bridge is an open deck, so it has no roof. Bellini depicts the deck open to the sky.',
    'Il ponte è un impalcato aperto e non ha copertura. Nel dipinto di Bellini l’impalcato è a cielo aperto.'),
}

export const sanLorenzo1500 = {
  id: 'ponte-san-lorenzo-1500',
  edition: '1500',
  title: bi('Ponte San Lorenzo · Three-arched crossing', 'Ponte San Lorenzo · Attraversamento a tre arcate'),
  findings: [
    {
      label: bi('Form and date', 'Forma e data'),
      grade: 'B',
      note: bi(
        'Bellini’s 1500 painting shows a broad central opening, a lower opening on the left and part of a lower opening on the right. It also shows pale arch rings and an open railing. De’ Barbari’s 1500 woodcut shows all three openings at the crossing beside the San Lorenzo precinct.',
        'Nel dipinto del 1500 Bellini mostra un’ampia apertura centrale, un’apertura più bassa a sinistra e parte di una terza apertura più bassa a destra. Si distinguono anche ghiere chiare e un parapetto a giorno. La xilografia del 1500 di de’ Barbari mostra tutte e tre le aperture nel ponte accanto al complesso di San Lorenzo.',
      ),
    },
    {
      label: bi('Position and dimensions', 'Posizione e dimensioni'),
      grade: 'C',
      note: bi(
        'Ughi’s 1729 plan locates the crossing by the campo. The mapped present-day bridge and canal guide the axis and the junctions with Fondamenta San Lorenzo and Campo San Lorenzo. The deck width, arch clearances, slope and railing spacing are schematic estimates.',
        'La pianta di Ughi del 1729 localizza il ponte presso il campo. La cartografia del ponte e del rio attuali orienta l’asse e i raccordi con Fondamenta San Lorenzo e Campo San Lorenzo. Larghezza dell’impalcato, luci delle arcate, pendenza e interasse del parapetto sono stime schematiche.',
      ),
    },
    {
      label: bi('Materials and colour', 'Materiali e colore'),
      grade: 'C',
      note: bi(
        'Warm masonry, pale trim and a timber-like railing approximate the painted contrast. The masonry, paving and railing materials and their original colours remain unverified.',
        'Muratura dai toni caldi, ghiere chiare e un parapetto dall’aspetto ligneo riprendono il contrasto del dipinto. I materiali di muratura, pavimentazione e parapetto, come i colori originali, restano da verificare.',
      ),
    },
    sanLorenzoDeck,
    {
      label: bi('Frontages and roof fittings', 'Prospetti ed elementi sui tetti'),
      grade: 'D',
      note: bi(
        'Bellini shows warm façades and flared chimney heads. The views leave the individual façades and chimney-bearing roofs unresolved. The possible altana also awaits identification. These details are outside the bridge reconstruction.',
        'Bellini raffigura prospetti dai toni caldi e comignoli svasati. Le vedute lasciano incerta l’identificazione dei singoli prospetti e dei tetti con comignoli. Anche la possibile altana resta da identificare. Questi elementi restano fuori dalla ricostruzione del ponte.',
      ),
    },
  ],
  sources: [
    {
      title: bi('Gentile Bellini · Miracle at the Bridge of San Lorenzo', 'Gentile Bellini · Miracolo della reliquia della Croce al ponte di San Lorenzo'),
      url: 'https://www.gallerieaccademia.it/opera/miracolo-della-reliquia-della-croce-al-ponte-di-san-lorenzo/',
      rights: bi('Gallerie dell’Accademia · inv. 568 · Citation only. Image reuse pending.', 'Gallerie dell’Accademia · inv. 568 · Solo citazione. Riutilizzo dell’immagine da verificare.'),
    },
    {
      title: bi('Jacopo de’ Barbari · View of Venice', 'Jacopo de’ Barbari · Veduta di Venezia'),
      url: 'https://www.clevelandart.org/art/1949.565',
      rights: bi('Cleveland Museum of Art 1949.565 · CC0', 'Cleveland Museum of Art 1949.565 · CC0'),
    },
    {
      title: bi('Lodovico Ughi · 1729 plan', 'Lodovico Ughi · Pianta del 1729'),
      url: 'https://www.loc.gov/item/2006629148/',
      rights: bi('Library of Congress · No known restrictions', 'Library of Congress · Nessuna restrizione nota'),
    },
    {
      title: bi('Mapped crossing and landings', 'Ponte e approdi cartografati'),
      url: 'https://www.openstreetmap.org/way/556037154',
      rights: bi('© OpenStreetMap contributors · ODbL 1.0', '© Contributori OpenStreetMap · ODbL 1.0'),
    },
  ],
}

const [painting, , , crossing] = sanLorenzo1500.sources
addReference('bellini-san-lorenzo-1500', painting.title.en, 'Gallerie dell’Accademia · inv. 568', painting.url, {
  ...painting, acquisition: 'inspected', depiction: bi('1500', '1500'), limits: sanLorenzo1500.findings[0].note,
})
addReference('san-lorenzo-mapped-crossing', crossing.title.en, 'OpenStreetMap · way 556037154', crossing.url, {
  ...crossing, acquisition: 'inspected', limits: sanLorenzo1500.findings[1].note,
})
