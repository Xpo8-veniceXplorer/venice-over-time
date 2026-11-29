# Source link check

This page is written by `scripts/check-links.mjs` (`npm run check:links`). Run the script again rather than editing the page. It needs the network, so it is not part of `npm test`.

The script collects every external URL in `src/`, `index.html`, `data/` and the published records in `public/`, including the URLs that modules build when they load. It opens each one with a GET request, reads only the status and follows up to ten redirects. Every request, each redirect included, waits 1 s after the previous request to the same host, and the script checks at most 8 hosts at once. A 429, a server error or a dropped connection gets one more try after 5 s, or after the server's Retry-After if that is longer, up to two minutes. A page that answers 200 for a missing record counts as opened.

The In a browser column comes from `scripts/link-check-browser.json`. On 29 Nov 2026 each URL the script could not open, in its run on 52012187 and in later runs that day, was opened in Google Chrome through Playwright (PLAYWRIGHT_CHROMIUM_CHANNEL=chrome), headless and then in a window. A row marked Not checked failed only in the latest run. Not confirmed means Chrome met a bot check, an error, a timeout or a site outage too. Where other evidence shows the record exists, the note gives it.

Last run: 2026-11-29, on a checkout based on `464d14a7`. 2180 URLs on 238 hosts.

| Result | URLs |
| --- | --- |
| Opened | 2019 |
| Broken: 404, 410 or an unknown host | 1 |
| Refused the automated request: 401, 403 or 429. Check these in a browser | 29 |
| Other failures: another status, a server error, a timeout or a certificate error | 33 |
| The atlas's own GitHub repository, private until [row 26](human-actions.md#actions) | 98 |

## Broken

| URL | Result | In a browser | Cited in |
| --- | --- | --- | --- |
| http://www.archiviodistatovenezia.it/siasve/cgi-bin/pagina.pl?Tipo=ente&Chiave=718 | 404 after a redirect to http://archiviodistatovenezia.it/siasve/cgi-bin/pagina.pl?Tipo=ente&Chiave=718 | Broken. Chrome shows Pagina non trovata. A Wayback Machine search on 29 Nov 2026 found no capture, so the c. 1346 register marks the source unreachable | `public/reviews/paolino-c1346.json` |

## Refused the automated request

