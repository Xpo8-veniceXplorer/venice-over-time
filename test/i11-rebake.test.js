// The I11 city bake: every event card cites each linked source of its event and is labelled by what its date rests on,
// a storey count of one reads in the singular, and the card corrections of the I9 and I10 re-checks
// (public/reviews/district-audits/bake-i11-corrections.json).
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { VectorTile } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import eventList from '../research/data/period-city/events.json' with { type: 'json' }
import evidence from '../research/data/period-city/tile-evidence.json' with { type: 'json' }
import surfaces from '../research/data/period-city/event-surfaces.json' with { type: 'json' }
import heightChecks from '../research/data/carried-back-height-checks.json' with { type: 'json' }
import overrides from '../research/data/period-city/height-overrides.json' with { type: 'json' }
import { featureCard } from '../src/review-reader.js'
import { editionAtSlot } from '../src/evidence-editions.js'

globalThis.location ??= new URL('https://example.org')
const eras = ['1500', 'c1729', '1846', 'c1863', 'c1886', '1913', '1997', 'today']
const byId = Object.fromEntries(eventList.events.map(event => [event.id, event]))
// The sources a card cites for an event: its primary record if it is linked, then each linked secondary source, in order.
const linked = event => [event.primaryRecord, ...event.secondarySources].filter(source => source?.url).map(({ title, url }) => ({ title, url }))
// What the date rests on, under the dated-change rule (test/dated-change-rule.test.js): any primary record, linked or not.
const basis = event => event.primaryRecord !== null ? 'primary'
  : event.corroborationPending === undefined && event.secondarySources.filter(source => source.independent === true).length >= 2
    ? 'independent' : 'pending'
const labels = {
  primary: { en: 'Primary record', it: 'Fonte primaria' },
  cited: { en: 'Primary record, cited by the sources below', it: 'Fonte primaria, citata dalle fonti qui sotto' },
  independent: { en: 'Two independent sources', it: 'Due fonti indipendenti' },
  pending: { en: 'Primary record or independent corroboration needed', it: 'Serve una fonte primaria o una conferma indipendente' },
}

const root = new URL('../public/city/tiles/16/', import.meta.url)
// Every ground wall of the z16 tiles.
const walls = readdirSync(root).flatMap(x => readdirSync(new URL(x + '/', root)).flatMap(file => {
  const layer = new VectorTile(new Pbf(Uint8Array.from(readFileSync(new URL(`${x}/${file}`, root))))).layers.buildings
  return Array.from({ length: layer?.length ?? 0 }, (_, i) => layer.feature(i).properties).filter(p => p.tier === 'wall')
}))
const drawn = (id, edition) => walls.filter(p => p.building_id === id && p.first <= edition && edition <= p.last)
// One wall for each event that a wall cites, in the first edition it draws. A wall of a baked edition comes first where
// there is one: c. 1600 corrects a card it shares with them, such as the Zecca's (src/c1600-cards.js).
const citing = new Map()
for (const p of walls) {
  for (const id of String(p.event_ids ?? '').split(',').filter(Boolean)) {
    const known = citing.get(id)
    if (!known || (known.first === 0.5 && p.first !== 0.5)) citing.set(id, p)
  }
}
/** The dated-change row of an event in a rendered card. */
function changeRow(html, title) {
  const rows = html.split('<li><b>').slice(1).filter(row => row.includes(title))
  assert.equal(rows.length, 1, title)
  return rows[0]
}
const hrefs = html => [...html.matchAll(/<a href="([^"]+)"/g)].map(match => match[1].replaceAll('&amp;', '&'))
const unescape = html => html.replaceAll('&#39;', "'").replaceAll('&quot;', '"').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&')
// The label of an event's dated-change row.
const label = event => labels[basis(event) === 'primary' && !event.primaryRecord.url ? 'cited' : basis(event)]

test('the baked event tables carry every linked source of each event, in order, and the basis of its date', () => {
  for (const [id, row] of [...Object.entries(evidence.events), ...surfaces.map(row => [row.event, row])]) {
    const event = byId[id]
    assert.deepEqual(row.sources, linked(event), id)
    assert.equal(row.basis, basis(event), id)
    assert.equal(row.source, undefined, id)
    assert.equal(row.primaryLinked, event.primaryRecord ? Boolean(event.primaryRecord.url) : undefined, id)
    if (event.primaryRecord && !event.primaryRecord.url) {
      const { title, note, inspected } = event.primaryRecord
      assert.deepEqual(row.primaryRecord, { title, note, inspected }, id)
    } else assert.equal(row.primaryRecord, undefined, id)
  }
})

