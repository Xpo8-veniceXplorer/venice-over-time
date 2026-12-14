// The five island production areas and the ordinary-building coverage of each area–edition
// (research/notes/city/islands-bake.md). Today rests on the island stock of scripts/island-stock.py; every earlier
// edition draws no island building until the area's dated input, research/data/islands/<area>.json, supplies it.
import summary from '../research/data/period-city/island-stock-summary.json' with { type: 'json' }
// The inputs without their geometry, which the bake writes for the reader (scripts/period_city/islands.py, reader_inputs):
// the startup script carries the surface revisions, and the built extents would outgrow it.
import readerInputs from '../research/data/islands/reader-inputs.json' with { type: 'json' }
import { addReference, bilingual as bi } from './evidence-sources.js'
import { editionSlot, evidenceAttributes } from './evidence-editions.js'
import { minorIslandsFeatureIds } from './minor-islands-evidence.js'
import { lidoFeatureIds } from './lido-evidence.js'

export const islandAreas = {
  murano: { name: 'Murano', label: bi('Murano', 'Murano'),
    extent: bi('Murano, with Sacca San Mattia and Sacca Serenella. San Michele and San Cristoforo stay with the San Michele work.', 'Murano, con la Sacca San Mattia e la Sacca Serenella. San Michele e San Cristoforo restano al lavoro su San Michele.'),
    check: bi('Check the glassworks and the reclamations of Sacca San Mattia and Sacca Serenella against dated sources.', 'Verificare le fornaci e le bonifiche della Sacca San Mattia e della Sacca Serenella su fonti datate.') },
  'burano-torcello': { name: 'Burano–Torcello', label: bi('Burano and Torcello', 'Burano e Torcello'),
    extent: bi('Burano, Mazzorbo, Mazzorbetto, Torcello, San Francesco del Deserto and the small islands around them.', 'Burano, Mazzorbo, Mazzorbetto, Torcello, San Francesco del Deserto e le isole minori vicine.'),
    check: bi('Check Burano’s house rows, the bridge to Mazzorbo and Torcello’s settlement against dated sources.', 'Verificare le schiere di case di Burano, il ponte di Mazzorbo e l’abitato di Torcello su fonti datate.') },
  'sant-erasmo': { name: 'Sant’Erasmo', label: bi('Sant’Erasmo', 'Sant’Erasmo'),
    extent: bi('Sant’Erasmo, Le Vignole with Sant’Andrea, the Lazzaretto Nuovo and La Certosa.', 'Sant’Erasmo, le Vignole con Sant’Andrea, il Lazzaretto Nuovo e la Certosa.'),
    check: bi('Check the Sant’Andrea fort, the Certosa monastery and the farm buildings of Sant’Erasmo and the Vignole.', 'Verificare il forte di Sant’Andrea, il monastero della Certosa e gli edifici agricoli di Sant’Erasmo e delle Vignole.') },
  lido: { name: 'Lido', label: bi('Lido', 'Lido'),
    extent: bi('The Lido from San Nicolò to the Alberoni, with Malamocco.', 'Il Lido da San Nicolò agli Alberoni, con Malamocco.'),
    check: bi('Check the resort’s growth after 1857, the Malamocco settlement and the works at the San Nicolò port.', 'Verificare la crescita della località balneare dopo il 1857, l’abitato di Malamocco e le opere del porto di San Nicolò.') },
  'minor-islands': { name: 'Minor islands', label: bi('Minor islands', 'Isole minori'),
    extent: bi('San Servolo, San Lazzaro degli Armeni, San Clemente, Sacca Sessola, La Grazia, Santo Spirito, Poveglia, the Lazzaretto Vecchio, San Secondo, San Giorgio in Alga, Sant’Angelo della Polvere, the Tresse and every other lagoon island that no other area holds. Pellestrina, the mainland and the Treporti shore stay outside.',
      'San Servolo, San Lazzaro degli Armeni, San Clemente, Sacca Sessola, La Grazia, Santo Spirito, Poveglia, il Lazzaretto Vecchio, San Secondo, San Giorgio in Alga, Sant’Angelo della Polvere, le Tresse e ogni altra isola della laguna che nessun’altra area comprende. Pellestrina, la terraferma e il litorale di Treporti restano esclusi.'),
    check: bi('Check each island’s foundation, enlargement and loss against the minor islands’ register.', 'Verificare fondazione, ampliamenti e scomparsa di ciascuna isola sul registro delle isole minori.') },
}

