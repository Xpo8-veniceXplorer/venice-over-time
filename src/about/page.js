// The About page at /about/ and /it/about/. vite.config.js renders it into the page at build time, so it reads
// without JavaScript. The figures come from agent-usage.json, counted from the agents' session logs; giving and
// sponsors come from support.js. The design follows mockups/about/2-open-books.html.
import usage from './agent-usage.json' with { type: 'json' }
import { copy } from './copy.js'
import { paymentLinks, sponsors, tiers } from './support.js'
import { copy as researchCopy } from '../research/copy.js'
import { editions } from '../catalog.js'
import { contact, contributingGuides, repository } from '../contribute.js'
import { noticesFile, noticesLabel } from '../map-credits.js'
import { escape as h, icon } from '../markup.js'

export const workTypes = ['building', 'research', 'review', 'coord', 'web']
const color = { building: 'var(--ab-w1)', research: 'var(--ab-w2)', review: 'var(--ab-w3)', coord: 'var(--ab-w4)', web: 'var(--ab-w5)', running: 'var(--ab-run)' }
const lines = ['building', 'research', 'review', 'running']
const onceAmounts = [3, 8, 20, 50]

/** Every day from the first to the last counted day, as YYYY-MM-DD. */
export function usageDays(from = usage.from, to = usage.to) {
  const days = []
  for (let day = new Date(from + 'T12:00:00Z'); day <= new Date(to + 'T12:00:00Z'); day = new Date(day.getTime() + 864e5)) days.push(day.toISOString().slice(0, 10))
  return days
}

/** List-price spend on one day, for one kind of work or for all of them. */
export function daySpend(day, type) {
  const spend = usage.days[day] ?? {}
  return type ? spend[type] ?? 0 : workTypes.reduce((sum, key) => sum + (spend[key] ?? 0), 0)
}

function formats(locale) {
  const tag = locale === 'it' ? 'it-IT' : 'en-GB'
  const money = currency => new Intl.NumberFormat(tag, { style: 'currency', currency, currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 })
  const dollars = money('USD'), euros = money('EUR')
  const number = (n, digits = 0) => n.toLocaleString(tag, { minimumFractionDigits: digits, maximumFractionDigits: digits })
  return {
    usd: n => n > 0 && n < 1 ? '<' + dollars.format(1) : dollars.format(Math.round(n)),
    eur: n => euros.format(n),
    int: n => number(Math.round(n)),
    pct: (n, digits = 0) => number(n, digits) + '%',
    tokens: n => n >= 1e9 ? number(n / 1e9, n >= 1e10 ? 1 : 2) + (locale === 'it' ? ' mld' : ' B') : number(n / 1e6, n >= 1e8 ? 0 : 1) + (locale === 'it' ? ' mln' : ' M'),
    day: day => new Date(day + 'T12:00:00Z').toLocaleDateString(tag, { day: 'numeric', month: 'short', timeZone: 'UTC' }).replace('.', ''),
    date: day => new Date(day + 'T12:00:00Z').toLocaleDateString(tag, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }),
  }
}

const mail = subject => `mailto:${contact}?subject=${encodeURIComponent(subject)}`
const svg = name => `<svg class="ab-icon" aria-hidden="true"><use href="#ab-i-${name}"></use></svg>`
const sprite = `<svg class="ab-sprite" width="0" height="0" aria-hidden="true"><defs>
  <symbol id="ab-i-heart" viewBox="0 0 24 24"><path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7Z"/></symbol>
  <symbol id="ab-i-check" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></symbol>
  <symbol id="ab-i-arrow" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></symbol>
  <symbol id="ab-i-lock" viewBox="0 0 24 24"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></symbol>
  <symbol id="ab-i-shield" viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6l8-3z"/></symbol>
  <symbol id="ab-i-plus" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></symbol>
  <symbol id="ab-i-down" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></symbol>
</defs></svg>`

/**
 * The map's header (the mast in src/template.js), as the research page draws it, for the pages rendered at build time.
 * `page` is this page's address below its language's root. The About tab is current on the About page alone.
 */
