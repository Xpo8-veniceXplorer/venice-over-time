import assert from 'node:assert/strict'
import test from 'node:test'
import { earlyEditions } from '../src/early-editions.js'
import { earlyEditionNotes } from '../src/early-reader.js'

test('the 421 notes cite Agazzi for San Giacomo and separate the 1152 record from later tradition', () => {
  const examples = {
    en: [/first documented in 1152/, /It does not date the building/, /Late sources credit a rebuilding/, /cannot be taken at face value/],
    it: [/documentata per la prima volta nel 1152/, /Non ne data la costruzione/, /Fonti tarde attribuiscono una ricostruzione/, /non può essere preso alla lettera/],
  }
  for (const [locale, patterns] of Object.entries(examples)) {
    const markup = earlyEditionNotes(earlyEditions(locale)[0], locale)
    assert.ok(markup.includes('978-88-6969-670-1-ch-02_pS2mLAY.pdf'), locale)
    for (const pattern of [/Lanfranchi \(1955/, /Henricum Navigaiosum plebanum/, ...patterns]) assert.match(markup, pattern)
    assert.doesNotMatch(markup, /zuane_cie_giacometo/)
  }
})