// Grades run from A to D; a tie takes the weaker grade.
const commonest = (/** @type {Record<string, number>} */ counts) =>
  Object.entries(counts).sort(([a, m], [b, n]) => n - m || b.localeCompare(a))[0]?.[0] ?? 'D'

/** @param {Record<string, number>} counts @param {string[]} keys */
const total = (counts, keys) => keys.reduce((sum, key) => sum + (counts[key] ?? 0), 0)

/** @type {Record<keyof typeof islandAreas, {editions: Record<string, any>}>} */
const inputs = /** @type {Record<keyof typeof islandAreas, {editions: Record<string, any>}>} */ (Object.fromEntries(
  Object.entries(/** @type {Record<string, {sources: object[], surfaces: object[], editions: Record<string, any>}>} */ (readerInputs))
    .map(([areaId, { sources, surfaces, editions }]) => [areaId, {
      editions: Object.fromEntries(Object.entries(editions).map(([eraId, entry]) => [eraId, {
        ...entry,
        sources: entry.sources.map((/** @type {number} */ index) => sources[index]),
        surfaces: entry.surfaces?.map((/** @type {number} */ index) => surfaces[index]),
      }])),
    }])))

/** An input entry's sources, registered under the area's prefix. @param {string} areaId @param {any} entry */
const inputSources = (areaId, entry) => entry.sources.map((/** @type {{id: string, title: string, url: string}} */ { id, title, url }) =>
  addReference(`${areaId}-${id}`, title, new URL(url).hostname, url, { title: bi(title, title) }))

// A flat surface has no height or roof unless its input grades them.
const flatGrades = { position: 'C', footprint: 'C', height: 'N', roof: 'N', appearance: 'C', date: 'C' }
const notApplicable = bi('This attribute does not apply to a flat surface or a site locator, which draws no building.',
  'L’attributo non si applica a una superficie piana o a un localizzatore di sito, che non disegna alcun edificio.')

// c. 1600 notes for the island surfaces whose c. 1729 note describes a later state.
const c1600SurfaceNotes = {
  'sant-erasmo-lazzaretto-nuovo': bi('A Senate decree of 1468 made the island a quarantine station for sailors and goods (Wikipedia; Lazzaretti Veneziani). Visentini’s plate of 1735–38 shows its enclosure wall, long ranges, a three-storey house and two pavilions, but no source ties them to a present outline except the Tezon Grande, whose merchants’ inscriptions of 1593 show it standing by then and which stands in c. 1600 as its own model. The locator marks the island and draws no building. Position and date C.',
    'Un decreto del Senato del 1468 fece dell’isola un lazzaretto per marinai e merci (Wikipedia; Lazzaretti Veneziani). La lastra di Visentini del 1735–38 ne mostra il muro di cinta, i lunghi corpi, una casa di tre piani e due padiglioni, ma nessuna fonte li lega a una sagoma odierna tranne il Tezon Grande, che le iscrizioni di mercanti del 1593 mostrano in piedi entro quella data e che nel 1600 circa è disegnato come modello proprio. Il localizzatore segna l’isola e non disegna alcun edificio. Posizione e data C.'),
}

/**
 * The dated land and water of the island inputs, as surface revisions under the IDs the bake gives them
 * (`<area>-<surface id>`), each spanning the editions that draw it, with the surface's own grades.
 * @type {Record<string, {area: string, first: number, last: number, label: {en: string, it: string}, sourceIds: string[],
 *   events: never[], note: {en: string, it: string}, grades: Record<string, string>, attributes: Record<string, any>,
 *   editions: Record<string, {grades: Record<string, string>, attributes: Record<string, any>, label: {en: string, it: string},
 *   note: {en: string, it: string}}>, inputEditions: string[]}>}
 */
export const islandRevisions = islandSurfaceRevisions(inputs)

/**
 * The surface revisions of a set of island inputs, keyed by area.
 * @param {Record<string, {editions: Record<string, any>}>} inputs
 */