export function header(locale, root, page = 'about/') {
  const r = researchCopy[locale]
  const t = copy[locale]
  const other = locale === 'en' ? 'it' : 'en'
  const out = ' target="_blank" rel="noopener"'
  const mapPath = root + (locale === 'it' ? '/it/' : '/')
  return `<header class="site-header"><div class="site-header__inner">
    <div class="brand"><a class="brand__mark" href="https://venicexplorer.com/"><picture><source media="(max-width: 1040px)" srcset="${root}/vx-pin.svg"><img class="brand__logo" src="${root}/vx-logo.png" alt="VeniceXplorer" width="94" height="40"></picture></a>
      <span class="brand__divider" aria-hidden="true"></span><span class="brand__text"><b>${h(r.brand)}</b><small>${h(r.releaseStatus)} · ${h(editions(locale)[0].year)}–${h(r.today)}</small></span></div>
    <nav class="sections" aria-label="${h(r.mainNav)}"><a class="section-tab" href="${mapPath}">${icon('map', root)}${h(r.mapTab)}</a><a class="section-tab" href="${root}${locale === 'it' ? '/it' : ''}/research/">${icon('book', root)}${h(r.research)}</a><a class="section-tab" ${page === 'about/' ? 'href="./" aria-current="page"' : `href="${root}${locale === 'it' ? '/it' : ''}/about/"`}>${icon('info', root)}${h(t.about)}</a></nav>
    <div class="site-actions"><a id="lang" class="mast-btn" href="${root}${other === 'it' ? '/it' : ''}/${page}" lang="${other}" aria-label="${other === 'it' ? 'Italiano' : 'English'}">${icon('globe', root)}${other.toUpperCase()}</a>
      <a class="mast-btn mast-btn--contribute" href="${h(contributingGuides[locale])}"${out} aria-label="${h(r.contribute)}">${icon('github', root)}<span>${h(r.contribute)}</span></a>
      <a class="mast-btn mast-btn--github" href="${h(repository)}"${out} aria-label="GitHub" title="GitHub">${icon('github', root)}</a>
      <details class="more-menu"><summary class="mast-btn"><span>${h(r.more)}</span>${icon('cd', root)}</summary><nav aria-label="${h(r.more)}">
        <a href="${mapPath}#reader"><b>${h(r.landmarkIndex)}</b></a>
        <a href="${h(repository + '/tree/main/docs')}"${out}><b>${h(r.projectDocs)}</b><small>${h(r.projectDocsNote)}</small></a>
        <a href="${h(contributingGuides[locale])}"${out}><b>${h(r.contribute)}</b><small>${h(r.contributingGuide)}</small></a>
        <a href="${h(repository)}"${out}><b>GitHub</b><small>${h(r.githubNote)}</small></a>
        <a href="${root}/${noticesFile}"><b>${h(noticesLabel[locale])}</b></a></nav></details></div>
  </div></header>`
}