test('every baked event card cites each linked source of its event and is labelled by the basis of its date', () => {
  let cards = 0
  for (const [id, p] of citing) {
    if (!Object.hasOwn(evidence.events, id)) continue
    const event = byId[id]
    const era = editionAtSlot(p.first)
    for (const locale of ['en', 'it']) {
      const html = featureCard(era, 'ordinary-building', locale, p)
      const row = changeRow(html, event.title[locale])
      assert.deepEqual(hrefs(row.split('<ul>')[1] ?? '').filter(url => !url.startsWith('research/')),
        linked(event).map(source => source.url), `${id} ${locale}`)
      assert.ok(row.includes(`<small>${label(event)[locale]}</small>`), `${id} ${locale}: ${basis(event)}`)
    }
    cards++
  }
  assert.ok(cards >= 100, `${cards} event cards`)
  for (const row of surfaces) {
    const event = byId[row.event]
    const era = editionAtSlot(row.first)
    for (const locale of ['en', 'it']) {
      const html = featureCard(era, row.id, locale)
      const change = changeRow(html, event.title[locale])
      const urls = hrefs(change.split('<ul>')[1] ?? '').filter(url => !url.startsWith('research/'))
      for (const { url } of linked(event)) assert.ok(urls.includes(url), `${row.id} ${locale}: ${url}`)
      assert.ok(change.includes(`<small>${label(event)[locale]}</small>`), `${row.id} ${locale}: ${basis(event)}`)
    }
  }
})

test('a card cites a primary record without a link by its title and note, as cited by the sources below it', () => {
  const unlinked = ['giardini-napoleonici-reclamation', 'procuratie-nuove-site-cleared', 'via-eugenia-fill', 'fondamente-nove-sacche-filled']
  assert.deepEqual(eventList.events.filter(event => event.primaryRecord && !event.primaryRecord.url && (
    Object.hasOwn(evidence.events, event.id) || surfaces.some(row => row.event === event.id))).map(event => event.id).sort(), [...unlinked].sort())
  /** @param {string} html @param {string} id @param {string} locale */
  function check(html, id, locale) {
    const { title, note, inspected } = byId[id].primaryRecord
    const row = unescape(changeRow(html, byId[id].title[locale]))
    assert.ok(row.includes(`<small>${labels.cited[locale]}</small>`), `${id} ${locale}`)
    // The record comes first, by its title and its note, with no link; the linked sources follow.
    const items = row.split('<ul>')[1].split('<li>').slice(1)
    assert.ok(items[0].startsWith(`${title} · ${note[locale]}`) && !items[0].includes('href'), `${id} ${locale}`)
    if (!inspected) assert.match(note[locale], locale === 'en' ? /Not inspected/ : /Non consultat/, `${id} ${locale}`)
    assert.deepEqual(hrefs(row.split('<ul>')[1]).filter(url => !url.startsWith('research/')), linked(byId[id]).map(source => source.url))
  }
  for (const id of unlinked) {
    for (const locale of ['en', 'it']) {
      const wall = citing.get(id)
      if (wall) check(featureCard(editionAtSlot(wall.first), 'ordinary-building', locale, wall), id, locale)
      for (const row of surfaces.filter(row => row.event === id)) check(featureCard(editionAtSlot(row.first), row.id, locale), id, locale)
    }
  }
})

test('no card lists a link twice in one list', () => {
  for (const row of surfaces) {
    const html = featureCard(editionAtSlot(row.first), row.id, 'en')
    for (const list of html.split('<ul>').slice(1).map(part => part.split('</ul>')[0])) {
      const urls = hrefs(list).filter(url => !url.startsWith('research/'))
      assert.equal(new Set(urls).size, urls.length, row.id)
    }
  }
})

// The I11 final follow-up (public/reviews/district-audits/*-independent-recheck-2026-12-11-i11.json).
test('the canal front of Palazzo Dolfin Manin rises over its portico to the palace’s cornice', () => {
  const row = overrides.walls.find(({ id }) => id === 'epfl1808-6640')
  assert.deepEqual([row.heightM, row.editions], [18.09, { 1846: 'C', c1863: 'C', c1886: 'B', 1913: 'C' }])
  for (const [era, grade] of Object.entries(row.editions)) {
    const parts = drawn('epfl1808-6640', eras.indexOf(era))
    assert.ok(parts.length, era)
    for (const p of parts) assert.deepEqual([p.base, p.height, p.height_grade, p.height_method], [3.1, 18.09, grade, 'dated-photograph'], era)
    const [palace] = drawn('epfl1808-6639', eras.indexOf(era))
    assert.equal(palace.height, 18.09, era)
  }
  assert.match(row.note.en, /portico/)
  assert.ok(heightChecks.checks.some(check => check.wallId === 'epfl1808-6640' && check.fix?.status === 'applied'))
})

