import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { checkSampledEaves } from '../scripts/check-sampled-eaves.mjs'
import { buildIndex, githubBase, headingSlug, noteFile, noteLink, renderNote, researchAssets } from '../scripts/research-page.mjs'
import { coveringFiles, fileCovers, filterGaps, filterSources, isLanding, matchesQuery, normalized, parseRoute, reviewStatus, routeHref } from '../src/research/model.js'

const fixture = {
  editions: ['1500', 'c1729', '1846'].map(id => ({ id, label: { en: id, it: id } })),
  areas: [{ id: 'giudecca' }, { id: 'san-polo' }],
  areaEditions: [{ key: 'giudecca/1846', stages: {} }, { key: 'giudecca/1500', stages: {} }, { key: 'san-polo/1846', stages: {} }],
  notes: [
    { path: 'research/notes/districts/giudecca.md', title: { en: 'Giudecca', it: 'Giudecca' }, summary: { en: 's', it: 's' }, editions: ['1846'], areas: ['giudecca'], sources: [0] },
    { path: 'research/notes/city/period-city.md', title: { en: 'Parcels', it: 'Particelle' }, summary: { en: 's', it: 's' }, editions: ['1846'], areas: [], sources: [1] },
  ],
  datasets: [{ path: 'research/data/giudecca.json', title: { en: 'Data', it: 'Dati' }, summary: { en: 's', it: 's' }, editions: [], areas: ['giudecca'], sources: [] }],
  sources: [
    { url: 'https://a.org/ughi', title: 'Iconografica rappresentatione', holder: 'Library of Congress', type: 'map', note: { en: 'Città plan', it: 'Pianta' }, citedBy: ['n0', 'csrc/x.js'] },
    { url: 'https://b.org/austrian', title: 'Austrian sheet', holder: 'ASVe', type: 'archive', note: { en: 'Sheet', it: 'Foglio' }, citedBy: ['n1'] },
  ],
}

test('routes keep their filters and name their page', () => {
  assert.deepEqual(parseRoute('?tab=questions&era=1846&q=Fisola&status=archive'),
    { page: 'browse', id: null, tab: 'questions', q: 'Fisola', era: '1846', district: '', type: '', status: 'archive', show: 0, view: '', attr: '', exact: '' })
  assert.equal(parseRoute('?tab=nonsense').tab, 'sources')
  assert.deepEqual([parseRoute('?ae=giudecca%2F1846').page, parseRoute('?ae=giudecca%2F1846').id], ['ae', 'giudecca/1846'])
  assert.equal(routeHref({ note: 'research/notes/a.md', q: '', show: 0 }), '?note=research%2Fnotes%2Fa.md')
  assert.equal(routeHref({}), '?')
})

test('only the bare directory address is the front page', () => {
  for (const search of ['', '?', '?show=2', '?q=&era='])
    assert.ok(isLanding(search), search)
  for (const search of ['?tab=sources', '?q=rialto', '?era=1500', '?district=castello', '?type=map', '?status=archive', '?place=arsenale', '?source=https%3A%2F%2Fa.org', '?ae=giudecca%2F1846', '?note=research%2Fnotes%2Fa.md'])
    assert.ok(!isLanding(search), search)
})

test('search ignores accents and case and needs every word', () => {
  assert.ok(matchesQuery(['Iconografica rappresentatione della inclita città'], 'CITTA iconografica'))
  assert.ok(!matchesQuery(['Iconografica'], 'iconografica ughi'))
  assert.ok(matchesQuery(['anything'], '  '))
  for (const text of ['Città È  Ångström', 'citta\u0300 e\u0301\u0323', 'S. Zan Degolà\n“Ἑλλάς” – İ ﬁ 1500'])
    assert.equal(normalized(text), text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase())
})

