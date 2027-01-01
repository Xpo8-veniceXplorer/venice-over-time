// Runs the research page's own script (src/research/app.js) in Node, on a document that only stores what the script writes.
import { registerHooks } from 'node:module'

registerHooks({
  resolve: (specifier, context, next) => specifier === '@fontsource-variable/roboto' ? { url: 'data:text/javascript,', shortCircuit: true } : next(specifier, context),
  load: (url, context, next) => url.endsWith('.css') ? { format: 'module', source: '', shortCircuit: true } : next(url, context),
})

let pages = 0

/**
 * Open the page at an address. `read` answers each request for a file of the research directory with its text, or throws.
 * @param {{ search: string, locale?: string, parts: number, entries: number, read: (path: string) => string | Promise<string> }} options
 */
export async function openResearch({ search, locale = 'en', parts, entries, read }) {
  const listeners = {}, head = [], elements = new Map()
  const listen = (type, listener) => { (listeners[type] ??= []).push(listener) }
  const mount = { dataset: { locale, root: '..', parts, entries }, innerHTML: '<p class="loading">Loading</p>', querySelector: selector => elements.get(selector) ?? null, addEventListener: listen }
  const description = { content: '', getAttribute: () => 'front', setAttribute: (_, text) => { description.content = text } }
  const location = { pathname: '/research/', hash: '', hostname: 'localhost', search: '', href: '' }
  const visit = address => Object.assign(location, { search: address === '?' ? '' : address, href: 'https://atlas.test/research/' + address })
  visit(search)
  const document = {
    title: '', activeElement: null, documentElement: { dataset: {} }, addEventListener: () => {},
    getElementById: id => id === 'research' ? mount : null, querySelector: () => description,
    head: { querySelectorAll: () => [{ remove: () => { head.length = 0 } }], insertAdjacentHTML: (_, html) => head.push(html) },
  }
  class HTMLElement {}
  Object.assign(globalThis, {
    document, location, window: { addEventListener: listen, scrollTo: () => {} }, matchMedia: () => ({ matches: false }),
    history: { pushState: (_state, _title, href) => visit(href) },
    HTMLElement, HTMLInputElement: class extends HTMLElement {}, HTMLSelectElement: class extends HTMLElement {}, HTMLAnchorElement: class {}, HTMLDetailsElement: class {},
    Image: class { set src(_) { queueMicrotask(() => this.onload()) } },
    fetch: async path => { const text = await read(path.replace('../', '')); return { ok: true, json: async () => JSON.parse(text) } },
  })
  await import('../../src/research/app.js?page=' + pages++)
  const settled = () => new Promise(resolve => setImmediate(resolve))
  await settled()
  return {
    settled,
    /** Everything the script wrote: the page, its title and the head's tags. */
    shown: () => ({ title: document.title, head: head.join('\n'), description: description.content, html: mount.innerHTML }),
    /** Follow a link of the page. */
    async follow(href) {
      const link = { getAttribute: () => href, classList: { contains: () => false }, matches: () => false }
      const target = { closest: selector => selector === 'a' ? link : null }
      for (const listener of listeners.click) void listener({ target, preventDefault: () => {} })
      await settled()
    },
    /** Choose a value in a filter, then do `during` while the page waits. Returns what has the focus afterwards. */
    async filter(key, value, during) {
      const element = (type, name) => Object.assign(new type(), { name, focus() { document.activeElement = this }, setSelectionRange: () => {} })
      const select = Object.assign(element(globalThis.HTMLSelectElement, key), { dataset: { filter: key }, value })
      const input = Object.assign(element(globalThis.HTMLInputElement, 'q'), { value: '', selectionStart: 0 })
      elements.set(`select[data-filter="${key}"]`, select).set('input[name="q"]', input)
      for (const listener of listeners.change) void listener({ target: select })
      await during(input)
      await settled()
      await settled()
      return document.activeElement?.name
    },
    async back(address) {
      visit(address)
      for (const listener of listeners.popstate) listener()
      await settled()
    },
  }
}
