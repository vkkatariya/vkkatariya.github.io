// @ts-check
const { defineConfig, devices } = require('@playwright/test');
const { existsSync } = require('fs');

const localChromium = '/opt/pw-browsers/chromium';

module.exports = defineConfig({
  testDir: './tests/e2e',
  timeout: 30_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
    // launchOptions, not a top-level `executablePath`: Playwright ignores that key, so local and cloud runs
    // silently asked for a headless shell that is not installed. CI has no localChromium and downloads its own.
    ...(existsSync(localChromium) ? { launchOptions: { executablePath: localChromium, args: ['--no-sandbox'] } } : {}),
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: 'node_modules/.bin/http-server . -a 127.0.0.1 -p 3000 -c-1 --silent',
    port: 3000,
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
});
