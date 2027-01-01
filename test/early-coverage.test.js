import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { readFileSync } from 'node:fs'
import { cp, mkdir, mkdtemp, readFile, rm } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { build, createServer } from 'vite'
import { fileURLToPath } from 'node:url'
import market from '../research/data/district-work/san-polo-market-1997.json' with { type: 'json' }
import { areaReview } from '../src/area-review.js'
import { editions, places } from '../src/catalog.js'
import { earlyEditionIds } from '../src/early-editions.js'
import { earlyReviewRows } from '../src/early-review.js'
import { earlyReview } from '../src/early-reader.js'
import { earlySiteFeatures } from '../src/early-sites.js'
import { packPeople } from '../src/people-packing.js'
import { earlyLandscape } from '../src/early-landscape.js'
import { evidenceAttributes } from '../src/evidence-editions.js'
import { packRoofs } from '../src/roof-packing.js'
import { featureCard, reviewPanel, traceCard } from '../src/review-reader.js'
import { santaLucia1913Locator } from '../src/santa-lucia-frontage-evidence.js'
import { escape as h } from '../src/template.js'
import { churchReadings } from '../src/state.js'
import { reviewWithReportLinks } from '../scripts/district-tracings.mjs'
import { earlyInventory } from '../scripts/early-coverage.mjs'
import { verifyCollection } from '../scripts/release/collection.mjs'
import { createStageServer } from '../scripts/release/serve.mjs'
import { stageCollection } from '../scripts/release/stage.mjs'

const pending = { status: 'pending', reviewer: null, date: null, record: null }
const earlyPath = '/reviews/early-coverage.json'
const latePath = '/district-tracings/coverage.json'
const combinedPath = '/reviews/coverage.json'
const cannaregio1913AuditPath = '/reviews/district-audits/cannaregio-1913.json'
const fixedAuditPath = '/reviews/district-audits/cannaregio-1997.json'

// The coverage fields every row carries, early and city alike.
function checkRowFields(row) {
  const key = row.areaId + '/' + row.eraId
  for (const field of ['extent', 'geometry']) assert.ok(row[field]?.en?.trim() && row[field].it?.trim(), `${key} ${field}`)
  assert.ok(typeof row.owner === 'string' && row.owner.trim(), key + ' owner')
  assert.ok(Array.isArray(row.eventIds) && row.eventIds.every(id => typeof id === 'string' && id), key + ' eventIds')
  assert.deepEqual(Object.keys(row.grades), evidenceAttributes, key + ' grades')
  assert.ok(Object.values(row.grades).every(grade => /^[ABCDN]$/.test(grade)), key + ' grades')
}

function checkInventories(early, late, combined) {
  assert.equal(early.rows.length, 45)
  assert.equal(late.rows.length, 108)
  assert.equal(combined.rows.length, 153)
  assert.equal(new Set(combined.rows.map(({ areaId, eraId }) => areaId + '/' + eraId)).size, 153)
  assert.deepEqual(combined.sources, late.sources)
  assert.deepEqual(combined.earlySources, early.sources)
  assert.deepEqual(combined.rows.slice(0, 45), early.rows)
  for (const row of combined.rows) checkRowFields(row)
  for (const [index, row] of early.rows.entries()) {
    const registry = earlyReviewRows[index]
    assert.deepEqual([row.extent, row.owner, row.geometry], [registry.extent, registry.owner, registry.geometry])
    assert.equal(row.status, registry.status)
    assert.deepEqual(row.review, reviewWithReportLinks(registry.review, './'))
    assert.equal(Object.hasOwn(row.review, 'archaeology'), true)
    assert.ok(row.citations.length && row.gaps.length)
    const geometryIds = [...row.featureIds, ...row.landscapeFeatureIds]
    assert.equal(new Set(geometryIds).size, geometryIds.length)
    assert.deepEqual(Object.keys(row.featureSources).sort(), geometryIds.sort())
    assert.deepEqual(row.sourceIds, [...new Set(Object.values(row.featureSources).flat())].sort())
    assert.ok(row.sourceIds.every(id => early.sources[id]?.url))
  }
  for (const [index, { assets, review, ...row }] of combined.rows.slice(45).entries()) {
    const { review: lateReview, ...lateRow } = late.rows[index]
    assert.deepEqual(row, lateRow)
    assert.equal(assets.traceRecord, row.traceRecord ? '../district-tracings/' + row.traceRecord : null)
    assert.equal(assets.traceGeometry, row.traceGeometry ? '../district-tracings/' + row.traceGeometry : null)
    const registered = areaReview(row.areaId, row.eraId).review
    for (const [stage, { recordHref, ...decision }] of Object.entries(review)) {
      const { recordHref: lateHref, ...lateDecision } = lateReview[stage]
      if (row.areaId === 'castello' && row.eraId === '1500' && stage === 'independent') {
        const { followUp, ...finalDecision } = decision
        assert.deepEqual(finalDecision, registered.independent)
        assert.match(followUp.en, /^26 November 2026\. The normal 1500 scene shows open lagoon/)
        assert.match(followUp.it, /^26 novembre 2026\. Nella scena ordinaria del 1500 la laguna aperta/)
      } else {
        assert.deepEqual(decision, registered[stage])
      }
      assert.deepEqual(lateDecision, decision)
      if (!decision.record?.startsWith('/reviews/')) {
        assert.equal(recordHref, undefined)
        assert.equal(lateHref, undefined)
      }
    }
  }
  assert.ok(late.rows.some(row => row.tracedFeatures.length))
}

test('coverage adds local report URLs to any review stage and preserves other citations', () => {
  const review = {
    independent: pending,
    research: { record: 'Archive reference' },
    editor: { record: 'https://archive.example/report.json' },
    italian: { record: '/reviews/district-audits/san-polo-1846.json' },
  }
  assert.deepEqual(reviewWithReportLinks(review, './'), {
    ...review, italian: { ...review.italian, recordHref: './district-audits/san-polo-1846.json' },
  })
  assert.equal(review.italian.recordHref, undefined)
})