| URL | Result | In a browser | Cited in |
| --- | --- | --- | --- |
| https://artuk.org/discover/artworks/the-church-of-the-redentore-venice-204641 | 403 | Not confirmed. A Cloudflare check did not clear. The Wayback Machine captured the page with status 200 until December 2024 | `data/giudecca-early-frontages.json`, `src/giudecca-early-frontage-evidence.js` |
| https://catalogo.beniculturali.it/detail/ArchitecturalOrLandscapeHeritage/0500267157 | 401 | Opens. The server answers 401, but the page shows the record Chiesa di Santa Maria Assunta | `data/early-north.json`, `data/period-appearance.json` and 5 more |
| https://catalogo.beniculturali.it/detail/ArchitecturalOrLandscapeHeritage/0500267161 | 401 | Opens | `data/early-north.json`, `data/period-appearance.json` and 5 more |
| https://catalogo.beniculturali.it/detail/Veneto/ArchitecturalOrLandscapeHeritage/CRV-A_0001706 | 401 | Opens | `data/early-north.json`, `data/period-appearance.json` and 5 more |
| https://doi.org/10.1002/arp.70004 | 403 after a redirect to https://onlinelibrary.wiley.com/doi/10.1002/arp.70004 | Not confirmed. The DOI resolves to the Wiley page, where a Cloudflare check did not clear. Crossref lists the article at that page | `data/early-lagoon/sea-level-index-points.json`, `data/early-lagoon/sources.json` and 14 more |
| https://doi.org/10.1080/00043079.1978.10787588 | 403 after a redirect to https://www.tandfonline.com/doi/abs/10.1080/00043079.1978.10787588 | Not confirmed. The DOI resolves to the Taylor & Francis page, where a Cloudflare check did not clear. Crossref lists the article at that page | `data/district-work/san-polo.json`, `data/period-city/blocks-1500.geojson.gz` and 1 more |
| https://doi.org/10.1126/science.1174206 | 403 after a redirect to https://www.science.org/doi/10.1126/science.1174206 | Not confirmed. The DOI resolves to the Science page, where a Cloudflare check did not clear. Crossref lists the article at that page | `data/early-lagoon/sources.json`, `public/reviews/district-audits/lido-mainland-edge-421-editor.json` and 20 more |
| https://doi.org/10.3202/caa.reviews.2006.37 | 403 after a redirect to http://www.caareviews.org/reviews/832 | Not confirmed. The DOI resolves to caa.reviews, where a Cloudflare check did not clear. Crossref lists the review at that page | `data/early-medieval.json`, `data/period-city/medieval-edges.json` and 10 more |
| https://doi.org/10.7767/wjk-1985-0102 | 403 after a redirect to https://vr-elibrary.de/doi/10.7767/wjk-1985-0102 | Not confirmed. The DOI resolves to the Vandenhoeck & Ruprecht page, where a Cloudflare check did not clear. Crossref lists the article at that page | `public/reviews/district-audits/rivoalto-c840-archaeology.json`, `public/reviews/district-audits/rivoalto-c840-research.json` and 1 more |
| https://gallica.bnf.fr/ark:/12148/btv1b53075148q | 403 | Not confirmed. A Cloudflare check did not clear. The same document opened at /f1 | `data/district-work/cannaregio-1846-flat-tracings.json`, `data/district-work/giudecca.json` |
| https://gallica.bnf.fr/ark:/12148/btv1b53075148q/f1 | 403 | Opens. After a Cloudflare check, it shows the plan Nuova planimetria della R. Città di Venezia | `public/reviews/district-audits/cannaregio-1500-independent-final.json`, `public/reviews/district-audits/cannaregio-1846-independent-final.json` and 12 more |
| https://gallica.bnf.fr/ark:/12148/btv1b53075148q/f2 | 403 | Not confirmed. A Cloudflare check did not clear. The same document opened at /f1 | `src/city-evidence.js`, `src/evidence-revisions.js` |
| https://venipedia.it/en/encyclopedia/ex-fabbrica-junghans | 403 | Not confirmed. A Cloudflare check did not clear. The Wayback Machine captured the page with status 200 in June 2026 | `data/period-city/events.json` |
| https://www.albumdivenezia.it/Archivi/AlbumVE/Files/ADV_TesiLaurea_ArchivioGiacomelli_FrancescoBarbieri.pdf | 403 | Not confirmed. The server answers 403 to this connection. The Wayback Machine captured the PDF with status 200 in October 2026 | `data/period-city/event-surfaces.json`, `data/period-city/events.json` and 1 more |
| https://www.europeana.eu/item/447/GEO0002889 | 403 | Not confirmed. A Cloudflare check did not clear. The Europeana record API returns the item, Palazzo Trevisan Campo S.M. Formosa | `src/calle-orbi-c1863-frontage.js` |
| https://www.europeana.eu/item/447/GEO0002960 | 403 | Not confirmed. A Cloudflare check did not clear. The Europeana record API returns the item, S. Maria Formosa | `src/calle-orbi-c1863-frontage.js`, `src/evidence-cards/castello.js` |
| https://www.loc.gov/item/2001620482/ | 403 | Not confirmed. A Cloudflare check did not clear. The JSON view of the same URL (?fo=json) returns the record, Venezia | `data/district-work/cannaregio.json`, `data/district-work/castello-c1886-arsenale.json` and 37 more |
| https://www.loc.gov/item/2001701016/ | 403 | Not confirmed. A Cloudflare check did not clear. The JSON view of the same URL (?fo=json) returns the record, The Rialto Bridge, Venice, Italy | `public/reviews/district-audits/san-polo-1913.json` |
| https://www.loc.gov/item/2001701017/ | 403 | Not confirmed. A Cloudflare check did not clear. The JSON view of the same URL (?fo=json) returns the record, The Rialto Bridge, Venice, Italy | `public/reviews/district-audits/san-polo-1913.json` |
| https://www.loc.gov/item/2002716890/ | 403 | Not confirmed. A Cloudflare check did not clear. The JSON view of the same URL (?fo=json) returns the record, Venice: The Piazza di San Marco, with the cathedral and rebuilt campanile | `public/reviews/district-audits/san-marco-1500-independent-final.json`, `public/reviews/district-audits/san-marco-1846-independent-final.json` and 11 more |
| https://www.loc.gov/item/2006629148/ | 403 | Not confirmed. A Cloudflare check did not clear. The JSON view of the same URL (?fo=json) returns the record, Iconografica rappresentatione della inclita città di Venezia | `data/district-work/cannaregio-1500-guglie-frontage.json`, `data/district-work/cannaregio-1500-marcuola-frontage.json` and 59 more |
| https://www.loc.gov/pictures/item/2001701013/ | 403 | Not confirmed. A Cloudflare check did not clear. The JSON view of the same URL (?fo=json) returns the record, Riva degli Schiavoni, Venice, Italy | `data/district-work/castello-1913-inspector.json`, `data/district-work/castello.json` |
| https://www.loc.gov/pictures/item/2001701052/ | 403 | Not confirmed. A Cloudflare check did not clear. The JSON view of the same URL (?fo=json) returns the record, Arsenal, Venice, Italy | `src/city-evidence.js`, `src/evidence-landmarks.js` |
| https://www.loc.gov/pictures/item/2001701069/ | 403 | Not confirmed. A Cloudflare check did not clear. The JSON view of the same URL (?fo=json) returns the record, San Geremia Church, Venice, Italy | `public/reviews/district-audits/cannaregio-1913.json` |
| https://www.loc.gov/pictures/item/2001701075/ | 403 | Not confirmed. A Cloudflare check did not clear. The JSON view of the same URL (?fo=json) returns the record, Equestrian monument, Victor Emmanuel II, Venice, Italy | `src/city-evidence.js`, `src/evidence-revisions.js` |
| https://www.loc.gov/pictures/item/2006686185/ | 403 | Not confirmed. A Cloudflare check did not clear. The JSON view of the same URL (?fo=json) returns the record, The Fish market, view from the Grand Canal | `data/district-work/san-polo-market-1886-1913.json`, `data/district-work/san-polo-market-1997.json` and 5 more |
| https://www.loc.gov/pictures/item/2020684170/ | 403 | Not confirmed. A Cloudflare check did not clear. The JSON view of the same URL (?fo=json) returns the record, View of railway station, Venice, Italy | `public/reviews/district-audits/cannaregio-1500-independent-final.json`, `public/reviews/district-audits/cannaregio-1846-independent-final.json` and 12 more |
| https://www.metmuseum.org/art/collection/search/397540 | 429 | Opens. In a window, after a Vercel bot check, it shows Luca Carlevaris, Plate 63: View of the gate of the shipyard and armory complex (Arsenale) | `src/city-evidence.js`, `src/evidence-landmarks.js` |
| https://www.rct.uk/collection/400517/venice-the-molo-with-the-prisons-and-the-doges-palace | 403 | Opens | `public/reviews/district-audits/san-marco-doges-palace-review.json` |