export function islandSurfaceRevisions(inputs) {
  /** @type {typeof islandRevisions} */
  const revisions = {}
  for (const [areaId, input] of Object.entries(inputs)) {
    // c. 1600 is built back from c. 1729, so it draws every c. 1729 surface: no island change that c. 1600 reverts names
    // a surface (research/data/period-city/c1600-build.json).
    const editions = Object.entries(input.editions)
    if (input.editions.c1729) editions.push(['c1600', input.editions.c1729])
    for (const [eraId, entry] of editions) {
      const edition = editionSlot(eraId)
      for (const surface of entry.surfaces ?? []) {
        const id = `${areaId}-${surface.id}`
        const known = revisions[id]
        const sourceIds = [...new Set([...(known?.sourceIds ?? []), ...inputSources(areaId, entry)])]
        const grades = { ...flatGrades, ...surface.grades }
        const attributes = Object.fromEntries(Object.entries(grades).filter(([, grade]) => grade === 'N')
          .map(([attribute]) => [attribute, { grade: 'N', sourceIds, note: notApplicable }]))
        const label = surface.label ?? bi(`Dated ${surface.kind}`, `Superficie datata (${surface.kind})`)
        const note = eraId === 'c1600' && c1600SurfaceNotes[id] ? c1600SurfaceNotes[id] : surface.note ?? entry.note
        revisions[id] = {
          area: areaId, first: Math.min(known?.first ?? edition, edition), last: Math.max(known?.last ?? edition, edition),
          label, sourceIds, events: [], note, grades, attributes,
          // A surface the input repeats in several editions keeps each edition's own grades, label and note, as the
          // Certosa flats do where only 1997 still draws the breakwater as land. Its range can span an edition that
          // does not draw it, so the editions are listed.
          editions: { ...known?.editions, [eraId]: { grades, attributes, label, note } },
          inputEditions: [...(known?.inputEditions ?? []), eraId],
        }
      }
    }
  }
  return revisions
}

