import plan from '../research/data/district-work/dorsoduro-1846-dispositions.json' with { type: 'json' }
import { bilingual as bi } from './evidence-sources.js'
import { appearanceFor } from './period-materials.js'

const sources = Object.fromEntries(Object.entries(plan.sheets).map(([sheet, { reference, url }]) => [
  'dorsoduro-austrian-' + sheet,
  {
    title: bi(`Archivio di Stato di Venezia · Dorsoduro sheet ${sheet} · ${reference}`,
      `Archivio di Stato di Venezia · Dorsoduro foglio ${sheet} · ${reference}`),
    url,
    rights: bi('Austrian cadastral series, 1838–1846. See the archive’s conditions of use.',
      'Serie catastale austriaca, 1838–1846. Si vedano le condizioni d’uso dell’Archivio.'),
  },
]))
const dispositions = Object.fromEntries(Object.entries(plan.sites).map(([id, record]) => [id, {
  ...record,
  volume: 'omitted',
  sourceIds: ['dorsoduro-austrian-' + record.sheet, 'cadastre-1808'],
}]))

export function dorsoduro1846Disposition(eraId, id) {
  if (eraId === '1846' && Object.hasOwn(dispositions, id)) return dispositions[id]
}

/** @type {import('geojson').FeatureCollection} */
export const dorsoduro1846Plan = {
  type: 'FeatureCollection',
  features: Object.entries(plan.sites).flatMap(/** @returns {import('geojson').Feature[]} */ ([id, site]) => {
    if ('locator' in site) return [{ type: 'Feature', properties: { id }, geometry: { type: 'Point', coordinates: site.locator } }]
    if ('shoreline' in site) return [{ type: 'Feature', properties: { id }, geometry: { type: 'LineString', coordinates: site.shoreline } }]
    return []
  }),
}

const comparison = ['cadastre-1808', 'today']
const attributes = {
  footprint: { grade: 'D', sourceIds: comparison, note: bi(
    'The wall follows a modern model outline. Overlap with the 1808 cadastre leaves the individual 1846 wall lines unresolved.',
    'Il muro segue una sagoma moderna del modello. La sovrapposizione con il catasto del 1808 lascia incerto il perimetro del singolo edificio nel 1846.') },
  height: { grade: 'D', sourceIds: [], note: bi(
    'The modeled wall height is schematic. The individual eaves height in 1846 remains unverified.',
    'L’altezza del muro nel modello è schematica. La quota di gronda del singolo edificio nel 1846 resta da verificare.') },
  roof: { grade: 'D', sourceIds: [], note: bi(
    'The model generates the roof from the proxy outline. The individual roof form, height, ridge and covering in 1846 remain unverified.',
    'Il modello genera il tetto dalla sagoma indicativa. Forma, altezza, colmo e manto della singola copertura nel 1846 restano da verificare.') },
  appearance: { grade: 'D', sourceIds: [], note: bi(
    'The individual finishes, opening positions and storey count in 1846 remain unverified.',
    'Finiture, posizione delle aperture e numero di piani del singolo edificio nel 1846 restano da verificare.') },
  date: { grade: 'D', sourceIds: ['cadastre-1808', 'cadastre-austrian'], note: bi(
    'The model displays this proxy in 1846. The individual building’s date and continuity from the 1808 parcel remain unresolved.',
    'Il modello mostra questa sagoma indicativa nel 1846. Restano da verificare la data del singolo edificio e la continuità con la particella del 1808.') },
}