function dailyChart(locale) {
  const t = copy[locale]
  const f = formats(locale)
  const days = usageDays()
  const x0 = 44, x1 = 748, base = 236, top = 24, max = 2500
  const scale = (base - top) / max
  const slot = (x1 - x0) / days.length, width = 16
  const at = n => n.toFixed(1)
  let marks = [1000, 2000].map(v => `<line class="ab-grid" x1="${x0}" x2="${x1}" y1="${at(base - v * scale)}" y2="${at(base - v * scale)}"/><text class="ab-tick" x="${x0 - 8}" y="${at(base - v * scale + 4)}" text-anchor="end">${h(f.usd(v))}</text>`).join('\n')
  days.forEach((day, i) => {
    const x = x0 + i * slot + (slot - width) / 2
    const parts = workTypes.map(type => [type, daySpend(day, type)]).filter(([, v]) => v >= 1)
    let height = 0
    const bars = parts.map(([type, value], j) => {
      const tip = `<title>${h(f.day(day))} · ${h(t.types[type].short)}: ${h(f.usd(value))}</title>`
      const hgt = value * scale
      const y = base - height - hgt
      height += hgt
      if (j < parts.length - 1) {
        const gap = hgt > 3 ? 2 : 0.5
        return `<rect fill="${color[type]}" x="${at(x)}" y="${at(y + gap)}" width="${width}" height="${at(Math.max(0.5, hgt - gap))}">${tip}</rect>`
      }
      const r = Math.min(4, hgt)
      const bottom = y + hgt
      return `<path fill="${color[type]}" d="M${at(x)},${at(bottom)}V${at(y + r)}Q${at(x)},${at(y)} ${at(x + r)},${at(y)}H${at(x + width - r)}Q${at(x + width)},${at(y)} ${at(x + width)},${at(y + r)}V${at(bottom)}Z">${tip}</path>`
    }).join('')
    const total = daySpend(day)
    marks += `\n<g class="ab-bar"><rect class="ab-hit" x="${at(x0 + i * slot)}" y="${top}" width="${at(slot)}" height="${base - top}" rx="4"><title>${h(f.day(day))}: ${h(total ? f.usd(total) + ' ' + t.inAll : t.none)}</title></rect>${bars}</g>`
    if (i % 7 === 0) marks += `\n<text class="ab-tick" x="${at(x + width / 2)}" y="${base + 20}" text-anchor="middle">${h(f.day(day))}</text>`
    const peak = { '2026-11-28': [t.peakNov, 'start'], '2026-12-11': [t.peakDec, 'end'] }[day]
    if (peak) {
      const y = base - total * scale
      marks += `\n<text class="ab-val" x="${at(x + width / 2)}" y="${at(y - 8)}" text-anchor="middle">${h(f.usd(total))}</text>`
      marks += peak[1] === 'start'
        ? `<text class="ab-note" x="${at(x + width / 2 + 16)}" y="${at(y - 24)}">${h(peak[0])}</text>`
        : `<text class="ab-note" x="${at(x - 10)}" y="${at(y + 6)}" text-anchor="end">${h(peak[0])}</text>`
    }
  })
  marks += `\n<line class="ab-axis" x1="${x0}" x2="${x1}" y1="${base}" y2="${base}"/>`
  return `<svg class="ab-chart" viewBox="0 0 760 266" role="img" aria-labelledby="ab-chart-t ab-chart-d">
    <title id="ab-chart-t">${h(t.chartTitle)}</title><desc id="ab-chart-d">${h(t.chartDesc(f.usd(daySpend('2026-11-28')), f.usd(daySpend('2026-12-11'))))}</desc>
${marks}
  </svg>`
}

// Narrow screens show weeks instead of 23 thin bars.
function weeklyBars(locale) {
  const t = copy[locale]
  const f = formats(locale)
  const days = usageDays()
  const weeks = []
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7))
  const sums = weeks.map(week => Object.fromEntries(workTypes.map(type => [type, week.reduce((sum, day) => sum + daySpend(day, type), 0)])))
  const totals = sums.map(sum => workTypes.reduce((all, type) => all + sum[type], 0))
  const max = Math.max(...totals)
  return `<div class="ab-weeks" role="img" aria-label="${h(t.weekly)}">${weeks.map((week, i) => {
    const label = f.day(week[0]) + ' – ' + f.day(week.at(-1))
    const fill = workTypes.filter(type => sums[i][type] >= 1).map(type => `<i style="flex-grow:${Math.round(sums[i][type])};background:${color[type]}" title="${h(label)} · ${h(t.types[type].short)}: ${h(f.usd(sums[i][type]))}"></i>`).join('')
    return `<div class="ab-week"><span>${h(label)}</span><b>${h(f.usd(totals[i]))}</b><span class="ab-week__fill" style="width:${(100 * totals[i] / max).toFixed(1)}%">${fill}</span></div>`
  }).join('')}</div>`
}

