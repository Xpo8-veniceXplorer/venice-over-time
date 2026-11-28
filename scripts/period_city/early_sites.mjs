// Print the c. 1200 and c. 1346 site features and working-water channels that the
// medieval block groups must leave clear. scripts/period_city/medieval_blocks.py reads it.
import { stdout } from 'node:process'
import { earlyLandscape } from '../../src/early-landscape.js'
import { earlySiteFeatures } from '../../src/early-sites.js'

const editions = ['c1200', 'c1346']
const polygonal = ({ geometry }) => ['Polygon', 'MultiPolygon'].includes(geometry.type)

stdout.write(JSON.stringify(Object.fromEntries(editions.map(era => [era, {
  // No arcade or church reading is passed, so every alternative footprint is included.
  sites: earlySiteFeatures(era).features.filter(polygonal).map(({ geometry, properties }) => ({
    id: properties.id, kind: properties.kind, geometry,
  })),
  absorbed: earlySiteFeatures(era, undefined, undefined, { absorbed: true }).features.filter(polygonal)
    .map(({ geometry, properties }) => ({ id: properties.id, geometry })),
  channels: earlyLandscape(era, 'working').features
    .filter(feature => polygonal(feature) && feature.properties.classification === 'channel')
    .map(({ geometry, properties }) => ({ id: properties.id, geometry })),
}]))))