test('a search reads each source once and finds words split between a source and its feature record', () => {
  let reads = 0
  const source = { ...fixture.sources[0], uses: [{ feature: 'campanile', editions: ['1846'], area: 'giudecca', findings: [] }] }
  Object.defineProperty(source, 'creator', { get: () => { reads++; return 'Ludovico Ughi' } })
  const found = q => filterSources({ ...fixture, sources: [source, fixture.sources[1]] }, { ...parseRoute(''), q }).length
  assert.equal(found(''), 2)
  assert.equal(reads, 0)
  assert.deepEqual(['ughi', 'ughi campanile', 'ughi arsenale', 'campanile austrian', 'austrian'].map(found), [1, 1, 0, 0, 1])
  assert.equal(reads, 1)
})

test('sources filter by the dates and areas of the files that cite them, most cited first', () => {
  const route = parseRoute('')
  assert.deepEqual(filterSources(fixture, route).map(({ i }) => i), [0, 1])
  assert.deepEqual(filterSources(fixture, { ...route, district: 'giudecca' }).map(({ i }) => i), [0])
  assert.deepEqual(filterSources(fixture, { ...route, type: 'archive' }).map(({ i }) => i), [1])
  assert.deepEqual(filterSources(fixture, { ...route, era: '1500' }).map(({ i }) => i), [])
})

test('an area–edition gathers its own files and the citywide files for its date', () => {
  const { local, citywide } = coveringFiles(fixture, 'giudecca/1846')
  assert.deepEqual(local.map(({ entry }) => entry.path), ['research/notes/districts/giudecca.md', 'research/data/giudecca.json'])
  assert.deepEqual(citywide.map(({ entry }) => entry.path), ['research/notes/city/period-city.md'])
  assert.deepEqual(fileCovers(fixture, fixture.datasets[0]), ['giudecca/1846', 'giudecca/1500'])
})

test('review status follows every stage required by the edition', () => {
  const passed = { status: 'passed' }
  const corrections = { status: 'corrections-required' }
  assert.equal(reviewStatus({ independent: passed, archaeology: corrections }, '421'), 'corrections')
  assert.equal(reviewStatus({ independent: passed }, 'c700'), 'pending')
  assert.equal(reviewStatus({ independent: passed, archaeology: passed }, 'c840'), 'passed')
  assert.equal(reviewStatus({ independent: passed }, 'c1200'), 'passed')
  assert.equal(reviewStatus({ independent: { status: 'passed' } }), 'passed')
  assert.equal(reviewStatus({ independent: { status: 'corrections-required' }, research: { status: 'passed' } }), 'corrections')
  assert.equal(reviewStatus({ research: { status: 'passed' } }), 'pending')
})

test('links in a note open notes and data in the directory and other repository files on GitHub', () => {
  const note = 'research/notes/districts/giudecca.md'
  assert.equal(noteLink('../city/period-city.md#giudecca-period-mask', note), '?note=research%2Fnotes%2Fcity%2Fperiod-city.md#giudecca-period-mask')
  assert.equal(noteLink('../../data/district-work/giudecca.json', note), '?dataset=research%2Fdata%2Fdistrict-work%2Fgiudecca.json')
  assert.equal(noteLink('../../../docs/human-actions.md#actions', note), githubBase + 'docs/human-actions.md#actions')
  assert.equal(noteLink('https://www.loc.gov/item/2006629148/', note), 'https://www.loc.gov/item/2006629148/')
  assert.equal(noteLink('#redentore-waterfront', note), '#redentore-waterfront')
  assert.equal(noteLink('../../data/survey-registrations/', 'research/notes/city/cadastre.md'),
    githubBase.replace('/blob/', '/tree/') + 'research/data/survey-registrations/')
})

test('headings get the anchors GitHub gives them', () => {
  const seen = new Map()
  assert.equal(headingSlug('Ordinary housing façades in September 1997', seen), 'ordinary-housing-façades-in-september-1997')
  assert.equal(headingSlug('c. 1200 &amp; c. 1346 · <em>Gothic</em>', seen), 'c-1200--c-1346--gothic')
  assert.equal(headingSlug('Ordinary housing façades in September 1997', seen), 'ordinary-housing-façades-in-september-1997-1')
})