function breakdown(locale) {
  const t = copy[locale]
  const f = formats(locale)
  const total = usage.total.cost
  const share = type => 100 * usage.types[type].cost / total
  const whole = workTypes.map(type => `<i style="width:${share(type).toFixed(2)}%;background:${color[type]}" title="${h(t.types[type].name)}: ${h(f.usd(usage.types[type].cost))}, ${h(f.pct(share(type), 1))}"></i>`).join('')
  const rows = workTypes.map((type, i) => {
    const work = usage.types[type]
    const most = work.parts[0].cost
    const parts = work.parts.map(part => `<li><span>${h(part.label[locale])}</span><span class="ab-sbar"><i style="width:${Math.max(2, 100 * part.cost / most).toFixed(1)}%;background:${color[type]}"></i></span><span class="ab-r ab-b">${h(f.usd(part.cost))}</span><span class="ab-r ab-m">${h(f.int(part.sessions))}</span></li>`).join('\n')
    const jobs = work.jobs.map(job => `<li><span>${h(job.label[locale])}</span><span class="ab-b">${h(f.usd(job.cost))}</span></li>`).join('')
    return `<details class="ab-work"${i === 0 ? ' open' : ''}>
      <summary><i class="ab-dot" style="background:${color[type]}"></i><span class="ab-work__name">${h(t.types[type].name)}</span><span class="ab-work__v">${h(f.usd(work.cost))}</span><span class="ab-work__p">${h(f.pct(share(type)))}</span>${svg('down')}</summary>
      <div class="ab-work__body">
        <p class="ab-work__desc">${h(t.types[type].desc)}</p>
        <p class="ab-facts"><span>${h(f.tokens(work.tokens))} ${h(t.tokens)}</span><span>${h(f.int(work.sessions))} ${h(t.sessions)}</span><span>${h(t.split(work.claudeShare))}</span></p>
        <div class="ab-work__cols">
          <div><p class="ab-label">${h(t.wentOn)}</p><ul class="ab-parts"><li class="ab-parts__head" aria-hidden="true"><span></span><span></span><span class="ab-r">${h(t.cost)}</span><span class="ab-r">${h(t.sessionsCol)}</span></li>
${parts}</ul></div>
          <div><p class="ab-label">${h(t.biggest)}</p><ul class="ab-jobs">${jobs}</ul></div>
        </div>
      </div>
    </details>`
  }).join('\n')
  return `<div class="ab-card" id="work">
    <div class="ab-card__head"><h3>${h(t.whereTitle)}</h3><p>${h(t.whereSub)}</p></div>
    <div class="ab-whole" role="img" aria-label="${h(workTypes.map(type => `${t.types[type].name} ${f.pct(share(type), 1)}`).join(', '))}">${whole}</div>
    <div class="ab-works">${rows}</div>
  </div>`
}

function models(locale) {
  const t = copy[locale]
  const f = formats(locale)
  const rows = usage.models.map(model => `<li><span><b>${h(model.name)}</b><small>${h(model.via)} · ${h(f.tokens(model.tokens))} ${h(t.tokens)} · ${h(f.int(model.calls))} ${h(t.calls)}</small></span><span class="ab-b">${h(f.usd(model.cost))}</span></li>`).join('\n')
  const shares = Object.entries(usage.tokenShares).map(([key, value]) => `<li><span>${h(t.shares[key])}</span><span>${h(f.pct(value, value < 1 ? 2 : 1))}</span></li>`).join('')
  const saved = 100 * (1 - usage.total.cost / usage.total.withoutCaching)
  return `<div class="ab-card">
    <div class="ab-card__head"><h3>${h(t.modelsTitle)}</h3><p>${h(t.modelsSub)}</p></div>
    <div class="ab-models">
      <ul class="ab-mlist">${rows}
        <li class="ab-mlist__total"><span><b>${h(t.allModels)}</b><small>${h(f.tokens(usage.total.tokens))} ${h(t.tokens)} · ${h(f.int(usage.total.calls))} ${h(t.calls)}</small></span><span class="ab-b">${h(f.usd(usage.total.cost))}</span></li></ul>
      <div class="ab-cache"><p class="ab-label">${h(t.saved)}</p><p class="ab-big">${h(f.pct(saved))}</p><p class="ab-cache__note">${h(t.withoutCaching(f.usd(usage.total.withoutCaching)))}</p><ul class="ab-mix">${shares}</ul></div>
    </div>
    <details class="ab-disclose ab-prices"><summary>${h(t.pricesUsed)}</summary><p class="ab-foot">${h(t.prices)}</p></details>
  </div>`
}

