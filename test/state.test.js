import test from 'node:test'
import assert from 'node:assert/strict'
import { allPlaces, earlyEditionIds, editions } from '../src/catalog.js'
import { alternativeReading, readState, stateURL } from '../src/state.js'
const eras = [
  { id: '1500', year: 1500, mode: 'print' },
  { id: '1729', year: 1729, mode: 'survey' },
  { id: 'today', year: 2026, mode: 'today' },
]
const places = [{ id: 'ponte-di-rialto', coordinate: [12.3359, 45.438] }]
test('shared selection, divider, and tilted camera survive reopening', () => {
  const state = readState(
    '?era=1729&view=split&cam=12.336,45.439,15.25,60,304&split=27',
    eras,
    places,
  )
  assert.deepEqual(
    readState(stateURL(state, 'https://example.org/it/').search, eras, places),
    state,
  )
})
test('bad camera and unknown selections recover to Rialto in the 3D city', () => {
  const state = readState(
    '?era=bad&place=no&cam=NaN,0,50,120,0&split=broken',
    eras,
    places,
  )
  assert.deepEqual([state.era, state.place, state.view], ['1729', 'ponte-di-rialto', '3d'])
  assert.equal(state.split, 52)
  assert.deepEqual(state.camera, readState('', eras, places).camera)
})
test('the woodcut cannot open in split mode', () => {
  assert.equal(readState('?era=1500&view=split', eras, places).view, 'print')
})

test('every edition but Today can open its 3D city split with Today and keep the divider', () => {
  for (const era of editions('en').filter(({ id }) => id !== 'today')) {
    const state = readState('?era=' + era.id + '&view=3d&split=30', editions('en'), allPlaces)
    assert.deepEqual([state.view, state.todaySplit, state.split], ['3d', true, 30], era.id)
    assert.equal(stateURL(state, 'https://example.org/').searchParams.get('split'), '30', era.id)
    assert.deepEqual(readState(stateURL(state, 'https://example.org/it/').search, editions('it'), allPlaces), state, era.id)
  }
  assert.equal(readState('?era=1500&view=3d&split=200', eras, places).split, 95)
})

test('the 3D split stays closed for Today, other views and links without a divider', () => {
  for (const query of [
    '?era=today&view=3d&split=40', '?era=1500&view=print&split=40', '?era=c700&view=flat&split=40',
    '?era=c1729&view=split&split=40', '?era=c1729&view=historic&split=40', '?era=1500&view=3d',
    '?era=1500&view=3d&split=broken',
  ]) {
    const state = readState(query, editions('en'), allPlaces)
    assert.equal(state.todaySplit, false, query)
    const written = stateURL(state, 'https://example.org/').searchParams.get('split')
    assert.equal(written, state.view === 'split' ? '40' : null, query)
  }
})

test('links without a view open the 3D city, and an explicit view is kept', () => {
  for (const query of ['?era=1500', '?era=1729', '?era=today', '?place=ponte-di-rialto'])
    assert.equal(readState(query, eras, places).view, '3d', query)
  assert.equal(readState('?era=1500&view=print', eras, places).view, 'print')
  assert.equal(readState('?era=1729&view=split', eras, places).view, 'split')
  assert.equal(readState('?era=1729&view=historic', eras, places).view, 'historic')
  // A link that names no edition keeps the earlier fallback, the first surveyed plan, now in 3D.
  for (const query of ['?era=1729', '?place=ponte-di-rialto', '?cam=12.336,45.438,17,45,90']) {
    const state = readState(query, editions('en'), allPlaces)
    assert.deepEqual([state.era, state.view], ['c1729', '3d'], query)
  }
  for (const { id } of eras) {
    const state = readState('?view=3d&era=' + id + '&cam=12.336,45.438,17,45,90', eras, places)
    assert.deepEqual(readState(stateURL(state, 'https://example.org/it/').search, eras, places), state)
  }
})

const en = editions('en')
const it = editions('it')
const altinumCamera = '12.395,45.537,10.75,40,-30'
const reopen = (state) => readState(stateURL(state, 'https://example.org/it/').search, it, allPlaces)

