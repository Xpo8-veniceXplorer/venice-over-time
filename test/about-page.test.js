import assert from 'node:assert/strict'
import test from 'node:test'
import usage from '../src/about/agent-usage.json' with { type: 'json' }
import { aboutPage, daySpend, usageDays, workTypes } from '../src/about/page.js'
import { paymentLinks } from '../src/about/support.js'
import { extractLinks } from '../scripts/research-directory.mjs'
import { shell } from '../src/template.js'

test('the kinds of work and the models each add up to the measured total', () => {
  assert.equal(workTypes.reduce((sum, type) => sum + usage.types[type].cost, 0), usage.total.cost)
  assert.equal(usage.models.reduce((sum, model) => sum + model.cost, 0), usage.total.cost)
  for (const type of workTypes) {
    const parts = usage.types[type].parts.reduce((sum, part) => sum + part.cost, 0)
    assert.ok(Math.abs(parts - usage.types[type].cost) <= usage.types[type].parts.length, type)
  }
})

test('the daily spend covers every counted day and adds up to the total within rounding', () => {
  const days = usageDays()
  assert.equal(days[0], usage.from)
  assert.equal(days.at(-1), usage.to)
  assert.deepEqual(Object.keys(usage.days).filter(day => !days.includes(day)), [])
  const sum = days.reduce((all, day) => all + daySpend(day), 0)
  assert.ok(Math.abs(sum - usage.total.cost) <= days.length * workTypes.length, `${sum} against ${usage.total.cost}`)
})

test('the About page renders in both languages and links each to the other', () => {
  const en = aboutPage('en', '..')
  const it = aboutPage('it', '../..')
  assert.match(en, /<h1>Venice, dated building by building<\/h1>/)
  assert.match(it, /<h1>Venezia, datata edificio per edificio<\/h1>/)
  assert.match(en, /id="lang" class="mast-btn" href="\.\.\/it\/about\/"/)
  assert.match(it, /id="lang" class="mast-btn" href="\.\.\/\.\.\/about\/"/)
  assert.match(en, /class="section-tab" href="\.\/" aria-current="page"/)
  for (const html of [en, it]) assert.doesNotMatch(html, /undefined|NaN/)
})

test('every amount on the giving card has a way to give, by Stripe or by email', () => {
  const html = aboutPage('en', '..')
  const options = [...Object.keys(paymentLinks.once).map(n => 'o' + n), ...Object.keys(paymentLinks.monthly).map(n => 'm' + n)]
  for (const id of options) {
    const link = html.match(new RegExp(`ab-payopt--${id}"><a class="btn btn--primary ab-pay" href="([^"]+)"`))?.[1]
    assert.ok(link, id)
    assert.match(link, /^(https:\/\/buy\.stripe\.com\/|mailto:contact@venicexplorer\.com\?subject=)/, id)
    // Each amount carries its own note, so an amount still on email never promises card checkout.
    const note = html.match(new RegExp(`ab-payopt--${id}">[\\s\\S]*?<span>([^<]+)</span></p></div>`))?.[1]
    assert.equal(note, link.startsWith('mailto:') ? 'Card payments are not open yet. Email us and we will reply with how to give.' : 'Secure checkout on Stripe: card, Apple Pay, Google Pay or SEPA debit. Cancel a monthly gift any time.', id)
  }
})

test('the map links to the About page', () => {
  assert.match(shell('en', '.'), /<a class="section-tab" href="about\/">/)
  assert.match(shell('it', '..'), /<a class="section-tab" href="about\/">/)
})

test('a Stripe Payment Link pasted into the support settings is not a research citation', () => {
  assert.deepEqual(extractLinks("once: { 8: 'https://buy.stripe.com/test_00example' },", { code: true }), [])
})
