# Source link check

This page is written by `scripts/check-links.mjs` (`npm run check:links`). Run the script again rather than editing the page. It needs the network, so it is not part of `npm test`.

The script collects every external URL in `src/`, `index.html`, `data/` and the published records in `public/`, including the URLs that modules build when they load. It opens each one with a GET request, reads only the status and follows up to ten redirects. Every request, each redirect included, waits 1 s after the previous request to the same host, and the script checks at most 8 hosts at once. A 429, a server error or a dropped connection gets one more try after 5 s, or after the server's Retry-After if that is longer, up to two minutes. A page that answers 200 for a missing record counts as opened.

Last run: 2026-11-29, on a checkout based on `089c013f`. 2172 URLs on 237 hosts.

| Result | URLs |
| --- | --- |
| Opened | 2002 |
| Broken: 404, 410 or an unknown host | 22 |
| Refused the automated request: 401, 403 or 429. Check these in a browser | 29 |
| Other failures: another status, a server error, a timeout or a certificate error | 21 |
| The atlas's own GitHub repository, private until [row 26](human-actions.md#actions) | 98 |

## Broken

| URL | Result | Cited in |
| --- | --- | --- |
| http://siusa.archivi.beniculturali.it/cgi-bin/pagina.pl?ChiaveAlbero=394839&ApriNodo=0&TipoPag=comparc&Chiave=394839&ChiaveRadice=394689&RicProgetto=ev&RicVM=indice&RicSez=fondi&RicTipoScheda=ca | ENOTFOUND | `public/reviews/paolino-c1346.json` |
| http://siusa.archivi.beniculturali.it/cgi-bin/pagina.pl?RicPag=5&TipoPag=prodente&RicDimF=2&Chiave=98&RicProgetto=evve&RicSez=prodenti&RicVM=indice&RicTipoScheda=pe | ENOTFOUND | `public/reviews/paolino-c1346.json` |
| http://siusa.archivi.beniculturali.it/cgi-bin/pagina.pl?TipoPag=prodente&Chiave=100&RicProgetto=ev | ENOTFOUND | `public/reviews/paolino-c1346.json` |
| http://siusa.archivi.beniculturali.it/cgi-bin/pagina.pl?TipoPag=prodente&Chiave=103&RicProgetto=ev | ENOTFOUND | `public/reviews/paolino-c1346.json` |
| http://siusa.archivi.beniculturali.it/cgi-bin/pagina.pl?TipoPag=prodente&Chiave=106&RicProgetto=ev | ENOTFOUND | `public/reviews/paolino-c1346.json` |
| http://siusa.archivi.beniculturali.it/cgi-bin/pagina.pl?TipoPag=prodente&Chiave=13&RicFrmRicSemplice=san%20stae&RicProgetto=ev&RicSez=produttori&RicVM=ricercasemplice | ENOTFOUND | `public/reviews/paolino-c1346.json` |
| http://siusa.archivi.beniculturali.it/cgi-bin/pagina.pl?TipoPag=prodente&Chiave=36&RicFrmRicSemplice=margherita&RicProgetto=ev&RicSez=produttori&RicVM=ricercasemplice | ENOTFOUND | `public/reviews/paolino-c1346.json` |
| http://siusa.archivi.beniculturali.it/cgi-bin/pagina.pl?TipoPag=prodente&Chiave=40&RicProgetto=evve | ENOTFOUND | `public/reviews/paolino-c1346.json` |
| http://siusa.archivi.beniculturali.it/cgi-bin/pagina.pl?TipoPag=prodente&Chiave=41&RicFrmRicSemplice=san%20simeone&RicProgetto=ev&RicSez=produttori&RicVM=ricercasemplice | ENOTFOUND | `public/reviews/paolino-c1346.json` |
| http://siusa.archivi.beniculturali.it/cgi-bin/pagina.pl?TipoPag=prodente&Chiave=45&RicFrmRicSemplice=barnaba&RicProgetto=ev&RicSez=produttori&RicVM=ricercasemplice | ENOTFOUND | `public/reviews/paolino-c1346.json` |
| http://siusa.archivi.beniculturali.it/cgi-bin/pagina.pl?TipoPag=prodente&Chiave=6&RicFrmRicSemplice=Santa%20Maria%20del%20Giglio&RicProgetto=ev&RicSez=produttori&RicVM=ricercasemplice | ENOTFOUND | `public/reviews/paolino-c1346.json` |
| http://siusa.archivi.beniculturali.it/cgi-bin/pagina.pl?TipoPag=prodente&Chiave=72&RicFrmRicSemplice=salvador&RicProgetto=ev&RicSez=produttori&RicVM=ricercasemplice | ENOTFOUND | `public/reviews/paolino-c1346.json` |
| http://siusa.archivi.beniculturali.it/cgi-bin/pagina.pl?TipoPag=prodente&Chiave=73&RicProgetto=ev | ENOTFOUND | `public/reviews/paolino-c1346.json` |
| http://siusa.archivi.beniculturali.it/cgi-bin/pagina.pl?TipoPag=prodente&Chiave=80&RicFrmRicSemplice=maria%20formosa&RicProgetto=ev&RicSez=produttori&RicVM=ricercasemplice | ENOTFOUND | `public/reviews/paolino-c1346.json` |
| http://siusa.archivi.beniculturali.it/cgi-bin/pagina.pl?TipoPag=prodente&Chiave=82&RicProgetto=ev | ENOTFOUND | `public/reviews/paolino-c1346.json` |
| http://siusa.archivi.beniculturali.it/cgi-bin/pagina.pl?TipoPag=prodente&Chiave=92&RicFrmRicSemplice=santa%20maria%20mater%20domini&RicProgetto=ev&RicSez=produttori&RicVM=ricercasemplice | ENOTFOUND | `public/reviews/paolino-c1346.json` |
| http://siusa.archivi.beniculturali.it/cgi-bin/pagina.pl?TipoPag=prodente&Chiave=93&RicProgetto=ev | ENOTFOUND | `public/reviews/paolino-c1346.json` |
| http://www.archiviodistatovenezia.it/siasve/cgi-bin/pagina.pl?Tipo=ente&Chiave=694 | 404 after a redirect to http://archiviodistatovenezia.it/siasve/cgi-bin/pagina.pl?Tipo=ente&Chiave=694 | `public/reviews/paolino-c1346.json` |
| http://www.archiviodistatovenezia.it/siasve/cgi-bin/pagina.pl?Tipo=ente&Chiave=718 | 404 after a redirect to http://archiviodistatovenezia.it/siasve/cgi-bin/pagina.pl?Tipo=ente&Chiave=718 | `public/reviews/paolino-c1346.json` |
| https://siusa.archivi.beniculturali.it/cgi-bin/siusa/pagina.pl?TipoPag=prodente&Chiave=32&RicVM=ricercasemplice&RicFrmRicSemplice=ubaldo&RicProgetto=evve&RicSez=produttori | ENOTFOUND | `public/reviews/paolino-c1346.json` |
| https://siusa.archivi.beniculturali.it/cgi-bin/siusa/pagina.pl?TipoPag=prodente&Chiave=61&RicSez=produttori&RicVM=ricercasemplice&RicProgetto=ev&RicFrmRicSemplice=sant%27aponal | ENOTFOUND | `public/reviews/paolino-c1346.json` |
| https://siusa.archivi.beniculturali.it/cgi-bin/siusa/pagina.pl?TuttoAperto=1&TipoPag=comparc&Chiave=394262&ChiaveAlbero=&RicVM=indice&RicProgetto=ev&RicSez=fondi&RicTipoScheda=ca | ENOTFOUND | `public/reviews/paolino-c1346.json` |

