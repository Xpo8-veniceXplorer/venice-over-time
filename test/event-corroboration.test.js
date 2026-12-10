// The source audit raised events to date grade B on a second, independent account. A card cites every linked source of
// the event it cites, so it cites that account beside the first, and says what the date rests on
// (scripts/period_city/bake.py, linked_sources and basis; src/event-citations.js;
// public/reviews/district-audits/i5-followups-recheck.json).
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import events from '../research/data/period-city/events.json' with { type: 'json' }
import tileEvidence from '../research/data/period-city/tile-evidence.json' with { type: 'json' }
import { evidenceEditionIds } from '../src/city-evidence.js'
import { revisions } from '../src/evidence-revisions.js'
import { evidenceSources } from '../src/evidence-sources.js'
import { featureCard } from '../src/review-reader.js'

const byId = Object.fromEntries(events.events.map(event => [event.id, event]))
const tile = new VectorTile(new Pbf(Uint8Array.from(readFileSync(new URL('../public/city/tiles/16/35011/23461.pbf', import.meta.url))))).layers.buildings
const walls = Array.from({ length: tile.length }, (_, i) => tile.feature(i).properties).filter(({ tier }) => tier === 'wall')
/** @param {string} id @param {string} eraId */
function wall(id, eraId) {
  const edition = evidenceEditionIds.indexOf(eraId)
  const found = walls.find(p => p.building_id === id && p.first <= edition && edition <= p.last)
  assert.ok(found, `${id} ${eraId}`)
  return found
}
// The date row's grade and source list, and the dated-changes list, from a rendered card.
const dateRow = html => html.slice(html.indexOf('<dt>Dat'), html.indexOf('</dd>', html.indexOf('<dt>Dat')))

// The linked sources of an event, as a card cites them.
const linkedUrls = event => [event.primaryRecord, ...event.secondarySources].filter(source => source?.url).map(source => source.url)

test('every baked event that rests on two independent sources cites each of them', () => {
  let independent = 0
  for (const [id, baked] of Object.entries(tileEvidence.events)) {
    if (baked.basis !== 'independent') continue
    const event = byId[id]
    assert.ok(!event.primaryRecord?.url && event.corroborationPending === undefined, id)
    const accounts = event.secondarySources.filter(source => source.independent && source.url)
    assert.ok(accounts.length >= 2, id)
    for (const { title, url } of accounts) assert.ok(baked.sources.some(source => source.url === url && source.title === title), `${id}: ${title}`)
    independent++
  }
  assert.ok(independent >= 10, `${independent} events`)
})

test('a wall dated by a corroborated event cites both accounts and says so, in both languages', () => {
  for (const [id, eraId, eventId] of [
    ['osm-20804300-0bbe2e9068a1bad4', '1913', 'san-simeon-piccolo-rebuilt'],
    ['osm-8154422150-df3a776b84ba4d50', '1846', 'san-simeon-piccolo-rebuilt'],
    ['osm-8175457232-e2c174e57015bd83', 'c1729', 'san-nicola-da-tolentino-built'],
  ]) {
    const properties = wall(id, eraId)
    assert.equal(properties.event_ids, eventId)
    assert.equal(properties.date_grade, 'B')
    const urls = linkedUrls(byId[eventId])
    assert.equal(urls.length, 2)
    for (const [locale, label, lead] of [['en', 'Two independent sources', 'Primary record or independent corroboration needed'],
      ['it', 'Due fonti indipendenti', 'Serve una fonte primaria o una conferma indipendente']]) {
      const html = featureCard(eraId, 'ordinary-building', locale, properties)
      const row = dateRow(html)
      assert.ok(urls.every(url => row.includes(url)), `${id} ${locale} date row`)
      const changes = html.slice(html.lastIndexOf(label))
      assert.ok(urls.every(url => changes.includes(url)), `${id} ${locale} dated changes`)
      assert.ok(!html.includes(lead), `${id} ${locale}`)
    }
  }
})

test('a wall dated by an event still waiting for corroboration cites its sources with the lead label', () => {
  const properties = wall('osm-18047380-7470dca60f65a448', 'c1729')
  assert.equal(properties.event_ids, 'palazzo-soranzo-cappello-built')
  assert.equal(tileEvidence.events['palazzo-soranzo-cappello-built'].basis, 'pending')
  const html = featureCard('c1729', 'ordinary-building', 'en', properties)
  assert.ok(html.includes('Primary record or independent corroboration needed'))
  assert.ok(!html.includes('Two independent sources'))
  assert.ok(linkedUrls(byId['palazzo-soranzo-cappello-built']).every(url => html.includes(url)))
})

test('the San Cassiano site markers cite the 1847 account of the 1763 rebuilding', () => {
  const event = byId['teatro-san-cassiano-rebuilt']
  const account = event.secondarySources.find(source => source.url.startsWith('https://archive.org/details/veneziaelesuelag22corr'))
  assert.ok(account?.independent)
  for (const id of ['teatro-san-cassiano-rebuilt-site', 'teatro-san-cassiano-rebuilt-site-c1729']) {
    const [row] = revisions[id].events
    assert.equal(row.status, 'corroborated', id)
    assert.deepEqual(row.sourceIds, ['', '-source-2', '-source-3'].map(suffix => 'period-city-event-teatro-san-cassiano-rebuilt' + suffix))
    assert.deepEqual(row.sourceIds.map(sourceId => evidenceSources[sourceId].url), linkedUrls(event))
    const source = evidenceSources[row.sourceIds.at(-1)]
    assert.equal(source.url, account.url)
    assert.ok(JSON.stringify(source).includes(account.title))
  }
})

test('Santa Maria Nova’s 1846 card distinguishes the depicted shell from the demolition date', () => {
  const data = readFileSync(new URL('../public/city/tiles/16/35014/23461.pbf', import.meta.url))
  const layer = new VectorTile(new Pbf(Uint8Array.from(data))).layers.buildings
  const wall = Array.from({ length: layer.length }, (_, i) => layer.feature(i).properties)
    .find(p => p.building_id === 'epfl1808-7983' && p.first === 2 && p.tier === 'wall')
  assert.equal(wall.date_grade, 'C')
  const record = byId['santa-maria-nova-demolished']
  for (const locale of ['en', 'it']) {
    const html = featureCard('1846', 'ordinary-building', locale, wall)
    const citation = html.split('<li>').find(row => row.split('</li>')[0].includes('href="' + record.primaryRecord.url + '"'))
    assert.ok(citation)
    assert.match(citation.split('</li>')[0], locale === 'en' ? /public domain/i : /pubblico dominio/i)
    assert.ok(html.includes(record.dateNote[locale]))
    assert.ok(html.includes(record.secondarySources[0].url) && html.includes(record.secondarySources[2].url))
  }
})