const lagoonOpening = { center: [12.33593, 45.43804], zoom: 14.6, pitch: 45, bearing: 45 }
const cityOpening = { center: [12.3363, 45.43831], zoom: 17.75, pitch: 60, bearing: 45 }

test('fresh visits in both languages open the 1500 city looking up the Grand Canal at the timber Rialto', () => {
  for (const eras of [en, it]) {
    const initial = readState('', eras, allPlaces)
    assert.deepEqual([initial.era, initial.place, initial.view], ['1500', 'ponte-di-rialto', '3d'])
    assert.deepEqual(initial.camera, cityOpening)
    assert.deepEqual(readState('?utm_source=atlas', eras, allPlaces), initial)
    assert.deepEqual(reopen(initial), initial)
  }
})

test('each edition opens on the Rialto, in the lagoon before the first crossing and in the city after it', () => {
  const lagoonEditions = ['421', 'c540', 'c700', 'c840', 'c1000', 'c1050', 'c1100', 'c1120', 'c1160']
  for (const eras of [en, it]) {
    for (const { id } of eras) {
      for (const query of [`?era=${id}&view=3d`, `?era=${id}&view=3d&place=ponte-di-rialto`, `?era=${id}&view=3d&place=unknown`]) {
        const state = readState(query, eras, allPlaces)
        assert.deepEqual([state.era, state.place, state.view], [id, 'ponte-di-rialto', '3d'], query)
        assert.deepEqual(state.camera, lagoonEditions.includes(id) ? lagoonOpening : cityOpening, query)
        assert.deepEqual(reopen(state), state, query)
      }
    }
  }
})

test('every early edition shares its flat and 3D views with a lagoon camera', () => {
  for (const id of earlyEditionIds) {
    for (const view of ['flat', '3d']) {
      const state = readState('?era=' + id + '&place=early-altinum&view=' + view + '&cam=' + altinumCamera, en, allPlaces)
      assert.equal(state.era, id)
      assert.equal(state.place, 'early-altinum')
      assert.equal(state.view, view)
      assert.deepEqual(state.camera, { center: [12.395, 45.537], zoom: 10.75, pitch: 40, bearing: 330 })
      assert.deepEqual(reopen(state), state)
    }
  }
})

test('inactive early links select the edition center and keep a valid saved camera', () => {
  for (const [id, inactive] of [
    ['421', 'early-sant-ilario'], ['c540', 'early-olivolo'], ['c700', 'palazzo-ducale'],
    ['c840', 'teatro-malibran'], ['c1200', 'early-olivolo'], ['c1346', 'ponte-della-costituzione'],
  ]) {
    for (const eras of [en, it]) {
      const query = `?era=${id}&place=${inactive}`
      assert.deepEqual(readState(query, eras, allPlaces), readState(`?era=${id}`, eras, allPlaces))
      const saved = readState(`${query}&cam=${altinumCamera}`, eras, allPlaces)
      assert.equal(saved.place, 'ponte-di-rialto')
      assert.deepEqual(saved.camera, { center: [12.395, 45.537], zoom: 10.75, pitch: 40, bearing: 330 })
      assert.deepEqual(reopen(saved), saved)
    }
  }
})

test('Torcello remains selected at the same camera across the first two editions', () => {
  const query = '?view=3d&place=early-torcello&cam=12.4173,45.4966,16,45,22'
  for (const eras of [en, it]) {
    const first = readState(`${query}&era=421`, eras, allPlaces)
    assert.equal(first.place, 'early-torcello')
    assert.deepEqual(readState(`${query}&era=c540`, eras, allPlaces), { ...first, era: 'c540' })
  }
})

