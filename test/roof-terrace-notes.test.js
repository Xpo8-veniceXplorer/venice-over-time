import assert from 'node:assert/strict'
import test from 'node:test'
import { editions } from '../src/catalog.js'
import { earlyEditionNotes, earlyLandscapeCard } from '../src/early-reader.js'
import { roofTerraceNotes } from '../src/roof-terrace-notes.js'

const marker = 'data-roof-terrace-notes'

test('the bilingual roof terrace notes distinguish frontage records from the depicted rooftop form', () => {
  for (const [locale, claims] of [
    ['en', {
      c1200: /27 September 1224.*three brackets over a canal at San Polo.*connection to a roof are unknown/,
      c1346: /1282.*August 1316.*1314.*1341 San Salvador.*openings over the canal.*remain unknown/,
      '1500': /1401.*Doge’s Palace.*separately from the balcony.*Carpaccio’s 1496.*supporting roof unidentified/,
    }],
    ['it', {
      c1200: /27 settembre 1224.*tre mensole sopra un rio a San Polo.*collegamento al tetto/,
      c1346: /1282.*agosto 1316.*1314.*1341 a San Salvador.*aperture sopra il rio.*Resta ignota/,
      '1500': /1401.*Palazzo Ducale.*distinto.*poggiolo.*Carpaccio del 1496.*indeterminato il tetto/,
    }],
  ]) {
    for (const era of editions(locale)) {
      const section = roofTerraceNotes(era.id, locale)
      if (Object.hasOwn(claims, era.id)) assert.match(section, claims[era.id], era.id)
      else assert.equal(section, '', era.id)

      if (era.mode === 'early') {
        const html = earlyEditionNotes(era, locale)
        assert.equal(html.includes(marker), Boolean(claims[era.id]), era.id)
        if (claims[era.id]) {
          assert.ok(html.includes(section))
          assert.ok(html.includes('data-domestic-roof-notes'))
          assert.match(section, /href="https:\/\/archive\.org\/details\/ArchivioVeneto27\/page\/n34\/mode\/1up"/)
        }
        const terrain = earlyLandscapeCard('', era, { water: 'working', terrainReference: true }, locale)
        assert.ok(!terrain.includes(marker))
      }
    }
    const rialto = roofTerraceNotes('1500', locale)
    assert.match(rialto, /books\.google\.com\/books\?id=PYFGbQpoqT8C&amp;pg=PA49/)
    assert.match(rialto, /gallerieaccademia\.it\/opera\/miracolo-della-reliquia-della-croce-al-ponte-di-rialto\//)
    assert.match(rialto, /clevelandart\.org\/art\/1949\.565/)
    assert.doesNotMatch(rialto, /<img\b/)
  }
})

test('the Rialto notes distinguish modeled frontage groups from medieval omissions', () => {
  for (const [locale, description] of [
    ['en', /supporting roof unidentified\.<\/p>\s*<p>Carpaccio also shows a tall chimney.*shaft disappears behind the tiles.*San Silvestro.*possible location.*roof slope and actual dimensions remain unknown.*models five painted chimneys/],
    ['it', /tetto che la sorreggeva\.<\/p>\s*<p>Carpaccio raffigura anche un alto comignolo.*fusto scompare dietro i coppi.*San Silvestro.*possibile collocazione.*falda d’appoggio e le dimensioni reali.*colloca cinque comignoli dipinti/],
  ]) {
    const heading = locale === 'it' ? 'Altane' : 'Roof terraces (altane)'
    const chimneyHeading = locale === 'it' ? `${heading} e comignoli` : `${heading} and chimneys`
    for (const era of editions(locale)) {
      const section = roofTerraceNotes(era.id, locale)
      if (era.id === '1500') {
        assert.ok(section.includes(`<summary>${chimneyHeading}</summary>`))
        assert.match(section, description)
        assert.match(section, /treccani\.it\/enciclopedia\/le-espressioni-d-arte-gli-edifici_/)
      } else {
        if (section) assert.match(section, /omit these fittings|omette questi elementi|omettono questi elementi/)
        assert.doesNotMatch(section, /San Silvestro/)
        if (section) assert.ok(section.includes(`<summary>${heading}</summary>`))
      }
    }
  }
})

test('only 1500 Rialto identifies the Storione sign and locates the platform in the painting', () => {
  for (const [locale, limits] of [
    ['en', /supporting roof, bank and survival to 1500 remain unknown.*leaves it unplaced/],
    ['it', /Restano ignoti il tetto d’appoggio, la sponda e la permanenza della struttura fino al 1500.*senza collocazione/],
  ]) {
    for (const era of editions(locale)) {
      const general = roofTerraceNotes(era.id, locale)
      const rialto = roofTerraceNotes(era.id, locale, 'ponte-di-rialto')
      for (const nearby of ['campo-san-polo', 'san-stae']) {
        assert.equal(roofTerraceNotes(era.id, locale, nearby), general)
      }
      if (era.id !== '1500') {
        assert.equal(rialto, general)
        continue
      }
      assert.match(rialto, /data-rialto-altana-detail/)
      assert.match(rialto, /(?:square bell tower.*slender supports above the pitched tiles.*open railing|campanile quadrato.*sostegni sottili sopra le falde a coppi.*parapetto aperto)/)
      assert.match(rialto, /San Silvestro.*Storione.*Calle del Sturion.*Riva del Vin.*San Polo/)
      assert.match(rialto, limits)
      assert.match(rialto, /href="https:\/\/gallerieaccademia\.it\/wp-content\/immagini-opere\/gallery-354a2093eb046967d5f5c62b4baff346\.jpg"/)
      assert.match(rialto, /href="https:\/\/www\.conoscerevenezia\.it\/\?p=62444"/)
      assert.doesNotMatch(rialto, /<img\b|Ca[’'] da Mosto/)
    }
  }
})
