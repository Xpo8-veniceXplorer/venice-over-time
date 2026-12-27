// The entry of the place and date pages. scripts/place-pages.mjs renders them at build time (src/places/page.js), so this
// only loads their typeface, styles and analytics, and the pages read the same without JavaScript.
import '@fontsource-variable/roboto'
import '../research/research.css'
import './places.css'
import '../analytics.js'
