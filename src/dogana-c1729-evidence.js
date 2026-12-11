import { addReference, bilingual as bi } from './evidence-sources.js'
import { grandCanalMouthSource } from './grand-canal-mouth.js'

const reverse = addReference('dogana-canaletto-400520',
  'The Grand Canal with Santa Maria della Salute looking towards the Riva degli Schiavoni',
  'Royal Collection Trust', 'https://col.rct.uk/collection/400520', {
    record: 'RCIN 400520',
    depiction: bi('Canaletto, c. 1729–30', 'Canaletto, 1729–30 circa'),
    acquisition: 'inspected',
    limits: bi('The companion painting shows the tower and globe beyond the warehouse roof from the west.',
      'Il dipinto gemello mostra da ovest la torre e il globo oltre il tetto dei magazzini.'),
  })
const history = addReference('dogana-pinault-history', 'Punta della Dogana',
  'Pinault Collection', 'https://www.pinaultcollection.com/palazzograssi/en/punta-della-dogana', {
    acquisition: 'inspected',
    limits: bi('The building history records the 1682 completion of the warehouses and identifies the tower sculpture.',
      'La storia dell’edificio ricorda il completamento dei magazzini nel 1682 e identifica il gruppo scultoreo sulla torre.'),
  })
const views = [grandCanalMouthSource.id, reverse]
const placement = {
  grade: 'C', sourceIds: ['c1729', 'cadastre-1808', '1846', 'today'],
  note: bi(
    'Ughi labels the customs wedge. The 1808 cadastre (San Gregorio parcel 15183) and the 1846 plan show the later warehouse plot. The belvedere aligns approximately with the present-day projection used by the ordinary atlas. The c. 1729 tower’s wall lines and orientation remain unmeasured.',
    'Ughi indica il lotto a cuneo della dogana. Il catasto del 1808 (mappale 15183 di San Gregorio) e la pianta del 1846 mostrano il lotto dei magazzini in epoca successiva. Il belvedere è allineato in modo approssimativo alla sporgenza attuale usata nell’atlante. Restano da misurare i muri e l’orientamento della torre intorno al 1729.',
  ),
}

export const doganaEvidence = {
  id: 'punta-della-dogana',
  edition: 'c1729',
  label: bi('Dogana da Mar · belvedere and crown', 'Dogana da Mar · belvedere e coronamento'),
  note: bi(
    'Canaletto depicts the belvedere and sculptural crown above the loggia at the customs point. The atlas models the upper tower over the schematic warehouse mass.',
    'Canaletto raffigura il belvedere e il coronamento scultoreo sopra la loggia della punta doganale. L’atlante modella la parte alta della torre sopra il volume schematico dei magazzini.',
  ),
  attributes: {
    position: placement,
    footprint: placement,
    height: {
      grade: 'D', sourceIds: views,
      note: bi(
        'The model uses a platform about 7 m across. It stands on the warehouse wall, which takes the 12.4 m that the parcel pipeline estimates for the 1808 parcel, and reaches about 31 m above atlas zero. The surveyed eaves of the present warehouse are about 9 m (CTRN), so the tower may stand about 3.4 m too high. The painted proportions are approximate. Historical heights, widths and levels remain unmeasured.',
        'Nel modello il basamento è largo circa 7 m. Poggia sul muro dei magazzini, alto 12,4 m secondo la stima della pipeline particellare per la particella del 1808, e il coronamento raggiunge circa 31 m sopra lo zero dell’atlante. La gronda rilevata dei magazzini attuali è di circa 9 m (CTRN): la torre potrebbe quindi risultare più alta di circa 3,4 m. Le proporzioni ricavate dai dipinti sono approssimative. Altezze, larghezze e quote storiche restano da misurare.',
      ),
    },
    roof: {
      grade: 'B', sourceIds: views,
      note: bi(
        'The views show a concave cap rising to the sculpture plinth. Its profile is simplified and the covering remains unresolved. The visible warehouse roofs belong to the atlas’s schematic massing.',
        'Le vedute mostrano un coronamento concavo che sale al piedistallo del gruppo scultoreo. Il profilo è semplificato e il materiale di copertura resta da verificare. I tetti visibili dei magazzini fanno parte del volume schematico dell’atlante.',
      ),
    },
    appearance: {
      grade: 'B', sourceIds: [...views, history],
      note: bi(
        'RCIN 400519 shows a pale tower, a dark arched opening and Falcone’s two bronze Atlantes carrying a gilded globe topped by Fortuna and her sail. The render uses illustrative colours and simplified figures. The masonry material, exact historical colours and sculptural dimensions remain unresolved.',
        'RCIN 400519 mostra una torre chiara, un’apertura ad arco scura e i due atlanti bronzei di Falcone che reggono un globo dorato sormontato dalla Fortuna con la vela. Le tinte sono indicative e le figure semplificate. Restano da verificare il materiale della muratura, i colori storici esatti e le dimensioni delle sculture.',
      ),
    },
    date: {
      grade: 'B', sourceIds: [...views, history],
      note: bi(
        'The Pinault Collection dates completion of Benoni’s warehouse complex to 1682. The paired views are dated c. 1729–30 and show the crown in place.',
        'La Pinault Collection data al 1682 il completamento dei magazzini di Benoni. Le vedute gemelle sono datate al 1729–30 circa e mostrano il coronamento in opera.',
      ),
    },
  },
}