test('a rendered note drops its title, wraps its tables and lists its sections', () => {
  const { html, headings } = renderNote('research/notes/city/a.md', '# Title\n\nText with [a note](b.md).\n\n## Sources and limits\n\n| a | b |\n|---|---|\n| 1 | 2 |\n')
  assert.ok(!html.includes('Title'))
  assert.ok(html.includes('href="?note=research%2Fnotes%2Fcity%2Fb.md"'))
  assert.ok(html.includes('<div class="table-wrap"><table>'))
  assert.deepEqual(headings, [{ id: 'sources-and-limits', depth: 2, text: 'Sources and limits' }])
})

test('the built index links every source to the files that cite it and withholds restricted notes', () => {
  const index = buildIndex()
  assert.ok(index.sources.every(source => source.citedBy.length > 0))
  for (const note of index.notes) for (const i of note.sources) assert.ok(index.sources[i].citedBy.includes('n' + index.notes.indexOf(note)))
  const restricted = index.notes.filter(note => note.public === false)
  assert.ok(restricted.length > 0 && restricted.every(note => !note.rendered))
  // The Austrian cadastre readings are published with the archive's permission, so they open like any other note.
  const permitted = index.notes.filter(note => note.licence === 'permission' && note.path.endsWith('.md'))
  assert.ok(permitted.length > 0 && permitted.every(note => note.rendered))
  const assets = researchAssets()
  for (const note of restricted) assert.ok(!assets.has(noteFile(note.path)), note.path)
  for (const entry of [...index.notes, ...index.datasets].filter(item => item.rendered)) assert.ok(assets.has(noteFile(entry.path)), entry.path)
  assert.ok(index.datasets.some(entry => entry.rendered), 'a Markdown data file is rendered')
  assert.equal(index.places.find(place => place.id === 'ponte-di-rialto').forms.find(form => form.edition === '1500').grades, 'CCCBBB')
  assert.equal(index.areaEditions.length, 153)
  for (const { key, stages } of index.areaEditions) {
    for (const stage of ['independent', 'archaeology']) {
      const decision = stages[stage]
      if (!decision) continue
      const report = JSON.parse(readFileSync(new URL('../public' + decision.record, import.meta.url), 'utf8'))
      assert.equal(report.key, key)
      assert.equal(report.stage, stage)
      for (const [field, value] of Object.entries(decision)) assert.deepEqual(report[field], value, key + ' ' + field)
    }
  }
  const report = checkSampledEaves()
  const mill = report.results.find(row => row.edition === 'today' && row.sampled === 'ctrn-2826165-9695d228bd0903e2')
  assert.equal(mill.id, 'osm-20804210-f6726d0537930a01-east')
  assert.deepEqual([mill.sourceId, mill.heightM, mill.eavesM, mill.differenceM], ['2826165', 30.02, 32.64, -2.62])
  assert.equal(index.sampledEaves.run, report.run)
  for (const [era, counts] of Object.entries(index.sampledEaves.editions)) {
    const drawn = report.results.filter(row => row.edition === era)
    assert.equal(counts.walls, drawn.length)
    assert.equal(counts.linked, drawn.filter(row => row.eavesM !== undefined).length)
    assert.equal(counts.matching, drawn.filter(row => row.differenceM === 0).length)
  }
})