function giving(locale) {
  const t = copy[locale]
  const f = formats(locale)
  const tierName = id => t.tiers[id].name
  const once = onceAmounts.map(amount => ({ id: 'o' + amount, amount, group: 'once', name: t.gifts[amount], hint: t.hours[amount], link: paymentLinks.once[amount] }))
  const monthly = tiers.map(tier => ({ id: 'm' + tier.amount, amount: tier.amount, group: 'monthly', name: tierName(tier.id), hint: t.tierHints[tier.amount], link: paymentLinks.monthly[tier.amount] }))
  const tile = option => `<input type="radio" name="ab-${option.group}" id="ab-${option.id}"${option.id === 'o8' || option.id === 'm10' ? ' checked' : ''}><label for="ab-${option.id}"><b>${h(f.eur(option.amount))}</b><span>${h(option.name)}</span></label>`
  const pay = option => {
    const amount = f.eur(option.amount)
    const href = option.link || mail(option.group === 'once' ? t.giftSubject(amount) : t.monthlySubject(amount, option.name))
    const label = option.link ? (option.group === 'once' ? t.give(amount) : t.giveMonthly(amount)) : (option.group === 'once' ? t.emailGive(amount) : t.emailGiveMonthly(amount))
    return `<div class="ab-payopt ab-payopt--${option.id}"><a class="btn btn--primary ab-pay" href="${h(href)}">${svg(option.link ? 'lock' : 'heart')}${h(label)}</a><p class="ab-trust">${svg('shield')}<span>${h(option.link ? t.stripeNote : t.emailNote)}</span></p></div>`
  }
  return `<div class="ab-card ab-give" role="group" aria-labelledby="give-t">
    <h2 id="give-t">${h(t.giveTitle)}</h2>
    <div class="ab-seg" role="radiogroup" aria-label="${h(t.howOften)}"><input type="radio" name="ab-freq" id="ab-once" checked><label for="ab-once">${h(t.oneOff)}</label><input type="radio" name="ab-freq" id="ab-monthly"><label for="ab-monthly">${h(t.monthly)}</label></div>
    <div class="ab-tiles ab-tiles--once" role="radiogroup" aria-label="${h(t.amount)}">${once.map(tile).join('')}</div>
    <div class="ab-tiles ab-tiles--monthly" role="radiogroup" aria-label="${h(t.amount)}">${monthly.map(tile).join('')}</div>
    <p class="ab-hint">${[...once, ...monthly].map(option => `<span class="ab-hint--${option.id}">${h(option.hint)}</span>`).join('')}</p>
    ${[...once, ...monthly].map(pay).join('\n    ')}
  </div>`
}