test('a wall whose height a dated photograph gives opens with that reading, not the rule it replaces', () => {
  const replaced = { en: /storeys? at 3\.1 m|Height inferred from|storey rule of the 1808 parcel pipeline/, it: /pian[oi] di 3,1 m|Altezza desunta|regola dei piani della pipeline/ }
  for (const row of overrides.walls) {
    for (const era of Object.keys(row.editions)) {
      for (const p of drawn(row.id, eras.indexOf(era))) {
        const { note } = evidence.records[p.evidence_id]
        for (const locale of ['en', 'it']) {
          assert.doesNotMatch(note[locale], replaced[locale], `${row.id} ${era} ${locale}`)
          assert.ok(note[locale].includes(row.note[locale]), `${row.id} ${era} ${locale}`)
        }
      }
    }
  }
})

test('every wall card cites each author its notes name, and lists each link once in a list', () => {
  const named = /([A-Z][\p{L}’'-]+)(?: and [A-Z][\p{L}’'-]+)? \((1[0-9]{3})\b/gu
  const cards = new Map()
  for (const p of walls) if (evidence.records[p.evidence_id]) cards.set(`${p.evidence_id}|${p.event_ids ?? ''}|${p.first}`, p)
  for (const p of cards.values()) {
    const record = evidence.records[p.evidence_id]
    const names = [record.note.en, ...Object.values(record.notes ?? {}).map(note => note.en)]
      .flatMap(text => [...text.matchAll(named)].map(match => match[1])).filter(name => name !== 'CTRN')
    const html = featureCard(editionAtSlot(p.first), 'ordinary-building', 'en', p)
    const lists = html.split('<ul>').slice(1).map(part => part.split('</ul>')[0])
    for (const name of names) assert.ok(lists.some(list => list.includes(name)), `${p.building_id} ${editionAtSlot(p.first)} ${p.evidence_id}: ${name}`)
    for (const list of lists) {
      const urls = hrefs(list).filter(url => !url.startsWith('research/'))
      assert.equal(new Set(urls).size, urls.length, `${p.building_id} ${editionAtSlot(p.first)}`)
    }
  }
  // The Cannaregio Today CTRN walls list the ARPAV buildings layer once, not again under the wall's height source.
  for (const id of ['cannaregio-today-2829703', 'cannaregio-today-2829704', 'cannaregio-today-2829705']) {
    const [p] = drawn(id, 7)
    assert.ok(p, id)
    const html = featureCard('today', 'ordinary-building', 'en', p)
    for (const list of html.split('<ul>').slice(1).map(part => part.split('</ul>')[0])) {
      const urls = hrefs(list).filter(url => !url.startsWith('research/'))
      assert.equal(new Set(urls).size, urls.length, id)
    }
  }
  // Santa Fosca's c. 1729 cards cite Levi’s §51, page 33 (levi-1890-n34).
  for (const id of ['osm-19270230-c1337699f15b621a', 'osm-23733090-7343bc12bf7fc1d0', 'osm-3321261780-67d0a36116ca0a69', 'roof-epfl1808-15841-block-aaea983d124a5bf0']) {
    const [p] = drawn(id, 1)
    assert.ok(Object.values(evidence.records[p.evidence_id].sources).flat().includes('levi-1890-n34'), id)
  }
})

test('no card gives a storey count of one in the plural', () => {
  const plural = /(?<![\d.,])1 (storeys|piani)\b|(?<![\d.,])1 storey at 3\.1 m each/
  for (const [key, record] of Object.entries(evidence.records)) {
    for (const text of [record.note, ...Object.values(record.notes ?? {})]) {
      for (const locale of ['en', 'it']) assert.doesNotMatch(text[locale], plural, `${key} ${locale}`)
    }
  }
  const parcels = JSON.parse(gunzipSync(readFileSync(new URL('../research/data/period-city/parcels-1846.geojson.gz', import.meta.url))).toString())
  for (const { properties } of parcels.features) {
    for (const locale of ['en', 'it']) assert.doesNotMatch(properties.note[locale], plural, `${properties.id} ${locale}`)
  }
  // The 17 Cannaregio walls of the re-check read the singular in both languages.
  const [wall] = drawn('epfl1808-13719', 2)
  const { note } = evidence.records[wall.evidence_id]
  assert.match(note.en, /1 similar nearby surveyed footprint with 1 storey at 3\.1 m\./)
  assert.match(note.it, /1 sagoma simile vicina rilevata: 1 piano di 3,1 m/)
})

test('the Santa Chiara parcel cites the plan that cuts it back in each edition', () => {
  for (const [edition, plan] of [[4, 'wagner-debes-c1886'], [5, '1913']]) {
    const parts = drawn('epfl1808-2706', edition)
    assert.ok(parts.length)
    for (const p of parts) {
      const { sources } = evidence.records[p.evidence_id]
      assert.ok(sources.footprint.includes(plan), `${edition} ${plan}`)
      assert.ok(!sources.footprint.includes(edition === 4 ? '1913' : 'wagner-debes-c1886'), String(edition))
    }
  }
})

test('the San Giovanni Grisostomo tower and San Rocco cards give the dates their sources give', () => {
  for (const edition of [1, 2, 3, 4, 5]) {
    const [tower] = drawn('osm-1629510362-14bba8ce62308626', edition)
    const { note } = evidence.records[tower.evidence_id]
    assert.doesNotMatch(note.en, /completed in 1590/)
    assert.match(note.en, /Levi \(1890, §77, p\. 47\)/)
    assert.match(note.en, /Stringa’s edition of Sansovino \(1604, book III, c\. 143\)/)
    assert.match(note.it, /Stringa \(1604, libro III, c\. 143\)/)
    const html = featureCard(eras[edition], 'ordinary-building', 'en', tower)
    assert.ok(html.includes('https://archive.org/details/bub_gb_quW_I_UcAEQC/page/n380/mode/1up'), String(edition))
  }
  const rocco = walls.filter(p => p.first <= 1 && 1 <= p.last && String(p.event_ids ?? '').split(',').includes('san-rocco-rebuilt'))
  assert.ok(rocco.length)
  for (const p of rocco) {
    const { note } = evidence.records[p.evidence_id]
    if (!note.en.includes('In c. 1729 the church begun in 1489')) continue
    assert.match(note.en, /restructuring of 1725–32 had begun/)
    assert.match(note.it, /ristrutturazione dello Scalfarotto del 1725–32 era iniziata/)
  }
})

test('Palazzo Dolfin Manin stands at the cornice of Palazzo Bembo beside it', () => {
  const row = overrides.walls.find(({ id }) => id === 'epfl1808-6639')
  assert.deepEqual([row.heightM, row.editions], [18.09, { 1846: 'C', c1863: 'C', c1886: 'B', 1913: 'C' }])
  for (const [era, grade] of Object.entries(row.editions)) {
    for (const p of drawn('epfl1808-6639', eras.indexOf(era))) assert.deepEqual([p.height, p.height_grade], [18.09, grade], era)
  }
  assert.ok(heightChecks.checks.some(check => check.wallId === 'epfl1808-6639' && check.fix?.status === 'applied'))
})

test('the applied height fixes give their grades by edition and say that the bake applied them', () => {
  const applied = heightChecks.checks.filter(check => check.fix?.status === 'applied')
  // A height carried back on a dated print answers no row of the photograph checks.
  assert.equal(applied.length, overrides.walls.filter(({ method }) => !method).length)
  for (const { wallId, fix } of applied) {
    const row = overrides.walls.find(({ id }) => id === wallId)
    assert.deepEqual([fix.heightM, fix.grades, fix.grade], [row.heightM, row.editions, undefined], wallId)
    for (const locale of ['en', 'it']) assert.doesNotMatch(fix[locale], /waits for the next bake wave|attende la prossima tornata/, `${wallId} ${locale}`)
  }
})

test('a wall whose height comes from a dated photograph does not carry the storey-rule heading', () => {
  for (const row of overrides.walls) {
    for (const era of Object.keys(row.editions)) {
      for (const p of drawn(row.id, eras.indexOf(era))) {
        for (const locale of ['en', 'it']) {
          const html = featureCard(era, 'ordinary-building', locale, p)
          assert.doesNotMatch(html, /height from the storey rule|altezza dalla regola dei piani/, `${row.id} ${era} ${locale}`)
        }
      }
    }
  }
})

test('the Molino Stucky 1997 card names the two MASE flights', () => {
  const [p] = drawn('osm-20804210-f6726d0537930a01', 6)
  const { note } = evidence.records[p.evidence_id]
  assert.match(note.en, /August 1996/)
  assert.match(note.en, /9 July 1998/)
  assert.doesNotMatch(note.en, /1994|2000/)
  assert.match(note.it, /agosto 1996/)
  assert.match(note.it, /9 luglio 1998/)
})