test('the map links into the research page by id, beside its own language', async () => {
  const { researchHref, researchLink } = await import('../src/research-links.js')
  assert.equal(researchHref({ source: 'https://a.org/x?y=1&z=2' }), 'research/?source=https%3A%2F%2Fa.org%2Fx%3Fy%3D1%26z%3D2')
  assert.equal(researchHref({ ae: 'giudecca/1846' }), 'research/?ae=giudecca%2F1846')
  assert.ok(researchLink('place', { place: 'ponte-di-rialto' }, 'it').includes('>Tutta la ricerca su questo luogo</a>'))
  assert.deepEqual(parseRoute(researchHref({ ae: 'giudecca/1846' }).slice('research/'.length)), { ...parseRoute(''), page: 'ae', id: 'giudecca/1846' })
})

test('open questions match the area and the date on the same area–edition', () => {
  const gap = (id, areaEditions) => ({ id, areaEditions, status: 'source', text: { en: id, it: id }, settle: { en: 's', it: 's' } })
  const index = { gaps: [gap('split', ['castello/1846', 'cannaregio/1500']), gap('both', ['cannaregio/1846'])] }
  const route = { ...parseRoute(''), district: 'cannaregio', era: '1846' }
  assert.deepEqual(filterGaps(index, route).map(item => item.id), ['both'])
  assert.deepEqual(filterGaps(index, { ...route, era: '' }).map(item => item.id), ['split', 'both'])
})

test('only an http or https source from the query becomes a link', async () => {
  const { httpUrl } = await import('../src/research/model.js')
  assert.equal(httpUrl('https://www.loc.gov/item/2006629148/'), 'https://www.loc.gov/item/2006629148/')
  assert.equal(httpUrl('http://wms.pcn.minambiente.it/ogc?a=1&b=2'), 'http://wms.pcn.minambiente.it/ogc?a=1&b=2')
  for (const value of ['javascript:alert(1)', ' JaVaScRiPt:alert(1)', 'data:text/html,<script>x</script>', '//evil.org/', 'research/?source=x', ''])
    assert.equal(httpUrl(value), null, value)
})

test('an area page opens the map on that area, not on Rialto', async () => {
  const { areaMapQuery } = await import('../src/research/model.js')
  const { readState } = await import('../src/state.js')
  const { allPlaces, editions, places } = await import('../src/catalog.js')
  const index = buildIndex()
  const eras = editions('en')
  const rialto = readState('?era=1846&view=3d', eras, places).camera.center
  for (const key of ['giudecca/1846', 'cannaregio/today', 'castello/c1200', 'northern-lagoon/c540', 'rivoalto/c700']) {
    const area = index.areas.find(item => item.id === key.split('/')[0])
    const early = ['421', 'c540', 'c700', 'c840', 'c1200', 'c1346'].includes(key.split('/')[1])
    const state = readState('?' + areaMapQuery(index, key, early), eras, allPlaces)
    assert.deepEqual(state.camera.center, area.camera.slice(0, 2), key)
    assert.notDeepEqual(state.camera.center, rialto, key)
  }
  assert.match(areaMapQuery(index, 'lido-mainland-edge/c540', true), /area=lido-mainland-edge/)
})

test('priority questions appear first and point to the existing enquiry', () => {
  const index = buildIndex()
  const worked = index.gaps.filter(gap => gap.work)
  const priorities = worked.filter(gap => gap.work.priority !== undefined)
  assert.ok(priorities.length)
  assert.deepEqual(index.gaps.slice(0, priorities.length), priorities)
  const actions = readFileSync(new URL('../docs/human-actions.md', import.meta.url), 'utf8')
  const headings = new Set(renderNote('docs/human-actions.md', actions).headings.map(heading => heading.id))
  for (const gap of worked) {
    assert.ok(filterGaps(index, { ...parseRoute(''), q: gap.id }).includes(gap))
    if (gap.work.request) assert.ok(headings.has(gap.work.request), gap.id + ' archive request')
  }
})

test('a source date gives its first year, and a century alone gives none', async () => {
  const { sourceYear } = await import('../src/research/model.js')
  assert.equal(sourceYear('1841'), 1841)
  assert.equal(sourceYear('c. 1000–1008; edition 1999'), 1000)
  assert.equal(sourceYear('6 June 2019'), 2019)
  assert.equal(sourceYear('8th century'), null)
  assert.equal(sourceYear(undefined), null)
})

