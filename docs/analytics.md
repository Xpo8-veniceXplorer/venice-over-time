# Analytics

The live atlas reports to PostHog, in the VeniceXplorer project (371043, US) that venicexplorer.com and its concierge also use. [`src/analytics.js`](../src/analytics.js) holds the settings and the project's public token, which can send events but not read them. Keys that read the project never go in this repository.

- Only `venicethroughtime.venicexplorer.com` reports. Local work, previews and forks send nothing.
- The settings follow venicexplorer.com's: a visitor cookie shared across `venicexplorer.com` and its subdomains, no autocapture and no session recording. The page has no consent banner.
- The words typed in the map's search are never sent. The research page keeps its search in the address as `q`, which is masked.

## Events

PostHog adds page views, page leaves and Core Web Vitals. The map and the research directory each count as one page.

| Event | Sent when | Properties |
| --- | --- | --- |
| `atlas_date_changed` | another edition opens | `era`, `place`, `view`, `from_era` |
| `atlas_place_opened` | another place opens in the same edition | `era`, `place`, `view` |
| `atlas_view_changed` | the view changes in the same edition | `era`, `place`, `view`, `from_view` |
| `atlas_search_performed` | a search in the place list ends | `results`, the number of places found |
| `atlas_link_shared` | Share is pressed | `era`, `place`, `view` |

`view` is the view in the map's address, or `3d-split` for the 3D city beside today's. The view a visit opens on is not an event, but Back and Forward count as changes.

## Dashboards

- [Atlas · 01 Overview](https://us.posthog.com/project/371043/dashboard/2565409)
- [Atlas · 02 Audience & sources](https://us.posthog.com/project/371043/dashboard/2565410)
- [Atlas · 03 Map use](https://us.posthog.com/project/371043/dashboard/2565411)
- [Atlas · 04 Speed](https://us.posthog.com/project/371043/dashboard/2565413)
