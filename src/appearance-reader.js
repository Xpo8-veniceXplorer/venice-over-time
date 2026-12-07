import facadeTypes from '../research/data/facade-types.json' with { type: 'json' }
import { periodAppearanceSources } from './period-materials.js'
import { escape as h } from './markup.js'

const words = {
  en: {
    title: 'Materials, colour and façade',
    observed: 'Observed',
    bridgeTitle: 'Bridge material and colour',
    bridgeFields: { wall: 'Visible bridge material', colour: 'Bridge colour' },
    fields: { wall: 'Wall material', trim: 'Trim material', roof: 'Roof material', colour: 'Wall colour', facade: 'Façade type',
      foundation: 'Southwest foundation material', foundationColour: 'Foundation display colour', floor: 'Hall floor material',
      upperWall: 'Upper wall material', surface: 'Material indicated by the marker', tread: 'Stair tread material', treadColour: 'Tread display colour' },
    grades: { A: 'Measured', B: 'Depicted', C: 'Inferred', D: 'Placeholder' },
    inferredColour: 'Illustrative colour inferred from period materials and finishes.',
    illustrativeFinish: 'Illustrative finish inferred from frontage types around Rialto. The finish of this building remains unknown.',
  },
  it: {
    title: 'Materiali, colore e facciata',
    observed: 'Osservato',
    bridgeTitle: 'Materiale e colore del ponte',
    bridgeFields: { wall: 'Materiale visibile del ponte', colour: 'Colore del ponte' },
    fields: { wall: 'Materiale dei muri', trim: 'Materiale delle cornici', roof: 'Materiale della copertura', colour: 'Colore dei muri', facade: 'Tipo di facciata',
      foundation: 'Materiale della fondazione sud-occidentale', foundationColour: 'Tinta illustrativa della fondazione', floor: 'Materiale del pavimento dell’aula',
      upperWall: 'Materiale dell’alzato superiore', surface: 'Materiale indicato dal segno in pianta', tread: 'Materiale delle pedate', treadColour: 'Tinta illustrativa delle pedate' },
    grades: { A: 'Misurato', B: 'Raffigurato', C: 'Inferito', D: 'Segnaposto' },
    inferredColour: 'Tinta indicativa dedotta dai materiali e dalle finiture dell’epoca.',
    illustrativeFinish: 'Finitura indicativa dedotta dai tipi di facciata attorno a Rialto. La finitura di questo edificio resta sconosciuta.',
  },
}

/** @type {Record<keyof typeof import('./period-materials.js').periodMaterials, [string, string]>} */
const materialNames = {
  unspecified: ['Unknown material', 'Materiale ignoto'],
  timber: ['Timber', 'Legno'],
  'wattle-and-daub': ['Wattle and daub', 'Graticcio e terra'],
  'reed-thatch': ['Reed thatch', 'Cannuccia di palude'],
  'straw-thatch': ['Straw thatch', 'Copertura in paglia'],
  'plastered-timber': ['Plastered timber', 'Legno intonacato'],
  masonry: ['Masonry', 'Muratura'],
  'compacted-clay': ['Compacted clay', 'Argilla battuta'],
  'yellow-clay-make-up': ['Yellow clay make-up', 'Riporto di argilla gialla'],
  shingle: ['Wood shingles', 'Scandole di legno'],
  'reused-roman-brick': ['Reused Roman brick', 'Laterizi romani di reimpiego'],
  'roman-road-paving': ['Roman stone paving', 'Basolato romano'],
  'reused-marly-limestone': ['Reused marly limestone', 'Calcare marnoso di reimpiego'],
  'woven-branches': ['Woven branches', 'Rami intrecciati'],
  'hearth-stone-brick-clay': ['Stone, brick fragments and burnt clay', 'Pietra, frammenti di laterizi e argilla bruciata'],
  'reused-trachyte-paving': ['Reused trachyte paving blocks', 'Basoli in trachite di reimpiego'],
  'altinella-brick': ['Altinella brick', 'Mattoni altinelle'],
  'gothic-brick': ['Gothic brick', 'Laterizi gotici'],
  'roman-flanged-roof-tile': ['Roman flanged roof tiles (tegulae)', 'Tegole romane ad alette (tegulae)'],
  'clay-roof-tile': ['Clay roof tiles', 'Coppi in cotto'],
  'euganean-stone': ['Euganean stone', 'Pietra euganea'],
  marble: ['Marble', 'Marmo'],
  lead: ['Lead', 'Piombo'],
  'istrian-stone': ['Istrian stone', 'Pietra d’Istria'],
  'verona-red-stone': ['Verona red stone', 'Rosso di Verona'],
  regalzier: ['Regalzier', 'Regalzier'],
  'lime-plaster': ['Lime plaster', 'Intonaco a calce'],
  cocciopesto: ['Cocciopesto', 'Cocciopesto'],
  mosaic: ['Mosaic', 'Mosaico'],
  marmorino: ['Marmorino', 'Marmorino'],
  iron: ['Iron', 'Ferro'],
  'patinated-bronze': ['Patinated bronze', 'Bronzo patinato'],
  'sheet-metal': ['Sheet metal', 'Lamiera'],
  'prefabricated-reinforced-concrete': ['Prefabricated reinforced concrete', 'Calcestruzzo armato prefabbricato'],
  'gilded-copper': ['Gilded copper', 'Rame dorato'],
}