// Dated depictions of the tower after c. 1729, each read for the edition it is nearest.
const ellis = addReference('dogana-ellis-1841', 'Alexander John Ellis · Venice, Dogana del Mare & Church of San Maria della Salute',
  'Science Museum Group', 'https://collection.sciencemuseumgroup.org.uk/objects/co8613311/venice-dogana-del-mare-church-of-san-maria-della-salute', {
    record: '1890-56/V5',
    depiction: bi('16 July 1841 (holder’s date)', '16 luglio 1841 (data del museo)'),
    limits: bi('The holder’s record titles the daguerreotype after the Dogana and the Salute and dates it 16 July 1841. The atlas has not seen the plate, so it supports only the date.',
      'La scheda del museo intitola il dagherrotipo alla Dogana e alla Salute e lo data al 16 luglio 1841. L’atlante non ha visto la lastra, che documenta quindi solo la data.'),
  })
const turner = addReference('dogana-turner-1843', 'J. M. W. Turner · The Dogana and Santa Maria della Salute, Venice, 1843',
  'National Gallery of Art, Washington', 'https://www.nga.gov/artworks/46089-dogana-and-santa-maria-della-salute-venice', {
    title: bi('J. M. W. Turner · The Dogana and Santa Maria della Salute, Venice, 1843',
      'J. M. W. Turner · La Dogana e Santa Maria della Salute a Venezia, 1843'),
    record: '1961.2.3',
    depiction: bi('Exhibited in 1843', 'Esposto nel 1843'),
    acquisition: 'inspected',
    limits: bi('A loosely painted view across the basin. A tower with a crown rises at the point in front of the Salute. The forms are summary and the colours are those of the painter’s light, so the painting supports the tower’s presence, not its form or colour.',
      'Veduta dipinta a tocchi liberi attraverso il bacino. Sulla punta, davanti alla Salute, si alza una torre con il coronamento. Le forme sono sommarie e i colori sono quelli della luce del pittore: il dipinto documenta la presenza della torre, non la sua forma né il suo colore.'),
  })
const campanileView = addReference('dogana-rijksmuseum-c1855',
  'Gezicht op de Punta della Dogana en de Basilica di Santa Maria della Salute in Venetië, RP-F-2016-55-60-34',
  'Rijksmuseum', 'https://www.rijksmuseum.nl/en/collection/RP-F-2016-55-60-34', {
    title: bi('View of the Punta della Dogana and Santa Maria della Salute · RP-F-2016-55-60-34',
      'Veduta della Punta della Dogana e di Santa Maria della Salute · RP-F-2016-55-60-34'),
    record: 'RP-F-2016-55-60-34',
    depiction: bi('c. 1855 – c. 1870 (holder’s date)', '1855–1870 circa (data del museo)'),
    acquisition: 'inspected',
    limits: bi('An anonymous albumen print taken from the San Marco campanile. It shows the tower with its cap, the Atlantes and the globe above the portico at the point, with the warehouse range behind. It is black and white, so it shows form, not colour.',
      'Stampa all’albumina anonima ripresa dal campanile di San Marco. Mostra la torre con il coronamento, gli atlanti e il globo sopra il portico della punta, con il corpo dei magazzini alle spalle. È in bianco e nero: documenta la forma, non il colore.'),
  })
