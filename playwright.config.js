import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: './e2e',
  workers: 1,
  use: {
    baseURL: 'http://127.0.0.1:4187',
    viewport: { width: 1280, height: 800 },
    launchOptions: {
      channel: process.env.PLAYWRIGHT_CHROMIUM_CHANNEL,
      args: ['--enable-unsafe-swiftshader'],
    },
  },
  webServer: {
    command: 'npm run preview -- --port 4187 --strictPort',
    url: 'http://127.0.0.1:4187',
  },
})