test('a year between two editions sits between their places on the timeline', async () => {
  const { yearPosition } = await import('../src/research/model.js')
  const years = [1500, 1600, 1800]
  const positions = [0, 0.4, 1]
  assert.equal(yearPosition(1400, years, positions), 0)
  assert.equal(yearPosition(1600, years, positions), 0.4)
  assert.equal(yearPosition(1700, years, positions), 0.7)
  assert.equal(yearPosition(1900, years, positions), 1)
})

test('a place gathers the sources of its map records and of its dated observations', async () => {
  const { placeSources } = await import('../src/research/model.js')
  const source = (url, date, uses) => ({ url, title: url, date, uses })
  const place = { id: 'bridge', observations: [{ url: 'https://b.org', citations: [{ url: 'https://c.org' }] }] }
  const index = {
    editions: [{ id: '1500' }, { id: '1846' }, { id: 'today' }],
    places: [place],
    sources: [
      source('https://a.org', '1841', [{ place: 'bridge', editions: ['today', '1846'] }, { place: 'other', editions: ['1500'] }]),
      source('https://b.org', '1500', []),
      source('https://c.org', null, undefined),
      source('https://d.org', '1900', [{ place: 'other', editions: ['1846'] }]),
    ],
  }
  assert.deepEqual(placeSources(index, 'bridge').map(({ source, year, editions }) => [source.url, year, editions]), [
    ['https://b.org', 1500, []],
    ['https://a.org', 1841, ['1846', 'today']],
    ['https://c.org', null, []],
  ])
})

test('a submission pre-fills the source or correction issue form for its place', async () => {
  const { submissionHref } = await import('../src/research/model.js')
  const form = { place: { id: 'bridge', name: 'Bridge' }, editions: ['1500'], attributes: ['Height'], title: 'A view', year: '1496', reference: 'https://v.org', shows: 'The ramps', rights: 'CC0', view: 'https://map/?place=bridge' }
  const source = new URL(submissionHref('https://github.com/o/r', { ...form, kind: 'source' }))
  assert.equal(source.pathname, '/o/r/issues/new')
  assert.equal(source.searchParams.get('template'), 'new-source.yml')
  assert.equal(source.searchParams.get('source-title'), 'A view')
  assert.equal(source.searchParams.get('date'), '1496')
  assert.equal(source.searchParams.get('reference'), 'https://v.org')
  assert.match(source.searchParams.get('shows') ?? '', /Bridge \(bridge\) · 1500 · Height[\s\S]*The ramps/)
  assert.equal(source.searchParams.get('rights'), 'CC0')
  const correction = new URL(submissionHref('https://github.com/o/r', { ...form, kind: 'correction' }))
  assert.equal(correction.searchParams.get('template'), 'correction.yml')
  assert.equal(correction.searchParams.get('title'), 'Correction: Bridge · 1500')
  assert.equal(correction.searchParams.get('place'), 'Bridge (bridge)')
  assert.equal(correction.searchParams.get('edition'), '1500')
  assert.match(correction.searchParams.get('problem') ?? '', /Height[\s\S]*The ramps/)
  assert.equal(correction.searchParams.get('source'), 'https://v.org (1496)')
})

test('an emailed submission carries the same fields as the issue form', async () => {
  const { submissionMail } = await import('../src/research/model.js')
  const href = submissionMail('team@example.org', { kind: 'correction', place: { id: 'bridge', name: 'Bridge' }, editions: ['1500'], attributes: ['Roof'], reference: 'https://v.org', year: '', shows: 'Flat roof', view: 'https://map/' })
  assert.ok(href.startsWith('mailto:team@example.org?subject=' + encodeURIComponent('Correction: Bridge · 1500')))
  const body = decodeURIComponent(href.split('&body=')[1])
  for (const text of ['Bridge (bridge)', '1500', 'Roof', 'Flat roof', 'https://v.org', 'https://map/']) assert.ok(body.includes(text), text)
})

