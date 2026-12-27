// The About page's entry. vite.config.js renders the page itself at build time (src/about/page.js), so this only
// loads its typeface, styles and analytics, and the page reads the same without JavaScript.
import '@fontsource-variable/roboto'
import '../research/research.css'
import './about.css'
import '../analytics.js'
