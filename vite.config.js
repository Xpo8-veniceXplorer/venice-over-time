import { readdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { gunzipSync, gzipSync } from 'node:zlib'
import { districtTracingPlugin } from './scripts/district-tracings.mjs'
import { modernTileSetsPlugin } from './scripts/modern-tile-sets.mjs'
import { earlyPolygonAuditPlugin } from './scripts/audit-early-polygons.mjs'
import { earlyCoveragePlugin } from './scripts/early-coverage.mjs'
import { cityTileSetsPlugin, writeCityTileSets } from './scripts/city-tile-sets.mjs'
import { placePagesPlugin } from './scripts/place-pages.mjs'
import { researchPagePlugin } from './scripts/research-page.mjs'
import { thirdPartyNoticesPlugin } from './scripts/third-party-notices.mjs'
import { writeManifest } from './scripts/release/collection.mjs'
import { defineConfig } from 'vite'
import { reader, shell } from './src/template.js'
import { aboutPage } from './src/about/page.js'
import { packPeople } from './src/people-packing.js'
import { seoTags } from './src/seo.js'
import { validateCatalog } from './scripts/validate.js'
import { places, editions } from './src/catalog.js'
import { packRoofs } from './src/roof-packing.js'

export default defineConfig({
  base: './',
  plugins: [
    districtTracingPlugin(),
    modernTileSetsPlugin(),
    earlyCoveragePlugin(),
    earlyPolygonAuditPlugin(),
    thirdPartyNoticesPlugin(),
    researchPagePlugin(),
    placePagesPlugin(),
    cityTileSetsPlugin(),
    {
      name: 'pocket-static-pages',
      buildStart() {
        validateCatalog(editions('en'), places)
      },
      async writeBundle(options) {
        const people = resolve(options.dir, 'city/people')
        for (const name of await readdir(people)) {
          const baked = JSON.parse(await readFile(resolve(people, name), 'utf8'))
          await writeFile(resolve(people, name), JSON.stringify(packPeople(baked)))
        }
        const directory = resolve(options.dir)
        const roofs = resolve(directory, 'roofscape')
        for (const name of (await readdir(roofs)).filter(name => name.endsWith('.json.gz'))) {
          const batches = JSON.parse(gunzipSync(await readFile(resolve(roofs, name))).toString())
          await writeFile(resolve(roofs, name), gzipSync(JSON.stringify(packRoofs(batches)), { level: 9 }))
        }
        const lagoon = resolve(directory, 'modern/lagoon-context.geojson')
        await writeFile(lagoon + '.gz', gzipSync(await readFile(lagoon), { level: 9 }))
        writeCityTileSets(resolve(directory, 'city/tiles'))
        await writeManifest(directory)
      },
      transformIndexHtml(html, context) {
        const locale = context.path.startsWith('/it/') ? 'it' : 'en'
        const prefix = locale === 'it' ? '..' : '.'
        const page = context.path.includes('/research/') ? 'research/' : context.path.includes('/about/') ? 'about/' : ''
        return html
          .replace('<!--seo-->', () => seoTags(html, page, locale))
          .replace('<!--pocket-->', () => shell(locale, prefix) + reader(locale, prefix))
          .replace('<!--about-->', () => aboutPage(locale, locale === 'it' ? '../..' : '..'))
      },
    },
  ],
  build: {
    rollupOptions: { input: { en: 'index.html', it: 'it/index.html', research: 'research/index.html', 'research-it': 'it/research/index.html', about: 'about/index.html', places: 'places/index.html', 'about-it': 'it/about/index.html' } },
  },
})