const naya = addReference('dogana-naya-1880',
  'Carlo Naya · Fotografi av Basilica di Santa Maria della Salute och Dogepalatset i Venedig, LSH 103015', 'Hallwylska museet',
  'https://commons.wikimedia.org/wiki/File:Fotografi_av_Basilica_di_Santa_Maria_della_Salute_och_Dogepalatset_i_Venedig_-_Hallwylska_museet_-_103015.tif', {
    title: bi('Carlo Naya · Santa Maria della Salute and the Doge’s Palace · LSH 103015',
      'Carlo Naya · Santa Maria della Salute e Palazzo Ducale · LSH 103015'),
    record: 'LSH 103015',
    depiction: bi('1880–1881 (holder’s date)', '1880–1881 (data del museo)'),
    acquisition: 'inspected',
    limits: bi('A view from the Molo across the mouth of the Grand Canal. The tower, its cap, the globe and Fortuna stand at the point in front of the Salute. At this distance the photograph shows the silhouette, not the detail.',
      'Veduta dal Molo attraverso l’imbocco del Canal Grande. La torre, il coronamento, il globo e la Fortuna stanno sulla punta davanti alla Salute. A questa distanza la fotografia mostra il profilo, non i dettagli.'),
  })
const alinari = addReference('dogana-alinari-c1885',
  'Fratelli Alinari · Il Canal Grande con la Dogana e la Chiesa della Salute, no. 13066 · RP-F-00-1698', 'Rijksmuseum',
  'https://www.rijksmuseum.nl/en/collection/RP-F-00-1698', {
    title: bi('Fratelli Alinari · Il Canal Grande con la Dogana e la Chiesa della Salute, no. 13066 · RP-F-00-1698',
      'Fratelli Alinari · Il Canal Grande con la Dogana e la Chiesa della Salute, n. 13066 · RP-F-00-1698'),
    record: 'RP-F-00-1698',
    depiction: bi('c. 1880 – c. 1895 (holder’s date)', '1880–1895 circa (data del museo)'),
    acquisition: 'inspected',
    limits: bi('An albumen print taken across the Grand Canal. Above the portico and the attic with its clock it shows the tower with a tall arched opening, its cornice, the concave cap, the two Atlantes, the globe and Fortuna. It is black and white, so it shows form, not colour.',
      'Stampa all’albumina ripresa dall’altra sponda del Canal Grande. Sopra il portico e l’attico con l’orologio mostra la torre con un’alta apertura ad arco, la cornice, il coronamento concavo, i due atlanti, il globo e la Fortuna. È in bianco e nero: documenta la forma, non il colore.'),
  })
const fortepan = addReference('dogana-fortepan-1900', 'Látkép a Szent Márk székesegyház harangtornyából (Fortepan 70483)', 'Fortepan',
  'https://commons.wikimedia.org/wiki/File:L%C3%A1tk%C3%A9p_a_Szent_M%C3%A1rk_sz%C3%A9kesegyh%C3%A1z_harangtorny%C3%A1b%C3%B3l,_szemben_a_Santa_Maria_della_Salute_fogadalmi_templom,_h%C3%A1tt%C3%A9rben_a_Guidecca_sziget._Fortepan_70483.jpg', {
    title: bi('View from the San Marco campanile towards the Salute, 1900 · Fortepan 70483',
      'Veduta dal campanile di San Marco verso la Salute, 1900 · Fortepan 70483'),
    record: 'Fortepan 70483',
    depiction: bi('1900 (holder’s date, donated by Teodoro Wolf-Ferrari)', '1900 (data dell’archivio, dono di Teodoro Wolf-Ferrari)'),
    acquisition: 'inspected',
    limits: bi('A photograph from the San Marco campanile. It shows the tower over the portico at the point, with the cap, the Atlantes, the globe and Fortuna, and the warehouse range behind. It is black and white, so it shows form, not colour.',
      'Fotografia dal campanile di San Marco. Mostra la torre sopra il portico della punta, con il coronamento, gli atlanti, il globo e la Fortuna, e alle spalle il corpo dei magazzini. È in bianco e nero: documenta la forma, non il colore.'),
  })