const fixedPacketCounts = {
  'giudecca/1913': [371, 30, 11],
  'san-marco/1913': [808, 41, 13],
  'santa-croce/1913': [616, 31, 14],
  'san-polo/1913': [317, 30, 10],
  'san-polo/1997': [320, 30, 7],
}

async function checkFixedPacketAudits(origin, prefix, inventories, json) {
  const drawPath = '/reviews/building-draws.json'
  const drawBytes = await (await fetch(origin + prefix + drawPath)).text()
  const draws = JSON.parse(drawBytes)
  const attributes = ['position', 'footprint', 'height', 'roof', 'appearance', 'date']
  const audits = new Map()
  for (const [path, inventory] of inventories) {
    const rows = inventory.rows.filter(row => row.fixedPacketAudit)
    assert.deepEqual(rows.map(row => row.areaId + '/' + row.eraId).sort(), Object.keys(fixedPacketCounts).sort())
    for (const { areaId, eraId, fixedPacketAudit: link } of rows) {
      const key = areaId + '/' + eraId
      const url = new URL(link.recordHref, origin + prefix + path)
      assert.equal(url.pathname, prefix + link.record)
      const { review } = inventory.rows.find(row => row.areaId === areaId && row.eraId === eraId)
      if (key === 'san-marco/1913') {
        assert.equal(review.research.status, 'corrections-required')
        assert.equal(new URL(review.research.recordHref, origin + prefix + path).pathname, url.pathname)
      }
      if (key === 'san-polo/1997') {
        // The 28 November re-review (#248) rests research on its own record; the fixed packet stays linked.
        assert.equal(new URL(review.research.recordHref, origin + prefix + path).pathname,
          prefix + '/reviews/district-audits/san-polo-1997-research.json')
      }
      if (audits.has(key)) {
        assert.equal(url.pathname, audits.get(key).path)
        assert.deepEqual(link.note, audits.get(key).note)
        continue
      }
      const audit = await json(url)
      const draw = draws.packets.find(packet => packet.area === areaId && packet.eraId === eraId)
      const [population, ordinaryCount, mandatoryCount] = fixedPacketCounts[key]
      // A frozen audit pins the published draw it reviewed. The current packet keeps its ordinary
      // rows and may add mandatory records, such as dated surfaces from a later bake.
      const pin = audit.draw ?? audit.frozenDraw
      const frozen = !audit.draw
      assert.deepEqual({ ...pin, ...(frozen && { sha256: undefined, source: undefined, blob: undefined, note: undefined }) }, {
        run: draws.run, sha256: frozen ? undefined : createHash('sha256').update(drawBytes).digest('hex'),
        recordHref: '../building-draws.json', inventoryComplete: false,
        population, ordinaryCount, mandatoryCount,
        ...(frozen && { source: undefined, blob: undefined, note: undefined }),
      })
      if (frozen) {
        assert.match(pin.sha256, /^[0-9a-f]{64}$/)
        assert.match(pin.source, /^https:\/\/github\.com\/AuvreyDurelle\/vx-interactive-old-map\/blob\/[0-9a-f]{40}\/public\/reviews\/building-draws\.json$/)
        assert.match(pin.blob, /^[0-9a-f]{40}$/)
        assert.ok(pin.note.en && pin.note.it && pin.note.en !== pin.note.it)
      }
      assert.equal(draw.population, population)
      assert.equal(draws.inventoryComplete, pin.inventoryComplete)
      assert.equal(new URL(pin.recordHref, url).pathname, prefix + drawPath)
      assert.equal(audit.area, areaId)
      assert.equal(audit.edition, eraId)
      assert.equal(audit.status, 'corrections-required')
      assert.deepEqual(audit.note, link.note)
      assert.equal(audit.ordinary.length, ordinaryCount)
      assert.equal(audit.mandatory.length, mandatoryCount)
      assert.deepEqual(audit.ordinary.map(({ id, anchor }) => [id, ...anchor]), draw.ordinary)
      if (frozen) assert.ok(audit.mandatory.every(({ id }) => draw.mandatory.includes(id)))
      else assert.deepEqual(audit.mandatory.map(({ id }) => id), draw.mandatory)

      const fixed = [...audit.ordinary, ...audit.mandatory]
      const all = [...fixed, ...(audit.controls ?? [])]
      assert.equal(new Set(all.map(row => row.id)).size, all.length)
      for (const row of all) {
        assert.deepEqual(Object.keys(row.grades), attributes)
        assert.ok(Object.values(row.grades).every(grade => /^[ABCDN]$/.test(grade)))
        assert.ok(row.note.en && row.note.it && row.note.en !== row.note.it)
        assert.ok(row.sourceIds.length && row.sourceIds.every(id => audit.sources[id]?.url))
      }
      if (areaId === 'san-marco') {
        assert.equal(audit.ordinary[28].id, 'osm-19269730-b85da4625c20c8c0')
        assert.equal(audit.ordinary[36].grades.appearance, 'D')
        assert.deepEqual(audit.postMergeBindingChecks.map(({ id, status, releasedCommit }) =>
          [id, status, releasedCommit]), [
          ['grassi-teatrino', 'released', 'e588d3c75ce9c5d9ffb5e6775644c1d7086dc730'],
          ['campanile-west-belfry', 'released', '3896b595b8e1942e84ff3795e2b57a4af711b11e'],
          ['san-giorgio-crossing', 'released', '2693d77a658e2b7e75b99b616526bc38484d01f7'],
          ['san-giorgio-skyline', 'pending', undefined],
        ])
        const [grassi, campanile, crossing] = audit.postMergeBindingChecks
        assert.ok(audit.sources['grassi-released-scene'].url.includes(grassi.releasedCommit))
        assert.ok(audit.sources['campanile-released-scene'].url.includes(campanile.releasedCommit))
        assert.match(crossing.pullRequest, /\/185$/)
        assert.ok(audit.sources['san-giorgio-released-crossing'].url.includes(crossing.releasedCommit))
        for (const { featureIds, checks } of audit.postMergeBindingChecks) {
          assert.ok(featureIds.length && featureIds.every(id => all.some(row => row.id === id)))
          assert.ok(checks.length && checks.every(check => check.en && check.it && check.en !== check.it))
        }
      }
      const grades = {}
      for (const row of fixed) {
        for (const grade of Object.values(row.grades)) grades[grade] = (grades[grade] ?? 0) + 1
      }
      assert.deepEqual(audit.historicalScore, {
        status: 'pending', expectedAttributes: fixed.length * attributes.length,
        recordedAttributes: fixed.length * attributes.length, grades,
      })
      assert.ok(audit.corrections.length && audit.corrections.every(note => note.en && note.it))
      if (key === 'san-polo/1997') checkSanPolo1997Audit(audit)
      audits.set(key, { areaId, eraId, path: url.pathname, note: audit.note, audit })
    }
  }
  return audits
}

