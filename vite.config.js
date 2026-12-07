import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { districtTracingPlugin } from './scripts/district-tracings.mjs'
import { earlyPolygonAuditPlugin } from './scripts/audit-early-polygons.mjs'
import { earlyCoveragePlugin } from './scripts/early-coverage.mjs'
import { researchPagePlugin } from './scripts/research-page.mjs'
import { editionDatasets } from './scripts/edition-datasets.mjs'
import { thirdPartyNoticesPlugin } from './scripts/third-party-notices.mjs'
import { writeManifest } from './scripts/release/collection.mjs'
import { defineConfig } from 'vite'
import { reader, shell } from './src/template.js'
import { validateCatalog } from './scripts/validate.js'
import { places, editions } from './src/catalog.js'

let datasets

export default defineConfig({
  base: './',
  plugins: [
    districtTracingPlugin(),
    earlyCoveragePlugin(),
    earlyPolygonAuditPlugin(),
    thirdPartyNoticesPlugin(),
    researchPagePlugin(),
    {
      name: 'pocket-static-pages',
      buildStart() {
        validateCatalog(editions('en'), places)
      },
      async writeBundle(options) {
        const directory = resolve(options.dir)
        const lagoon = resolve(directory, 'modern/lagoon-context.geojson')
        await writeFile(lagoon + '.gz', gzipSync(await readFile(lagoon), { level: 9 }))
        await writeManifest(directory)
      },
      transformIndexHtml(html, context) {
        const locale = context.path.startsWith('/it/') ? 'it' : 'en'
        const prefix = locale === 'it' ? '..' : '.'
        datasets ??= editionDatasets()
        return html.replace(
          '<!--pocket-->',
          () => shell(locale, prefix, datasets) + reader(locale, prefix),
        )
      },
    },
  ],
  build: {
    rollupOptions: { input: { en: 'index.html', it: 'it/index.html', research: 'research/index.html', 'research-it': 'it/research/index.html' } },
  },
})