function sponsorSection(locale) {
  const t = copy[locale]
  const f = formats(locale)
  const total = usage.total.cost
  const all = Object.values(sponsors).flat()
  const lineCost = line => line === 'running' ? usage.types.coord.cost + usage.types.web.cost : usage.types[line].cost
  const lineName = line => line === 'running' ? t.running.name : t.types[line].name
  const cards = lines.map(line => {
    const share = 100 * lineCost(line) / total
    const count = all.filter(sponsor => sponsor.line === line).length
    const text = line === 'running' ? t.runningShare(f.pct(share), f.usd(lineCost(line))) : t.lineShare(f.pct(share), f.usd(lineCost(line)), f.int(usage.types[line].sessions))
    return `<article class="ab-card ab-line">
      <p class="ab-line__name"><i class="ab-dot" style="background:${color[line]}"></i>${h(lineName(line))}</p>
      <p class="ab-line__num"><b>${h(f.pct(share))}</b></p>
      <div class="ab-progress" aria-hidden="true"><i style="width:${share.toFixed(1)}%;background:${color[line]}"></i></div>
      <p class="ab-line__did">${h(text)}</p>
      <p class="ab-line__who">${svg('heart')}${h(count ? t.sponsorCount(count) : t.noSponsors)}</p>
      <a class="ab-link" href="${h(mail(t.lineSubject(lineName(line))))}">${h(t.back[line])}${svg('arrow')}</a>
    </article>`
  }).join('\n')
  const samples = {
    patrizio: `<span class="ab-chip">${h(t.yourName)} <small>· ${h(t.types.building.short)}</small></span>`,
    procuratore: `<span class="ab-chip"><a href="#support">${h(t.yourName)}</a> <small>· ${h(t.types.research.short)}</small></span>`,
    doge: `<div class="ab-credit"><span class="ab-mono" aria-hidden="true">${h(t.yourBrand.charAt(0))}</span><span><b>${h(t.yourBrand)}</b>${h(t.types.building.name)}</span></div>`,
  }
  const tierCards = tiers.map(tier => {
    const words = t.tiers[tier.id]
    const taken = sponsors[tier.id].length
    const count = tier.places ? t.placesLeft(tier.places - taken, tier.places) : taken ? t.sponsorCount(taken) : ''
    const href = paymentLinks.monthly[tier.amount] || mail(t.monthlySubject(f.eur(tier.amount), words.name))
    return `<article class="ab-card ab-tier${tier.id === 'doge' ? ' ab-tier--doge' : ''}">
      <div class="ab-tier__top"><h4>${h(words.name)}</h4><span>${h(count)}</span></div>
      <p class="ab-tier__price">${h(f.eur(tier.amount))}<small>${h(t.aMonth)}</small></p>
      <ul class="ab-gets">${words.also ? `<li class="ab-gets__also">${h(words.also)}</li>` : ''}${words.gets.map(item => `<li>${svg('check')}${h(item)}</li>`).join('')}</ul>
      <div class="ab-sample"><span class="ab-label">${h(t.onBoard)}</span>${samples[tier.id]}</div>
      <a class="btn ab-tier__btn" href="${h(href)}">${h(words.become)}</a>
    </article>`
  }).join('\n')
  const person = sponsor => {
    const since = f.date(sponsor.since)
    const meta = `${lineName(sponsor.line)} · ${since}`
    const name = sponsor.url ? `<a href="${h(sponsor.url)}" rel="noopener">${h(sponsor.name)}</a>` : h(sponsor.name)
    return `<li><b>${name}</b><small>${h(meta)}</small></li>`
  }
  const doges = sponsors.doge.map(sponsor => `<a class="ab-doge" href="${h(sponsor.url ?? '#support')}" rel="noopener"><span class="ab-mono">${h(sponsor.name.charAt(0))}</span><span><b>${h(sponsor.name)}</b><small>${h(lineName(sponsor.line))} · ${h(f.date(sponsor.since))}</small></span></a>`)
  const dogeTier = tiers.find(tier => tier.id === 'doge')
  const open = Array.from({ length: dogeTier.places - sponsors.doge.length }, () =>
    `<a class="ab-doge ab-doge--open" href="${h(paymentLinks.monthly[dogeTier.amount] || mail(t.monthlySubject(f.eur(dogeTier.amount), t.tiers.doge.name)))}"><span class="ab-ghost">${svg('plus')}</span><span><b>${h(t.yourLogo)}</b><small>${h(f.eur(dogeTier.amount))} ${h(t.aMonth)} · ${h(t.anyLine)}</small></span></a>`)
  const named = ['procuratore', 'patrizio'].filter(id => sponsors[id].length).map(id =>
    `<div class="ab-wall__row"><span class="ab-label">${h(t.tiers[id].name)}</span><ul class="ab-names">${sponsors[id].map(person).join('')}</ul></div>`).join('')
  return `<section class="ab-section" id="support" aria-labelledby="support-t">
    <div class="ab-section__head"><p class="eyebrow">${h(t.sponsorsEyebrow)}</p><h2 id="support-t">${h(t.sponsorsTitle)}</h2><p>${h(t.sponsorsLede)}</p></div>
    <div class="ab-lines">${cards}</div>
    <div class="ab-subhead"><h3>${h(t.tiersTitle)}</h3><p>${h(t.tiersSub)}</p></div>
    <div class="ab-tiers">${tierCards}</div>
    <div class="ab-subhead"><h3>${h(t.boardTitle)}</h3><p>${h(t.boardSub)}</p></div>
    <div class="ab-card ab-wall">
      ${all.length ? '' : `<p class="ab-wall__empty">${h(t.boardEmpty)}</p>`}
      <div class="ab-wall__row"><span class="ab-label">${h(t.tiers.doge.name)}</span><div class="ab-doges">${[...doges, ...open].join('')}</div></div>
      ${named}
    </div>
  </section>`
}