## Refused the automated request

| URL | Result | Cited in |
| --- | --- | --- |
| https://artuk.org/discover/artworks/the-church-of-the-redentore-venice-204641 | 403 | `data/giudecca-early-frontages.json`, `src/giudecca-early-frontage-evidence.js` |
| https://catalogo.beniculturali.it/detail/ArchitecturalOrLandscapeHeritage/0500267157 | 401 | `data/early-north.json`, `data/period-appearance.json` and 5 more |
| https://catalogo.beniculturali.it/detail/ArchitecturalOrLandscapeHeritage/0500267161 | 401 | `data/early-north.json`, `data/period-appearance.json` and 5 more |
| https://catalogo.beniculturali.it/detail/Veneto/ArchitecturalOrLandscapeHeritage/CRV-A_0001706 | 401 | `data/early-north.json`, `data/period-appearance.json` and 5 more |
| https://doi.org/10.1002/arp.70004 | 403 after a redirect to https://onlinelibrary.wiley.com/doi/10.1002/arp.70004 | `data/early-lagoon/sea-level-index-points.json`, `data/early-lagoon/sources.json` and 14 more |
| https://doi.org/10.1080/00043079.1978.10787588 | 403 after a redirect to https://www.tandfonline.com/doi/abs/10.1080/00043079.1978.10787588 | `data/district-work/san-polo.json`, `data/period-city/blocks-1500.geojson.gz` and 1 more |
| https://doi.org/10.1126/science.1174206 | 403 after a redirect to https://www.science.org/doi/10.1126/science.1174206 | `data/early-lagoon/sources.json`, `public/reviews/district-audits/lido-mainland-edge-421-editor.json` and 20 more |
| https://doi.org/10.3202/caa.reviews.2006.37 | 403 after a redirect to http://www.caareviews.org/reviews/832 | `data/early-medieval.json`, `data/period-city/medieval-edges.json` and 10 more |
| https://doi.org/10.7767/wjk-1985-0102 | 403 after a redirect to https://vr-elibrary.de/doi/10.7767/wjk-1985-0102 | `public/reviews/district-audits/rivoalto-c840-archaeology.json`, `public/reviews/district-audits/rivoalto-c840-research.json` and 1 more |
| https://gallica.bnf.fr/ark:/12148/btv1b53075148q | 403 | `data/district-work/cannaregio-1846-flat-tracings.json`, `data/district-work/giudecca.json` |
| https://gallica.bnf.fr/ark:/12148/btv1b53075148q/f1 | 403 | `public/reviews/district-audits/cannaregio-1500-independent-final.json`, `public/reviews/district-audits/cannaregio-1846-independent-final.json` and 12 more |
| https://gallica.bnf.fr/ark:/12148/btv1b53075148q/f2 | 403 | `src/city-evidence.js`, `src/evidence-revisions.js` |
| https://venipedia.it/en/encyclopedia/ex-fabbrica-junghans | 403 | `data/period-city/events.json` |
| https://www.albumdivenezia.it/Archivi/AlbumVE/Files/ADV_TesiLaurea_ArchivioGiacomelli_FrancescoBarbieri.pdf | 403 | `data/period-city/event-surfaces.json`, `data/period-city/events.json` and 1 more |
| https://www.europeana.eu/item/447/GEO0002889 | 403 | `src/calle-orbi-c1863-frontage.js` |
| https://www.europeana.eu/item/447/GEO0002960 | 403 | `src/calle-orbi-c1863-frontage.js`, `src/evidence-cards/castello.js` |
| https://www.loc.gov/item/2001620482/ | 403 | `data/district-work/cannaregio.json`, `data/district-work/castello-c1886-arsenale.json` and 36 more |
| https://www.loc.gov/item/2001701016/ | 403 | `public/reviews/district-audits/san-polo-1913.json` |
| https://www.loc.gov/item/2001701017/ | 403 | `public/reviews/district-audits/san-polo-1913.json` |
| https://www.loc.gov/item/2002716890/ | 403 | `public/reviews/district-audits/san-marco-1500-independent-final.json`, `public/reviews/district-audits/san-marco-1846-independent-final.json` and 11 more |
| https://www.loc.gov/item/2006629148/ | 403 | `data/district-work/cannaregio-1500-guglie-frontage.json`, `data/district-work/cannaregio-1500-marcuola-frontage.json` and 58 more |
| https://www.loc.gov/pictures/item/2001701013/ | 403 | `data/district-work/castello-1913-inspector.json`, `data/district-work/castello.json` |
| https://www.loc.gov/pictures/item/2001701052/ | 403 | `src/city-evidence.js`, `src/evidence-landmarks.js` |
| https://www.loc.gov/pictures/item/2001701069/ | 403 | `public/reviews/district-audits/cannaregio-1913.json` |
| https://www.loc.gov/pictures/item/2001701075/ | 403 | `src/city-evidence.js`, `src/evidence-revisions.js` |
| https://www.loc.gov/pictures/item/2006686185/ | 403 | `data/district-work/san-polo-market-1886-1913.json`, `data/district-work/san-polo-market-1997.json` and 5 more |
| https://www.loc.gov/pictures/item/2020684170/ | 403 | `public/reviews/district-audits/cannaregio-1500-independent-final.json`, `public/reviews/district-audits/cannaregio-1846-independent-final.json` and 12 more |
| https://www.metmuseum.org/art/collection/search/397540 | 429 | `src/city-evidence.js`, `src/evidence-landmarks.js` |
| https://www.royalcollection.org.uk/collection/400517/venice-the-molo-with-the-prisons-and-the-doges-palace | 403 after a redirect to https://www.rct.uk/collection/400517/venice-the-molo-with-the-prisons-and-the-doges-palace | `public/reviews/district-audits/san-marco-doges-palace-review.json` |

