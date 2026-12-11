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

/**
 * The dated land and water of the island inputs, as surface revisions under the IDs the bake gives them
 * (`<area>-<surface id>`), each spanning the editions that draw it, with the surface's own grades.
 * @type {Record<string, {area: string, first: number, last: number, label: {en: string, it: string}, sourceIds: string[],
 *   events: never[], note: {en: string, it: string}, grades: Record<string, string>, attributes: Record<string, any>,
 *   editions: Record<string, {grades: Record<string, string>, attributes: Record<string, any>}>, inputEditions: string[]}>}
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
    for (const [eraId, entry] of Object.entries(input.editions)) {
      const edition = editionSlot(eraId)
      for (const surface of entry.surfaces ?? []) {
        const id = `${areaId}-${surface.id}`
        const known = revisions[id]
        const sourceIds = [...new Set([...(known?.sourceIds ?? []), ...inputSources(areaId, entry)])]
        const grades = { ...flatGrades, ...surface.grades }
        const attributes = Object.fromEntries(Object.entries(grades).filter(([, grade]) => grade === 'N')
          .map(([attribute]) => [attribute, { grade: 'N', sourceIds, note: notApplicable }]))
        revisions[id] = {
          area: areaId, first: Math.min(known?.first ?? edition, edition), last: Math.max(known?.last ?? edition, edition),
          label: surface.label ?? bi(`Dated ${surface.kind}`, `Superficie datata (${surface.kind})`),
          sourceIds, events: [], note: surface.note ?? entry.note, grades, attributes,
          // A surface the input repeats in several editions keeps each edition's own grades. Its range can span an
          // edition the input does not name, such as c. 1600 between 1500 and c. 1729, so the editions are listed.
          editions: { ...known?.editions, [eraId]: { grades, attributes } },
          inputEditions: [...(known?.inputEditions ?? []), eraId],
        }
      }
    }
  }
  return revisions
}

/**
 * The geometry note, grades and sources of an island area's ordinary buildings in an edition.
 * @param {keyof typeof islandAreas} areaId @param {string} eraId
 */
export function islandCoverage(areaId, eraId) {
  const file = `research/data/islands/${areaId}.json`
  // The landmarks an area models in the edition.
  const landmarkIds = areaId === 'minor-islands' ? minorIslandsFeatureIds(eraId) : []
  const entry = inputs[areaId].editions[eraId]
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
  if (eraId === 'c1600') {
    // c. 1600 is built back from c. 1729 in the city alone (scripts/period_city/c1600.py).
    return {
      note: bi(`c. 1600 is built back from c. 1729 in the city only, and the area’s dated input, ${file}, names no c. 1600 state, so no island building or model stands here. The ground and water are today’s. Building this area for c. 1600 is an open question (c1600-islands).`,
        `Il 1600 circa è ricostruito a ritroso dal 1729 circa solo per la città, e i dati datati dell’area, ${file}, non indicano uno stato del 1600 circa, perciò qui non sorge alcun edificio o modello insulare. Suolo e acque sono quelli odierni. La costruzione di quest’area per il 1600 circa è una questione aperta (c1600-islands).`),
      grades: Object.fromEntries(evidenceAttributes.map(attribute => [attribute, 'D'])),
      sourceIds: ['today'],
      candidateSourceIds: ['c1600', 'c1600-arzenti'],
      featureIds: landmarkIds,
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
  return {
    note: bi(`Footprints come from the Regione Veneto building survey, updated 2010, with OpenStreetMap outlines of December 2026 where the survey has none (${area.bySource.osm ?? 0} of ${area.drawnWalls} walls). Heights: ${lidar} from the February 2008 LiDAR, ${tags} from OpenStreetMap tags and ${rules} from the storey rule or the LiDAR median of their building type. Inspect a building for its own grades.`,
      `Le impronte provengono dal rilievo degli edifici della Regione Veneto, aggiornato al 2010, con le sagome OpenStreetMap del dicembre 2026 dove il rilievo non ne ha (${area.bySource.osm ?? 0} muri su ${area.drawnWalls}). Altezze: ${lidar} dal LiDAR del febbraio 2008, ${tags} dagli attributi OpenStreetMap e ${rules} dalla regola dei piani o dalla mediana LiDAR del loro tipo edilizio. Selezionando un edificio se ne vedono i gradi.`),
    grades: Object.fromEntries(evidenceAttributes.map(attribute => [attribute, commonest(area.byGrade[attribute])])),
    sourceIds: ['veneto-edifici-2010', 'osm-islands-2026-12-11', ...(lidar ? ['mase-lidar-2008'] : [])],
    candidateSourceIds: lidar ? [] : ['lidar'],
    featureIds: landmarkIds,
  }
}