/** The page's whole body, for one language. root is the relative path from the page to the site's root. */
export function aboutPage(locale, root) {
  const t = copy[locale]
  const f = formats(locale)
  const total = usage.total
  const activeDays = usageDays().filter(day => daySpend(day) > 0).length
  const legend = workTypes.map(type => `<span><i class="ab-dot" style="background:${color[type]}"></i>${h(t.types[type].short)}</span>`).join('')
  const dayRows = usageDays().map(day => `<tr><td>${h(f.day(day))}</td>${workTypes.map(type => daySpend(day, type) ? `<td>${h(f.usd(daySpend(day, type)))}</td>` : '<td class="ab-m">–</td>').join('')}<td class="ab-b">${daySpend(day) ? h(f.usd(daySpend(day))) : '–'}</td></tr>`).join('\n')
  const how = t.how(f.int(total.calls), f.int(total.threads), f.int(total.subagents))
  return `${sprite}${header(locale, root)}
<main class="ab-page">
  <section class="ab-hero">
    <div>
      <p class="eyebrow">${h(t.eyebrow)}</p>
      <h1>${h(t.title)}</h1>
      <p class="ab-hero__lede">${h(t.lede)}</p>
      <div class="ab-hero__cta"><a class="btn btn--primary" href="#give">${svg('heart')}${h(t.supportCta)}</a><a class="btn" href="#costs">${h(t.costsCta)}</a></div>
      <p class="ab-hero__help"><span>${h(t.mistake)} <a href="${h(repository + '/issues/new/choose')}" target="_blank" rel="noopener">${h(t.openIssue)}</a> ${h(t.withSource)}</span><span>${h(t.mapOrPhoto)} <a href="mailto:${contact}">${h(t.emailUs)}</a>.</span></p>
    </div>
    <div class="ab-card ab-stats">
      <div class="ab-stat"><b>${h(f.tokens(total.tokens))}</b><span>${h(t.stats.tokens)}</span></div>
      <div class="ab-stat"><b>${h(f.usd(total.cost))}</b><span>${h(t.stats.cost)}</span></div>
      <div class="ab-stat"><b>${h(f.int(total.sessions))}</b><span>${h(t.stats.sessions)}</span></div>
      <div class="ab-stat"><b>${h(f.int(usage.acceptedAreaEditions))}</b><span>${h(t.stats.accepted)}</span></div>
      <p class="ab-stats__foot"><span class="ab-pill">${svg('check')}${h(t.measured)}</span>${h(t.period(f.day(usage.from), f.date(usage.to)))}</p>
    </div>
  </section>

  <section class="ab-section" id="costs" aria-labelledby="costs-t">
    <div class="ab-section__head"><p class="eyebrow">${h(t.booksEyebrow)}</p><h2 id="costs-t">${h(t.booksTitle)}</h2><p>${h(t.booksLede(f.date(usage.counted)))}</p></div>
    <div class="ab-books">
      <div class="ab-books__main">
        <div class="ab-card ab-price">
          <div class="ab-price__head"><p class="ab-label">${h(t.atListPrice)}</p><p class="ab-big">${h(f.usd(total.cost))}</p><p class="ab-price__note">${h(t.listNote(f.tokens(total.tokens), activeDays))} ${h(t.notOurBill)}</p></div>
          <div class="ab-units">
            <div><b>${h(f.usd(total.cost / usage.mergedPullRequests))}</b><span>${h(t.perPR(f.int(usage.mergedPullRequests)))}</span></div>
            <div><b>${h(f.usd(total.cost / usage.acceptedAreaEditions))}</b><span>${h(t.perAE(f.int(usage.acceptedAreaEditions)))}</span></div>
            <div><b>${h(f.usd(total.cost / total.sessions))}</b><span>${h(t.perSession(f.int(total.sessions)))}</span></div>
          </div>
        </div>
        ${breakdown(locale)}
        <div class="ab-card">
          <div class="ab-card__head"><h3>${h(t.perDay)}</h3><div class="ab-legend">${legend}</div></div>
          <div class="ab-chart-box">
            ${dailyChart(locale)}
            ${weeklyBars(locale)}
            <p class="ab-foot">${h(t.quiet)}</p>
            <details class="ab-disclose"><summary>${h(t.dailyTable)}</summary><div class="table-wrap"><table class="ab-table">
              <thead><tr><th>${h(t.day)}</th>${workTypes.map(type => `<th>${h(t.types[type].short)}</th>`).join('')}<th>${h(t.total)}</th></tr></thead>
              <tbody>
${dayRows}
              </tbody></table></div></details>
          </div>
        </div>
        ${models(locale)}
        <details class="ab-card ab-method"><summary>${h(t.howTitle)}${svg('down')}</summary>
          <ol>${how.map(([lead, text]) => `<li><b>${h(lead)}</b> ${h(text)}</li>`).join('')}</ol>
        </details>
      </div>
      <aside class="ab-rail" id="give" aria-label="${h(t.giveTitle)}">${giving(locale)}</aside>
    </div>
  </section>

  ${sponsorSection(locale)}
</main>
<footer class="site-footer ab-footer"><p>${h(t.footer)} · <a href="${h(repository)}" target="_blank" rel="noopener">GitHub</a> · <a href="mailto:${contact}">${contact}</a> · <a href="${root}/${noticesFile}">${h(noticesLabel[locale])}</a></p><p>${h(t.updated(f.date(usage.counted)))}</p></footer>`
}