test('an evidence trail follows one attribute of a place at one date to its sources, files and questions', async () => {
  const { placeTrail } = await import('../src/research/model.js')
  const use = (place, editions, findings) => ({ place, editions, findings, feature: place, title: { en: 'Bridge', it: 'Ponte' } })
  const finding = (attribute, grade) => ({ attribute, grade, note: { en: attribute, it: attribute } })
  const index = {
    notes: [{ path: 'research/notes/a.md' }, { path: 'research/notes/b.md' }],
    datasets: [{ path: 'research/data/c.json' }],
    sources: [
      { url: 'https://drawing.org', title: 'Drawing', citedBy: ['n0', 'd0', 'csrc/x.js'], uses: [use('bridge', ['1846'], [finding('footprint', 'C'), finding('height', 'C')])] },
      { url: 'https://copy.org', title: 'Copy', citedBy: ['n0'], uses: [use('bridge', ['1846'], [finding('footprint', 'C')])] },
      { url: 'https://survey.org', title: 'Survey', citedBy: ['n1'], uses: [use('bridge', ['1846', '1913'], [finding('roof', 'C')])] },
      { url: 'https://later.org', title: 'Later', citedBy: ['n1'], uses: [use('bridge', ['1913'], [finding('footprint', 'B')])] },
      { url: 'https://other.org', title: 'Other', citedBy: ['n0'], uses: [use('tower', ['1846'], [finding('footprint', 'A')])] },
    ],
    gaps: [
      { id: 'bridge-1846', places: ['bridge'], areaEditions: ['san-polo/1846'] },
      { id: 'bridge-any', places: ['bridge'], areaEditions: [] },
      { id: 'bridge-1500', places: ['bridge'], areaEditions: ['san-polo/1500'] },
      { id: 'tower', places: ['tower'], areaEditions: [] },
    ],
  }
  const trail = placeTrail(index, 'bridge', '1846', 'footprint')
  assert.deepEqual(trail.records.map(({ sources, finding }) => [sources.map(source => source.title), finding?.grade ?? null]), [[['Drawing', 'Copy'], 'C'], [['Survey'], null]])
  assert.deepEqual(trail.files.map(({ entry, picked }) => [entry.path, picked]), [['research/notes/a.md', true], ['research/data/c.json', true], ['research/notes/b.md', false]])
  assert.deepEqual(trail.gaps.map(gap => gap.id), ['bridge-1846', 'bridge-any'])
  assert.deepEqual(placeTrail(index, 'bridge', '1846', 'date').records.map(({ sources, finding }) => [sources.length, finding ?? null]), [[3, null]])
})

test('a typed edition year searches at that date unless the reader asks for the words alone', async () => {
  const { searchRoute } = await import('../src/research/model.js')
  const index = { editions: [{ id: '1500', year: 1500 }], places: [] }
  const read = search => { const { q, era } = searchRoute(index, parseRoute(search)); return [q, era] }
  assert.deepEqual(read('?q=rialto+1500'), ['rialto', '1500'])
  assert.deepEqual(read('?q=rialto+1500&exact=1'), ['rialto 1500', ''])
  assert.deepEqual(read('?q=rialto+1500&era=1846'), ['rialto 1500', '1846'])
  assert.deepEqual(read('?q=rialto'), ['rialto', ''])
})

test('a place route names its view and the attribute its trail follows', () => {
  const route = parseRoute('?place=ponte-di-rialto&view=trail&era=1846&attr=roof')
  assert.deepEqual([route.page, route.id, route.view, route.era, route.attr], ['place', 'ponte-di-rialto', 'trail', '1846', 'roof'])
  assert.deepEqual([parseRoute('?place=x&view=other&attr=colour').view, parseRoute('?place=x&view=other&attr=colour').attr], ['', ''])
})

