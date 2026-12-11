// The five island production areas and the ordinary-building coverage of each area–edition
// (research/notes/city/islands-bake.md). Today rests on the island stock of scripts/island-stock.py; every earlier
// edition draws no island building until the area's dated input, research/data/islands/<area>.json, supplies it, and
// then takes that entry's note, grades and sources.
import summary from '../research/data/period-city/island-stock-summary.json' with { type: 'json' }
import murano from '../research/data/islands/murano.json' with { type: 'json' }
import buranoTorcello from '../research/data/islands/burano-torcello.json' with { type: 'json' }
import santErasmo from '../research/data/islands/sant-erasmo.json' with { type: 'json' }
import lido from '../research/data/islands/lido.json' with { type: 'json' }
import minorIslands from '../research/data/islands/minor-islands.json' with { type: 'json' }
import { addReference, bilingual as bi } from './evidence-sources.js'
import { evidenceAttributes, evidenceEditionIds } from './evidence-editions.js'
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

/** @typedef {{ en: string, it: string }} Text */
/** @typedef {{ id: string, kind: string, label?: Text, note?: Text, grades?: Record<string, string> }} DatedSurface */
/** @typedef {{ grades: Record<string, string>, sources: { id: string, title: string, url: string }[], note: Text, surfaces?: DatedSurface[] }} DatedEntry */
/** Each area's dated input, by edition (research/notes/city/islands-bake.md#the-dated-input). */
const inputs = /** @type {Record<keyof typeof islandAreas, { editions: Record<string, DatedEntry> }>} */ (/** @type {unknown} */ ({
  murano, 'burano-torcello': buranoTorcello, 'sant-erasmo': santErasmo, lido, 'minor-islands': minorIslands,
}))
/** The landmarks each area models in an edition. */
const detailedParts = { 'minor-islands': minorIslandsFeatureIds }
for (const { editions } of Object.values(inputs)) {
  for (const entry of Object.values(editions)) {
    for (const { id, title, url } of entry.sources) addReference(id, title, new URL(url).hostname.replace(/^www\./, ''), url)
  }
}
const kinds = {
  water: bi('Dated lagoon water', 'Acqua lagunare datata'), land: bi('Dated land', 'Terra datata'),
  reclaimed: bi('Made ground', 'Terreno di riporto'), garden: bi('Dated garden', 'Orto datato'),
}

/**
 * Each area's dated land and water as surface revisions (public/city/revisions.geojson), keyed as the bake keys them,
 * `<area>-<surface id>`, with the entry's sources and the surface's own label, note and grades where it gives them.
 */
export const islandRevisions = Object.fromEntries(Object.entries(inputs).flatMap(([area, { editions }]) =>
  Object.entries(editions).flatMap(([eraId, entry]) => (entry.surfaces ?? []).map(surface => {
    const edition = evidenceEditionIds.indexOf(eraId)
    return [`${area}-${surface.id}`, {
      area, first: edition, last: edition, label: surface.label ?? kinds[/** @type {keyof typeof kinds} */ (surface.kind)],
      sourceIds: entry.sources.map(({ id }) => id), events: [], note: surface.note ?? entry.note, grades: surface.grades ?? entry.grades,
    }]
  }))))

// Grades run from A to D; a tie takes the weaker grade.
const commonest = (/** @type {Record<string, number>} */ counts) =>
  Object.entries(counts).sort(([a, m], [b, n]) => n - m || b.localeCompare(a))[0]?.[0] ?? 'D'

/** @param {Record<string, number>} counts @param {string[]} keys */
const total = (counts, keys) => keys.reduce((sum, key) => sum + (counts[key] ?? 0), 0)

/**
 * The geometry note, grades and sources of an island area's ordinary buildings in an edition.
 * @param {keyof typeof islandAreas} areaId @param {string} eraId
 */
export function islandCoverage(areaId, eraId) {
  const file = `research/data/islands/${areaId}.json`
  const edition = evidenceEditionIds.indexOf(eraId)
  const featureIds = [...detailedParts[/** @type {keyof typeof detailedParts} */ (areaId)]?.(eraId) ?? [],
    ...Object.keys(islandRevisions).filter(id => islandRevisions[id].area === areaId && islandRevisions[id].first === edition)]
  const candidateSourceIds = [['1500'], [], ['cadastre-austrian'], ['cadastre-austrian'], ['cadastre-austrian'],
    ['cadastre-austrian', 'cadastre-italian'], ['mase-orthophoto-1994-1998', 'aerofototeca', 'veneto-edifici-2010'], []][evidenceEditionIds.indexOf(eraId)]
  const entry = inputs[areaId].editions[eraId]
  if (entry) {
    // The area's dated input supplies the edition: its note, grades and sources describe the walls it places.
    return { note: entry.note, grades: entry.grades, sourceIds: entry.sources.map(({ id }) => id), candidateSourceIds, featureIds }
  }
  if (eraId !== 'today') {
    return {
      note: bi(`No island building stands in this edition until the area’s dated input, ${file}, supplies it. The ground and water are today’s, so later reclamations and lost islands are not yet dated.${eraId === '1997' ? ' The aerial flights near September 1997 have not yet been checked for the islands.' : ''}`,
        `In questa edizione nessun edificio insulare è disegnato finché i dati datati dell’area, ${file}, non la forniscono. Suolo e acque sono quelli odierni, perciò le bonifiche successive e le isole scomparse non sono ancora datate.${eraId === '1997' ? ' I voli aerei vicini al settembre 1997 non sono ancora stati verificati per le isole.' : ''}`),
      grades: Object.fromEntries(evidenceAttributes.map(attribute => [attribute, 'D'])),
      sourceIds: ['today'],
      candidateSourceIds,
      featureIds,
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
    featureIds,
  }
}