## Other failures

Node does not fetch a missing intermediate certificate, as browsers do, so a page that fails with UNABLE_TO_VERIFY_LEAF_SIGNATURE may still open in a browser.

| URL | Result | In a browser | Cited in |
| --- | --- | --- | --- |
| https://api.openstreetmap.org/api/0.6/map | 400 | Not confirmed. This is the API endpoint the review queried, cited without its bbox parameter. Chrome gets a 400 error asking for one, so the URL alone returns no data | `public/reviews/district-audits/castello-1846-independent-final-recheck.json`, `public/reviews/district-audits/castello-1913-independent-final-recheck.json` and 8 more |
| https://arqarqt.revistas.csic.es/index.php/arqarqt/article/download/137/131#page=30 | UNABLE_TO_VERIFY_LEAF_SIGNATURE | Opens. Chrome downloads the PDF instead of showing it. The same file, fetched with curl, is Angela Squassina's Murature di mattoni medioevali a vista e resti di finiture a Venezia, 33 pages, with text on page 30 | `src/city-evidence.js` |
| https://chorusvenezia.org/visita/chiesa-di-san-giacomo-dallorio/ | UND_ERR_SOCKET | Opens | `data/district-work/santa-croce-giacomo.json`, `data/early-santa-croce.json` and 2 more |
| https://chorusvenezia.org/visita/chiesa-di-san-stae/ | UND_ERR_SOCKET | Opens | `public/reviews/district-audits/santa-croce-1997-independent.json`, `public/reviews/district-audits/santa-croce-today-independent.json` |
| https://chorusvenezia.org/wp-content/uploads/2022/03/mappa_9481_1_zoom.jpeg | UND_ERR_SOCKET | Opens | `public/reviews/district-audits/dorsoduro-today.json` |
| https://collections.albert-kahn.hauts-de-seine.fr/document/campielo-querimi-a-cote-de-l-eglise-santa-maria-formosa/617a7a43cf8b8968b337e732 | TimeoutError | Not confirmed. The whole Albert-Kahn collections site answered 502 Bad Gateway or timed out, in Chrome too. The page opened in the earlier runs of this check the same day | `src/evidence-cards/castello.js` |
| https://collections.albert-kahn.hauts-de-seine.fr/document/eglise-san-simeon-piccolo/617a7a43cf8b8968b337e659 | TimeoutError | Not confirmed. The whole Albert-Kahn collections site answered 502 Bad Gateway or timed out, in Chrome too. The page opened in the earlier run of this check the same day | `data/period-palette-samples.json`, `public/reviews/district-audits/santa-croce-1913.json` and 2 more |
| https://collections.albert-kahn.hauts-de-seine.fr/document/eglise-san-simeon-piccolo/617a7a43cf8b8968b337e733 | TimeoutError | Not confirmed. The whole Albert-Kahn collections site answered 502 Bad Gateway or timed out, in Chrome too. The page opened in the earlier run of this check the same day | `public/reviews/district-audits/santa-croce-1913.json`, `src/evidence-cards/index.js` and 1 more |
| https://collections.albert-kahn.hauts-de-seine.fr/document/facade-occidentale-de-la-basilique-saint-marc/617a7a43cf8b8968b337e72e | TimeoutError | Not confirmed. The whole Albert-Kahn collections site answered 502 Bad Gateway or timed out, in Chrome too. The page opened in the earlier run of this check the same day | `public/reviews/district-audits/san-marco-1913.json` |
| https://collections.albert-kahn.hauts-de-seine.fr/document/grand-canal-et-palais-des-camerlenghi/617a7a43cf8b8968b337e65a | TimeoutError | Not confirmed. The whole Albert-Kahn collections site answered 502 Bad Gateway or timed out, in Chrome too. The page opened in the earlier run of this check the same day | `data/roof-fitting-rules.json`, `public/reviews/district-audits/cannaregio-1913.json` and 3 more |
| https://collections.albert-kahn.hauts-de-seine.fr/document/panorama-de-la-ville-et-vue-sur-la-cour-du-palais-ducal/617a7a43cf8b8968b337e655 | TimeoutError | Not confirmed. The whole Albert-Kahn collections site answered 502 Bad Gateway or timed out, in Chrome too. The page opened in the earlier run of this check the same day | `public/reviews/district-audits/san-marco-1913.json`, `src/ala-napoleonica-1913.js` and 1 more |
| https://collections.albert-kahn.hauts-de-seine.fr/document/panorama-de-la-ville/617a7a43cf8b8968b337e654 | TimeoutError | Not confirmed. The whole Albert-Kahn collections site answered 502 Bad Gateway or timed out, in Chrome too. The page opened in the earlier run of this check the same day | `data/period-palette-samples.json` |
| https://collections.albert-kahn.hauts-de-seine.fr/document/place-bandiera-et-moro/617a7a43cf8b8968b337e658 | TimeoutError | Not confirmed. The whole Albert-Kahn collections site answered 502 Bad Gateway or timed out, in Chrome too. The page opened in the earlier run of this check the same day | `src/evidence-cards/castello.js` |
| https://collections.albert-kahn.hauts-de-seine.fr/document/rio-della-pieta-et-campanile-sant-antonin/617a7a43cf8b8968b337e725 | TimeoutError | Not confirmed. The whole Albert-Kahn collections site answered 502 Bad Gateway or timed out, in Chrome too. The page opened in the earlier run of this check the same day | `src/evidence-cards/castello.js` |
| https://collections.albert-kahn.hauts-de-seine.fr/document/trattoria-alla-r-marina-place-de-la-fraterna/617a7a43cf8b8968b337e737 | TimeoutError | Not confirmed. The whole Albert-Kahn collections site answered 502 Bad Gateway or timed out, in Chrome too. The page opened in the earlier run of this check the same day | `src/evidence-cards/castello.js` |
| https://collections.albert-kahn.hauts-de-seine.fr/document/un-canal/617a7a43cf8b8968b337f6e4 | TimeoutError | Not confirmed. The whole Albert-Kahn collections site answered 502 Bad Gateway or timed out, in Chrome too. The page opened in the earlier run of this check the same day | `data/period-appearance.json`, `data/period-palette-samples.json` and 2 more |
| https://collections.albert-kahn.hauts-de-seine.fr/document/un-palais/617a7a43cf8b8968b337e72a | TimeoutError | Not confirmed. The whole Albert-Kahn collections site answered 502 Bad Gateway or timed out, in Chrome too. The page opened in the earlier run of this check the same day | `data/period-palette-samples.json`, `public/reviews/district-audits/san-polo-1913.json` and 2 more |
| https://collections.albert-kahn.hauts-de-seine.fr/document/un-palais/617a7a43cf8b8968b337f6e3 | TimeoutError | Not confirmed. The whole Albert-Kahn collections site answered 502 Bad Gateway or timed out, in Chrome too. The page opened in the earlier run of this check the same day | `public/reviews/district-audits/san-polo-1913.json`, `src/evidence-cards/index.js` and 1 more |
| https://doi.org/10.4995/loggia.2010.3039 | UNABLE_TO_VERIFY_LEAF_SIGNATURE after a redirect to https://polipapers.upv.es/index.php/loggia/article/view/3039 | Opens | `src/city-evidence.js`, `src/frari-1913-evidence.js` |
| https://doi.org/10.6092/1593-2214/53 | UND_ERR_CONNECT_TIMEOUT after a redirect to https://serena.sharepress.it/index.php/rm/article/view/urn:nbn:it:unina-3084 | Not confirmed. The DOI resolves to serena.sharepress.it, which timed out from this connection. DataCite lists the article. The Wayback Machine captured its PDF with status 200 in September 2026 | `data/early-north.json`, `public/reviews/district-audits/northern-lagoon-421-archaeology.json` and 9 more |
| https://fondazionegiannipellicani.it/wp-content/uploads/2025/10/venezia-citta-portuale.pdf | UND_ERR_SOCKET | Opens | `data/period-city/events.json` |
| https://idt2-geoserver.regione.veneto.it/geoserver/ows?service=WMS&request=GetCapabilities | UND_ERR_CONNECT_TIMEOUT | Not confirmed. It timed out from this connection. The Wayback Machine captured it with status 200 in February 2026 | `public/reviews/district-audits/san-polo-today-research.json` |
| https://idt2.regione.veneto.it/portfolio/aereofototeca/ | UND_ERR_CONNECT_TIMEOUT | Not confirmed. It timed out from this connection. The Wayback Machine captured it with status 200 in February 2026 | `src/city-evidence.js`, `src/evidence-sources.js` |
| https://ilprato.com/libro/conoscenza-e-restauro-intonaci-di-venezia/ | UND_ERR_SOCKET | Opens | `data/period-appearance.json`, `src/period-materials.js` |
| https://overpass-api.de/api/interpreter?data=%5Bout%3Ajson%5D%5Bdate%3A%222026-11-15T08%3A00%3A22Z%22%5D%3B%28way%5B%22building%22%5D%2845.4255%2C12.3050%2C45.4385%2C12.3380%29%3Brelation%5B%22building%22%5D%2845.4255%2C12.3050%2C45.4385%2C12.3380%29%3B%29%3Bout%20tags%20geom%3B | 406 | Not confirmed. overpass-api.de answers 406 to this connection even for a one-node query, so the query could not be run | `public/reviews/district-audits/dorsoduro-1997-editor.json`, `public/reviews/district-audits/dorsoduro-1997-research.json` and 2 more |
| https://repository.royalholloway.ac.uk/file/3f95bce6-3672-f586-14f6-db35113d5cee/8/ThatSinkingFeeling.pdf | UNABLE_TO_VERIFY_LEAF_SIGNATURE | Opens | `data/early-lagoon/sea-level-index-points.json`, `data/early-lagoon/sources.json` and 44 more |
| https://serena.sharepress.it/rm/article/download/urn%3Anbn%3Ait%3Aunina-3084/5311 | UND_ERR_CONNECT_TIMEOUT | Not confirmed. It timed out from this connection. The Wayback Machine captured the PDF with status 200 in September 2026 | `public/reviews/district-audits/rivoalto-c700-archaeology.json`, `public/reviews/district-audits/rivoalto-c700-research.json` and 2 more |
| https://serena.sharepress.it/rm/article/download/urn%3Anbn%3Ait%3Aunina-3084/5311#page=13 | UND_ERR_CONNECT_TIMEOUT | Not confirmed. It timed out from this connection. The Wayback Machine captured the PDF with status 200 in September 2026 | `data/early-torcello-readings.json`, `src/state.js` |
| https://serena.sharepress.it/rm/article/download/urn%3Anbn%3Ait%3Aunina-3084/5311#page=9 | UND_ERR_CONNECT_TIMEOUT | Not confirmed. It timed out from this connection. The Wayback Machine captured the PDF with status 200 in September 2026 | `data/early-rivoalto.json` |
| https://www.gutenberg.org/files/18590/18590-h/18590-h.htm | 503 | Not confirmed. All of gutenberg.org answers 503, Temporarily Down for Maintenance. Its Wayback captures show 503 since 18 Nov 2026. Check again when the site returns | `public/reviews/district-audits/rivoalto-421-editor.json`, `public/reviews/district-audits/rivoalto-421-research.json` and 1 more |
| https://www.insegnadelgiglio.it/wp-content/uploads/2012/12/archeologia-medievale-XXXIX-anteprima.pdf | UND_ERR_SOCKET | Opens | `data/early-lagoon/sources.json`, `data/early-north.json` and 6 more |
| https://www.insegnadelgiglio.it/wp-content/uploads/2026/05/anteprima-MONOARC-162-LIBRO.pdf | UND_ERR_SOCKET | Opens | `public/reviews/district-audits/rivoalto-c700-archaeology.json`, `public/reviews/district-audits/rivoalto-c700-research.json` and 1 more |
| https://www.rioteradeipensieri.org/en/what-we-do/organic-produce-garden/ | UND_ERR_SOCKET | Opens | `public/reviews/district-audits/giudecca-1913.json` |