const cuville = addReference('dogana-cuville-1918', 'Fernand Cuville · Vue sur l’église Santa Maria della Salute, A 19 358 S',
  'Musée départemental Albert-Kahn', 'https://opendata.hauts-de-seine.fr/explore/dataset/archives-de-la-planete/table/?q=IF56513', {
    title: bi('Fernand Cuville · View of Santa Maria della Salute, 24 April 1918 · A 19 358 S',
      'Fernand Cuville · Veduta di Santa Maria della Salute, 24 aprile 1918 · A 19 358 S'),
    record: 'A 19 358 S',
    depiction: bi('24 April 1918', '24 aprile 1918'),
    rights: bi('CC0 1.0', 'CC0 1.0'),
    acquisition: 'inspected',
    limits: bi('An autochrome from the Piazzetta across the basin. The tower and its crown stand pale at the point in front of the Salute. At this distance the gilding and the figures cannot be read.',
      'Autocromia dalla Piazzetta attraverso il bacino. La torre e il coronamento si stagliano chiari sulla punta davanti alla Salute. A questa distanza la doratura e le figure non si leggono.'),
  })
const monti = addReference('dogana-monti-1977', 'Paolo Monti · Serie fotografica (Venezia, 1977) · BEIC 6349248', 'BEIC',
  'https://commons.wikimedia.org/wiki/File:Paolo_Monti_-_Serie_fotografica_(Venezia,_1977)_-_BEIC_6349248.jpg', {
    record: 'BEIC 6349248',
    depiction: bi('1977', '1977'),
    rights: bi('CC BY-SA 4.0', 'CC BY-SA 4.0'),
    acquisition: 'inspected',
    limits: bi('A photograph from the Giudecca Canal. It shows the tower over the portico at the point, with its cap, the globe and Fortuna, beside the warehouse range. It is black and white, so it shows form, not colour.',
      'Fotografia dal canale della Giudecca. Mostra la torre sopra il portico della punta, con il coronamento, il globo e la Fortuna, accanto al corpo dei magazzini. È in bianco e nero: documenta la forma, non il colore.'),
  })
const hubner = addReference('dogana-hubner-2007', 'Hans-Jürgen Hübner · Dogana da Mar, March 2007', 'Wikimedia Commons',
  'https://commons.wikimedia.org/wiki/File:Dogana_da_Mar.jpg', {
    title: bi('Hans-Jürgen Hübner · Dogana da Mar, March 2007', 'Hans-Jürgen Hübner · Dogana da Mar, marzo 2007'),
    depiction: bi('March 2007', 'marzo 2007'),
    rights: bi('CC BY-SA 3.0', 'CC BY-SA 3.0'),
    acquisition: 'inspected',
    limits: bi('A colour photograph from the Grand Canal, taken before the 2008–09 restoration. It shows the pale stone tower, the dark bronze Atlantes, the gilded globe and Fortuna.',
      'Fotografia a colori dal Canal Grande, scattata prima del restauro del 2008–09. Mostra la torre in pietra chiara, gli atlanti di bronzo scuro, il globo dorato e la Fortuna.'),
  })
const moroder = addReference('dogana-moroder-2016', 'Wolfgang Moroder · Punta della Dogana Canal Grande Venezia, 17 May 2016', 'Wikimedia Commons',
  'https://commons.wikimedia.org/wiki/File:Punta_della_Dogana_Canal_Grande_Venezia.jpg', {
    title: bi('Wolfgang Moroder · Punta della Dogana from the Grand Canal, 17 May 2016',
      'Wolfgang Moroder · Punta della Dogana dal Canal Grande, 17 maggio 2016'),
    depiction: bi('17 May 2016', '17 maggio 2016'),
    rights: bi('CC BY-SA 3.0', 'CC BY-SA 3.0'),
    acquisition: 'inspected',
    limits: bi('A colour photograph from the Grand Canal after Tadao Ando’s restoration. It shows the pale stone tower, the green bronze Atlantes, the gilded globe and Fortuna with her sail.',
      'Fotografia a colori dal Canal Grande dopo il restauro di Tadao Ando. Mostra la torre in pietra chiara, gli atlanti di bronzo verde, il globo dorato e la Fortuna con la vela.'),
  })

const label = doganaEvidence.label
const plainColours = bi('The render’s colours are illustrative and follow Canaletto’s pale tower (C).',
  'Le tinte del modello sono indicative e seguono la torre chiara di Canaletto (C).')

/**
 * From 1846 to 1913 the tower stands on the apex parcel of the 1808 cadastre (src/dogana-c1729.js).
 * @param {string} plan the edition's plan @param {string[]} depicted the dated depictions of the tower
 */