const facadeNames = {
  'recessed-campanile-face': ['Bell-tower face with blind arches', 'Prospetto di campanile con arcate cieche'],
  'palladian-temple-front': ['Palladian temple front', 'Fronte di tempio palladiano'],
  none: ['No façade type assigned', 'Nessun tipo di facciata assegnato'],
  'lagoon-house': ['Early lagoon house', 'Casa delle prime epoche lagunari'],
  'veneto-byzantine-arcade': ['Veneto-Byzantine arcade', 'Arcata veneto-bizantina'],
  'romanesque-house': ['Romanesque house', 'Casa romanica'],
  'gothic-house': ['Gothic house', 'Casa gotica'],
  'early-modern-house': ['Early modern house', 'Casa di età moderna'],
  'modern-house': ['Modern house', 'Casa contemporanea'],
  'rialto-timber-bridge': ['Timber Rialto bridge', 'Ponte di Rialto in legno'],
  'rialto-stone-bridge': ['Stone Rialto bridge', 'Ponte di Rialto in pietra'],
  'fregnan-lot-1-panels': ['Ex-Fregnan Lot 1 panelled façade', 'Facciata a pannelli del lotto 1 ex Fregnan'],
  'nineteenth-century-domestic-frontage': ['19th-century domestic frontage', 'Fronte residenziale ottocentesco'],
  'historic-domestic-frontage': ['Historic domestic frontage', 'Fronte residenziale storico'],
  'residential-frontage': ['Residential frontage', 'Fronte residenziale'],
  'residential-block': ['Residential block', 'Corpo residenziale'],
  'sacca-fisola-housing': ['Sacca Fisola estate housing', 'Edilizia residenziale di Sacca Fisola'],
  ...Object.fromEntries(Object.entries(facadeTypes.types).map(([type, { label }]) => [type, [label.en, label.it]])),
}

/** @typedef {ReturnType<typeof import('./period-materials.js').appearanceFor>} Appearance */
/** @typedef {keyof Appearance} AppearanceField */

/**
 * @param {Appearance['wall']['sourceIds']} ids
 * @param {'en' | 'it'} locale
 */
function sourceLinks(ids, locale) {
  return ids.map(id => {
    const { url, title } = periodAppearanceSources[id]
    const label = h(title[locale])
    return `<li>${url.startsWith('https://')
      ? `<a href="${h(url)}" target="_blank" rel="noopener noreferrer">${label}</a>` : label}</li>`
  }).join('')
}

/**
 * @param {Partial<Appearance>} appearance
 * @param {'en' | 'it'} locale
 * @param {AppearanceField[]} [fields]
 * @param {boolean} [bridge]
 */
export function appearanceSection(appearance, locale, fields = ['wall', 'trim', 'roof', 'colour', 'facade'], bridge = false) {
  fields = fields.filter(field => appearance[field])
  if (!fields.length) return ''
  const t = words[locale]
  const language = locale === 'it' ? 1 : 0
  const labels = bridge ? { ...t.fields, ...t.bridgeFields } : t.fields
  return `<details data-appearance-evidence><summary>${h(bridge ? t.bridgeTitle : t.title)}</summary>
    <dl class="attribute-grades">${fields.map(field => {
      const { value, grade, sourceIds, illustrative, note: evidenceNote } = appearance[field]
      const colour = ['colour', 'foundationColour', 'treadColour'].includes(field)
      let label = h(value)
      if (field === 'facade') label = h(facadeNames[value][language])
      else if (!colour) label = h(materialNames[value][language])
      else if (/^#[0-9a-f]{6}$/i.test(value)) {
        label = `<span class="grade-key"><i style="background:${value}" aria-hidden="true"></i>${h(value)}</span>`
      }
      const note = evidenceNote?.[locale] ?? (illustrative ? t.illustrativeFinish : colour && grade === 'C' ? t.inferredColour : '')
      const gradeLabel = field === 'foundation' && grade === 'A' ? t.observed : t.grades[grade]
      return `<div><dt>${h(labels[field])}</dt><dd><details>
        <summary>${label} · ${h(grade)} · ${h(gradeLabel)}</summary>
        ${note ? `<p>${h(note)}</p>` : ''}
        <ul>${sourceLinks(sourceIds, locale)}</ul></details></dd></div>`
    }).join('')}</dl></details>`
}