// Each island area's c. 1600 note, written for 1600 rather than carried from c. 1729's, whose text describes later states
// (research/data/period-city/c1600-build.json and research/notes/city/period-city-1600.md).
const c1600Notes = {
  murano: bi('No survey of Murano near 1600 is known, so c. 1600 is built back from c. 1729 by the city’s rule. Ordinary buildings are one block group at C: the blocks within 30 m of a canal bank where the plan of about 1880 draws built land, on the banks that the de’ Barbari woodcut shows built in 1500. Green suggests gardens behind the houses. The buildings a dated source shows standing by 1600, such as San Pietro Martire (finished by 1509–1511) and Santa Maria degli Angeli (reconsecrated in 1529), are drawn as groups of their own outlines. Palazzo Giustinian, rebuilt for the bishops from 1689, is not drawn, as in 1500. The churches, convents and palaces pulled down between 1806 and 1861 are known only from texts and street names, so they are held. Sacca San Mattia and Sacca Serenella are water, as both were made in the twentieth century. Santi Maria e Donato and its bell tower are the detailed model; the church’s south annex, which may postdate 1600, is held, and its old baptistery stood but is not drawn.',
    'Non è noto alcun rilievo di Murano vicino al 1600, perciò il 1600 circa è ricostruito a ritroso dal 1729 circa con la regola della città. Gli edifici ordinari sono un unico gruppo di isolati con grado C: gli isolati entro 30 m da una riva di canale dove la pianta del 1880 circa disegna terreno costruito, sulle rive che la xilografia di de’ Barbari mostra costruite nel 1500. Il verde suggerisce i giardini dietro le case. Gli edifici che una fonte datata mostra in piedi entro il 1600, come San Pietro Martire (compiuto entro il 1509–1511) e Santa Maria degli Angeli (riconsacrata nel 1529), sono disegnati come gruppi delle proprie sagome. Palazzo Giustinian, ricostruito per i vescovi dal 1689, non è disegnato, come nel 1500. Le chiese, i conventi e i palazzi demoliti fra il 1806 e il 1861 sono noti solo da testi e toponimi, perciò sono tenuti in sospeso. La Sacca San Mattia e la Sacca Serenella sono acqua, perché entrambe furono create nel Novecento. I Santi Maria e Donato e il loro campanile sono il modello di dettaglio; l’annesso sud della chiesa, che può essere posteriore al 1600, è tenuto in sospeso, e il suo antico battistero esisteva ma non è disegnato.'),
  'burano-torcello': bi('No survey of the islands near 1600 was found, so c. 1600 is built back from c. 1729 by the city’s rule. Santa Caterina of Mazzorbo, rebuilt in 1283–1291, and the Cappuccine church of Santa Maria delle Grazie, built in 1533, stand on their present outlines; Santa Caterina’s bell tower is modelled on its own. Burano’s houses are the blocks that Denaix’s survey of 1809–1811 draws built, carried back through c. 1729: no source dates when they were built, so their presence in 1600 is inferred (C). Low wings at the religious houses show settlement at a conjectural scale. Later waterside houses on Mazzorbo and Madonna del Monte are omitted. San Martino is the church the 2023 report calls late 16th-century, and its bell tower is the earlier tower that the woodcut shows in 1500, as the heritage catalogue dates the standing one to about the first half of the 17th century, restored in 1703–1714. The Torcello cathedral, its bell tower and Santa Fosca are modelled sites with their own records. The continuation of the Mazzorbo canal dug in 1927 is land. In front of the Torcello cathedral the excavated baptistery site, which the modern base map draws as water (OpenStreetMap way 1563057420), is ground, as in every edition before 1997.',
    'Non è stato trovato alcun rilievo delle isole vicino al 1600, perciò il 1600 circa è ricostruito a ritroso dal 1729 circa con la regola della città. Santa Caterina di Mazzorbo, ricostruita nel 1283–1291, e la chiesa delle Cappuccine di Santa Maria delle Grazie, costruita nel 1533, stanno sulle loro sagome attuali; il campanile di Santa Caterina è modellato a parte. Le case di Burano sono gli isolati che il rilievo di Denaix del 1809–1811 disegna costruiti, riportati indietro attraverso il 1729 circa: nessuna fonte data quando furono costruite, perciò la loro presenza nel 1600 è dedotta (C). Ali basse presso i conventi suggeriscono l’abitato in scala ipotetica. Sono omesse le case più tarde sulle rive di Mazzorbo e alla Madonna del Monte. San Martino è la chiesa che la relazione del 2023 dice della fine del Cinquecento, e il suo campanile è la torre precedente che la xilografia mostra nel 1500, poiché il catalogo dei beni culturali data quello attuale a circa la prima metà del Seicento, restaurato nel 1703–1714. La cattedrale di Torcello, il suo campanile e Santa Fosca sono siti modellati con le proprie schede. Il prolungamento del canale di Mazzorbo scavato nel 1927 è terra. Davanti alla cattedrale di Torcello il sito scavato del battistero, che la base moderna disegna come acqua (elemento OpenStreetMap 1563057420), è terra, come in tutte le edizioni anteriori al 1997.'),
  'sant-erasmo': bi('No plan of the area near 1600 is known, so c. 1600 is built back from c. 1729 by the city’s rule. The Sant’Andrea fort, finished in 1570–71, is drawn as Visentini’s view of 1735–38 shows it (C), without the lunette of 1646–1650. The Tezon Grande, whose merchants’ inscriptions of 1593 are on the standing building, is drawn as its own model. The Certosa monastery, the lazzaretto’s other buildings and the old parish church, rebuilt in 1120 and pulled down about 1813, are site locators. Low wings at the Certosa and lazzaretto and scattered farms at Sant’Erasmo have conjectural plans (D). The later farm groups and the Vignole landing are omitted. The seaward shore is today’s, a D placeholder, and so are the Certosa’s north-west flats; the breakwater beside them is water, because no source dates it before 1997 (open question sant-erasmo-build-certosa-flats).',
    'Non è nota alcuna pianta dell’area vicina al 1600, perciò il 1600 circa è ricostruito a ritroso dal 1729 circa con la regola della città. Il forte di Sant’Andrea, compiuto nel 1570–71, è disegnato come lo mostra la veduta di Visentini del 1735–38 (C), senza la lunetta del 1646–1650. Il Tezon Grande, sui cui muri stanno le iscrizioni di mercanti del 1593, è disegnato come modello proprio. Il monastero della Certosa, gli altri edifici del lazzaretto e la vecchia chiesa parrocchiale, ricostruita nel 1120 e demolita verso il 1813, sono localizzatori di sito. Le ali basse alla Certosa e al lazzaretto e le case sparse a Sant’Erasmo hanno piante ipotetiche (D). Sono omessi i gruppi agricoli più tardi e lo sbarco delle Vignole. La riva verso il mare è quella odierna, un segnaposto D, come le barene a nord-ovest della Certosa; il frangiflutti accanto è acqua, perché nessuna fonte lo data prima del 1997 (questione aperta sant-erasmo-build-certosa-flats).'),
  lido: bi('c. 1600 is built back from c. 1729 by the city’s rule. As in 1500 and c. 1729, Malamocco village is a block group on its old core’s land, and Santa Maria Assunta, the fifteenth-century church that Levi (1890, p. 72) has rebuilt on an older one, stands on its survey outline at the height of its 2008 LiDAR eaves. Santa Maria Elisabetta, which c. 1729 draws as the parish church of 1627 consecrated in 1671, and Malamocco’s bell tower, which Levi dates to the seventeenth century, are not drawn: their forms in 1600 are not recorded. San Nicolò is its detailed site: the Romanesque basilica with the bell tower beside it that Gallo’s drawing of 1559 shows, whose shaft Levi dates to the fifteenth century, and the east, south and west ranges round the cloister of 1530, with the dormitory raised in 1584, stopping clear of the basilica. Its north range, whose present form dates from about 1620, is held, and the church of 1627–1628 is not drawn. Held: the scattered farmhouses, the barracks of 1591–1596, the Castel Vecchio built after 1379, whose position is not established, and every building that only Denaix shows. The shore before the Murazzi is not dated, so today’s stands. Both jetties are water, and the north tip’s beach is today’s, a placeholder (D); the Batteria Rocchetta’s moat and the modern pools are ground.',
    'Il 1600 circa è ricostruito a ritroso dal 1729 circa con la regola della città. Come nel 1500 e nel 1729 circa, il paese di Malamocco è un gruppo di isolati sul terreno del suo nucleo antico, e Santa Maria Assunta, la chiesa quattrocentesca che Levi (1890, p. 72) dice rifabbricata su una più antica, sorge sulla sua sagoma di rilievo all’altezza della sua gronda LiDAR del 2008. Santa Maria Elisabetta, che il 1729 circa disegna come la chiesa parrocchiale del 1627 consacrata nel 1671, e il campanile di Malamocco, che Levi data al Seicento, non sono disegnati: le loro forme nel 1600 non sono documentate. San Nicolò è il suo sito di dettaglio: la basilica romanica con accanto il campanile che il disegno di Gallo del 1559 mostra, la cui canna Levi data al Quattrocento, e le ali est, sud e ovest attorno al chiostro del 1530, con il dormitorio sopraelevato nel 1584, che si fermano prima della basilica. L’ala nord, la cui forma attuale risale a verso il 1620, è tenuta in sospeso, e la chiesa del 1627–1628 non è disegnata. In sospeso: le case coloniche sparse, la caserma del 1591–1596, il Castel Vecchio costruito dopo il 1379, la cui posizione non è accertata, e ogni edificio che mostra solo Denaix. La riva prima dei Murazzi non è datata, perciò resta quella odierna. Entrambi i moli sono acqua, e la spiaggia della punta nord è quella odierna, un segnaposto (D); il fossato della Batteria Rocchetta e le piscine moderne sono terreno.'),
  'minor-islands': bi('c. 1600 is built back from c. 1729 by the city’s rule. Simple ranges suggest religious precincts and the Lazzaretto Vecchio, including its long warehouse from 1565. Their placement is conjectural. The bell tower of San Vitale on Poveglia is held, as in 1500: Visentini’s plate of 1735–1738 is its first view, and no source dates it. San Lazzaro, a medieval hospital island with a church of San Leone, stands at its area before the fill of 1815, its position and outline inferred from that area (C), without the Armenian monastery, which followed the grant of 1717. San Servolo and San Clemente stand only on the ground of their convents. Sacca Sessola, the Tresse fill and the nineteenth-century battery islands of Ex Poveglia, Campalto, Tessera, the Trezze, Fisolo and Carbonera are lagoon; other shorelines are today’s, a placeholder, and Santa Cristina’s modern swimming pool is ground.',
    'Il 1600 circa è ricostruito a ritroso dal 1729 circa con la regola della città. Semplici corpi di fabbrica suggeriscono i complessi religiosi e il Lazzaretto Vecchio, compreso il lungo deposito del 1565. La posizione è ipotetica. Il campanile di San Vitale a Poveglia è tenuto in sospeso, come nel 1500: la tavola di Visentini del 1735–1738 ne è la prima veduta, e nessuna fonte lo data. San Lazzaro, isola ospedaliera medievale con una chiesa di San Leone, sta con la sua estensione anteriore alla colmata del 1815, con posizione e contorno dedotti da quell’area (C), senza il monastero armeno, successivo alla concessione del 1717. San Servolo e San Clemente stanno solo sul terreno dei loro conventi. La Sacca Sessola, la colmata delle Tresse e le isole-batteria ottocentesche di Ex Poveglia, Campalto, Tessera, Trezze, Fisolo e Carbonera sono laguna; le altre rive sono quelle odierne, un segnaposto, e la piscina moderna di Santa Cristina è terreno.'),
}