function onParcel(plan, depicted) {
  const placed = bi(
    'The 1808 cadastre registers the apex of the customs wedge as parcel 5770, and the edition’s plan shows the wedge. Here the 1808 parcels end about 7 m short of the surveyed tip of the warehouse, so the tower stands on the east end of parcel 5770, 6.6 m north-west of its surveyed position, where its whole platform rests on the parcel’s wall. The tower’s own walls remain unmeasured.',
    'Il catasto del 1808 registra la punta del cuneo doganale come particella 5770, e la pianta dell’edizione mostra il cuneo. Qui le particelle del 1808 si fermano circa 7 m prima della punta rilevata dei magazzini, perciò la torre sta sull’estremità orientale della particella 5770, 6,6 m a nord-ovest della posizione rilevata, dove tutto il basamento poggia sul muro della particella. I muri della torre restano da misurare.',
  )
  return {
    position: { grade: 'C', sourceIds: ['cadastre-1808', plan], note: placed },
    footprint: { grade: 'C', sourceIds: ['cadastre-1808', plan, ...depicted], note: bi(
      'The square platform, about 7 m across, follows the dated views. The plans of this date do not measure the tower, so its plan remains unmeasured.',
      'Il basamento quadrato, largo circa 7 m, segue le vedute datate. Le piante di questa data non misurano la torre, perciò la sua pianta resta da misurare.') },
    height: { grade: 'D', sourceIds: ['cadastre-1808', 'arpav-ctrn-edifici', ...depicted], note: bi(
      'The platform stands on the 12.4 m wall that the parcel pipeline estimates for the 1808 warehouse, and the crown reaches about 31 m. CTRN surveys the eaves of the present warehouse at 8.96 m and those of the tower at 18.59 m (record 2844965), so in this edition the tower stands about 3.4 m too high. The proportions above the wall follow the views. Historical heights remain unmeasured.',
      'Il basamento poggia sul muro di 12,4 m che la pipeline particellare stima per il magazzino del 1808, e il coronamento arriva a circa 31 m. La CTRN rileva la gronda del magazzino attuale a 8,96 m e quella della torre a 18,59 m (record 2844965): in questa edizione la torre risulta quindi più alta di circa 3,4 m. Le proporzioni sopra il muro seguono le vedute. Le altezze storiche restano da misurare.') },
  }
}

/**
 * In 1997 and Today the tower stands at its surveyed position on the surveyed warehouse eaves.
 * @param {string[]} depicted the dated depictions of the tower @param {boolean} dated whether the 2020 survey is carried back
 */
function onSurvey(depicted, dated) {
  const outline = bi(
    'The tower stands at its position in the atlas’s present-day outline of the warehouse, inside the CTRN record of the tower (2844965). The atlas’s extract reduces that record’s outline to a triangle, so the tower’s walls remain unmeasured.',
    'La torre sta nella sua posizione entro la sagoma attuale dei magazzini usata dall’atlante, dentro il record CTRN della torre (2844965). L’estratto dell’atlante riduce la sagoma di quel record a un triangolo, perciò i muri della torre restano da misurare.')
  return {
    position: { grade: 'C', sourceIds: ['today', 'arpav-ctrn-edifici'], note: outline },
    footprint: { grade: 'C', sourceIds: ['today', 'arpav-ctrn-edifici', ...depicted], note: bi(
      'The square platform, about 7 m across, follows the views and photographs. The survey does not measure the tower’s plan.',
      'Il basamento quadrato, largo circa 7 m, segue le vedute e le fotografie. Il rilievo non misura la pianta della torre.') },
    height: { grade: 'C', sourceIds: ['arpav-ctrn-edifici', ...depicted], note: bi(
      `The platform stands on the 8.96 m eaves that CTRN surveys for the warehouse. The tower’s walls end at 18.8 m, 0.2 m above the 18.59 m eaves CTRN surveys for the tower (record 2844965), and its cornice at 19.6 m. The cap, Atlantes, globe and Fortuna above, to about 27.5 m, are scaled from the views. The survey dates from 2020${dated ? ' and is carried back on the persistence the dated photographs show' : ''}. The link between the survey datum and the atlas zero remains open.`,
      `Il basamento poggia sulla gronda di 8,96 m che la CTRN rileva per il magazzino. I muri della torre arrivano a 18,8 m, 0,2 m sopra la gronda di 18,59 m che la CTRN rileva per la torre (record 2844965), e la cornice a 19,6 m. Il coronamento, gli atlanti, il globo e la Fortuna, fino a circa 27,5 m, sono scalati dalle vedute. Il rilievo è del 2020${dated ? ' ed è riportato indietro sulla base della continuità mostrata dalle fotografie datate' : ''}. Resta da verificare il raccordo tra il riferimento altimetrico del rilievo e lo zero dell’atlante.`) },
  }
}

