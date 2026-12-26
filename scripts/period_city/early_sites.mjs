// Print the c. 1200 and c. 1346 site features, working-water channels and lagoon basin
// that the medieval block groups must leave clear. scripts/period_city/medieval_blocks.py reads it.
import { stdout } from 'node:process'
import { earlyLandscape } from '../../src/early-landscape.js'
import { earlySiteFeatures } from '../../src/early-sites.js'

const editions = ['c1200', 'c1346']
const polygonal = ({ geometry }) => ['Polygon', 'MultiPolygon'].includes(geometry.type)
// The open lagoon stays clear whole. Its flats (zone `lagoon`) are mudflat at working water and only its
// `lagoon-channels` are channel, so the class alone would let the block groups reach out over the flats.
const clearWater = ({ properties }) => properties.classification === 'channel' || properties.zone === 'lagoon'

stdout.write(JSON.stringify(Object.fromEntries(editions.map(era => [era, {
  // No arcade or church reading is passed, so every alternative footprint is included.
  sites: earlySiteFeatures(era).features.filter(polygonal).map(({ geometry, properties }) => ({
    id: properties.id, kind: properties.kind, geometry,
  })),
  absorbed: earlySiteFeatures(era, undefined, undefined, { absorbed: true }).features.filter(polygonal)
    .map(({ geometry, properties }) => ({ id: properties.id, geometry })),
  channels: earlyLandscape(era, 'working').features
    .filter(feature => polygonal(feature) && clearWater(feature))
    .map(({ geometry, properties }) => ({ id: properties.id, geometry })),
}]))))