test('all water levels and church readings survive a shared Today comparison', () => {
  for (const water of ['low', 'working', 'high']) {
    for (const reading of ['cattaneo', 'forlati', 'dorigo', 'herzner']) {
      const early = readState('?era=c840&place=early-altinum&cam=' + altinumCamera + '&water=' + water + '&reading=' + reading, en, allPlaces)
      assert.equal(early.view, '3d')
      assert.equal(early.water, water)
      assert.equal(early.reading, reading)
      assert.deepEqual(reopen(early), early)
      const today = { ...early, era: 'today', view: 'today', compareFrom: early.era, compareView: early.view }
      assert.deepEqual(reopen(today), today)
    }
  }
})

test('Torcello inscription readings round-trip in c. 700, c. 840 and their Today comparisons', () => {
  for (const era of ['c700', 'c840']) {
    const query = `?era=${era}&place=early-torcello&cam=12.41924,45.49854,17.70,45.0,0.0`
    for (const reading of ['lazzarini-pertusi', 'cessi', 'gelichi']) {
      const state = readState(`${query}&inscription=${reading}`, en, allPlaces)
      assert.equal(state.inscription, reading)
      assert.deepEqual(reopen(state), state)
      const today = { ...state, era: 'today', view: 'today', compareFrom: era, compareView: state.view }
      assert.deepEqual(reopen(today), today)
    }
    assert.equal(readState(query, en, allPlaces).inscription, 'lazzarini-pertusi')
    assert.equal(readState(`${query}&inscription=constructor`, en, allPlaces).inscription, 'lazzarini-pertusi')
  }
  const url = 'https://example.org/?era=c540&place=early-torcello&inscription=cessi'
  const state = readState(new URL(url).search, en, allPlaces)
  assert.equal(state.inscription, 'lazzarini-pertusi')
  assert.equal(stateURL(state, url).searchParams.has('inscription'), false)
})

test('the c. 1200 boat bridge is shared independently of Ca’ Loredan, in the edition and its Today comparison', () => {
  const query = '?era=c1200&place=ponte-di-rialto&view=3d&cam=12.33600,45.43800,17.00,45.0,45.0'
  for (const [arcades, crossing, tokens] of [
    ['', '', ''],
    ['possible-loredan', '', 'possible-loredan'],
    ['', 'boat-bridge', 'boat-bridge'],
    ['possible-loredan', 'boat-bridge', 'possible-loredan,boat-bridge'],
  ]) {
    const state = readState(`${query}&arcades=${arcades}&crossing=${crossing}`, en, allPlaces)
    assert.deepEqual([state.arcades, state.crossing], [arcades, crossing])
    assert.equal(alternativeReading('c1200', state), tokens)
    const today = { ...state, era: 'today', view: 'today', compareFrom: 'c1200', compareView: state.view }
    for (const shown of [state, today]) {
      // Both locale paths carry the canonical parameter, and the default ferry leaves it out.
      for (const path of ['', 'it/']) {
        const url = stateURL(shown, `https://example.org/${path}?crossing=stale&arcades=stale`)
        assert.equal(url.pathname, `/${path}`)
        assert.equal(url.searchParams.get('crossing'), crossing || null)
        assert.equal(url.searchParams.get('arcades'), arcades || null)
        assert.deepEqual(readState(url.search, en, allPlaces), shown)
      }
    }
  }
})

test('an invalid crossing falls back to the ferry and leaves the URL', () => {
  for (const value of ['', 'ferry', 'Boat-Bridge', 'constructor', 'boat-bridge,possible-loredan']) {
    const url = `https://example.org/?era=c1200&crossing=${value}`
    const state = readState(new URL(url).search, en, allPlaces)
    assert.equal(state.crossing, '', value)
    assert.equal(stateURL(state, url).searchParams.has('crossing'), false, value)
    assert.equal(stateURL({ ...state, crossing: value }, url).searchParams.has('crossing'), false, value)
  }
})

