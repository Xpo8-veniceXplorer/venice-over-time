import rules from '../research/data/roof-fitting-rules.json' with { type: 'json' }
import { dieciSaviChimney } from './dieci-savi-chimney.js'
import { escape as h } from './template.js'

const bi = (en, it) => ({ en, it })
const mounting = bi(
  'The atlas uses the mapped frontage group and a baked proxy roof. Exact chimney position, dimensions and finish remain uncertain.',
  'L’atlante usa il gruppo di fronti cartografato e un tetto del modello. Restano incerte la posizione esatta, le dimensioni e la finitura del comignolo.',
)

/** @typedef {import('./roof-fittings.js').RoofFittingPlacement} RoofFittingPlacement */

/** @type {Omit<RoofFittingPlacement, 'roofZ'>[]} */
export const carpaccioChimneys = rules.carpaccio.map(row => ({
  featureId: row.featureId, recordId: row.id, kind: 'chimney',
  form: /** @type {RoofFittingPlacement['form']} */ (row.form),
  coordinate: /** @type {[number, number]} */ (row.coordinate), bearing: row.bearing,
  width: row.dimensions[0], depth: row.dimensions[1], height: row.dimensions[2], editions: [row.edition],
}))

/** @param {string} eraId @param {RoofFittingPlacement} placement */
export function roofFittingEvidence(eraId, placement) {
  const { featureId, recordId, kind } = placement
  const form = rules.forms[placement.form ?? (kind === 'altana' ? 'timber-deck' : 'flared-square')]
  const depicted = rules.carpaccio.find(row => row.id === recordId && row.edition === eraId)
  const dieciSavi = eraId === 'today' && featureId === dieciSaviChimney.featureId
  const id = recordId ?? featureId
  if (depicted) return { id, featureId, label: depicted.label, grades: depicted.grades,
    note: depicted.note, limits: mounting, sourceIds: depicted.sourceIds }
  if (dieciSavi) return {
    id, featureId,
    label: bi('Palazzo dei Dieci Savi, bridge-end chimney', 'Palazzo dei Dieci Savi, comignolo presso il ponte'),
    grades: { position: 'B', footprint: 'C', height: 'C', roof: 'C', appearance: 'B', date: 'B' },
    note: bi('The 2024 photograph shows the chimney near the canal-facing corner beside the bridge.',
      'La fotografia del 2024 mostra il comignolo presso l’angolo sul canale accanto al ponte.'),
    limits: bi('The model dimensions and exact mounting height are estimated.',
      'Le dimensioni del modello e la quota esatta d’appoggio sono stimate.'),
    sourceIds: ['dieci-savi-photo'],
  }
  return { id, featureId, label: form.label, grades: rules.placement.grades, note: form.note,
    limits: rules.placement.note, sourceIds: [...new Set([...rules.editions[eraId].sourceIds, ...form.sourceIds])] }
}

const labels = {
  position: bi('Position', 'Posizione'), footprint: bi('Footprint', 'Impronta'),
  height: bi('Height', 'Altezza'), roof: bi('Roof mounting', 'Appoggio sul tetto'),
  appearance: bi('Appearance', 'Aspetto'), date: bi('Date', 'Data'),
}

/** @param {string} eraId @param {{roofFitting?: ReturnType<typeof roofFittingEvidence>}} properties */
export function roofFittingCard(eraId, properties, locale) {
  const record = properties.roofFitting
  if (!record) return ''
  const { id, featureId, label, grades, note, limits, sourceIds } = record
  const links = sourceIds.map(sourceId => {
    const { title, url } = rules.sources[sourceId]
    return `<li><a href="${h(url)}" target="_blank" rel="noopener">${h(title[locale])}</a></li>`
  }).join('')
  const heading = locale === 'it' ? 'Fonti' : 'Sources'
  return `<section data-roof-fitting-record>
    <h3>${h(label[locale])}</h3><p class="record-id">${h([eraId, id, ...(id === featureId ? [] : [featureId])].join(' / '))}</p>
    <p>${h(note[locale])} ${h(limits[locale])}</p>
    <dl class="attribute-grades">${Object.entries(grades).map(([key, grade]) =>
    `<div><dt>${h(labels[key][locale])}</dt><dd>${h(grade)}</dd></div>`).join('')}</dl>
    <h3>${heading}</h3><ul>${links}</ul></section>`
}
