import { defineConfig } from 'vite'
import { reader, shell } from './src/template.js'
import { validateCatalog } from './scripts/validate.js'
import { places, editions } from './src/catalog.js'

export default defineConfig({
  plugins: [
    {
      name: 'pocket-static-pages',
      buildStart() {
        validateCatalog(editions('en'), places)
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