export const dorsoduro1846Ordinary = {
  edition: '1846',
  area: 'dorsoduro',
  label: bi('Ordinary building', 'Edificio ordinario'),
  note: bi('The frozen Dorsoduro sample compares the original modern outlines with the 1808 cadastre. Six records also show later findings from the Austrian sheets and how they changed the 1846 map.',
    'Il campione fisso di Dorsoduro confronta le sagome moderne originarie con il catasto del 1808. Sei schede riportano anche i riscontri successivi sui fogli austriaci e le relative modifiche alla mappa del 1846.'),
  sources,
  dispositions,
  profiles: {
    block: {
      ids: [
        'osm-19269850-1b12e2e3818d1058',
        'osm-19269730-8e83b8d237f599bc',
        'osm-18047380-28753c206372b354',
        'osm-18047380-908f3e9ca01f1eef',
        'osm-19269730-7b38c7875cbfa81e',
        'osm-19269730-10cd76621cb32eca',
        'osm-20804300-8dabc2798fe59aa9',
        'osm-19269730-f79c2941a3fbb3e6',
        'osm-18047380-bc349a8121f669c7',
        'osm-19269730-a8a3e1ec5a5c7093',
        'osm-19269730-9414ed4270bcb886',
        'osm-1388438570-08f92d28b0e6a782',
        'osm-18047380-26f328262777d808',
        'osm-20901570-ccdcce7d0c35b5a6',
        'osm-18047380-30acb77f76b7abb8',
        'osm-19269730-9c133a0475c22f24',
        'osm-19269730-08b2ddeefc0e4c0b',
        'osm-18047380-7251f71583b6facb',
        'osm-8180401322-029202a202400220',
        'osm-18047380-12a868aea2e4a0d3',
        'osm-19269730-e725445c697125f8',
        'osm-20804400-a310e352b4b4e62b',
        'osm-19269730-723f4768be2c176d',
        'osm-19269730-7ca39d83c8e41c46',
      ],
      attributes: {
        position: { grade: 'C', sourceIds: comparison, note: bi(
          'Most of this modern outline overlaps mapped built area in 1808. This supports an approximate position at block scale.',
          'Gran parte di questa sagoma moderna coincide con aree edificate cartografate nel 1808. Il confronto indica una posizione approssimativa a scala d’isolato.') },
        ...attributes,
      },
    },
    disputed: {
      ids: [
        'osm-918676790-eab8851370d77912',
        'osm-1388413090-8089bb8fb4fe4e99',
        'osm-19269730-8ec069ed9a82285c',
        'osm-18047380-5de24e257b730fcc',
        'osm-18047380-0d31956532b3c7d0',
        'osm-19269850-2ae5f2658f045afe',
      ],
      attributes: {
        position: { grade: 'D', sourceIds: comparison, note: bi(
          'Little or none of the original modern outline overlapped mapped built area in 1808. See the individual Austrian sheet finding for the 1846 map.',
          'La sagoma moderna originaria coincideva in misura ridotta o nulla con aree edificate nel 1808. Per la mappa del 1846 si veda il riscontro sul foglio austriaco nella singola scheda.') },
        ...attributes,
        footprint: { grade: 'D', sourceIds: comparison, note: bi(
          'The original audit used the modern proxy outline. Its grade describes that outline.',
          'La verifica originaria usava la sagoma moderna indicativa. Il grado si riferisce a quella sagoma.') },
        date: { grade: 'D', sourceIds: ['cadastre-1808', 'cadastre-austrian'], note: bi(
          'The original audit left the construction date of the modern volume unresolved.',
          'La verifica originaria lasciava incerta la data di costruzione del volume moderno.') },
      },
    },
  },
}

export function dorsoduro1846Palette() {
  const { wall, trim, roof } = appearanceFor('1846')
  const context = bi('Illustrative edition palette. The material of this building remains unverified.',
    'Tavolozza indicativa dell’edizione. Il materiale del singolo edificio resta da verificare.')
  return {
    wall: { ...wall, note: context },
    trim: { ...trim, note: context },
    roof: { ...roof, note: bi(
      'Clay tiles illustrate the period palette. The covering of this individual roof in 1846 remains unverified.',
      'I coppi in cotto illustrano la tavolozza dell’epoca. Il manto della singola copertura nel 1846 resta da verificare.') },
  }
}
