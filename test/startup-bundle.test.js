import assert from 'node:assert/strict'
import test from 'node:test'
import { build } from 'vite'

test('the startup script leaves the inspector, Three.js and MapLibre to later chunks', async () => {
  const [{ output }] = [await build({ logLevel: 'silent', build: { write: false } })].flat()
  const chunks = new Map(output.filter(item => item.type === 'chunk').map(chunk => [chunk.fileName, chunk]))
  const pages = output.filter(item => item.type === 'asset' && ['index.html', 'it/index.html'].includes(item.fileName))
  // Vite moves the module-preload polyfill that every page shares into a chunk loaded first, so the page's own script is last.
  const scripts = pages.map(page => [...String(page.source).matchAll(/<script type="module"[^>]*src="(?:\.\.?\/)+(assets\/[^"]+\.js)"/g)].at(-1)[1])
  assert.equal(pages.length, 2)
  assert.equal(new Set(scripts).size, 1, 'both languages share one startup script')

  const chunkOf = module => [...chunks.values()].find(chunk => chunk.moduleIds.some(id => id.endsWith(module)))
  const modulesLoadedWith = (...files) => {
    const loaded = new Set(files)
    for (const file of loaded) for (const imported of chunks.get(file).imports) loaded.add(imported)
    return [...loaded].flatMap(file => chunks.get(file).moduleIds)
  }
  const entry = chunks.get(scripts[0])
  const modules = modulesLoadedWith(entry.fileName)
  // The island areas' dated inputs load with the inspector, so all five can grow without reaching the startup script. So do
  // the dated surfaces with their event rows, among them c. 1600's sites, and c. 1600's cards (src/place-revisions.js).
  for (const excluded of [/\/node_modules\/three\//, /\/node_modules\/maplibre-gl\//, /\/src\/review-reader\.js$/, /\/src\/evidence-cards\//, /\/src\/city-evidence\.js$/,
    /\/data\/giudecca-1997\.json$/, /\/src\/island-evidence\.js$/, /\/research\/data\/islands\//,
    /\/src\/evidence-revisions\.js$/, /\/research\/data\/period-city\/event-surfaces\.json$/, /\/src\/c1600-cards\.js$/,
    /\/research\/data\/period-city\/c1600-cards\.json$/, /\/research\/data\/place-histories\.json$/, /\/research\/data\/city-reviews\.json$/])
    assert.ok(!modules.some(id => excluded.test(id)), String(excluded))

  const inspector = chunkOf('/src/review-reader.js')
  assert.ok(entry.dynamicImports.includes(inspector.fileName), 'the inspector loads with import()')
  assert.ok(entry.code.length < 1_000_000, `startup script is ${entry.code.length} bytes`)

  // The opening 421 view loads the map, the early style and the early reader, but not Three.js.
  const opening = modulesLoadedWith(...['/src/geography.js', '/src/early-style.js', '/src/early-reader.js'].map(module => chunkOf(module).fileName))
  assert.ok(!opening.some(id => /\/node_modules\/three\//.test(id)), 'Three.js loads only with a 3D scene')

  // Only the inspector and the 3D scenes from 1500 on read the evidence records, so the other views leave them unloaded.
  const scene = modulesLoadedWith(...['/src/early-relief.js', '/src/early-reconstruction.js'].map(module => chunkOf(module).fileName))
  for (const [view, loaded] of /** @type {const} */ ([['flat, historic and Today', opening], ['early 3D', scene]]))
    for (const excluded of ['/src/city-evidence.js', '/src/domestic-facades.js'])
      assert.ok(!loaded.some(id => id.endsWith(excluded)), `the ${view} maps load ${excluded}`)
})
