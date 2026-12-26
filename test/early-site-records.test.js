import assert from 'node:assert/strict'
import test from 'node:test'
import { earlySiteFeatures, earlySiteRecord } from '../src/early-sites.js'
import { earlyEditionIds } from '../src/early-editions.js'
import { evidenceAttributes } from '../src/city-evidence.js'
import { earlyPiazzaId } from '../src/early-piazza.js'

test('visible early sites resolve to their dated, localized evidence and coordinate records', () => {
  for (const era of earlyEditionIds) {
    for (const reading of era === 'c840' ? ['cattaneo','forlati','dorigo','herzner'] : ['forlati']) {
      const { features } = earlySiteFeatures(era, reading)
      assert.ok(features.length)
      const ids = features.map(({properties}) => properties.id)
      assert.equal(new Set(ids).size, ids.length)
      for (const {properties: p, geometry} of features) {
        const record = earlySiteRecord(p.id, era, reading)
        assert.ok(record && record.properties.eras.includes(era), p.id)
        if (p.kind === 'locator') {
          assert.equal(geometry.type, 'Point', p.id)
          assert.equal(p.height, 0, p.id)
        } else {
          assert.ok(['Polygon','MultiPolygon'].includes(geometry.type), p.id)
        }
        assert.ok(p.label.en && p.label.it && p.note.en && p.note.it)
        assert.ok(p.sourceIds.length && p.sourceIds.every(id => record.sources[id]?.url.startsWith('https://') && record.sources[id].rights), p.id)
        // The 1346 Brenta course and bank are plans. Neither models a vertical profile.
        const brentaPlan = ['medieval-brenta-south-course', 'medieval-fusina-embankment'].includes(p.id)
        if (brentaPlan) assert.deepEqual([era, p.height, p.height_grade], ['c1346', 0, 'N'])
        for (const attr of evidenceAttributes) {
          const allowsNotApplicable = attr === 'roof' || (attr === 'height' && (brentaPlan || ['land', 'surface'].includes(p.kind))) ||
            (p.kind === 'locator' && attr !== 'position' && attr !== 'date') || (attr === 'footprint' && p.id === earlyPiazzaId)
          assert.match(p[attr + '_grade'], allowsNotApplicable ? /^[ABCDN]$/ : /^[ABCD]$/, p.id)
          assert.equal(p[attr + '_grade'], record.properties.grades[attr])
        }
        assert.ok(p.height >= (p.base ?? 0), p.id)
      }
    }
  }
  assert.deepEqual(earlySiteFeatures('1500').features, [])
  assert.equal(earlySiteRecord('ducal-first-dorigo', 'c840', 'forlati'), undefined)
})