/**
 * An island area's c. 1600 entry, built back from its c. 1729 input as the city is (scripts/period_city/c1600.py), with
 * its own note, or undefined where the area has no c. 1729 input.
 * @param {keyof typeof islandAreas} areaId
 */
function builtBack(areaId) {
  const entry = inputs[areaId].editions.c1729
  if (!entry) return undefined
  return { ...entry, note: c1600Notes[areaId] }
}

/**
 * The geometry note, grades and sources of an island area's ordinary buildings in an edition.
 * @param {keyof typeof islandAreas} areaId @param {string} eraId
 */
export function islandCoverage(areaId, eraId) {
  const file = `research/data/islands/${areaId}.json`
  // The landmarks an area models in the edition.
  const landmarkIds = areaId === 'minor-islands' ? minorIslandsFeatureIds(eraId) : areaId === 'lido' ? lidoFeatureIds(eraId) : []
  const entry = eraId === 'c1600' ? builtBack(areaId) : inputs[areaId].editions[eraId]
  if (entry) {
    // The edition's dated input: its note, grades and sources are those of every island wall it places.
    return {
      note: bi(entry.note.en, entry.note.it),
      grades: Object.fromEntries(evidenceAttributes.map(attribute => [attribute, entry.grades[attribute]])),
      sourceIds: inputSources(areaId, entry),
      candidateSourceIds: [],
      featureIds: [...landmarkIds, ...(entry.surfaces ?? []).map((/** @type {{id: string}} */ { id }) => `${areaId}-${id}`)],
    }
  }
  if (eraId !== 'today') {
    return {
      note: bi(`No island building stands in this edition until the area’s dated input, ${file}, supplies it. The ground and water are today’s, so later reclamations and lost islands are not yet dated.${eraId === '1997' ? ' The aerial flights near September 1997 have not yet been checked for the islands.' : ''}`,
        `In questa edizione nessun edificio insulare è disegnato finché i dati datati dell’area, ${file}, non la forniscono. Suolo e acque sono quelli odierni, perciò le bonifiche successive e le isole scomparse non sono ancora datate.${eraId === '1997' ? ' I voli aerei vicini al settembre 1997 non sono ancora stati verificati per le isole.' : ''}`),
      grades: Object.fromEntries(evidenceAttributes.map(attribute => [attribute, 'D'])),
      sourceIds: ['today'],
      candidateSourceIds: {
        '1500': ['1500'], c1729: [], '1846': ['cadastre-austrian'], c1863: ['cadastre-austrian'],
        c1886: ['cadastre-austrian'], '1913': ['cadastre-austrian', 'cadastre-italian'],
        '1997': ['mase-orthophoto-1994-1998', 'aerofototeca', 'veneto-edifici-2010'],
      }[eraId] ?? [],
      featureIds: landmarkIds,
    }
  }
  const area = summary.areas[areaId]
  const heights = area.byHeightMethod
  const lidar = heights['lidar-2008'] ?? 0
  const tags = total(heights, ['osm-height', 'osm-levels'])
  const rules = total(heights, ['storey-rule', 'island-type-median', 'lagoon-type-median'])
  const dated = heights['dated-height'] ?? 0
  return {
    note: bi(`Footprints come from the Regione Veneto building survey, updated 2010, with OpenStreetMap outlines of December 2026 where the survey has none (${area.bySource.osm ?? 0} of ${area.drawnWalls} walls). Heights: ${lidar} from the February 2008 LiDAR, ${tags} from OpenStreetMap tags${dated ? `, ${dated} from a dated source` : ''} and ${rules} from the storey rule or the LiDAR median of their building type. Inspect a building for its own grades.`,
      `Le impronte provengono dal rilievo degli edifici della Regione Veneto, aggiornato al 2010, con le sagome OpenStreetMap del dicembre 2026 dove il rilievo non ne ha (${area.bySource.osm ?? 0} muri su ${area.drawnWalls}). Altezze: ${lidar} dal LiDAR del febbraio 2008, ${tags} dagli attributi OpenStreetMap${dated ? `, ${dated} da una fonte datata` : ''} e ${rules} dalla regola dei piani o dalla mediana LiDAR del loro tipo edilizio. Selezionando un edificio se ne vedono i gradi.`),
    grades: Object.fromEntries(evidenceAttributes.map(attribute => [attribute, commonest(area.byGrade[attribute])])),
    sourceIds: ['veneto-edifici-2010', 'osm-islands-2026-12-11', ...(lidar ? ['mase-lidar-2008'] : [])],
    candidateSourceIds: lidar ? [] : ['lidar'],
    featureIds: landmarkIds,
  }
}
