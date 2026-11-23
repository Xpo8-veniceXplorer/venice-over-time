import { resolve } from 'node:path'
import { districtTracingPlugin } from './scripts/district-tracings.mjs'
import { writeManifest } from './scripts/release/collection.mjs'
import { defineConfig } from 'vite'
import { reader, shell } from './src/template.js'
import { validateCatalog } from './scripts/validate.js'
import { places, editions } from './src/catalog.js'

export default defineConfig({
  plugins: [
    districtTracingPlugin(),
    {
      name: 'pocket-static-pages',
      buildStart() {
        validateCatalog(editions('en'), places)
      },
      async writeBundle(options) {
        await writeManifest(resolve(options.dir))
      },
      transformIndexHtml(html, context) {
        const locale = context.path.startsWith('/it/') ? 'it' : 'en'
        return html.replace(
          '<!--pocket-->',
          () => shell(locale) + reader(locale),
        )
      },
    },
  ],
  build: {
    rollupOptions: { input: { en: 'index.html', it: 'it/index.html' } },
  },
})