test('the boat bridge belongs to c. 1200 alone and returns with it after a change of era', () => {
  const url = 'https://example.org/?era=c1200&crossing=boat-bridge'
  const chosen = readState(new URL(url).search, en, allPlaces)
  for (const { id } of en.filter(({ id }) => id !== 'c1200')) {
    const link = `https://example.org/?era=${id}&crossing=boat-bridge`
    assert.equal(readState(new URL(link).search, en, allPlaces).crossing, '', id)
    // The app keeps the choice in memory while another era is open.
    const elsewhere = { ...chosen, era: id }
    assert.equal(stateURL(elsewhere, url).searchParams.has('crossing'), false, id)
    assert.ok(!alternativeReading(id, elsewhere).includes('boat-bridge'), id)
    assert.equal(stateURL({ ...elsewhere, era: 'c1200' }, link).searchParams.get('crossing'), 'boat-bridge', id)
  }
  for (const from of ['c1160', 'c840']) {
    const link = `https://example.org/?era=today&view=today&from=${from}&crossing=boat-bridge`
    const state = readState(new URL(link).search, en, allPlaces)
    assert.equal(state.compareFrom, from)
    assert.equal(state.crossing, '')
    assert.equal(stateURL({ ...state, crossing: 'boat-bridge' }, link).searchParams.has('crossing'), false)
  }
  assert.equal(readState('?era=today&view=3d&from=c1200&crossing=boat-bridge', en, allPlaces).crossing, '')
})

test('Today comparison URLs retain the edition view independently of pitch', () => {
  const query = '?era=today&view=today&from=c840&place=early-torcello'
  for (const [mode, pitch] of [['3d', 0], ['flat', 35]]) {
    const state = readState(`${query}&fromView=${mode}&cam=12.41870,45.49621,13.25,${pitch},15`, en, allPlaces)
    assert.equal(state.compareView, mode)
    assert.equal(state.camera.pitch, pitch)
    assert.deepEqual(reopen(state), state)
  }
  assert.equal(readState(query, en, allPlaces).compareView, '3d')
})

test('Today city 3D keeps the lagoon camera and ignores comparison parameters', () => {
  const city = readState('?era=today&view=3d&cam=' + altinumCamera, en, allPlaces)
  const conflicting = '?era=today&view=3d&from=c840&fromView=flat&place=early-torcello&cam=' + altinumCamera
  assert.deepEqual(readState(conflicting, en, allPlaces), city)
  assert.deepEqual(reopen({ ...city, compareFrom: 'c840', compareView: 'flat' }), city)
  assert.equal(stateURL(city, 'https://example.org/' + conflicting).searchParams.has('fromView'), false)
})

test('Today preserves an early-only selection when it is active in the source edition', () => {
  for (const eras of [en, it]) {
    const query = `?era=today&view=today&place=early-sant-ilario&cam=${altinumCamera}`
    const today = readState(`${query}&from=c840`, eras, allPlaces)
    assert.equal(today.place, 'early-sant-ilario')
    assert.equal(today.compareFrom, 'c840')
    assert.deepEqual(reopen(today), today)
    const inactive = readState(`${query}&from=c700`, eras, allPlaces)
    assert.equal(inactive.place, 'ponte-di-rialto')
    assert.deepEqual(inactive.camera, today.camera)
  }
})

test('early flat evidence inspection survives sharing', () => {
  const state = readState('?era=c840&view=flat&inspect=footprint', en, allPlaces)
  assert.equal(state.inspection, 'footprint')
  assert.deepEqual(reopen(state), state)
  assert.equal(readState('?era=c840&view=flat&inspect=cadastre', en, allPlaces).inspection, '')
})

test('outlying place labels keep their selection and open at the lagoon edge without a camera', () => {
  const state = readState('?era=c840&place=early-cittanova', en, allPlaces)
  assert.equal(state.place, 'early-cittanova')
  assert.deepEqual(state.camera.center, [12.52, 45.56])
  assert.deepEqual(reopen(state), state)
})

test('invalid early options and cameras fall back to valid defaults', () => {
  const fallback = readState('?era=c840', en, allPlaces)
  assert.equal(fallback.water, 'working')
  assert.equal(fallback.reading, 'dorigo')
  assert.equal(fallback.view, '3d')
  for (const camera of [
    '12.239,45.44,12,40,0', '12.521,45.44,12,40,0', '12.4,45.329,12,40,0', '12.4,45.561,12,40,0',
    '12.4,45.5,8.99,40,0', '12.4,45.5,21.01,40,0', '12.4,45.5,12,61,0', '12.4,45.5,12,40,',
  ]) {
    const state = readState('?era=c840&place=missing&view=split&from=c700&water=flood&reading=modern&cam=' + camera, en, allPlaces)
    assert.deepEqual(state, fallback)
  }
})