## Other failures

Node does not fetch a missing intermediate certificate, as browsers do, so a page that fails with UNABLE_TO_VERIFY_LEAF_SIGNATURE may still open in a browser.

| URL | Result | Cited in |
| --- | --- | --- |
| https://api.openstreetmap.org/api/0.6/map | 400 | `public/reviews/district-audits/castello-1846-independent-final-recheck.json`, `public/reviews/district-audits/castello-1913-independent-final-recheck.json` and 8 more |
| https://arqarqt.revistas.csic.es/index.php/arqarqt/article/download/137/131#page=30 | UNABLE_TO_VERIFY_LEAF_SIGNATURE | `src/city-evidence.js` |
| https://chorusvenezia.org/visita/chiesa-di-san-giacomo-dallorio/ | UND_ERR_SOCKET | `data/district-work/santa-croce-giacomo.json`, `data/early-santa-croce.json` and 2 more |
| https://chorusvenezia.org/visita/chiesa-di-san-stae/ | UND_ERR_SOCKET | `public/reviews/district-audits/santa-croce-1997-independent.json`, `public/reviews/district-audits/santa-croce-today-independent.json` |
| https://chorusvenezia.org/wp-content/uploads/2022/03/mappa_9481_1_zoom.jpeg | UND_ERR_SOCKET | `public/reviews/district-audits/dorsoduro-today.json` |
| https://doi.org/10.4995/loggia.2010.3039 | UNABLE_TO_VERIFY_LEAF_SIGNATURE after a redirect to https://polipapers.upv.es/index.php/loggia/article/view/3039 | `src/city-evidence.js`, `src/frari-1913-evidence.js` |
| https://doi.org/10.6092/1593-2214/53 | UND_ERR_CONNECT_TIMEOUT after a redirect to https://serena.sharepress.it/index.php/rm/article/view/urn:nbn:it:unina-3084 | `data/early-north.json`, `public/reviews/district-audits/northern-lagoon-421-archaeology.json` and 9 more |
| https://fondazionegiannipellicani.it/wp-content/uploads/2025/10/venezia-citta-portuale.pdf | UND_ERR_SOCKET | `data/period-city/events.json` |
| https://idt2-geoserver.regione.veneto.it/geoserver/ows?service=WMS&request=GetCapabilities | UND_ERR_CONNECT_TIMEOUT | `public/reviews/district-audits/san-polo-today-research.json` |
| https://idt2.regione.veneto.it/portfolio/aereofototeca/ | UND_ERR_CONNECT_TIMEOUT | `src/city-evidence.js`, `src/evidence-sources.js` |
| https://ilprato.com/libro/conoscenza-e-restauro-intonaci-di-venezia/ | UND_ERR_SOCKET | `data/period-appearance.json`, `src/period-materials.js` |
| https://overpass-api.de/api/interpreter?data=%5Bout%3Ajson%5D%5Bdate%3A%222026-11-15T08%3A00%3A22Z%22%5D%3B%28way%5B%22building%22%5D%2845.4255%2C12.3050%2C45.4385%2C12.3380%29%3Brelation%5B%22building%22%5D%2845.4255%2C12.3050%2C45.4385%2C12.3380%29%3B%29%3Bout%20tags%20geom%3B | 406 | `public/reviews/district-audits/dorsoduro-1997-editor.json`, `public/reviews/district-audits/dorsoduro-1997-research.json` and 2 more |
| https://repository.royalholloway.ac.uk/file/3f95bce6-3672-f586-14f6-db35113d5cee/8/ThatSinkingFeeling.pdf | UNABLE_TO_VERIFY_LEAF_SIGNATURE | `data/early-lagoon/sea-level-index-points.json`, `data/early-lagoon/sources.json` and 44 more |
| https://serena.sharepress.it/rm/article/download/urn%3Anbn%3Ait%3Aunina-3084/5311 | UND_ERR_CONNECT_TIMEOUT | `public/reviews/district-audits/rivoalto-c700-archaeology.json`, `public/reviews/district-audits/rivoalto-c700-research.json` and 2 more |
| https://serena.sharepress.it/rm/article/download/urn%3Anbn%3Ait%3Aunina-3084/5311#page=13 | UND_ERR_CONNECT_TIMEOUT | `data/early-torcello-readings.json`, `src/state.js` |
| https://serena.sharepress.it/rm/article/download/urn%3Anbn%3Ait%3Aunina-3084/5311#page=9 | UND_ERR_CONNECT_TIMEOUT | `data/early-rivoalto.json` |
| https://www.gutenberg.org/files/18590/18590-h/18590-h.htm | 503 | `public/reviews/district-audits/rivoalto-421-editor.json`, `public/reviews/district-audits/rivoalto-421-research.json` and 1 more |
| https://www.insegnadelgiglio.it/wp-content/uploads/2012/12/archeologia-medievale-XXXIX-anteprima.pdf | UND_ERR_SOCKET | `data/early-lagoon/sources.json`, `data/early-north.json` and 6 more |
| https://www.insegnadelgiglio.it/wp-content/uploads/2026/05/anteprima-MONOARC-162-LIBRO.pdf | UND_ERR_SOCKET | `public/reviews/district-audits/rivoalto-c700-archaeology.json`, `public/reviews/district-audits/rivoalto-c700-research.json` and 1 more |
| https://www.rioteradeipensieri.org/en/what-we-do/organic-produce-garden/ | UND_ERR_SOCKET | `public/reviews/district-audits/giudecca-1913.json` |
| https://www.rmoa.unina.it/3167/1/472-1645-2-PB.pdf | UND_ERR_CONNECT_TIMEOUT | `public/reviews/district-audits/northern-lagoon-421-archaeology.json`, `public/reviews/district-audits/northern-lagoon-421-research-rerun.json` and 2 more |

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
