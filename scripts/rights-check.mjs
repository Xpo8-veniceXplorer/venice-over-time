// Maps every file in a built collection's manifest to one row of the "Files in the build" table in docs/rights.md,
// and prints each row's count. Exits 1 if a file matches no row or more than one.
// Usage: npm run build && node scripts/rights-check.mjs dist
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { argv, exit, stderr, stdout } from 'node:process'
import { pathToFileURL } from 'node:url'

// The first cell of each table row, and the files it covers.
export const rows = [
  ['`index.html`, `it/index.html`', /^(it\/)?index\.html$/],
  ['`assets/*.js`, `assets/app-*.css`, `assets/print-*.css`, `assets/timeline-*.css`, `assets/research-*.css`', /^assets\/([^/]+\.js|(app|print|timeline|research)-[^/]+\.css)$/],
  ['`research/index.html`, `it/research/index.html`, `research/directory.json`, `research/place-forms.json`, `research/place-histories/*.json`, `research/sources.csv`, `research/directory/*.json`, `research/entries/*.json`, `research/note/*.json`',
    /^((it\/)?research\/index\.html|research\/(directory|place-forms)\.json|research\/place-histories\/[^/]+\.json|research\/sources\.csv|research\/directory\/\d+\.json|research\/entries\/[a-z0-9]+\.json|research\/note\/[^/]+\.json)$/],
  ['`about/index.html`, `it/about/index.html`, `assets/about-*.css`', /^((it\/)?about\/index\.html|assets\/about-[^/]+\.css)$/],
  ['`places/**`, `dates/**`, `it/places/**`, `it/dates/**`, `assets/places-*.css`', /^((it\/)?(places|dates)\/([a-z0-9-]+\/)?index\.html|assets\/places-[^/]+\.css)$/],
  ['Libraries inside `assets/*.js`, and `assets/maplibre-gl-*.css`', /^assets\/maplibre-gl-[^/]+\.css$/],
  ['`assets/roboto-*.woff2`, `assets/analytics-*.css`', /^assets\/(roboto-[^/]+\.woff2|analytics-[^/]+\.css)$/],
  ['`assets/plus-jakarta-sans-*.woff2`', /^assets\/plus-jakarta-sans-[^/]+\.woff2$/],
  ['`third-party-notices.txt`', /^third-party-notices\.txt$/],
  ['`modern/font/*.pbf`, `modern/font/OFL.txt`', /^modern\/font\/(?:[^/]+\.pbf|OFL\.txt)$/],
  ['`pocket.svg`', /^pocket\.svg$/],
  ['`robots.txt`, `sitemap.xml`', /^(robots\.txt|sitemap\.xml)$/],
  ['`social-card.jpg`', /^social-card\.jpg$/],
  ['`vx-logo.png`, `vx-pin.svg`, `favicon.png`', /^(vx-logo\.png|vx-pin\.svg|favicon\.png)$/],
  ['`engraving/sprite*.json`, `engraving/sprite*.png`', /^engraving\/sprite[^/]*\.(json|png)$/],
  ['`assets/blocks-c1200.geojson-*.gz`, `assets/blocks-c1346.geojson-*.gz`', /^assets\/blocks-c1(200|346)\.geojson-[^/]+\.gz$/],
  ['`assets/canals-c1200.geojson-*.gz`, `assets/canals-c1346.geojson-*.gz`', /^assets\/canals-c1(200|346)\.geojson-[^/]+\.gz$/],
  ['`assets/{c1200,c1346,1500,c1600,c1729,1846,c1863,c1886,1913,1997,today}-*.json`',
    /^assets\/(c1200|c1346|1500|c1600|c1729|1846|c1863|c1886|1913|1997|today)-[^/]+\.json$/],
  ['`city/boats/*.json`', /^city\/boats\/[^/]+\.json$/],
  ['`city/people/*.json`', /^city\/people\/[^/]+\.json$/],
  ['`assets/early-settlement-c700-*.geojson`, `assets/early-settlement-c840-*.geojson`, `assets/early-settlement-c1000-*.geojson`, `assets/early-settlement-c1050-*.geojson`, `assets/early-settlement-c1100-*.geojson`, `assets/early-settlement-c1120-*.geojson`, `assets/early-settlement-c1160-*.geojson`',
    /^assets\/early-settlement-c(700|840|1000|1050|1100|1120|1160)-[^/]+\.geojson$/],
  ['`cadastre/tiles/**`, `cadastre/CREDITS.txt`, `cadastre/source.json`', /^cadastre\/(tiles\/|CREDITS\.txt$|source\.json$)/],
  ['`city/tiles/**`', /^city\/tiles\//],
  ['`roofscape/**`', /^roofscape\//],
  ['`city/shore/**`', /^city\/shore\//],
  ['`city/giudecca-1997-water/**`', /^city\/giudecca-1997-water\//],
  ['`city/revisions.geojson`', /^city\/revisions\.geojson$/],
  ['`city/railway-1846.geojson`', /^city\/railway-1846\.geojson$/],
  ['`city/giudecca-1997.geojson`', /^city\/giudecca-1997\.geojson$/],
  ['`district-tracings/**`', /^district-tracings\//],
  ...['c1729', '1846', 'c1863', 'c1886', '1913', '1997'].map(edition => [`\`maps/v1/${edition}/**\``, new RegExp(`^maps/v1/${edition}/`)]),
  ['`modern/{9–14}/**`, `modern/city/{9–14}/**`, `modern/CREDITS.txt`', /^modern\/((city\/)?(9|1[0-4])\/|CREDITS\.txt$)/],
  ['`modern/lagoon-context.geojson`, `.geojson.gz`', /^modern\/lagoon-context\.geojson(\.gz)?$/],
  ['`modern/lagoon-context-fade.geojson`', /^modern\/lagoon-context-fade\.geojson$/],
  ['`place-histories/*.webp`', /^place-histories\/[^/]+\.webp$/],
  ['`prints/1500-v1/{9–13}/**`, `prints/venice-1500-thumb.webp`, `prints/1500-v1/details/*.png`',
    /^prints\/(1500-v1\/(9|1[0-3])\/|venice-1500-thumb\.webp$|1500-v1\/details\/[^/]+\.png$)/],
  ['`reviews/*.json` except `paolino-c1346.json`, `reviews/district-audits/**`, `reviews/ordinary/**` except `dorsoduro-1846.json`',
    /^reviews\/(?!paolino-c1346\.json$|ordinary\/dorsoduro-1846\.json$)([^/]+\.json$|district-audits\/|ordinary\/)/],
  ['`reviews/ordinary/dorsoduro-1846.json`', /^reviews\/ordinary\/dorsoduro-1846\.json$/],
  ['`reviews/paolino-c1346.json`', /^reviews\/paolino-c1346\.json$/],
]

/** The indexes of the rows that cover a file of the manifest. @param {string} file */
export const rowsFor = file => rows.flatMap(([, pattern], index) => pattern.test(file) ? [index] : [])

if (argv[1] && import.meta.url === pathToFileURL(argv[1]).href) {
  const dir = argv[2] ?? 'dist'
  const manifest = JSON.parse(readFileSync(join(dir, 'collection-manifest.json'), 'utf8'))
  const counts = rows.map(() => 0)
  const problems = []
  for (const [file] of manifest.files) {
    const hits = rowsFor(file)
    if (hits.length === 1) counts[hits[0]]++
    else problems.push(`${file}: ${hits.length ? 'matches rows ' + hits.map(i => i + 1).join(', ') : 'matches no row'}`)
  }
  for (const [index, [label]] of rows.entries()) stdout.write(`${String(counts[index]).padStart(5)}  ${label}\n`)
  stdout.write(`${String(manifest.files.length).padStart(5)}  manifest entries\n`)
  if (problems.length) {
    stderr.write(problems.join('\n') + '\n')
    exit(1)
  }
}
