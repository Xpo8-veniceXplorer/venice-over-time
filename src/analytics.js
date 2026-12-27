// PostHog product analytics, in the project VeniceXplorer shares with venicexplorer.com. Every page imports this module;
// the library loads after the page has. The settings match venicexplorer.com's, so its visitor cookie carries over.
const host = 'venicethroughtime.venicexplorer.com'
// The project's public token: it can send events but not read them.
const token = 'phc_wTTfsiLrJzTthiFCFQ8zMsPcRWeWVgZFGFkc2Zfeynam'

/** True on the live atlas alone, so local work, previews and forks send nothing. */
export const reports = hostname => hostname === host

async function load() {
  if (document.readyState !== 'complete') await new Promise(resolve => window.addEventListener('load', resolve, { once: true }))
  const { default: posthog } = await import('posthog-js')
  posthog.init(token, {
    api_host: 'https://us.i.posthog.com',
    defaults: '2026-01-30',
    autocapture: false,
    disable_session_recording: true,
    // The research search keeps the typed words in the address as `q`.
    mask_personal_data_properties: true,
    custom_personal_data_properties: ['q'],
  })
  return posthog
}
// A blocked or failed download leaves the page as it is.
const client = reports(globalThis.location?.hostname) ? load().catch(() => undefined) : undefined

/** @param {string} event @param {Record<string, string | number>} properties */
export function track(event, properties) {
  client?.then(posthog => posthog?.capture(event, properties))
}

/** The date, place and view on screen, as the events name them. */
export const onScreen = ({ era, place, view, todaySplit }) => ({ era, place, view: view === '3d' && todaySplit ? '3d-split' : view })

/** The events between two states of the map. A new date can bring its own place and view, so it is one event.
 * @returns {[string, Record<string, string>][]} */
export function mapEvents(previous, next) {
  if (!previous) return []
  const from = onScreen(previous), to = onScreen(next)
  if (from.era !== to.era) return [['atlas_date_changed', { ...to, from_era: from.era }]]
  /** @type {[string, Record<string, string>][]} */
  const events = []
  // An area view has no place.
  if (to.place && from.place !== to.place) events.push(['atlas_place_opened', to])
  if (from.view !== to.view) events.push(['atlas_view_changed', { ...to, from_view: from.view }])
  return events
}