test('a search reads a typed edition year as a date and pins the places it names', async () => {
  const { readQuery } = await import('../src/research/model.js')
  const index = {
    editions: [{ id: '1500', year: 1500 }, { id: 'c1729', year: 1729 }, { id: 'today', year: 2026 }],
    places: [
      { id: 'ponte-di-rialto', name: 'Ponte di Rialto', aliases: ['Rialto Bridge'], district: 'San Polo', observations: [] },
      { id: 'frari', name: 'Frari', aliases: [], district: 'San Polo', observations: [{ title: { en: 'Near Rialto', it: '' }, text: { en: '', it: '' } }] },
    ],
  }
  const read = q => { const { era, words, places } = readQuery(index, q); return [era, words, places.map(place => place.id)] }
  assert.deepEqual(read('rialto 1500'), ['1500', 'rialto', ['ponte-di-rialto']])
  assert.deepEqual(read('c. 1729 Ughi'), ['c1729', 'Ughi', []])
  assert.deepEqual(read('1600 rialto bridge'), ['', '1600 rialto bridge', ['ponte-di-rialto']])
  assert.deepEqual(read('ASVE_MA_001500'), ['', 'ASVE_MA_001500', []])
  assert.deepEqual(read('1500'), ['1500', '', []])
})

test('the build gives the map each detailed place’s forms and grades in a small file of their own', async () => {
  const { placeFormsFile } = await import('../scripts/research-page.mjs')
  const forms = JSON.parse(researchAssets().get(placeFormsFile))
  assert.deepEqual(forms['ponte-di-rialto'].find(form => form.edition === '1500'),
    { edition: '1500', state: 'present', form: { en: 'Timber ramps and lifting leaves', it: forms['ponte-di-rialto'][0].form.it }, grades: 'CCCBBB' })
  assert.ok(Object.values(forms).every(list => list.length && list.every(form => form.grades.length === 6 || form.state === 'absent')))
})

test('every note and data file in the index lists its areas and dates, so area pages can read them', () => {
  const index = buildIndex()
  for (const entry of [...index.notes, ...index.datasets]) assert.ok(Array.isArray(entry.areas) && Array.isArray(entry.editions), entry.path)
  const [key] = index.areaEditions.map(item => item.key)
  assert.doesNotThrow(() => coveringFiles(index, key))
})

test('each timeline bar opens exactly its matching records, counting shared citations once', async () => {
  const { catalogue, filterFiles } = await import('../src/research/model.js')
  const index = { ...fixture, places: [], gaps: [
    { id: 'a', text: {}, settle: {}, areaEditions: ['giudecca/1846', 'san-polo/1846', 'san-polo/1500'] },
  ], sources: [...fixture.sources, {
    ...fixture.sources[0], uses: [
      { feature: 'bridge', editions: ['1846'], area: 'giudecca', findings: [] },
      { feature: 'church', editions: ['1500'], area: 'san-polo', findings: [] },
    ],
  }] }
  for (const [tab, filter] of Object.entries({ sources: filterSources, notes: filterFiles, questions: filterGaps })) {
    for (const search of ['', '?district=giudecca', '?q=bridge', '?district=san-polo&q=bridge']) {
      const route = { ...parseRoute(search), tab }
      const { counts } = catalogue(index, route)
      for (const { id: era } of index.editions) {
        const selected = { ...route, era }
        assert.equal(counts.get(era), filter(index, selected).length, tab + search + era)
        assert.equal(catalogue(index, selected)[tab].length, counts.get(era))
      }
    }
  }
  const route = parseRoute('?tab=notes&type=dataset')
  assert.equal(catalogue(index, route).notes.length, 1)
  assert.equal(catalogue(index, route).counts.get('1846'), 0)
})
