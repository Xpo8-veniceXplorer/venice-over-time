import { camerlenghiSource } from './camerlenghi-1913.js'
import { evidenceEditionIds } from './city-evidence.js'

/** @typedef {{en: string, it: string}} Localized */
/** @typedef {{name: string, facade: Localized, roof?: Localized, model?: Localized}} RightBankFrontage */

const edition = evidenceEditionIds.indexOf('1913')

export const dolfin1913 = {
  edition: '1913',
  wallId: 'osm-19269730-821931ceb79590b1',
  // Canal edge matched to OSM way 240919686 in the A 4 012 sightline study.
  // Exact endpoints of the 1913 proxy in canonical tile 16/35013/23461.
  edge: /** @type {[[number, number], [number, number]]} */ ([
    [12.335963398218155, 45.43962244735374],
    [12.336058616638184, 45.439503881223544],
  ]),
}

export const rightBankAutochrome = {
  title: {
    en: `${camerlenghiSource.title} · October 1912 · ${camerlenghiSource.inventory}`,
    it: `${camerlenghiSource.title} · ottobre 1912 · ${camerlenghiSource.inventory}`,
  },
  url: camerlenghiSource.url,
  rights: {
    en: `Archives de la Planète, Département des Hauts-de-Seine, musée Albert-Kahn · ${camerlenghiSource.rights}`,
    it: `Archives de la Planète, Département des Hauts-de-Seine, musée Albert-Kahn · ${camerlenghiSource.rights}`,
  },
}

export const rightBankComparison = {
  title: {
    en: 'Grand Canal from Rialto Bridge, 1927 · comparison of the façades',
    it: 'Canal Grande dal ponte di Rialto, 1927 · confronto dei prospetti',
  },
  url: 'https://commons.wikimedia.org/wiki/File:Kil%C3%A1t%C3%A1s_a_Rialto_h%C3%ADdr%C3%B3l_a_Canal_Grande-ra,_h%C3%A1tt%C3%A9rben_a_Santi_Apostoli_templom_tornya._Fortepan_6842.jpg',
  rights: {
    en: 'FOTO:FORTEPAN / Kurutz Márton · CC BY-SA 3.0',
    it: 'FOTO:FORTEPAN / Kurutz Márton · CC BY-SA 3.0',
  },
}

// Only the canal-facing portions seen in the autochrome are described here.
/** @type {Map<string, RightBankFrontage>} */
const frontages = new Map([
  ['osm-19269730-c711f427fe6cb9bd', {
    name: 'Ca’ da Mosto',
    facade: {
      en: 'Dark rectangular upper openings and pale horizontal bands appear above the lower arcaded openings. Shade and canal traffic partly obscure the base.',
      it: 'Sopra le arcate dei piani inferiori si vedono aperture rettangolari scure e fasce orizzontali chiare. L’ombra e le imbarcazioni nascondono in parte il piede del prospetto.',
    },
  }],
  [dolfin1913.wallId, {
    name: 'Palazzo Dolfin',
    facade: {
      en: 'The visible strip beside Ca’ da Mosto shows tall, narrow arched openings in two rows, a muted brown-grey surface and a pale corner strip.',
      it: 'Il tratto visibile accanto a Ca’ da Mosto mostra due file di aperture alte e strette ad arco, una superficie di tono grigio-bruno smorzato e una fascia chiara all’angolo.',
    },
    model: {
      en: 'The 3D view fits these details to the registered canal-facing strip of the schematic atlas wall. The shades and dimensions are illustrative.',
      it: 'La vista 3D riproduce questi dettagli sul tratto del muro schematico dell’atlante corrispondente al prospetto sul canale. Le tinte e le dimensioni sono indicative.',
    },
    roof: {
      en: 'The silhouette of a raised, roofed structure is visible above the eaves. Its exact position, dimensions, construction and covering are uncertain.',
      it: 'Sopra la gronda si staglia la sagoma di una struttura rialzata e coperta. Restano incerti la posizione esatta, le dimensioni, la struttura e il manto di copertura.',
    },
  }],
  ['osm-20223010-6caf6755ebc17357', {
    name: 'Palazzo Benvenuti',
    facade: {
      en: 'Toward the right of the plate, pale piers frame the shadowed canal-level portico. Narrow upper openings are visible above these bays. The full extent on the right is uncertain.',
      it: 'Verso il margine destro della lastra, pilastri chiari scandiscono il portico in ombra a livello del canale. Sopra queste campate si vedono aperture strette. L’estensione del prospetto verso destra resta incerta.',
    },
  }],
])

/**
 * @param {string} eraId
 * @param {{building_id?: string, tier?: string, base?: number, first?: number, last?: number, dolfinFrontage?: boolean}} properties
 */
export function rightBankFrontageFor(eraId, { building_id, tier, base, first, last, dolfinFrontage }) {
  if (eraId !== '1913' || tier !== 'wall' || base !== 0 || !(first <= edition && last >= edition)) return undefined
  if (building_id === dolfin1913.wallId && !dolfinFrontage) return undefined
  return frontages.get(building_id)
}
