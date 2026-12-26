// Writes the pages of src/places/page.js, each into the document of places/index.html. Vite builds that one document, and
// the others take its scripts and styles.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { placePages } from '../src/places/page.js'
import { seoTags } from '../src/seo.js'
import { escape } from '../src/markup.js'
import { repoRoot } from './research-directory.mjs'
import { buildIndex } from './research-page.mjs'

const template = 'places/index.html'

/** Every page's HTML by file name, with the template's own script tag still in it. */
export function placeDocuments(index = buildIndex(), document = readFileSync(join(repoRoot, template), 'utf8')) {
  return new Map(['en', 'it'].flatMap(locale => placePages(index, locale).map(({ page, title, description, trail, body }) => {
    const html = document.replace('<html lang="en"', `<html lang="${locale}"`)
      .replace(/<title>[^<]*/, () => '<title>' + escape(title))
      .replace(/(<meta name="description" content=")[^"]*/, (_, start) => start + escape(description))
    return /** @type {[string, string]} */ ([(locale === 'it' ? 'it/' : '') + page + 'index.html',
      html.replace('<!--seo-->', () => seoTags(html, page, locale, trail)).replace('<!--places-->', () => body)])
  })))
}

const deepen = (tags, file) => tags.replaceAll('="../', `="${'../'.repeat(file.split('/').length - 1)}`)

/** @returns {import('vite').Plugin} */
export function placePagesPlugin() {
  let documents
  return {
    name: 'place-pages',
    enforce: 'post',
    transformIndexHtml: { order: 'pre', handler(html, { path }) {
      if (path !== '/' + template || !html.includes('<!--places-->')) return
      return (documents ??= placeDocuments()).get(template)
    } },
    generateBundle: { order: 'post', handler(_options, bundle) {
      const built = bundle[template]
      if (built?.type !== 'asset') throw new Error(template + ' was not built')
      const [head] = String(built.source).split('</head>')
      const tags = head.match(/<(?:script type="module"|link rel="(?:modulepreload|stylesheet|icon)")[^>]*>(?:<\/script>)?/g).join('\n    ')
      for (const [file, html] of documents ??= placeDocuments()) {
        if (file === template) continue
        this.emitFile({ type: 'asset', fileName: file, source: html
          .replace(/\s*<script type="module" src="[^"]*"><\/script>/, '').replace(/<link rel="icon"[^>]*>/, '')
          .replace('</head>', () => `  ${deepen(tags, file)}\n  </head>`) })
      }
    } },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = req.url?.split('?')[0] ?? ''
        const file = path.slice(1) + 'index.html'
        if (!/^\/(it\/)?(places|dates)\/([a-z0-9-]+\/)?$/.test(path)) return next()
        const html = placeDocuments().get(file)
        if (!html) return next()
        res.setHeader('Content-Type', 'text/html; charset=utf-8')
        res.end(await server.transformIndexHtml(path, html))
      })
    },
  }
}
