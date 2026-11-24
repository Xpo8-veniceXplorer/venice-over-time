import assert from 'node:assert/strict'
import test from 'node:test'
import { editions, legacyEditions } from '../src/catalog.js'
import { reconstructionNotes } from '../src/reconstruction-notes.js'

const landmarks = [
  'ponte-di-rialto', 'campanile-di-san-marco', 'arsenale', 'ponte-delle-guglie',
  'san-stae', 'il-redentore', 'santa-maria-della-salute', 'ponte-dell-accademia',
  'ponte-della-costituzione',
]

test('each edition and modeled landmark has bilingual notes and a source', () => {
  for (const era of editions('en')) {
    for (const place of [...landmarks, 'campo-san-polo']) {
      const en = reconstructionNotes(era.id, place, 'en')
      const it = reconstructionNotes(era.id, place, 'it')
      assert.ok(en.edition && it.edition && en.place && it.place)
      assert.notEqual(en.edition, it.edition)
      assert.notEqual(en.place, it.place)
      assert.equal(new URL(en.url).protocol, 'https:')
      assert.equal(it.url, en.url)
      assert.ok(en.credit)
      assert.equal(it.credit, en.credit)
    }
  }
})

test('landmark descriptions and sources follow documented changes', () => {
  const note = (era, place) => reconstructionNotes(era, place, 'en')
  assert.match(note('1500', 'ponte-di-rialto').place, /timber ramps/)
  assert.match(note('c1729', 'ponte-di-rialto').url, /tile\.loc\.gov/)
  assert.match(note('c1886', 'campanile-di-san-marco').place, /1902 collapse/)
  assert.match(note('1913', 'campanile-di-san-marco').place, /inaugurated on 25 April 1912/)
  assert.match(note('1500', 'san-stae').place, /earlier form is estimated/)
  assert.match(note('c1729', 'san-stae').place, /1709 design/)
  assert.match(note('1500', 'il-redentore').place, /began in 1577/)
  assert.match(note('c1729', 'il-redentore').place, /Completed in 1592/)
  assert.match(note('1500', 'santa-maria-della-salute').place, /vowed to build/)
  assert.match(note('c1729', 'santa-maria-della-salute').place, /Consecrated in 1687/)
  assert.match(note('1500', 'ponte-delle-guglie').place, /first timber bridge to 1285/)
  assert.match(note('c1729', 'ponte-delle-guglie').place, /stone bridge to 1580/)
  assert.match(note('c1729', 'ponte-delle-guglie').url, /conoscerevenezia\.it/)
  assert.match(note('1846', 'ponte-delle-guglie').place, /mark the approaches/)
  assert.match(note('1846', 'ponte-dell-accademia').place, /canal remains open/)
  assert.match(note('1913', 'ponte-dell-accademia').place, /iron Ponte della Carità/)
  assert.match(note('1997', 'ponte-dell-accademia').place, /wooden arch/)
  assert.match(note('1997', 'ponte-della-costituzione').place, /has no Constitution Bridge/)
  assert.match(note('today', 'ponte-della-costituzione').place, /Opened in 2008/)
})

test('ordinary locations describe their edition’s building sources and cite the edition', () => {
  for (const era of legacyEditions('en')) {
    const notes = reconstructionNotes(era.id, 'campo-san-polo', 'en')
    assert.match(notes.place, era.id === 'today' ? /regional building surveys.*recorded eaves heights/ : /present-day footprints.*estimated heights and roofs/)
    assert.equal(notes.url, era.url)
    assert.equal(notes.credit, era.credit)
  }
})

test('the Corte dei Preti salvage record appears only in the 1500 San Pietro model notes', () => {
  for (const [locale, material] of [['en', 'clay roof tiles'], ['it', 'coppi esistenti']]) {
    for (const era of editions(locale)) {
      const note = reconstructionNotes(era.id, 'san-pietro-di-castello', locale)
      assert.equal(note.place.includes('Corte dei Preti'), era.id === '1500')
      if (era.id !== '1500') continue
      assert.ok(note.place.includes(material))
      assert.match(note.place, /1504.*1561.*Corte dei Preti/)
      assert.match(note.credit, /b\. 80, reg\. 4, c\. 17/)
      assert.match(note.url, /10579\/5624\/.*#page=310$/)
      assert.doesNotMatch(reconstructionNotes('1500', 'arsenale', locale).place, /Corte dei Preti/)
    }
  }
})