const capProfile = bi('Its profile is simplified, and the covering remains unresolved.', 'Il profilo è semplificato e il materiale di copertura resta da verificare.')

/** The belvedere and crown from 1846 to Today, keyed by edition. */
const laterEvidence = {
  '1846': {
    note: bi(
      'Turner’s painting exhibited in 1843 shows the crowned tower at the point, and the photograph of c. 1855–70 shows it unchanged from Canaletto’s views. The tower stands on the 1808 apex parcel at the warehouse height this edition uses.',
      'Il dipinto di Turner esposto nel 1843 mostra la torre con il coronamento sulla punta, e la fotografia del 1855–70 circa la mostra invariata rispetto alle vedute di Canaletto. La torre poggia sulla particella di punta del 1808, all’altezza dei magazzini usata in questa edizione.'),
    attributes: {
      ...onParcel('1846', [turner, campanileView]),
      roof: { grade: 'C', sourceIds: [...views, turner, campanileView], note: bi(
        `Turner shows a crowned tower without the cap’s form. The concave cap is carried between the c. 1729–30 views and the photograph of c. 1855–70, which show the same cap. ${capProfile.en}`,
        `Turner mostra la torre coronata senza la forma del coronamento. Il coronamento concavo è riportato tra le vedute del 1729–30 circa e la fotografia del 1855–70 circa, che mostrano lo stesso coronamento. ${capProfile.it}`) },
      appearance: { grade: 'C', sourceIds: [...views, turner, campanileView, history], note: bi(
        `No view near 1846 shows the tower in detail. The tower, its dark arched opening and Falcone’s Atlantes, globe and Fortuna are carried between Canaletto’s views of c. 1729–30 and the photograph of c. 1855–70, which show them alike. ${plainColours.en}`,
        `Nessuna veduta vicina al 1846 mostra la torre nei dettagli. La torre, l’apertura ad arco scura e gli atlanti, il globo e la Fortuna di Falcone sono riportati tra le vedute di Canaletto del 1729–30 circa e la fotografia del 1855–70 circa, che li mostrano uguali. ${plainColours.it}`) },
      date: { grade: 'B', sourceIds: [history, ellis, turner], note: bi(
        'The Pinault Collection dates the completion of the warehouses to 1682. Ellis’s daguerreotype of 16 July 1841 is titled after the Dogana, and Turner’s painting exhibited in 1843 shows the crowned tower.',
        'La Pinault Collection data al 1682 il completamento dei magazzini. Il dagherrotipo di Ellis del 16 luglio 1841 è intitolato alla Dogana, e il dipinto di Turner esposto nel 1843 mostra la torre coronata.') },
    },
  },
  c1863: {
    note: bi(
      'A photograph of c. 1855–70 from the San Marco campanile shows the tower and crown at the point. The tower stands on the 1808 apex parcel at the warehouse height this edition uses.',
      'Una fotografia del 1855–70 circa dal campanile di San Marco mostra la torre e il coronamento sulla punta. La torre poggia sulla particella di punta del 1808, all’altezza dei magazzini usata in questa edizione.'),
    attributes: {
      ...onParcel('c1863', [campanileView]),
      roof: { grade: 'B', sourceIds: [campanileView], note: bi(
        `The photograph of c. 1855–70 shows the concave cap below the Atlantes. ${capProfile.en}`,
        `La fotografia del 1855–70 circa mostra il coronamento concavo sotto gli atlanti. ${capProfile.it}`) },
      appearance: { grade: 'B', sourceIds: [campanileView, ...views, history], note: bi(
        `The photograph of c. 1855–70 shows the tower above the portico at the point, with the Atlantes and the globe. It is black and white, so it grades the form only. ${plainColours.en} The figures are simplified.`,
        `La fotografia del 1855–70 circa mostra la torre sopra il portico della punta, con gli atlanti e il globo. È in bianco e nero, perciò documenta solo la forma. ${plainColours.it} Le figure sono semplificate.`) },
      date: { grade: 'B', sourceIds: [campanileView, history], note: bi(
        'The Pinault Collection dates the completion of the warehouses to 1682. The Rijksmuseum dates the photograph showing the tower to c. 1855–70.',
        'La Pinault Collection data al 1682 il completamento dei magazzini. Il Rijksmuseum data al 1855–70 circa la fotografia che mostra la torre.') },
    },
  },
  c1886: {
    note: bi(
      'Naya’s photograph of 1880–81 and an Alinari photograph of c. 1880–95 show the tower and crown at the point. The tower stands on the 1808 apex parcel at the warehouse height this edition uses.',
      'La fotografia di Naya del 1880–81 e una fotografia Alinari del 1880–95 circa mostrano la torre e il coronamento sulla punta. La torre poggia sulla particella di punta del 1808, all’altezza dei magazzini usata in questa edizione.'),
    attributes: {
      ...onParcel('c1886', [alinari, naya]),
      roof: { grade: 'B', sourceIds: [alinari, naya], note: bi(
        `The Alinari photograph shows the concave cap rising from the cornice to the plinth of the Atlantes. ${capProfile.en}`,
        `La fotografia Alinari mostra il coronamento concavo che sale dalla cornice al piedistallo degli atlanti. ${capProfile.it}`) },
      appearance: { grade: 'B', sourceIds: [alinari, naya, ...views, history], note: bi(
        `The Alinari photograph shows the tower with a tall arched opening, its cornice, the two Atlantes, the globe and Fortuna. Naya’s view from the Molo shows the same silhouette. Both are black and white, so they grade the form only. ${plainColours.en} The figures are simplified, and the portico and clock attic below are left to the warehouse mass.`,
        `La fotografia Alinari mostra la torre con un’alta apertura ad arco, la cornice, i due atlanti, il globo e la Fortuna. La veduta di Naya dal Molo mostra lo stesso profilo. Entrambe sono in bianco e nero, perciò documentano solo la forma. ${plainColours.it} Le figure sono semplificate, e il portico e l’attico con l’orologio sono lasciati al volume dei magazzini.`) },
      date: { grade: 'B', sourceIds: [naya, alinari, history], note: bi(
        'The Pinault Collection dates the completion of the warehouses to 1682. The Hallwylska museet dates Naya’s photograph to 1880–81, and the Rijksmuseum dates the Alinari print to c. 1880–95.',
        'La Pinault Collection data al 1682 il completamento dei magazzini. Lo Hallwylska museet data al 1880–81 la fotografia di Naya, e il Rijksmuseum data al 1880–95 circa la stampa Alinari.') },
    },
  },
  '1913': {
    note: bi(
      'A photograph from the San Marco campanile dated 1900 and Cuville’s autochrome of 24 April 1918 bracket the edition and show the tower and crown at the point. The tower stands on the 1808 apex parcel at the warehouse height this edition uses.',
      'Una fotografia dal campanile di San Marco datata 1900 e l’autocromia di Cuville del 24 aprile 1918 precedono e seguono l’edizione e mostrano la torre e il coronamento sulla punta. La torre poggia sulla particella di punta del 1808, all’altezza dei magazzini usata in questa edizione.'),
    attributes: {
      ...onParcel('1913', [fortepan, cuville]),
      roof: { grade: 'B', sourceIds: [fortepan, cuville], note: bi(
        `The photograph of 1900 shows the concave cap below the Atlantes. ${capProfile.en}`,
        `La fotografia del 1900 mostra il coronamento concavo sotto gli atlanti. ${capProfile.it}`) },
      appearance: { grade: 'B', sourceIds: [fortepan, cuville, history], note: bi(
        'The photograph of 1900 shows the tower above the portico, with the Atlantes, the globe and Fortuna. Cuville’s autochrome shows the tower pale, which grades its colour B. The gilding, the bronze tones and the figures are illustrative and simplified (C).',
        'La fotografia del 1900 mostra la torre sopra il portico, con gli atlanti, il globo e la Fortuna. L’autocromia di Cuville mostra la torre chiara, il che vale il grado B per il suo colore. La doratura, i toni del bronzo e le figure sono indicativi e semplificati (C).') },
      date: { grade: 'B', sourceIds: [fortepan, cuville, history], note: bi(
        'The Pinault Collection dates the completion of the warehouses to 1682. Fortepan dates its photograph to 1900, and the Albert-Kahn museum dates Cuville’s autochrome to 24 April 1918.',
        'La Pinault Collection data al 1682 il completamento dei magazzini. Fortepan data la sua fotografia al 1900, e il museo Albert-Kahn data l’autocromia di Cuville al 24 aprile 1918.') },
    },
  },
  '1997': {
    note: bi(
      'Paolo Monti’s photograph of 1977 and a colour photograph of March 2007 bracket the edition and show the tower and crown at the point. The tower stands on the warehouse at its surveyed eaves.',
      'La fotografia di Paolo Monti del 1977 e una fotografia a colori del marzo 2007 precedono e seguono l’edizione e mostrano la torre e il coronamento sulla punta. La torre poggia sul magazzino alla quota di gronda rilevata.'),
    attributes: {
      ...onSurvey([monti, hubner], true),
      roof: { grade: 'B', sourceIds: [monti, hubner], note: bi(
        `The photographs of 1977 and 2007 show the concave cap below the Atlantes. ${capProfile.en}`,
        `Le fotografie del 1977 e del 2007 mostrano il coronamento concavo sotto gli atlanti. ${capProfile.it}`) },
      appearance: { grade: 'B', sourceIds: [monti, hubner, history], note: bi(
        'The photographs of 1977 and 2007 show the tower, the Atlantes, the globe and Fortuna. The 2007 colour photograph shows the pale stone, the dark bronze Atlantes and the gilded globe. The render’s colours and figures are simplified.',
        'Le fotografie del 1977 e del 2007 mostrano la torre, gli atlanti, il globo e la Fortuna. La fotografia a colori del 2007 mostra la pietra chiara, gli atlanti di bronzo scuro e il globo dorato. Le tinte e le figure del modello sono semplificate.') },
      date: { grade: 'B', sourceIds: [monti, hubner, history], note: bi(
        'The Pinault Collection dates the completion of the warehouses to 1682. Monti’s photograph is dated 1977 and the colour photograph March 2007.',
        'La Pinault Collection data al 1682 il completamento dei magazzini. La fotografia di Monti è datata 1977 e quella a colori marzo 2007.') },
    },
  },
  today: {
    note: bi(
      'A photograph of 17 May 2016 shows the restored tower and crown at the point. The tower stands on the warehouse at its surveyed eaves.',
      'Una fotografia del 17 maggio 2016 mostra la torre restaurata e il coronamento sulla punta. La torre poggia sul magazzino alla quota di gronda rilevata.'),
    attributes: {
      ...onSurvey([moroder], false),
      roof: { grade: 'B', sourceIds: [moroder], note: bi(
        `The photograph of 2016 shows the concave cap below the Atlantes. ${capProfile.en}`,
        `La fotografia del 2016 mostra il coronamento concavo sotto gli atlanti. ${capProfile.it}`) },
      appearance: { grade: 'B', sourceIds: [moroder, history], note: bi(
        'The photograph of 2016 shows the pale stone tower, the green bronze Atlantes, the gilded globe and Fortuna with her sail. The render’s colours and figures are simplified.',
        'La fotografia del 2016 mostra la torre in pietra chiara, gli atlanti di bronzo verde, il globo dorato e la Fortuna con la vela. Le tinte e le figure del modello sono semplificate.') },
      date: { grade: 'B', sourceIds: [history, moroder], note: bi(
        'The Pinault Collection dates the completion of the warehouses to 1682 and records Tadao Ando’s restoration, completed in 2009. The photograph is dated 17 May 2016.',
        'La Pinault Collection data al 1682 il completamento dei magazzini e ricorda il restauro di Tadao Ando, concluso nel 2009. La fotografia è datata 17 maggio 2016.') },
    },
  },
}

/** The belvedere’s evidence in each edition that draws it, from c. 1729 to Today. @param {string} eraId */
export function doganaEvidenceFor(eraId) {
  if (eraId === doganaEvidence.edition) return doganaEvidence
  if (!Object.hasOwn(laterEvidence, eraId)) return
  return { label, ...laterEvidence[/** @type {keyof typeof laterEvidence} */ (eraId)] }
}