## The atlas's own repository

These links point into this repository, which is private, so they are counted apart from the others. 98 returned 404. Owner action [row 26](human-actions.md#actions) makes them public.

## Not checked

The atlas fills in 13 URL templates when it runs, such as an OpenStreetMap way and version or a map tile, so the script cannot open them:

- `http://wms.pcn.minambiente.it/ogc?map=%2Fms_ogc%2FWMS_v1.3%2Fraster%2Fortofoto_bn_94.map&service=WMS&version=1.1.1&srs=EPSG%3A4326&${rialtoBbox}&layers=OI.ORTOIMMAGINI.1994.32`
- `http://wms.pcn.minambiente.it/ogc?map=%2Fms_ogc%2FWMS_v1.3%2Fraster%2Fortofoto_colore_00.map&service=WMS&version=1.1.1&srs=EPSG%3A4326&${rialtoBbox}&layers=OI.ORTOIMMAGINI.2000.32`
- `https://air.iuav.it/handle/11578/${handle}`
- `https://commons.wikimedia.org/?curid=${item}`
- `https://commons.wikimedia.org/wiki/File:The_Rialto_Bridge,_Venice,_Italy-LCCN${lccn}.jpg`
- `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/identify?geometry=${encodeURIComponent(imageryPoint)}&geometryType=esriGeometryPoint&sr=4326&mapExtent=${rivaCropBounds}&imageDisplay=600%2C480%2C96&tolerance=0&layers=all%3A0&returnGeometry=false&f=json`
- `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/identify…`
- `https://wms.pcn.minambiente.it/ogc?map=%2Fms_ogc%2FWMS_v1.3%2Fraster%2F${map}.map&service=WMS&version=1.1.1&styles=&srs=EPSG%3A4326&bbox=${rivaCropBounds}&width=300&height=240&format=image%2Fpng&request=GetMap&layers=${record}`
- `https://wms.pcn.minambiente.it/ogc…`
- `https://www.openstreetmap.org/#map=16/${lat}/${lng}`
- `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`
- `https://www.openstreetmap.org/way/${id}/history/${version}`
- `https://www.openstreetmap.org/way/…`

These modules did not load in Node, so only the URLs written out in their source were collected:

- `src/app.js (ERR_UNKNOWN_FILE_EXTENSION)`
- `src/geography.js (ERR_UNKNOWN_FILE_EXTENSION)`
- `src/print.js (ERR_UNKNOWN_FILE_EXTENSION)`
