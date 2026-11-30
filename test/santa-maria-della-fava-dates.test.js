// Santa Maria della Fava's dates, 1705–1715, come from Flaminio Corner (1758), p. 92. The revision the bake cites dates
// the new church only to the early eighteenth century, so the church's date row and its dated change cite Corner too
// (src/pipeline-evidence.js; public/reviews/district-audits/castello-c1729-independent-final-recheck-i7.json).
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { evidenceEditionIds } from '../src/city-evidence.js'
import { featureCard } from '../src/review-reader.js'

const corner = 'https://archive.org/details/notiziestoriched00corn/page/n139/mode/1up'
const tile = new VectorTile(new Pbf(Uint8Array.from(readFileSync(new URL('../public/city/tiles/16/35014/23462.pbf', import.meta.url))))).layers.buildings
const pieces = Array.from({ length: tile.length }, (_, i) => tile.feature(i).properties)
/** @param {string} id @param {string} eraId */
function wall(id, eraId) {
  const edition = evidenceEditionIds.indexOf(eraId)
  const found = pieces.find(p => p.building_id === id && p.tier === 'wall' && p.first <= edition && edition <= p.last)
  assert.ok(found, `${id} ${eraId}`)
  return found
}
/** @param {string} html @param {string} start @param {string} end */
const part = (html, start, end) => html.slice(html.indexOf(start), html.indexOf(end, html.indexOf(start)))
const labels = { en: { date: 'Date', change: 'Dated changes' }, it: { date: 'Data', change: 'Cambiamenti datati' } }

test('the Fava church’s date row and dated change cite Corner (1758), p. 92, for 1705–1715', () => {
  for (const id of ['osm-1388013470-63df927853c7e429', 'osm-20658830-06d47f12a1508f12', 'osm-20658830-adc210e4c5f1d80f']) {
    for (const eraId of ['c1729', '1846', 'c1863', 'c1886', '1913']) {
      assert.equal(wall(id, eraId).event_ids, 'santa-maria-della-fava-rebuilt', `${id} ${eraId}`)
      for (const locale of /** @type {const} */ (['en', 'it'])) {
        const html = featureCard(eraId, 'ordinary-building', locale, wall(id, eraId))
        const { date, change } = labels[locale]
        assert.ok(part(html, `<dt>${date}</dt>`, '</dd>').includes(corner), `${id} ${eraId} ${locale} date row`)
        assert.ok(part(html, `<summary>${change}</summary>`, '</details>').includes(corner), `${id} ${eraId} ${locale} dated change`)
      }
    }
  }
})

test('the apse, which the revision itself dates to 1750, does not cite Corner', () => {
  for (const id of ['osm-1692766742-295f95a20d6525f0', 'osm-8141200842-9ebf00cea4fee2e7']) {
    for (const eraId of ['1846', '1913']) {
      assert.equal(wall(id, eraId).event_ids, 'santa-maria-della-fava-apse-built', `${id} ${eraId}`)
      assert.ok(!featureCard(eraId, 'ordinary-building', 'en', wall(id, eraId)).includes(corner), `${id} ${eraId}`)
    }
  }
})
