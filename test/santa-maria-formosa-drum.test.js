// Santa Maria Formosa's crossing stands without the drum that Giovanni Scolari's restoration of 1926 removed, so its
// height and roof rows say the drum is not drawn in the editions before 1926 (src/pipeline-evidence.js;
// public/reviews/district-audits/castello-1500-independent-final-recheck-i6.json).
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { evidenceEditionIds } from '../src/city-evidence.js'
import { featureCard } from '../src/review-reader.js'

const crossing = 'osm-8142485202-a2c185a42d0d9d8c'
const revision = 'https://it.wikipedia.org/w/index.php?title=Chiesa_di_Santa_Maria_Formosa&amp;oldid=151447677'
const tile = new VectorTile(new Pbf(Uint8Array.from(readFileSync(new URL('../public/city/tiles/16/35014/23462.pbf', import.meta.url))))).layers.buildings
const pieces = Array.from({ length: tile.length }, (_, i) => tile.feature(i).properties)
  .filter(({ building_id: id }) => id === crossing)
// A click on the crossing can land on its wall or on its roof cap, which carries the wall's record but not its height source.
/** @param {string} eraId @param {string} [tier] */
function wall(eraId, tier = 'wall') {
  const edition = evidenceEditionIds.indexOf(eraId)
  const found = pieces.find(p => p.tier === tier && p.first <= edition && edition <= p.last)
  assert.ok(found, `${eraId} ${tier}`)
  return found
}
/** @param {string} html @param {string} label */
const row = (html, label) => html.slice(html.indexOf(`<dt>${label}</dt>`), html.indexOf('</dd>', html.indexOf(`<dt>${label}</dt>`)))
const drum = { en: 'The drum beneath the dome is not drawn', it: 'Il tamburo sotto la cupola non è disegnato' }
const labels = { en: ['Height', 'Roof'], it: ['Altezza', 'Tetto'] }

test('the crossing’s height and roof rows say the drum is not drawn before 1926, and cite the source', () => {
  for (const eraId of ['1500', 'c1729', '1846', 'c1863', 'c1886', '1913']) {
    assert.equal(wall(eraId).height_source, 'period-city-persisted', eraId)
    for (const tier of ['wall', 'roof']) {
      for (const locale of /** @type {const} */ (['en', 'it'])) {
        const html = featureCard(eraId, 'ordinary-building', locale, wall(eraId, tier))
        for (const label of labels[locale]) {
          const text = row(html, label)
          assert.ok(text.includes(drum[locale]), `${eraId} ${tier} ${locale} ${label}`)
          assert.ok(text.includes(revision), `${eraId} ${tier} ${locale} ${label} source`)
          assert.match(text, /<summary>C · /, `${eraId} ${tier} ${locale} ${label} keeps grade C`)
        }
      }
    }
  }
})

test('the 1997 and Today crossing, which has no drum, says nothing of it', () => {
  for (const eraId of ['1997', 'today']) {
    for (const tier of ['wall', 'roof']) {
      for (const locale of /** @type {const} */ (['en', 'it'])) {
        assert.ok(!featureCard(eraId, 'ordinary-building', locale, wall(eraId, tier)).includes(drum[locale]), `${eraId} ${tier} ${locale}`)
      }
    }
  }
})