function checkSanPolo1997Audit(audit) {
  assert.equal(audit.editionDate, '1997-09-17')
  const { aima1996, mase1998 } = audit.aerialComparison.sources
  assert.equal(aima1996.date, '1996-08')
  assert.equal(mase1998.date, '1998-07-09')
  assert.equal(audit.sources.canaletto.url,
    'https://wallacelive.wallacecollection.org/eMP/eMuseumPlus?service=ExternalInterface&module=collection&objectId=65445&viewType=detailView')
  for (const locale of ['en', 'it']) {
    assert.match(audit.sources.canaletto.title[locale], /1740–50 .*Wallace Collection P511/)
  }
  assert.deepEqual(audit.roofScaleControl, { draw: 1, id: 'osm-19269730-f8fa4c1a59236bd5' })
  assert.deepEqual(audit.ordinary.map(row => row.draw), Array.from({ length: 30 }, (_, i) => i + 1))
  const dispositions = Object.groupBy(audit.ordinary, row => row.disposition)
  assert.deepEqual(Object.fromEntries(Object.entries(dispositions).map(([id, rows]) => [id, rows.length])), {
    principal: 15, partial: 10, held: 5,
  })
  const draw24 = audit.ordinary[23]
  assert.equal(draw24.id, market.stockId)
  assert.equal(draw24.openNotch, true)
  assert.deepEqual(draw24.flightFrames, { aima1996: ['128130w'], mase1998: ['127160', '128130'] })
  assert.deepEqual(draw24.releasedRoofIds, Object.keys(market.markets))
  assert.deepEqual(audit.releasedCorrection.roofs.map(row => row.id), draw24.releasedRoofIds)
  assert.equal(audit.releasedCorrection.pullRequest, 150)
  assert.equal(draw24.grades.roof, 'C')
  assert.deepEqual(audit.targetDateHolds, {
    roofColour: 'D', roofCovering: 'D', roofPitch: 'D', eaves: 'D', groundWallPerimeter: 'D',
    wallMaterial: 'D', wallFinish: 'D', facadeOpenings: 'D', trim: 'D', fittings: 'D',
  })
  assert.deepEqual(audit.mandatory.map(row => row.role), [
    'active-stone-bridge', ...Array(5).fill('earlier-chronology-or-depiction'), 'later-restoration',
  ])
  for (const row of audit.ordinary) {
    assert.ok(row.july1998RoofSurface.en && row.july1998RoofSurface.it)
  }
  for (const row of audit.mandatory) {
    for (const field of ['form', 'eavesAndRoof', 'material', 'trim', 'facade']) {
      assert.ok(row[field].en && row[field].it)
    }
  }
}