test('close work cameras reopen only in 3D editions of the early lagoon with people', () => {
  const camera = '12.33573,45.43884,21,55,47'
  for (const era of ['c700', 'c840', 'c1000', 'c1050', 'c1100', 'c1120', 'c1160', 'c1200', 'c1346']) {
    const state = readState(`?era=${era}&view=3d&cam=${camera}`, en, allPlaces)
    assert.equal(state.camera.zoom, 21, era)
    assert.deepEqual(readState(stateURL(state, 'https://example.org/it/').search, en, allPlaces), state)
  }
  for (const query of ['?era=c700&view=flat', '?era=c540&view=3d', '?era=1500&view=3d', '?era=today&view=3d']) {
    const fallback = readState(query, en, allPlaces)
    assert.deepEqual(readState(query + '&cam=12.33573,45.43884,18.01,55,47', en, allPlaces), fallback)
  }
})

test('legacy links preserve their camera, edition and view across languages', () => {
  const fallback = readState('?view=3d', en, allPlaces)
  assert.deepEqual([fallback.era, fallback.place, fallback.view], ['1500', 'ponte-di-rialto', '3d'])
  const inspection = readState('?inspect=cadastre', en, allPlaces)
  assert.deepEqual(inspection, { ...fallback, inspection: 'cadastre' })
  for (const era of en.filter(({ id }) => !earlyEditionIds.includes(id))) {
    // c. 1600 has no plan of its own and shows only the 3D city.
    const views = era.mode === 'survey' ? ['historic', 'split', 'today', '3d'] : era.mode === 'reconstruction' ? ['3d'] : [era.mode, '3d']
    for (const view of views) {
      for (const [camera, expected] of [
        ['12.345,45.434,15.75,42,315', { center: [12.345, 45.434], zoom: 15.75, pitch: 42, bearing: 315 }],
        [altinumCamera, { center: [12.395, 45.537], zoom: 10.75, pitch: 40, bearing: 330 }],
      ]) {
        const state = readState('?era=' + era.id + '&view=' + view + '&cam=' + camera + '&split=52', en, allPlaces)
        assert.equal(state.view, view)
        assert.deepEqual(state.camera, expected)
        assert.deepEqual(reopen(state), state)
      }
    }
  }
  const invalidComparison = readState('?era=today&view=3d&place=early-altinum&from=1500&water=high&reading=dorigo&cam=' + altinumCamera, en, allPlaces)
  assert.deepEqual(invalidComparison, readState('?era=today&view=3d&cam=' + altinumCamera, en, allPlaces))
})

test('the retired Ponte de le Scuole audit link opens the corrected Today wall', () => {
  const retired = 'ctrn-2810851-72d8c70fe3920dc6'
  const replacement = 'ctrn-2810851-4bb65067ed8aee12'
  const query = '?view=3d&inspect=height&cam=12.32556,45.42455,18.00,42.0,15.0&building=' + retired
  const expectedCamera = { center: [12.32556, 45.42455], zoom: 18, pitch: 42, bearing: 15 }
  for (const [editionList, path] of [[en, '/'], [it, '/it/']]) {
    const today = readState(query + '&era=today', editionList, allPlaces)
    assert.equal(today.building, replacement)
    assert.deepEqual(today.camera, expectedCamera)
    const shared = stateURL(today, 'https://example.org' + path)
    assert.equal(shared.pathname, path)
    assert.equal(shared.searchParams.get('building'), replacement)
    assert.deepEqual(readState(shared.search, editionList, allPlaces), today)
    assert.equal(readState(query + '&era=1997', editionList, allPlaces).building, retired)
  }
})
