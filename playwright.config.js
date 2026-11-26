import { createHash } from 'node:crypto'
import { defineConfig } from '@playwright/test'

// Each checkout gets its own port, so parallel worktrees can run the suite at the same time.
const port = 4200 + (createHash('sha1').update(import.meta.dirname).digest().readUInt16BE(0) % 800)

export default defineConfig({
  testDir: './e2e',
  workers: 1,
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    viewport: { width: 1280, height: 800 },
    launchOptions: {
      channel: process.env.PLAYWRIGHT_CHROMIUM_CHANNEL,
      args: ['--enable-unsafe-swiftshader'],
    },
  },
  webServer: {
    command: `npm run preview -- --port ${port} --strictPort`,
    url: `http://127.0.0.1:${port}`,
  },
})