async function checkDownloads(origin, prefix) {
  async function json(url) {
    const response = await fetch(url)
    assert.equal(response.status, 200, String(url))
    assert.match(response.headers.get('content-type'), /^application\/json/)
    if (prefix) assert.equal(response.headers.get('cache-control'), 'public, max-age=31536000, immutable')
    return response.json()
  }
  const [early, late, combined] = await Promise.all([earlyPath, latePath, combinedPath]
    .map(path => json(origin + prefix + path + '?download=1')))
  checkInventories(early, late, combined)
  const auditInventories = [[latePath, late], [combinedPath, combined]]
  const fixedPacketAudits = await checkFixedPacketAudits(origin, prefix, auditInventories, json)
  for (const [path, inventory] of auditInventories) {
    const rows = inventory.rows.filter(row => row.fixedAudit)
    assert.deepEqual(rows.map(row => [row.areaId, row.eraId]), [['cannaregio', '1913'], ['cannaregio', '1997']])
    for (const [row, auditPath] of [[rows[0], cannaregio1913AuditPath], [rows[1], fixedAuditPath]]) {
      assert.equal(row.fixedAudit.record, auditPath)
      assert.equal(new URL(row.fixedAudit.recordHref, origin + prefix + path).pathname, prefix + auditPath)
    }
  }
  const historicalNotes = new Map(combined.rows.filter(row => row.historicalNote)
    .map(({ areaId, eraId, historicalNote }) => [areaId + '/' + eraId, historicalNote]))
  assert.deepEqual([...historicalNotes.keys()].sort(), [
    'dorsoduro/1997', 'giudecca/1500', 'giudecca/c1729', 'san-polo/c1729',
  ])
  const historicalNote = historicalNotes.get('san-polo/c1729')
  const montorioNote = historicalNotes.get('giudecca/1500')
  const riosaNote = historicalNotes.get('dorsoduro/1997')
  const cordamiNote = historicalNotes.get('giudecca/c1729')
  const giudecca1729 = late.rows.find(row => row.areaId === 'giudecca' && row.eraId === 'c1729')
  const [corteGrandeNote, mortorio1729Note] = giudecca1729.additionalHistoricalNotes
  assert.equal(giudecca1729.additionalHistoricalNotes.length, 2)
  assert.deepEqual(late.rows.filter(row => row.additionalHistoricalNotes), [giudecca1729])
  assert.deepEqual(cordamiNote.sources.map(source => source.url), [
    'https://www.loc.gov/item/2006629148/',
    'https://www.conoscerevenezia.it/?p=39953',
    'https://asve.arianna4.cloud/patrimonio/907915d2-6eb9-42d3-a97a-1df0751467a8',
    'https://archiviodistatovenezia.it/wp-content/uploads/2026/11/Tiepolo-Fonti-per-la-storia-dellarchitettura.pdf#page=16',
  ])
  assert.equal(corteGrandeNote.sources[2].url, cordamiNote.sources[2].url)
  assert.equal(mortorio1729Note.sources[2].url, 'https://asve.arianna4.cloud/patrimonio/a6224609-6ab9-42c7-976e-ade30742eb0b')
  const giudeccaTraces = await json(origin + prefix + '/district-tracings/' + giudecca1729.traceRecord)
  assert.deepEqual(historicalNote.sources.map(source => source.url), [
    'https://github.com/epfl-timemachine/venice-1740-landregister/blob/6a01d71595738e168c9290b490c4b1bb408067a7/1740_Catastici_2026-05-12.tsv#L29295-L29301',
    'https://doi.org/10.5281/zenodo.16761169',
    'https://www.loc.gov/item/2006629148/',
  ])
  assert.deepEqual(montorioNote.sources.map(source => source.url), [
    'https://archive.org/details/bub_gb_O6jAykzH6-sC/page/485/mode/1up',
    'https://www.loc.gov/item/2006629148/',
    'https://www.conoscerevenezia.it/?p=39953',
    'https://asve.arianna4.cloud/patrimonio/a6224609-6ab9-42c7-976e-ade30742eb0b',
    'https://www.clevelandart.org/art/1949.565',
  ])
  assert.deepEqual(riosaNote.sources.map(source => source.url), [
    'https://services1.arcgis.com/eXYpYpb2YAyfczgX/arcgis/rest/services/foto_aeree_vista/FeatureServer/1/72524?f=pjson',
    'https://services1.arcgis.com/eXYpYpb2YAyfczgX/arcgis/rest/services/foto_aeree_vista/FeatureServer/1/86991?f=pjson',
    'https://ocio-venezia.it/media/pages/report/cura-san-marco-14-novembre-2020/50d4aab630-1728405916/2020-10-17-dossier-c.u.r.a.-santa-marta-e-dorsoduro-alto.pdf#page=3',
    'https://www.conoscerevenezia.it/wp-content/uploads/photo-gallery/CSDD1983/DSC_5897.JPG',
  ])
  assert.match(riosaNote.note.en, /The street photograph dated 18 December 2017 mainly shows the banded building across Calle Larga Riosa\./)
  assert.match(riosaNote.note.it, /La fotografia del 18 dicembre 2017 mostra soprattutto l’edificio a fasce sull’altro lato di Calle Larga Riosa\./)
  const reports = new Map()
  for (const [path, inventory, relativePrefix] of [
    [earlyPath, early, './'], [combinedPath, combined, './'], [latePath, late, '../reviews/'],
  ]) {
    for (const row of inventory.rows) {
      const { record, recordHref, reviewer, date, status, note, download, followUp } = row.review.independent
      if (!record) continue
      const url = new URL(recordHref ?? record, origin + prefix + path)
      const report = await json(url)
      assert.equal(recordHref, relativePrefix + record.slice('/reviews/'.length))
      assert.equal(url.pathname, prefix + record)
      assert.deepEqual({ reviewer, date, status, note }, {
        reviewer: report.reviewer, date: report.date, status: report.status, note: report.note,
      })
      reports.set(url.pathname, { eraId: row.eraId, note, releaseNotes: row.releaseNotes, download, followUp })
    }
  }
  assert.ok(reports.has(prefix + areaReview('san-polo', '1846').review.independent.record))
  const previousLocation = globalThis.location
  const previousDocument = globalThis.document
  try {
    // The page names its release, as src/release-path.js reads it.
    globalThis.document = { documentElement: { dataset: { release: prefix } } }
    for (const [locale, entry, reportLabel] of [['en', '/', 'Review report'], ['it', '/it/', 'Rapporto']]) {
      const page = await fetch(origin + entry)
      assert.equal(page.status, 200)
      assert.equal(new URL(page.url).pathname, entry)
      assert.ok((await page.text()).includes(`<html lang="${locale}" data-release="${prefix}">`))
      globalThis.location = new URL(page.url)
      const editionsById = new Map(editions(locale).map(edition => [edition.id, edition]))
      const panel = reviewPanel(editionsById.get('c1729'), places[0], places, '', locale)
      const district = panel.match(/<section><h4>San Polo<\/h4>.*?<\/section>/s)?.[0]
      const card = district?.match(/<details data-historical-note>.*?<\/details>/s)?.[0]
      assert.ok(card?.includes(`<summary>${h(historicalNote.title[locale])}</summary>`))
      assert.ok(card.includes(`<p>${h(historicalNote.note[locale])}</p>`))
      for (const source of historicalNote.sources) {
        assert.ok(card.includes(`href="${h(source.url)}"`))
        assert.ok(card.includes(h(source.title[locale])))
      }
      assert.match(card, /EPFL\) · CC BY 4\.0/)
      const montorioPanel = reviewPanel(editionsById.get('1500'), places[0], places, '', locale)
      const giudecca = montorioPanel.match(/<section><h4>Giudecca<\/h4>.*?<\/section>/s)?.[0]
      const montorioCard = giudecca?.match(/<details data-historical-note>.*?<\/details>/s)?.[0]
      assert.ok(montorioCard?.includes(`<summary>${h(montorioNote.title[locale])}</summary>`))
      assert.ok(montorioCard.includes(`<p>${h(montorioNote.note[locale])}</p>`))
      for (const source of montorioNote.sources) {
        assert.ok(montorioCard.includes(`href="${h(source.url)}"`))
        assert.ok(montorioCard.includes(h(source.title[locale])))
      }
      assert.equal(montorioPanel.match(/data-historical-note/g)?.length, 1)
      const giudeccaDistrict = panel.match(/<section><h4>Giudecca<\/h4>.*?<\/section>/s)?.[0]
      const giudeccaCards = giudeccaDistrict?.match(/<details data-historical-note>.*?<\/details>/gs)
      assert.equal(giudeccaCards?.length, 3)
      for (const [index, [note, title, lots, traceId]] of [
        [cordamiNote, 'Corte dei Cordami', /459.*460/],
        [corteGrandeNote, 'Corte Grande', /466.*482.*483/, 'giudecca-corte-grande-block-c1729'],
        [mortorio1729Note, 'Calle del Mortorio / Montorio', /567.*565.*563.*562.*560/, 'giudecca-calle-del-mortorio-block-c1729'],
      ].entries()) {
        const card = giudeccaCards[index]
        assert.ok(card.includes(`<summary>${title}</summary>`))
        assert.ok(card.includes(`<p>${h(note.note[locale])}</p>`))
        assert.match(note.note[locale], lots)
        assert.match(note.note[locale], locale === 'en' ? /1711 and 1740.*remain unexamined/ : /1711 e del 1740.*restano da consultare/)
        for (const source of note.sources) {
          assert.ok(card.includes(`href="${h(source.url)}"`))
          assert.ok(card.includes(h(source.title[locale])))
        }
        if (traceId) {
          const trace = giudeccaTraces.records[traceId]
          assert.ok(traceCard('c1729', trace, giudeccaTraces.sources, locale).includes(card))
          assert.doesNotMatch(traceCard('1500', trace, giudeccaTraces.sources, locale), /data-historical-note/)
        }
      }
      assert.equal(panel.match(/data-historical-note/g)?.length, 4)
      const panel1913 = reviewPanel(editionsById.get('1913'), places[0], places, '', locale)
      const cannaregio1913 = panel1913.match(/<section><h4>Cannaregio<\/h4>.*?<\/section>/s)?.[0]
      const downloadLabel = locale === 'it' ? 'Scarica la verifica a campione fisso' : 'Download the fixed-area audit'
      const download1913 = cannaregio1913?.match(/href="([^"]+\/cannaregio-1913\.json)" download>/)?.[1]
      assert.equal(download1913, prefix + cannaregio1913AuditPath)
      assert.ok(cannaregio1913.includes(`href="${download1913}" download>${downloadLabel}</a>`))
      const audit1913 = await json(new URL(download1913, page.url))
      const frozen1913 = {
        eraId: audit1913.edition, area: audit1913.area, population: audit1913.population,
        mandatory: audit1913.mandatory.map(row => row.id),
        ordinary: audit1913.ordinary.map(row => [row.id, ...row.anchor]),
      }
      assert.equal(createHash('sha256').update(JSON.stringify(frozen1913)).digest('hex'),
        '19f187b7b4845fd11cfcc339c81aecb4243f8214eaf06f690558552dbc9388e6')
      assert.equal(audit1913.status, 'corrections-required')
      assert.equal(audit1913.reviewedRevision, '9a7bbb29faa1124201f411c41f58fcf1e72e5876')
      assert.deepEqual(Object.fromEntries(Object.entries(Object.groupBy(audit1913.ordinary, row => row.disposition))
        .map(([id, rows]) => [id, rows.length])), { R: 10, P: 24, B: 28, H: 22 })
      assert.ok(audit1913.ordinary.every((row, index) => row.draw === index + 1 &&
        row.releasedModel.wallTileRefs.length && row.observationAndCheck[locale]?.trim()))
      assert.ok(audit1913.mandatory.every(row => row.releasedLocator[locale]?.trim() && row.disposition[locale]?.trim()))
      const civran = audit1913.ordinaryDetails.civran
      assert.equal(civran.id, audit1913.ordinary[32].id)
      assert.equal(civran.observationDate, '1918-04-23')
      assert.equal(civran['1918VisibleFaceGrade'], 'B')
      assert.equal(civran.edgeCorrespondenceGrade, 'C')
      assert.equal(civran['1913FinishGrade'], 'D')
      assert.equal(civran['1913Disposition'], 'held')
      assert.ok(civran.note[locale]?.trim())
      const station = audit1913.santaLucia
      assert.equal(station.locatorId, santaLucia1913Locator.properties.id)
      assert.deepEqual(station.releasedEndpoints, santaLucia1913Locator.geometry.coordinates)
      assert.ok(frozen1913.mandatory.includes(station.relatedMandatoryId))
      assert.ok(!frozen1913.mandatory.includes(station.locatorId))
      assert.equal(station.inlandProxyGapM, 104.62)
      assert.equal(station.fs1926HeldOutLandingMissM, 15.97)
      assert.equal(station.groundAndLevels, 'held')
      assert.ok(station.note[locale]?.trim())
      assert.ok(audit1913.outOfSampleControls.every(control => control.note[locale]?.trim()))

      const panel1997 = reviewPanel(editionsById.get('1997'), places[0], places, '', locale)
      const cannaregio = panel1997.match(/<section><h4>Cannaregio<\/h4>.*?<\/section>/s)?.[0]
      const fixedAuditDownload = cannaregio?.match(/href="([^"]+\/cannaregio-1997\.json)" download>/)?.[1]
      assert.equal(fixedAuditDownload, prefix + fixedAuditPath)
      assert.ok(cannaregio.includes(`href="${fixedAuditDownload}" download>${downloadLabel}</a>`))
      const audit = await json(new URL(fixedAuditDownload, page.url))
      const frozen = {
        eraId: audit.edition, area: audit.area, population: audit.population,
        mandatory: audit.mandatory.map(row => row.id),
        ordinary: audit.ordinary.map(row => [row.id, ...row.anchor]),
      }
      // Hash the Cannaregio 1997 packet from the pinned draw, excluding other editions.
      assert.equal(createHash('sha256').update(JSON.stringify(frozen)).digest('hex'),
        'b48ce33cb6f3ffd4712595f70acfa24340a931d2ac5155395fabbb8382c3f87c')
      const dispositions = Object.groupBy(audit.ordinary, row => row.disposition)
      assert.deepEqual(Object.fromEntries(Object.entries(dispositions).map(([id, rows]) => [id, rows.length])),
        { R: 29, P: 33, H: 25 })
      assert.ok(audit.ordinary.every((row, index) => row.draw === index + 1 && row.observationAndCheck[locale]?.trim()))
      assert.ok(audit.mandatory.every(row => row.disposition[locale]?.trim() &&
        row.positionFormHeightAndRoof[locale]?.trim() && row.materialTrimAndOpenings[locale]?.trim()))
      const ghetto = audit.photographedControls.ghettoNuovo
      assert.equal(ghetto.observationDate, '2014-05-22')
      assert.equal(ghetto.observed2014Face.openingPatternGrade, 'B')
      assert.equal(ghetto.september1997Limits.grades.facadeOpenings, 'D')
      assert.ok(ghetto.september1997Limits.note[locale]?.trim())
      assert.ok(audit.corrections.every(row => row.note[locale]?.trim()))
      const dorsoduro = panel1997.match(/<section><h4>Dorsoduro<\/h4>.*?<\/section>/s)?.[0]
      const riosaCard = dorsoduro?.match(/<details data-historical-note>.*?<\/details>/s)?.[0]
      assert.equal(panel1997.match(/data-historical-note/g)?.length, 1)
      assert.ok(riosaCard?.includes(`<summary>${h(riosaNote.title[locale])}</summary>`))
      assert.ok(riosaCard.includes(`<p>${h(riosaNote.note[locale])}</p>`))
      for (const source of riosaNote.sources) {
        assert.ok(riosaCard.includes(`href="${h(source.url)}"`))
        assert.ok(riosaCard.includes(h(source.title[locale])))
      }
      for (const { areaId, eraId, path, note } of fixedPacketAudits.values()) {
        const name = late.rows.find(row => row.areaId === areaId).area
        const panel = eraId === '1997' ? panel1997 : panel1913
        const district = panel.match(new RegExp(`<section><h4>${name}</h4>.*?</section>`, 's'))?.[0]
        const label = locale === 'it' ? 'Scarica la verifica del campione' : 'Download the fixed-sample audit'
        assert.ok(district?.includes(`href="${path}" download>${label}</a>`))
        assert.ok(district.includes(h(note[locale])))
        if (areaId === 'san-marco' || eraId === '1997') {
          const chooser = panel.match(/<details id="sample-chooser">.*?<\/details>/s)?.[0]
          assert.ok(chooser?.includes(`href="${path}" download>${label} · ${name}</a>`))
          assert.ok(!reviewPanel(editionsById.get('1846'), places[0], places, '', locale).includes(path))
        }
      }
      const { path: sanPoloPath, audit: sanPolo } = fixedPacketAudits.get('san-polo/1913')
      for (const draw of [4, 9, 13, 22]) {
        const row = sanPolo.ordinary[draw - 1]
        const properties = { building_id: row.id, tier: 'wall' }
        const card = featureCard('1913', 'ordinary-building', locale, properties)
        assert.ok(card.includes(h(row.title[locale])))
        assert.ok(card.includes(h(row.note[locale])))
        assert.ok(card.includes(locale === 'it' ? '25 maggio 1982' : '25 May 1982'))
        assert.ok(card.includes(locale === 'it' ? '28 giugno 1982' : '28 June 1982'))
        assert.ok(card.includes(` / ${locale === 'it' ? 'Estrazione n.' : 'Draw'} ${draw}</p>`))
        assert.ok(card.includes(`href="${sanPoloPath}" download`))
        assert.equal((card.match(/<dd>D · /g) ?? []).length, 6)
        for (const id of row.sourceIds) {
          const { title, url } = sanPolo.sources[id]
          assert.ok(card.includes(`href="${h(url)}"`))
          assert.ok(card.includes(h(title[locale])))
        }
        const otherEdition = featureCard('c1886', 'ordinary-building', locale, properties)
        assert.ok(!otherEdition.includes(h(row.note[locale])))
      }
      for (const eraId of ['1846', '1913', 'today']) {
        assert.doesNotMatch(reviewPanel(editionsById.get(eraId), places[0], places, '', locale), /data-historical-note/)
      }
      for (const [report, { eraId, note, releaseNotes, download: auditDownload, followUp }] of reports) {
        const era = editions(locale).find(edition => edition.id === eraId)
        const markup = earlyEditionIds.includes(eraId)
          ? earlyReview(era, { water: 'working', reading: 'forlati', inspection: '' }, locale)
          : reviewPanel(era, places[0], places, '', locale)
        const download = markup.match(/href="([^"]+\/coverage\.json)" download/)[1]
        assert.equal(download, prefix + combinedPath)
        if (releaseNotes) {
          const historicalLabel = locale === 'it' ? 'Rapporto storico' : 'Historical review report'
          assert.ok(markup.includes(`href="${report}">${historicalLabel}</a>`))
          assert.ok(releaseNotes.every(item => markup.includes(h(item[locale]))))
          assert.ok(!markup.includes(h(note[locale])))
        } else {
          const label = auditDownload ? (locale === 'it' ? 'Scarica il rapporto' : 'Download review report') : reportLabel
          assert.ok(markup.includes(`href="${report}"${auditDownload ? ' download' : ''}>${label}</a>`))
          assert.ok(markup.includes(h(note[locale])))
          if (followUp) assert.ok(markup.includes(h(followUp[locale])))
        }
      }
    }
  } finally {
    globalThis.location = previousLocation
    globalThis.document = previousDocument
  }
}

