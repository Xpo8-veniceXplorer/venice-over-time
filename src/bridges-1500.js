// The ordinary bridges of the 1500 edition, read on de' Barbari's woodcut, one file per area.
// research/notes/city/bridges-1500.md describes the fields.
import cannaregio from '../research/data/period-city/bridges-1500/cannaregio.json' with { type: 'json' }
import castello from '../research/data/period-city/bridges-1500/castello.json' with { type: 'json' }
import dorsoduro from '../research/data/period-city/bridges-1500/dorsoduro.json' with { type: 'json' }
import giudecca from '../research/data/period-city/bridges-1500/giudecca.json' with { type: 'json' }
import sanMarco from '../research/data/period-city/bridges-1500/san-marco.json' with { type: 'json' }
import sanPolo from '../research/data/period-city/bridges-1500/san-polo.json' with { type: 'json' }
import santaCroce from '../research/data/period-city/bridges-1500/santa-croce.json' with { type: 'json' }

/** @typedef {{ material: 'timber' | 'stone' | 'unclear', profile: 'flat' | 'ramped' | 'arched', parapets: string }} BridgeForm */

export const bridge1500Files = [cannaregio, castello, dorsoduro, giudecca, sanMarco, sanPolo, santaCroce]

/** Every bridge drawn in 1500, with its area. */
export const bridges1500 = bridge1500Files.flatMap(({ area, bridges }) => bridges.map(bridge => ({ ...bridge, area })))

/** The crossings the print shows or VPC lists that the map does not draw, with the reason. */
export const bridge1500Holds = bridge1500Files.flatMap(({ area, holds }) => holds.map(hold => ({ ...hold, area })))

/** The form each drawn basemap bridge takes, by its feature id. */
export const bridge1500Forms = new Map(bridges1500.flatMap(({ features, print }) =>
  features.map(id => [id, /** @type {BridgeForm} */ (print)])))

/** Keeps only the basemap bridges drawn in 1500. */
export const bridge1500Filter = /** @type {import('maplibre-gl').ExpressionSpecification} */ (
  ['in', ['id'], ['literal', [...bridge1500Forms.keys()]]])

/** Keeps the drawn bridges the print shows in stone. */
export const bridge1500Stone = /** @type {import('maplibre-gl').ExpressionSpecification} */ (['in', ['id'], ['literal',
  [...bridge1500Forms].filter(([, { material }]) => material === 'stone').map(([id]) => id)]])
