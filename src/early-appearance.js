// Representative roofs fit a selected existing part of each schematic group.
// The low/working samples sit on terrain that the high scenario classifies as marsh.
const ordinaryRoofs = {
  c1200: {
    'medieval-rialto-market-early': { part: 0, material: 'shingle' },
    'medieval-san-polo-early': { part: 3, material: 'shingle' },
    'medieval-san-marco-mercatoria-early': { part: 0, material: 'shingle' },
    'medieval-santa-croce-early': { part: 1, material: 'shingle' },
    'medieval-cannaregio-early': { part: 0, material: 'straw-thatch' },
    'medieval-castello-early': { part: 1, material: 'shingle' },
    'medieval-dorsoduro-early': { part: 0, material: 'clay-roof-tile', marshAtHigh: true },
    'medieval-giudecca-early': { part: 1, material: 'shingle' },
  },
  c1346: {
    'medieval-rialto-market-late': { part: 0, material: 'clay-roof-tile' },
    'medieval-san-polo-late': { part: 0, material: 'clay-roof-tile', marshAtHigh: true },
    'medieval-san-marco-mercatoria-late': { part: 1, material: 'clay-roof-tile' },
    'medieval-santa-croce-late': { part: 2, material: 'clay-roof-tile' },
    'medieval-cannaregio-late': { part: 0, material: 'clay-roof-tile' },
    'medieval-castello-late': { part: 2, material: 'clay-roof-tile' },
    'medieval-dorsoduro-late': { part: 0, material: 'clay-roof-tile' },
    'medieval-giudecca-late': { part: 0, material: 'clay-roof-tile' },
  },
}

/** @returns {{part: number, material: import('./period-materials.js').MaterialId, marshAtHigh?: boolean} | undefined} */
export function ordinaryEarlyRoof(eraId, id) {
  return Object.hasOwn(ordinaryRoofs, eraId) && Object.hasOwn(ordinaryRoofs[eraId], id) ? ordinaryRoofs[eraId][id] : undefined
}

/** @returns {Partial<import('./period-materials.js').Appearance> | undefined} */
export function ordinaryEarlyAppearance(eraId, id) {
  const sample = ordinaryEarlyRoof(eraId, id)
  if (!sample) return
  const sourceIds = /** @type {import('./period-materials.js').SourceId[]} */ (['dorigo-buildings'])
  const castello = id === 'medieval-castello-late'
  return {
    ...(castello && { colour: {
      value: '#a8624c', grade: 'D', sourceIds: /** @type {import('./period-materials.js').SourceId[]} */ (['period-appearance-plan']),
      illustrative: true, note: {
        en: 'The wall and roof shades are illustrative. The exterior finishes of individual houses remain unknown.',
        it: 'Le tinte di pareti e tetti sono indicative. Restano ignote le finiture esterne delle singole case.',
      },
    } }),
    wall: { value: eraId === 'c1200' ? 'timber' : 'gothic-brick', grade: 'C', sourceIds, note: {
      en: 'A representative wall material for this group. The material of an individual building and any exterior finish remain unknown.',
      it: 'Materiale murario esemplificativo per questo gruppo. Restano ignoti il materiale dei singoli edifici e le eventuali finiture esterne.',
    } },
    roof: {
      value: sample.material,
      grade: 'C',
      sourceIds: id === 'medieval-dorsoduro-early' ? [...sourceIds, 'niero-san-gregorio-housing'] : sourceIds,
      note: {
        en: 'One existing schematic volume illustrates a period covering. Its profile, colour and position within the group are illustrative. The share of roofs with this covering is unknown.' +
          (sample.marshAtHigh ? ' The example is omitted in the high-water scenario, where the model shows marsh.' : ''),
        it: 'Un volume schematico già presente illustra una copertura dell’epoca. Profilo, tinta e posizione nel gruppo sono indicativi. La quota dei tetti con questa copertura resta ignota.' +
          (sample.marshAtHigh ? ' L’esempio è omesso nello scenario di acqua alta, in cui il modello indica una barena.' : ''),
      },
    },
  }
}