test('the built atlas stages coverage and report links under its release in both languages', async t => {
  const root = resolve(await mkdtemp('.coverage-test-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const publicDir = join(root, 'public')
  const out = join(root, 'dist')
  await mkdir(join(publicDir, 'modern'), { recursive: true })
  await cp('public/modern/lagoon-context.geojson', join(publicDir, 'modern/lagoon-context.geojson'))
  const roofs = 'roofscape/0_-11340.json.gz'
  await cp(join('public', roofs), join(publicDir, roofs))
  await cp('public/reviews/district-audits', join(publicDir, 'reviews/district-audits'), { recursive: true })
  await cp('public/reviews/building-draws.json', join(publicDir, 'reviews/building-draws.json'))
  const people = 'city/people/c840.json'
  await cp(join('public', people), join(publicDir, people))
  await build({ publicDir, logLevel: 'silent', build: { outDir: out } })
  const readAsset = path => readFile(join(out, path))
  const packed = JSON.parse(gunzipSync(await readAsset(roofs)).toString())
  assert.deepEqual(packed, packRoofs(JSON.parse(gunzipSync(await readFile(join('public', roofs))).toString())))
  const [early, late, combined] = await Promise.all([earlyPath, latePath, combinedPath].map(readAsset))
  const inventory = JSON.parse(combined)
  const manifest = JSON.parse(await readAsset('collection-manifest.json'))
  const version = await verifyCollection(out)
  const packedPeople = await readAsset(people)
  assert.deepEqual(JSON.parse(packedPeople), packPeople(JSON.parse(await readFile(join('public', people), 'utf8'))))
  assert.equal(new Map(manifest.files).get(people), createHash('sha256').update(packedPeople).digest('hex'))
  for (const [path, asset] of [[earlyPath, early], [latePath, late], [combinedPath, combined]]) {
    assert.equal(new Map(manifest.files).get(path.slice(1)), createHash('sha256').update(asset).digest('hex'))
  }
  const base = new URL('/releases/' + version + combinedPath, 'https://atlas.example')
  const traced = inventory.rows.find(row => row.tracedFeatures?.length)
  const trace = new URL(traced.assets.traceGeometry, base)
  assert.equal(trace.pathname, '/releases/' + version + '/district-tracings/' + traced.traceGeometry)
  assert.ok((await readAsset('district-tracings/' + traced.traceGeometry)).length)
  const stage = join(root, 'stage')
  assert.equal(await stageCollection(out, stage), version)
  const server = createStageServer(stage)
  t.after(() => new Promise(resolve => {
    server.close(resolve)
    server.closeAllConnections()
  }))
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  await checkDownloads('http://127.0.0.1:' + server.address().port, '/releases/' + version)
})

test('Vite development serves coverage and report links from the site root in both languages', async t => {
  const root = resolve(await mkdtemp('.coverage-dev-test-'))
  let server
  t.after(async () => {
    try {
      await server?.close()
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })
  server = await createServer({
    cacheDir: join(root, 'cache'), logLevel: 'silent',
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { host: '127.0.0.1', port: 0, watch: null, ws: false },
  })
  await server.listen()
  await checkDownloads(new URL(server.resolvedUrls.local[0]).origin, '')
})

test('the early inventory exhausts delivered geometry and separates church readings from base features', () => {
  const { rows } = runAudit(['inventory', '--early'])
  for (const era of earlyEditionIds) {
    const local = rows.filter(row => row.eraId === era)
    const expected = new Set(churchReadings.flatMap(reading => earlySiteFeatures(era, reading).features.map(f => f.properties.id)))
    assert.deepEqual(new Set(local.flatMap(row => row.featureIds)), expected)
    assert.deepEqual(new Set(local.flatMap(row => row.landscapeFeatureIds)), new Set(earlyLandscape(era).features.map(f => f.id)))
  }
  const row = (era, area) => rows.find(row => row.eraId === era && row.areaId === area)
  assert.deepEqual(row('c840', 'rivoalto').alternatives.dorigo, ['ducal-first-dorigo', 'ducal-first-dorigo-atrium'])
  assert.ok(row('c840', 'rivoalto').featureIds.includes('olivolo-castle'))
  assert.ok(row('c1346', 'san-marco').featureIds.includes('medieval-san-giorgio-monastic-ground'))
  assert.ok(row('c1346', 'san-marco').featureIds.includes('medieval-rialto-east-bank'))
  assert.ok(!row('c1346', 'san-polo').featureIds.includes('medieval-rialto-east-bank'))
  assert.ok(!row('c540', 'northern-lagoon').featureIds.includes('torcello-port-warehouse'))
  assert.ok(row('c700', 'northern-lagoon').featureIds.includes('torcello-port-warehouse'))
  assert.deepEqual(row('c540', 'northern-lagoon').alternatives['early-quay'], ['torcello-port-bank'])
  assert.deepEqual(row('c700', 'northern-lagoon').alternatives['early-timber-house'], ['torcello-canal-housing-evidence'])
  assert.equal(row('c840', 'lido-mainland-edge').featureIds.length, 0)
})

test('every early row names its extent, owner and geometry and derives its events and grades', () => {
  const { rows } = earlyInventory()
  const readExport = file => JSON.parse(gunzipSync(readFileSync('research/data/period-city/' + file)).toString('utf8'))
  const exports = Object.fromEntries(['c1200', 'c1346'].map(eraId =>
    [eraId, { blocks: readExport(`blocks-${eraId}.geojson.gz`), canals: readExport(`canals-${eraId}.geojson.gz`) }]))
  const eventAreas = new Map(JSON.parse(readFileSync('research/data/period-city/events.json', 'utf8')).events
    .map(event => [event.id, event.area]))
  // The abbreviation in "c. 1200" ends no sentence. Each English sentence has its Italian counterpart.
  const sentences = text => text.split(/(?<!\bc)\.(?:\s|$)/).filter(Boolean).length
  // A sorts before D, so the last graded letter is the weakest.
  const weakest = list => Object.fromEntries(evidenceAttributes.map(attribute =>
    [attribute, list.map(grades => grades[attribute]).filter(grade => grade !== 'N').sort().at(-1) ?? 'N']))
  for (const row of rows) {
    const key = row.areaId + '/' + row.eraId
    checkRowFields(row)
    assert.equal(row.owner, row.name.en)
    for (const field of ['extent', 'geometry']) {
      assert.notEqual(row[field].en, row[field].it, `${key} ${field}`)
      assert.equal(sentences(row[field].en), sentences(row[field].it), `${key} ${field}`)
    }
    const site = new Map(churchReadings.flatMap(reading => earlySiteFeatures(row.eraId, reading).features)
      .map(({ properties }) => [properties.id, properties.grades]))
    const ground = new Map(earlyLandscape(row.eraId).features.map(({ id, properties }) => [id, properties.grades]))
    const grades = [...row.featureIds.map(id => site.get(id)), ...row.landscapeFeatureIds.map(id => ground.get(id))]
    const events = []
    const { blocks, canals } = exports[row.eraId] ?? { blocks: { features: [] }, canals: { features: [] } }
    for (const { properties } of blocks.features) {
      if (properties.area !== row.areaId) continue
      // Block groups carry the events of their open plots.
      events.push(...properties.events ?? [])
      if (!['roof-unit', 'open-plot'].includes(properties.kind)) continue
      grades.push(blocks.profiles[properties.setting][properties.kind === 'open-plot' ? 'plotGrades' : 'grades'])
    }
    for (const { properties } of canals.features) {
      if (!properties.event || !eventAreas.get(properties.event).includes(row.areaId)) continue
      grades.push(properties.grades)
      events.push(properties.event)
    }
    assert.deepEqual(row.grades, weakest(grades), key)
    assert.deepEqual(row.eventIds, [...new Set(events)].sort().map(id => 'period-city-' + id), key)
  }
  // The 1808 canal reaches and the churches name no area. Nothing in them is weaker than the houses' C.
  for (const { blocks, canals } of Object.values(exports)) {
    const unassigned = [...canals.features.map(({ properties }) => properties.grades),
      ...Object.values(blocks.landmarks.records).map(record => record.grades)]
    assert.ok(unassigned.every(grades => Object.values(grades).every(grade => /^[ABCN]$/.test(grade))))
  }
  const sestieri = rows.filter(row => exports[row.eraId] && row.areaId !== 'giudecca' &&
    !['northern-lagoon', 'lido-mainland-edge'].includes(row.areaId))
  assert.equal(sestieri.length, 12)
  for (const row of sestieri) assert.ok(Object.values(row.grades).every(grade => grade === 'C' || grade === 'D'))
  const row = (eraId, areaId) => rows.find(row => row.eraId === eraId && row.areaId === areaId)
  // The houses give c. 1200 Dorsoduro, which has no dated site, its roof grade.
  assert.deepEqual([row('c1200', 'dorsoduro').featureIds, row('c1200', 'dorsoduro').grades.roof], [[], 'C'])
  assert.equal(row('421', 'rivoalto').grades.roof, 'N')
  assert.deepEqual(row('c1200', 'castello').eventIds, ['period-city-rio-de-sant-antonin-fill'])
  assert.ok(row('c1346', 'cannaregio').eventIds.includes('period-city-rio-de-la-maddalena-fill'))
  assert.deepEqual(rows.filter(row => row.eventIds.length), sestieri)
})

const audit = fileURLToPath(new URL('../scripts/evidence-audit.mjs', import.meta.url))
function runAudit(args, input) {
  return JSON.parse(execFileSync(process.execPath, [audit, ...args], {
    input: input === undefined ? undefined : JSON.stringify(input), encoding: 'utf8', stdio: 'pipe',
    maxBuffer: 4 * 1024 * 1024,
  }))
}

test('the CLI keeps the late contract and returns sources for the selected early reading and water', () => {
  const late = runAudit(['inventory'])
  assert.equal(late.rows.length, 108)
  assert.deepEqual(Object.keys(late), ['sources', 'rows'])
  assert.equal(runAudit(['inventory', '--all']).rows.length, 153)
  const evidence = input => runAudit(['evidence', '-'], input)
  assert.equal(evidence({ eraId: '1846', id: 'ponte-dell-accademia' }).state, 'absent')

  const reading = evidence({ eraId: 'c840', id: 'ducal-first-dorigo', reading: 'dorigo' })
  assert.equal(reading.reading, 'dorigo')
  assert.deepEqual(Object.keys(reading.sources), reading.sourceIds)
  assert.deepEqual(reading.areaIds, ['rivoalto'])
  assert.equal(reading.grades.footprint, 'C')
  assert.throws(() => evidence({ eraId: 'c840', id: 'ducal-first-dorigo', reading: 'forlati' }), /No early feature/)
  const shore = earlyLandscape('c700', 'high').features.find(f => f.properties.uncertain)
  const land = evidence({ eraId: 'c700', id: shore.id, water: 'high' })
  assert.equal(land.classification, shore.properties.classification)
  assert.deepEqual(land.sourceIds, Object.keys(land.sources))
})
