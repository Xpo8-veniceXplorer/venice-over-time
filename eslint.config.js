import js from '@eslint/js'
import globals from 'globals'

export default [
  js.configs.recommended,
  {
    files: ['**/*.js'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
  },
  {
    // Each of these folders has its own address on a plain page (stableFolders in scripts/release/serve.mjs). One built
    // any other way, as from another folder's, works in development and answers 404 on the live site.
    files: ['src/**/*.js'],
    rules: {
      'no-restricted-syntax': ['error', ...['Literal[value=PATH]', 'TemplateElement[value.raw=PATH]'].map(node => ({
        selector: node.replace('PATH', () => String.raw`/(^|\u002F)(city|modern|roofscape)\u002F|^\u002F(city|modern|roofscape)$/`) +
          ':not(CallExpression[callee.name="releasePath"] *)',
        message: 'Ask releasePath (src/release-path.js) for the address of a file in city, modern or roofscape.',
      }))],
    },
  },
]
